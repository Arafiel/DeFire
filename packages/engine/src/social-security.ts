import type { Cents } from "@defire/domain";

/**
 * Verified Social Security Administration (SSA) PIA Bend Points & Taxable Wage Base.
 * Sources: SSA 2026 & 2027 Fact Sheets / 2026 OASDI Trustees Report.
 */
export const SSA_BEND_POINTS = {
  2026: {
    firstBendCents: 128_600, // $1,286/mo
    secondBendCents: 774_900, // $7,749/mo
    taxableMaxAnnualCents: 18_450_000, // $184,500
  },
  2027: {
    firstBendCents: 134_000, // $1,340/mo
    secondBendCents: 807_700, // $8,077/mo
    taxableMaxAnnualCents: 19_200_000, // ~$192,000 projected
  },
} as const;

/**
 * Exact statutory SSA early-claiming reduction & delayed retirement credit (DRC) factor
 * for Full Retirement Age (FRA) = 67 (born 1960 or later):
 * - Early claiming: -5/9 of 1% per month for first 36 months before FRA,
 *                   -5/12 of 1% per month for months beyond 36 (up to 60 months early at age 62).
 *   Age 62 = 70.00%, 63 = 75.00%, 64 = 80.00%, 65 = 86.67%, 66 = 93.33%, 67 = 100.00%.
 * - Delayed claiming: +2/3 of 1% per month (+8.0%/yr) simple up to age 70.
 *   Age 68 = 108.00%, 69 = 116.00%, 70 = 124.00%.
 */
export function getSocialSecurityClaimingFactor(claimAge: number, fraAge = 67): number {
  const clampedAge = Math.max(62, Math.min(70, claimAge));
  const monthsDiff = Math.round((clampedAge - fraAge) * 12);

  if (monthsDiff === 0) return 1.0;

  if (monthsDiff < 0) {
    const monthsEarly = -monthsDiff;
    const first36 = Math.min(36, monthsEarly);
    const beyond36 = Math.max(0, monthsEarly - 36);
    const reduction = first36 * (5 / 900) + beyond36 * (5 / 1200);
    return Math.max(0.7, 1 - reduction);
  }

  // Delayed Retirement Credits: 2/3% per month (8%/yr) up to age 70
  const maxDelayMonths = Math.max(0, Math.round((70 - fraAge) * 12));
  const delayedMonths = Math.min(maxDelayMonths, monthsDiff);
  return 1 + delayedMonths * (2 / 300);
}

/**
 * Exact statutory SSA spousal benefit reduction factor (FRA = 67).
 * Spousal benefit maxes at 50% of higher earner's PIA at FRA (no DRCs after FRA!).
 * Early spousal reduction: -25/36 of 1% per month for first 36 months, -5/12 of 1% beyond 36 months.
 * At age 62: 32.5% of higher earner's PIA (65% of the 50% base).
 */
export function getSpousalClaimingFactor(claimAge: number, fraAge = 67): number {
  const clampedAge = Math.max(62, Math.min(fraAge, claimAge));
  const monthsEarly = Math.round((fraAge - clampedAge) * 12);
  if (monthsEarly <= 0) return 1.0;
  const first36 = Math.min(36, monthsEarly);
  const beyond36 = Math.max(0, monthsEarly - 36);
  const reduction = first36 * (25 / 3600) + beyond36 * (5 / 1200);
  return Math.max(0.65, 1 - reduction);
}

export interface AimePiaInput {
  /** Array of inflation-indexed annual FICA earnings in cents (real today's dollars). Zero years are padded automatically to 35! */
  indexedAnnualEarningsCents: Cents[];
  /** Reference law year for bend points (2026 or 2027). */
  bendPointYear?: 2026 | 2027;
  /** Optional OASDI solvency multiplier (1.0 = full scheduled benefits; 0.78 = 2026 Trustees 22% shortfall stress test). */
  solvencyMultiplier?: number;
}

export interface AimePiaResult {
  coveredYearsCount: number;
  zeroYearsIn35YrAverage: number;
  aimeCents: Cents;
  monthlyPiaFullCents: Cents;
  monthlyPiaAdjustedCents: Cents;
  /** Share of PIA produced by the super-generous 90% and 32% bend-point tiers (why early-40s FIRE retains ~65-75% of max SS!). */
  firstBendContributionCents: Cents;
  secondBendContributionCents: Cents;
  thirdBendContributionCents: Cents;
  /** Ratio of this worker's PIA to a full 35-year maximum-earner PIA. */
  pctOfMax35YrPia: number;
}

/**
 * Computes exact SSA Average Indexed Monthly Earnings (AIME) and Primary Insurance Amount (PIA)
 * over the statutory 35-year (420-month) averaging window, explicitly exposing the impact of
 * 15–20 zero-earning years for early-40s FIRE retirees!
 */
