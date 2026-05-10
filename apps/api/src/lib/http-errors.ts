import type { FastifyReply } from "fastify";
import type { ZodError } from "zod";

export async function validationError(reply: FastifyReply, err: ZodError): Promise<void> {
  await reply.code(400).send({
    error: {
      code: "validation_error",
      message: "Request validation failed",
      details: err.flatten()
    }
  });
}
