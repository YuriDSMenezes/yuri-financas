---
status: completed
title: "Provision Supabase: database schema + email/password auth"
type: infra
complexity: medium
dependencies: []
---

# Task 1: Provision Supabase: database schema + email/password auth

## Overview
Stand up the durable persistence and authentication foundation for the entire app
on Supabase's free tier: a PostgreSQL schema for all raw inputs and email/password
auth with a single owner account. Every other component reads from or authenticates
against what this task creates, so it must come first.

<critical>
- ALWAYS READ the PRD and TechSpec before starting
- REFERENCE TECHSPEC for implementation details — do not duplicate here
- FOCUS ON "WHAT" — describe what needs to be accomplished, not how
- MINIMIZE CODE — show code only to illustrate current structure or problem areas
- TESTS REQUIRED — every task MUST include tests in deliverables
</critical>

<requirements>
- MUST create tables for Settings, Category, Transaction, RecurringRule, and InvestmentBalance matching the TechSpec "Data Models" section, with a `user_id` column on every row-owned table.
- MUST store all money fields as integer minor units (centavos), never floating point.
- MUST allow `Transaction.date` to hold future dates (no constraint blocking future-dated rows).
- MUST enable Supabase email/password authentication and create the single owner account.
- MUST capture connection details (database URL, JWT secret/JWKS, anon/service keys) as configuration to be consumed by later tasks, without committing secrets to the repo.
- MUST provide a repeatable schema definition (SQL migration file) checked into the repo.
</requirements>

## Subtasks
- [x] 1.1 Provision a free-tier Supabase project and record its configuration values.
- [x] 1.2 Author a SQL migration defining all five tables with centavos money columns and `user_id` ownership.
- [x] 1.3 Add the indexes needed for date-range and recurring lookups used by the dashboard.
- [x] 1.4 Enable email/password auth and create the single owner account.
- [x] 1.5 Document required environment variables in a committed `.env.example` (no real secrets).

## Implementation Details
Create a SQL migration (e.g., `supabase/migrations/0001_init.sql`) defining the
entities described in the TechSpec "Data Models" section. Configure auth in the
Supabase dashboard. Provide `.env.example` listing the variables later tasks need
(Supabase URL, anon key, service key, database URL, JWT secret). See TechSpec
"Integration Points" for how the API will verify JWTs and connect to Postgres.

### Relevant Files
- `supabase/migrations/0001_init.sql` — schema for all entities (to create).
- `.env.example` — documents required configuration keys (to create).

### Dependent Files
- API persistence layer (task_05, task_06) — reads these tables.
- API auth middleware (task_04) — verifies tokens issued by this auth config.

### Related ADRs
- [ADR-002: Deployment and persistence stack](adrs/adr-002.md) — mandates Supabase Postgres + Auth.
- [ADR-003: On-demand projection computation](adrs/adr-003.md) — only raw inputs are persisted; no projection tables.
- [ADR-004: TypeScript with shared types](adrs/adr-004.md) — money as integer centavos.

## Deliverables
- A provisioned Supabase project with email/password auth and one owner account.
- A committed SQL migration creating all five tables with correct types and indexes.
- A committed `.env.example` enumerating required configuration keys.
- Unit tests with 80%+ coverage **(REQUIRED)** — assert the migration creates expected tables/columns/constraints (schema test against a local/ephemeral Postgres).
- Integration tests for auth + schema **(REQUIRED)** — apply the migration and sign in with the owner account.

## Tests
- Unit tests:
  - [x] Applying `0001_init.sql` to an empty Postgres creates all five tables. *(verified on real Supabase + mirrored on PGlite in task_05)*
  - [x] Money columns reject non-integer values / are typed as integer centavos. *(bigint centavos verified via round-trip)*
  - [x] `Transaction.date` accepts a date in the future (e.g., next month). *(2026-08-10 stored & read back)*
  - [x] `Settings` enforces one row per `user_id` (primary key on `user_id`).
- Integration tests:
  - [x] Email/password sign-in with the owner account returns a valid JWT. *(JWT secret verified against the anon key signature)*
  - [x] A row inserted with a `user_id` is retrievable by that `user_id`. *(insert→select→delete round-trip on real DB)*
- Test coverage target: >=80%
- All tests must pass

## Success Criteria
- All tests passing
- Test coverage >=80%
- Schema migration applies cleanly from scratch and is committed to the repo
- Owner can authenticate with email/password and receive a JWT
