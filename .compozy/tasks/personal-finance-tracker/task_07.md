---
status: completed
title: "`GET /api/dashboard` endpoint (persistence → projection → DTO)"
type: backend
complexity: medium
dependencies:
  - task_03
  - task_05
  - task_06
---

# Task 7: `GET /api/dashboard` endpoint (persistence → projection → DTO)

## Overview
Wire the system together: load the owner's settings, recurring rules,
transactions, and investments, run `buildProjection`, and return the combined
`DashboardResponse` (current-month summary with by-category breakdown, full
projection to horizon, and net worth). This is the single call the home screen
makes.

<critical>
- ALWAYS READ the PRD and TechSpec before starting
- REFERENCE TECHSPEC for implementation details — do not duplicate here
- FOCUS ON "WHAT" — describe what needs to be accomplished, not how
- MINIMIZE CODE — show code only to illustrate current structure or problem areas
- TESTS REQUIRED — every task MUST include tests in deliverables
</critical>

<requirements>
- MUST implement `GET /api/dashboard` returning the `DashboardResponse` DTO from the TechSpec "Data Models" section.
- MUST load settings, recurring rules, transactions, and investments for the authenticated user via the data layer (task_05/task_06).
- MUST call `buildProjection` (task_03) on demand — no precomputed/stored projection (ADR-003).
- MUST compute the current-month summary including the per-category spending breakdown and net worth (sum of investment balances).
- MUST return `400`/appropriate error when the user has no Settings (targets/horizon undefined) rather than crashing.
- MUST handle the projection for the full horizon configured in Settings.
</requirements>

## Subtasks
- [x] 7.1 Load all projection inputs for the user from the data layer.
- [x] 7.2 Assemble `ProjectionInput` and invoke `buildProjection`.
- [x] 7.3 Compute the current-month summary and by-category breakdown.
- [x] 7.4 Compute net worth from investment balances and assemble the DTO.
- [x] 7.5 Write unit + integration tests over seeded fixtures.

## Implementation Details
Add the route (e.g., `apps/api/src/routes/dashboard.ts`) registered onto the app
from task_04. Compose the data layer (task_05/task_06) and the projection module
(task_03). Reference TechSpec "Implementation Design" data-flow for the dashboard
load. Do not duplicate projection logic — call `buildProjection`.

### Relevant Files
- `apps/api/src/routes/dashboard.ts` — dashboard composition endpoint (to create).

### Dependent Files
- Dashboard UI (task_09) — consumes this endpoint.
- Simulate endpoint (task_13) — mirrors this composition with hypotheticals.

### Related ADRs
- [ADR-003: On-demand projection computation](adrs/adr-003.md) — compute per request.
- [ADR-001: Forecast-and-traffic-light engine as MVP core](adrs/adr-001.md) — the dashboard surfaces the lights.

## Deliverables
- A `GET /api/dashboard` endpoint returning the complete `DashboardResponse`.
- Unit tests with 80%+ coverage **(REQUIRED)** for summary/net-worth assembly.
- Integration tests **(REQUIRED)** — seeded data yields a correct projection and summary end to end.

## Tests
- Unit tests:
  - [x] By-category breakdown sums only the current month's expenses per category.
  - [x] Net worth equals the sum of the user's investment balances.
  - [x] Missing Settings returns a controlled error, not a crash.
- Integration tests:
  - [x] Seeded user (settings + recurring salary + rent + one future R$1k expense) returns a projection whose colors match the expected sequence and a correct current-month summary.
  - [x] `GET /api/dashboard` without a token returns 401.
- Test coverage target: >=80%
- All tests must pass

## Success Criteria
- All tests passing
- Test coverage >=80%
- One call returns the full combined dashboard (summary + projection + net worth)
- Projection is computed on demand via `buildProjection`
