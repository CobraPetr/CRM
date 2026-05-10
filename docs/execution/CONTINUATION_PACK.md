# Continuation pack — CRM (main handoff)

Paste this file’s path into a new Cursor chat, or say: *Continue the CRM project; read the execution docs first* (see `README.md`).

This document is the **single source of truth** for session handoff. Update it after every completed phase or major milestone.

---

## Project purpose

Build a **multi-tenant, multi-industry CRM**: configurable core kernel (accounts, contacts, deals, etc.), metadata-driven config layer, event-driven side effects, **strict RLS** and API permission boundaries. Product and technical intent live in `docs/architecture/`, `docs/security/`, and `docs/roadmap/phased-delivery.md`.

---

## Current phase

**Phase 2 — API kernel** (**complete in repo**). **Close the phase locally** by running `pnpm run verify:phase2` (or `bash scripts/verify-phase2.sh` with **LF** line endings — CRLF breaks macOS/Linux bash), hosted migration sanity, and `/v1` smoke tests — then **commit from a normal git environment** (Terminal or a clone outside restricted sandboxes). **Phase 3 — Realtime gateway** is next after that closure.

Phase 2 goals (from `docs/execution/MASTER_EXECUTION_PLAN.md`): Supabase JWT auth middleware; org/workspace/user resolution; CRUD for accounts/contacts with Zod + idempotency; emit `domain_events` on mutations; tests proving cross-tenant denial — see `docs/execution/PHASE2_REPORT.md`.

---

## Completed phases

| Phase | Summary | Evidence |
| --- | --- | --- |
| **0** | Monorepo, tooling, API health/optional env, docs | `docs/execution/PHASE0_REPORT.md` |
| **1** | Supabase schema v0: identity, core CRM, `domain_events`, `audit_log`, RLS stubs | `supabase/migrations/20260510000000_phase1_identity_and_crm.sql`, `docs/execution/PHASE1_REPORT.md` |
| **2** | API kernel: JWT auth, workspace-scoped `/v1` CRUD (accounts/contacts), events/audit via service role, idempotency, Vitest | `apps/api/src/routes/v1/`, `apps/api/src/app.ts`, `docs/execution/PHASE2_REPORT.md` |

---

## Exact next steps

1. Read `docs/execution/NEXT_ACTIONS.md` and `docs/execution/AGENT_RULES.md`.
2. Verify local tooling, Git sync, and (if applicable) Supabase migration apply status on the **hosted** project.
3. Run API quality gates and manual curl/Postman against `/v1` (see `PHASE2_REPORT.md`); add live DB isolation tests when feasible.
4. When Phase 2 is verified on your machine: treat **Phase 3 — Realtime gateway** as next; update this file, `WORKSPACE_SNAPSHOT.md`, and `NEXT_ACTIONS.md`; commit; push only when instructed.

---

## Local path

`/Users/cobrapetr/.cursor/projects/empty-window`

If Cursor cannot use this path, clone the GitHub repo elsewhere (e.g. `~/code/CRM`) and open that folder; **do not** commit MCP config or personal access tokens.

---

## GitHub repository

**https://github.com/CobraPetr/CRM**

Remote name: `origin` → `https://github.com/CobraPetr/CRM.git`

---

## Important commands

```bash
cd /Users/cobrapetr/.cursor/projects/empty-window

# Phase 2 quality gate (install + api typecheck/test + lint)
pnpm run verify:phase2

# Optional local tools (Redis, n8n)
docker compose -f docker-compose.tools.yml up -d

# API (needs Supabase vars in `.env` at repo root)
pnpm --filter @crm/api dev

# Worker (needs REDIS_URL)
pnpm --filter @crm/worker dev

# Ad hoc checks
pnpm --filter @crm/api typecheck
pnpm --filter @crm/worker typecheck
pnpm run lint
```

**Health checks (API running):**

- `GET http://localhost:4000/health`
- `GET http://localhost:4000/health/integrations`

