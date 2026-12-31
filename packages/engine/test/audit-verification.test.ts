import { describe, expect, it } from "vitest";
import {
  HISTORICAL_US_MARKET_DATA,
  calculateSepp72t,
  calculateSocialSecurityPia,
  computeCapeAdjustedSwr,
  computeFisherRealReturn,
  computeRealPortfolioReturn,
  computeRiskBasedGuardrails,
  computeTaxableSocialSecurityCents,
  computeVpwRate,
  estimateAnnualHealthcare,
  estimateAnnualTaxes,
  estimateEarlyFireSocialSecurityPia,
  estimateIrmaaPerPersonCents,
  getFplCents,
  getSocialSecurityClaimingFactor,
  optimizeCoupleSocialSecurity,
  runBlockBootstrapMonteCarlo,
  runHistoricalStressTest,
  simulateMortgageYear,
  simulateRothConversionLadder,
  simulateRothWithdrawal,
} from "../src/index.js";

/**
 * External-Benchmark Math Audit & Verification Suite
 *
 * Cross-checks every DeFire financial formula against published authoritative external sources:
 * 1. Bankrate / Excel PMT & CUMIPMT standard textbook amortization
 * 2. Fisher real-return equation & NYU Stern Damodaran (1928–2025) + BLS CPI-U
 * 3. IRS Rev. Proc. 2025-32 (2026) & Rev. Proc. 2026-35 (2027) tax brackets, LTCG stacking & Form 8960 NIIT
 * 4. IRS Pub. 915 Worksheet 1 Social Security taxability (unindexed $32k/$44k MFJ)
 * 5. IRS Form 8962 (2026 Rev. Proc. 2025-25) ACA PTC interpolation, 400% cliff & Notice 2026-5 Bronze+HSA
 * 6. IRS Form 8606 / Treas. Reg. § 1.408A-6 Q&A-8 Roth IRA FIFO ordering & Notice 2022-6 72(t) SEPP
 * 7. SSA 2026/2027 35-year AIME/PIA bend points, exact FRA 67 claiming factors & 78% solvency stress test
 * 8. CMS 2026 & 2027 Medicare IRMAA brackets
 * 9. Trinity Study / Early Retirement Now (ERN) CAPE SWR / Bogleheads VPW / Seeded Monte Carlo Guardrails
 */

describe("Audit 1 — Mortgage Amortization vs. Bankrate / Excel PMT & CUMIPMT", () => {
  it("matches exact $400k @ 6.00% 30-yr fixed amortization ($2,398.21/mo lender-rounded) to within $10 over 360 months", () => {
    // Closed-form textbook PMT = 400000 * 0.005 / (1 - 1.005^-360) = $2,398.2021
    // Fannie Mae / US mortgage servicers round up to $2,398.21 so Month 360 closes cleanly without a $2 residual.
    let balance = 40_000_000;
    let totalInterest = 0;
    let year1Interest = 0;
    let year1EndBalance = 0;
    let payoffYear = 0;

    for (let yr = 1; yr <= 31 && balance > 0; yr++) {
      const step = simulateMortgageYear({
        balanceCents: balance,
        annualInterestRate: 0.06,
        monthlyPrincipalAndInterestCents: 239_821,
      });
      if (yr === 1) {
        year1Interest = step.interestPaidCents;
        year1EndBalance = step.endingBalanceCents;
      }
      totalInterest += step.interestPaidCents;
      balance = step.endingBalanceCents;
      if (step.paidOffThisYear) payoffYear = yr;
    }

    // Exact Excel PMT/CUMIPMT Year 1: Interest = $23,866.38, Ending Balance = $395,087.95
    expect(Math.abs(year1Interest - 2_386_638)).toBeLessThanOrEqual(5);
    expect(Math.abs(year1EndBalance - 39_508_795)).toBeLessThanOrEqual(15);

    // Exact 30-year payoff; Bankrate/Excel CUMIPMT 360-month total interest = $463,352.76
    expect(payoffYear).toBe(30);
    expect(balance).toBe(0);
    expect(Math.abs(totalInterest - 46_335_276)).toBeLessThanOrEqual(1_000); // within $10 over 30 yrs
  });
});

