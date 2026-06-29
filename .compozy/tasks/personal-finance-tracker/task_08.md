---
status: completed
title: React app shell + Supabase email/password auth + API client
type: frontend
complexity: medium
dependencies:
  - task_02
---

# Task 8: React app shell + Supabase email/password auth + API client

## Overview
Scaffold the React (TypeScript, Vite) single-page app: the application shell,
routing, an authenticated API client that attaches the Supabase JWT, and the
email/password login flow with session persistence. Every other screen mounts
inside this shell behind authentication.

<critical>
- ALWAYS READ the PRD and TechSpec before starting
- REFERENCE TECHSPEC for implementation details — do not duplicate here
- FOCUS ON "WHAT" — describe what needs to be accomplished, not how
- MINIMIZE CODE — show code only to illustrate current structure or problem areas
- TESTS REQUIRED — every task MUST include tests in deliverables
</critical>

<requirements>
- MUST scaffold a React + TypeScript (Vite) SPA importing shared types from task_02.
- MUST implement Supabase email/password sign-in and session persistence using the Supabase JS SDK (ADR-002).
- MUST gate all app routes behind authentication, redirecting unauthenticated users to login.
- MUST provide an API client that attaches the current JWT to every request and surfaces the `{ error: { code, message } }` envelope.
- MUST be mobile-first per the PRD "User Experience" section (responsive shell, touch-friendly).
- MUST NOT perform any financial computation client-side (ADR-003) — render server data only.
</requirements>

## Subtasks
- [x] 8.1 Scaffold the Vite React + TS app and base layout/navigation shell.
- [x] 8.2 Implement Supabase email/password login and session handling.
- [x] 8.3 Implement route guarding for authenticated-only screens.
- [x] 8.4 Implement the JWT-attaching API client with error handling.
- [x] 8.5 Write component/integration tests for auth and the API client.

## Implementation Details
Create the web app (e.g., `apps/web/`) with an auth context/provider, a protected
route wrapper, and `apps/web/src/api/client.ts`. Use the Supabase JS SDK for auth.
Reference TechSpec "System Architecture" (client responsibilities) and the PRD
"User Experience" for mobile-first onboarding/login.

### Relevant Files
- `apps/web/src/main.tsx`, `apps/web/src/App.tsx` — app shell + routing (to create).
- `apps/web/src/auth/` — Supabase auth context + protected routes (to create).
- `apps/web/src/api/client.ts` — JWT-attaching API client (to create).

### Dependent Files
- Dashboard UI (task_09), forms (task_10), settings/investments (task_11) — mount in this shell and use the API client.
- Deployment (task_12) — deploys this app to Vercel.

### Related ADRs
- [ADR-002: Deployment and persistence stack](adrs/adr-002.md) — Vercel + Supabase Auth.
- [ADR-004: TypeScript with shared types](adrs/adr-004.md) — shared types on the client.

## Deliverables
- A running React + TS SPA shell with mobile-first layout.
- Supabase email/password login with session persistence and route guarding.
- A JWT-attaching API client.
- Unit tests with 80%+ coverage **(REQUIRED)** for the API client and auth guard.
- Integration tests **(REQUIRED)** — login flow and redirect of unauthenticated users.

## Tests
- Unit tests:
  - [x] API client attaches the current JWT to outgoing requests.
  - [x] API client surfaces a server `{ error: { code, message } }` as a typed error.
  - [x] Protected route redirects to login when no session exists.
- Integration tests:
  - [x] Successful email/password login lands on the dashboard route and persists the session across reload.
  - [x] An expired/absent session redirects to login.
- Test coverage target: >=80%
- All tests must pass

## Success Criteria
- All tests passing
- Test coverage >=80%
- Owner can log in with email/password and reach a protected shell
- API client consistently attaches the JWT; no client-side financial math
