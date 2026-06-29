---
status: completed
title: "Pure `buildProjection` module + traffic-light unit tests"
type: backend
complexity: high
dependencies:
  - task_02
---

# Task 3: Pure `buildProjection` module + traffic-light unit tests

## Overview
Implement the heart of the product: the pure function that expands recurring rules
and (future-dated) transactions into a month-by-month running balance and assigns
each month a green/yellow/red traffic light from the two targets. It has no I/O so
it is exhaustively unit-testable and directly reusable by the Phase 2 sandbox.

<critical>
- ALWAYS READ the PRD and TechSpec before starting
- REFERENCE TECHSPEC for implementation details — do not duplicate here
- FOCUS ON "WHAT" — describe what needs to be accomplished, not how
- MINIMIZE CODE — show code only to illustrate current structure or problem areas
- TESTS REQUIRED — every task MUST include tests in deliverables
</critical>

<requirements>
- MUST implement `buildProjection(input: ProjectionInput): MonthProjection[]` as a pure function (no I/O, deterministic) per the TechSpec "Core Interfaces" section.
- MUST expand `RecurringRule`s across each month within `start_month`..`end_month`/horizon and include future-dated `Transaction`s in the correct month.
- MUST compute each month's `income`, `expenses`, `endingBalance`, and `investable`, carrying the running balance forward from `startingBalance`.
- MUST assign the traffic light with precedence red > yellow > green: red when ending balance is negative OR below `minimumReserve`; yellow when positive but the `monthlyInvestmentGoal` is not fully fundable OR the reserve is threatened; green otherwise — and set a human-readable `reason`.
- MUST treat investment-type transactions as outflows that consume investable capacity.
- MUST perform all arithmetic in integer centavos with no floating-point operations.
- MUST accept optional `hypotheticals` and fold them in when present (for the Phase 2 sandbox) without persistence.
</requirements>

## Subtasks
- [x] 3.1 Expand recurring rules and transactions into per-month income/expense buckets across the horizon.
- [x] 3.2 Accumulate the running balance and compute `investable` per month.
- [x] 3.3 Implement the dual-rule traffic-light classification with reason strings.
- [x] 3.4 Fold optional `hypotheticals` into the same pipeline.
- [x] 3.5 Write exhaustive unit tests covering boundaries and edge cases.

## Implementation Details
Create the module (e.g., `apps/api/src/projection/buildProjection.ts`) importing
types from the shared package. Keep it pure — inputs in, `MonthProjection[]` out.
Reference TechSpec "Core Interfaces" for the signature and "Technical
Considerations" for the light precedence default. Finalize the combined
goal/reserve severity rule (PRD Open Question) and encode it behind tests.

### Relevant Files
- `apps/api/src/projection/buildProjection.ts` — the pure projection function (to create).
- `apps/api/src/projection/buildProjection.test.ts` — exhaustive unit tests (to create).

### Dependent Files
- Dashboard endpoint (task_07) — calls `buildProjection`.
- Simulate endpoint (task_13) — calls `buildProjection` with `hypotheticals`.

### Related ADRs
- [ADR-001: Forecast-and-traffic-light engine as MVP core](adrs/adr-001.md) — this is that core.
- [ADR-003: On-demand projection computation](adrs/adr-003.md) — pure module, no stored snapshots.
- [ADR-004: TypeScript with shared types](adrs/adr-004.md) — centavos integer math.

## Deliverables
- A pure, deterministic `buildProjection` module importing shared types.
- An exhaustive unit-test suite for the projection and traffic-light logic.
- Unit tests with 80%+ coverage **(REQUIRED)**.
- Integration tests **(REQUIRED)** — verify a realistic multi-month fixture (salary + bills + a future expense) yields the expected colors per month.

## Tests
- Unit tests:
  - [x] Empty inputs over a 3-month horizon yield 3 months all equal to the starting balance, all green (when starting balance ≥ reserve and no goal pressure).
  - [x] A recurring salary increases each month's income for every month in range.
  - [x] A recurring rule with an `end_month` stops contributing after that month.
  - [x] A future-dated expense lands in its target month and shifts that month's ending balance.
  - [x] Ending balance below zero ⇒ red with reason indicating negative balance.
  - [x] Ending balance positive but below `minimumReserve` ⇒ red with reason "below reserve".
  - [x] Positive, above reserve, but investment goal only partially fundable ⇒ yellow with the investment-goal reason (matches the PRD R$10k/−R$1k scenario).
  - [x] All targets met ⇒ green.
  - [x] An investment-type transaction reduces `investable` for its month.
  - [x] Repeated runs with identical input return identical output (determinism).
  - [x] Amounts remain exact integers (no float drift) across many accumulated months.
- Integration tests:
  - [x] A realistic fixture (starting balance + recurring salary + recurring rent + one future R$1k expense) produces the expected per-month color sequence to year-end.
- Test coverage target: >=80%
- All tests must pass

## Success Criteria
- All tests passing
- Test coverage >=80%
- `buildProjection` is pure and deterministic
- The PRD R$10k/−R$1k "turns yellow" scenario is reproduced by a test