describe("Audit 2 — Fisher Real Return Equation & Historical Dataset Integrity (1928–2025)", () => {
  it("computes exact Fisher real return (1+r)/(1+i)-1 rather than naive subtraction", () => {
    // (1.10 / 1.03) - 1 = 0.067961165...
    expect(computeFisherRealReturn(0.1, 0.03)).toBeCloseTo(0.067961, 5);
  });

  it("embeds 98 contiguous verified US market years (1928–2025) including 2022 dual shock", () => {
    expect(HISTORICAL_US_MARKET_DATA.length).toBe(98);
    expect(HISTORICAL_US_MARKET_DATA[0]!.year).toBe(1928);
    expect(HISTORICAL_US_MARKET_DATA[97]!.year).toBe(2025);

    const y2022 = HISTORICAL_US_MARKET_DATA.find((y) => y.year === 2022)!;
    // 60/40 in 2022: 0.6*(-0.1804) + 0.4*(-0.1783) - 0.0005 = -0.18006 nominal; (1 - 0.18006)/1.08 - 1 = -24.08% real
    const real6040 = computeRealPortfolioReturn(y2022, 0.6, 0.0005);
    expect(real6040).toBeCloseTo(-0.2408, 3);
  });
});

describe("Audit 3 — IRS Rev. Proc. 2025-32 (2026) & 2026-35 (2027) Federal Tax, LTCG Stacking & NIIT", () => {
  it("matches exact hand-calculated 2026 MFJ ordinary tax ($150k gross -> $15,340 exact)", () => {
    // Taxable = $150,000 - $32,200 = $117,800
    // 10% * $24,800 ($2,480) + 12% * $76,000 ($9,120) + 22% * $17,000 ($3,740) = $15,340.00
    const res = estimateAnnualTaxes({
      taxYear: 2026,
      filingStatus: "mfj",
      stateCode: "FL",
      ordinaryIncomeCents: 15_000_000,
      longTermCapitalGainsCents: 0,
      socialSecurityIncomeCents: 0,
      inflationFactor: 1.0,
    });
    expect(res.federalOrdinaryTaxCents).toBe(1_534_000);
    expect(res.federalLtcgTaxCents).toBe(0);
    expect(res.niitTaxCents).toBe(0);
  });

  it("matches exact 2026 MFJ Qualified Dividend / LTCG stacking across 0% -> 15% boundary ($585 exact)", () => {
    // Ordinary $60k - StdDed $32.2k = $27,800 taxable ordinary
    // 0% LTCG ceiling = $98,900 -> remaining 0% room = $71,100
    // $75,000 LTCG -> $71,100 @ 0% + $3,900 @ 15% = $585.00
    const res = estimateAnnualTaxes({
      taxYear: 2026,
      filingStatus: "mfj",
      stateCode: "FL",
      ordinaryIncomeCents: 6_000_000,
      longTermCapitalGainsCents: 7_500_000,
      socialSecurityIncomeCents: 0,
      inflationFactor: 1.0,
    });
    expect(res.federalLtcgTaxCents).toBe(58_500);
    expect(res.zeroPctLtcgRoomRemainingCents).toBe(0);
  });

  it("matches exact Form 8960 3.8% NIIT on unindexed $250k MFJ threshold ($1,900 exact)", () => {
    // AGI = $200k ord + $100k LTCG = $300k; excess over $250k = $50k; min($100k, $50k) * 3.8% = $1,900.00
    const res = estimateAnnualTaxes({
      taxYear: 2026,
      filingStatus: "mfj",
      stateCode: "FL",
      ordinaryIncomeCents: 20_000_000,
      longTermCapitalGainsCents: 10_000_000,
      socialSecurityIncomeCents: 0,
      inflationFactor: 1.0,
    });
    expect(res.niitTaxCents).toBe(190_000);
  });

  it("matches exact 2027 MFJ Rev. Proc. 2026-35 ($33,200 std ded, $25,600 10% bracket) with zero double-inflation", () => {
    // $58,800 ordinary - $33,200 std ded = $25,600 -> exact top of 10% bracket = $2,560.00
    const res = estimateAnnualTaxes({
      taxYear: 2027,
      filingStatus: "mfj",
      stateCode: "FL",
      ordinaryIncomeCents: 5_880_000,
      longTermCapitalGainsCents: 0,
      socialSecurityIncomeCents: 0,
      inflationFactor: 1.0,
    });
    expect(res.federalOrdinaryTaxCents).toBe(256_000);
  });
});

