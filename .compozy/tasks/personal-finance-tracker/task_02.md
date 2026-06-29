---
status: completed
title: Shared TypeScript domain types (entities + DTOs)
type: backend
complexity: low
dependencies: []
---

# Task 2: Shared TypeScript domain types (entities + DTOs)

## Overview
Define the core domain types once so the API and the React client agree on every
data shape and cannot drift apart. These types (Transaction, RecurringRule,
Targets, MonthProjection, DashboardResponse, etc.) are imported by the projection
module, the API, and the front-end.

<critical>
- ALWAYS READ the PRD and TechSpec before starting
- REFERENCE TECHSPEC for implementation details — do not duplicate here
- FOCUS ON "WHAT" — describe what needs to be accomplished, not how
- MINIMIZE CODE — show code only to illustrate current structure or problem areas
- TESTS REQUIRED — every task MUST include tests in deliverables
</critical>

<requirements>
- MUST define the entity and DTO types listed in the TechSpec "Core Interfaces" and "Data Models" sections (Transaction, RecurringRule, Category, InvestmentBalance, Settings, Targets, ProjectionInput, MonthProjection, TrafficColor, DashboardResponse).
- MUST type all money fields as integer centavos via a dedicated `Centavos` type alias.
- MUST be consumable by both the back-end and front-end (shared location, no runtime dependencies on either side).
- MUST NOT contain business logic — types and minimal type guards/validators only.
- SHOULD provide lightweight runtime validators for request bodies used at API boundaries.
</requirements>

## Subtasks
- [x] 2.1 Create a shared types location importable by API and web.
- [x] 2.2 Define entity types with `Centavos` money fields and ISO date string types.
- [x] 2.3 Define API request/response DTOs including `DashboardResponse`.
- [x] 2.4 Add minimal runtime validators/type guards for request payloads.

## Implementation Details
Create the shared types module (e.g., `packages/shared/src/types.ts` or a `shared/`
folder both apps import). Mirror the TechSpec "Core Interfaces" definitions exactly
— reference that section rather than re-deriving shapes. Keep it dependency-free.

### Relevant Files
- `packages/shared/src/types.ts` — domain types and DTOs (to create).
- `packages/shared/src/validators.ts` — request-body validators/type guards (to create).

### Dependent Files
- Projection module (task_03) — imports `ProjectionInput`, `MonthProjection`.
- API (task_04–task_07) — imports entities, DTOs, validators.
- Web client (task_08–task_11) — imports entities and DTOs for props/API calls.

### Related ADRs
- [ADR-004: TypeScript with shared types](adrs/adr-004.md) — single source of truth for domain types; money as centavos.

## Deliverables
- A shared, dependency-free TypeScript types module consumed by both apps.
- Minimal runtime validators for API request bodies.
- Unit tests with 80%+ coverage **(REQUIRED)** for the validators/type guards.
- Integration tests **(REQUIRED)** — a smoke import proving both an API-side and web-side module can import the shared types and compile.

## Tests
- Unit tests:
  - [x] Validator accepts a well-formed Transaction payload (integer amount, valid type).
  - [x] Validator rejects a Transaction with a non-integer/float amount.
  - [x] Validator rejects a Transaction with an invalid `type` value.
  - [x] Validator rejects a Settings payload missing `minimum_reserve`.
- Integration tests:
  - [x] A back-end-style module and a web-style module both import the shared types and type-check successfully.
- Test coverage target: >=80%
- All tests must pass

## Success Criteria
- All tests passing
- Test coverage >=80%
- Both API and web can import the shared types without duplication
- All money fields are typed as integer `Centavos`
