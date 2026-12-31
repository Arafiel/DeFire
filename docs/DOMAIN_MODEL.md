# DeFire — FIRE Domain Model Specification

This document specifies the seven financial domain pillars modeled in `@defire/domain` and simulated in `@defire/engine`.

---

## Pillar 1: Household, Multiple Accounts & Tax Buckets

DeFire models a **two-spouse household** (`primary` and `spouse`) so individual ages, earnings, retirement dates, Social Security claiming ages, Medicare eligibility (age 65 per spouse), and longevity horizons are tracked independently while taxes and spending are evaluated jointly (switching to Single filing upon first spouse's death).

### Account Taxonomy
Every account carries an `owner` (`primary`, `spouse`, or `joint`), a `taxTreatment`, current `balanceCents`, optional `costBasisCents` (critical for taxable brokerage capital gains & ACA MAGI!), `annualContributionCents`, `employerMatchCents`, and asset allocation / expected return overrides:

| Account Type | Tax Bucket | Key Modeling Rules |
| --- | --- | --- |
| `checking` / `hysa` / `cd` / `money_market` | `cash` | Liquidity buffer / cash tent; interest is ordinary taxable income. |
| `taxable_brokerage` | `taxable` | Tracks `costBasisCents`. Withdrawals realize LTCG only on the gain ratio `(value - basis) / value`, minimizing MAGI impact during early-40s ACA years. |
| `traditional_401k` / `traditional_ira` / `403b` / `457b` | `tax_deferred` | Ordinary income on withdrawal or Roth conversion. Subject to 10% early withdrawal penalty before 59½ unless accessed via **Roth Conversion Ladder (5-year rule)**, **457(b)**, **Rule of 55**, or **72(t) SEPP**. RMDs start at age 73/75 (SECURE 2.0). |
| `roth_ira` / `roth_401k` | `tax_free` | Contributions & seasoned (>5 yr) conversions withdraw tax-free and **do not count toward ACA MAGI**! Ideal valve for managing MAGI ceilings. |
| `hsa` | `hsa` | Triple-tax-advantaged. Tracks accumulated unreimbursed qualified medical receipts (`receiptVaultCents`) for tax-free/MAGI-free withdrawals at any age; acts as supplemental traditional IRA after 65. |
| `529` | `education` | Optional education/family goal bucket (plus SECURE 2.0 Roth IRA rollover tracking if applicable). |
| `real_estate` | `real_asset` | Primary residence or rental property equity, appreciation rate, property tax, insurance, maintenance, and sell/downsize events. |
| `mortgage` / `debt` | `liability` | Linked to amortization schedule (P&I, escrow, extra payments, payoff trigger). |

---

## Pillar 2: Multi-State Living & Residency Timeline

Because you may live in multiple states across accumulation, early retirement, and late retirement, residency is modeled as an **ordered timeline of `ResidencyPeriod` entries**:

- Each period defines:
  - `stateCode` (e.g., `CA`, `WA`, `TX`, `CO`, `FL`, `NV`, `OR`, `NC`, ...)
  - `startYear` / `endYear` (and optional part-year allocation for transition years)
  - `costOfLivingMultiplier` (adjusts baseline non-housing living expenses on move)
  - `housingAction` (keep home, sell & buy, sell & rent)
  - `acaRatingAreaFactor` (state/county healthcare benchmark cost multiplier)
- **State Tax Profiles** (`StateTaxProfile`) capture:
  - Ordinary income marginal brackets (or flat rate / 0% for WA, TX, FL, NV, TN, SD, WY, AK, NH)
  - Long-term capital gains treatment (e.g., WA excise tax above threshold vs. CA ordinary income vs. 0% states)
  - Retirement income / Social Security / pension exemptions
  - Standard deduction & filing-status adjustments
  - Optional state estate/inheritance tax threshold flags

---

## Pillar 3: USA Early-40s Healthcare & ACA Bridge

Retiring in your early 40s creates a **20–25 year pre-Medicare healthcare bridge**—often the largest single variable expense in US early retirement.

### Key Mechanics Modeled
1. **ACA Age Rating Curve (CMS 3:1 Ratio):**
   - Marketplace premiums scale steeply with age (roughly 1.28× at age 40 → 1.79× at age 50 → 2.71× at age 60 → 3.00× at age 64 relative to age 21).
   - Modeled individually for both spouses using their exact ages each year until each spouse reaches 65!
2. **MAGI & Premium Tax Credit (PTC) Modeling:**
   - Computes annual household **MAGI** from ordinary income + taxable capital gains + dividends + interest + Roth conversions + tax-exempt interest (note: Roth withdrawals and taxable principal return do **not** inflate MAGI).
   - Supports **configurable ACA subsidy regimes** so scenarios can test legislative risk:
     - `enhanced_arp_ira` (no 400% FPL hard cliff; capped at 8.5% of MAGI for benchmark Silver plan)
     - `statutory_400_fpl_cliff` (strict 400% FPL cliff where $1 over loses 100% of subsidies—critical to model post-2025 sunset risk!)
   - Models **Cost-Sharing Reductions (CSR)** below 250% FPL (Silver plan deductible/OOPM reductions) and flags Medicaid expansion thresholds (<138% FPL) where applicable.
3. **Out-of-Pocket Utilization & Buffer:**
   - Separates fixed **net annual premiums** from variable **expected out-of-pocket medical spending** (configurable between low, average, and full family OOP max stress-test years).
   - Integrates **HSA** contribution (while on HDHP pre-FIRE) and reimbursement vault strategy.
4. **Medicare Transition (Age 65+ per Spouse):**
   - Automatically transitions each spouse independently at age 65 from ACA to Medicare (Part B base premium + Medigap/Advantage + Part D + dental/vision).
   - Evaluates **IRMAA** (Income-Related Monthly Adjustment Amount) with the 2-year MAGI lookback rule so large late-career or age-63+ Roth conversions trigger accurate IRMAA surcharges.

---

## Pillar 4: Mortgage Payoff Planning

Housing debt interacts deeply with early-40s FIRE—not just via interest rate arbitrage, but through **cash-flow & ACA MAGI amplification**:

- Paying a \$3,000/month mortgage P&I in retirement requires \$36,000/year in additional withdrawals. If funded from taxable gains or Traditional 401(k)/IRA distributions, that \$36,000 inflates MAGI, potentially pushing a couple across an ACA subsidy cliff or higher tax bracket (creating an *effective* borrowing cost much higher than the nominal mortgage rate!).
- DeFire models:
  - Full monthly/annual amortization (principal, interest, property tax, insurance, PMI).
  - **Payoff Strategies**:
    - `keep_schedule` — pay normal monthly P&I until maturity.
    - `extra_monthly` — recurring extra principal payment.
    - `lump_sum_at_year` / `payoff_at_retirement` — liquidate cash/taxable bucket at a target year or on FIRE date (accounting for capital gains tax on the liquidation!).
    - `recast` or `refinance` events.
  - Dedicated **Mortgage Payoff Comparison** tool (`analyze_mortgage_payoff` in engine & MCP) comparing Net Worth, lifetime taxes, and ACA subsidy savings across strategies.

---

## Pillar 5: End-of-Life & Longevity Planning

Planning must carry both spouses safely through age 95–100+ while preparing for realistic late-life risks:

1. **Joint Two-Spouse Horizons:** Independent life-expectancy assumptions (`primaryDeathAge`, `spouseDeathAge`) to test asymmetric longevity (e.g., one spouse passes at 82, the other lives to 96).
2. **Survivor Transition ("Widow's Tax Penalty"):**
   - Tax filing status shifts from **Married Filing Jointly (MFJ)** to **Single** the year after first spouse's death (compressing tax brackets and IRMAA thresholds in half while RMDs on inherited Traditional accounts continue!).
   - Social Security adjusts to the higher of the two benefits (losing the smaller check).
   - Spending adjusts via a configurable `survivorSpendingMultiplier` (typically 0.70–0.85 of couple spending).
3. **Long-Term Care (LTC) & Late-Life Healthcare Shocks:**
   - Configurable multi-year LTC spending phase near end of life (e.g., final 2–4 years per spouse in real dollars), optional LTC insurance benefit offset, or self-insurance reserve.
4. **Estate & Legacy Target:**
   - Optional minimum legacy floor (e.g., preserve home equity or \$X real dollars), plus tracking of tax character at death (taxable step-up in basis vs. Roth vs. Traditional accounts subject to heir 10-year RMD rule).

---

## Pillar 6: Multi-Scenario Modeling & Post-Retirement Management

### Scenario Composition Model
Instead of duplicating entire financial profiles, DeFire uses a **Base Plan + Declarative Scenario Overrides** model:
- Every scenario inherits current live account snapshots, household demographics, and mortgages from the Base Plan, then overrides any subset of:
  - Retirement year/age (primary & spouse independently)
  - Part-time / CoastFIRE / BaristaFIRE income streams
  - Spending phases (e.g., *Go-Go* ages 42–60, *Slow-Go* 61–79, *No-Go* 80+ + travel/sabbatical/car replacement lump sums)
  - Residency state timeline
  - Mortgage payoff strategy
  - ACA subsidy regime (enhanced vs. 400% cliff) & healthcare buffer
  - Investment return assumptions (deterministic mean, conservative stress test, or historical/Monte Carlo sequence-of-returns)
  - Withdrawal ordering & Roth conversion target ceiling (e.g., *"convert Traditional → Roth up to top of 12% bracket or 390% FPL, whichever is lower"*)

### Post-Retirement Management Layer
- **Actual vs. Plan Ledger:** Annual/monthly spending check-ins against scenario budget & dynamic withdrawal guardrails (e.g., Guyton-Klinger ±10% capital preservation / prosperity rules).
- **Annual Tax & MAGI Execution Plan:** Interactive tracker for the current calendar year showing remaining headroom before ACA cliff, 0% LTCG ceiling, and next federal/state bracket.

---

## Pillar 7: AI Querying via MCP

Once account snapshots, residency plans, mortgages, healthcare assumptions, and scenarios are stored in `@defire/db`, `@defire/mcp-server` exposes structured, deterministic tools to both **Claude Pro** and **Gemini Pro**:

- `get_financial_snapshot` — Current net worth, account breakdown by tax bucket, liquid vs. retirement split, and active mortgages.
- `list_scenarios` — All saved scenarios with key parameters.
- `run_projection` — Runs the pure `@defire/engine` year-by-year projection for a saved scenario (with optional ephemeral "what-if" overrides like `retireYear`, `annualSpendingCents`, `payoffMortgageAtRetirement`, `stateCode`, or `acaRegime`).
- `compare_scenarios` — Runs 2+ scenarios side-by-side and returns key KPIs (success/depletion age, terminal real net worth, lifetime taxes, lifetime net healthcare costs, peak ACA subsidy, mortgage interest saved).
- `analyze_mortgage_payoff` — Compares keeping the mortgage vs. extra payments vs. lump-sum payoff at FIRE.
- `estimate_aca_healthcare` — Evaluates ACA premiums, MAGI subsidies, and cliff sensitivity across income levels for a given household age & state.