describe("Audit 4 — IRS Pub. 915 Worksheet 1 Social Security Taxability (0% / 50% / 85%)", () => {
  it("matches all four statutory zones for MFJ ($32k / $44k unindexed thresholds)", () => {
    // Zone 1: Provisional = $20k + 0.5*$20k = $30k <= $32k -> $0 taxable
    expect(
      computeTaxableSocialSecurityCents({
        filingStatus: "mfj",
        agiExcludingSsCents: 2_000_000,
        grossSocialSecurityCents: 2_000_000,
      }),
    ).toBe(0);

    // Zone 2 (50% band): Provisional = $25k + $12k = $37k -> 0.5 * ($37k - $32k) = $2,500
    expect(
      computeTaxableSocialSecurityCents({
        filingStatus: "mfj",
        agiExcludingSsCents: 2_500_000,
        grossSocialSecurityCents: 2_400_000,
      }),
    ).toBe(250_000);

    // Zone 3 (85% transition): Provisional = $40k + $15k = $55k -> $6,000 + 0.85*($55k - $44k) = $15,350
    expect(
      computeTaxableSocialSecurityCents({
        filingStatus: "mfj",
        agiExcludingSsCents: 4_000_000,
        grossSocialSecurityCents: 3_000_000,
      }),
    ).toBe(1_535_000);

    // Zone 4 (85% hard cap): Provisional = $115k -> 85% * $30k = $25,500
    expect(
      computeTaxableSocialSecurityCents({
        filingStatus: "mfj",
        agiExcludingSsCents: 10_000_000,
        grossSocialSecurityCents: 3_000_000,
      }),
    ).toBe(2_550_000);
  });
});

describe("Audit 5 — IRS Form 8962 (2026) ACA PTC, Hard 400% Cliff, Notice 2026-5 HSA & HI +15% FPL", () => {
  const basePlan = {
    acaSubsidyRegime: "statutory_cliff_2026" as const,
    acaPlanTier: "silver_csr" as const,
    useBronzeHsaDeduction: false,
    applyStateExchangeSubsidies: false,
    employerCoveredAnnualCostRealCents: 600_000,
    age21MonthlySilverBenchmarkRealCents: 45_000,
    acaAnnualOutOfPocketRealCents: 400_000,
    medicareAnnualPerPersonRealCents: 550_000,
    healthcareInflationRate: 0.055,
  };

  it("matches exact Form 8962 4-decimal applicable percentage at $50,000 MAGI (236% FPL -> 7.92% -> $3,960 contrib)", () => {
    // 2026 Contiguous 2-person FPL = $21,150. $50,000 / $21,150 = 2.364 -> Form 8962 truncates to 236%.
    // 200%-250% band: 0.0660 + (36/50)*(0.0844 - 0.0660) = 0.079248 -> rounds to 0.0792
    // Expected household contribution = $50,000 * 0.0792 = $3,960.00 (396,000 cents)
    const out = estimateAnnualHealthcare({
      year: 2026,
      primaryAge: 50,
      spouseAge: 50,
      primaryAlive: true,
      spouseAlive: true,
      isRetired: true,
      filingStatus: "mfj",
      stateCode: "FL",
      magiCents: 5_000_000,
      generalInflationFactor: 1.0,
      healthcareInflationFactor: 1.0,
      plan: basePlan,
    });
    expect(out.fplCents).toBe(2_115_000);
    expect(out.cliffMagiCents).toBe(8_460_000);
    expect(out.netAcaPremiumCents).toBe(396_000);
    expect(out.hitSubsidyCliff).toBe(false);
  });

  it("enforces exact $1 cliff between $84,600 (400.00% FPL) and $84,601 (400.005% FPL)", () => {
    const atCliff = estimateAnnualHealthcare({
      year: 2026,
      primaryAge: 55,
      spouseAge: 55,
      primaryAlive: true,
      spouseAlive: true,
      isRetired: true,
      filingStatus: "mfj",
      stateCode: "FL",
      magiCents: 8_460_000,
      generalInflationFactor: 1.0,
      healthcareInflationFactor: 1.0,
      plan: basePlan,
    });
    const overCliff = estimateAnnualHealthcare({
      year: 2026,
      primaryAge: 55,
      spouseAge: 55,
      primaryAlive: true,
      spouseAlive: true,
      isRetired: true,
      filingStatus: "mfj",
      stateCode: "FL",
      magiCents: 8_460_100, // $84,601
      generalInflationFactor: 1.0,
      healthcareInflationFactor: 1.0,
      plan: basePlan,
    });

    expect(atCliff.hitSubsidyCliff).toBe(false);
    expect(atCliff.acaSubsidyCents).toBeGreaterThan(1_000_000); // >$10k subsidy preserved
    expect(overCliff.hitSubsidyCliff).toBe(true);
    expect(overCliff.acaSubsidyCents).toBe(0);
  });

  it("verifies Hawaii +15% FPL ($24,320 -> $97,280 cliff) and 2027 FPL ($21,640 -> $86,560 cliff)", () => {
    expect(getFplCents(2, 1.0, "hawaii", 2026)).toBe(2_432_000);
    expect(getFplCents(2, 1.0, "contiguous_48", 2027)).toBe(2_164_000);
    expect(getFplCents(2, 1.0, "hawaii", 2027)).toBe(2_489_000);
  });
});

