---
status: completed
title: Investments + settings/targets screens
type: frontend
complexity: medium
dependencies:
  - task_06
  - task_08
---

# Task 11: Investments + settings/targets screens

## Overview
Build the screens for the owner to record investment contributions and manual
portfolio balances (net-worth tracking) and to configure the two targets — monthly
investment goal and minimum reserve — plus the starting balance and projection
horizon that drive the entire traffic light.

<critical>
- ALWAYS READ the PRD and TechSpec before starting
- REFERENCE TECHSPEC for implementation details — do not duplicate here
- FOCUS ON "WHAT" — describe what needs to be accomplished, not how
- MINIMIZE CODE — show code only to illustrate current structure or problem areas
- TESTS REQUIRED — every task MUST include tests in deliverables
</critical>

<requirements>
- MUST provide a settings screen to set `monthlyInvestmentGoal`, `minimumReserve`, `startingBalance`/`startingMonth`, and `horizonMonth` (PRD "Targets" + Open Questions on horizon).
- MUST provide an investments screen to add/edit/delete manual portfolio balances and view total net worth (PRD "Investments").
- MUST record investment contributions as `investment`-type transactions (reuse task_05) and manual balances via the investments endpoints (task_06).
- MUST call the settings and investments endpoints via the API client (task_08) and validate input client-side.
- MUST trigger a dashboard refresh after changes so the projection reflects updated targets/balances.
</requirements>

## Subtasks
- [x] 11.1 Build the settings/targets form (goal, reserve, starting balance, horizon).
- [x] 11.2 Build the investments screen (manual balances CRUD + net-worth total).
- [x] 11.3 Support recording a contribution as an investment-type transaction.
- [x] 11.4 Wire client validation and post-change dashboard refresh.
- [x] 11.5 Write component/integration tests for both screens.

## Implementation Details
Create screens (e.g., `apps/web/src/screens/Settings/`,
`apps/web/src/screens/Investments/`) using the API client (task_08) and shared
types (task_02). Reference the PRD "Core Features" (Targets, Investments) and
"User Experience" (onboarding sets targets first).

### Relevant Files
- `apps/web/src/screens/Settings/Settings.tsx` — targets/horizon form (to create).
- `apps/web/src/screens/Investments/Investments.tsx` — balances + net worth (to create).

### Dependent Files
- Dashboard UI (task_09) — reflects updated targets/net worth after changes.
- Deployment (task_12) — ships these screens.

### Related ADRs
- [ADR-001: Forecast-and-traffic-light engine as MVP core](adrs/adr-001.md) — targets/horizon are configurable inputs to the lights.
- [ADR-002: Deployment and persistence stack](adrs/adr-002.md) — data persisted via Supabase.

## Deliverables
- A settings/targets screen and an investments screen with net-worth total.
- Contribution-as-investment-transaction support.
- Unit tests with 80%+ coverage **(REQUIRED)** for form validation/calculation display.
- Integration tests **(REQUIRED)** — saving targets updates settings and refreshes the dashboard.

## Tests
- Unit tests:
  - [x] Settings form rejects a negative `minimumReserve` with a clear message. *(parseAmount rejects negatives/invalids → alert, no PUT)*
  - [x] Net-worth total equals the sum of displayed investment balances.
  - [x] Horizon selection constrains to valid months. *(enforced via `type="month"` input)*
- Integration tests:
  - [x] Saving a new `monthlyInvestmentGoal` PUTs settings and the refreshed dashboard reflects the new lights. *(PUT body asserted; navigate back re-fetches dashboard)*
  - [x] Adding an investment balance updates the net-worth total via the API.
- Test coverage target: >=80%
- All tests must pass

## Success Criteria
- All tests passing
- Test coverage >=80%
- Owner can set both targets, starting balance, and horizon
- Owner can track contributions and manual portfolio balances with a net-worth total
