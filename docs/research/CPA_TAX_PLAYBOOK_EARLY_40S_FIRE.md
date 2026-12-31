# DeFire CPA-Grade Tax Planning Knowledge Base & Playbook

**Target Profile:** US Married Couple (MFJ) Transitioning from High-Earning Accumulation → Early-40s FIRE → Age 59½ → Age 65 Medicare → Age 75 RMDs → Survivor / End-of-Life  
**Verification Date:** December 31, 2026  
**Primary Authoritative Anchor:** *One, Big, Beautiful Bill Act (OBBBA / "Working Families Tax Cuts")*, **P.L. 119-21** (signed July 4, 2025); IRS **Rev. Proc. 2025-32** (2026), **Rev. Proc. 2026-35** (2027), **Rev. Proc. 2025-25** (2026 ACA), **Rev. Proc. 2026-26** (2027 ACA), **Rev. Proc. 2025-19** (2026 HSA), **Rev. Proc. 2026-24** (2027 HSA), **Notice 2025-67** (2026 retirement), **Notice 2026-66** (2027 retirement), **Notice 2026-5** (2026 HSA/ACA Bronze expansion); **HHS ASPE** 2025 & 2026 Poverty Guidelines; **CMS** Nov 14, 2025 & Nov 17, 2026 Fact Sheets.

> **Disclaimer / Usage Note:** This is a reusable technical engineering and tax-modeling reference for DeFire (`@defire/domain`, `@defire/engine`, `@defire/mcp-server`). Verify final tax filing positions with a licensed CPA/EA and update annual inflation-indexed parameters each filing season.

---

## 0. Critical 2025–2026 Legislative Baseline

Five major federal law changes directly govern DeFire's tax and healthcare engine:

1. **OBBBA Permanent TCJA Extension (P.L. 119-21, July 4, 2025):** TCJA's 7 brackets (10%–37%), doubled standard deduction, $0 personal exemption, and expanded estate tax exemption (**$15M/person / $30M MFJ in 2026**) are now **permanent** (no 2026 sunset).
2. **ACA Enhanced Subsidies EXPIRED Dec 31, 2025:** The ARP/IRA suspension of the 400% FPL cliff and 8.5% cap **lapsed**. For **2026 and 2027**, the **hard 400% FPL subsidy cliff is current law**, and statutory applicable contribution percentages rose sharply (up to **9.96%** in 2026, **10.22%** in 2027).
3. **Excess APTC Repayment Caps REPEALED (P.L. 119-21 § 71305; IRC § 36B(f)(2)):** Starting **tax year 2026**, the former Form 8962 Table 5 clawback caps ($375–$3,250) are **eliminated at every income level**. Taxpayers must repay **100% of excess APTC** directly via Schedule 2.
4. **ALL ACA Bronze & Catastrophic Plans Are Now HSA-Eligible (P.L. 119-21 § 71307; IRS Notice 2026-5):** Effective **January 1, 2026**, *every* ACA Exchange Bronze and Catastrophic plan (plus qualifying off-Exchange equivalents and ICHRA/QSEHRA purchases) counts as an HDHP for HSA contributions—even if deductible/OOPM don't match standard HDHP limits. Direct Primary Care (DPC) fees (≤$150/mo individual, ≤$300/mo family in 2026/2027) and permanent pre-deductible telehealth no longer break HSA eligibility.
5. **FPL 1-Year Lag Rule (26 CFR § 1.36B-1(h)):** ACA Marketplace coverage for **year `Y`** uses **HHS FPL from year `Y − 1`**. Thus, 2026 ACA coverage uses the **2025 HHS FPL ($21,150 for 2 people → $84,600 cliff)**, while 2027 ACA coverage uses the **2026 HHS FPL ($21,640 for 2 people → $86,560 cliff)**. Medicaid expansion eligibility uses **current-year** HHS FPL (`$21,640 × 138% = $29,863` in 2026).

---

## 1. Current Tax Law Baseline (2025–2026 Verified + 2027 Preview)

*Indexing Key:* `[CCPI]` = Chained CPI-U annually indexed | `[HHS]` = HHS FPL annually indexed (1-yr lag for ACA) | `[STAT]` = Unindexed statutory cliff | `[SUNSET]` = Temporary provision

### 1.1 Federal Ordinary Income Tax Brackets (`Taxable Income`) `[CCPI]`

| Rate | 2025 Single | 2025 MFJ | 2026 Single *(Rev. Proc. 2025-32)* | 2026 MFJ *(Rev. Proc. 2025-32)* | 2027 Single *(Rev. Proc. 2026-35)* | 2027 MFJ *(Rev. Proc. 2026-35)* |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **10%** | $0 – $11,925 | $0 – $23,850 | $0 – $12,400 | $0 – $24,800 | $0 – $12,800 | $0 – $25,600 |
| **12%** | $11,926 – $48,475 | $23,851 – $96,950 | $12,401 – $50,400 | $24,801 – $100,800 | $12,801 – $52,025 | $25,601 – $104,050 |
| **22%** | $48,476 – $103,350 | $96,951 – $206,700 | $50,401 – $105,700 | $100,801 – $211,400 | $52,026 – $109,125 | $104,051 – $218,250 |
| **24%** | $103,351 – $197,300 | $206,701 – $394,600 | $105,701 – $201,775 | $211,401 – $403,550 | $109,126 – $208,325 | $218,251 – $416,650 |
| **32%** | $197,301 – $250,525 | $394,601 – $501,050 | $201,776 – $256,225 | $403,551 – $512,450 | $208,326 – $264,550 | $416,651 – $529,100 |
| **35%** | $250,526 – $626,350 | $501,051 – $751,600 | $256,226 – $640,600 | $512,451 – $768,700 | $264,551 – $661,375 | $529,101 – $793,650 |
| **37%** | $626,351+ | $751,601+ | $640,601+ | $768,701+ | $661,376+ | $793,651+ |

