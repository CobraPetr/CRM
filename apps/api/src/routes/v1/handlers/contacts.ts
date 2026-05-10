import type { FastifyReply, FastifyRequest } from "fastify";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createUserSupabase } from "../../../integrations/supabase.js";
import { emitDomainEvent, writeAuditLog } from "../../../lib/domain-events.js";
import { validationError } from "../../../lib/http-errors.js";
import {
  createContactBodySchema,
  listContactsQuerySchema,
  patchContactBodySchema
} from "../../../schemas/contact.js";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function assertAccountInWorkspace(
  userSb: SupabaseClient,
  accountId: string,
  workspaceId: string
): Promise<boolean> {
  const { data, error } = await userSb
    .from("accounts")
    .select("id")
    .eq("id", accountId)
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) return false;
  return Boolean(data);
}

export async function listContacts(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const scope = request.workspace!;
  const auth = request.auth!;

  const q = listContactsQuerySchema.safeParse(request.query);
  if (!q.success) {
    await validationError(reply, q.error);
    return;
  }

  const limit = q.data.limit ?? 50;
  const offset = q.data.offset ?? 0;
  const userSb = createUserSupabase(auth.accessToken);

  let query = userSb
    .from("contacts")
    .select("*")
    .eq("workspace_id", scope.workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (q.data.account_id) {
    query = query.eq("account_id", q.data.account_id);
  }

  const { data, error } = await query.range(offset, offset + limit - 1);

  if (error) {
    await reply.code(400).send({ error: { code: "query_failed", message: error.message } });
    return;
  }

  await reply.send({ data: data ?? [] });
}

export async function getContact(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const scope = request.workspace!;
  const auth = request.auth!;
  const { contactId } = request.params as { contactId: string };

  if (!UUID_RE.test(contactId)) {
    await reply.code(400).send({ error: { code: "invalid_id", message: "contactId must be a UUID" } });
    return;
  }

  const userSb = createUserSupabase(auth.accessToken);
  const { data, error } = await userSb
    .from("contacts")
    .select("*")
    .eq("id", contactId)
    .eq("workspace_id", scope.workspaceId)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) {
    await reply.code(400).send({ error: { code: "query_failed", message: error.message } });
    return;
  }
  if (!data) {
    await reply.code(404).send({ error: { code: "not_found", message: "Contact not found" } });
    return;
  }

  await reply.send({ data });
}

export async function createContact(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const scope = request.workspace!;
  const auth = request.auth!;

  const body = createContactBodySchema.safeParse(request.body);

  if (!body.success) {
    await validationError(reply, body.error);
    return;
  }

  const userSb = createUserSupabase(auth.accessToken);

  if (body.data.account_id) {
    const ok = await assertAccountInWorkspace(userSb, body.data.account_id, scope.workspaceId);
    if (!ok) {
      await reply.code(400).send({
        error: { code: "invalid_account", message: "account_id is not in this workspace" }
      });
      return;
    }
  }

  const insertRow = {
    org_id: scope.orgId,
    workspace_id: scope.workspaceId,
    account_id: body.data.account_id ?? null,
    email: body.data.email ?? null,
    first_name: body.data.first_name ?? null,
    last_name: body.data.last_name ?? null,
    phone: body.data.phone ?? null,
    created_by: auth.userId
  };

  const { data, error } = await userSb.from("contacts").insert(insertRow).select("*").single();

  if (error) {
    await reply.code(400).send({ error: { code: "insert_failed", message: error.message } });
    return;
  }

  await emitDomainEvent({
    org_id: scope.orgId,
    workspace_id: scope.workspaceId,
    actor_id: auth.userId,
    entity_type: "contact",
    entity_id: data.id,
    event_type: "contact.created",
    version: data.version,
    payload: { record: data }
  });

  await writeAuditLog({
    org_id: scope.orgId,
    workspace_id: scope.workspaceId,
    actor_id: auth.userId,
    action: "contact.create",
    entity_type: "contact",
    entity_id: data.id,
    before_data: null,
    after_data: data
  });

  await reply.code(201).send({ data });
}

export async function patchContact(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const scope = request.workspace!;
  const auth = request.auth!;
  const { contactId } = request.params as { contactId: string };

  if (!UUID_RE.test(contactId)) {
    await reply.code(400).send({ error: { code: "invalid_id", message: "contactId must be a UUID" } });
    return;
  }

  const body = patchContactBodySchema.safeParse(request.body);
  if (!body.success) {
    await validationError(reply, body.error);
    return;
  }

  const userSb = createUserSupabase(auth.accessToken);

  if (body.data.account_id) {
    const ok = await assertAccountInWorkspace(userSb, body.data.account_id, scope.workspaceId);
    if (!ok) {
      await reply.code(400).send({
        error: { code: "invalid_account", message: "account_id is not in this workspace" }
      });
      return;
    }
  }

  const { data: existing, error: readErr } = await userSb
    .from("contacts")
    .select("*")
    .eq("id", contactId)
    .eq("workspace_id", scope.workspaceId)
    .is("deleted_at", null)
    .maybeSingle();

  if (readErr) {
    await reply.code(400).send({ error: { code: "query_failed", message: readErr.message } });
    return;
  }
  if (!existing) {
    await reply.code(404).send({ error: { code: "not_found", message: "Contact not found" } });
    return;
  }

  const nextVersion = (existing.version as number) + 1;
  const updates = {
    ...body.data,
    version: nextVersion,
    updated_by: auth.userId
  };

  const { data, error } = await userSb
    .from("contacts")
    .update(updates)
    .eq("id", contactId)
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
    entity_type: "contact",
    entity_id: data.id,
    event_type: "contact.updated",
    version: data.version,
    payload: { before: existing, after: data }
  });

  await writeAuditLog({
    org_id: scope.orgId,
    workspace_id: scope.workspaceId,
    actor_id: auth.userId,
    action: "contact.update",
    entity_type: "contact",
    entity_id: data.id,
    before_data: existing,
    after_data: data
  });

  await reply.send({ data });
}

export async function softDeleteContact(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const scope = request.workspace!;
  const auth = request.auth!;
  const { contactId } = request.params as { contactId: string };

  if (!UUID_RE.test(contactId)) {
    await reply.code(400).send({ error: { code: "invalid_id", message: "contactId must be a UUID" } });
    return;
  }

  const userSb = createUserSupabase(auth.accessToken);
  const { data: existing, error: readErr } = await userSb
    .from("contacts")
    .select("*")
    .eq("id", contactId)
    .eq("workspace_id", scope.workspaceId)
    .is("deleted_at", null)
    .maybeSingle();

  if (readErr) {
    await reply.code(400).send({ error: { code: "query_failed", message: readErr.message } });
    return;
  }
  if (!existing) {
    await reply.code(404).send({ error: { code: "not_found", message: "Contact not found" } });
    return;
  }

  const nextVersion = (existing.version as number) + 1;
  const deletedAt = new Date().toISOString();

  const { data, error } = await userSb
    .from("contacts")
    .update({
      deleted_at: deletedAt,
      version: nextVersion,
      updated_by: auth.userId
    })
    .eq("id", contactId)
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
    entity_type: "contact",
    entity_id: data.id,
    event_type: "contact.deleted",
    version: data.version,
    payload: { record: data, soft: true }
  });

  await writeAuditLog({
    org_id: scope.orgId,
    workspace_id: scope.workspaceId,
    actor_id: auth.userId,
    action: "contact.soft_delete",
    entity_type: "contact",
    entity_id: data.id,
    before_data: existing,
    after_data: data
  });

  await reply.send({ data });
}
