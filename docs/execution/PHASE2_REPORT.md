# Phase 2 report — API kernel

## Scope delivered

- **Auth:** Bearer JWT verified via `supabaseAdmin.auth.getUser(accessToken)` (no browser exposure of service role).
- **Tenant context:** Routes under `/v1/workspaces/:workspaceId/...` resolve `org_id` / `workspace_id` by querying `workspaces` with a **user-scoped** Supabase client (`createUserSupabase`), so RLS hides workspaces the user cannot access (403 when no row).
- **CRUD:** Zod-validated JSON for **accounts** and **contacts** (list, get, create, patch, soft-delete via `deleted_at`).
- **Side effects:** Successful mutations insert **`domain_events`** and **`audit_log`** with the **service role** (`supabaseAdmin`), matching Phase 1 RLS expectations (no direct authenticated writes to `domain_events`).
- **Idempotency:** Optional header **`Idempotency-Key`** on `POST` / `PATCH` / `PUT` / `DELETE` under `/v1`; in-process cache (24h TTL, bounded size) keyed by user, key, method, path, and stable body hash. Suitable for single-instance dev; production should move this to Redis or Postgres.
- **Tests:** Vitest coverage for idempotency helpers and for **401 / 403 / invalid workspace UUID** on the v1 surface (Supabase mocked).

## HTTP surface

Base prefix: **`/v1`**.

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/workspaces/:workspaceId/accounts` | Query: `limit`, `offset` |
| POST | `/workspaces/:workspaceId/accounts` | Body: `name`, optional `industry`, `website` |
| GET | `/workspaces/:workspaceId/accounts/:accountId` | |
| PATCH | `/workspaces/:workspaceId/accounts/:accountId` | Partial updates; bumps `version` |
| DELETE | `/workspaces/:workspaceId/accounts/:accountId` | Soft delete (`deleted_at`) |
| GET | `/workspaces/:workspaceId/contacts` | Query: `limit`, `offset`, optional `account_id` |
| POST | `/workspaces/:workspaceId/contacts` | Requires email and/or name; optional `account_id` must belong to workspace |
| GET | `/workspaces/:workspaceId/contacts/:contactId` | |
| PATCH | `/workspaces/:workspaceId/contacts/:contactId` | |
| DELETE | `/workspaces/:workspaceId/contacts/:contactId` | Soft delete |

Errors use `{ error: { code, message, details? } }`. Validation failures return **400** with Zod `flatten()` in `details`.

## Operational notes

- **RLS roles:** Updates and soft-deletes require **`operator`** (or higher per Phase 1 policies). Inserts require workspace membership. If the JWT user is only a **viewer**, mutations may fail with a PostgREST/RLS error surfaced as **400**; tightening this to **403** is a follow-up.
- **`.env`:** Still matches `.env.example` at repo root; JWT verification does not require `SUPABASE_JWT_SECRET` in app code when using `auth.getUser`.
- **Quality gates (run locally):** `pnpm run verify:phase2` at repo root (runs install, API typecheck/test, monorepo lint). Optional: `bash scripts/verify-phase2.sh` sets `TMPDIR` for restrictive environments—ensure the script uses LF line endings.

## Exit criteria vs master plan

| Criterion | Status |
| --- | --- |
| Auth middleware + org/workspace/user context | Done (workspace from RLS-scoped read; user from JWT) |
| Accounts/contacts CRUD + Zod + idempotency | Done |
| Emit `domain_events` on mutations | Done (+ `audit_log`) |
| Cross-tenant denial in tests | Partial: automated 403 when workspace invisible; add live DB matrix tests in Phase 9 |

## Follow-ups (not blocking Phase 3 planning)

- Redis- or DB-backed idempotency for multi-instance APIs.
- Structured role checks in API (return **403** vs PostgREST **400**).
- Integration tests against a real Supabase project or testcontainers.
