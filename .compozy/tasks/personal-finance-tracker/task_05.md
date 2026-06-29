---
status: completed
title: "Persistence + CRUD endpoints: transactions & categories"
type: backend
complexity: medium
dependencies:
  - task_01
  - task_04
---

# Task 5: Persistence + CRUD endpoints: transactions & categories

## Overview
Implement the persistence layer access and REST CRUD endpoints for transactions
and categories — the highest-volume data the owner enters daily, including
future-dated transactions. This gives the front-end quick-entry forms a backing
API and feeds the dashboard projection.

<critical>
- ALWAYS READ the PRD and TechSpec before starting
- REFERENCE TECHSPEC for implementation details — do not duplicate here
- FOCUS ON "WHAT" — describe what needs to be accomplished, not how
- MINIMIZE CODE — show code only to illustrate current structure or problem areas
- TESTS REQUIRED — every task MUST include tests in deliverables
</critical>

<requirements>
- MUST implement the transaction endpoints from the TechSpec "API Endpoints" section: `GET /api/transactions?from&to`, `POST`, `PATCH /:id`, `DELETE /:id`.
- MUST implement category endpoints: `GET /api/categories`, `POST`, `PATCH /:id`.
- MUST validate request bodies with the shared validators (task_02) and reject invalid payloads with `400`.
- MUST persist and read from the Supabase Postgres tables created in task_01, scoping all rows to the authenticated `user_id`.
- MUST accept future-dated transactions and return them in date-range queries.
- MUST return `404` for operations on unknown ids and the correct success codes (`200`/`201`/`204`).
- MUST store and return money as integer centavos.
</requirements>

## Subtasks
- [x] 5.1 Implement a persistence/data-access helper for transactions and categories.
- [x] 5.2 Implement transaction CRUD endpoints with date-range filtering.
- [x] 5.3 Implement category CRUD endpoints (including archive).
- [x] 5.4 Wire shared validators and the error envelope into request handling.
- [x] 5.5 Write unit + integration tests against a test Postgres schema.

## Implementation Details
Add routers (e.g., `apps/api/src/routes/transactions.ts`,
`apps/api/src/routes/categories.ts`) and a data-access helper
(`apps/api/src/db/`), registered onto the app from task_04. Use the tables from
task_01. Reference TechSpec "API Endpoints" and "Data Models". Do not compute any
projection here — endpoints only persist/return raw rows.

### Relevant Files
- `apps/api/src/routes/transactions.ts` — transaction CRUD (to create).
- `apps/api/src/routes/categories.ts` — category CRUD (to create).
- `apps/api/src/db/index.ts` — Postgres access helper (to create).

### Dependent Files
- Dashboard endpoint (task_07) — reads transactions/categories via the data layer.
- Transaction/recurring forms (task_10) — call these endpoints.

### Related ADRs
- [ADR-002: Deployment and persistence stack](adrs/adr-002.md) — Supabase Postgres.
- [ADR-003: On-demand projection computation](adrs/adr-003.md) — endpoints store raw inputs only.

## Deliverables
- Transaction and category CRUD endpoints backed by Supabase Postgres.
- Request validation and consistent error responses.
- Unit tests with 80%+ coverage **(REQUIRED)** for handlers and the data layer.
- Integration tests **(REQUIRED)** for create→list→update→delete round-trips against a test schema.

## Tests
- Unit tests:
  - [x] `POST /api/transactions` with a float amount returns 400.
  - [x] `POST /api/transactions` with a future date persists and is returned by a range query covering that date.
  - [x] `PATCH /api/transactions/:id` with an unknown id returns 404.
  - [x] `POST /api/categories` creates a category scoped to the user.
- Integration tests:
  - [x] Transaction create→list(range)→update→delete round-trip succeeds with correct status codes.
  - [x] A transaction created under one user_id is not returned for a different user_id.
- Test coverage target: >=80%
- All tests must pass

## Success Criteria
- All tests passing
- Test coverage >=80%
- Transactions (incl. future-dated) and categories are fully manageable via the API
- All amounts persist and return as integer centavos