describe("Audit 6 — IRS Form 8606 Roth IRA FIFO Ordering & Notice 2022-6 72(t) SEPP", () => {
  it("enforces Treas. Reg. § 1.408A-6 Q&A-8: Tier 2a taxable BEFORE Tier 2b non-taxable in same year & Jan 1 5-yr clock", () => {
    const ledger = {
      ownerName: "Primary",
      directContributionsCents: 2_000_000, // $20k Tier 1
      conversions: [
        {
          taxYear: 2026,
          taxableConvertedCents: 3_000_000, // $30k Tier 2a (seasoned Jan 1, 2031)
          nonTaxableConvertedCents: 1_000_000, // $10k Tier 2b Backdoor basis
        },
      ],
      earningsCents: 1_500_000, // $15k Tier 3
    };

    // Withdrawal in 2029 (age 45): pulls $20k Tier 1 + $15k UNSEASONED Tier 2a -> $1,500 penalty!
    const early = simulateRothWithdrawal({
      ledger,
      withdrawalYear: 2029,
      ownerAge: 45,
      withdrawalCents: 3_500_000,
    });
    expect(early.fromTier1ContributionsCents).toBe(2_000_000);
    expect(early.fromTier2aUnseasonedTaxableCents).toBe(1_500_000);
    expect(early.fromTier2bNonTaxableCents).toBe(0); // Taxable came out BEFORE non-taxable!
    expect(early.earlyWithdrawalPenaltyCents).toBe(150_000); // Exact 10% = $1,500
    expect(early.taxableEarningsTriggeredCents).toBe(0);

    // Withdrawal in 2031 (age 47, 2026 + 5 = 2031 Jan 1 clock): $50k pulls Tier 1 + seasoned Tier 2a -> $0 penalty!
    const seasoned = simulateRothWithdrawal({
      ledger,
      withdrawalYear: 2031,
      ownerAge: 47,
      withdrawalCents: 5_000_000,
    });
    expect(seasoned.fromTier2aSeasonedTaxableCents).toBe(3_000_000);
    expect(seasoned.earlyWithdrawalPenaltyCents).toBe(0);
    expect(seasoned.taxableEarningsTriggeredCents).toBe(0);
  });

  it("matches exact IRS Notice 2022-6 72(t) SEPP ($500k @ age 42, 4.0% AFR -> 5.0% floor, Table I 43.8)", () => {
    const sepp = calculateSepp72t({
      iraBalanceCents: 50_000_000, // $500,000
      ownerAge: 42,
      federalMidTermRate: 0.04, // 120% = 4.8% < 5.0% Notice 2022-6 floor!
    });

    expect(sepp.singleLifeExpectancyFactor).toBe(43.8);
    expect(sepp.maxPermittedInterestRate).toBe(0.05);
    expect(sepp.minimumLockInYears).toBe(18); // 59.5 - 42 = 17.5 -> 18 years
    // RMD: $500,000 / 43.8 = $11,415.53
    expect(sepp.rmdMethodAnnualCents).toBe(1_141_553);
    // Fixed Amortization (ordinary annuity per Rev. Rul. 2002-62 / Notice 2022-6):
    // $500,000 * 0.05 / (1 - 1.05^-43.8) = $28,344.90
    expect(Math.abs(sepp.fixedAmortizationAnnualCents - 2_834_490)).toBeLessThanOrEqual(5);

    const ladder = simulateRothConversionLadder({
      startYear: 2030,
      startingAge: 43,
      traditionalBalanceCents: 100_000_000,
      existingRothContributionsCents: 15_000_000,
      existingRothTotalCents: 35_000_000,
      annualConversionTargetCents: 5_000_000,
      annualSpendingNeedRealCents: 9_000_000,
      expectedRealReturn: 0.045,
    });
    expect(ladder.firstUnlockedYear).toBe(2035);
    expect(ladder.fiveYearBridgeCashNeededCents).toBe(30_000_000); // 5*$90k - $150k Roth basis = $300k
  });
});

