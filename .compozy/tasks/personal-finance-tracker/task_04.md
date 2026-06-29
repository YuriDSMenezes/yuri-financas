---
status: completed
title: API scaffold (Express + TS) + Supabase JWT middleware
type: backend
complexity: medium
dependencies:
  - task_02
---

# Task 4: API scaffold (Express + TS) + Supabase JWT middleware

## Overview
Create the Node/Express (TypeScript) service skeleton that hosts every endpoint:
configuration loading, a Supabase JWT verification middleware applied to all
`/api` routes, a consistent error envelope, and a health check. This is the
backbone the resource and dashboard endpoints attach to.

<critical>
- ALWAYS READ the PRD and TechSpec before starting
- REFERENCE TECHSPEC for implementation details — do not duplicate here
- FOCUS ON "WHAT" — describe what needs to be accomplished, not how
- MINIMIZE CODE — show code only to illustrate current structure or problem areas
- TESTS REQUIRED — every task MUST include tests in deliverables
</critical>

<requirements>
- MUST scaffold an Express app in TypeScript that loads configuration from environment variables (no hard-coded secrets).
- MUST verify the Supabase-issued JWT on every `/api` request and reject missing/invalid tokens with `401`.
- MUST return errors using the consistent `{ error: { code, message } }` envelope from the TechSpec, with `400` for invalid input, `404` for unknown ids, `500` for unexpected failures.
- MUST attach structured request logging (requestId, route, status, durationMs) per the TechSpec "Monitoring and Observability" section.
- MUST expose an unauthenticated health-check route.
- MUST import shared types/validators from the shared package (task_02).
</requirements>

## Subtasks
- [x] 4.1 Scaffold the Express + TypeScript app and configuration loader.
- [x] 4.2 Implement Supabase JWT verification middleware for `/api` routes.
- [x] 4.3 Implement the shared error-envelope handler and error helpers.
- [x] 4.4 Add structured request logging.
- [x] 4.5 Add a health-check route and a router mount point for later endpoints.

## Implementation Details
Create the API app (e.g., `apps/api/src/app.ts`, `apps/api/src/middleware/auth.ts`,
`apps/api/src/config.ts`). Verify JWT signatures against the Supabase secret/JWKS
(see TechSpec "Integration Points"). Provide a router the resource endpoints
(task_05, task_06) and dashboard endpoint (task_07) will register onto.

### Relevant Files
- `apps/api/src/app.ts` — Express app + middleware wiring (to create).
- `apps/api/src/middleware/auth.ts` — JWT verification (to create).
- `apps/api/src/config.ts` — env configuration loader (to create).
- `apps/api/src/errors.ts` — error envelope + helpers (to create).

### Dependent Files
- Resource endpoints (task_05, task_06) — register on this app and rely on auth.
- Dashboard endpoint (task_07) — same.
- Deployment (task_12) — deploys this service to Render.

### Related ADRs
- [ADR-002: Deployment and persistence stack](adrs/adr-002.md) — Node API on Render, verifies Supabase JWT.
- [ADR-004: TypeScript with shared types](adrs/adr-004.md) — TS API importing shared types.

## Deliverables
- A runnable Express + TS service with config loading and a health check.
- JWT auth middleware protecting all `/api` routes.
- A consistent error envelope and structured request logging.
- Unit tests with 80%+ coverage **(REQUIRED)** for the auth middleware and error handler.
- Integration tests **(REQUIRED)** — protected route returns 401 without a token and 200 with a valid token.

## Tests
- Unit tests:
  - [x] Auth middleware accepts a valid signed JWT and attaches the user context.
  - [x] Auth middleware rejects a missing Authorization header with 401.
  - [x] Auth middleware rejects a token with an invalid signature with 401.
  - [x] Error helper formats a 404 as `{ error: { code, message } }`.
- Integration tests:
  - [x] `GET /health` returns 200 without authentication.
  - [x] A protected `/api` route returns 401 without a token and 200 with a valid token.
- Test coverage target: >=80%
- All tests must pass

## Success Criteria
- All tests passing
- Test coverage >=80%
- All `/api` routes require a valid Supabase JWT
- Errors follow the shared envelope and requests are logged with structured fields
