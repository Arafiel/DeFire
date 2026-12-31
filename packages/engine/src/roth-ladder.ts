import type { Cents } from "@defire/domain";

/**
 * IRS Pub. 590-B Table I Single Life Expectancy Table (2022–2027, T.D. 9930).
 * Used for IRC § 72(t) Substantially Equal Periodic Payments (SEPP) under Notice 2022-6.
 */
export const IRS_SINGLE_LIFE_TABLE_I: Readonly<Record<number, number>> = {
  30: 55.3,
  31: 54.4,
  32: 53.4,
  33: 52.5,
  34: 51.5,
  35: 50.5,
  36: 49.6,
  37: 48.6,
  38: 47.7,
  39: 46.7,
  40: 45.7,
  41: 44.8,
  42: 43.8,
  43: 42.9,
  44: 41.9,
  45: 41.0,
  46: 40.0,
  47: 39.0,
  48: 38.1,
  49: 37.1,
  50: 36.2,
  51: 35.3,
  52: 34.3,
  53: 33.4,
  54: 32.5,
  55: 31.6,
  56: 30.6,
  57: 29.8,
  58: 28.9,
  59: 28.0,
  60: 27.1,
  61: 26.2,
  62: 25.4,
  63: 24.5,
  64: 23.7,
  65: 22.9,
  66: 22.0,
  67: 21.2,
  68: 20.4,
  69: 19.6,
  70: 18.8,
  71: 18.0,
  72: 17.2,
  73: 16.4,
  74: 15.6,
  75: 14.8,
};

export function getSingleLifeExpectancyFactor(age: number): number {
  const clamped = Math.max(30, Math.min(75, Math.round(age)));
  return IRS_SINGLE_LIFE_TABLE_I[clamped] ?? 43.8;
}

export interface RothConversionTranche {
  /** Calendar tax year the conversion occurred (Jan 1 of taxYear starts the 5-year clock!). */
  taxYear: number;
  /** Taxable conversion amount (Subject to 10% IRC § 72(t) penalty if withdrawn before taxYear + 5 and owner < 59.5). */
  taxableConvertedCents: Cents;
  /** Non-taxable conversion amount (e.g. Backdoor Roth basis; NEVER penalized on withdrawal, comes AFTER taxable of same year!). */
  nonTaxableConvertedCents: Cents;
}

export interface RothIraLedgerState {
  ownerName: string;
  /** Tier 1: Cumulative direct Roth IRA contributions (always tax-free & penalty-free). */
  directContributionsCents: Cents;
  /** Tier 2: Per-tax-year conversion FIFO queue (oldest taxYear first; taxable before non-taxable within each year). */
  conversions: RothConversionTranche[];
  /** Tier 3: Cumulative investment earnings (taxable + 10% penalty if non-qualified before age 59.5). */
  earningsCents: Cents;
}

export interface RothWithdrawalResult {
  requestedCents: Cents;
  withdrawnTotalCents: Cents;
  fromTier1ContributionsCents: Cents;
  fromTier2aSeasonedTaxableCents: Cents;
  fromTier2aUnseasonedTaxableCents: Cents;
  fromTier2bNonTaxableCents: Cents;
  fromTier3EarningsCents: Cents;
  /** 10% early withdrawal penalty (applies to unseasoned Tier 2a taxable conversions + Tier 3 earnings if age < 59.5). */
  earlyWithdrawalPenaltyCents: Cents;
  /** Ordinary taxable income triggered (only Tier 3 earnings if non-qualified before age 59.5). */
  taxableEarningsTriggeredCents: Cents;
  updatedLedger: RothIraLedgerState;
}

/**
 * Exact IRS Form 8606 / IRC § 408A(d)(3)(F) / Treas. Reg. § 1.408A-6 Q&A-8 Roth IRA distribution ordering simulator.
 *
 * Statutory ordering rules (per individual spouse — Roth IRAs are NEVER joint):
 * 1. Tier 1: Regular Roth IRA contributions (always tax-free & penalty-free).
 * 2. Tier 2: Conversions & rollovers in strict FIFO chronological order by tax year.
 *    - Within a single tax year, TAXABLE conversion dollars come out FIRST (Tier 2a),
 *      followed by NON-TAXABLE basis dollars (Tier 2b) — the famous mixed-year Backdoor/Mega-Backdoor trap!
 *    - Jan 1 Clock Rule: A conversion on Dec 31 of Year T is seasoned & penalty-free on Jan 1 of Year T + 5!
 * 3. Tier 3: Investment earnings (taxable + 10% penalty before age 59.5).
 */
