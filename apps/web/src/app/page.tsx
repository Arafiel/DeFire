import { getOrSeedWorkspaceData } from "@defire/db";
import { dollarsToCents, formatCents } from "@defire/domain";
import {
  analyzeMortgagePayoffStrategies,
  calculateSepp72t,
  compareScenarios,
  computeRiskBasedGuardrails,
  estimateEarlyFireSocialSecurityPia,
  evaluateResidencyAndSnowbirdRisk,
  optimizeCoupleSocialSecurity,
  runBlockBootstrapMonteCarlo,
  runHistoricalStressTest,
  simulateRothConversionLadder,
  sweepAcaMagiCurve,
} from "@defire/engine";
import { RetirementWorkbench } from "../components/RetirementWorkbench";
import type { RothAndSsPayload } from "../components/RothAndSocialSecurityPanel";
import type { StressTestPayload } from "../components/StressTestAndGuardrailsPanel";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getOrSeedWorkspaceData();
  const startYear = 2026;

  const investableCents = data.accounts
    .filter((a) => ["cash", "taxable", "tax_deferred", "tax_free", "hsa"].includes(a.taxBucket))
    .reduce((sum, a) => sum + a.balanceCents, 0);

  const propertyValueCents = data.mortgages.reduce((s, m) => s + m.propertyValueCents, 0);
  const mortgageBalanceCents = data.mortgages.reduce((s, m) => s + m.remainingBalanceCents, 0);
  const homeEquityCents = propertyValueCents - mortgageBalanceCents;
  const netWorthCents = investableCents + homeEquityCents;

  const comparison = compareScenarios({
    household: data.household,
    accounts: data.accounts,
    mortgages: data.mortgages,
    scenarios: data.scenarios,
    startYear,
  });

  const primaryRetireYear =
    data.household.primary.birthYear + data.household.primary.targetRetirementAge;

  const mortgageAnalysis = data.mortgages[0]
    ? analyzeMortgagePayoffStrategies({
        mortgage: data.mortgages[0],
        startYear,
        retirementYear: primaryRetireYear,
      })
    : [];

  const initialAcaSweep = sweepAcaMagiCurve({
    year: startYear,
    primaryAge: 42,
    spouseAge: 41,
    stateCode: "MA",
    ordinaryIncomeShare: 0.5,
    plan: data.scenarios[0]!.healthcare,
  });

  const initialSnowbirdEval = evaluateResidencyAndSnowbirdRisk({
    domicileStateCode: "MA",
    seasonalStays: [
      {
        id: "init-hi",
        stateCode: "HI",
        plannedDays: 120,
        housingMode: "seasonal_rental",
        maintainsPermanentPlaceOfAbode: false,
        monthlyHousingCostRealCents: dollarsToCents(5_200),
        annualTravelCostRealCents: dollarsToCents(3_000),
        applyShortStayLodgingTax: true,
      },
    ],
    projectedNetWorthCents: dollarsToCents(2_800_000),
    hsaBalanceCents: dollarsToCents(82_000),
    annualHsaContributionCents: dollarsToCents(8_750),
    isPreMedicare: true,
  });

  const stressCommon = {
    initialPortfolioRealCents: dollarsToCents(2_800_000),
    annualSpendingRealCents: dollarsToCents(96_000),
    horizonYears: 50,
    equityWeight: 0.8,
    supplementalCashFlows: [
      {
        startYearOffset: 25,
        annualRealAmountCents: dollarsToCents(48_000),
      },
    ],
  };

  const histRaw = runHistoricalStressTest(stressCommon);
  const initialStressTest: StressTestPayload = {
    historical: {
      totalCohortsTested: histRaw.totalCohortsTested,
      fullUnwrappedCohortsTested: histRaw.fullUnwrappedCohortsTested,
      historicalSuccessRate: histRaw.historicalSuccessRate,
      unwrappedSuccessRate: histRaw.unwrappedSuccessRate,
      initialWithdrawalRate: histRaw.initialWithdrawalRate,
      medianEndingRealCents: histRaw.medianEndingRealCents,
      worstCohort: {
        startYear: histRaw.worstCohort.startYear,
        label: histRaw.worstCohort.label,
        succeeded: histRaw.worstCohort.succeeded,
        failureYearOffset: histRaw.worstCohort.failureYearOffset,
        endingPortfolioRealCents: histRaw.worstCohort.endingPortfolioRealCents,
        minPortfolioRealCents: histRaw.worstCohort.minPortfolioRealCents,
      },
      keyNamedCohorts: histRaw.keyNamedCohorts.map((c) => ({
        startYear: c.startYear,
        label: c.label,
        succeeded: c.succeeded,
        failureYearOffset: c.failureYearOffset,
        endingPortfolioRealCents: c.endingPortfolioRealCents,
        minPortfolioRealCents: c.minPortfolioRealCents,
        wrappedBeyond2025: c.wrappedBeyond2025,
      })),
    },
    monteCarlo: runBlockBootstrapMonteCarlo({
      ...stressCommon,
      iterations: 400,
      blockSizeYears: 3,
      seed: 20260401,
    }),
    guardrails: computeRiskBasedGuardrails({
      ...stressCommon,
      currentCapeRatio: 35,
      seed: 20260401,
    }),
  };

  const primaryPia = estimateEarlyFireSocialSecurityPia({
    workingYears: 19,
    averageRealAnnualFicaEarningsCents: dollarsToCents(165_000),
    bendPointYear: 2026,
  });
  const spousePia = estimateEarlyFireSocialSecurityPia({
    workingYears: 18,
    averageRealAnnualFicaEarningsCents: dollarsToCents(140_000),
    bendPointYear: 2026,
  });
  const ssOpt = optimizeCoupleSocialSecurity({
    primaryBirthYear: data.household.primary.birthYear,
    primaryLifeExpectancyAge: data.household.primary.lifeExpectancyAge,
    primaryMonthlyPiaCents: primaryPia.monthlyPiaFullCents,
    spouseBirthYear: data.household.spouse.birthYear,
    spouseLifeExpectancyAge: data.household.spouse.lifeExpectancyAge,
    spouseMonthlyPiaCents: spousePia.monthlyPiaFullCents,
    solvencyMultiplier: 1.0,
  });

  const initialRothAndSs: RothAndSsPayload = {
    rothLadder: simulateRothConversionLadder({
      startYear: primaryRetireYear,
      startingAge: data.household.primary.targetRetirementAge,
      traditionalBalanceCents: dollarsToCents(950_000),
      existingRothContributionsCents: dollarsToCents(140_000),
      existingRothTotalCents: dollarsToCents(280_000),
      annualConversionTargetCents: dollarsToCents(65_000),
      annualSpendingNeedRealCents: dollarsToCents(96_000),
      expectedRealReturn: 0.045,
    }),
    sepp: calculateSepp72t({
      iraBalanceCents: dollarsToCents(950_000),
      ownerAge: data.household.primary.targetRetirementAge,
      federalMidTermRate: 0.042,
    }),
    socialSecurity: {
      solvencyMultiplier: 1.0,
      primaryPia,
      spousePia,
      optimalByNpv: ssOpt.optimalByNpv,
      optimalBySurvivorFloor: ssOpt.optimalBySurvivorFloor,
      split62And70: ssOpt.split62And70,
      bothAt62: ssOpt.bothAt62,
      bothAt67: ssOpt.bothAt67,
      bothAt70: ssOpt.bothAt70,
    },
  };

  const mortgageLabel = data.mortgages[0]
    ? `${(data.mortgages[0].annualInterestRate * 100).toFixed(2)}% · ${formatCents(data.mortgages[0].monthlyPrincipalAndInterestCents)}/mo P&I`
    : "Debt-free";

  return (
    <RetirementWorkbench
      householdName={data.household.name}
      targetAgesLabel={`Ages ${data.household.primary.targetRetirementAge} & ${data.household.spouse.targetRetirementAge}`}
      longevityLabel={`Ages ${data.household.primary.lifeExpectancyAge} / ${data.household.spouse.lifeExpectancyAge}`}
      netWorthCents={netWorthCents}
      investableCents={investableCents}
      homeEquityCents={homeEquityCents}
      mortgageBalanceCents={mortgageBalanceCents}
      mortgageLabel={mortgageLabel}
      comparison={comparison}
      mortgageAnalysis={mortgageAnalysis}
      initialAcaSweep={initialAcaSweep}
      initialSnowbirdEval={initialSnowbirdEval}
      initialStressTest={initialStressTest}
      initialRothAndSs={initialRothAndSs}
    />
  );
}

