# DeFire — Unified Application Design Proposal

**Date:** December 31, 2026  
**Target Household:** US Married Couple Transitioning **Today → Early-40s FIRE → End of Life (50–60 Year Horizon)**  
**Collated From Permanent Research Knowledge Base:**
- [Financial App UX Benchmarks](research/FINANCIAL_APP_UX_BENCHMARKS.md)
- [Early-40s FIRE Financial Planning Reference](research/EARLY_40S_FIRE_PLANNING.md)
- [CPA-Grade Tax Planning Playbook (2025–2027 Verified)](research/CPA_TAX_PLAYBOOK_EARLY_40S_FIRE.md)
- [Snowbirding & Multi-State FIRE Playbook](research/SNOWBIRD_MULTISTATE_FIRE.md)

---

## 1. Executive Vision & Competitive Wedge

Existing 2026 personal finance apps force early-40s FIRE couples to pay a **"Two-App Tax"**—juggling cash-flow aggregators (Monarch/YNAB/Copilot) alongside hypothetical retirement calculators (ProjectionLab/Boldin/Pralana)—while still missing the four hardest realities of retiring at ~42 in the US:
1. A **20–25 year pre-Medicare ACA bridge** under a restored **hard 400% FPL subsidy cliff** with **uncapped excess APTC clawback**.
2. **Pre-59½ penalty-free liquidity plumbing** (Taxable `SpecID` lots, 5-year Roth Conversion Ladder FIFO queues, HSA receipt vaults, 72(t) SEPP, 457(b), Rule of 55).
3. **Multi-state relocation & snowbirding** (domicile vs. 183-day statutory residency audit traps + narrow ACA HMO/EPO networks where only 14% of Marketplace plans are PPOs).
4. **Integrated post-retirement execution** (Risk-Based Guardrails, live YTD ACA MAGI headroom, surviving-spouse simplicity, and zero-hallucination AI Q&A).

**DeFire's Product Wedge:** Combine **Monarch's household clarity & hybrid sync** + **ProjectionLab/RightCapital's visual storytelling & tax/MAGI sliders** + **Pralana's Form-1040-grade deterministic auditability**—all running **local-first on a Mac Mini** (portable to Google Cloud Run) and exposed to **Claude Pro and Gemini Pro via MCP** with zero LLM arithmetic.

---

## 2. Six 2026 Realities Directly Shaping DeFire's Design

Our four parallel research streams uncovered six concrete 2025–2026 statutory and empirical realities that immediately upgrade DeFire's Phase 0 baseline:

