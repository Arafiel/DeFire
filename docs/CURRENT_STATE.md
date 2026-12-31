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
| **2026 Tax / ACA / Snowbird Baseline** | Enacted 2025–2026 law (OBBBA P.L. 119-21, expired enhanced ACA subsidies / 400% cliff return, uncapped APTC clawback, Notice 2026-5 Bronze+HSA eligibility, 1-yr HHS FPL lag, RMD age 75, WA 2028 tax, FL Amendment 3, CA/NJ HSA non-conformity) + Risk-Based Guardrails + Snowbird domicile/day-count modeling are stored permanently in `docs/research/` & `docs/DESIGN_PROPOSAL.md`. **Do NOT redo this research.** | [ADR-0007](decisions/0007-2026-tax-aca-snowbird-research-baseline.md) |
| **Priority States (`REQ-14`)** | Currently live in **`MA`**, possible pre-retirement move to **`CA`**, potential snowbirding in **`HI`**. Prioritize exact `MA` (5%+4% >`$1.108M`, 8.5% STCG, `$2M` estate tax, 2:1 ACA age curve, ConnectorCare), `CA` (13.3%, ordinary LTCG, HSA non-conformity, Covered CA, 100% double step-up), and `HI` (`>200`-day residency vs. `<180`-day `11%` TAT+GET, 7.25% HARPTA/LTCG, Kaiser/BlueCard portability, +15% HI FPL if domiciled). | [SNOWBIRD_MULTISTATE_FIRE.md §5](research/SNOWBIRD_MULTISTATE_FIRE.md), [ASSUMPTIONS.md](ASSUMPTIONS.md) |

---

## 2. Anti-Assumptions Checklist (Do NOT Assume These!)

Any new agent MUST respect these domain guardrails:

1. **Two-spouse household, early-40s US FIRE:** Never model a single individual or assume standard age-65 retirement. Both spouses have independent ages, retirement dates, Social Security benefits, Medicare-at-65 transitions, and death ages.
2. **Pre-Medicare ACA Bridge is First-Class (2026 Law):** Retiring in early 40s means 20–25 years on US ACA Marketplace plans. Enhanced subsidies **expired Dec 31, 2025**: the **400% FPL cliff (`$84,600` in 2026 / `$86,560` in 2027, 1-yr FPL lag)** AND **uncapped excess APTC repayment** are current law, while **all ACA Bronze/Catastrophic plans are HSA-eligible** starting Jan 1, 2026 (Notice 2026-5). Never assume an 8.5% cap by default!
3. **Multi-State & Snowbird Living:** Never assume single-state residency or that `<183` days makes you safe everywhere (CA uses subjective *Bragg* closest-connection; NY/MA/NJ/OR audit PPA + 184/201 partial days; only 14% of on-exchange ACA plans are PPOs; Medicare Advantage forces disenrollment after >6 consecutive months away).
4. **Mortgage Affects MAGI & ACA:** Never analyze mortgage payoff purely as interest-rate vs. market-return arbitrage. Paying a mortgage in early retirement forces higher withdrawals → higher MAGI → 22%–31%+ effective tax+PTC drag or an infinite cliff breach.
5. **End-of-Life Asymmetry:** Never assume both spouses die in the same year. Model the transition from MFJ → Single filing ("widow's tax penalty"), Social Security survivor step-down, RMD age **75** (1960+ birth years), age-63+ IRMAA lookback, and late-life Long-Term Care (LTC) shocks.
6. **Two Lifecycle Modes:** DeFire serves both **Pre-FIRE Planning (`Plan`)** AND **Post-FIRE Management (`Operate / This Year`)** with Dual-Lens (`At-a-Glance` vs. `Workbench`) UX.
7. **Seed Data is Synthetic & Never Overwrite Cost Basis:** Numbers in `packages/db/src/seed.ts` are **anonymized placeholders**. Never commit real personal financial data to Git, and never let live aggregators overwrite known `costBasisCents` with `null`/`0`.

See [`docs/ASSUMPTIONS.md`](ASSUMPTIONS.md) and [`docs/research/README.md`](research/README.md) for the full reusable knowledge base.

---

## 3. What Is Built & Verified Right Now

- **Phase 0 (Foundation & Scaffold):** Complete & pushed to `origin/main` (`Arafiel/DeFire`).
  - `@defire/domain`, `@defire/engine` (7 Vitest tests), `@defire/db` (Drizzle + local SQLite `./data/defire.db` + synthetic early-40s couple & 4 scenarios), `@defire/ingestion` (2 Vitest tests), `@defire/mcp-server` (6 stdio MCP tools verified), `apps/web` (Next.js 15 standalone starter dashboard), and portable `Dockerfile` + `docker-compose.yml`.
- **Deep Research & Design Proposal:** Complete (`docs/research/` + `docs/DESIGN_PROPOSAL.md` + `ADR-0007`):
  - Permanent CPA/Tax Playbook (`CPA_TAX_PLAYBOOK_EARLY_40S_FIRE.md`), Snowbird/Multi-State Playbook (`SNOWBIRD_MULTISTATE_FIRE.md`), Early-40s FIRE Planning Reference (`EARLY_40S_FIRE_PLANNING.md`), UX Benchmarks (`FINANCIAL_APP_UX_BENCHMARKS.md`), and unified [`docs/DESIGN_PROPOSAL.md`](DESIGN_PROPOSAL.md).

---

## 4. Next Concrete Tasks (Pick Up Here)

Check user sign-off on the open choices at the end of [`docs/DESIGN_PROPOSAL.md`](DESIGN_PROPOSAL.md), then execute Phase 1–2 slices cleanly:

1. **UI Shell & Core Data CRUD (`apps/web` + `packages/db`)**
   - Add Tailwind CSS + shadcn/ui + ECharts/Recharts + TanStack Table + persistent Global Context Bar (`Plan/Operate`, `At-a-Glance/Workbench`, `Real/Nominal`, Demo Mask).
   - Build Kubera-style Account/Mortgage/Household/Residency CRUD + Monarch CSV/MCP Staging Diff Importer with field-level `costBasisCents` protection.
2. **2026 CPA Tax, ACA & Pre-59½ Engine Upgrade (`packages/domain` + `packages/engine`)**
   - Implement the 12-step `computeAnnualTaxes` pipeline from `docs/research/CPA_TAX_PLAYBOOK_EARLY_40S_FIRE.md` (2026–2027 OBBBA brackets, 1-yr FPL lag, uncapped APTC, Notice 2026-5 Bronze+HSA deduction, Roth 5-yr FIFO queue, CA/NJ HSA non-conformity, WA CGT/2028 tax, SSA AIME/bend-point/78% stress) + interactive ACA MAGI Cliff & EMR Explorer UI.
3. **Snowbird Residency, Mortgage Sidecar & Guardrails Studio (`packages/engine` + `apps/web` + `packages/mcp-server`)**
   - Add `domicileStateCode` + `seasonalStays[]`, 365-day per-spouse tracker, `4 U.S.C. § 114` exit savings, Risk-Based Guardrails, Rolling Historical + Seeded Block-Bootstrap Monte Carlo, and expanded 12-tool MCP server.
