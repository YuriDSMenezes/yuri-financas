# PRD: Personal Finance Tracker

## Overview

A single private place for one person to manage their entire financial picture —
income, expenses, spending categories, and investments — and to answer one
question that ordinary expense apps cannot: **"If I make this expense next month,
what happens to my plan?"**

The product's heart is a forward-looking **traffic light**. The owner sets two
targets — a **monthly investment goal** and a **minimum cash reserve** — and the
app projects the account balance month by month to the end of the year. Each
month shows green, yellow, or red:

- **Green** — the month comfortably meets both targets.
- **Yellow** — the balance stays positive, but a planned expense eats into the
  monthly investment goal or threatens the minimum reserve. The owner is still
  "okay," but is losing investment capacity.
- **Red** — the balance goes negative or breaks the minimum reserve.

This directly serves the owner's scenario: *"By year-end I'm R$10k positive from
my income; if next month I spend R$1k, it won't make me negative, but it turns
yellow because I lose part of what I could invest that month."*

**Who it is for:** a single owner using it personally. **Why it is valuable:** it
turns scattered, after-the-fact bookkeeping into a forward-looking decision tool
that protects the owner's ability to invest — while staying completely free to
run.

## Goals

- Give the owner one place to record all income, expenses, categories, and
  investments, with logging fast enough to capture daily purchases.
- Make the future impact of any expense on **investment capacity** and **cash
  reserve** visible at a glance via the month-by-month traffic light.
- Project the balance reliably to year-end with minimal manual effort, by
  automating recurring items.
- Keep the owner's data durable and private, at zero cost.
- **Milestone:** a usable MVP (combined dashboard + traffic light + logging) is
  the Phase 1 target; the what-if sandbox and richer charts follow in Phase 2.

## User Stories

**Primary persona — The Owner (single user managing personal finances):**

- As the owner, I want to log a purchase in just a couple of taps on my phone so
  that recording daily spending never feels like a chore.
- As the owner, I want my fixed income and bills to post automatically each month
  so that I only manually enter the variable purchases.
- As the owner, I want to set a monthly investment goal and a minimum reserve so
  that the app knows what "doing well" means for me.
- As the owner, I want to open one dashboard and see this month's summary plus a
  projection of every month to year-end, each with a green/yellow/red light, so
  that I instantly know where things get tight.
- As the owner, I want to enter a future expense and watch the affected months
  recalculate so that I can decide before I commit.
- As the owner, I want to record investment contributions and update my portfolio
  balance so that I can watch my net worth grow over time.
- As the owner, I want to see how much I spend by category so that I know where my
  money actually goes.
- As the owner, I want my data saved somewhere I won't lose it so that a phone
  loss or browser reset never wipes my financial history.

## Core Features

Grouped by priority. Phase 1 features are the MVP.

**1. Quick transaction entry (Phase 1) — highest priority**
- Record income and expenses with the fewest possible steps: amount, category,
  date (defaults to today), optional note.
- Mobile-first form optimized for on-the-spot entry of daily purchases.
- Every transaction feeds the projection and traffic light immediately.

**2. Recurring transactions (Phase 1)**
- Define fixed items (salary, rent, subscriptions) that post automatically on a
  schedule, so the owner only types variable purchases.
- Editable and pausable; changes flow into future projections.

**3. Categories (Phase 1)**
- Assign each transaction to a category; manage a personal category list.
- Categories power the spending breakdown.

**4. Targets: monthly investment goal + minimum reserve (Phase 1)**
- Owner-configurable monthly investment goal and minimum cash reserve.
- These two rules jointly drive the traffic light (see ADR-001).

**5. Month-by-month projection to year-end (Phase 1)**
- Projects the running balance for each month from now to a configurable horizon
  (default: end of the current year), using recurring items and any future-dated
  transactions.

**6. Traffic light (Phase 1) — the differentiator**
- Each projected month is green, yellow, or red per the dual-rule logic above.
- Yellow specifically signals "still positive, but losing investment capacity or
  nearing the reserve" — the owner's central need.

