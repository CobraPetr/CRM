import { z } from "zod";

export const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional()
});

export const createAccountBodySchema = z.object({
  name: z.string().min(1),
  industry: z.string().min(1).optional(),
  website: z.string().url().optional()
});

export const patchAccountBodySchema = z
  .object({
    name: z.string().min(1).optional(),
    industry: z.string().nullable().optional(),
    website: z.string().url().nullable().optional()
  })
  .strict();

export type CreateAccountBody = z.infer<typeof createAccountBodySchema>;
export type PatchAccountBody = z.infer<typeof patchAccountBodySchema>;
