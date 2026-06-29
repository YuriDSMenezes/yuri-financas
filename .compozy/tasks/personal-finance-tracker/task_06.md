---
status: completed
title: "CRUD endpoints: recurring rules, investments, settings"
type: backend
complexity: medium
dependencies:
  - task_01
  - task_04
---

# Task 6: CRUD endpoints: recurring rules, investments, settings

## Overview
Implement the REST endpoints for recurring rules (auto-posting fixed items),
manual investment balances, and the owner Settings (targets, starting balance,
horizon). These supply the inputs that drive the projection and let the owner
configure what "doing well" means.

<critical>
- ALWAYS READ the PRD and TechSpec before starting
- REFERENCE TECHSPEC for implementation details — do not duplicate here
- FOCUS ON "WHAT" — describe what needs to be accomplished, not how
- MINIMIZE CODE — show code only to illustrate current structure or problem areas
- TESTS REQUIRED — every task MUST include tests in deliverables
</critical>

<requirements>
- MUST implement recurring endpoints: `GET /api/recurring`, `POST`, `PATCH /:id`, `DELETE /:id`.
- MUST implement investment endpoints: `GET /api/investments`, `POST`, `PATCH /:id`, `DELETE /:id`.
- MUST implement settings endpoints: `GET /api/settings`, `PUT /api/settings` (targets, starting balance/month, horizon, currency).
- MUST validate payloads with the shared validators (task_02) and use the error envelope (`400`/`404`).
- MUST persist to and read from the Supabase tables (task_01), scoped to the authenticated `user_id`, with money as integer centavos.
- MUST enforce a single Settings row per user (upsert semantics on `PUT`).
- MUST support pausing a recurring rule (`active=false`) without deleting it.
</requirements>

## Subtasks
- [x] 6.1 Implement recurring-rule CRUD with active/paused support.
- [x] 6.2 Implement investment-balance CRUD.
- [x] 6.3 Implement settings GET/PUT with single-row upsert semantics.
- [x] 6.4 Wire shared validators and the error envelope.
- [x] 6.5 Write unit + integration tests against a test Postgres schema.

## Implementation Details
Add routers (e.g., `apps/api/src/routes/recurring.ts`, `investments.ts`,
`settings.ts`) registered onto the app from task_04, reusing the data-access
helper introduced in task_05. Reference TechSpec "API Endpoints" and "Data
Models". No projection logic here — raw inputs only.

### Relevant Files
- `apps/api/src/routes/recurring.ts` — recurring CRUD (to create).
- `apps/api/src/routes/investments.ts` — investment CRUD (to create).
- `apps/api/src/routes/settings.ts` — settings GET/PUT (to create).

### Dependent Files
- Dashboard endpoint (task_07) — reads recurring rules + settings + investments.
- Settings/investments screens (task_11) and recurring form (task_10) — call these.

### Related ADRs
- [ADR-002: Deployment and persistence stack](adrs/adr-002.md) — Supabase Postgres.
- [ADR-001: Forecast-and-traffic-light engine as MVP core](adrs/adr-001.md) — targets/horizon are configurable inputs.

## Deliverables
- Recurring, investment, and settings endpoints backed by Supabase Postgres.
- Single-row settings upsert; pausable recurring rules.
- Unit tests with 80%+ coverage **(REQUIRED)**.
- Integration tests **(REQUIRED)** for round-trips and settings upsert.

## Tests
- Unit tests:
  - [x] `PUT /api/settings` with `monthlyInvestmentGoal` and `minimumReserve` persists both.
  - [x] `PATCH /api/recurring/:id` setting `active=false` pauses without deleting.
  - [x] `POST /api/investments` with a float balance returns 400.
  - [x] `GET /api/settings` for a user with no settings returns a sensible 404/default per the design.
- Integration tests:
  - [x] Recurring create→list→pause→delete round-trip succeeds.
  - [x] Two consecutive `PUT /api/settings` calls result in exactly one settings row (upsert).
- Test coverage target: >=80%
- All tests must pass

## Success Criteria
- All tests passing
- Test coverage >=80%
- Recurring rules, investment balances, and settings are fully manageable via the API
- Exactly one settings row exists per user
