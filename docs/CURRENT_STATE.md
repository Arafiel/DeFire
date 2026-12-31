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

| **UI Stack & Build Order (`ADR-0008`)** | Tailwind CSS v4 + Lucide + Recharts in `apps/web`. User already uses Monarch Money for current balances, so **retirement readiness & post-retirement planning brain** takes priority over redundant balance dashboards. | [ADR-0008](decisions/0008-ui-stack-and-retirement-brain-first.md) |
| **Historical Simulation, Guardrails & Math Audit (`ADR-0009`)** | Embedded 1928–2025 NYU Stern Damodaran + BLS CPI-U returns; Mulberry32 seeded 3-yr block-bootstrap Monte Carlo; Risk-Based Guardrails; Form 8606 Roth FIFO & Notice 2022-6 72(t) SEPP; exact SSA 35-yr AIME/FRA 67 & 78% stress; mandatory external-benchmark audit suite. | [ADR-0009](decisions/0009-historical-simulation-monte-carlo-and-math-audit-policy.md), [MATH_AUDIT_VERIFICATION.md](MATH_AUDIT_VERIFICATION.md) |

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

- **Phase 0 + Deep Research + Option B Core Brain + Full Stress-Test / Math Audit:** Complete & verified on `main` (`Arafiel/DeFire`).
  - `@defire/domain`: Verified `2026` & `2027` federal/ACA/HSA/IRMAA parameter tables (`tax-params.ts`), MA/CA/HI state profiles + `SeasonalStay` snowbird schema (`geography.ts`), 2026 Bronze+HSA & EMR sweep contracts (`healthcare.ts`).
  - `@defire/engine` (**33 Vitest tests passing**, including **19 external-benchmark math audit checks** in `test/audit-verification.test.ts` documented in [`docs/MATH_AUDIT_VERIFICATION.md`](MATH_AUDIT_VERIFICATION.md)):
    - 2026/2027 OBBBA federal brackets (anchored cleanly with zero 2027 double-inflation), 0%/15%/20% LTCG stacking, unindexed 3.8% NIIT, closed-form IRS Pub. 915 Social Security tax torpedo, and exact Tier-1 `MA` (5%+4% >`$1.108M`), `CA` (progressive + 1% MHSA + HSA non-conformity drag), `HI` (progressive + 7.25% LTCG cap), & `WA` (2026 CGT + 2028 9.9% surtax).
    - 2026 ACA engine: 1-yr HHS FPL lag, Rev. Proc. 2025-25/2026-26 curves with exact Form 8962 Line 5 truncation & 4-decimal Table 2 rounding, Notice 2026-5 Bronze+HSA (`$8,750`) MAGI deduction, MA 2:1 age curve & ConnectorCare `400%–500%` pilot, Covered CA `≤150%` wrap, HI +15% FPL, CMS 2026/2027 2-yr lookback IRMAA, and `sweepAcaMagiCurve` EMR calculator.
    - `historical-data.ts` & `simulation.ts`: Embedded 98-year (1928–2025) NYU Stern Damodaran + BLS CPI-U dataset, Fisher real return, Rolling Historical Sequence-of-Returns (1929, 1966, 2000, 2022 + Bond Tent glidepath), Seeded Mulberry32 3-Yr Block-Bootstrap Monte Carlo (`P10`/`P25`/`P50`/`P75`/`P90`), Risk-Based Guardrails (Upper Prosperity & Lower Preservation portfolio triggers + monthly paycheck), ERN CAPE-Adjusted SWR, and Bogleheads VPW.
    - `roth-ladder.ts` & `social-security.ts`: Exact IRS Form 8606 / Treas. Reg. § 1.408A-6 Q&A-8 FIFO Roth withdrawal ordering (Tier 1 → Tier 2a taxable before Tier 2b non-taxable → Jan 1 5-yr clock → Tier 3), Multi-Year Roth Conversion Ladder planner, IRS Notice 2022-6 § 72(t) SEPP (RMD & Fixed Amortization using Pub. 590-B Table I), exact SSA 35-year AIME & 2026/2027 bend-point PIA, exact FRA 67 monthly factors (`-5/9%`, `-5/12%`, `+2/3%`), 2026 Trustees 78% solvency stress test, and `9 × 9` couple claiming matrix optimizer.
    - `residency.ts`: `evaluateResidencyAndSnowbirdRisk` for MA/CA/HI estate tax, `<180d` HI TAT vs. `>200d` residency, CA HSA drag, Kaiser/BlueCard portability, and Medicare Advantage 6-mo trap.
  - `@defire/db`: Local SQLite (`./data/defire.db`) seeded with MA → optional CA + HI snowbird demo scenarios.
  - `@defire/ingestion` (**2 Vitest tests passing**): Manual, CSV/Monarch export, Monarch MCP & Plaid connectors.
  - `@defire/mcp-server` (`v0.3.0`): **12 verified stdio MCP tools** (`get_financial_snapshot`, `list_scenarios`, `run_projection`, `compare_scenarios`, `analyze_mortgage_payoff`, `estimate_aca_healthcare`, `sweep_aca_magi_emr`, `evaluate_residency_risk`, `run_historical_stress_test`, `compute_guardrail_bands`, `optimize_roth_conversion_ladder`, `optimize_social_security_claiming`).
  - `apps/web`: Next.js 15 + **Tailwind CSS v4 + Recharts + Lucide** Retirement Readiness Workbench featuring Dual-Lens (`At-a-Glance` / `Workbench`) toggle, MA/CA/HI Multi-Scenario Scorecard, interactive **Risk-Based Guardrails & 1928–2025 Stress-Test / Monte Carlo Fan Chart** (`/api/stress-test`), interactive **Roth 5-Year Ladder / 72(t) SEPP & Social Security 35-Yr AIME / 78% Solvency Optimizer** (`/api/roth-ss`), interactive **2026 ACA MAGI Cliff & Stealth EMR Explorer** (`/api/aca-explorer`), interactive **MA → CA + HI Snowbird Sandbox** (`/api/residency-check`), and Mortgage Payoff Comparator.

---

## 4. Next Concrete Tasks (Pick Up Here)

1. **Real Household Inputs & Monarch Money Bridge (`apps/web` + `@defire/ingestion` + `@defire/db`)**
   - Build quick Household/Scenario/Account override editor + Monarch Money CSV/MCP Staging Diff Importer with field-level `costBasisCents` protection so the user can feed their real Monarch snapshot straight into the retirement readiness workbench.
2. **Year-by-Year Form-1040 Audit Drawer & Scenario Creator (`apps/web`)**
   - Add a click-to-inspect Year-by-Year Form-1040 Audit Drawer on the Multi-Scenario Scorecard (showing exact ordinary tax, 0%/15%/20% LTCG stack, NIIT, ACA MAGI/PTC, Roth conversion rung, and bucket draws for any projected year) plus an interactive "Save What-If Scenario" modal.
3. **Post-Retirement "This Year" Operations Cockpit & Surviving-Spouse Binder (`apps/web`)**
   - Add YTD MAGI Thermometer, Quarterly Withdrawal/Roth Checklist, Live 365-Day Hawaii Snowbird Day Logger, HSA Receipt Vault, and Printable Surviving-Spouse Runbook.
