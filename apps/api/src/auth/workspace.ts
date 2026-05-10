import type { SupabaseClient } from "@supabase/supabase-js";
import type { WorkspaceScope } from "../types/request.js";

export async function resolveWorkspaceScope(
  userSb: SupabaseClient,
  workspaceId: string
): Promise<WorkspaceScope | null> {
  const { data, error } = await userSb
    .from("workspaces")
    .select("id, org_id")
    .eq("id", workspaceId)
    .maybeSingle();

  if (error || !data) return null;
  return { workspaceId: data.id, orgId: data.org_id };
}
