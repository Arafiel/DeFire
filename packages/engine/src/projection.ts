import type {
  Account,
  Cents,
  Household,
  Mortgage,
  MortgagePayoffStrategy,
  ProjectionResult,
  ProjectionYear,
  ResidencyPeriod,
  Scenario,
} from "@defire/domain";
import { estimateAnnualHealthcare, getFplCents } from "./healthcare.js";
import { simulateMortgageYear } from "./mortgage.js";
import { computeSeasonalStaysAnnualCost } from "./residency.js";
import { getSocialSecurityClaimingFactor } from "./social-security.js";
import { estimateAnnualTaxes, getStateTaxProfile } from "./taxes.js";

export interface RunProjectionInput {
  household: Household;
  accounts: Account[];
  mortgages: Mortgage[];
  scenario: Scenario;
  startYear: number;
}

interface BucketState {
  cash: Cents;
  taxable: Cents;
  taxableBasis: Cents;
  taxDeferred: Cents;
  roth: Cents;
  hsa: Cents;
  realEstate: Cents;
  cashReturn: number;
  taxableReturn: number;
  taxDeferredReturn: number;
  rothReturn: number;
  hsaReturn: number;
}

function weightedReturn(accounts: Account[], fallback: number): number {
  const total = accounts.reduce((acc, a) => acc + Math.max(0, a.balanceCents), 0);
  if (total <= 0) return fallback;
  const weighted = accounts.reduce(
    (acc, a) => acc + Math.max(0, a.balanceCents) * a.expectedAnnualReturn,
    0,
  );
  return weighted / total;
}

function resolveResidency(timeline: ResidencyPeriod[], year: number): ResidencyPeriod {
  const sorted = [...timeline].sort((a, b) => a.startYear - b.startYear);
  const exact = sorted.find(
    (p) => year >= p.startYear && (p.endYear == null || year <= p.endYear),
  );
  if (exact) return exact;
  const lastStarted = [...sorted].reverse().find((p) => year >= p.startYear);
  return lastStarted ?? sorted[0]!;
}

/**
 * Exact statutory SSA claiming adjustment relative to Full Retirement Age (67):
 * -5/9% per month for first 36 months early, -5/12% beyond 36 months (62 = 70.0%, 65 = 86.67%, 66 = 93.33%),
 * +2/3% per month (+8%/yr) delayed retirement credits up to age 70 (124.0%).
 */
function adjustSocialSecurityForClaimAge(monthlyFraCents: Cents, claimAge: number): Cents {
  if (monthlyFraCents <= 0) return 0;
  return Math.round(monthlyFraCents * 12 * getSocialSecurityClaimingFactor(claimAge, 67));
}

/**
 * Runs a deterministic year-by-year FIRE projection from startYear through the end of life
 * of the longer-lived spouse. Zero I/O, zero system clock calls.
 */
