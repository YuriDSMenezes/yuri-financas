---
status: pending
title: Deployment — Vercel + Render + env config + end-to-end verify
type: infra
complexity: medium
dependencies:
  - task_07
  - task_09
  - task_10
  - task_11
---

# Task 12: Deployment — Vercel + Render + env config + end-to-end verify

## Overview
Deploy the three parts on their free tiers and verify the whole flow end to end:
React SPA on Vercel, Node API on Render, both wired to Supabase via environment
configuration. This makes the app reachable from the owner's phone with durable
data.

<critical>
- ALWAYS READ the PRD and TechSpec before starting
- REFERENCE TECHSPEC for implementation details — do not duplicate here
- FOCUS ON "WHAT" — describe what needs to be accomplished, not how
- MINIMIZE CODE — show code only to illustrate current structure or problem areas
- TESTS REQUIRED — every task MUST include tests in deliverables
</critical>

<requirements>
- MUST deploy the React SPA to Vercel and the Node API to Render on free tiers (ADR-002).
- MUST configure all environment variables (Supabase URL/keys, database URL, JWT secret, API base URL) via provider settings, with no secrets committed.
- MUST configure CORS so the Vercel front-end can call the Render API securely.
- MUST verify the end-to-end flow on the deployed environment: login → add entries → dashboard projection/lights → data persists across sessions/devices.
- MUST document the deploy/config steps so a redeploy is repeatable.
- SHOULD address Render free-tier cold start expectations in the docs (PRD/TechSpec risk).
</requirements>

## Subtasks
- [ ] 12.1 Configure and deploy the Node API to Render with env vars.
- [ ] 12.2 Configure and deploy the React SPA to Vercel with the API base URL.
- [ ] 12.3 Configure CORS and verify auth works against the deployed API.
- [ ] 12.4 Run an end-to-end smoke check on the live environment.
- [ ] 12.5 Document the deployment and configuration steps.

## Implementation Details
Add deploy configuration (e.g., `apps/api` Render service settings, `apps/web`
Vercel project, `render.yaml`/`vercel.json` if used) and a `DEPLOY.md`. Reference
TechSpec "Integration Points" and "Development Sequencing" (deploy wiring) and
ADR-002 for the provider split.

### Relevant Files
- `DEPLOY.md` — deployment and env configuration steps (to create).
- `apps/web/vercel.json` / `apps/api/render.yaml` — provider config if used (to create).

### Dependent Files
- `.env.example` (task_01) — the keys configured here.
- All API and web code (task_04–task_11) — what gets deployed.

### Related ADRs
- [ADR-002: Deployment and persistence stack](adrs/adr-002.md) — Vercel + Render + Supabase.

## Deliverables
- A live React SPA (Vercel) and Node API (Render) wired to Supabase.
- Documented, repeatable deployment and environment configuration.
- Unit tests with 80%+ coverage **(REQUIRED)** — config/CORS helper validation (e.g., required env vars present, allowed origins parsed correctly).
- Integration tests **(REQUIRED)** — an end-to-end smoke test (login → create transaction → dashboard reflects it) runnable against the deployed or a staging environment.

## Tests
- Unit tests:
  - [ ] Config loader throws a clear error when a required env var is missing.
  - [ ] CORS configuration allows the Vercel origin and rejects an unlisted origin.
- Integration tests:
  - [ ] End-to-end smoke: authenticate, create a transaction, and confirm the dashboard reflects it against the deployed API.
  - [ ] Data persists: re-login in a fresh session and the previously created data is present.
- Test coverage target: >=80%
- All tests must pass

## Success Criteria
- All tests passing
- Test coverage >=80%
- The app is reachable from a phone; data persists across sessions/devices
- Deployment steps are documented and repeatable; no secrets committed
