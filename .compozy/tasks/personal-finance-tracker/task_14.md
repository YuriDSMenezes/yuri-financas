---
status: pending
title: (Phase 2) Disposable what-if sandbox UI
type: frontend
complexity: medium
dependencies:
  - task_09
  - task_13
---

# Task 14: (Phase 2) Disposable what-if sandbox UI

## Overview
Phase 2. Add a "simulate" mode where the owner tests one or more hypothetical
expenses and instantly sees the impact on the projection and lights — without
touching real data — then discards it. It reuses the dashboard's projection
timeline rendering against the `POST /api/simulate` response.

<critical>
- ALWAYS READ the PRD and TechSpec before starting
- REFERENCE TECHSPEC for implementation details — do not duplicate here
- FOCUS ON "WHAT" — describe what needs to be accomplished, not how
- MINIMIZE CODE — show code only to illustrate current structure or problem areas
- TESTS REQUIRED — every task MUST include tests in deliverables
</critical>

<requirements>
- MUST provide a simulate mode where the owner adds hypothetical transactions and sees the projected impact (PRD "Disposable what-if sandbox").
- MUST call `POST /api/simulate` (task_13) and render the returned projection by reusing the dashboard timeline components (task_09).
- MUST clearly mark the view as hypothetical and provide a one-action discard that returns to real data without any persistence.
- MUST NOT create or modify any stored transactions.
- MUST be mobile-first and visually consistent with the real dashboard.
</requirements>

## Subtasks
- [ ] 14.1 Build the simulate-mode entry UI for adding hypothetical expenses.
- [ ] 14.2 Call `POST /api/simulate` and render the projected impact via shared timeline components.
- [ ] 14.3 Visually distinguish hypothetical state and provide discard.
- [ ] 14.4 Write component/integration tests for the sandbox flow.

## Implementation Details
Create the sandbox screen (e.g., `apps/web/src/screens/Sandbox/`) reusing the
projection timeline from task_09 and the API client from task_08. Reference the
PRD "Disposable what-if sandbox" and "User Experience" (decision moment).

### Relevant Files
- `apps/web/src/screens/Sandbox/Sandbox.tsx` — simulate-mode screen (to create).

### Dependent Files
- Dashboard timeline components (task_09) — reused for rendering.

### Related ADRs
- [ADR-001: Forecast-and-traffic-light engine as MVP core](adrs/adr-001.md) — sandbox is the Phase 2 layer.
- [ADR-003: On-demand projection computation](adrs/adr-003.md) — sandbox renders simulate output, never computes.

## Deliverables
- A disposable simulate-mode screen rendering hypothetical projections.
- Clear hypothetical marking and a discard action with no persistence.
- Unit tests with 80%+ coverage **(REQUIRED)** for the sandbox state/discard logic.
- Integration tests **(REQUIRED)** — simulate flow renders impact and discard restores real data without API writes.

## Tests
- Unit tests:
  - [ ] Adding a hypothetical expense and submitting calls `POST /api/simulate` (not a persist endpoint).
  - [ ] The view is clearly labeled as a hypothetical/simulation.
  - [ ] Discard clears hypothetical state and returns to the real dashboard.
- Integration tests:
  - [ ] Simulating a future R$1k expense renders the changed lights; discarding makes no write calls and the real dashboard is unchanged.
- Test coverage target: >=80%
- All tests must pass

## Success Criteria
- All tests passing
- Test coverage >=80%
- Owner can test a hypothetical expense and see the impact without saving
- Discard restores real data with zero persistence side effects