export function simulateRothWithdrawal(params: {
  ledger: RothIraLedgerState;
  withdrawalYear: number;
  ownerAge: number;
  withdrawalCents: Cents;
}): RothWithdrawalResult {
  const isOver59Half = params.ownerAge >= 60; // Conservative whole-year threshold (59.5)
  let remaining = Math.max(0, Math.round(params.withdrawalCents));

  let directContributions = Math.max(0, Math.round(params.ledger.directContributionsCents));
  const conversions: RothConversionTranche[] = [...params.ledger.conversions]
    .sort((a, b) => a.taxYear - b.taxYear)
    .map((t) => ({
      taxYear: t.taxYear,
      taxableConvertedCents: Math.max(0, Math.round(t.taxableConvertedCents)),
      nonTaxableConvertedCents: Math.max(0, Math.round(t.nonTaxableConvertedCents)),
    }));
  let earnings = Math.max(0, Math.round(params.ledger.earningsCents));

  // Tier 1: Direct contributions
  const fromTier1 = Math.min(remaining, directContributions);
  directContributions -= fromTier1;
  remaining -= fromTier1;

  // Tier 2: Conversions FIFO by taxYear (Tier 2a taxable BEFORE Tier 2b non-taxable in each year!)
  let fromTier2aSeasoned = 0;
  let fromTier2aUnseasoned = 0;
  let fromTier2bNonTaxable = 0;

  for (const tranche of conversions) {
    if (remaining <= 0) break;
    const isSeasoned = params.withdrawalYear >= tranche.taxYear + 5 || isOver59Half;

    if (tranche.taxableConvertedCents > 0) {
      const takeTaxable = Math.min(remaining, tranche.taxableConvertedCents);
      tranche.taxableConvertedCents -= takeTaxable;
      remaining -= takeTaxable;
      if (isSeasoned) {
        fromTier2aSeasoned += takeTaxable;
      } else {
        fromTier2aUnseasoned += takeTaxable;
      }
    }

    if (remaining > 0 && tranche.nonTaxableConvertedCents > 0) {
      const takeNonTaxable = Math.min(remaining, tranche.nonTaxableConvertedCents);
      tranche.nonTaxableConvertedCents -= takeNonTaxable;
      remaining -= takeNonTaxable;
      fromTier2bNonTaxable += takeNonTaxable;
    }
  }

  // Tier 3: Earnings
  const fromTier3 = Math.min(remaining, earnings);
  earnings -= fromTier3;
  remaining -= fromTier3;

  const penaltyBase = isOver59Half ? 0 : fromTier2aUnseasoned + fromTier3;
  const earlyWithdrawalPenaltyCents = Math.round(penaltyBase * 0.1);
  const taxableEarningsTriggeredCents = isOver59Half ? 0 : fromTier3;
  const withdrawnTotalCents = Math.max(0, Math.round(params.withdrawalCents) - remaining);

  return {
    requestedCents: Math.max(0, Math.round(params.withdrawalCents)),
    withdrawnTotalCents,
    fromTier1ContributionsCents: fromTier1,
    fromTier2aSeasonedTaxableCents: fromTier2aSeasoned,
    fromTier2aUnseasonedTaxableCents: fromTier2aUnseasoned,
    fromTier2bNonTaxableCents: fromTier2bNonTaxable,
    fromTier3EarningsCents: fromTier3,
    earlyWithdrawalPenaltyCents,
    taxableEarningsTriggeredCents,
    updatedLedger: {
      ownerName: params.ledger.ownerName,
      directContributionsCents: directContributions,
      conversions: conversions.filter(
        (t) => t.taxableConvertedCents > 0 || t.nonTaxableConvertedCents > 0,
      ),
      earningsCents: earnings,
    },
  };
}

export interface RothLadderScheduleRow {
  year: number;
  ownerAge: number;
  conversionAmountCents: Cents;
  seasonedPenaltyFreeYear: number;
  unlockedConversionThisYearCents: Cents;
  cumulativePenaltyFreeAccessibleCents: Cents;
  remainingTraditionalBalanceCents: Cents;
  rothBalanceEndOfYearCents: Cents;
}

export interface RothLadderPlanResult {
  startYear: number;
  firstUnlockedYear: number;
  bridgeYearsRequired: number;
  fiveYearBridgeCashNeededCents: Cents;
  totalConvertedCents: Cents;
  schedule: RothLadderScheduleRow[];
}

/**
 * Generates an early-40s Roth Conversion Ladder schedule from retirement through age 59.5.
 * Shows exact 5-year bridge runway cash required (Years 0–4) and when each annual rung unlocks (Year T+5).
 */
