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
| REQ-14 | Priority States | Currently live in **Massachusetts (`MA`)**; possible pre-retirement move to **California (`CA`)**; may snowbird to **Hawaii (`HI`)**. Prioritize exact tax, ACA, estate, and snowbird rules for `MA`, `CA`, and `HI`. | User input (2026-12-31) |

---

## 2. Modeling Defaults & Placeholders (Verify / Customize With User)

All parameters below are **explicitly configurable** in the domain model and seeded with reasonable US baseline defaults. Agents MUST surface these assumptions when discussing projections and MUST NOT hardcode them as unchangeable truths:

| ID | Parameter | v1 Default / Placeholder | Status | Notes |
| --- | --- | --- | --- | --- |
| MOD-01 | Household ages, income, balances, mortgage terms | Synthetic demo couple (ages 38 & 37, ~$1.35M portfolio, $420k mortgage @ 3.25%) in `packages/db/src/seed.ts` | `PLACEHOLDER` | Replace locally in `./data/defire.db` via UI/import; never commit real data. |
| MOD-02 | Baseline inflation & nominal returns | 2.5% inflation, 7.0% equities / 4.0% bonds / 3.5% cash nominal defaults | `CONFIGURABLE` | Overridable per scenario and per account. |
| MOD-03 | ACA Benchmark Silver Plan & FPL | **2026 ACA** uses 1-yr lagged **2025 HHS FPL** (`$21,150` 2-person → `$84,600` cliff); **2027 ACA** uses **2026 FPL** (`$21,640` → `$86,560`). v1 age-21 base placeholder is `$430/mo` (Phase 2 calibrates to `~$490–$550/mo` KFF 2026–27 avg or exact ZIP quotes + `CPI + 1.5–2%` medical inflation). | `VERIFIED_2026 / PLACEHOLDER_QUOTE` | See `docs/research/CPA_TAX_PLAYBOOK_EARLY_40S_FIRE.md` §1.6. |
| MOD-04 | ACA Subsidy Regime & Bronze HSA | **Enhanced ARP/IRA subsidies expired Dec 31, 2025.** `statutory_400_fpl_cliff` (`2.10%–9.96%` in 2026; `2.15%–10.22%` in 2027) + **uncapped excess APTC repayment** (OBBBA §71305) is **current law**; `enhanced_arp_ira` kept as override. **All ACA Bronze & Catastrophic plans are HSA-eligible starting Jan 1, 2026** (Notice 2026-5; `$8,750` family in 2026 / `$9,000` in 2027). | `VERIFIED_2026` | Target `≤385%` FPL (`$2.5k–$3k` safety buffer) due to uncapped clawback. |
| MOD-05 | Federal & State Tax Tables | v1 starter engine uses simplified progressive brackets + 10 states; **Phase 2 target verified in `docs/research/CPA_TAX_PLAYBOOK_EARLY_40S_FIRE.md`**: permanent TCJA brackets, `$32,200` MFJ std ded (2026), `$98,900` 0% LTCG, 50% AMT phaseout, RMD age **75** (1960+ cohorts), `CA`/`NJ` HSA non-conformity, `WA` 7%/9.9% CGT + **2028 9.9% >`$1M` tax**, `FL` Amendment 3 5-yr wait, 9 community-property double step-up states. | `V1_SIMPLIFIED -> PHASE_2_SPEC` | Refresh annually from IRS Rev. Procs. / HHS / CMS each Nov–Jan. |
| MOD-06 | End-of-Life & LTC Defaults | Joint horizon to ages 92 / 95, `0.75` survivor spending multiplier, CareScout 2025/2026 national median LTC benchmarks (`$74.4k` assisted living, `$80.1k` home care, `$115k–$130k` nursing home real @ excess medical inflation), 2026 Trustees **78% OASI stress-test** option. | `CONFIGURABLE` | Tune with user's family longevity & state care costs. |
| MOD-07 | Withdrawal Ordering & Guardrails | v1 draws Cash/HSA → Taxable (cost-basis ratio) → Traditional → Roth. **Phase 2–4 target (`docs/DESIGN_PROPOSAL.md`)**: `SpecID` tax lots, per-spouse **Roth 5-year FIFO lot queue** (`Tier 1 → 2a taxable → 2b non-taxable → 3`), 72(t) SEPP, and **Risk-Based Guardrails** + CAPE-adjusted SWR + 60/40→80/20 Bond Tent. | `V1_SIMPLIFIED -> PHASE_2_SPEC` | Full algorithms documented in `docs/research/EARLY_40S_FIRE_PLANNING.md` & `CPA_TAX_PLAYBOOK_EARLY_40S_FIRE.md`. |

---

## 3. Rules for Adding New Assumptions

Whenever an agent introduces a new financial calculation or simplification:
1. Make the parameter **explicit and configurable** in `@defire/domain` rather than burying a magic constant.
2. Add a row to Section 2 of this file labeled `PLACEHOLDER`, `APPROXIMATION`, or `CONFIGURABLE`.
3. If the assumption materially impacts FIRE dates, taxes, or healthcare totals, document it in an ADR under `docs/decisions/`.