**Database:** apply migrations with Supabase CLI (`supabase link`, `supabase db push`) or run the SQL file in the Supabase SQL editor. See `docs/execution/PHASE1_REPORT.md` for smoke tests.

---

## Environment setup status

- **Documented:** `.env.example` at repo root lists required/optional variables.
- **Local secrets:** copy to `.env` (gitignored). Never commit `.env` or keys.
- **Minimum for early API work:** Supabase URL, anon key, service role key, JWT secret (as in `.env.example`). OpenAI, Anthropic, Redis optional for API-only milestones; worker requires `REDIS_URL` when run.

---

## Supabase status

- **In repo:** one migration — `supabase/migrations/20260510000000_phase1_identity_and_crm.sql` (identity, workspaces, CRM tables, RLS helpers/policies, `domain_events`, `audit_log`).
- **On hosted project:** must be **verified** each session (`supabase migration list`, dashboard, or team runbook). This handoff does not assert remote apply state.
- **Bootstrap:** first org/workspace/membership creation expects **service role** (see `PHASE1_REPORT.md`). `domain_events` is not exposed to `authenticated` via RLS — use service role from API/worker.

---

## Open risks

- **RLS vs. product gaps:** policies are “stub” level; Phase 2 must align API identity with membership and avoid accidental cross-tenant reads/writes.
- **JWT claims:** `current_org_id()` may need `app_metadata` / hooks later for multi-org UX.
- **No CI RLS regression suite yet** — add as Phase 2+ hardening per security docs.
- **Web app:** `apps/web` is placeholder (README only); full Next.js shell is Phase 6 per master plan.

---

## Rules for future agents

1. Follow **`docs/execution/MASTER_EXECUTION_PLAN.md`** phase order; one phase at a time.
2. Read **`docs/execution/AGENT_RULES.md`** before editing code.
3. After each phase: update **this file**, `WORKSPACE_SNAPSHOT.md`, and `NEXT_ACTIONS.md`; commit logical milestones; **push only when the user instructs**.
4. **Multi-tenancy and RLS are non-negotiable** — no shortcuts that bypass tenant isolation.
5. Document major behavioral or schema changes in the appropriate `docs/` file or phase report.

---

## Last known working state (update when this changes)

| Item | Value |
| --- | --- |
| **Branch** | `main` |
| **Last commit (at doc authoring)** | `7ab6037` — Docs: continuation pack Git notes and README repo link (Phase 2 bundle **pending commit** on host) |
| **Phases complete** | 0–2: Phase 2 API + docs in working tree; commit to record milestone |
| **API** | Fastify server + `/v1` workspace-scoped CRM CRUD + health + integrations (`apps/api`) |
| **Worker** | BullMQ stub (`apps/worker`) |
| **Web** | Placeholder README only |
| **Pending in working tree** | Commit Phase 2: `git add -A && git commit` (see `WORKSPACE_SNAPSHOT.md`). Refresh this row after `git log -1 --oneline`. |

---

## What NOT to do

- Do **not** redesign core architecture or skip phases without explicit product direction.
- Do **not** expose `SUPABASE_SERVICE_ROLE_KEY` to browsers or client bundles.
- Do **not** bypass RLS with the anon key for privileged operations; use service role only server-side where intended.
- Do **not** force-push, rewrite public history, or **delete migration files**.
- Do **not** commit secrets, `.env`, or MCP tokens.
- Do **not** start large Phase 2 coding before execution docs are present and read (this pack + snapshot + next actions + agent rules).

---

## Quick links

- Master plan: `docs/execution/MASTER_EXECUTION_PLAN.md`
- Snapshot: `docs/execution/WORKSPACE_SNAPSHOT.md`
- Checklist: `docs/execution/NEXT_ACTIONS.md`
- Agent rules: `docs/execution/AGENT_RULES.md`
- Phase reports: `docs/execution/PHASE0_REPORT.md`, `docs/execution/PHASE1_REPORT.md`