| # | Verified 2026 Reality | Direct Product & Engine Impact in DeFire |
| --- | --- | --- |
| **1** | **ACA 400% FPL Cliff Is Back + Excess APTC Caps Repealed (OBBBA P.L. 119-21 § 71305):** Enhanced subsidies expired Dec 31, 2025. For 2026 (`$84,600` cliff, using 2025 HHS FPL `$21,150`) and 2027 (`$86,560`, using 2026 FPL `$21,640`), `$1` over forfeits 100% of PTC with **no repayment cap** on Form 8962. | Build an **ACA MAGI Cliff & Effective Marginal Rate (EMR) Explorer** with a mandatory **`$2,500`–`$3,000` safety buffer** (`≤385%` FPL target), explicit 1-year HHS FPL lag, and exact Rev. Proc. 2025-25 (`2.10%–9.96%`) & 2026-26 (`2.15%–10.22%`) curves. |
| **2** | **ALL ACA Bronze & Catastrophic Plans Are HSA-Eligible Starting Jan 1, 2026 (P.L. 119-21 § 71307; Notice 2026-5):** Family HSA limit (`$8,750` in 2026 / `$9,000` in 2027) deducts **above-the-line** directly from ACA MAGI (usable up to April 15 as a December cliff rescue valve!). | Add an **ACA Plan Tier Selector** (`Silver CSR` vs. `Bronze + HSA` vs. `Gold`) that automatically models `$8,750–$9,000` MAGI reduction on Bronze plans—while flagging **CA & NJ HSA state non-conformity**! |
| **3** | **50–60 Yr Horizon Breaks 4% / 4.7% Rules & Naive Guyton-Klinger:** ERN Part 65 (Sept 2026) shows static 4.7% fails 78%–88% of 50-yr high-CAPE cohorts, and Guyton-Klinger triggers extreme 28%–54% cuts. | Make **Risk-Based Guardrails** (pre-computed Upper Raise / Lower Cut dollar balances aware of SS, mortgage payoff, and spending phases) the operational default, paired with **CAPE-adjusted SWR**, **60/40→80/20 Bond Tent**, and **Rolling Historical (1929/1966/2000/2022) + Seeded Block-Bootstrap Monte Carlo**. |
| **4** | **Mortgage Carry Amplifies ACA MAGI:** Paying `$36k/yr` P&I from MAGI-generating withdrawals adds 22%–31%+ effective tax+PTC drag (pushing a 3.25% loan to ~5.4%–5.9%+ risk-free hurdle) or triggers an infinite cliff loss. | Upgrade Mortgage Analyzer to show **True Effective Borrowing Cost (Nominal + Tax + Lost ACA PTC)** and add two crucial strategies: **Year-1 Post-FIRE Payoff** (avoiding peak W-2 taxes) and a **T-Bill/TIPS Mortgage Sidecar** (0%-MAGI principal draws + full liquidity). |
| **5** | **Snowbirding Has Dual-Residency & 14%-PPO ACA Traps:** CA has no 183-day safe harbor; NY/MA/NJ/OR audit statutory residency (184/201 partial days + PPA); only **14%** of on-exchange ACA plans are PPOs (37% live in 0%-PPO states like TX/NY); Medicare Advantage forces disenrollment after **>6 consecutive months** away (`42 CFR § 422.74`); vacant homes lose HO-3 coverage after **30–60 days**. | Make snowbirding first-class: separate `domicileStateCode` from `seasonalStays[]`, build a **365-Day Per-Spouse State Day Tracker** (150/183/200-day alerts), enforce single-homestead & vacancy-rider checks, model `4 U.S.C. § 114` Roth/401k protection vs. state-sourced RSUs/rentals, and track **WA 2028 9.9% >$1M tax** + **FL Amendment 3 5-yr wait**. |
| **6** | **Early-40s Social Security & Late-Life Traps:** Working 18 yrs at cap still earns **~74%** of max PIA; OASI reserves project **78% payable in Q4 2032**; RMD age is **75** (born 1960+); **age-63 MAGI** sets age-65 **IRMAA**; and **Widow's Penalty** halves brackets/IRMAA while keeping full RMDs. | Add full **SSA AIME/Bend-Point + 78% Stress Calculator**, **Age-63+ IRMAA Lookback Buffer**, **Age-75 RMD Bomb Monitor**, **Widow's Penalty Delta**, **9-state Community Property Double Step-Up** tracking, and **CareScout-calibrated LTC** defaults (`$74k–$130k+/yr` real @ excess medical inflation). |

---

## 3. Application Information Architecture & UX Design (`apps/web`)

### 3.1 Persistent Global Context Bar
Every screen shares a lightweight, always-visible header bar:
- **Lifecycle Mode Toggle:** `Plan` (Pre-FIRE / Scenarios) ↔ `Operate` (Post-FIRE / "This Year" Execution) — supports staggered-spouse / CoastFIRE couples cleanly.
- **View Lens Toggle:** `At-a-Glance` (calm 1-page partner Executive Summary, printable to PDF) ↔ `Workbench` (full scenario controls, tax tables, and Form 1040/8962 audit drawer).
- **Active Scenario Chip** (Base Plan or override branch), **`Today's $ (Real)` / `Future $ (Nominal)` Toggle**, **Privacy / Demo Mode Mask** (blurs balances or switches to synthetic seed for screen sharing), and **Data Freshness Pill**.

### 3.2 Screen & Route Map

