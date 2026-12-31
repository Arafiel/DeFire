# DeFire — Assumptions & Confirmed Requirements Register

This register explicitly separates **Confirmed User Facts/Requirements** from **Modeling Defaults / Placeholders** so no new Gemini or Claude instance mistakes a placeholder for ground truth or makes silent financial assumptions.

---

## 1. Confirmed Requirements (From User)

| ID | Category | Confirmed Fact / Requirement | Source |
| --- | --- | --- | --- |
| REQ-01 | Household | Married couple (user + wife) in the USA planning FIRE in their **early 40s**. | User prompt (2026-12-31) |
| REQ-02 | Lifecycle | Must cover both **Today → Retirement** (accumulation & planning) AND **Post-Retirement financial management**. | User prompt (2026-12-31) |
| REQ-03 | Accounts | Must support multiple accounts across account types / tax buckets. | User prompt (2026-12-31) |
| REQ-04 | Geography | Must support **multi-state living** (changing states over time / different state tax & COL regimes). | User prompt (2026-12-31) |
| REQ-05 | Healthcare | Must model **USA healthcare costs at FIRE in early 40s** (pre-Medicare ACA bridge + transition to Medicare). | User prompt (2026-12-31) |
| REQ-06 | Housing | Must support **mortgage payoff planning** (comparing payoff timing/strategies and retirement cash-flow impact). | User prompt (2026-12-31) |
| REQ-07 | End of Life | Must support **end-of-life planning** (longevity, survivor transitions, late-life care, estate/legacy). | User prompt (2026-12-31) |
| REQ-08 | Scenarios | Must support **multiple scenarios** for *when* to retire and *what* they do in retirement. | User prompt (2026-12-31) |
| REQ-09 | AI Querying | Must support **MCP** (or equivalent) to ask AI-powered questions once all data & scenarios are centralized. | User prompt (2026-12-31) |
| REQ-10 | Collaboration | Co-developed by **Gemini Pro** and **Claude Pro** with logged decisions and shared architecture. | User prompt (2026-12-31) |
| REQ-11 | Stack | End-to-end **TypeScript** (`Next.js`, `SQLite/Drizzle`, TypeScript MCP server). | User choice (2026-12-31) |
| REQ-12 | Hosting | **Local-first & portable** (Docker + SQLite/Postgres): Mac Mini primarily, portable to Google Cloud Run long-term. | User choice (2026-12-31) |
| REQ-13 | Data Ingestion | Support **Monarch Money MCP**, **Plaid (if free/dev tier)**, **exports from other tools (CSV/OFX)**, and **manual entry**. | User choice (2026-12-31) |

---

## 2. Modeling Defaults & Placeholders (Verify / Customize With User)

All parameters below are **explicitly configurable** in the domain model and seeded with reasonable US baseline defaults. Agents MUST surface these assumptions when discussing projections and MUST NOT hardcode them as unchangeable truths:

| ID | Parameter | v1 Default / Placeholder | Status | Notes |
| --- | --- | --- | --- | --- |
| MOD-01 | Household ages, income, balances, mortgage terms | Synthetic demo couple (ages 38 & 37, ~$1.35M portfolio, $420k mortgage @ 3.25%) in `packages/db/src/seed.ts` | `PLACEHOLDER` | Replace locally in `./data/defire.db` via UI/import; never commit real data. |
| MOD-02 | Baseline inflation & nominal returns | 2.5% inflation, 7.0% equities / 4.0% bonds / 3.5% cash nominal defaults | `CONFIGURABLE` | Overridable per scenario and per account. |
| MOD-03 | ACA Benchmark Silver Plan & FPL | Baseline 2026-indexed 2-person FPL (~$21,150) & age-21 base benchmark (~$430/mo × state rating factor × CMS 3:1 age curve) | `APPROXIMATION` | County/zip-specific SLCSP quotes should be entered by user for exact accuracy in Phase 2. |
| MOD-04 | ACA Subsidy Regime | Supports both `enhanced_arp_ira` (8.5% cap) and `statutory_400_fpl_cliff` (400% FPL hard cliff); defaults to `statutory_400_fpl_cliff` for conservative planning | `CONFIGURABLE` | Critical legislative risk variable; always encourage comparing both regimes in scenarios. |
| MOD-05 | Federal & State Tax Tables | Simplified progressive MFJ/Single federal + curated starter state table (`CA`, `WA`, `TX`, `FL`, `NV`, `CO`, `OR`, `NC`, `NY`, `AZ`) in v1 | `V1_SIMPLIFIED` | Phase 2 will expand to full 50-state table, exact LTCG stacking, NIIT, and annual inflation indexing. |
| MOD-06 | End-of-Life Defaults | Joint horizon to ages 92 / 95, `0.75` survivor spending multiplier, configurable final-3-year LTC reserve | `CONFIGURABLE` | Must be tuned with the user's preferences and family longevity history. |
| MOD-07 | Withdrawal Ordering | v1 draws Cash → Taxable (using cost-basis gain ratio) → Traditional (with early-access penalty awareness) → Roth/HSA | `V1_SIMPLIFIED` | Phase 2 adds full Roth conversion ladder 5-year queue & tax-bracket/ACA-MAGI optimization. |

---

## 3. Rules for Adding New Assumptions

Whenever an agent introduces a new financial calculation or simplification:
1. Make the parameter **explicit and configurable** in `@defire/domain` rather than burying a magic constant.
2. Add a row to Section 2 of this file labeled `PLACEHOLDER`, `APPROXIMATION`, or `CONFIGURABLE`.
3. If the assumption materially impacts FIRE dates, taxes, or healthcare totals, document it in an ADR under `docs/decisions/`.
