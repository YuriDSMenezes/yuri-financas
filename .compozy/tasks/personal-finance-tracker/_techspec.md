# TechSpec: Personal Finance Tracker

## Executive Summary

A single-user personal finance web app implementing the PRD's forecast-and-traffic-light
vision. The system is three deployed parts on free tiers: a **React (TypeScript)
SPA on Vercel**, a **Node (TypeScript) REST API on Render**, and **Supabase
(managed PostgreSQL + Auth)** for durable storage and email/password
authentication (ADR-002, ADR-004). The differentiating logic — month-by-month
balance projection to a configurable horizon and a green/yellow/red traffic light
driven by two rules (monthly investment goal + minimum reserve) — is implemented
as a **pure, on-demand projection module inside the API** (ADR-003). The browser
never computes the math; it renders what the API returns.

The primary trade-off: we recompute the projection on every dashboard load instead
of caching snapshots. For a single user's tiny dataset this cost is negligible, and
it buys guaranteed correctness (no stale/desynchronized projections) plus a pure
function that the Phase 2 what-if sandbox can reuse by passing hypothetical
transactions as extra inputs. Money is handled as integer minor units (centavos)
throughout to avoid floating-point error.

## System Architecture

### Component Overview

- **Web client (React SPA, Vercel)** — Renders the combined dashboard
  (current-month summary + projection timeline with per-month lights), the
  quick-entry forms (transactions, recurring rules, investments), and settings
  (targets, starting balance, horizon). Authenticates with Supabase Auth, stores
  the JWT, and calls the API with it. Pure presentation — no financial computation.
- **API service (Node + Express, TypeScript, Render)** — Validates the Supabase
  JWT on every request, exposes REST endpoints for transactions, recurring rules,
  investments, and settings, and serves the computed dashboard/projection. Hosts
  the **projection module**, the system's core.
- **Projection module (pure TS, inside the API)** — Given starting balance,
  transactions, recurring rules, targets, and a horizon, expands recurring items
  and future-dated transactions into a month-by-month running balance and assigns
  each month a traffic-light color + reason. No I/O, no persistence.
- **Persistence + Auth (Supabase)** — PostgreSQL stores all raw inputs; Supabase
  Auth manages the single email/password account and issues JWTs.

**Data flow (dashboard load):** Web client → `GET /dashboard` with JWT → API
verifies JWT → API loads settings + recurring rules + transactions + investments
from Postgres → projection module computes months + lights → API returns DTO →
client renders.

**External interactions:** Supabase Auth (login/session), Supabase Postgres
(data). No other external systems (no bank/Open Finance, no market quotes — see
PRD Non-Goals).

## Implementation Design

### Core Interfaces

The projection module is the type other components depend on. All money is integer
centavos; all dates are ISO `YYYY-MM` (month granularity) or `YYYY-MM-DD`.

```typescript
type Centavos = number; // integer minor units, never floats

type TrafficColor = "green" | "yellow" | "red";

interface ProjectionInput {
  startingBalance: Centavos;
  horizonMonth: string;            // inclusive end, "YYYY-MM"
  targets: { monthlyInvestmentGoal: Centavos; minimumReserve: Centavos };
  transactions: Transaction[];     // includes future-dated
  recurringRules: RecurringRule[];
  hypotheticals?: Transaction[];   // Phase 2 sandbox; ignored if absent
}

interface MonthProjection {
  month: string;                   // "YYYY-MM"
  income: Centavos;
  expenses: Centavos;
  endingBalance: Centavos;
  investable: Centavos;            // amount fundable toward the goal this month
  light: TrafficColor;
  reason: string;                  // e.g. "below reserve", "investment goal not fully fundable"
}

// Pure, no I/O. Same inputs always yield the same projection.
function buildProjection(input: ProjectionInput): MonthProjection[];
```

Error handling: the API layer (not the pure module) returns `400` for invalid
input shapes (validated at the boundary), `401` for missing/invalid JWT, `404`
for unknown resource ids, and `500` for unexpected failures, using a consistent
`{ error: { code, message } }` envelope.

### Data Models

Core entities (all owned by the single user; `user_id` retained for correctness
even though there is one account):

