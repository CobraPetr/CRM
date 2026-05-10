import { supabaseAdmin } from "../integrations/supabase.js";

export async function emitDomainEvent(row: {
  org_id: string;
  workspace_id: string;
  actor_id: string | null;
  entity_type: string;
  entity_id: string;
  event_type: string;
  version?: number;
  payload?: Record<string, unknown>;
}): Promise<void> {
  const { error } = await supabaseAdmin.from("domain_events").insert({
    org_id: row.org_id,
    workspace_id: row.workspace_id,
    actor_id: row.actor_id,
    entity_type: row.entity_type,
    entity_id: row.entity_id,
    event_type: row.event_type,
    version: row.version ?? 1,
    payload: row.payload ?? {}
  });
  if (error) throw error;
}

export async function writeAuditLog(row: {
  org_id: string;
  workspace_id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  before_data?: unknown;
  after_data?: unknown;
}): Promise<void> {
  const { error } = await supabaseAdmin.from("audit_log").insert({
    org_id: row.org_id,
    workspace_id: row.workspace_id,
    actor_id: row.actor_id,
    action: row.action,
    entity_type: row.entity_type,
    entity_id: row.entity_id,
    before_data: row.before_data ?? null,
    after_data: row.after_data ?? null
  });
  if (error) throw error;
}