export function calculateSocialSecurityPia(input: AimePiaInput): AimePiaResult {
  const yearKey = input.bendPointYear ?? 2026;
  const params = SSA_BEND_POINTS[yearKey];
  const solvency = Math.max(0, Math.min(1.5, input.solvencyMultiplier ?? 1.0));

  const cappedEarnings = input.indexedAnnualEarningsCents
    .map((e) => Math.min(params.taxableMaxAnnualCents, Math.max(0, Math.round(e))))
    .filter((e) => e > 0)
    .sort((a, b) => b - a);

  const top35 = cappedEarnings.slice(0, 35);
  const coveredYearsCount = top35.length;
  const zeroYearsIn35YrAverage = Math.max(0, 35 - coveredYearsCount);

  const sumTop35 = top35.reduce((acc, v) => acc + v, 0);
  // SSA rounds AIME down to the nearest whole dollar (100 cents)
  const aimeCents = Math.floor(sumTop35 / 420 / 100) * 100;

  const tier1Base = Math.min(aimeCents, params.firstBendCents);
  const tier2Base = Math.max(0, Math.min(aimeCents, params.secondBendCents) - params.firstBendCents);
  const tier3Base = Math.max(0, aimeCents - params.secondBendCents);

  const firstBendContributionCents = Math.round(tier1Base * 0.9);
  const secondBendContributionCents = Math.round(tier2Base * 0.32);
  const thirdBendContributionCents = Math.round(tier3Base * 0.15);

  // SSA truncates PIA to next lower dime (10 cents)
  const rawPia =
    firstBendContributionCents + secondBendContributionCents + thirdBendContributionCents;
  const monthlyPiaFullCents = Math.floor(rawPia / 10) * 10;
  const monthlyPiaAdjustedCents = Math.round(monthlyPiaFullCents * solvency);

  // Reference 35-year max earner PIA for comparison
  const maxAime = Math.floor((params.taxableMaxAnnualCents * 35) / 420 / 100) * 100;
  const maxPia =
    Math.round(Math.min(maxAime, params.firstBendCents) * 0.9) +
    Math.round(
      Math.max(0, Math.min(maxAime, params.secondBendCents) - params.firstBendCents) * 0.32,
    ) +
    Math.round(Math.max(0, maxAime - params.secondBendCents) * 0.15);

  return {
    coveredYearsCount,
    zeroYearsIn35YrAverage,
    aimeCents,
    monthlyPiaFullCents,
    monthlyPiaAdjustedCents,
    firstBendContributionCents,
    secondBendContributionCents,
    thirdBendContributionCents,
    pctOfMax35YrPia: maxPia > 0 ? monthlyPiaFullCents / maxPia : 0,
  };
}

/**
 * Convenience builder for early-40s FIRE planning: constructs an earnings history
 * of `workingYears` at `averageRealAnnualFicaEarningsCents` and computes exact PIA.
 */
export function estimateEarlyFireSocialSecurityPia(params: {
  workingYears: number;
  averageRealAnnualFicaEarningsCents: Cents;
  bendPointYear?: 2026 | 2027;
  solvencyMultiplier?: number;
}): AimePiaResult {
  const yrs = Math.max(0, Math.min(45, Math.round(params.workingYears)));
  const earnings = Array.from({ length: yrs }, () => params.averageRealAnnualFicaEarningsCents);
  return calculateSocialSecurityPia({
    indexedAnnualEarningsCents: earnings,
    bendPointYear: params.bendPointYear,
    solvencyMultiplier: params.solvencyMultiplier,
  });
}

export interface CoupleClaimingMatrixCell {
  primaryClaimAge: number;
  spouseClaimAge: number;
  primaryMonthlyBenefitCents: Cents;
  spouseMonthlyBenefitCents: Cents;
  /** Survivor monthly benefit after first death (100% of higher earner's actual benefit incl. DRCs!). */
  survivorMonthlyBenefitCents: Cents;
  lifetimeRealUndiscountedCents: Cents;
  lifetimeRealNpvCents: Cents;
}

export interface CoupleClaimingOptimizationResult {
  solvencyMultiplier: number;
  realDiscountRate: number;
  optimalByNpv: CoupleClaimingMatrixCell;
  optimalBySurvivorFloor: CoupleClaimingMatrixCell;
  bothAt62: CoupleClaimingMatrixCell;
  bothAt67: CoupleClaimingMatrixCell;
  bothAt70: CoupleClaimingMatrixCell;
  /** Classic FIRE split strategy: lower earner claims at 62, higher earner delays to 70! */
  split62And70: CoupleClaimingMatrixCell;
  matrix: CoupleClaimingMatrixCell[];
}

/**
 * Evaluates the full 9×9 Social Security claiming matrix (ages 62–70 for each spouse)
 * incorporating exact FRA 67 factors, spousal top-ups, and 100% DRC survivor protection.
 */