- **Transaction** — `id`, `user_id`, `type` (`income` | `expense` | `investment`),
  `amount` (Centavos), `category_id` (nullable), `date` (date; may be future),
  `note` (nullable), `created_at`.
- **RecurringRule** — `id`, `user_id`, `type`, `amount` (Centavos), `category_id`,
  `day_of_month`, `start_month`, `end_month` (nullable), `active` (bool), `note`.
- **Category** — `id`, `user_id`, `name`, `archived` (bool).
- **InvestmentBalance** — `id`, `user_id`, `name`, `balance` (Centavos),
  `as_of_date`. (Manual portfolio balances; contributions are Transactions of
  type `investment`.)
- **Settings** — `user_id` (pk), `starting_balance` (Centavos),
  `starting_month`, `horizon_month`, `monthly_investment_goal` (Centavos),
  `minimum_reserve` (Centavos), `currency` (default `BRL`).

DTOs: `DashboardResponse { currentMonth: MonthProjection & { byCategory: {categoryId, name, total}[] }, projection: MonthProjection[], netWorth: Centavos }`.
Request bodies mirror the entities minus server-set fields (`id`, `user_id`,
`created_at`).

### API Endpoints

All endpoints require a valid Supabase JWT. Base path `/api`.

- `GET /api/dashboard` — Combined dashboard: current-month summary (with
  by-category breakdown), full projection to horizon, net worth. `200`.
- `GET /api/transactions?from&to` · `POST /api/transactions` ·
  `PATCH /api/transactions/:id` · `DELETE /api/transactions/:id` — `200/201/204`,
  `400/404`.
- `GET /api/recurring` · `POST /api/recurring` · `PATCH /api/recurring/:id` ·
  `DELETE /api/recurring/:id`.
- `GET /api/categories` · `POST /api/categories` · `PATCH /api/categories/:id`.
- `GET /api/investments` · `POST /api/investments` · `PATCH /api/investments/:id` ·
  `DELETE /api/investments/:id`.
- `GET /api/settings` · `PUT /api/settings` — targets, starting balance, horizon.
- *(Phase 2)* `POST /api/simulate` — body adds `hypotheticals[]`; returns a
  `DashboardResponse` without persisting. Reuses `buildProjection`.

## Integration Points

- **Supabase Auth** — Email/password, single account. Client uses the Supabase JS
  SDK to sign in and obtain a JWT. The API verifies the JWT signature against the
  Supabase project secret/JWKS on each request. No custom auth code (ADR-002).
- **Supabase PostgreSQL** — The API connects via the database URL (connection
  pooling enabled). All persistence goes through it. Errors surface as `500` with
  logged context; transient connection errors are retried once.

## Impact Analysis

| Component | Impact Type | Description and Risk | Required Action |
|-----------|-------------|----------------------|-----------------|
| React SPA (Vercel) | new | Greenfield front-end; risk low | Scaffold Vite + TS, auth + dashboard + forms |
| Node API (Render) | new | Greenfield API hosting the math; core risk is projection correctness | Build Express + TS, projection module, endpoints |
| Projection module | new | Pure financial logic; highest correctness risk | Implement + unit-test thoroughly |
| Supabase project | new | DB schema + auth config; durability/free-tier limits | Provision, create schema, configure auth |
| Shared types package | new | Domain types consumed by both sides; drift risk if bypassed | Define once, import on both sides |

## Testing Approach

### Unit Tests

- **Projection module is the priority** (per agreed strategy). Cover: empty inputs;
  recurring expansion across start/end months; future-dated transactions shifting
  months; green/yellow/red boundaries (negative balance → red, below reserve → red,
  positive-but-goal-not-fundable → yellow, reserve-threatened → yellow, all-clear →
  green); investment contributions reducing investable; centavos integer math (no
  float drift); horizon edges.
- No mocks needed — the module is pure. Feed fixtures, assert `MonthProjection[]`.

### Integration Tests

- A few API-level tests over the real endpoints against a test Postgres schema:
  auth rejection without JWT, create→list round-trips for transactions/recurring,
  and `GET /dashboard` returning a correct projection for a seeded fixture.
- Test data: seeded user, settings, a recurring salary, a couple of transactions.
- No browser E2E (out of scope for the solo maintenance budget).

## Development Sequencing

### Build Order