```mermaid
flowchart TB
    Shell["Global Shell: Plan | Operate • At-a-Glance | Workbench • Real | Nominal • Demo Mask"]

    subgraph Shared["Shared Household Foundation"]
        Home["/ — Overview (5-Card At-a-Glance Digest / Printable Plan)"]
        Accounts["/accounts — Kubera-Style Balance Sheet by Tax Bucket & Owner + Staging Sync Diff"]
        Residency["/residency — Multi-State Gantt Timeline + Snowbird 365-Day Tracker + Domicile Audit Checklist"]
        Estate["/estate — Surviving-Spouse 'If Something Happens' Binder + Asymmetric Death & LTC Stress"]
    end

    subgraph PlanMode["PLAN Mode (Today -> Retirement)"]
        Scenarios["/scenarios — Base + Override Diff Scorecard + Monte Carlo / Historical Fan Chart"]
        Healthcare["/healthcare — ACA MAGI Cliff & EMR Explorer + Plan Tier & Medicare/IRMAA Map"]
        Mortgage["/mortgage — Keep vs Extra vs Year-1 Payoff vs T-Bill Sidecar (+ ACA MAGI Cost)"]
        CashFlow["/projections — Year-Scrubbable Cash-Flow Sankey + Tax-Bucket Pre-59½ Runway + Form 1040 Drawer"]
    end

    subgraph OperateMode["OPERATE Mode (Post-FIRE / 'This Year')"]
        Cockpit["/operate — Retirement Paycheck + Risk-Based Guardrail Bands + True Expenses"]
        TaxYear["/operate/tax — YTD MAGI Thermometer vs 138/150/200/250/400% FPL & 0% LTCG + Roth Ladder Queue"]
        Playbook["/operate/playbook — Quarterly Withdrawal, Gain-Harvest, Roth Conversion & HSA Vault Checklist"]
    end

    Shell --> Shared
    Shell --> PlanMode
    Shell --> OperateMode
```

### 3.3 Eight Signature Visualizations & Couple-Friendly Principles
1. **Cash-Flow Sankey (Year-Scrubbable, Ages 38→100):** Visualizes every inflow (W-2, Taxable Basis, Taxable Gain, Trad/Roth/HSA, SS) flowing into Living, Mortgage, ACA/Medicare, Taxes, and Surplus.
2. **Tax-Bucket Stacked Area + Pre-59½ Runway:** Splits Taxable (`Basis` vs. `Gain`), Roth (`Tier-1 Contrib` vs. `Seasoned Ladder` vs. `<5 yr`), and HSA (`Receipt Vault` vs. `Invested`) with milestone markers (`FIRE`, `59½`, `63 IRMAA`, `65 Medicare`, `70 SS`, `75 RMD`, `First Death`).
3. **ACA MAGI Cliff & Effective Marginal Rate (EMR) Explorer:** Synchronized dual-panel sandbox plotting true stealth marginal rate (Federal + State + SS Torpedo + ACA PTC phaseout + clamped >100% cliff callouts) above a RightCapital-style fill-up ruler (`138% Medicaid`, `150/200/250% CSR`, `385% Safe Target`, `400% Cliff`, `0% LTCG`, `IRMAA Tier 1`) with live Roth-conversion / Bronze-HSA sliders.
4. **Scenario Diff Scorecard:** Delta-pill matrix showing *FIRE Age*, *Max Sustainable Living Standard*, *Success %*, *Terminal Real Net Worth*, *Lifetime Taxes*, *Net Healthcare*, *Cliff Years*, and overlaid *Delta-vs-Base* chart.
5. **Monte Carlo + Historical Cohort Fan Chart & Guardrail Ribbon:** Overlays 1929 / 1966 / 2000 / 2022 cohorts alongside clear dollar triggers (*"No adjustment needed while portfolio is between `$1.75M` and `$2.85M`"*).
6. **Multi-State Residency Gantt & Snowbird 365-Day Tracker:** Independent `Primary` & `Spouse` rolling day bars with 150 / 183 / 200-day statutory residency & 6-month Medicare Advantage alerts.
7. **Mortgage Payoff (+ ACA MAGI Cost) Analyzer:** Compares Keep vs. Extra Monthly vs. Year-1 Payoff vs. T-Bill Sidecar with stacked True Effective Borrowing Cost.
8. **Zero-Black-Box Year-by-Year Audit Table & Simulated Form 1040 / Form 8962 Drawer:** Click any year from any chart to inspect exact integer-cent arithmetic and export CSV.

