# Workspace snapshot — technical receipt

Short technical state of the CRM monorepo. Refresh when the branch, migrations, or app status materially change.

---

## Repo structure (high level)

```
apps/
  api/          Fastify API/BFF (implemented)
  worker/       BullMQ worker (implemented stub)
  web/          Next.js (placeholder — README only; Phase 6 per master plan)
packages/
  config-engine/README.md
  contracts/README.md
  ui/README.md
docs/
  architecture/, security/, roadmap/, setup/, ai/, execution/
supabase/
  migrations/   Phase 1 SQL
```

---

## Apps / packages

| Area | Status | Notes |
| --- | --- | --- |
| `apps/api` | Active | `server.ts`, `config/env.ts`, integrations: Supabase, OpenAI, Anthropic |
| `apps/worker` | Active stub | Requires `REDIS_URL` |
| `apps/web` | Not scaffolded | README describes future Next.js app |
| `packages/*` | Doc stubs | READMEs only; no published libs yet |

---

## Important files

| Path | Role |
| --- | --- |
| `docs/execution/MASTER_EXECUTION_PLAN.md` | Phased delivery order |
| `docs/execution/CONTINUATION_PACK.md` | Session handoff |
| `docs/execution/NEXT_ACTIONS.md` | Action checklist |
| `docs/execution/AGENT_RULES.md` | Agent constraints |
| `docs/security/tenant-security-rls.md` | RLS / tenant model |
| `supabase/migrations/20260510000000_phase1_identity_and_crm.sql` | DB schema v0 |
| `apps/api/src/server.ts` | HTTP entry (listen) |
| `apps/api/src/app.ts` | `buildServer()` — routes + health |
| `scripts/verify-phase2.sh` | Phase 2 local quality gate (install, typecheck, api test, lint) |
| `apps/api/src/integrations/supabase.ts` | Supabase admin/client usage |
| `.env.example` | Env template |
| `docker-compose.tools.yml` | Optional Redis / n8n |
| `turbo.json`, `pnpm-workspace.yaml`, `package.json` | Monorepo tooling |

---

## Migrations

- `supabase/migrations/20260510000000_phase1_identity_and_crm.sql` — Phase 1 (identity, CRM core, events, audit, RLS).

No other migration files in repo.

---

## API status

- Fastify service with `/health` and `/health/integrations`.
- Supabase + optional OpenAI/Anthropic checks; Redis not required for API boot.
- **Phase 2** (in repo): `/v1` JWT auth (`auth.getUser`), workspace-scoped accounts/contacts CRUD (user JWT + RLS), `domain_events` + `audit_log` via service role, `Idempotency-Key`, Vitest — see `docs/execution/PHASE2_REPORT.md`. Run `pnpm --filter @crm/api typecheck` / `test` locally to confirm.

---

## Worker status

- BullMQ-based worker present; needs Redis for real runs.
- Not on critical path until Phase 4 per master plan.

---

## Web status

- **Placeholder only** (`apps/web/README.md`). No Next.js app tree yet.

---

## Docs status

- Architecture, security, roadmap, AI operating model, setup guides, phase reports (0–2), execution pack/snapshot/next actions/agent rules.

---

## Git (update after each sync)

| Field | Value |
| --- | --- |
| **Current branch** | `main` |
| **Last commit** | `7ab6037` — Docs: continuation pack Git notes and README repo link |
| **Remote** | `origin` → `https://github.com/CobraPetr/CRM.git` |
| **Pending changes** | Phase 2 bundle (API `/v1`, execution docs, `verify:phase2`, Vitest CLI, root `.npmrc`): **`git add -A && git commit`** from Terminal or a full-access clone. Cursor agents may hit `EPERM` on `.git` or `pnpm install` under `.cursor/projects/*` — use `~/code/CRM` for install + commit if needed. **Verified in session:** API typecheck, Vitest (5 tests), per-package lint — all pass. |

---

## Verification one-liners

```bash
git status
git log -1 --oneline
pnpm run verify:phase2
pnpm --filter @crm/worker typecheck   # optional; worker unchanged for Phase 2
```
