import type { FastifyReply, FastifyRequest } from "fastify";
import { supabaseAdmin, createUserSupabase } from "../../integrations/supabase.js";
import { resolveWorkspaceScope } from "../../auth/workspace.js";
import {
  getIdempotentResponse,
  idempotencyCacheKey,
  setIdempotentResponse,
  stableBodyFingerprint
} from "../../lib/idempotency.js";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function v1AuthPreHandler(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  if (reply.sent) return;

  const header = request.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    await reply.code(401).send({
      error: { code: "unauthorized", message: "Missing Authorization bearer token" }
    });
    return;
  }

  const accessToken = header.slice("Bearer ".length).trim();
  if (!accessToken) {
    await reply.code(401).send({
      error: { code: "unauthorized", message: "Missing bearer token" }
    });
    return;
  }

  const { data, error } = await supabaseAdmin.auth.getUser(accessToken);
  if (error || !data.user) {
    await reply.code(401).send({
      error: { code: "unauthorized", message: "Invalid or expired token" }
    });
    return;
  }

  request.auth = { userId: data.user.id, accessToken };
}

export async function v1WorkspacePreHandler(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  if (reply.sent) return;
  const workspaceId = (request.params as { workspaceId?: string }).workspaceId;
  if (!workspaceId || !request.auth) return;

  if (!UUID_RE.test(workspaceId)) {
    await reply.code(400).send({
      error: { code: "invalid_workspace", message: "workspaceId must be a UUID" }
    });
    return;
  }

  const userSb = createUserSupabase(request.auth.accessToken);
  const scope = await resolveWorkspaceScope(userSb, workspaceId);
  if (!scope) {
    await reply.code(403).send({
      error: { code: "forbidden", message: "Workspace not accessible" }
    });
    return;
  }
  request.workspace = scope;
}

export async function v1IdempotencyReadPreHandler(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  if (reply.sent) return;
  if (!["POST", "PATCH", "PUT", "DELETE"].includes(request.method)) return;
  if (!request.auth || !request.workspace) return;

  const raw = request.headers["idempotency-key"];
  const keyHeader = Array.isArray(raw) ? raw[0] : raw;
  if (!keyHeader || keyHeader.length < 8) return;

  const path = request.url.split("?")[0] ?? request.url;
  const fingerprint = stableBodyFingerprint(request.body);
  const cacheKey = idempotencyCacheKey({
    userId: request.auth.userId,
    key: keyHeader,
    method: request.method,
    path,
    bodyFingerprint: fingerprint
  });

  const hit = getIdempotentResponse(cacheKey);
  if (hit) {
    await reply.status(hit.statusCode).send(hit.payload);
    return;
  }

  request.idempotencyStoreKey = cacheKey;
}

export async function v1IdempotencyWriteOnSend(
  request: FastifyRequest,
  reply: FastifyReply,
  payload: unknown
): Promise<unknown> {
  const cacheKey = request.idempotencyStoreKey;
  if (!cacheKey) return payload;

  const status = reply.statusCode;
  if (status < 200 || status >= 300) return payload;

  let parsed: unknown = payload;
  if (typeof payload === "string") {
    try {
      parsed = JSON.parse(payload);
    } catch {
      parsed = payload;
    }
  }

  setIdempotentResponse(cacheKey, status, parsed);
  return payload;
}
