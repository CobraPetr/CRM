import type { RequestAuth, WorkspaceScope } from "./request.js";

declare module "fastify" {
  interface FastifyRequest {
    auth?: RequestAuth;
    workspace?: WorkspaceScope;
    /** When set, successful mutation responses are cached for Idempotency-Key replay. */
    idempotencyStoreKey?: string;
  }
}
