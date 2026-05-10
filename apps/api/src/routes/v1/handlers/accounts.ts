import type { FastifyReply, FastifyRequest } from "fastify";
import { createUserSupabase } from "../../../integrations/supabase.js";
import { emitDomainEvent, writeAuditLog } from "../../../lib/domain-events.js";
import { validationError } from "../../../lib/http-errors.js";
import {
  createAccountBodySchema,
  listQuerySchema,
  patchAccountBodySchema
} from "../../../schemas/account.js";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function listAccounts(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const scope = request.workspace!;
  const auth = request.auth!;

  const q = listQuerySchema.safeParse(request.query);
  if (!q.success) {
    await validationError(reply, q.error);
    return;
  }

  const limit = q.data.limit ?? 50;
  const offset = q.data.offset ?? 0;
  const userSb = createUserSupabase(auth.accessToken);

  const { data, error } = await userSb
    .from("accounts")
    .select("*")
    .eq("workspace_id", scope.workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    await reply.code(400).send({ error: { code: "query_failed", message: error.message } });
    return;
  }

  await reply.send({ data: data ?? [] });
}

export async function getAccount(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const scope = request.workspace!;
  const auth = request.auth!;
  const { accountId } = request.params as { accountId: string };

  if (!UUID_RE.test(accountId)) {
    await reply.code(400).send({ error: { code: "invalid_id", message: "accountId must be a UUID" } });
    return;
  }

  const userSb = createUserSupabase(auth.accessToken);
  const { data, error } = await userSb
    .from("accounts")
    .select("*")
    .eq("id", accountId)
    .eq("workspace_id", scope.workspaceId)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) {
    await reply.code(400).send({ error: { code: "query_failed", message: error.message } });
    return;
  }
  if (!data) {
    await reply.code(404).send({ error: { code: "not_found", message: "Account not found" } });
    return;
  }

  await reply.send({ data });
}

export async function createAccount(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const scope = request.workspace!;
  const auth = request.auth!;

  const body = createAccountBodySchema.safeParse(request.body);
  if (!body.success) {
    await validationError(reply, body.error);
    return;
  }

  const userSb = createUserSupabase(auth.accessToken);
  const insertRow = {
    org_id: scope.orgId,
    workspace_id: scope.workspaceId,
    name: body.data.name,
    industry: body.data.industry ?? null,
    website: body.data.website ?? null,
    created_by: auth.userId
  };

  const { data, error } = await userSb.from("accounts").insert(insertRow).select("*").single();

  if (error) {
    await reply.code(400).send({ error: { code: "insert_failed", message: error.message } });
    return;
  }

  await emitDomainEvent({
    org_id: scope.orgId,
    workspace_id: scope.workspaceId,
    actor_id: auth.userId,
    entity_type: "account",
    entity_id: data.id,
    event_type: "account.created",
    version: data.version,
    payload: { record: data }
  });

  await writeAuditLog({
    org_id: scope.orgId,
    workspace_id: scope.workspaceId,
    actor_id: auth.userId,
    action: "account.create",
    entity_type: "account",
    entity_id: data.id,
    before_data: null,
    after_data: data
  });

  await reply.code(201).send({ data });
}

export async function patchAccount(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const scope = request.workspace!;
  const auth = request.auth!;
  const { accountId } = request.params as { accountId: string };

  if (!UUID_RE.test(accountId)) {
    await reply.code(400).send({ error: { code: "invalid_id", message: "accountId must be a UUID" } });
    return;
  }

  const body = patchAccountBodySchema.safeParse(request.body);
  if (!body.success) {
    await validationError(reply, body.error);
    return;
  }

  const userSb = createUserSupabase(auth.accessToken);
  const { data: existing, error: readErr } = await userSb
    .from("accounts")
    .select("*")
    .eq("id", accountId)
    .eq("workspace_id", scope.workspaceId)
    .is("deleted_at", null)
    .maybeSingle();

  if (readErr) {
    await reply.code(400).send({ error: { code: "query_failed", message: readErr.message } });
    return;
  }
  if (!existing) {
    await reply.code(404).send({ error: { code: "not_found", message: "Account not found" } });
    return;
  }

  const nextVersion = (existing.version as number) + 1;
  const updates = {
    ...body.data,
    version: nextVersion,
    updated_by: auth.userId
  };

  const { data, error } = await userSb
    .from("accounts")
    .update(updates)
    .eq("id", accountId)
    .eq("workspace_id", scope.workspaceId)
    .is("deleted_at", null)
    .select("*")
    .single();

  if (error) {
    await reply.code(400).send({ error: { code: "update_failed", message: error.message } });
    return;
  }

  await emitDomainEvent({
    org_id: scope.orgId,
    workspace_id: scope.workspaceId,
    actor_id: auth.userId,
    entity_type: "account",
    entity_id: data.id,
    event_type: "account.updated",
    version: data.version,
    payload: { before: existing, after: data }
  });

  await writeAuditLog({
    org_id: scope.orgId,
    workspace_id: scope.workspaceId,
    actor_id: auth.userId,
    action: "account.update",
    entity_type: "account",
    entity_id: data.id,
    before_data: existing,
    after_data: data
  });

  await reply.send({ data });
}

export async function softDeleteAccount(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const scope = request.workspace!;
  const auth = request.auth!;
  const { accountId } = request.params as { accountId: string };

  if (!UUID_RE.test(accountId)) {
    await reply.code(400).send({ error: { code: "invalid_id", message: "accountId must be a UUID" } });
    return;
  }

  const userSb = createUserSupabase(auth.accessToken);
  const { data: existing, error: readErr } = await userSb
    .from("accounts")
    .select("*")
    .eq("id", accountId)
    .eq("workspace_id", scope.workspaceId)
    .is("deleted_at", null)
    .maybeSingle();

  if (readErr) {
    await reply.code(400).send({ error: { code: "query_failed", message: readErr.message } });
    return;
  }
  if (!existing) {
    await reply.code(404).send({ error: { code: "not_found", message: "Account not found" } });
    return;
  }

  const nextVersion = (existing.version as number) + 1;
  const deletedAt = new Date().toISOString();

  const { data, error } = await userSb
    .from("accounts")
    .update({
      deleted_at: deletedAt,
      version: nextVersion,
      updated_by: auth.userId
    })
    .eq("id", accountId)
    .eq("workspace_id", scope.workspaceId)
    .is("deleted_at", null)
    .select("*")
    .single();

  if (error) {
    await reply.code(400).send({ error: { code: "update_failed", message: error.message } });
    return;
  }

  await emitDomainEvent({
    org_id: scope.orgId,
    workspace_id: scope.workspaceId,
    actor_id: auth.userId,
    entity_type: "account",
    entity_id: data.id,
    event_type: "account.deleted",
    version: data.version,
    payload: { record: data, soft: true }
  });

  await writeAuditLog({
    org_id: scope.orgId,
    workspace_id: scope.workspaceId,
    actor_id: auth.userId,
    action: "account.soft_delete",
    entity_type: "account",
    entity_id: data.id,
    before_data: existing,
    after_data: data
  });

  await reply.send({ data });
}