**7. Combined dashboard (Phase 1)**
- One screen: current-month summary (income, expenses, spending by category,
  amount available to invest now, this month's light) on top; the month-by-month
  projection to year-end below.

**8. Future-dated transactions as real "what-if" (Phase 1)**
- Logging an expense with a future date recalculates the projection and the
  affected months' lights automatically — no separate screen needed. The owner
  can delete it if it was only a test.

**9. Investments: contributions + manual portfolio balance (Phase 1)**
- Record contributions as an "investment" outflow and see how much can be invested
  per month.
- Manually record the current balance of each investment to track total net worth.
- No automatic quotes or return calculation (see Non-Goals).

**10. Disposable what-if sandbox (Phase 2)**
- A "simulate" mode to test a hypothetical expense and see the impact on the
  projection and lights **without** touching real data; discard when done.

**11. Spending charts (Phase 2)**
- Visual breakdown of spending by category and over time.

## User Experience

**Onboarding (first contact):**
1. Owner signs in to a private account.
2. Sets the two targets: monthly investment goal and minimum reserve, and the
   current balance to start from.
3. Adds a few recurring items (salary, main bills).
4. Lands on the dashboard, already showing a projection and lights.

**Daily use:**
- The owner opens the dashboard, glances at this month's light and the projected
  months. To log a purchase, they tap "add," enter amount + category, and save —
  done in seconds, optimized for mobile.

**Decision moment:**
- Considering a purchase next month, the owner adds it as a future-dated
  transaction and immediately sees which months shift to yellow or red, then keeps
  or deletes it. (In Phase 2, they do this in the sandbox without saving.)

**UX considerations:**
- Mobile-first; fast entry is the make-or-break interaction.
- The traffic light must be instantly legible — color plus a short reason
  ("eats into investment goal" / "below reserve").
- Minimal typing: defaults (today's date, last-used category) and recurring
  automation reduce effort.
- Accessibility: do not rely on color alone — pair each light with a label/icon so
  meaning survives color-blindness.

## High-Level Technical Constraints

- **Zero cost:** all components must run on free hosting and free managed storage
  for a personal-use, single-user app.
- **Stack boundary (owner-mandated):** Node.js back-end, React front-end.
- **Data durability:** financial history must persist in managed storage that
  survives device loss or browser reset — never only in the browser.
- **Privacy:** data is personal and private to the single owner; access is
  protected by authentication.
- **Configurability:** targets (investment goal, minimum reserve) and the
  projection horizon must be owner-adjustable.
- **Responsiveness:** logging a transaction and seeing the dashboard/projection
  update must feel immediate.

Implementation choices (specific database, hosting provider, frameworks, schema,
APIs) are deliberately out of scope here and belong in the TechSpec.

## Non-Goals (Out of Scope)

- **Automatic bank/Open Finance integration** and automatic transaction import
  (CSV or otherwise) — entry is recurring + manual for now.
- **Automatic investment quotes, market value, or return/performance calculation**
  — portfolio balances are entered manually.
- **Multi-user, sharing, or collaboration** — strictly single-owner.
- **Multi-currency** — single currency (R$) assumed.
- **AI-based auto-categorization.**
- **Native mobile apps** — a mobile-friendly web app suffices.
- **Tax reporting, bill pay, or moving real money** — this is a tracking and
  planning tool, never a tool that executes transactions.

## Phased Rollout Plan

### MVP (Phase 1)
- Quick manual entry + recurring transactions + categories.
- Targets (investment goal + minimum reserve).
- Month-by-month projection to year-end.
- Traffic light (dual-rule).
- Combined dashboard.
- Future-dated transactions as real what-if.
- Investments: contributions + manual portfolio balance.
- Private authentication and durable storage.
- **Success criteria to proceed:** the owner uses it as their sole finance
  tracker for daily logging, trusts the projection, and the traffic light
  correctly reflects investment-capacity and reserve impact.

### Phase 2
- Disposable what-if sandbox.
- Spending-by-category and over-time charts.
- Alert-threshold tuning and refinements based on real usage.
- **Success criteria to proceed:** the owner runs hypotheticals in the sandbox
  instead of creating-and-deleting real transactions, and uses charts to adjust
  spending.

### Phase 3 (candidate / not committed)
- Convenience automation to reduce entry effort further (e.g., import) — only if
  manual + recurring proves too tedious in practice.
- Longer projection horizons / yearly rollover.
- **Long-term success:** the owner maintains an unbroken financial history and
  consistently protects their monthly investment capacity.

## Success Metrics

- **Adoption (for the owner):** daily/near-daily logging sustained over weeks;
  this becomes the single source of truth for personal finances.
- **Effort:** a typical purchase is logged in just a few seconds / a couple of
  taps; the share of transactions entered automatically via recurring rules is
  high.
- **Decision value:** the owner consults the traffic light before discretionary
  spending, and avoids months unexpectedly turning red.
- **Trust:** projected month-end balances match actuals closely as months close.
- **Durability:** zero data-loss incidents; history remains intact across devices.
- **Cost:** running cost stays at R$0.

## Risks and Mitigations

- **Manual-entry fatigue** could break the daily-logging habit and degrade
  projection accuracy.
  *Mitigation:* recurring automation removes most fixed entries; the quick-entry
  form is ruthlessly minimal and mobile-first.
- **Projection drift** if recurring items fall out of date, eroding trust in the
  traffic light.
  *Mitigation:* make recurring setup/editing first-class and easy; surface
  projected-vs-actual so drift is visible.
- **Free-tier limitations** (e.g., storage limits, idle spin-down) may affect
  availability or capacity.
  *Mitigation:* a single-user finance dataset is tiny; choose providers with
  durable storage and backups (decided in TechSpec).
- **Scope creep** toward bank integrations and portfolio analytics could stall the
  MVP.
  *Mitigation:* Non-Goals are explicit; ADR-001 fixes the layered sequence.
- **Single maintainer** — limited time to build and maintain alone.
  *Mitigation:* the layered plan ships the differentiator first and keeps surface
  area small.

## Architecture Decision Records

- [ADR-001: Forecast-and-traffic-light engine as the MVP core, with layered rollout](adrs/adr-001.md)
  — Make the projection + dual-rule traffic light the MVP core; defer the
  disposable what-if sandbox and charts to Phase 2.

## Open Questions

- **Authentication model:** simplest acceptable sign-in for a single private user
  (e.g., single password vs. an account login) — to be confirmed in TechSpec.
- **Yellow threshold nuance:** when both the investment goal and the reserve are
  partially affected at once, how should severity be ranked or combined into one
  color? Needs a precise rule before Phase 1 build.
- **Projection horizon default:** end of current year vs. rolling 12 months — start
  with year-end; confirm whether year rollover is needed.
- **"Available to invest now":** exact definition of the monthly investable amount
  shown on the dashboard (income − expenses − reserve top-up?) to align with the
  traffic-light math.
- **Recurring edge cases:** how to handle a recurring item whose amount varies
  month to month (e.g., a bill that changes).
