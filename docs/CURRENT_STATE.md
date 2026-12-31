# DeFire — Cold-Start Briefing (Current State)

> **Read this FIRST in every new agent session (Gemini Pro or Claude Pro).**
> This document exists so a brand-new agent instance can resume immediately **without backtracking, reversing settled decisions, or making unverified assumptions**.
> Update this file at the end of every session alongside [`docs/SESSION_LOG.md`](SESSION_LOG.md).

---

## 1. Settled Decisions (DO NOT Revisit Without Explicit User Request)

Do **not** propose switching or rewriting any of the following—they were explicitly decided with the user and logged as ADRs:

| Area | Settled Choice | Reference |
| --- | --- | --- |
| **Tech Stack** | End-to-end TypeScript monorepo (`pnpm` workspaces), Next.js web app, Vitest tests | [ADR-0002](decisions/0002-typescript-monorepo-architecture.md) |
| **Database & Hosting** | Local-first SQLite + Drizzle ORM (runs natively or via Docker Compose on Mac Mini); portable Dockerfile ready for Google Cloud Run later. **No cloud vendor lock-in.** | [ADR-0003](decisions/0003-local-first-portable-storage-and-hosting.md) |
| **Money & Math** | Deterministic TypeScript simulation engine in `packages/engine` using **integer cents (`Cents`)** for all monetary amounts. **Never use LLM arithmetic or floating-point dollars.** | [ADR-0004](decisions/0004-deterministic-financial-engine-and-money-representation.md) |
| **Data Ingestion** | Pluggable `DataConnector` interface supporting: (1) Manual entry / JSON, (2) File exports (Monarch CSV, brokerage CSV/OFX), (3) Monarch Money MCP bridge, (4) Plaid (free/dev tier). | [ADR-0005](decisions/0005-multi-source-data-ingestion-strategy.md) |
| **AI Querying** | Local MCP server (`packages/mcp-server`) exposing read-only DB queries + ephemeral deterministic engine tools to both Claude Pro and Gemini Pro. | [ADR-0001](decisions/0001-dual-ai-collaboration-and-adr-governance.md), [ADR-0006](decisions/0006-fire-domain-modeling-pillars.md) |
| **Dual-AI Governance** | `AGENTS.md` is canonical; `CLAUDE.md` and `GEMINI.md` are thin pointers. Every major decision requires an ADR in `docs/decisions/` and every session updates `docs/SESSION_LOG.md` & `docs/CURRENT_STATE.md`. | [ADR-0001](decisions/0001-dual-ai-collaboration-and-adr-governance.md) |

---

## 2. Anti-Assumptions Checklist (Do NOT Assume These!)

Any new agent MUST respect these domain guardrails:

1. **Two-spouse household, early-40s US FIRE:** Never model a single individual or assume standard age-65 retirement. Both spouses have independent ages, retirement dates, Social Security benefits, Medicare-at-65 transitions, and death ages.
2. **Pre-Medicare ACA Bridge is First-Class:** Retiring in early 40s means 20–25 years on US ACA Marketplace plans. Never use a flat "healthcare = $500/mo" placeholder in scenario math; always model age-curve scaling, MAGI-driven subsidies, and configurable post-2025 subsidy cliff vs. 8.5% cap regimes.
3. **Multi-State Living:** Never hardcode a single state. Residency is a year-by-year timeline with state tax rules, cost-of-living multipliers, and ACA rating-area cost factors.
4. **Mortgage Affects MAGI & ACA:** Never analyze mortgage payoff purely as interest-rate vs. market-return arbitrage. Paying a mortgage in early retirement forces higher withdrawals → higher MAGI → potential ACA subsidy loss.
5. **End-of-Life Asymmetry:** Never assume both spouses die in the same year. Model the transition from MFJ → Single filing ("widow's tax penalty"), Social Security survivor step-down, and late-life Long-Term Care (LTC) shocks.
6. **Two Lifecycle Modes:** DeFire serves both **Pre-FIRE Planning (Today → Retirement)** AND **Post-FIRE Management (Retirement → End of Life)**. Keep the data model compatible with actual-vs-plan tracking and annual MAGI/withdrawal execution.
7. **Seed Data is Synthetic:** Any household numbers in `packages/db/src/seed.ts` are **anonymized placeholders**. Never treat seed numbers as the user's real finances, and never commit real personal financial data to Git.

See [`docs/ASSUMPTIONS.md`](ASSUMPTIONS.md) for the full register of confirmed requirements vs. modeling placeholders.

---

## 3. What Is Built & Verified Right Now

- **Phase 0 (Foundation & Scaffold):** Complete.
  - `@defire/domain`: Zod schemas & TypeScript types for `Cents`, `Household`, `Account`, `Mortgage`, `ResidencyPeriod`, `StateTaxProfile`, `HealthcarePlan`, `Scenario`, `ProjectionResult`, and `DataConnector`.
  - `@defire/engine`: Pure deterministic calculators for mortgage amortization/payoff comparison, early-40s ACA & Medicare/IRMAA estimation, multi-state & federal tax estimation, year-by-year accumulation→retirement→end-of-life projection, and multi-scenario comparison, backed by Vitest unit tests.
  - `@defire/db`: Drizzle ORM + SQLite (`@libsql/client` local file `file:./data/defire.db`) schema, repository functions, and synthetic early-40s couple seed script.
  - `@defire/ingestion`: `DataConnector` registry, Manual JSON importer, CSV account importer (with Monarch-friendly column mapping), and typed adapter contracts/stubs for Monarch Money MCP and Plaid.
  - `@defire/mcp-server`: Runnable stdio MCP server exposing 6 deterministic tools (`get_financial_snapshot`, `list_scenarios`, `run_projection`, `compare_scenarios`, `analyze_mortgage_payoff`, `estimate_aca_healthcare`).
  - `apps/web`: Next.js App Router dashboard displaying seeded household snapshot, multi-scenario comparison, mortgage payoff analysis, and early-40s ACA healthcare bridge preview via live `@defire/db` + `@defire/engine`.
  - Infrastructure: Multi-stage `Dockerfile` (Mac Mini & Google Cloud Run ready) and `docker-compose.yml`.

---

## 4. Next Concrete Tasks (Pick Up Here)

Before starting a new task, confirm priority with the user if they gave a specific request; otherwise proceed in order from Phase 1 in [`docs/ROADMAP.md`](ROADMAP.md):

1. **Account, Mortgage & Household Editor UI + API (`apps/web` + `packages/db`)**
   - Build CRUD API routes and UI forms so the user can enter their real local household data (stored only in gitignored `./data/defire.db`).
   - Acceptance: User can add/edit/delete accounts (with cost basis & tax bucket), mortgages, and residency timeline entries, and see projections update immediately.
2. **Monarch Money CSV & MCP Ingestion (`packages/ingestion`)**
   - Add real Monarch CSV account-balance / net-worth export parsing with fixture tests, and implement the configurable Monarch Money MCP bridge client.
   - Acceptance: Importing a Monarch CSV fixture updates account snapshots idempotently with validation errors surfaced cleanly.
3. **Engine Deepening — Phase 2 (`packages/engine`)**
   - Expand Roth conversion ladder 5-year seasoning queue, full federal LTCG stacking, and complete 50-state tax profile table (log an ADR documenting tax-year source tables).
   - Acceptance: Unit tests cover MFJ→Single survivor shift, 400% FPL ACA cliff edge cases, and Roth ladder pre-59½ penalty avoidance.