export function simulateRothConversionLadder(params: {
  startYear: number;
  startingAge: number;
  traditionalBalanceCents: Cents;
  existingRothContributionsCents: Cents;
  existingRothTotalCents: Cents;
  annualConversionTargetCents: Cents;
  annualSpendingNeedRealCents: Cents;
  expectedRealReturn: number;
}): RothLadderPlanResult {
  const yearsUntil60 = Math.max(5, Math.min(25, 60 - params.startingAge));
  let tradBal = Math.max(0, Math.round(params.traditionalBalanceCents));
  let rothBal = Math.max(0, Math.round(params.existingRothTotalCents));
  let cumulativeAccessible = Math.max(0, Math.round(params.existingRothContributionsCents));
  let totalConvertedCents = 0;

  const unlockedByYear = new Map<number, Cents>();
  const schedule: RothLadderScheduleRow[] = [];

  for (let i = 0; i < yearsUntil60; i++) {
    const year = params.startYear + i;
    const ownerAge = params.startingAge + i;

    const unlocked = unlockedByYear.get(year) ?? 0;
    cumulativeAccessible += unlocked;

    // Grow balances in real terms, then perform conversion
    tradBal = Math.round(tradBal * (1 + params.expectedRealReturn));
    rothBal = Math.round(rothBal * (1 + params.expectedRealReturn));

    const conv = Math.min(tradBal, Math.max(0, Math.round(params.annualConversionTargetCents)));
    tradBal -= conv;
    rothBal += conv;
    totalConvertedCents += conv;

    const seasonedYear = year + 5;
    unlockedByYear.set(seasonedYear, (unlockedByYear.get(seasonedYear) ?? 0) + conv);

    schedule.push({
      year,
      ownerAge,
      conversionAmountCents: conv,
      seasonedPenaltyFreeYear: seasonedYear,
      unlockedConversionThisYearCents: unlocked,
      cumulativePenaltyFreeAccessibleCents: cumulativeAccessible,
      remainingTraditionalBalanceCents: tradBal,
      rothBalanceEndOfYearCents: rothBal,
    });
  }

  return {
    startYear: params.startYear,
    firstUnlockedYear: params.startYear + 5,
    bridgeYearsRequired: 5,
    fiveYearBridgeCashNeededCents: Math.max(
      0,
      params.annualSpendingNeedRealCents * 5 - params.existingRothContributionsCents,
    ),
    totalConvertedCents,
    schedule,
  };
}

export interface Sepp72tInput {
  iraBalanceCents: Cents;
  ownerAge: number;
  /** Federal Mid-Term Rate (AFR) as decimal, e.g., 0.042 = 4.2%. Notice 2022-6 allows max(5%, 120% AFR). */
  federalMidTermRate: number;
}

export interface Sepp72tOutput {
  ownerAge: number;
  singleLifeExpectancyFactor: number;
  /** Notice 2022-6 permitted interest rate cap: max(0.05, 1.20 * federalMidTermRate). */
  maxPermittedInterestRate: number;
  /** Required duration in years: max(5 years, age 59.5 - ownerAge). */
  minimumLockInYears: number;
  lockInEndAge: number;
  /** Method 1 (RMD): Balance / Single Life Expectancy Factor (recalculated annually). */
  rmdMethodAnnualCents: Cents;
  /** Method 2 (Fixed Amortization): Level annual payment amortizing Balance over Table I life expectancy at permitted rate. */
  fixedAmortizationAnnualCents: Cents;
  fixedAmortizationMonthlyCents: Cents;
  /** Split-IRA sizing helper: how much IRA balance is needed to produce a desired SEPP via Fixed Amortization. */
  amortizationRateFraction: number;
}

/**
 * Exact IRS Notice 2022-6 § 72(t) Substantially Equal Periodic Payments (SEPP) calculator.
 * Uses IRS Pub. 590-B Table I Single Life Expectancy and the Notice 2022-6 5% floor:
 *   r = max(0.05, 1.20 * federalMidTermRate)
 *   Fixed Amortization: P = Balance * r / (1 - (1 + r)^(-n))
 *   RMD Method:         P = Balance / n
 */
export function calculateSepp72t(input: Sepp72tInput): Sepp72tOutput {
  const balance = Math.max(0, Math.round(input.iraBalanceCents));
  const n = getSingleLifeExpectancyFactor(input.ownerAge);
  // Notice 2022-6 allows up to the GREATER of 5.0% or 120% of the Federal Mid-Term Rate
  const maxPermittedInterestRate = Math.max(0.05, input.federalMidTermRate * 1.2);

  const rmdMethodAnnualCents = Math.round(balance / n);
  // Standard ordinary annuity amortization formula per Rev. Rul. 2002-62 / Notice 2022-6
  const amortizationRateFraction =
    maxPermittedInterestRate / (1 - Math.pow(1 + maxPermittedInterestRate, -n));
  const fixedAmortizationAnnualCents = Math.round(balance * amortizationRateFraction);

  const yearsTo59Half = Math.max(0, 59.5 - input.ownerAge);
  const minimumLockInYears = Math.max(5, Math.ceil(yearsTo59Half));

  return {
    ownerAge: input.ownerAge,
    singleLifeExpectancyFactor: n,
    maxPermittedInterestRate,
    minimumLockInYears,
    lockInEndAge: Math.max(60, input.ownerAge + 5),
    rmdMethodAnnualCents,
    fixedAmortizationAnnualCents,
    fixedAmortizationMonthlyCents: Math.round(fixedAmortizationAnnualCents / 12),
    amortizationRateFraction,
  };
}
