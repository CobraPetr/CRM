# Metadata and Configuration Engine

## Purpose

Enable per-tenant customization without forking code:

- custom objects
- custom fields
- dynamic forms
- saved views
- pipeline templates
- automation rules

## Core Metadata Tables

- `object_definitions`
- `field_definitions`
- `field_options`
- `form_definitions`
- `form_layout_nodes`
- `view_definitions`
- `view_filters`
- `pipeline_definitions`
- `pipeline_stages`
- `automation_rules`

All metadata tables are tenant-scoped and versioned.

## Runtime Data Storage

Two supported record strategies:

1. Hybrid relational (recommended): core entities relational + extensible JSONB column for custom fields.
2. EAV extension for custom objects where schema is unknown at compile time.

For V1, use hybrid relational for stability and speed.

## Object Definition Shape

```json
{
  "object_key": "deal",
  "label_singular": "Deal",
  "label_plural": "Deals",
  "is_system": true,
  "capabilities": {
    "has_timeline": true,
    "has_owner": true,
    "has_pipeline": true
  },
  "version": 3
}
```

## Field Definition Shape

```json
{
  "field_key": "contract_value",
  "object_key": "deal",
  "field_type": "currency",
  "is_required": false,
  "is_unique": false,
  "default_value": null,
  "validation": {
    "min": 0,
    "max": 100000000
  },
  "ui": {
    "label": "Contract Value",
    "placeholder": "CHF 0",
    "section": "commercial"
  }
}
```

## Field Types (V1)

- `text`
- `long_text`
- `number`
- `currency`
- `boolean`
- `date`
- `datetime`
- `email`
- `phone`
- `single_select`
- `multi_select`
- `user_ref`
- `record_ref`
- `json`

## Form Engine

Form definitions are layout trees referencing field keys.

- layout node types: `section`, `row`, `column`, `field`, `markdown`.
- conditional visibility rules evaluated client-side and server-side.
- form submission validated against field metadata and policy rules.

## View Engine

`view_definitions` supports:

- table view
- board view
- timeline view
- calendar view

Each view stores:

- selected columns
- sort definitions
- filter expressions
- grouping settings
- per-role visibility

## Pipeline Builder

Pipeline metadata is object-linked (usually deal/ticket/custom object):

- stage order
- entry conditions
- stage SLA timers
- stage transition guards
- win/loss reasons

## Metadata Versioning and Publish Flow

Draft and published versions are separated.

1. Admin edits draft.
2. Validation pipeline runs (schema + permission + dependency checks).
3. Publish creates immutable version.
4. Runtime resolves latest active version per workspace.

## Safety Guardrails

- Reserved field keys cannot be overridden.
- Destructive schema changes require explicit migration jobs.
- Field type conversions require compatibility checks.
- Metadata changes are audit logged with actor and diff.

## Runtime Resolution Flow

```mermaid
flowchart LR
  adminEdit[AdminEditDraft] --> validateMeta[ValidateMetadata]
  validateMeta --> publishMeta[PublishVersion]
  publishMeta --> cacheWarm[WarmMetadataCache]
  cacheWarm --> apiRead[APIRequest]
  apiRead --> resolveMeta[ResolveActiveVersion]
  resolveMeta --> policyCheck[PermissionAndPolicyCheck]
  policyCheck --> renderOrWrite[RenderUIOrPersistRecord]
```
