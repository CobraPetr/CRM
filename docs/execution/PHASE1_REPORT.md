# Phase 1 report — Supabase schema v0

## Delivered

- **Single migration** (apply with Supabase CLI or SQL editor):  
  `supabase/migrations/20260510000000_phase1_identity_and_crm.sql`

- **Identity & tenant**
  - `organizations`, `workspaces`, `memberships` (role text with check constraint aligned to `docs/security/tenant-security-rls.md`)
  - `profiles` keyed by `auth.users`, auto-created on signup via `on_auth_user_created` trigger

- **Core CRM**
  - `accounts`, `contacts`, `deals`, `tasks`, `activities`, `follow_ups`
  - `org_id` + `workspace_id` on tenant rows; trigger `enforce_workspace_org_match` keeps them consistent with `workspaces`
  - Soft delete via `deleted_at` where applicable; optimistic `version` column on mutable CRM rows

- **Events & audit**
  - Append-oriented `domain_events` (no RLS policies for `authenticated` — use **service role** from API/worker)
  - `audit_log` (insert via service role; `workspace_admin+` may **select**)

- **RLS**
  - Helper functions: `is_workspace_member`, `is_org_member`, `has_workspace_role`, `has_org_role`, `role_rank`, `current_user_id`, JWT stub `current_org_id()`
  - Policies follow the matrix in `docs/security/tenant-security-rls.md` at a **stub** level (operator+/manager+/admin thresholds on CRM mutations)

## Bootstrap note

Creating the **first** `organization` / `workspace` / `membership` should be done with the **service role** (API bootstrap), because `organizations` has **no** `insert` policy for `authenticated`.

## Verification (local / hosted)

1. Link or open the Supabase project and run migrations, e.g.  
   `supabase db push`  
   or paste the migration file into the SQL editor.

2. **Smoke test** (service role, e.g. SQL editor as postgres or `@crm/api` with service key):

   - Insert one org, one workspace, one membership for a real `auth.users.id` with role `org_owner`.
   - As that user (JWT in API or Supabase “run as user”), insert/select an `account` in that workspace.

3. **Cross-tenant check**: second user in another workspace should not `select` the first workspace’s rows (expect empty or RLS error depending on client).

## Follow-ups (Phase 2+)

- Wire API auth middleware to JWT + membership resolution; keep emitting `domain_events` / `audit_log` with service role where required.
- Add CI RLS regression tests (`docs/security/tenant-security-rls.md`).
- Optional: Auth hook to set `app_metadata.primary_org_id` so `current_org_id()` is meaningful.