export function optimizeCoupleSocialSecurity(params: {
  primaryBirthYear: number;
  primaryLifeExpectancyAge: number;
  primaryMonthlyPiaCents: Cents;
  spouseBirthYear: number;
  spouseLifeExpectancyAge: number;
  spouseMonthlyPiaCents: Cents;
  /** Real discount rate for lifetime NPV (default 0.02 = 2% real TIPS benchmark). */
  realDiscountRate?: number;
  /** 1.0 = full scheduled benefits; 0.78 = 2026 Trustees 22% solvency cut stress test. */
  solvencyMultiplier?: number;
}): CoupleClaimingOptimizationResult {
  const discountRate = params.realDiscountRate ?? 0.02;
  const solvency = params.solvencyMultiplier ?? 1.0;

  const pPia = Math.round(params.primaryMonthlyPiaCents * solvency);
  const sPia = Math.round(params.spouseMonthlyPiaCents * solvency);

  const pDeathYear = params.primaryBirthYear + params.primaryLifeExpectancyAge;
  const sDeathYear = params.spouseBirthYear + params.spouseLifeExpectancyAge;
  const startSimYear = Math.min(params.primaryBirthYear + 62, params.spouseBirthYear + 62);
  const endSimYear = Math.max(pDeathYear, sDeathYear);

  const evalPair = (pClaimAge: number, sClaimAge: number): CoupleClaimingMatrixCell => {
    const pOwn = Math.round(pPia * getSocialSecurityClaimingFactor(pClaimAge));
    const sOwn = Math.round(sPia * getSocialSecurityClaimingFactor(sClaimAge));

    // Spousal top-up (excess of 50% of other's PIA over own PIA, reduced if claimed before FRA)
    const pSpousalExcess = Math.max(0, Math.round(sPia * 0.5) - pPia);
    const sSpousalExcess = Math.max(0, Math.round(pPia * 0.5) - sPia);
    const pSpousalAddon = Math.round(pSpousalExcess * getSpousalClaimingFactor(pClaimAge));
    const sSpousalAddon = Math.round(sSpousalExcess * getSpousalClaimingFactor(sClaimAge));

    const pClaimYear = params.primaryBirthYear + pClaimAge;
    const sClaimYear = params.spouseBirthYear + sClaimAge;

    // Survivor receives 100% of the higher earner's actual benefit (including DRCs!)
    const survivorMonthly = Math.max(pOwn, sOwn);

    let totalReal = 0;
    let totalNpv = 0;

    for (let yr = startSimYear; yr <= endSimYear; yr++) {
      const pAlive = yr <= pDeathYear;
      const sAlive = yr <= sDeathYear;
      if (!pAlive && !sAlive) break;

      let annualCents = 0;
      if (pAlive && sAlive) {
        if (yr >= pClaimYear) {
          annualCents += (pOwn + (yr >= sClaimYear ? pSpousalAddon : 0)) * 12;
        }
        if (yr >= sClaimYear) {
          annualCents += (sOwn + (yr >= pClaimYear ? sSpousalAddon : 0)) * 12;
        }
      } else if (pAlive) {
        if (yr >= pClaimYear) {
          annualCents = survivorMonthly * 12;
        }
      } else if (sAlive) {
        if (yr >= sClaimYear) {
          annualCents = survivorMonthly * 12;
        }
      }

      const yearsFromStart = yr - startSimYear;
      totalReal += annualCents;
      totalNpv += Math.round(annualCents / Math.pow(1 + discountRate, yearsFromStart));
    }

    return {
      primaryClaimAge: pClaimAge,
      spouseClaimAge: sClaimAge,
      primaryMonthlyBenefitCents: pOwn + pSpousalAddon,
      spouseMonthlyBenefitCents: sOwn + sSpousalAddon,
      survivorMonthlyBenefitCents: survivorMonthly,
      lifetimeRealUndiscountedCents: totalReal,
      lifetimeRealNpvCents: totalNpv,
    };
  };

  const matrix: CoupleClaimingMatrixCell[] = [];
  for (let pAge = 62; pAge <= 70; pAge++) {
    for (let sAge = 62; sAge <= 70; sAge++) {
      matrix.push(evalPair(pAge, sAge));
    }
  }

  const optimalByNpv = [...matrix].sort((a, b) => b.lifetimeRealNpvCents - a.lifetimeRealNpvCents)[0]!;
  const optimalBySurvivorFloor = [...matrix].sort((a, b) => {
    if (b.survivorMonthlyBenefitCents !== a.survivorMonthlyBenefitCents) {
      return b.survivorMonthlyBenefitCents - a.survivorMonthlyBenefitCents;
    }
    return b.lifetimeRealNpvCents - a.lifetimeRealNpvCents;
  })[0]!;

  const findCell = (p: number, s: number) =>
    matrix.find((c) => c.primaryClaimAge === p && c.spouseClaimAge === s)!;

  // Split 62/70: higher earner delays to 70 for max survivor floor, lower earner claims at 62
  const split62And70 =
    pPia >= sPia ? findCell(70, 62) : findCell(62, 70);

  return {
    solvencyMultiplier: solvency,
    realDiscountRate: discountRate,
    optimalByNpv,
    optimalBySurvivorFloor,
    bothAt62: findCell(62, 62),
    bothAt67: findCell(67, 67),
    bothAt70: findCell(70, 70),
    split62And70,
    matrix,
  };
}
