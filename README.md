# Multi-Industry CRM Platform

A configurable, multi-tenant CRM platform designed for cross-industry deployment.

## Monorepo Layout

- `apps/web`: Next.js frontend (operator and admin UI)
- `apps/api`: API/BFF service
- `apps/worker`: async jobs, automation runtime, integration tasks
- `packages/ui`: shared UI components
- `packages/contracts`: API and event contracts
- `packages/config-engine`: metadata-driven config/runtime logic
- `docs`: product, architecture, security, roadmap, and AI operating model

## Product Model

This platform is built as:

1. Core CRM kernel (universal business entities and actions)
2. Configuration layer (fields, objects, forms, views, automations)
3. Template packs (industry-specific presets without code forks)

## Core Principles

- Multi-tenant by default
- Event-driven side effects
- Optimistic and resilient UX
- Strict permission boundaries and RLS
- AI-assisted workflows with human control

## Implementation Status

Architecture and delivery blueprint live in `docs/`. Phase 1 database schema is in `supabase/migrations/`. Source remote: [github.com/CobraPetr/CRM](https://github.com/CobraPetr/CRM).

## Continuing the project in a new Cursor chat

When opening a new Cursor context window, paste:

> Continue on the CRM project. First read `docs/execution/CONTINUATION_PACK.md`, `docs/execution/WORKSPACE_SNAPSHOT.md`, `docs/execution/NEXT_ACTIONS.md`, and `docs/execution/AGENT_RULES.md`. Then inspect the repo state, confirm the current phase, and continue from the next unchecked task.

## Local install & troubleshooting

1. Copy `.env.example` → `.env` at the **monorepo root** and set **real** Supabase values (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`). Template placeholders such as `YOUR_…` are rejected at startup.
2. Run **`pnpm run verify:phase2`** (or `bash scripts/verify-phase2.sh`) from the repo root.
3. **`pnpm install` fails with `EPERM` / cannot create `_tmp_…`:** the folder may be read-only or restricted (e.g. some synced or sandboxed paths). Clone or copy the project to a normal directory such as `~/code/CRM`, then run install again. On macOS, ensure the terminal app has **Full Disk Access** if installs fail under system-protected paths.
4. **API exits with missing env:** ensure `.env` is at the repo root (next to `pnpm-workspace.yaml`). The API resolves the monorepo root by walking up from `process.cwd()` to find that file.

## Execution order

Follow `docs/execution/MASTER_EXECUTION_PLAN.md` phase by phase. After each phase, use `docs/execution/CONTINUATION_PACK.md` in a new chat.

- Core domain model: `docs/architecture/core-domain.md`
- Config engine design: `docs/architecture/config-engine.md`
- Security and RLS spec: `docs/security/tenant-security-rls.md`
- Phased delivery plan: `docs/roadmap/phased-delivery.md`
- AI collaboration workflow: `docs/ai/operating-model.md`