*Note:* OBBBA granted an extra one-time 4% inflation boost to the 10% and 12% brackets in 2026. Above 32% (35%/37%), MFJ thresholds are less than 2× Single ("marriage penalty" band).

### 1.2 Standard Deduction, Senior Deductions & Key OBBBA Itemized Rules

| Provision | 2025 *(OBBBA + IRS)* | 2026 *(Rev. Proc. 2025-32)* | 2027 *(Rev. Proc. 2026-35)* | Indexing / Status |
| :--- | :--- | :--- | :--- | :--- |
| **Std. Deduction — Single / MFS** | $15,750 | $16,100 | $16,600 | `[CCPI]` Permanent |
| **Std. Deduction — MFJ / QSS** | $31,500 | $32,200 | $33,200 | `[CCPI]` Permanent |
| **Std. Deduction — HoH** | $23,625 | $24,150 | $24,925 | `[CCPI]` Permanent |
| **Personal Exemption** | $0 | $0 | $0 | Permanent repeal |
| **Age 65+ Add'l Std. Ded. (per spouse)** | $1,950 S / $1,600 MFJ | $2,050 S / $1,650 MFJ | $2,100 S / $1,700 MFJ | `[CCPI]` Permanent |
| **OBBBA Enhanced Senior Ded. (65+)** | $6,000/person | $6,000/person | $6,000/person | `[SUNSET]` 2025–2028; 6% phaseout >$75k S / >$150k MFJ *(below-the-line; available to itemizers & non-itemizers; does NOT lower MAGI or SS provisional income)* |
| **SALT Deduction Cap** | $40,000 *($20k MFS)* | $40,400 *($20,200 MFS)* | +1%/yr thru 2029 | `[SUNSET]` 30% phaseout >$500k (`$505k` in 2026) down to $10k floor; reverts to $10k in 2030 |
| **Non-Itemizer Cash Charitable Ded.** | N/A | $1,000 S / $2,000 MFJ | $1,000 S / $2,000 MFJ | IRC § 63(b)(4); cash to public charities only (**no DAFs**); reduces taxable income, *not* AGI |
| **Itemized Charitable AGI Floor** | 0% | **0.5% of AGI floor** | **0.5% of AGI floor** | P.L. 119-21 eff. 2026 (cash & non-cash combined) |
| **Top-Bracket Itemized Ded. Cap** | None | **35% max benefit** (2/37 cutback, IRC § 68) | Same | Hits 37% bracket taxpayers eff. 2026 |

### 1.3 Long-Term Capital Gains (LTCG) & Qualified Dividends (`Taxable Income`) `[CCPI]`

| LTCG Rate | 2025 Single | 2025 MFJ | 2026 Single *(Rev. Proc. 2025-32)* | 2026 MFJ *(Rev. Proc. 2025-32)* | 2027 Single *(Rev. Proc. 2026-35)* | 2027 MFJ *(Rev. Proc. 2026-35)* |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **0%** | $0 – $48,350 | $0 – $96,700 | $0 – $49,450 | $0 – $98,900 | $0 – $51,050 | $0 – $102,100 |
| **15%** | $48,351 – $533,400 | $96,701 – $600,050 | $49,451 – $545,500 | $98,901 – $613,700 | $51,051 – $563,200 | $102,101 – $633,600 |
| **20%** | $533,401+ | $600,051+ | $545,501+ | $613,701+ | $563,201+ | $633,601+ |

*Other capital rates:* Unrecaptured § 1250 real estate depreciation recapture = max **25%**; Collectibles = max **28%**; Short-term gains = ordinary rates.

### 1.4 Surtaxes & AMT (Unindexed Thresholds + 2026 AMT Tightening)

| Tax | Rate | Single | MFJ | MFS | Indexing / Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **NIIT (IRC § 1411)** | **3.8%** on lesser of Net Inv. Income or MAGI excess | >$200,000 | >$250,000 | >$125,000 | `[STAT]` **Unindexed since 2013.** Top LTCG+NIIT = **23.8%** |
| **Add'l Medicare Tax** | **0.9%** on earned wages / SE income | >$200,000 | >$250,000 | >$125,000 | `[STAT]` **Unindexed since 2013** |
| **AMT (2026, Form 6251)** | **26%** up to $244,500 excess ($122,250 MFS); **28%** above | Exemp **$90,100**; phaseout **$500,000** *(gone $680,200)* | Exemp **$140,200**; phaseout **$1,000,000** *(gone $1,280,400)* | Exemp **$70,100**; phaseout **$500,000** *(gone $640,200)* | **P.L. 119-21 § 70107:** Phaseout reset to 2018 levels & **accelerated from 25% → 50%** (2027: $93k S / $144.7k MFJ; 28% >$252.5k; phaseout $515,950 S / $1,031,900 MFJ) |

