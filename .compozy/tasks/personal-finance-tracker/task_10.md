---
status: completed
title: Quick-entry forms — transactions & recurring rules
type: frontend
complexity: medium
dependencies:
  - task_05
  - task_06
  - task_08
---

# Task 10: Quick-entry forms — transactions & recurring rules

## Overview
Build the low-friction entry experience that makes daily logging sustainable: a
mobile-first quick-add form for transactions (amount + category in a couple of
taps, date defaulting to today, optional note) and a form to manage recurring
rules. Entering a future-dated expense here is the MVP "what-if" (it recalculates
the projection).

<critical>
- ALWAYS READ the PRD and TechSpec before starting
- REFERENCE TECHSPEC for implementation details — do not duplicate here
- FOCUS ON "WHAT" — describe what needs to be accomplished, not how
- MINIMIZE CODE — show code only to illustrate current structure or problem areas
- TESTS REQUIRED — every task MUST include tests in deliverables
</critical>

<requirements>
- MUST provide a quick-add transaction form optimized for mobile: amount, category, date (defaults to today), optional note, in minimal steps (PRD "Quick transaction entry").
- MUST allow entering a future date so a planned expense becomes a real future-dated transaction that updates the projection (PRD "Future-dated transactions").
- MUST provide create/edit/pause/delete for recurring rules (PRD "Recurring transactions").
- MUST call the transaction (task_05) and recurring/category (task_05/task_06) endpoints via the API client (task_08).
- MUST validate input client-side (integer amount, required fields) and surface server validation errors.
- MUST minimize typing via sensible defaults (today's date, last-used category).
</requirements>

## Subtasks
- [x] 10.1 Build the mobile-first quick-add transaction form with defaults.
- [x] 10.2 Support future-dated entries and reflect the updated dashboard afterward.
- [x] 10.3 Build recurring-rule create/edit/pause/delete UI.
- [x] 10.4 Wire client-side validation and server-error surfacing.
- [x] 10.5 Write component/integration tests for the forms.

## Implementation Details
Create form components (e.g., `apps/web/src/screens/Entry/`) using the API client
(task_08) and shared validators/types (task_02). Reference the PRD "User
Experience" for the quick-entry flow. After a successful save, refresh the
dashboard data so the projection reflects the change.

### Relevant Files
- `apps/web/src/screens/Entry/TransactionForm.tsx` — quick-add transaction (to create).
- `apps/web/src/screens/Entry/RecurringForm.tsx` — recurring management (to create).

### Dependent Files
- Dashboard UI (task_09) — re-fetches after entries change.
- Deployment (task_12) — ships these forms.

### Related ADRs
- [ADR-001: Forecast-and-traffic-light engine as MVP core](adrs/adr-001.md) — future-dated entries are the MVP what-if.
- [ADR-004: TypeScript with shared types](adrs/adr-004.md) — shared validators on the client.

## Deliverables
- A mobile-first quick-add transaction form and a recurring-rule management UI.
- Future-dated entry support that updates the projection.
- Unit tests with 80%+ coverage **(REQUIRED)** for form validation/defaults.
- Integration tests **(REQUIRED)** — submitting an entry calls the API and refreshes the dashboard.

## Tests
- Unit tests:
  - [x] New transaction form defaults the date to today.
  - [x] Submitting a non-integer amount is blocked client-side with a clear message.
  - [x] Recurring form can set a rule to paused (active=false).
  - [x] Last-used category is preselected on the next quick add.
- Integration tests:
  - [x] Submitting a future-dated expense posts to the API and the refreshed dashboard reflects it.
  - [x] A server validation error (400) is surfaced to the user.
- Test coverage target: >=80%
- All tests must pass

## Success Criteria
- All tests passing
- Test coverage >=80%
- A daily purchase can be logged in a couple of taps on mobile
- Future-dated entries flow into the projection