**Couple & Surviving-Spouse UX Safeguards:**
- Every technical metric displays **Plain-English Sentence + Exact Dollar Impact** (e.g., *"`$2,540` of ACA headroom left — `$1` over 400% FPL forfeits `$16,800`"*).
- Every numeric input explicitly badges **`Monthly` vs. `Annual`** and **`Real` vs. `Nominal`**.
- Printable **"If Something Happens" Surviving-Spouse Binder** (First-90-Days checklist, Where Everything Lives inventory with zero passwords stored, 1-click survivor stress test, and simplified read-only Guided Mode).

---

## 4. Upgraded Domain Schema & Deterministic Engine Architecture

All calculations remain **100% pure TypeScript in `@defire/engine` using integer `Cents`**, governed by versioned `TaxYearParameters` and explicit `IndexingPolicy` tags (`indexed_ccpi`, `indexed_fpl_lag_1yr`, `indexed_fpl_current`, `indexed_cpiu_irm`, `unindexed_statutory`, `sunset_scheduled`).

### 4.1 Key Schema Upgrades (`@defire/domain`)
- **Tax-Year Parameter Tables (`TaxYearParameters`):** Verified 2025/2026/2027 OBBBA federal brackets, std. deductions, LTCG brackets, 3.8% NIIT, 50% AMT phaseout, Rev. Proc. 2025-25/2026-26 ACA bands, `acaRepaymentCapEnabled: false`, `acaBronzeHsaEligible: true`, and CMS 2026–2027 Medicare/IRMAA tiers.
- **Taxable Lots & Roth FIFO Queue:** Optional `TaxLot[]` (`SpecID` highest-basis-first / auto-MAGI / gain-harvesting) and per-spouse `RothConversionLot[]` strictly enforcing `Tier 1 (Contrib) → Tier 2a (Taxable Conv FIFO, 5-yr Jan-1 clock) → Tier 2b (Non-Taxable Conv) → Tier 3 (Earnings)` plus Traditional IRA Pro-Rata ratio.
- **Snowbird & Multi-State Extensions:** Split `ResidencyPeriod` into `domicileStateCode`, `domicileDays`, `archetype`, and `seasonalStays[]`; extend `StateTaxProfile` with `statutoryResidencyTest`, `domicileAuditRisk`, `conformsToFederalHsa` (`false` for CA/NJ), `capitalGainsSurtax` (WA), `highIncomeTaxSurtax` (WA 2028 / MA), `communityProperty` (9 double-step-up states), `stateEstateTaxExemptionCents`, and `homesteadExemption` (FL 5-yr wait); tag income streams with `TaxSourcingRule` (`federal_4usc114_protected` vs. `equity_workday_allocation` / `real_estate_situs` / `nqdc_non_protected`).
- **Healthcare & Real Estate Portability:** Add ACA `planTier` (`silver_csr | bronze_hsa | gold`), `networkType`, `outOfStateAccess`, `seasonalCashCareBufferCents`, Year-0 `cobraMonths`; add Medicare `planType` (`original_medigap` vs. `advantage_local` 6-mo rule); add `isHomesteadClaimed` (invariant: ≤1 nationwide matching domicile) and `unoccupiedConsecutiveDays` / `vacancyInsuranceRiderCents` (>30/60-day warning).
- **Operational Post-FIRE Persistence (`@defire/db`):** Add tables for `account_snapshots` (idempotent history), `residency_day_logs` (per-spouse actual travel days), `domicile_audit_checklist`, `hsa_receipt_vault`, and `ytd_tax_events` (actual realized gains/dividends/conversions for the "This Year" cockpit).