### 1.5 Retirement, IRA & HSA Contribution Limits (2025–2027 Verified)

| Limit | 2025 | 2026 *(Notice 2025-67 / RP 2025-19)* | 2027 *(Notice 2026-66 / RP 2026-24)* | Key Notes |
| :--- | :--- | :--- | :--- | :--- |
| **401(k)/403(b)/457(b) § 402(g) Deferral** | $23,500 | **$24,500** | $25,500 | Per person across all plans |
| **Age 50+ Catch-Up / Ages 60–63 Super** | $7,500 / $11,250 | **$8,000 / $11,250** | $8,500 / $11,750 | **Mandatory Roth catch-up** (IRC § 414(v)(7)) if prior-yr FICA wages >**$150k (2026)** / **$155k (2027)** |
| **§ 415(c) Defined Contribution Cap** | $70,000 | **$72,000** | $75,000 | Excludes catch-ups; Mega Backdoor ceiling |
| **§ 401(a)(17) Compensation Cap** | $350,000 | **$360,000** | $375,000 | Caps employer match calculation base |
| **Traditional / Roth IRA Limit (<50 / 50+)** | $7,000 / $8,000 | **$7,500 / $8,600** | $7,500 / $8,600 | Catch-up **$1,100** in 2026/2027 |
| **Roth IRA MAGI Phaseout — Single** | $150k–$165k | **$153,000 – $168,000** | $158,000 – $173,000 | Direct contrib. blocked above upper bound |
| **Roth IRA MAGI Phaseout — MFJ** | $236k–$246k | **$242,000 – $252,000** | $250,000 – $260,000 | Use Backdoor Roth if >$252k (watch pro-rata!) |
| **Trad. IRA Deduct. Phaseout (Active)** | $79k–$89k S / $126k–$146k MFJ | **$81k–$91k S / $129k–$149k MFJ** | $83k–$93k S / $133k–$153k MFJ | Non-active spouse w/ active spouse: $242k–$252k (2026) / $250k–$260k (2027) |
| **HSA — Self-Only / Family / 55+ Catch-up** | $4,300 / $8,550 / $1,000 | **$4,400 / $8,750 / $1,000** | $4,500 / $9,000 / $1,000 | 55+ catch-up `[STAT]` unindexed; per spouse |
| **HDHP Min. Ded. / Max. OOP (Std.)** | $1,650/$3,300 min ded. | **$1,700/$3,400 min**; **$8,500/$17,000 max** | $1,750/$3,500 min; $8,700/$17,400 max | **2026+ Exemption:** All ACA Exchange Bronze/Catastrophic plans qualify regardless (Notice 2026-5) |

### 1.6 ACA Federal Poverty Level (FPL) & Applicable Percentage Tables `[HHS]` / `[CCPI]`

**HHS FPL — 48 Contiguous States & D.C.** *(AK & HI are higher: 2025 FPL 2-person = $26,440 AK / $24,320 HI; 2026 FPL 2-person = $27,050 AK / $24,890 HI)*:

| Household Size | **2025 HHS FPL** *(Governs **2026 ACA**)* | 400% Cliff *(2026 ACA)* | **2026 HHS FPL** *(Governs **2027 ACA** & 2026 Medicaid)* | 400% Cliff *(2027 ACA)* |
| :--- | :--- | :--- | :--- | :--- |
| **1 Person** | $15,650 | **$62,600** | $15,960 | **$63,840** |
| **2 People (Couple)** | **$21,150** | **$84,600** | **$21,640** | **$86,560** |
| **3 People** | $26,650 | $106,600 | $27,320 | $109,280 |
| **4 People** | $32,150 | $128,600 | $33,000 | $132,000 |
| *Each Additional* | +$5,500 | +$22,000 | +$5,680 | +$22,720 |

**2026 & 2027 ACA Applicable Percentage Table** *(Statutory cliff returned; linear interpolation within each band — IRS Rev. Proc. 2025-25 & 2026-26)*:

| FPL Band | 2021–2025 *(Expired ARP/IRA)* | **2026 *(Rev. Proc. 2025-25)*** | **2027 *(Rev. Proc. 2026-26)*** | 2026 Add-On Marginal Tax Rate *(PTC loss only)* |
| :--- | :--- | :--- | :--- | :--- |
| **< 133% FPL** | 0.00% | **2.10%** *(flat)* | 2.15% *(flat)* | ~2.1% |
| **133% – <150% FPL** | 0.00% | **3.14% – 4.19%** | 3.23% – 4.30% | **11.4% – 13.5%** |
| **150% – <200% FPL** | 0.00% – 2.00% | **4.19% – 6.60%** | 4.30% – 6.78% | **11.4% – 16.2%** |
| **200% – <250% FPL** | 2.00% – 4.00% | **6.60% – 8.44%** | 6.78% – 8.66% | **14.0% – 17.6%** |
| **250% – <300% FPL** | 4.00% – 6.00% | **8.44% – 9.96%** | 8.66% – 10.22% | **16.0% – 19.1%** |
| **300% – 400% FPL** | 6.00% – 8.50% | **9.96%** *(flat)* | 10.22% *(flat)* | **9.96%** |
| **> 400% FPL** | 8.50% cap *(no cliff)* | **NO CREDIT (Hard Cliff)** | **NO CREDIT (Hard Cliff)** | **∞ at $1 over cliff** (0% past cliff) |

