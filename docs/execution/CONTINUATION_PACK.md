# Continuation pack (paste into a new Cursor chat)

Use this after completing a phase so the next session has full context without burning prior tokens unnecessarily.

## Project root

`/Users/cobrapetr/.cursor/projects/empty-window`

## What exists today

- Architecture docs: `docs/architecture/`
- Security: `docs/security/`
- Roadmap: `docs/roadmap/phased-delivery.md`
- AI workflow: `docs/ai/operating-model.md`
- Integrations: `docs/setup/integrations.md`
- API: `apps/api` (Fastify, Supabase + optional OpenAI/Anthropic health)
- Worker: `apps/worker` (BullMQ + Redis)
- Database: `supabase/migrations/` (Phase 1 schema + RLS applied via Supabase CLI or SQL editor)
- Master plan: `docs/execution/MASTER_EXECUTION_PLAN.md`
- Git remote (intended): `https://github.com/CobraPetr/CRM.git`

## Environment

- Copy `.env.example` → `.env` at repo root (or `apps/api` if you run only API — prefer monorepo root).
- API can start with **Supabase only**; OpenAI/Anthropic/Redis optional for early phases.

## Commands

```bash
cd /Users/cobrapetr/.cursor/projects/empty-window
pnpm install
docker compose -f docker-compose.tools.yml up -d   # optional: Redis + n8n
pnpm --filter @crm/api dev
pnpm --filter @crm/worker dev   # needs REDIS_URL
```

## Health checks

- `GET http://localhost:4000/health`
- `GET http://localhost:4000/health/integrations`

## Next phase (edit when you finish a step)

- **Completed last**: Phase 1 — Supabase migrations (identity, CRM core, `domain_events`, `audit_log`, RLS); see `docs/execution/PHASE1_REPORT.md`
- **Do next**: Phase 2 — API kernel (JWT auth middleware, CRUD + Zod, `domain_events` on mutations, tenant isolation tests)
- **Blockers**: (none / list)

## Notes for the model

- Do not expose `SUPABASE_SERVICE_ROLE_KEY` to the browser.
- Prefer event-sourced domain events for live UI.
- RLS tests in CI for every new tenant table.
- If `git` cannot create `.git` under `~/.cursor/projects/…` on the user’s machine, clone `https://github.com/CobraPetr/CRM.git` to e.g. `~/code/CRM` and open that folder in Cursor; keep `~/.cursor/mcp.json` separate (never commit PATs).
