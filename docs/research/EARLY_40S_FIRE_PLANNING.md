# Early-40s FIRE Financial Planning Reference (50–60 Year Horizon)

**Verification Date:** December 31, 2026  
**Scope:** Reusable financial planning formulas, withdrawal rules, healthcare/mortgage/SS/LTC benchmarks, and stress-test suite for DeFire (`@defire/domain`, `@defire/engine`, `@defire/mcp-server`).

---

## 1. Safe Withdrawal Rates, Glidepaths & Dynamic Guardrails (50–60 Year Horizon)

### 1.1 Why Static 4% (and Bengen's 4.7%) Breaks Down at Age 42
- Extending retirement from 30 years to **50–60 years** (ages 42 → 95–102) drops historical zero-failure static SWRs (ERN / Karsten Jeske) to **~3.25%–3.50%** (before fees/taxes/bequest).
- **ERN Part 65 (Sept 2026) Audit of Bengen's 2025 4.7% Rule:** Over a 50-year horizon with 25% bequest and high starting valuations (`CAPE > 20`), Bengen's 4.7% failed in **78.0%–87.8%** of historical cohorts (and even 4.0% showed **9.4%–39.4%** failure conditional on `CAPE > 20`, because pre-1981 small-cap alpha has largely disappeared and ETF expense ratios drag returns).
- **Equity Floor:** Early-40s retirees cannot hold static 50/50 or 40/60 allocations without severe longevity/inflation drag—target **70%–85%+ strategic equities** outside a temporary pre/post-FIRE bond tent.

### 1.2 CAPE-Adjusted SWR & Bond Tent / Rising Equity Glidepath
- **ERN Valuation Rule:** $\text{WR}_t = a + b \cdot (1 / \text{CAPE}_t)$ with `a = 1.75%` (conservative `1.50%`), `b = 0.50` using ERN-adjusted CAPE (`~36` in late 2026 → `3.14%` static core; `2.89%` conservative). Separate **essential floor spending** from **flexible discretionary spending**!
- **Retirement Red Zone (Years −5 to +10) & Bond Tent (Kitces & Pfau):** Peak sequence-of-returns risk occurs when portfolio size is maximal and contributions flip to withdrawals. Build a **shallow, faster FIRE bond tent**: **60/40 or 65/35 at retirement** (5–7 years of essential net withdrawals in **TIPS ladders / intermediate US Treasuries / T-bills**, avoiding long nominal duration risk), gliding back up **+2%–3%/yr to 80/20 or 85/15 by ages 50–55**.

### 1.3 Operational Guardrails Verdict

| Policy | Mechanics | Verdict for DeFire |
| --- | --- | --- |
| **Risk-Based Guardrails** *(Tharp / Kitces / Income Lab)* | Pre-compute exact **Upper Raise Balance** (e.g., 95–100% fundedness) & **Lower Cut Balance** (e.g., 35–50% fundedness) incorporating *all* future cash flows (SS, mortgage payoff, ACA→Medicare drop, spending phases). | **BEST OPERATIONAL DEFAULT** — avoids Guyton-Klinger's severe 28%–54% crash cuts and gives simple dollar bands ("do nothing between `$X` and `$Y`"). |
| **Variable Percentage Withdrawal (VPW)** | `PMT_beg(r_p, remainingYears, -B, bequestTarget)` adjusted for PV of future SS/pensions. | Great **actuarial ceiling** sanity check; pair with smoothing/floor wrapper to tame volatility. |
| **Kitces Ratcheting SWR** | Start conservatively (3.25–3.75%); ratchet spending `+10%` max once every 3 yrs whenever real portfolio `> 1.50 × B_0`; zero downside cuts. | Best preset for **low-flexibility / conservative** couples. |
| **Guyton-Klinger (2006)** | 1.2× / 0.8× initial WR triggers + COLA freeze. | Include for comparison only—ignores future SS/mortgage expirations and produced extreme cuts in Kitces/Tharp 2024 audit. |

---

## 2. Pre-59½ Liquidity Waterfall (Ages 40–59½)