### 4.2 New / Upgraded Deterministic Engine Modules (`@defire/engine`)
1. **`computeAnnualTaxes` (12-Step Pipeline):** Exact closed-form IRS Pub. 915 SS taxability, 4 distinct MAGI definitions (`ACA`, `IRMAA` 2-yr ring buffer, `NIIT`, `Provisional`), LTCG stacking, OBBBA deductions, CA/NJ HSA non-conformity, WA CGT/2028 tax, uncapped APTC reconciliation, and finite-difference `+$100` (`10_000¢`) probes for exact stealth EMR.
2. **`rothLadder` & `sepp72t`:** Per-spouse Form 8606 FIFO ordering, auto-sizer solver (`min(TargetFPL, TargetBracket)` + age-63+ IRMAA lookback cap + alternating "Conversion Sprint" preset), and Notice 2022-6 72(t) SEPP calculator (`max(5%, 120% AFR)`).
3. **`socialSecurity`:** Full 35-year AIME + 2026/2027 bend-point PIA calculator (capturing early-40s zero years & CoastFIRE wage replacement), spousal/survivor DRC maximization, `78%` 2026 Trustees solvency haircut, and `9 × 9` couple claiming optimizer.
4. **`guardrails` & `simulation`:** Risk-Based Guardrails (binary search over balance grid for exact Upper/Lower dollar triggers), CAPE-adjusted SWR, Kitces Ratchet, VPW, Bond Tent glidepath (`60/40 → 80/20`), embedded historical US return/CPI cohorts (1926–present), and seeded block-bootstrap Monte Carlo (`minStartingCape` filter).
5. **`residencyRisk`:** Pure evaluator returning statutory residency warnings (`150/183/200` days), domicile audit posture, homestead/vacancy violations, MA 6-month disenrollment flags, and `4 U.S.C. § 114` state-exit savings.

---

## 5. Hybrid Data Ingestion & Expanded AI / MCP Layer

### 5.1 Metadata-Safe Ingestion (`@defire/ingestion` + `apps/web`)
- **Field-Level Merge Protection:** Live aggregators (`Plaid` `/investments/holdings/get` and `Monarch`) frequently return `null` for `cost_basis`. DeFire **NEVER overwrites a non-null local `costBasisCents` with `null` or `0`**, preserves local-authoritative metadata (`taxBucket`, `owner`, `hsaReceiptVaultCents`, `rothConversionLots`, `beneficiaries`), and flags unknown basis with an amber **`Basis Missing — Verify`** chip.
- **Staging Diff Modal & Per-Account Sync Status:** Every CSV/Monarch MCP/Plaid import previews matched/new accounts, balance deltas, and row validation errors before committing idempotent snapshots, distinguishing `Synced · No Change`, `Synced · Updated`, `Needs Review`, and `Re-auth Needed`.

### 5.2 Expanded MCP Tool Catalog (`@defire/mcp-server`, Read-Only + Ephemeral What-If)
Keeping the 6 Phase-0 tools and adding 6 research-driven deterministic tools (12 total) so Claude Pro and Gemini Pro can answer any early-40s planning, tax, or snowbirding question with exact engine math:

| Existing Phase-0 Tools (Built) | Planned Phase 2–4 Tools |
| --- | --- |
| `get_financial_snapshot` | `sweep_aca_magi_emr` *(returns full EMR curve + exact cliff headroom & Bronze+HSA impact)* |
| `list_scenarios` | `optimize_roth_conversion_ladder` *(runs FIFO 5-yr queue + age-63 IRMAA + age-75 RMD check)* |
| `run_projection` | `compute_guardrail_bands` *(returns Risk-Based Upper/Lower portfolio triggers + Retirement Paycheck)* |
| `compare_scenarios` | `run_historical_stress_test` *(1929 / 1966 / 2000 / 2022 + seeded block-bootstrap MC)* |
| `analyze_mortgage_payoff` *(upgrade w/ ACA cost & Sidecar)* | `optimize_social_security_claiming` *(9×9 couple claiming matrix + 78% OASI stress test)* |
| `estimate_aca_healthcare` *(upgrade w/ 2026–27 tables & Bronze HSA)* | `evaluate_residency_risk` & `compare_snowbird_archetypes` *(domicile audit, 183-day risk, 4 U.S.C. § 114 savings)* |

**Engine-vs-AI Trust Provenance UI:** Engine numbers always display in crisp `tabular-nums` cards with a clickable **`Inspect Math →`** drawer; AI narratives via MCP render in a distinct provenance-tagged block listing the exact tool call & JSON inputs, with deep-link URLs that load ephemeral what-ifs into `apps/web` behind an explicit **`Unsaved Preview`** banner.