describe("Audit 7 — SSA 2026 Official 35-Year AIME / Bend-Point PIA, Claiming Factors & 78% Solvency", () => {
  it("matches exact 2026 SSA bend-point PIA for 35-yr max earner ($4,369.40) and 18-yr early-40s FIRE ($3,249.20 = 74.4%)", () => {
    const full35 = estimateEarlyFireSocialSecurityPia({
      workingYears: 35,
      averageRealAnnualFicaEarningsCents: 18_450_000, // 2026 max taxable wage base
      bendPointYear: 2026,
    });
    // AIME = $15,375 -> 0.9*1286 + 0.32*(7749-1286) + 0.15*(15375-7749) = 1157.40 + 2068.16 + 1143.90 = $4,369.46 -> $4,369.40
    expect(full35.aimeCents).toBe(1_537_500);
    expect(full35.monthlyPiaFullCents).toBe(436_940);

    const fire18 = estimateEarlyFireSocialSecurityPia({
      workingYears: 18,
      averageRealAnnualFicaEarningsCents: 18_450_000,
      bendPointYear: 2026,
    });
    // AIME = floor(18*184500/420) = $7,907 -> 1157.40 + 2068.16 + 0.15*(7907-7749) = $3,249.26 -> $3,249.20
    expect(fire18.aimeCents).toBe(790_700);
    expect(fire18.monthlyPiaFullCents).toBe(324_920);
    expect(fire18.zeroYearsIn35YrAverage).toBe(17);
    expect(fire18.pctOfMax35YrPia).toBeCloseTo(0.7436, 3);

    // 78% Trustees solvency stress test
    const stressed = calculateSocialSecurityPia({
      indexedAnnualEarningsCents: Array.from({ length: 18 }, () => 18_450_000),
      bendPointYear: 2026,
      solvencyMultiplier: 0.78,
    });
    expect(stressed.monthlyPiaAdjustedCents).toBe(Math.round(324_920 * 0.78));
  });

  it("matches exact statutory SSA FRA 67 claiming percentages (62=70%, 65=86.67%, 66=93.33%, 67=100%, 70=124%)", () => {
    expect(getSocialSecurityClaimingFactor(62)).toBeCloseTo(0.7, 6);
    expect(getSocialSecurityClaimingFactor(63)).toBeCloseTo(0.75, 6);
    expect(getSocialSecurityClaimingFactor(64)).toBeCloseTo(0.8, 6);
    expect(getSocialSecurityClaimingFactor(65)).toBeCloseTo(0.866667, 5);
    expect(getSocialSecurityClaimingFactor(66)).toBeCloseTo(0.933333, 5);
    expect(getSocialSecurityClaimingFactor(67)).toBe(1.0);
    expect(getSocialSecurityClaimingFactor(68)).toBeCloseTo(1.08, 6);
    expect(getSocialSecurityClaimingFactor(69)).toBeCloseTo(1.16, 6);
    expect(getSocialSecurityClaimingFactor(70)).toBeCloseTo(1.24, 6);

    const opt = optimizeCoupleSocialSecurity({
      primaryBirthYear: 1986,
      primaryLifeExpectancyAge: 92,
      primaryMonthlyPiaCents: 320_000,
      spouseBirthYear: 1987,
      spouseLifeExpectancyAge: 94,
      spouseMonthlyPiaCents: 260_000,
      solvencyMultiplier: 1.0,
    });
    expect(opt.matrix.length).toBe(81); // 9 x 9 ages 62..70
    // Delaying higher earner to 70 strictly maximizes survivor monthly floor ($3,200 * 1.24 = $3,968/mo)
    expect(opt.optimalBySurvivorFloor.survivorMonthlyBenefitCents).toBe(396_800);
    expect(opt.bothAt70.lifetimeRealNpvCents).toBeGreaterThan(opt.bothAt62.lifetimeRealNpvCents);
  });
});

describe("Audit 8 — CMS 2026 & 2027 IRMAA Surcharges Verified to the Penny", () => {
  it("matches published 2026 ($218k) and 2027 ($224k) MFJ Tier-1 IRMAA cliffs", () => {
    expect(estimateIrmaaPerPersonCents(21_800_000, "mfj", 1.0, 2026)).toBe(0);
    // 2026 Tier 1: ($81.20 + $14.50) * 12 = $1,148.40
    expect(estimateIrmaaPerPersonCents(21_800_100, "mfj", 1.0, 2026)).toBe(114_840);

    expect(estimateIrmaaPerPersonCents(22_400_000, "mfj", 1.0, 2027)).toBe(0);
    // 2027 Tier 1: ($83.70 + $15.40) * 12 = $1,189.20
    expect(estimateIrmaaPerPersonCents(22_400_100, "mfj", 1.0, 2027)).toBe(118_920);
  });
});

