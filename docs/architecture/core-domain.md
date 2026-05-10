# Core Domain Model and Boundaries

## Domain Boundaries

The platform uses modular boundaries to avoid cross-domain coupling.

1. Identity and Access
2. Tenant and Workspace
3. CRM Core Records
4. Activity and Timeline
5. Pipeline and Revenue
6. Tasks and Execution
7. Communications
8. Documents
9. Automation
10. Analytics

## Universal Domain Entities

### Identity and Tenant

- `organization`: legal or billing owner
- `workspace`: operational unit (business unit, region, brand)
- `user`: authenticated principal
- `role`: permission aggregate
- `membership`: user-to-workspace binding

### CRM Core

- `account`: company or customer organization
- `contact`: person linked to account(s)
- `deal`: value opportunity through pipeline
- `activity`: generic interaction object (call, email, meeting, note, status change)
- `task`: assignable execution item with due state

### Operational Extensions

- `ticket`: service or support work item
- `project`: post-sale delivery entity
- `asset`: product/equipment or tracked object

These are installable modules, not hardcoded in base workflow.

## Domain Event Model

Every state change emits immutable events.

- `record.created`
- `record.updated`
- `record.deleted`
- `task.assigned`
- `task.completed`
- `deal.stage_changed`
- `automation.triggered`
- `notification.sent`

Each event includes:

- `event_id`
- `occurred_at`
- `org_id`
- `workspace_id`
- `actor_id`
- `entity_type`
- `entity_id`
- `version`
- `payload`

## Command and Query Separation

Commands mutate state and enforce permissions and idempotency.
Queries read denormalized views optimized for UI.

- Commands write to transactional tables and event log.
- Queries read projection tables/materialized views.

## Data Ownership Rules

- Tenant-scoped tables must include `org_id` and usually `workspace_id`.
- Cross-tenant joins are forbidden.
- System tables are read-only to tenant users.
- Deletion strategy is soft-delete with retention windows and restore.

## Bounded Context Contracts

- Contexts communicate only via events and versioned contracts.
- No direct table ownership overlap.
- Shared identifiers use UUIDv7 for orderability.

## Reference ERD (logical)

```mermaid
flowchart LR
  organization[organization] --> workspace[workspace]
  workspace --> membership[membership]
  user[user] --> membership
  workspace --> account[account]
  workspace --> contact[contact]
  account --> contact
  workspace --> deal[deal]
  deal --> pipelineStage[pipeline_stage]
  workspace --> task[task]
  workspace --> activity[activity]
  account --> activity
  contact --> activity
  deal --> activity
  workspace --> domainEvent[domain_event]
  workspace --> auditLog[audit_log]
```

## Non-Negotiable Invariants

- Every mutable record has `created_at`, `updated_at`, `created_by`, `updated_by`.
- Every write path requires idempotency key or natural idempotency strategy.
- Every high-risk action produces an audit entry.
