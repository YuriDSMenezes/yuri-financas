---
status: completed
title: Dashboard UI — month summary + projection timeline with lights
type: frontend
complexity: high
dependencies:
  - task_07
  - task_08
---

# Task 9: Dashboard UI — month summary + projection timeline with lights

## Overview
Build the screen the owner opens every day: a combined dashboard with the
current-month summary on top (income, expenses, spending by category, amount
available to invest, this month's light) and a month-by-month projection timeline
to year-end below, each month showing its green/yellow/red light and reason. This
is where the product's value becomes visible.

<critical>
- ALWAYS READ the PRD and TechSpec before starting
- REFERENCE TECHSPEC for implementation details — do not duplicate here
- FOCUS ON "WHAT" — describe what needs to be accomplished, not how
- MINIMIZE CODE — show code only to illustrate current structure or problem areas
- TESTS REQUIRED — every task MUST include tests in deliverables
</critical>

<requirements>
- MUST render the combined dashboard from a single `GET /api/dashboard` call (task_07), per the PRD "Core Features" (combined dashboard).
- MUST display the current-month summary: income, expenses, by-category spending, amount available to invest, and the month's traffic light.
- MUST display the month-by-month projection to the configured horizon with each month's light and human-readable reason.
- MUST NOT rely on color alone — each light pairs with a label/icon for accessibility (PRD "User Experience").
- MUST format integer centavos into currency for display and never compute projections client-side.
- MUST be mobile-first and legible at a glance.
</requirements>

## Subtasks
- [x] 9.1 Fetch and render the current-month summary card with the light.
- [x] 9.2 Render the by-category spending breakdown for the current month.
- [x] 9.3 Render the projection timeline with per-month color + reason.
- [x] 9.4 Add accessible light indicators (color + label/icon) and currency formatting.
- [x] 9.5 Write component/integration tests over mocked dashboard responses.

## Implementation Details
Create dashboard components (e.g., `apps/web/src/screens/Dashboard/`) consuming the
API client (task_08) and shared DTO types (task_02). Reference the PRD "User
Experience" for layout/accessibility and TechSpec "Data Models" for the
`DashboardResponse` shape. Presentation only — no math.

### Relevant Files
- `apps/web/src/screens/Dashboard/Dashboard.tsx` — combined dashboard (to create).
- `apps/web/src/screens/Dashboard/components/` — summary card, category list, projection timeline (to create).
- `apps/web/src/format/currency.ts` — centavos→currency formatting (to create).

### Dependent Files
- Sandbox UI (task_14) — reuses the projection timeline rendering.
- Deployment (task_12) — ships this screen.

### Related ADRs
- [ADR-001: Forecast-and-traffic-light engine as MVP core](adrs/adr-001.md) — this screen surfaces the lights.
- [ADR-003: On-demand projection computation](adrs/adr-003.md) — UI renders, never computes.

## Deliverables
- A combined dashboard screen rendering summary + projection timeline with lights.
- Accessible light indicators and currency formatting.
- Unit tests with 80%+ coverage **(REQUIRED)** for formatting and light rendering.
- Integration tests **(REQUIRED)** — a mocked dashboard response renders the expected colors/reasons.

## Tests
- Unit tests:
  - [x] Centavos formatter renders 1234567 as the correct currency string (e.g., R$ 12.345,67).
  - [x] A `yellow` month renders the yellow indicator plus its label/icon and reason text.
  - [x] A `red` month is visually and textually distinguished from yellow without relying on color alone.
- Integration tests:
  - [x] A mocked `DashboardResponse` (the PRD R$10k/−R$1k scenario) renders a yellow month with the investment-goal reason.
  - [x] The summary card shows income, expenses, by-category totals, and amount available to invest from the response.
- Test coverage target: >=80%
- All tests must pass

## Success Criteria
- All tests passing
- Test coverage >=80%
- Owner sees, at a glance, the current month and every month to year-end with lights
- Lights are accessible (not color-only) and currency is correctly formatted
