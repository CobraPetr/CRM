# Master execution plan — multi-industry CRM

This is the ordered blueprint to build the CRM end-to-end. Execute **one phase at a time**, verify, then continue in a fresh chat using the continuation pack in `docs/execution/CONTINUATION_PACK.md`.

## Principles

- **Engine first**: API + workers + events before heavy UI.
- **Live updates**: domain events + WebSocket/SSE; polling only as fallback.
- **Supabase as data plane**: Postgres + Auth + RLS; **not** as the sole application orchestrator.
- **Defense in depth**: permissions in API **and** RLS.

---

## Phase 0 — Repo and tooling (done / baseline)

- Monorepo: `apps/web`, `apps/api`, `apps/worker`, `packages/*`.
- `turbo`, `pnpm-workspace`, `.env.example`, integration docs.
- **Exit**: `pnpm install` works; API starts with minimal env (Supabase only).

## Phase 1 — Database schema v0 (Supabase migrations)

- Tables: `organizations`, `workspaces`, `memberships`, `profiles` (or extend Supabase `auth.users`).
- Core CRM: `accounts`, `contacts`, `deals`, `tasks`, `activities`, `follow_ups`.
- `domain_events` append-only; `audit_log`.
- Enable RLS on all tenant tables; stub policies for `service_role` + authenticated user via JWT claims.
- **Exit**: migration applies cleanly; smoke test insert/select per tenant.

## Phase 2 — API kernel

- Auth middleware: verify Supabase JWT; map to `org_id` / `workspace_id` / `user_id`.
- CRUD routes for accounts/contacts with Zod validation and idempotency headers.
- Emit `domain_events` on every mutation.
- **Exit**: Postman/curl suite green; cross-tenant access denied in tests.

## Phase 3 — Realtime gateway

- WebSocket server (same process or `apps/realtime`): subscribe by `workspace:{id}`.
- On mutation, publish patch: `{ entity, id, version, fields }`.
- **Exit**: two browser tabs see updates without reload.

## Phase 4 — Worker + queue

- BullMQ jobs: `send-email`, `run-automation`, `ai-summary`.
- Redis required only for worker.
- **Exit**: job enqueue from API, worker processes, DLQ on failure.

## Phase 5 — Config engine (metadata)

- `object_definitions`, `field_definitions`, `form_definitions`, `view_definitions`.
- Publish/version metadata; runtime resolver in API.
- **Exit**: admin can add custom field without deploy; appears in API + UI form.

## Phase 6 — Frontend (Next.js)

- Operator shell: sidebar, command palette, list/detail layouts.
- React Query + normalized cache; optimistic mutations; WebSocket merge.
- **Exit**: accounts/contacts CRUD feels instant; offline/error states clear.

## Phase 7 — Feature depth (parity with high-end CRMs)

- Pipelines, follow-ups, email threads, documents, chat, dashboards, scoreboards.
- Map each to **commands**, **projections**, and **automations**.
- **Exit**: pilot checklist per module.

## Phase 8 — AI layer

- Tool-calling boundaries; PII redaction; human approval for outbound comms.
- **Exit**: audit log of prompts/responses; kill switch per tenant.

## Phase 9 — Hardening

- Load tests, RLS regression suite, Sentry, runbooks, backup drills.
- **Exit**: SLO documented; incident playbook tested once.

---

## Order of operations (single-threaded)

1. Phase 0 verify
2. Phase 1 migrations
3. Phase 2 API
4. Phase 3 realtime
5. Phase 4 worker
6. Phase 5 config engine
7. Phase 6 frontend
8. Phase 7 features (iterative)
9. Phase 8 AI
10. Phase 9 hardening

After **each** phase: update `CONTINUATION_PACK.md`, run health checks, fix bugs, then open a **new** Cursor chat and paste the continuation pack as the first message.
