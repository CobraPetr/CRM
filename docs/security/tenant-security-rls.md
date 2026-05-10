# Tenant Isolation, Permissions, and RLS Policy Matrix

## Security Model

The platform applies four layers:

1. Authentication (who are you)
2. Membership and role mapping (where do you belong)
3. Service authorization (what can you do)
4. Database row-level enforcement (what rows can you touch)

## Tenant Boundaries

- Every tenant-scoped table includes `org_id`.
- Workspace-scoped tables include both `org_id` and `workspace_id`.
- No direct SQL from frontend with elevated credentials.
- Service role keys only in backend/worker runtime, never browser-exposed.

## Role System

Baseline roles:

- `org_owner`
- `workspace_admin`
- `manager`
- `operator`
- `viewer`
- `integration_service` (non-human scoped actor)

Permissions are composed by:

- resource (`account`, `contact`, `deal`, `task`, `config`, `automation`, `analytics`)
- action (`read`, `create`, `update`, `delete`, `manage`)
- scope (`self`, `team`, `workspace`, `org`)

## Policy Decision Rules

- Deny by default.
- Explicit allow required.
- Field-level restrictions applied after row-level allow.
- Sensitive fields may require extra claims (`can_view_pii`, `can_export_data`).

## RLS Matrix (Minimum V1)

| Table | Select | Insert | Update | Delete |
| --- | --- | --- | --- | --- |
| organizations | org members only | system only | org_owner | system only |
| workspaces | org members only | org_owner | workspace_admin/org_owner | org_owner |
| memberships | workspace_admin+ | workspace_admin+ | workspace_admin+ | workspace_admin+ |
| accounts | workspace members | workspace members | owner/team/admin | manager/admin |
| contacts | workspace members | workspace members | owner/team/admin | manager/admin |
| deals | workspace members | workspace members | owner/team/admin | manager/admin |
| tasks | assigned user/team/admin | workspace members | assignee/manager/admin | manager/admin |
| activities | workspace members | workspace members | actor/admin (limited) | admin |
| object_definitions | admin only | admin only | admin only | admin only |
| field_definitions | admin only | admin only | admin only | admin only |
| automation_rules | admin/manager | admin/manager | admin/manager | admin |
| audit_log | admin/read_audit | system only | never | never |
| domain_event | service only | service only | never | never |

## RLS Policy Pattern (Supabase/Postgres)

Use helper functions to avoid policy duplication:

- `current_user_id()`
- `current_org_id()`
- `is_workspace_member(workspace_id)`
- `has_workspace_permission(workspace_id, permission_key)`

Example policy form:

```sql
create policy account_select_policy
on accounts
for select
using (
  org_id = current_org_id()
  and is_workspace_member(workspace_id)
  and has_workspace_permission(workspace_id, 'account.read')
);
```

## Sensitive Data Controls

- PII fields encrypted at rest where needed.
- Export endpoints require dedicated permission and audit record.
- Bulk operations require reason logging and actor trace.
- API responses remove hidden fields according to field-level ACL.

## Stability and Abuse Protections

- Idempotency keys for mutation endpoints.
- Request signing for webhook ingestion.
- Per-tenant and per-user rate limits.
- Queue-level circuit breakers and dead-letter queues.

## Security Testing Requirements

- Unit tests for permission resolver.
- Integration tests for every RLS policy path.
- Regression suite for role escalation attempts.
- Secret scanning in CI.
- Dependency and container vulnerability checks.

## Incident Readiness

- Every API response includes request ID.
- Critical actions emit audit events.
- Security alerts to dedicated channel.
- Key rotation runbook stored in ops docs.
