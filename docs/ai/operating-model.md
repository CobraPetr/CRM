# AI Collaboration Operating Model

## Goal

Use Cursor, Claude, and ChatGPT as a coordinated engineering system that increases throughput while preserving quality and architectural consistency.

## Tool Roles

- Cursor: implementation, refactors, tests, and code-aware repository changes.
- Claude: architecture review, complex risk analysis, large-context critique.
- ChatGPT: spec distillation, edge-case matrices, and test scenario generation.

## Standard Delivery Loop

1. Product spec packet prepared by PM/owner.
2. Architecture critique run through Claude.
3. Test and edge-case matrix generated via ChatGPT.
4. Cursor implements in small scoped PRs.
5. Claude and ChatGPT review diff and risk checklist.
6. Cursor applies fixes and final hardening.

## Spec Packet Contract

Every feature starts with a structured packet:

- Problem statement
- User outcomes
- Non-goals
- Domain constraints
- Security/privacy constraints
- Acceptance criteria
- Telemetry requirements
- Rollback strategy

## Review Protocol

- No implementation starts without architecture review for medium and large features.
- No merge without test matrix and risk checklist.
- Every PR includes:
  - scope summary
  - changed contracts
  - migration impact
  - failure mode notes

## Prompt File Structure

- `docs/ai/prompts/feature-spec.md`
- `docs/ai/prompts/architecture-review.md`
- `docs/ai/prompts/test-matrix.md`
- `docs/ai/prompts/pr-review.md`

## Efficiency Rules

- Keep tasks under one day of implementation where possible.
- Prefer parallelizable slices across frontend/backend/worker.
- Enforce strict definition of done before opening next slice.
- Timebox exploratory AI prompts and promote reusable outputs to docs.

## Quality Safeguards

- AI-generated code must pass lint, typecheck, and tests.
- Security-sensitive changes require explicit threat notes.
- Prompt outputs used in implementation are versioned in PR comments.
- Repeated defects trigger prompt refinement and checklist updates.

## Metrics for AI Workflow

- lead time per feature slice
- review turnaround time
- escaped defect rate
- rework percentage
- test coverage delta

## Operating Diagram

```mermaid
flowchart LR
  featureRequest[FeatureRequest] --> specPacket[SpecPacket]
  specPacket --> claudeReview[ClaudeArchitectureReview]
  specPacket --> gptMatrix[ChatGPTTestMatrix]
  claudeReview --> implementation[CursorImplementation]
  gptMatrix --> implementation
  implementation --> prCheck[PRChecklistAndCI]
  prCheck --> finalReview[ClaudeAndChatGPTReview]
  finalReview --> hardening[CursorHardening]
  hardening --> merge[MergeRelease]
```
