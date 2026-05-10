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

## Execution order

Follow `docs/execution/MASTER_EXECUTION_PLAN.md` phase by phase. After each phase, use `docs/execution/CONTINUATION_PACK.md` in a new chat.

- Core domain model: `docs/architecture/core-domain.md`
- Config engine design: `docs/architecture/config-engine.md`
- Security and RLS spec: `docs/security/tenant-security-rls.md`
- Phased delivery plan: `docs/roadmap/phased-delivery.md`
- AI collaboration workflow: `docs/ai/operating-model.md`
