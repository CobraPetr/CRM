# RLS Implementation Checklist

## Before Enabling RLS

- [ ] Every tenant table has `org_id`.
- [ ] Workspace tables include `workspace_id`.
- [ ] Foreign keys enforce tenant consistency.
- [ ] Default privileges are revoked from public roles.

## Policy Coverage

- [ ] `select` policy exists.
- [ ] `insert` policy exists.
- [ ] `update` policy exists.
- [ ] `delete` policy exists (or explicit deny).
- [ ] Service-only tables deny non-service roles.

## Test Coverage

- [ ] positive tests for allowed roles
- [ ] negative tests for denied roles
- [ ] cross-tenant read denial test
- [ ] cross-tenant write denial test
- [ ] policy bypass test with malformed JWT claims

## Deployment Safety

- [ ] run policy diff preview in staging
- [ ] apply migration in transaction
- [ ] smoke test critical endpoints
- [ ] observe error rates for 30 minutes post deploy