---

## 6. Updated Phased Delivery Plan

| Phase | Core Deliverables | Key Exit Criteria |
| --- | --- | --- |
| **Phase 1: Core Data, UI Shell & Hybrid Sync** | Tailwind + shadcn/ui + ECharts/Recharts + TanStack Table; Global Context Bar (`Plan/Operate`, `At-a-Glance/Workbench`, `Real/Nominal`, Demo Mask); Kubera-style Account/Mortgage/Household/Residency CRUD; Monarch CSV & MCP Staging Diff Importer with cost-basis protection; encrypted JSON backup/restore. | User enters real local data in `./data/defire.db` (or imports Monarch CSV/MCP) with zero overwritten cost basis and live projection refresh. |
| **Phase 2: 2026 CPA Tax, ACA & Pre-59½ Engine** | Full 12-step `computeAnnualTaxes` (OBBBA 2026–27 tables, 1-yr FPL lag, uncapped APTC, Notice 2026-5 Bronze+HSA, CA/NJ HSA non-conformity, WA 2028 tax, 50-state table); Roth 5-yr FIFO queue + Pro-Rata + 72(t) SEPP; full SSA AIME/bend-point/78% stress calculator; ACA MAGI Cliff & EMR Explorer UI + Form 1040/8962 Audit Drawer. | Unit tests verify 2026/2027 IRS/CMS numbers, 400% cliff loss, Bronze HSA MAGI deduction, Roth FIFO ordering, SS tax torpedo, and MFJ→Single widow's penalty. |
| **Phase 3: Multi-Scenario, Snowbirding & Stress Studio** | Declarative Scenario Diff Scorecard; Cash-Flow Sankey & Tax-Bucket Pre-59½ Runway; Mortgage Payoff (+ ACA Cost & Sidecar) view; Snowbird `domicileState` + `seasonalStays[]` + Domicile Audit Checklist + `4 U.S.C. § 114` exit savings; Rolling Historical (1926–present) + Seeded Block-Bootstrap MC Fan Chart + CAPE SWR + Bond Tent. | Couple can compare Retire 42 vs. 44, Keep vs. Year-1 Mortgage Payoff vs. Sidecar, and Snowbird Archetypes across 1966 stagflation & 2000 high-CAPE cohorts. |
| **Phase 4: Post-FIRE "This Year" Operations & Survivor Binder** | `Operate` Mode: Monthly Retirement Paycheck + Risk-Based Guardrails, YTD Tax/ACA MAGI Thermometer, Quarterly Execution Checklist, Live 365-Day Snowbird Day Logger, HSA Receipt Vault, and Printable Surviving-Spouse "If Something Happens" Binder + all 12 MCP tools. | Complete post-retirement operational cockpit + printable partner runbook + full Claude/Gemini MCP Q&A provenance. |
| **Phase 5: Production Hardening & Cloud Portability** | Mac Mini `docker-compose.prod.yml` with automated encrypted SQLite backups; optional Google Cloud Run + PostgreSQL/Litestream deployment adapter; optional authenticated Streamable HTTP MCP endpoint. | Zero-downtime local Mac Mini ops + verified one-command Cloud Run deploy path. |

---

## 7. Open Design Preferences for Your Sign-Off (Before Phase 1 Coding)

1. **UI Component & Charting Stack:** Approve adding **Tailwind CSS + shadcn/ui + Lucide Icons + ECharts (or Recharts) + TanStack Table** to `apps/web`? *(Recommended — clean, fast, zero vendor lock-in, works great with React 19 / Next.js 15.)*
2. **Phase 1 First Vertical Slice:** Would you like to start Phase 1 with **(A) Account/Household/Mortgage CRUD + Monarch CSV/MCP Importer**, or **(B) immediately upgrading `@defire/engine` to the 2026 OBBBA/ACA Bronze-HSA/CPA tax baseline + ACA MAGI Cliff Explorer** first?
3. **Target States / Snowbirding Scope:** Are there specific states you are already considering (so we prioritize exact bracket & property/insurance profiles for them in Phase 1–2), or should we keep the starter 10+ state set configurable while expanding to all 50 states in Phase 2?