*Employer Affordability Safe Harbor:* **9.02% (2025)** → **9.96% (2026)** → **10.22% (2027)**.

### 1.7 Medicare Part B/D & IRMAA Brackets (2-Year MAGI Lookback)

**2026** uses **2024 MAGI**; **2027** uses **2025 MAGI**. Each tier is a **hard $1 cliff** per Medicare-enrolled spouse:

| Tier | 2026 Single *(MFJ)* | 2026 Part B Total *(IRMAA)* | 2026 Part D IRMAA | 2027 Single *(MFJ)* | 2027 Part B Total *(IRMAA)* | 2027 Part D IRMAA |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Base** | ≤$109k *(≤$218k)* | **$202.90** *(+$0.00)* | +$0.00 | ≤$112k *(≤$224k)* | **$209.40** *(+$0.00)* | +$0.00 |
| **Tier 1** | >$109k–$137k *(>$218k–$274k)* | $284.10 *(+$81.20)* | +$14.50 | >$112k–$141k *(>$224k–$282k)* | $293.10 *(+$83.70)* | +$15.40 |
| **Tier 2** | >$137k–$171k *(>$274k–$342k)* | $405.80 *(+$202.90)* | +$37.50 | >$141k–$177k *(>$282k–$354k)* | $418.80 *(+$209.40)* | +$39.70 |
| **Tier 3** | >$171k–$205k *(>$342k–$410k)* | $527.50 *(+$324.60)* | +$60.40 | >$177k–$212k *(>$354k–$424k)* | $544.40 *(+$335.00)* | +$64.00 |
| **Tier 4** | >$205k–<$500k *(>$410k–<$750k)* | $649.20 *(+$446.30)* | +$83.30 | >$212k–<$500k *(>$424k–<$750k)* | $670.00 *(+$460.60)* | +$88.30 |
| **Tier 5** | ≥$500k *(≥$750k)* | $689.90 *(+$487.00)* | +$91.00 | ≥$500k *(≥$750k)* | $711.80 *(+$502.40)* | +$96.40 |

*Part B Annual Deductible:* **$283 (2026)** / **$292 (2027)**. *Part A Deductible:* **$1,736 (2026)** / **$1,776 (2027)**. *Part D OOP Cap:* **$2,100 (2026)** / **$2,400 (2027)**. Tier 5 `$500k/$750k` line is frozen by statute through 2027, indexing in 2028.

### 1.8 SECURE 2.0 RMD Ages & Federal Estate Exemption

- **RMD Required Beginning Age (SECURE 2.0 § 107):** Born 1951–1959 = **73**; Born **1960 or later** *(all early-40s couples!)* = **Age 75**.
- *Missed RMD penalty:* **25%** (reduced to **10%** if corrected within 2 years).
- *Designated Roth 401(k)/403(b)/gov-457(b):* **NO lifetime RMDs** starting 2024.
- *First-Year April 1 Rule:* Delaying first RMD to April 1 of age 76 forces **2 RMDs in one tax year**.
- **Federal Estate & Gift Tax:** **$15,000,000/person ($30M MFJ)** in 2026 (permanent, OBBBA); **$15,480,000/person** in 2027. Annual gift exclusion: **$19,000 (2025/2026)** → **$20,000 (2027)**.

### 1.9 Notable State Tax Rules (Starter States + Key Non-Conformities)

| State | 2026 Ordinary Rates | LTCG Treatment | Social Security / Retirement Income | Key State Traps (Estate / HSA / Future Law) |
| :--- | :--- | :--- | :--- | :--- |
| **TX, FL, NV** | **0%** | **0%** | Exempt | No estate tax. **Community property:** TX, NV. **Non-expansion Medicaid:** TX, FL (<100% FPL gap). |
| **WA** | **0%** *(until 2028)* | **7%** on net LTCG >**$290k** *(2026)*; **9.9%** >$1M taxable LTCG (**>$1.29M total**) *(real estate & ret. accts exempt)* | Exempt | **ESSB 6346 (2026):** **9.9% income tax on AGI >$1M starts Jan 1, 2028** (coordinated via § 205 credit vs. CGT). **WA Estate Tax (SB 6347, eff. Jul 1, 2026):** **$3.0M** non-portable exclusion, **10%–20%** top rate. **Community property.** |
| **CA** | Progressive **1%–12.3%** + **1% MHSA >$1M** = **13.3%** | **Ordinary income** (up to 13.3%) | SS **exempt**; 401(k)/IRA **fully taxed** | **NO HSA CONFORMITY** (contributions & annual earnings taxed!). **Community property.** No estate tax. |
| **OR** | **4.75% – 9.9%**; 0% sales tax | **Ordinary income** (up to 9.9%) | SS **exempt**; 401(k)/IRA taxed | **Lowest US estate tax exemption: $1.0M** (10%–16%), non-portable. |
| **NY** *(+NYC)* | Progressive up to **10.9%** + NYC up to **3.876%** | **Ordinary income** | SS **exempt**; private pension/IRA $20k exclusion *(59½+)* | **Estate tax $7.35M (2026)** with **105% cliff** (exceeding 105% taxes entire estate from $0). Non-portable. |
| **CO** | **4.40% flat** | Ordinary (4.40%) | **Taxes SS** (exempt 65+; ages 55–64 partial) | No estate tax. |
| **NC** | **3.99% flat** *(dropped from 4.25% Jan 2026)* | Ordinary (3.99%) | SS **exempt**; 401(k)/IRA taxed | No estate tax. |
| **AZ** | **2.50% flat** | 25% LTCG subtraction (eff. **1.875%**) | SS **exempt**; 401(k)/IRA taxed | **Community property.** No estate tax. |
| **NJ** | Progressive up to **10.75%** | Ordinary | Partial ret. exclusions | **NO HSA CONFORMITY** (like CA!). Inheritance tax on non-lineal heirs. |

