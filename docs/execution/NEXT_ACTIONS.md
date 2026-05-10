# Next actions — checklist

Work top to bottom. Check items off in git as you complete them (edit this file in the same commit as the completed work when practical).

---

## Session bootstrap (every new agent)

- [x] Read `docs/execution/CONTINUATION_PACK.md`, `WORKSPACE_SNAPSHOT.md`, `AGENT_RULES.md`, and this file.
- [x] Confirm **current phase** in `CONTINUATION_PACK.md` matches `MASTER_EXECUTION_PLAN.md` (Phase 2 code landed; verification → Phase 3).

---

## Verification ladder (Phase 2 closure — run on your machine)

- [ ] **Automated gate:** from repo root, `pnpm run verify:phase2` or `bash scripts/verify-phase2.sh` (install, `@crm/api` typecheck + test, package lint). Fix any failures before checking this off. If `pnpm install` hits **EPERM** under a Cursor sandbox path, open the repo from a normal folder (e.g. `~/code/CRM`) or run the core checks alone: `pnpm --filter @crm/api typecheck && pnpm --filter @crm/api test && pnpm --filter @crm/api lint && pnpm --filter @crm/worker lint`.
- [ ] **Git sync:** `git fetch origin` and `git pull origin main` if behind; keep a clean or intentional `git status`.
- [ ] **Hosted Supabase:** confirm Phase 1 migration applied on the linked project (CLI / dashboard / team process); optional smoke from `docs/execution/PHASE1_REPORT.md`.
- [ ] **API smoke:** real values in root `.env`; `pnpm --filter @crm/api dev`; `GET /health`, `GET /health/integrations`, then authenticated `GET /v1/workspaces/<id>/accounts` per `PHASE2_REPORT.md`.

---

## Phase 2 — API kernel (in order)

- [x] **Begin Phase 2 API kernel:** implement JWT verification (`auth.getUser`) and request context (`user_id`, `workspace_id`, `org_id` via RLS-scoped workspace read).
- [x] Add Zod-validated CRUD routes for **accounts** (create, read, update, soft-delete as per schema).
- [x] Add Zod-validated CRUD routes for **contacts** with same tenant rules.
- [x] On every successful mutation, insert **`domain_events`** (and **`audit_log`**) using **service role** server-side; keep RLS expectations from Phase 1.
- [x] Add **idempotency** handling via **`Idempotency-Key`** on mutating `/v1` routes (in-memory cache; see `PHASE2_REPORT.md`).
- [x] Add **automated tests** for missing auth, invalid workspace UUID, and workspace not visible (403); add live DB cross-tenant matrix tests as hardening.
- [x] Quality gate script: `scripts/verify-phase2.sh` (run locally; typecheck, API test, `@crm/api` + `@crm/worker` lint — match `pnpm run verify:phase2`).
- [x] Update `docs/execution/PHASE2_REPORT.md` and refresh **CONTINUATION_PACK**, **WORKSPACE_SNAPSHOT**, **NEXT_ACTIONS** for Phase 3 entry.
- [ ] Commit and push Phase 2 milestone(s) from your machine when satisfied with the verification ladder; **push only when you intend to**.

---

## Notes

- Do not start Phase 3 (realtime) or scaffold full `apps/web` until Phase 2 exit criteria in `MASTER_EXECUTION_PLAN.md` are met.
- Worker/Redis work stays deferred to Phase 4 unless explicitly pulling forward.
