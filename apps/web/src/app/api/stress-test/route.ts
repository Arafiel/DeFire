import { NextRequest, NextResponse } from "next/server";
import { dollarsToCents } from "@defire/domain";
import {
  computeRiskBasedGuardrails,
  runBlockBootstrapMonteCarlo,
  runHistoricalStressTest,
} from "@defire/engine";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const portfolioDollars = Math.max(250_000, Number(sp.get("portfolio") ?? 2_800_000));
  const annualSpendingDollars = Math.max(20_000, Number(sp.get("spending") ?? 96_000));
  const horizonYears = Math.max(15, Math.min(60, Math.round(Number(sp.get("horizon") ?? 50))));
  const equityWeight = Math.max(0.3, Math.min(1.0, Number(sp.get("equity") ?? 0.8)));
  const useBondTent = sp.get("bondTent") === "true";
  const includeSs = sp.get("includeSs") !== "false";
  const ssAnnualDollars = includeSs ? Math.max(0, Number(sp.get("ssAnnual") ?? 48_000)) : 0;
  const ssOffset = Math.max(0, Math.min(40, Math.round(Number(sp.get("ssOffset") ?? 25))));
  const currentCape = Math.max(10, Math.min(55, Number(sp.get("cape") ?? 35)));

  const common = {
    initialPortfolioRealCents: dollarsToCents(portfolioDollars),
    annualSpendingRealCents: dollarsToCents(annualSpendingDollars),
    horizonYears,
    equityWeight,
    bondTent: useBondTent
      ? {
          startEquityWeight: Math.min(0.6, equityWeight),
          endEquityWeight: equityWeight,
          rampYears: 10,
        }
      : undefined,
    supplementalCashFlows:
      ssAnnualDollars > 0
        ? [
            {
              startYearOffset: ssOffset,
              annualRealAmountCents: dollarsToCents(ssAnnualDollars),
            },
          ]
        : [],
  };

  const historical = runHistoricalStressTest(common);
  const monteCarlo = runBlockBootstrapMonteCarlo({
    ...common,
    iterations: 400,
    blockSizeYears: 3,
    seed: 20260401,
  });
  const guardrails = computeRiskBasedGuardrails({
    ...common,
    currentCapeRatio: currentCape,
    seed: 20260401,
  });

  // Omit full 98-cohort yearly arrays over the wire to keep response lightweight & snappy
  return NextResponse.json({
    historical: {
      totalCohortsTested: historical.totalCohortsTested,
      fullUnwrappedCohortsTested: historical.fullUnwrappedCohortsTested,
      historicalSuccessRate: historical.historicalSuccessRate,
      unwrappedSuccessRate: historical.unwrappedSuccessRate,
      initialWithdrawalRate: historical.initialWithdrawalRate,
      medianEndingRealCents: historical.medianEndingRealCents,
      worstCohort: {
        startYear: historical.worstCohort.startYear,
        label: historical.worstCohort.label,
        succeeded: historical.worstCohort.succeeded,
        failureYearOffset: historical.worstCohort.failureYearOffset,
        endingPortfolioRealCents: historical.worstCohort.endingPortfolioRealCents,
        minPortfolioRealCents: historical.worstCohort.minPortfolioRealCents,
      },
      keyNamedCohorts: historical.keyNamedCohorts.map((c) => ({
        startYear: c.startYear,
        label: c.label,
        succeeded: c.succeeded,
        failureYearOffset: c.failureYearOffset,
        endingPortfolioRealCents: c.endingPortfolioRealCents,
        minPortfolioRealCents: c.minPortfolioRealCents,
        wrappedBeyond2025: c.wrappedBeyond2025,
      })),
    },
    monteCarlo,
    guardrails,
  });
}