Operate with **two orthogonal valves**—a **Cash-Flow Valve** and an **ACA MAGI Valve**:
1. **Years 1–5 (Bridge Phase):** Spend **Cash + High-Basis Taxable (`SpecID`) + Tier-1 Roth Contributions + HSA Receipt Vault**, while executing annual Traditional → Roth conversions sized to `min(TargetFPL_MAGI, TargetBracket) − UncontrollableIncome`.
2. **Years 6–17 (Seasoned Ladder):** Pull 5-year seasoned Roth conversion rungs at **$0 MAGI** to sustain lifestyle while keeping MAGI tuned under CSR/400% FPL ceilings.
3. **Backup Early-Access Valves:** Governmental **457(b)** (penalty-free on separation—never roll to IRA!), **Rule of 55** (relevant for staggered-spouse / CoastFIRE exit at 55+—never roll to IRA!), **72(t) SEPP** (split into dedicated IRA; Notice 2022-6 `max(5%, 120% AFR)`), and SECURE 2.0 **529 → Roth IRA** (`$35k` lifetime cap/beneficiary, 15-yr account, 5-yr dollars, subject to annual IRA cap + earned income).

---

## 3. Early-40s US Healthcare Bridge & Year-0 COBRA Rules

- **Current 2026–2027 Law:** Enhanced ARP/IRA subsidies expired Dec 31, 2025 → **400% FPL cliff is back** (`$84,600` in 2026; `$86,560` in 2027 for couple of 2, using 1-yr lagged HHS FPL), **OBBBA § 71305 repealed excess APTC repayment caps** (100% clawback risk—target `380%–385% FPL` buffer!), and **OBBBA § 71307 / Notice 2026-5 made ALL ACA Bronze & Catastrophic plans HSA-eligible** (`$8,750` family HSA in 2026 / `$9,000` in 2027 directly lowers MAGI!).
- **Plan Selection by FPL Band:**
  - `138%–200% FPL`: **Silver 94 / Silver 87 CSR** dominates (near-zero deductible / low OOPM).
  - `200%–250% FPL`: Compare Silver 73 vs. **Bronze + HSA** (silver-loaded low premium + `$8,750` MAGI deduction) vs. Silver-loaded Gold.
  - `250%–400% FPL`: **Bronze + HSA** or **Gold** usually beats unsubsidized-CSR Silver.
  - *Calibration Note:* KFF national unsubsidized age-40 Silver avg is `~$625/mo` (2026) / `~$703/mo` (2027), implying an age-21 base closer to **`$490–$550/mo`** (higher than DeFire's initial `$430` placeholder). Model medical inflation at **`CPI + 1.5%–2.0%`**.
- **CMS 3:1 Age Curve:** Age 21 = `1.000`, Age 40 = `1.278`, Age 50 = `1.786`, Age 60 = `2.714`, Age 64 = `3.000` (`NY`/`VT` community-rated flat `1.000`). Subsidies absorb the 3:1 curve *only* if MAGI ≤ 400% FPL!
- **Year-0 COBRA Sequencing Trap:** Once past the 60-day initial window, voluntarily dropping COBRA mid-year is **NOT** a Qualifying Life Event! Either retire **Dec 31** for clean Jan 1 ACA, or use COBRA strictly through **Dec 31** and switch to ACA at Open Enrollment effective Jan 1.
- **Age-65 Medicare & IRMAA:** Transition each spouse independently at 65 (`2026 Part B = $202.90/mo`, `2027 = $209.40/mo`; Part D OOP cap `$2,100` → `$2,400`; Medigap Plan G `~$191–$267/mo` + dental/vision `$1.5k–$3k/yr`). Manage **age 63+ MAGI** for the 2-year IRMAA lookback; use **Form SSA-44** for work stoppage or widowhood appeals.

---

## 4. Mortgage Payoff Planning in Early-40s FIRE

- **ACA MAGI Amplification:** Carrying a `$36k/yr` mortgage funded by MAGI-generating withdrawals adds **22%–31%+ combined federal + state + ACA subsidy-phaseout drag** below the cliff—pushing a `3.25%` nominal mortgage to an **effective risk-free hurdle of ~5.4%–5.9%+**—and an **infinite cliff spike** (`$10k–$22.5k+/yr` lost on `$1` over 400% FPL!).
- **Four Strategies to Model in DeFire:**
  1. **Keep Schedule:** Best only if sub-3.5% rate AND P&I is funded from high-basis/Roth/cash staying comfortably `<385% FPL`.
  2. **Pay Off in Year 1 of Retirement (Not Final W-2 Year!):** Realizing taxable gains to pay off a mortgage in Year 1 (when W-2 = `$0`) captures 0%/15% LTCG vs. peak W-2 + NIIT + state rates; eliminates fixed expense floor & reduces SORR.
  3. **Dedicated Mortgage Sidecar (T-Bills / TIPS / MMF):** Holds principal-matched Treasury ladder; withdraws 0%-MAGI principal monthly while preserving liquidity and option to pay off if yields drop below mortgage rate.
  4. **Recast / Partial Lump Sum:** Lowers monthly P&I just enough to stay under 400% FPL while keeping a low-rate loan.

---

## 5. Social Security, Asymmetric Longevity & Long-Term Care

- **Early-40s Zero-Year Myth Busted:** 2026 PIA bend points = **90%** up to `$1,286` AIME (`2027: $1,340`), **32%** up to `$7,749` (`2027: $8,077`), **15%** above (2026 taxable max `$184,500`). Working **15 years** at cap still captures **~65.3%** of max FRA PIA; **18 years** captures **~74.4%**! CoastFIRE/BaristaFIRE wages displace zero years inside the lucrative **32% bend point**.
- **2026 Trustees Solvency Stress Test:** OASI reserves project depletion **Q4 2032 (78% payable)**; combined OASDI **Q3 2034 (83% payable)**. Default `100%` scheduled + one-click **`78%` haircut stress test**.
- **Couple Claiming Rule:** Higher earner delays to **age 70 (+24% DRCs)** to maximize the **survivor benefit** (joint second-to-die longevity!) and create an 8-year low-SS Roth conversion window (62–69). Lower earner claims flexibly (62–67).
- **LTC Benchmarks (CareScout 2025 Survey, released Mar 2026):**
  - ~70% of 65+ adults need some LTSS (avg **3.7 yrs women / 2.2 yrs men**; peak ages 80–90+).
  - National medians: In-home aide (44 hr/wk) **`$80,080/yr`**; Assisted Living **`$74,400/yr`**; Nursing Home semi-private **`$114,975/yr`**, private **`$129,575/yr`** (state range `$91k` MO/TX to `$221k` OR). Escalate at `CPI + 1.5%–2.0%`.
  - Financing: Most affluent FIRE couples **self-insure** (`$300k–$600k` real reserve / home equity + HSA/Roth tail) or evaluate standalone/hybrid LTC around ages **55–65** (not 40s!).

---

## 6. Multi-Scenario & Stress-Test Suite for DeFire

- **Core Archetypes:** Full FIRE (±2 yrs), CoastFIRE, BaristaFIRE / Staggered Spouse Exit (checking marginal ACA cost of part-time wages!), Sabbatical / Mini-Retirement, Fat vs. Lean Essential Floor.
- **4-Phase Spending Smile + Lumpy Schedule:** Active Bridge (42–59) → Go-Go (60–72) → Slow-Go (73–82, ~`−1%/yr` real) → No-Go + LTC Surge (83+). Never smooth away `$40k–$60k` lumpy hits (cars, roofs, remodels, moving friction `6–8%` sale cost) because single-year lumps cause ACA cliff breaches!
- **Mandatory Historical & Policy Stress Tests:**
  - *1966–1982 Stagflation* (worst long-horizon test), *1929 Crash*, *2000 Lost Decade (high CAPE)*, *2022 Rate+Inflation Shock*
  - *Policy Shock:* No ACA Subsidies + 78% Social Security + `+4%` federal brackets
  - *Longevity & Survivor Shock:* Dual age-100; Higher earner dies at 68–72 + survivor lives to 96; 5-year private LTC tail (`$130k–$180k/yr` real)
- **Simulation Method:** Pair **exact rolling historical cohorts** (1871/1926–present Shiller/Ibbotson fixture) with **seeded block-bootstrap Monte Carlo** (preserving inflation-bond correlation & volatility clustering, filterable by starting `minCAPE`).