*8 states still taxing Social Security in 2026:* **CO, CT, MN, MT, NM, RI, UT, VT**.

---

## 2. Retirement Transition Year ("Year 0") CPA Checklist

- [ ] **Optimize Mid-Year Retirement Date:** Retiring May–July often drops marginal brackets from 32–35% to 22–24% while capturing H1 bonuses/vests—*but* verify full-year ACA MAGI before claiming subsidies.
- [ ] **Front-Load Tax-Advantaged Buckets Before Final Paycheck:**
  - **401(k) Pre-Tax:** Max `$24,500` each (2026). Check employer **match true-up** so front-loading doesn't forfeit per-paycheck match.
  - **Mega Backdoor Roth:** Fill after-tax 401(k) up to `$72,000` § 415(c) cap (2026), converting immediately.
  - **HSA (Prorated vs. Last-Month Rule):** `$8,750` family (2026) is prorated by months of HDHP coverage unless HDHP-eligible on **December 1** (e.g., via ACA Bronze plan per Notice 2026-5) **AND** remaining HDHP-eligible through all of Year 1 (12-month testing period!).
  - **Backdoor Roth IRA (`$7,500` each in 2026):** Ensure **$0 balance across ALL Traditional/Rollover/SEP/SIMPLE IRAs on Dec 31** (Pro-Rata Rule!).
- [ ] **Equity Compensation (RSU / ESPP / ISO AMT):**
  - **RSUs:** Flat 22% federal supplemental withholding (<$1M) frequently under-withholds in 32–35% brackets.
  - **ESPP:** Check qualifying (>2 yrs grant AND >1 yr purchase) vs. disqualifying disposition before creating Year-1 ordinary income.
  - **ISOs & 2026 AMT Trap:** Under **P.L. 119-21 § 70107**, 2026 AMT exemption phases out at **50%** (not 25%) starting at `$1,000,000` MFJ (gone at `$1,280,400`). ISO bargain element does **not** count toward AGI/ACA MAGI in the exercise year (only AMT); track **Form 8801 Minimum Tax Credit** recovery in Year 1+.
- [ ] **Donor-Advised Fund (DAF) Charitable Bunching (2026 OBBBA Math):** Bundle 5–10 years of giving in Year 0 using lowest-basis appreciated stock (>1 yr held). Subtract the **0.5% AGI floor** (eff. 2026), check the **35% max benefit cap** if in 37% bracket, and compare against `$32,200` std. ded. + `$40,400` SALT cap. (DAFs do *not* qualify for the `$2,000` non-itemizer cash deduction—save direct cash ≤`$2,000/yr` for retirement years.)
- [ ] **Pre-Retirement Tax-Loss Harvesting:** Realize losses before Dec 31 to offset `$3,000` ordinary income at peak rates + carry forward unlimited losses into retirement (watch ±30-day wash-sale rule across *both spouses* and IRAs, including DRIP).
- [ ] **Avoid Transition-Year ACA Subsidy Clawback:** ACA MAGI is strictly **full calendar year**. If H1 W-2 already exceeds 400% FPL (`$84,600` in 2026), **elect COBRA through Dec 31** OR **enroll in unsubsidized ACA Bronze + max HSA with `$0` APTC**. Under P.L. 119-21 § 71305, **100% of excess APTC is clawed back with no cap**.
- [ ] **Skip Year-0 Roth Conversions & Guard 401(k)/457(b) Rollovers:** Defer conversions to Jan of Year 1; do not roll 401(k) → IRA if Backdoor Roths or Rule of 55 apply; **never** roll governmental 457(b) → IRA before 59½.

---

## 3. ACA MAGI Optimization vs. Tax-Bracket Filling

### 3.1 Four Distinct MAGI Definitions (Never Conflate)

- **ACA MAGI** (`IRC § 36B(d)(2)(B)`): `AGI + Tax-Exempt Muni Interest + Excluded Foreign Earned Income (§ 911) + Non-Taxable Social Security`
- **Medicare IRMAA MAGI** (`42 U.S.C. § 1395r(i)`): `AGI (2 yrs prior) + Tax-Exempt Muni Interest` *(excludes non-taxable SS)*
- **NIIT MAGI** (`IRC § 1411(d)`): `AGI + Net Excluded § 911 Income` *(excludes muni interest)*
- **SS Provisional Income** (`IRC § 86(b)(2)`): `AGI_ex_SS + Tax-Exempt Interest + 0.5 × Gross SS`

### 3.2 Cash-Flow Matrix: What Counts Toward ACA MAGI?

