# Agent rules — strict operating constraints

All automation and human-assisted agents working on this repository **must** follow these rules. When in conflict with a casual chat instruction, **escalate to the user** rather than violating security or phase order.

---

## Plan and scope

1. **Follow `docs/execution/MASTER_EXECUTION_PLAN.md`** — phases are sequential; finish exit criteria before moving on.
2. **Do not redesign architecture** — no new data plane, no replacing Supabase/Postgres as the system of record, no “big rewrite” without explicit product approval.
3. **Finish the current phase** before jumping to later phases (e.g. no full Next.js app while Phase 2 API kernel is unfinished).

---

## Security and multi-tenancy

4. **Multi-tenancy is sacred** — every query and mutation must respect `org_id` / `workspace_id` boundaries. Assume hostile cross-tenant input.
5. **Never bypass RLS/security** — do not use anon keys for privileged operations; do not disable RLS on tenant tables; do not recommend “service role in the browser.”
6. **Never commit secrets** — no `.env`, tokens, private keys, or MCP credentials. Use `.env.example` for templates only.

---

## Git and migrations

7. **Always commit logical milestones** — small, reviewable commits with clear messages; docs and code that belong together may share a commit when intentional.
8. **Push only when instructed** — do not assume `git push` unless the user asked.
9. **Never force push** — no `--force` to shared branches; no history rewrite without explicit maintainer request.
10. **Never delete migrations** — append new migrations; do not remove or squash applied SQL history in repo.

---

## Documentation

11. **Document every major change** — schema, auth model, public API, or security behavior changes require updates in `docs/` (architecture, security, or phase report as appropriate).
12. After phase completion, **update** `CONTINUATION_PACK.md`, `WORKSPACE_SNAPSHOT.md`, and `NEXT_ACTIONS.md` in the same effort as the phase wrap-up.

---

## Defaults

- Prefer **defense in depth**: enforce permissions in the API **and** rely on RLS in Postgres.
- Prefer **service role** only on trusted servers (API/worker), never in client code.
- When uncertain about tenant behavior, read `docs/security/tenant-security-rls.md` and `docs/architecture/core-domain.md` before coding.