describe("Audit 9 — Trinity Study, ERN CAPE SWR, Bogleheads VPW & Seeded Guardrails", () => {
  it("reproduces classic Trinity Study & ERN 50-year early-40s historical outcomes (1966 stagflation stress)", () => {
    // 30-year 75/25 at 4.0% SWR: classic Trinity Study shows >=95% unwrapped historical success
    const trinity30 = runHistoricalStressTest({
      initialPortfolioRealCents: 100_000_000, // $1M
      annualSpendingRealCents: 4_000_000, // 4.0%
      horizonYears: 30,
      equityWeight: 0.75,
    });
    expect(trinity30.unwrappedSuccessRate).toBeGreaterThanOrEqual(0.94);

    // 50-year early-40s horizon at 3.25% SWR survives 1966 stagflation & 1929 Depression (~100% unwrapped!)
    const ern50Safe = runHistoricalStressTest({
      initialPortfolioRealCents: 300_000_000, // $3.0M
      annualSpendingRealCents: 9_750_000, // 3.25% ($97.5k/yr)
      horizonYears: 50,
      equityWeight: 0.8,
    });
    expect(ern50Safe.unwrappedSuccessRate).toBeGreaterThanOrEqual(0.97);
    const c1966Safe = ern50Safe.keyNamedCohorts.find((c) => c.startYear === 1966)!;
    expect(c1966Safe.succeeded).toBe(true);

    // 50-year early-40s horizon at aggressive 4.5% SWR FAILS 1966 stagflation!
    const ern50Aggressive = runHistoricalStressTest({
      initialPortfolioRealCents: 300_000_000,
      annualSpendingRealCents: 13_500_000, // 4.5%
      horizonYears: 50,
      equityWeight: 0.8,
    });
    const c1966Fail = ern50Aggressive.keyNamedCohorts.find((c) => c.startYear === 1966)!;
    expect(c1966Fail.succeeded).toBe(false);
    expect(c1966Fail.failureYearOffset).toBeLessThan(35);
  });

  it("matches exact ERN CAPE SWR & Bogleheads VPW formulas", () => {
    // ERN: 1.75% + 0.50 / 35 = 3.1786%
    expect(computeCapeAdjustedSwr(35)).toBeCloseTo(0.031786, 5);
    // Bogleheads VPW: 50 yrs, 80/20 (r = 0.0438) -> (0.0438 / (1 - 1.0438^-50)) / 1.0438 = 4.756%
    expect(computeVpwRate(50, 0.8)).toBeCloseTo(0.04756, 4);
  });

  it("produces 100% bitwise deterministic seeded Monte Carlo & monotonic Risk-Based Guardrails", () => {
    const mc1 = runBlockBootstrapMonteCarlo({
      initialPortfolioRealCents: 280_000_000,
      annualSpendingRealCents: 10_000_000,
      horizonYears: 50,
      equityWeight: 0.8,
      iterations: 200,
      seed: 42,
    });
    const mc2 = runBlockBootstrapMonteCarlo({
      initialPortfolioRealCents: 280_000_000,
      annualSpendingRealCents: 10_000_000,
      horizonYears: 50,
      equityWeight: 0.8,
      iterations: 200,
      seed: 42,
    });
    expect(mc1.successRate).toBe(mc2.successRate);
    expect(mc1.p50EndingRealCents).toBe(mc2.p50EndingRealCents);
    expect(mc1.p90EndingRealCents).toBeGreaterThanOrEqual(mc1.p50EndingRealCents);
    expect(mc1.p50EndingRealCents).toBeGreaterThanOrEqual(mc1.p10EndingRealCents);

    const guardrails = computeRiskBasedGuardrails({
      initialPortfolioRealCents: 280_000_000,
      annualSpendingRealCents: 10_000_000,
      horizonYears: 50,
      equityWeight: 0.8,
      seed: 42,
    });
    expect(guardrails.lowerGuardrailPortfolioRealCents).toBeLessThan(
      guardrails.upperGuardrailPortfolioRealCents,
    );
    expect(guardrails.currentMonthlyPaycheckRealCents).toBe(833_333);
  });
});