| Funding Source | Federal Tax | Counts Toward ACA MAGI? | Strategic Role |
| :--- | :--- | :--- | :--- |
| W-2 / 1099 / BaristaFIRE | Ordinary (+FICA/SE) | **YES (100%)** | Offset via 401(k)/HSA |
| Traditional 401(k)/IRA/457(b) Withdrawal | Ordinary (+10% <59½ w/o exc.) | **YES (100%)** | Fill standard deduction (`$32.2k` in 2026) |
| Roth Conversion | Ordinary (no 10% pen.) | **YES (100%)** | Calibrate ladder below target FPL band |
| Taxable Brokerage — Return of Basis | **$0** | **NO ($0)** | **MVP Funding Valve** in ACA years |
| Taxable Brokerage — Realized Gain | LTCG (0/15/20%) or Ord. | **YES (100% of gain only)** | Use `SpecID` highest-basis lots to minimize MAGI |
| Dividends & HYSA/CD Interest | Qual. LTCG or Ord. | **YES (100%)** | Uncontrollable baseline MAGI floor |
| Municipal Bond Interest | $0 Federal | **YES (100% added back!)** | **TRAP:** Does NOT shelter ACA/IRMAA/SS |
| Roth Contributions & Seasoned Conversions | **$0** | **NO ($0)** | **Zero-MAGI Valve** for lumpy spending & cliffs |
| HSA Qualified Reimbursement (Vault) | **$0** *(excl. CA/NJ)* | **NO ($0)** | **Zero-MAGI Valve** |
| HSA Contribution (incl. ACA Bronze 2026+) | Above-the-line Deduction | **REDUCES MAGI (−100%)** | `$8,750` (2026) shields cliff up to April 15! |
| Cash Principal / HELOC / SBLOC / § 121 Home Exclusion | **$0** | **NO ($0)** | Liquidity buffer / cliff shield |
| Capital Loss Deduction (up to `$3k/yr`) | Ordinary offset | **REDUCES MAGI (up to −$3k)** | Use Year-0 TLH carryforwards |

### 3.3 Exact 2026 Stealth Tax Thresholds (2-Person Couple, Lower 48)

| Threshold | 2026 MAGI | Effect | Silver Plan AV (CSR) |
| :--- | :--- | :--- | :--- |
| **100% FPL** | **$21,150** | Minimum PTC floor in non-expansion states (TX, FL). Below = Coverage Gap ($0 PTC). | 94% AV *(100–150%)* |
| **138% FPL** | **$29,863** *(2026 FPL!)* | Expansion-state Medicaid line (CA, WA, NY, OR, CO, NC, AZ). Below = Medicaid, no PTC. | Medicaid |
| **150% FPL** | **$31,725** | CSR Cliff #1: 94% AV → 87% AV Silver | 87% AV *(150–200%)* |
| **200% FPL** | **$42,300** | CSR Cliff #2: 87% AV → 73% AV Silver | 73% AV *(200–250%)* |
| **250% FPL** | **$52,875** | CSR Cliff #3: 73% AV → 70% standard Silver | 70% AV *(>250%)* |
| **300% FPL** | **$63,450** | Applicable % hits flat 9.96% (2027: 10.22%) | 70% AV |
| **400% FPL** | **$84,600** *(2027: **$86,560**)* | **HARD CLIFF:** `$1` over forfeits 100% of PTC (`$8k–$30k+/yr`) with **NO repayment cap**! | Unsubsidized |

**Stealth MTR Warning:** Converting `+$10,000` from `$50k → $60k` MAGI in 2026 costs `$1,060` federal tax (`10.6%`) + `$1,706` lost PTC (`17.06%`) = **27.66%–29.1%+ blended federal MTR BEFORE state tax!**

**Two Optimal Strategies (Never Sit in the `$90k–$120k` Dead Zone!):**
- **Strategy A — "MAGI Squeeze":** Target `139%–150% FPL` (`~$30k–$31.7k` → ~$0 fed tax + 94% AV CSR + max PTC) OR `≤385% FPL` (`~$81.5k` leaving `$2.5k–$3k` Q4 buffer against uncapped clawback). Fund remaining spending from basis/cash/Roth/HSA.
- **Strategy B — "Alternating Conversion Sprint":** If huge Traditional balances (`>$2M+`) threaten an age-75 RMD bomb, deliberately alternate **1–2 high-conversion "burn" years** (fill 22%/24% bracket, buy unsubsidized Bronze + max `$8,750` HSA) with **3–5 ultra-low-MAGI ACA CSR years**.

---

## 4. 0% LTCG & Tax-Gain Harvesting Playbook

- **Bracket Stacking:** Ordinary income fills the bottom; LTCG/Qualified Dividends stack on top.
  - **2026 MFJ 0% Ceiling:** `$32,200` std. ded. + `$98,900` 0% LTCG = **`$131,100` gross** (`$135,300` in 2027).
  - Formula: `zeroPctLtcgRoom = max(0, ltcg0Top - max(0, ordinaryGross - stdDed))`.
