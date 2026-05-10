import { z } from "zod";

export const listContactsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
  account_id: z.string().uuid().optional()
});

export const createContactBodySchema = z
  .object({
    account_id: z.string().uuid().optional(),
    email: z.string().email().optional(),
    first_name: z.string().min(1).optional(),
    last_name: z.string().min(1).optional(),
    phone: z.string().min(1).optional()
  })
  .refine((b) => Boolean(b.email) || Boolean(b.first_name) || Boolean(b.last_name), {
    message: "Provide email and/or a name"
  });

export const patchContactBodySchema = z
  .object({
    account_id: z.string().uuid().nullable().optional(),
    email: z.string().email().nullable().optional(),
    first_name: z.string().min(1).nullable().optional(),
    last_name: z.string().min(1).nullable().optional(),
    phone: z.string().min(1).nullable().optional()
  })
  .strict();

export type CreateContactBody = z.infer<typeof createContactBodySchema>;
export type PatchContactBody = z.infer<typeof patchContactBodySchema>;