export function runFireProjection(input: RunProjectionInput): ProjectionResult {
  const { household, accounts, mortgages, scenario, startYear } = input;

  const primaryRetireAge =
    scenario.primaryRetirementAgeOverride ?? household.primary.targetRetirementAge;
  const spouseRetireAge =
    scenario.spouseRetirementAgeOverride ?? household.spouse.targetRetirementAge;

  const primaryRetireYear = household.primary.birthYear + primaryRetireAge;
  const spouseRetireYear = household.spouse.birthYear + spouseRetireAge;
  const householdRetirementYear = Math.max(primaryRetireYear, spouseRetireYear);

  const primaryDeathYear = household.primary.birthYear + household.primary.lifeExpectancyAge;
  const spouseDeathYear = household.spouse.birthYear + household.spouse.lifeExpectancyAge;
  const endYear = Math.max(primaryDeathYear, spouseDeathYear);

  const byBucket = (bucket: Account["taxBucket"]) =>
    accounts.filter((a) => a.taxBucket === bucket);

  const sumBal = (list: Account[]): Cents =>
    list.reduce((acc, a) => acc + Math.max(0, a.balanceCents), 0);

  const cashAccounts = byBucket("cash");
  const taxableAccounts = byBucket("taxable");
  const deferredAccounts = byBucket("tax_deferred");
  const rothAccounts = byBucket("tax_free");
  const hsaAccounts = byBucket("hsa");
  const realEstateAccounts = byBucket("real_asset");

  const overrideRet = scenario.portfolioReturnOverride;
  const buckets: BucketState = {
    cash: sumBal(cashAccounts),
    taxable: sumBal(taxableAccounts),
    taxableBasis: taxableAccounts.reduce(
      (acc, a) => acc + Math.min(Math.max(0, a.balanceCents), a.costBasisCents ?? Math.round(a.balanceCents * 0.7)),
      0,
    ),
    taxDeferred: sumBal(deferredAccounts),
    roth: sumBal(rothAccounts),
    hsa: sumBal(hsaAccounts),
    realEstate:
      sumBal(realEstateAccounts) +
      (realEstateAccounts.length === 0
        ? mortgages.reduce((acc, m) => acc + m.propertyValueCents, 0)
        : 0),
    cashReturn: overrideRet != null ? Math.min(0.04, overrideRet) : weightedReturn(cashAccounts, 0.035),
    taxableReturn: overrideRet ?? weightedReturn(taxableAccounts, 0.07),
    taxDeferredReturn: overrideRet ?? weightedReturn(deferredAccounts, 0.07),
    rothReturn: overrideRet ?? weightedReturn(rothAccounts, 0.075),
    hsaReturn: overrideRet ?? weightedReturn(hsaAccounts, 0.07),
  };

  // Pre-retirement annual contributions by bucket (allocated by owner working status)
  const preRetireContributions = (primaryWorking: boolean, spouseWorking: boolean) => {
    const isActive = (owner: Account["owner"]) =>
      owner === "primary"
        ? primaryWorking
        : owner === "spouse"
          ? spouseWorking
          : primaryWorking || spouseWorking;

    const sumContrib = (list: Account[]) =>
      list
        .filter((a) => isActive(a.owner))
        .reduce((acc, a) => acc + a.annualContributionCents + a.employerMatchCents, 0);

    return {
      cash: sumContrib(cashAccounts),
      taxable: sumContrib(taxableAccounts),
      taxDeferred: sumContrib(deferredAccounts),
      roth: sumContrib(rothAccounts),
      hsa: sumContrib(hsaAccounts),
    };
  };

  const mortgageStates = mortgages.map((m) => ({
    mortgage: m,
    balanceCents: m.remainingBalanceCents,
    strategy: (scenario.mortgagePayoffOverride ?? m.payoffStrategy) as MortgagePayoffStrategy,
  }));

  const baseLivingExpensesReal =
    scenario.baseAnnualLivingExpensesRealCentsOverride ??
    household.baseAnnualLivingExpensesRealCents;

  const years: ProjectionYear[] = [];
  const irmaaMagiByYear = new Map<number, Cents>();
  let firstDepletionYear: number | null = null;
  let portfolioAtRetirementRealCents: Cents = 0;
  let lifetimeFederalTaxRealCents = 0;
  let lifetimeStateTaxRealCents = 0;
  let lifetimeNetHealthcareRealCents = 0;
  let lifetimeAcaSubsidiesRealCents = 0;
  let mortgagePayoffYear: number | null = null;
  let acaCliffYearsCount = 0;
  let prevStateCode: string | null = null;

  for (let year = startYear; year <= endYear; year++) {
    const yearIndex = year - startYear;
    const generalInflationFactor = Math.pow(1 + scenario.generalInflationRate, yearIndex);
    const healthcareInflationFactor = Math.pow(
      1 + scenario.healthcare.healthcareInflationRate,
      yearIndex,
    );

    const primaryAge = year - household.primary.birthYear;
    const spouseAge = year - household.spouse.birthYear;
    const primaryAlive = year <= primaryDeathYear;
    const spouseAlive = year <= spouseDeathYear;
    if (!primaryAlive && !spouseAlive) break;

    const primaryWorking = primaryAlive && primaryAge < primaryRetireAge;
    const spouseWorking = spouseAlive && spouseAge < spouseRetireAge;
    const isRetired = !primaryWorking && !spouseWorking;
    const filingStatus: "mfj" | "single" = primaryAlive && spouseAlive ? "mfj" : "single";

    // Residency & relocation cost
    const residency = resolveResidency(scenario.residencyTimeline, year);
    const stateProfile = getStateTaxProfile(residency.stateCode);
    const colMultiplier = residency.costOfLivingMultiplier ?? stateProfile.defaultColMultiplier;
    const relocationCostCents =
      prevStateCode !== null && prevStateCode !== residency.stateCode
        ? Math.round(residency.relocationCostRealCents * generalInflationFactor)
        : 0;
    prevStateCode = residency.stateCode;

    // Seasonal snowbird housing + HI <180-day TAT/GET + travel costs
    const snowbirdCosts =
      residency.seasonalStays && residency.seasonalStays.length > 0
        ? computeSeasonalStaysAnnualCost(residency.seasonalStays, generalInflationFactor).totalCents
        : 0;

    // 1. Earned income
    const primaryEarned = primaryWorking
      ? Math.round(
          household.primary.annualEarnedIncomeCents *
            Math.pow(1 + household.primary.annualIncomeGrowthRate, yearIndex),
        )
      : 0;
    const spouseEarned = spouseWorking
      ? Math.round(
          household.spouse.annualEarnedIncomeCents *
            Math.pow(1 + household.spouse.annualIncomeGrowthRate, yearIndex),
        )
      : 0;
    const earnedIncomeCents = primaryEarned + spouseEarned;

    // 2. Social Security (with survivor step-down to higher benefit)
    const primaryFullSs = adjustSocialSecurityForClaimAge(
      household.primary.socialSecurityMonthlyFraCents,
      household.primary.socialSecurityClaimAge,
    );
    const spouseFullSs = adjustSocialSecurityForClaimAge(
      household.spouse.socialSecurityMonthlyFraCents,
      household.spouse.socialSecurityClaimAge,
    );

    let ssRealCents = 0;
    if (primaryAlive && spouseAlive) {
      if (primaryAge >= household.primary.socialSecurityClaimAge) ssRealCents += primaryFullSs;
      if (spouseAge >= household.spouse.socialSecurityClaimAge) ssRealCents += spouseFullSs;
    } else if (primaryAlive && primaryAge >= household.primary.socialSecurityClaimAge) {
      ssRealCents = Math.max(primaryFullSs, spouseFullSs);
    } else if (spouseAlive && spouseAge >= household.spouse.socialSecurityClaimAge) {
      ssRealCents = Math.max(primaryFullSs, spouseFullSs);
    }
    const socialSecurityIncomeCents = Math.round(ssRealCents * generalInflationFactor);

    // 3. Life events (inflows & outflows)
    let lifeEventNetCents = 0;
    let lifeEventTaxableOrdinaryCents = 0;
    for (const ev of scenario.lifeEvents) {
      if (year >= ev.year && year < ev.year + ev.durationYears) {
        const nominalAmt = Math.round(ev.annualRealAmountCents * generalInflationFactor);
        lifeEventNetCents += nominalAmt;
        if (nominalAmt > 0 && ev.taxableAsOrdinaryIncome) {
          lifeEventTaxableOrdinaryCents += nominalAmt;
        }
      }
    }

    // 4. Living expenses (spending phases + COL + survivor adjustment + relocation + snowbird stays)
    const activePhase = scenario.spendingPhases.find(
      (p) => primaryAge >= p.startAgePrimary && primaryAge <= p.endAgePrimary,
    );
    const phaseMult = activePhase?.expenseMultiplier ?? 1.0;
    const phaseExtraReal = activePhase?.extraAnnualRealCents ?? 0;
    const survivorMult =
      primaryAlive && spouseAlive ? 1.0 : household.endOfLife.survivorSpendingMultiplier;

    const escrowAndCarryingCents = mortgages.reduce(
      (acc, m) => acc + Math.round(m.annualEscrowAndCarryingCents * generalInflationFactor),
      0,
    );

    const livingExpensesCents =
      Math.round(
        (baseLivingExpensesReal * phaseMult * colMultiplier + phaseExtraReal) *
          survivorMult *
          generalInflationFactor,
      ) +
      escrowAndCarryingCents +
      relocationCostCents +
      snowbirdCosts;

    // 5. Long-Term Care (LTC) late-life shocks
    let ltcCostCents = 0;
    const ltcYears = household.endOfLife.ltcYearsPerSpouse;
    if (ltcYears > 0) {
      const primaryInLtc =
        primaryAlive && year > primaryDeathYear - ltcYears && year <= primaryDeathYear;
      const spouseInLtc =
        spouseAlive && year > spouseDeathYear - ltcYears && year <= spouseDeathYear;
      const ltcAnnualNominal = Math.round(
        household.endOfLife.ltcAnnualCostRealCents * healthcareInflationFactor,
      );
      if (primaryInLtc) ltcCostCents += ltcAnnualNominal;
      if (spouseInLtc) ltcCostCents += ltcAnnualNominal;
    }

    // 6. Mortgages (scheduled payments + payoff strategy)
    let mortgagePaymentCents = 0;
    let mortgagePayoffLumpSumCents = 0;
    let endingMortgageBalanceCents = 0;

    for (const ms of mortgageStates) {
      if (ms.balanceCents <= 0) continue;
      const payOffCompletely =
        (ms.strategy.type === "payoff_at_retirement" && year === householdRetirementYear) ||
        (ms.strategy.type === "lump_sum_at_year" &&
          year === ms.strategy.year &&
          ms.strategy.amountCents == null);

      const lumpSum =
        ms.strategy.type === "lump_sum_at_year" &&
        year === ms.strategy.year &&
        ms.strategy.amountCents != null
          ? ms.strategy.amountCents
          : 0;

      const extraMonthly =
        ms.strategy.type === "extra_monthly" ? ms.strategy.extraMonthlyPrincipalCents : 0;

      const step = simulateMortgageYear({
        balanceCents: ms.balanceCents,
        annualInterestRate: ms.mortgage.annualInterestRate,
        monthlyPrincipalAndInterestCents: ms.mortgage.monthlyPrincipalAndInterestCents,
        extraMonthlyPrincipalCents: extraMonthly,
        lumpSumPayoffCents: lumpSum,
        payOffCompletely,
      });

      ms.balanceCents = step.endingBalanceCents;
      mortgagePaymentCents += step.scheduledPaymentsCents + step.extraPrincipalPaidCents;
      mortgagePayoffLumpSumCents += step.lumpSumPayoffCents;
      endingMortgageBalanceCents += step.endingBalanceCents;
      if (step.paidOffThisYear) {
        mortgagePayoffYear = year;
      }
    }

    // 7. Apply market growth to start-of-year buckets & pre-retirement contributions
    buckets.cash = Math.round(buckets.cash * (1 + buckets.cashReturn));
    buckets.taxable = Math.round(buckets.taxable * (1 + buckets.taxableReturn));
    buckets.taxDeferred = Math.round(buckets.taxDeferred * (1 + buckets.taxDeferredReturn));
    buckets.roth = Math.round(buckets.roth * (1 + buckets.rothReturn));
    buckets.hsa = Math.round(buckets.hsa * (1 + buckets.hsaReturn));
    buckets.realEstate = Math.round(buckets.realEstate * (1 + scenario.generalInflationRate));

    const contribs = preRetireContributions(primaryWorking, spouseWorking);
    if (!isRetired) {
      const preTaxContribScaled = Math.round(contribs.taxDeferred * generalInflationFactor);
      const rothContribScaled = Math.round(contribs.roth * generalInflationFactor);
      const hsaContribScaled = Math.round(contribs.hsa * generalInflationFactor);
      const taxableContribScaled = Math.round(contribs.taxable * generalInflationFactor);
      const cashContribScaled = Math.round(contribs.cash * generalInflationFactor);

      buckets.taxDeferred += preTaxContribScaled;
      buckets.roth += rothContribScaled;
      buckets.hsa += hsaContribScaled;
      buckets.taxable += taxableContribScaled;
      buckets.taxableBasis += taxableContribScaled;
      buckets.cash += cashContribScaled;
    }

    // 8. Convergent 3-pass withdrawal, tax & ACA MAGI calculation
    const nonPortfolioInflows =
      earnedIncomeCents + socialSecurityIncomeCents + Math.max(0, lifeEventNetCents);
    const lifeEventOutflows = Math.max(0, -lifeEventNetCents);

    // Pre-tax employee contributions reduce ordinary taxable income while working
    const employeePreTaxDeduction = !isRetired
      ? Math.round((contribs.taxDeferred * 0.75 + contribs.hsa) * generalInflationFactor)
      : 0;

    // Anchor federal tax/FPL/HSA/IRMAA table scaling to the active statutory table year (2026 or 2027)
    // so year=2027 uses exact 2027 statutory law without double-inflating by 1 year!
    const federalTableBaseYear = year >= 2027 ? 2027 : 2026;
    const federalTableInflationFactor =
      year <= federalTableBaseYear
        ? Math.pow(1 + scenario.generalInflationRate, Math.min(0, year - federalTableBaseYear))
        : Math.pow(1 + scenario.generalInflationRate, year - federalTableBaseYear);
    const state2026InflationFactor = Math.pow(1 + scenario.generalInflationRate, year - 2026);

    let estimatedTaxes = 0;
    let estimatedHealthcare = Math.round(
      scenario.healthcare.acaAnnualOutOfPocketRealCents * healthcareInflationFactor,
    );
    let finalTaxOut = estimateAnnualTaxes({
      taxYear: year,
      filingStatus,
      stateCode: residency.stateCode,
      ordinaryIncomeCents: Math.max(0, earnedIncomeCents - employeePreTaxDeduction),
      longTermCapitalGainsCents: 0,
      socialSecurityIncomeCents,
      inflationFactor: federalTableInflationFactor,
      stateInflationFactor: state2026InflationFactor,
    });
    let finalHealthcareOut = estimateAnnualHealthcare({
      year,
      primaryAge,
      spouseAge,
      primaryAlive,
      spouseAlive,
      isRetired,
      filingStatus,
      stateCode: residency.stateCode,
      acaRatingAreaFactorOverride: residency.acaRatingAreaFactor,
      magiCents: finalTaxOut.magiCents,
      generalInflationFactor,
      tableInflationFactor: federalTableInflationFactor,
      healthcareInflationFactor,
      plan: scenario.healthcare,
    });

    let neededFromPortfolio = 0;
    let plannedCashDraw = 0;
    let plannedTaxableDraw = 0;
    let plannedTaxableGain = 0;
    let plannedDeferredDraw = 0;
    let plannedRothDraw = 0;
    let plannedHsaDraw = 0;

    const householdSize: 1 | 2 = primaryAlive && spouseAlive ? 2 : 1;
    const fplCents = getFplCents(
      householdSize,
      federalTableInflationFactor,
      stateProfile.fplRegion,
      year,
    );
    const acaSafeMagiCeiling = Math.round(fplCents * 3.85); // Leave buffer below 400% cliff (uncapped clawback 2026+)
    const irmaaLookbackMagiCents = irmaaMagiByYear.get(year - 2);
    const hsaInternalYieldCents = Math.round(buckets.hsa * 0.025);

    for (let pass = 0; pass < 3; pass++) {
      const totalCashOutflow =
        livingExpensesCents +
        mortgagePaymentCents +
        mortgagePayoffLumpSumCents +
        lifeEventOutflows +
        ltcCostCents +
        estimatedHealthcare +
        estimatedTaxes;

      neededFromPortfolio = Math.max(0, totalCashOutflow - nonPortfolioInflows);

      let remaining = neededFromPortfolio;
      plannedCashDraw = 0;
      plannedTaxableDraw = 0;
      plannedTaxableGain = 0;
      plannedDeferredDraw = 0;
      plannedRothDraw = 0;
      plannedHsaDraw = 0;

      // Helper closures to simulate draws without mutating buckets until final pass
      const drawCash = (want: Cents) => {
        const take = Math.min(buckets.cash - plannedCashDraw, want);
        plannedCashDraw += take;
        remaining -= take;
      };
      const drawHsa = (want: Cents) => {
        const take = Math.min(buckets.hsa - plannedHsaDraw, want);
        plannedHsaDraw += take;
        remaining -= take;
      };
      const drawTaxable = (want: Cents) => {
        const avail = buckets.taxable - plannedTaxableDraw;
        const take = Math.min(avail, want);
        if (take > 0 && buckets.taxable > 0) {
          const gainRatio = Math.max(
            0,
            Math.min(1, (buckets.taxable - buckets.taxableBasis) / buckets.taxable),
          );
          plannedTaxableDraw += take;
          plannedTaxableGain += Math.round(take * gainRatio);
          remaining -= take;
        }
      };
      const drawRoth = (want: Cents) => {
        const take = Math.min(buckets.roth - plannedRothDraw, want);
        plannedRothDraw += take;
        remaining -= take;
      };
      const drawDeferred = (want: Cents) => {
        const take = Math.min(buckets.taxDeferred - plannedDeferredDraw, want);
        plannedDeferredDraw += take;
        remaining -= take;
      };

      // Use HSA tax-free/MAGI-free for healthcare & LTC expenses first when retired
      if (isRetired && remaining > 0) {
        drawHsa(Math.min(remaining, estimatedHealthcare + ltcCostCents));
      }

      // Draw cash liquidity buffer first
      if (remaining > 0) drawCash(remaining);

      const useMagiAware =
        scenario.withdrawalStrategy === "aca_magi_aware" &&
        isRetired &&
        ((primaryAlive && primaryAge < 65) || (spouseAlive && spouseAge < 65));

      if (useMagiAware) {
        // Prefer low-MAGI taxable brokerage first
        if (remaining > 0) drawTaxable(remaining);

        // Before drawing Traditional (100% MAGI), check remaining MAGI room under ACA cliff
        const baseMagiSoFar =
          Math.max(0, earnedIncomeCents - employeePreTaxDeduction) +
          lifeEventTaxableOrdinaryCents +
          socialSecurityIncomeCents +
          plannedTaxableGain;
        const magiRoom = Math.max(0, acaSafeMagiCeiling - baseMagiSoFar);

        if (remaining > 0 && magiRoom > 0) {
          drawDeferred(Math.min(remaining, magiRoom));
        }
        // Use MAGI-free Roth next to avoid breaching the ACA cliff
        if (remaining > 0) drawRoth(remaining);
        // Finally fall back to remaining tax-deferred or HSA if still needed
        if (remaining > 0) drawDeferred(remaining);
        if (remaining > 0) drawHsa(remaining);
      } else {
        if (remaining > 0) drawTaxable(remaining);
        if (remaining > 0) drawDeferred(remaining);
        if (remaining > 0) drawRoth(remaining);
        if (remaining > 0) drawHsa(remaining);
      }

      const ordinaryIncomeForTax =
        Math.max(0, earnedIncomeCents - employeePreTaxDeduction) +
        lifeEventTaxableOrdinaryCents +
        plannedDeferredDraw;

      // Evaluate ACA first on pre-HSA MAGI to compute any Notice 2026-5 Bronze+HSA deduction
      const preHsaTaxOut = estimateAnnualTaxes({
        taxYear: year,
        filingStatus,
        stateCode: residency.stateCode,
        ordinaryIncomeCents: ordinaryIncomeForTax,
        longTermCapitalGainsCents: plannedTaxableGain,
        socialSecurityIncomeCents,
        hsaInternalTaxableYieldCents: hsaInternalYieldCents,
        inflationFactor: federalTableInflationFactor,
        stateInflationFactor: state2026InflationFactor,
      });

      finalHealthcareOut = estimateAnnualHealthcare({
        year,
        primaryAge,
        spouseAge,
        primaryAlive,
        spouseAlive,
        isRetired,
        filingStatus,
        stateCode: residency.stateCode,
        acaRatingAreaFactorOverride: residency.acaRatingAreaFactor,
        magiCents: preHsaTaxOut.magiCents,
        irmaaLookbackMagiCents,
        generalInflationFactor,
        tableInflationFactor: federalTableInflationFactor,
        healthcareInflationFactor,
        plan: scenario.healthcare,
      });

      finalTaxOut =
        finalHealthcareOut.bronzeHsaDeductionCents > 0
          ? estimateAnnualTaxes({
              taxYear: year,
              filingStatus,
              stateCode: residency.stateCode,
              ordinaryIncomeCents: ordinaryIncomeForTax,
              longTermCapitalGainsCents: plannedTaxableGain,
              socialSecurityIncomeCents,
              aboveTheLineHsaDeductionCents: finalHealthcareOut.bronzeHsaDeductionCents,
              hsaInternalTaxableYieldCents: hsaInternalYieldCents,
              inflationFactor: federalTableInflationFactor,
              stateInflationFactor: state2026InflationFactor,
            })
          : preHsaTaxOut;

      estimatedTaxes = finalTaxOut.totalTaxCents;
      estimatedHealthcare = finalHealthcareOut.totalHealthcareCostCents;
    }

    irmaaMagiByYear.set(year, finalTaxOut.irmaaMagiCents);

    // Commit withdrawals (or deposit surplus cash flow into taxable during working/surplus years)
    const totalOutflowCommitted =
      livingExpensesCents +
      mortgagePaymentCents +
      mortgagePayoffLumpSumCents +
      lifeEventOutflows +
      ltcCostCents +
      finalHealthcareOut.totalHealthcareCostCents +
      finalTaxOut.totalTaxCents;

    const surplusCash = Math.max(0, nonPortfolioInflows - totalOutflowCommitted);
    if (surplusCash > 0) {
      buckets.taxable += surplusCash;
      buckets.taxableBasis += surplusCash;
    } else {
      buckets.cash = Math.max(0, buckets.cash - plannedCashDraw);
      if (plannedTaxableDraw > 0 && buckets.taxable > 0) {
        const basisRemoved = Math.round(
          buckets.taxableBasis * (plannedTaxableDraw / buckets.taxable),
        );
        buckets.taxable = Math.max(0, buckets.taxable - plannedTaxableDraw);
        buckets.taxableBasis = Math.max(0, buckets.taxableBasis - basisRemoved);
      }
      buckets.taxDeferred = Math.max(0, buckets.taxDeferred - plannedDeferredDraw);
      buckets.roth = Math.max(0, buckets.roth - plannedRothDraw);
      buckets.hsa = Math.max(0, buckets.hsa - plannedHsaDraw);
    }

    const totalActualWithdrawn =
      plannedCashDraw +
      plannedTaxableDraw +
      plannedDeferredDraw +
      plannedRothDraw +
      plannedHsaDraw;
    const shortfall = Math.max(0, neededFromPortfolio - totalActualWithdrawn);
    const depleted = shortfall > 100; // More than $1 uncovered shortfall

    if (depleted && firstDepletionYear === null) {
      firstDepletionYear = year;
    }
    if (finalHealthcareOut.hitSubsidyCliff) {
      acaCliffYearsCount += 1;
    }

    const endingPortfolioNominalCents =
      buckets.cash + buckets.taxable + buckets.taxDeferred + buckets.roth + buckets.hsa - shortfall;
    const endingPortfolioRealCents = Math.round(
      endingPortfolioNominalCents / generalInflationFactor,
    );
    const endingNetWorthNominalCents =
      endingPortfolioNominalCents + buckets.realEstate - endingMortgageBalanceCents;
    const endingNetWorthRealCents = Math.round(
      endingNetWorthNominalCents / generalInflationFactor,
    );

    if (year === householdRetirementYear || (year === startYear && isRetired)) {
      portfolioAtRetirementRealCents = endingPortfolioRealCents;
    }

    lifetimeFederalTaxRealCents += Math.round(
      finalTaxOut.federalTaxCents / generalInflationFactor,
    );
    lifetimeStateTaxRealCents += Math.round(finalTaxOut.stateTaxCents / generalInflationFactor);
    lifetimeNetHealthcareRealCents += Math.round(
      finalHealthcareOut.totalHealthcareCostCents / generalInflationFactor,
    );
    lifetimeAcaSubsidiesRealCents += Math.round(
      finalHealthcareOut.acaSubsidyCents / generalInflationFactor,
    );

    years.push({
      year,
      primaryAge,
      spouseAge,
      primaryAlive,
      spouseAlive,
      isRetired,
      filingStatus,
      stateCode: residency.stateCode,
      earnedIncomeCents,
      socialSecurityIncomeCents,
      lifeEventNetCents,
      livingExpensesCents,
      mortgagePaymentCents,
      mortgagePayoffLumpSumCents,
      healthcareCostCents: finalHealthcareOut.totalHealthcareCostCents,
      acaSubsidyCents: finalHealthcareOut.acaSubsidyCents,
      ltcCostCents,
      federalTaxCents: finalTaxOut.federalTaxCents,
      stateTaxCents: finalTaxOut.stateTaxCents,
      magiCents: finalTaxOut.magiCents,
      portfolioWithdrawalCents: totalActualWithdrawn,
      endingPortfolioNominalCents,
      endingPortfolioRealCents,
      endingMortgageBalanceCents,
      endingNetWorthNominalCents,
      endingNetWorthRealCents,
      depleted,
    });
  }

  const lastYear = years[years.length - 1];
  const terminalPortfolioRealCents = lastYear?.endingPortfolioRealCents ?? 0;
  const terminalNetWorthRealCents = lastYear?.endingNetWorthRealCents ?? 0;

  return {
    summary: {
      scenarioId: scenario.id,
      scenarioName: scenario.name,
      startYear,
      endYear,
      retirementYear: householdRetirementYear,
      primaryRetirementAge: primaryRetireAge,
      spouseRetirementAge: spouseRetireAge,
      succeedsThroughEndOfLife: firstDepletionYear === null,
      firstDepletionYear,
      meetsLegacyTarget:
        firstDepletionYear === null &&
        terminalNetWorthRealCents >= household.endOfLife.targetLegacyRealCents,
      portfolioAtRetirementRealCents,
      terminalPortfolioRealCents,
      terminalNetWorthRealCents,
      lifetimeFederalTaxRealCents,
      lifetimeStateTaxRealCents,
      lifetimeNetHealthcareRealCents,
      lifetimeAcaSubsidiesRealCents,
      mortgagePayoffYear,
      acaCliffYearsCount,
    },
    years,
  };
}