- **Zero Wash-Sale Rule on Gains:** IRC § 1091 applies *only* to losses—sell appreciated ETF (>1 yr) and immediately rebuy to permanently step up basis (use `SpecID` lot selection!).
- **Two Critical Traps:**
  1. **ACA MAGI Bloat:** Harvested gains count 100% toward ACA MAGI! Filling `$131.1k` in 2026 blows through the `$84,600` cliff, and even below 400% FPL each `$1` harvested costs 9.96%–19.1% in lost PTC. Harvest gains *only* inside non-ACA years, unsubsidized burn years, or surplus room under target FPL.
  2. **State LTCG Taxes:** CA (up to 13.3%), OR (9.9%), NY (10.9%+), CO (4.4%), NC (3.99%) tax LTCG as ordinary income. WA exempts up to `$290k` (2026), then 7%/9.9% (+ 2028 9.9% >$1M AGI tax). True 0% federal + 0% state harvesting shines in **TX, FL, NV**.

---

## 5. Pre-59½ Penalty-Free Access & Roth Conversion Ladder Rules

### 5.1 Two Roth 5-Year Clocks + Strict Statutory FIFO Ordering (Per Spouse)

1. **Clock #1 (Qualified Earnings — "Forever" 5-Year Rule):** One clock per person starting **Jan 1** of first-ever Roth IRA contribution/rollover. Required alongside age 59½ for tax-free earnings.
2. **Clock #2 (Per-Conversion 5-Year Recapture; IRC § 408A(d)(3)(F)):** Separate 5-year clock per conversion tax year, starting **Jan 1 of the conversion tax year** (Dec 29, 2026 conversion unlocks **Jan 1, 2031**!). Applies **only to the *taxable* slice** of a conversion.
3. **Statutory FIFO Ordering (`Treas. Reg. § 1.408A-6 Q&A-8`, aggregated across ALL of a spouse's Roth IRAs):**
   - **Tier 1:** Regular Roth IRA contributions ($0 tax, $0 penalty, $0 MAGI, anytime).
   - **Tier 2:** Conversions/rollovers oldest tax year first (**FIFO**). Within each year: **2a. Taxable portion FIRST** (10% recapture if <5 tax yrs & <59½) → **2b. Non-taxable portion SECOND** (Backdoor/Mega Backdoor basis—no recapture penalty). *Trap: mixing a pre-tax conversion and Mega Backdoor rollover in the same tax year traps the non-taxable basis behind the taxable slice!*
   - **Tier 3:** Investment earnings (ordinary tax + 10% penalty if <59½ nonqualified).
   - *Records:* File Form 8606 Part III on every Roth withdrawal; retain Form 8606 + Form 5498 permanently per spouse.

### 5.2 Traditional IRA Pro-Rata Rule (IRC § 408(d)(2))
Aggregates ALL Traditional, Rollover, SEP, and SIMPLE IRAs owned by that spouse on **December 31** (excludes employer 401k/403b/457b and spouse's IRAs):
`taxFreeRatio = totalNondeductibleBasis / (dec31AllTradIras + conversions + distributions)`.
Reverse-rollover pre-tax IRAs into an employer 401(k) before Dec 31 to clean up Backdoor Roths.

### 5.3 Alternative Penalty-Free Access Vehicles
- **Rule of 55 (`IRC § 72(t)(2)(A)(v)`):** Employer 401(k)/403(b) only, separating in/after calendar year turning 55 (50 public safety). Destroyed if rolled into an IRA.
- **72(t) SEPP (`IRC § 72(t)(2)(A)(iv)`; `Notice 2022-6`):** 3 methods (RMD, Fixed Amortization, Fixed Annuitization) with rate cap `max(5.0%, 120% Mid-Term AFR)`. Locked for **max(5 years, age 59½)**; one-time switch to RMD allowed; any modification triggers **retroactive 10% penalty + interest** on all prior distributions. *Pro tip:* Split a dedicated "SEPP IRA" containing only the exact balance needed!
- **Governmental 457(b) (`IRC § 72(t)(9)`):** Penalty-free upon separation at *any* age; **never roll into an IRA before 59½**. (Distinguish from non-governmental 457(b) which carries employer creditor risk.)
- **HSA Receipt Vault (`IRC § 223`):** Tax-free & MAGI-free at any age up to unreimbursed medical expenses incurred after HSA open date (keep itemized invoice + EOB + payment proof). Watch **CA/NJ non-conformity** and **6-month retroactive Medicare Part A lookback** when turning 65+.

---

## 6. Late-Life Tax Traps & Multi-Decade Optimization

1. **Age-75 RMD Tax Bomb (1960+ Cohorts):** `$1.5M` pre-tax at 42 @ 5% real → `$7.5M` real at 75 ÷ `24.6` Uniform Lifetime divisor = **`$305k/yr` forced ordinary income**. Mitigate via strategic Roth conversions (especially ages 65–74 or alternating burn years) + **QCDs starting age 70½** (reduces RMD while staying out of AGI/IRMAA/SS torpedo).
2. **Medicare IRMAA 2-Year Lookback (Starts at Age 63!):** Tax return at **age 63** sets age-65 Part B & D surcharges for *each* spouse separately (`+$2,297/yr` Tier 1 to `+$13,872/yr` Tier 5 for a couple in 2026). **Form SSA-44** appeals work stoppage or spousal death—**NOT** Roth conversions or capital gains.
3. **Social Security "Tax Torpedo" (Unindexed Thresholds!):** Provisional Income `>$32k/$44k` MFJ (`>$25k/$34k` Single) pulls 50%–85% of SS into taxable income, multiplying statutory brackets by **1.5×–1.85×** (12% → **22.2%**; 22% → **40.7%** federal!). Delaying higher earner's SS to **age 70** opens an 8-year low-SS Roth conversion window (ages 62–69) and maximizes survivor benefit.
4. **Widow's Tax Penalty:** File MFJ in year of first death (opportunity for final MFJ Roth conversion!), then drop to **Single** the following year—halving tax brackets, std. ded., LTCG 0% ceiling, and IRMAA brackets while inherited Traditional RMDs stay 100% intact.
5. **Estate & Heir Tax Character:**
   - **Taxable Brokerage / Real Estate:** Step-up in basis (`IRC § 1014`). **Community Property Double Step-Up (`IRC § 1014(b)(6)`):** 100% step-up at *first* death in **9 states (`AZ, CA, ID, LA, NM, NV, TX, WA, WI`)** vs. 50% in common-law states!
   - **Roth IRA:** Tax-free to heirs; 10-year rule with **no annual Y1–Y9 RMDs**.
   - **Traditional IRA/401(k):** Worst asset for heirs (100% ordinary income IRD; 10-year rule + annual Y1–Y9 RMDs if owner died on/after RBD age 75). Spend/convert or leave to charity!
   - **HSA:** Spouse inherits as HSA; non-spouse heir owes **100% ordinary income tax immediately in year of death**—spend down before leaving to non-spouse heirs!
   - **State Estate Taxes (Non-Portable):** Watch **OR ($1M)**, **MA ($2M)**, **WA ($3M, 10–20%)**, **IL ($4M cliff)**, **NY ($7.35M w/ 105% cliff)**.

---

## 7. Deterministic Engine Specification (`packages/domain` & `packages/engine`)

### 7.1 Indexing Policies
Every tax parameter in `@defire/domain` must declare its exact `IndexingPolicy`:
- `indexed_ccpi` — Federal brackets, std. ded., LTCG thresholds, 401(k)/HSA limits
- `indexed_fpl_lag_1yr` — ACA PTC uses HHS FPL from `taxYear - 1`
- `indexed_fpl_current` — Medicaid expansion uses current-year HHS FPL
- `indexed_cpiu_irm` — IRMAA Tiers 1–4 (Tier 5 frozen through 2027, indexed 2028+)
- `unindexed_statutory` — NIIT `$200k/$250k`, Add'l Medicare, SS `$25k/$32k/$34k/$44k`, HSA 55+ `$1k`
- `sunset_scheduled` — OBBBA Senior Ded (`2025–2028`), SALT `$40k+1%` (`2025–2029 → $10k in 2030`)

### 7.2 Strict 12-Step Deterministic `computeAnnualTaxes` Pipeline
1. Resolve filing status (`mfj` through year of first death, `single` after) & state profile(s) (with part-year proration on move years).
2. Aggregate raw income buckets + check pre-59½ penalty via per-spouse **Roth FIFO lot queue** (`Tier 1 → Tier 2a taxable → Tier 2b non-taxable → Tier 3`), Rule of 55, gov't 457(b), or 72(t) SEPP.
3. Closed-form Social Security taxability (IRS Pub. 915 Worksheet 1) → `taxableSS`, `nonTaxableSS`.
4. Compute `agiCents`, `acaMagiCents`, `irmaaMagiCents` (store in 2-yr ring buffer), and `niitMagiCents`.
5. Compute deductions (`max(stdDed + addl65 + obbbaSeniorDed + nonItemizerCharity, itemizedAfterSaltAnd05PctFloor)`) and split `ordinaryTaxableCents` vs. `prefTaxableCents`.
6. Apply progressive ordinary brackets + strictly stacked LTCG brackets.
7. Apply NIIT (3.8%), early-withdrawal penalties, and AMT (50% phaseout 2026+ if ISO spread > 0).
8. Apply state tax profile (`hsaConforms: false` for CA/NJ, `wa_excise_tiered` + `wa_millionaire_2028`, `az_25pct_exclusion`, state SS rules).
9. Compute ACA PTC (using `Y − 1` FPL, linear interpolation in Rev. Proc. bands, hard cliff if `statutory_400_fpl_cliff`, CSR AV tier, and **uncapped** excess APTC repayment for 2026+).
10. Compute Medicare Part B/D + IRMAA per spouse age 65+ from `irmaaHistory[t - 2]`.
11. Run finite-difference `+$100` (`10_000¢`) ordinary & LTCG probes to expose **exact true stealth MTR** (fed + state + SS torpedo + ACA PTC loss + cliff flag).
12. Emit end-of-year estate character snapshot (community property double step-up flag, Roth/Trad/HSA split, state estate tax exposure).

### 7.3 Annual Tax & MAGI Cockpit KPIs (UI + MCP)
Expose: `acaMagiCents`, `fplPercent`, headroom to `138% / 150% / 200% / 250% / 400% FPL` (`safeBufferTarget = 400% − $2,500`), `aptcAtRiskCents`, `zeroPctLtcgHeadroomCents`, `acaSafeLtcgHeadroomCents`, `ordinaryBracketHeadroomCents`, `effectiveMtrOrdinary`, `effectiveMtrLtcg`, `irmaaLookbackWarning` (age 63+), per-spouse `rothLadderQueue`, `hsaReceiptVaultRemainingCents`, `projectedAge75RmdRealCents`, and `widowPenaltyDeltaCents`.
