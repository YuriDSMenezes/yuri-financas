# Personal Finance Tracker — Task List

## Tasks

| # | Title | Status | Complexity | Dependencies |
|---|-------|--------|------------|--------------|
| 01 | Provision Supabase: database schema + email/password auth | completed | medium | — |
| 02 | Shared TypeScript domain types (entities + DTOs) | completed | low | — |
| 03 | Pure `buildProjection` module + traffic-light unit tests | completed | high | task_02 |
| 04 | API scaffold (Express + TS) + Supabase JWT middleware | completed | medium | task_02 |
| 05 | Persistence + CRUD endpoints: transactions & categories | completed | medium | task_01, task_04 |
| 06 | CRUD endpoints: recurring rules, investments, settings | completed | medium | task_01, task_04 |
| 07 | `GET /api/dashboard` endpoint (persistence → projection → DTO) | completed | medium | task_03, task_05, task_06 |
| 08 | React app shell + Supabase email/password auth + API client | completed | medium | task_02 |
| 09 | Dashboard UI: month summary + projection timeline with lights | completed | high | task_07, task_08 |
| 10 | Quick-entry forms: transactions & recurring rules | completed | medium | task_05, task_06, task_08 |
| 11 | Investments + settings/targets screens | completed | medium | task_06, task_08 |
| 12 | Deployment: Vercel + Render + env config + end-to-end verify | pending | medium | task_07, task_09, task_10, task_11 |
| 13 | (Phase 2) `POST /api/simulate` sandbox endpoint | pending | low | task_03, task_07 |
| 14 | (Phase 2) Disposable what-if sandbox UI | pending | medium | task_09, task_13 |
