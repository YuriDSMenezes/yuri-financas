---
status: pending
title: "(Phase 2) `POST /api/simulate` sandbox endpoint"
type: backend
complexity: low
dependencies:
  - task_03
  - task_07
---

# Task 13: (Phase 2) `POST /api/simulate` sandbox endpoint

## Overview
Phase 2. Add the endpoint that powers the disposable what-if sandbox: it accepts
hypothetical transactions, folds them into the same on-demand projection as the
real dashboard, and returns the resulting `DashboardResponse` without persisting
anything. It reuses `buildProjection` and the dashboard composition.

<critical>
- ALWAYS READ the PRD and TechSpec before starting
- REFERENCE TECHSPEC for implementation details — do not duplicate here
- FOCUS ON "WHAT" — describe what needs to be accomplished, not how
- MINIMIZE CODE — show code only to illustrate current structure or problem areas
- TESTS REQUIRED — every task MUST include tests in deliverables
</critical>

<requirements>
- MUST implement `POST /api/simulate` accepting a body of `hypotheticals[]` and returning a `DashboardResponse` (TechSpec "API Endpoints", Phase 2).
- MUST reuse `buildProjection` (task_03) by passing `hypotheticals`, and the dashboard composition from task_07.
- MUST NOT persist the hypothetical transactions or mutate any stored data.
- MUST require a valid JWT like all other `/api` routes (task_04).
- MUST validate hypothetical payloads with the shared validators (task_02), returning `400` on invalid input.
</requirements>

## Subtasks
- [ ] 13.1 Add the `POST /api/simulate` route requiring auth.
- [ ] 13.2 Validate and fold `hypotheticals` into the projection input.
- [ ] 13.3 Compose the same `DashboardResponse` as the dashboard, without persistence.
- [ ] 13.4 Write unit + integration tests proving no data is persisted.

## Implementation Details
Add the route (e.g., `apps/api/src/routes/simulate.ts`) registered onto the app
(task_04), reusing the composition logic from task_07 and `buildProjection`
(task_03). Reference TechSpec "API Endpoints" (simulate) and ADR-003 (the pure
module is sandbox-ready).

### Relevant Files
- `apps/api/src/routes/simulate.ts` — simulate endpoint (to create).

### Dependent Files
- Sandbox UI (task_14) — consumes this endpoint.

### Related ADRs
- [ADR-003: On-demand projection computation](adrs/adr-003.md) — pure module reused with hypotheticals.
- [ADR-001: Forecast-and-traffic-light engine as MVP core](adrs/adr-001.md) — sandbox is the Phase 2 layer.

## Deliverables
- A non-persisting `POST /api/simulate` endpoint returning a projected dashboard.
- Unit tests with 80%+ coverage **(REQUIRED)**.
- Integration tests **(REQUIRED)** proving stored data is unchanged after a simulate call.

## Tests
- Unit tests:
  - [ ] A hypothetical future expense changes the returned projection colors versus the baseline.
  - [ ] Invalid hypothetical payload returns 400.
  - [ ] Missing JWT returns 401.
- Integration tests:
  - [ ] After `POST /api/simulate`, a subsequent `GET /api/dashboard` is identical to before (no persistence).
- Test coverage target: >=80%
- All tests must pass

## Success Criteria
- All tests passing
- Test coverage >=80%
- Simulate returns a projected dashboard for hypotheticals and never persists data