1. **Supabase project + schema** — provision Postgres, create tables (Settings,
   Category, Transaction, RecurringRule, InvestmentBalance), configure email/password
   auth and the single account. No dependencies.
2. **Shared types** — define domain types and DTOs in TypeScript. No dependencies.
3. **Projection module** — implement `buildProjection` as a pure function.
   Depends on step 2.
4. **Projection unit tests** — exhaustive cases for the math. Depends on step 3.
5. **API service** — Express + TS, JWT verification middleware, persistence layer,
   and resource endpoints (transactions, recurring, categories, investments,
   settings). Depends on steps 1, 2.
6. **`GET /dashboard` endpoint** — wire persistence → `buildProjection` → DTO.
   Depends on steps 3, 5.
7. **API integration tests** — auth + round-trips + dashboard. Depends on steps 5, 6.
8. **React SPA** — Supabase login, dashboard rendering (summary + projection
   timeline + lights), quick-entry forms, recurring/investment/settings screens.
   Depends on steps 2, 5, 6.
9. **Deploy wiring** — Vercel (SPA), Render (API), env config for all three
   providers; verify end to end. Depends on steps 5, 8.
10. *(Phase 2)* **`POST /simulate` + sandbox UI** — reuse `buildProjection` with
    hypotheticals; disposable simulate mode in the SPA. Depends on steps 3, 8.

### Technical Dependencies

- Supabase, Render, and Vercel free-tier accounts provisioned.
- Supabase JWT secret/JWKS available to the API for verification.
- Database connection string (pooled) available to the API.

## Monitoring and Observability

- **Logs:** structured API logs with fields `requestId`, `route`, `userId`,
  `status`, `durationMs`; log projection failures with input summary (counts, not
  amounts) for debugging.
- **Metrics (lightweight):** rely on Render's built-in request/latency dashboards
  and Supabase's database dashboard; no custom metrics stack (YAGNI for one user).
- **Alerting:** none automated at MVP; the owner notices issues directly. Supabase
  automated backups guard against data loss.

## Technical Considerations

### Key Decisions

- **Decision:** On-demand projection in the API (ADR-003).
  **Rationale:** guaranteed correctness, reusable pure function for the sandbox.
  **Trade-off:** recompute per load. **Rejected:** stored snapshots (stale risk),
  client-side compute (logic duplication).
- **Decision:** Supabase + Render + Vercel (ADR-002).
  **Rationale:** free, durable, auth with no custom code, clean separation.
  **Trade-off:** three providers; Render cold starts. **Rejected:** all-Render
  (hand-rolled auth), Vercel serverless (diverges from classic Node API).
- **Decision:** TypeScript everywhere with shared domain types (ADR-004).
  **Rationale:** compile-time safety on money math; prevents front/back drift.
  **Trade-off:** build step. **Rejected:** plain JS, TS-only-backend.
- **Decision:** Money as integer centavos. **Rationale:** avoid float error.
  **Trade-off:** explicit formatting at the UI boundary.

### Known Risks

- **Traffic-light severity rule** when both goal and reserve are partially affected
  is a PRD Open Question (medium likelihood of rework). *Mitigation:* isolate the
  rule in the pure module behind tests; finalize default precedence (red > yellow >
  green) before build.
- **Projection drift** if recurring rules go stale (PRD risk). *Mitigation:*
  first-class recurring editing; expose projected-vs-actual in a later phase.
- **Render free-tier cold starts** add first-request latency. *Mitigation:*
  acceptable for personal use; optional light keep-warm later.

## Architecture Decision Records

- [ADR-001: Forecast-and-traffic-light engine as the MVP core, with layered rollout](adrs/adr-001.md) — Projection + dual-rule traffic light is the MVP core; sandbox and charts deferred to Phase 2.
- [ADR-002: Deployment and persistence stack — Supabase + Render + Vercel](adrs/adr-002.md) — Supabase (Postgres+Auth), Render (Node API), Vercel (React); free, durable, no custom auth.
- [ADR-003: On-demand projection and traffic-light computation in the API](adrs/adr-003.md) — Compute the projection per request in a pure API module; no stored snapshots.
- [ADR-004: TypeScript across front-end and back-end with shared types](adrs/adr-004.md) — TS on both sides with shared domain types; money as integer centavos.
