import { NextRequest, NextResponse } from "next/server";
import { dollarsToCents } from "@defire/domain";
import {
  calculateSepp72t,
  estimateEarlyFireSocialSecurityPia,
  optimizeCoupleSocialSecurity,
  simulateRothConversionLadder,
} from "@defire/engine";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const startYear = Math.max(2026, Math.min(2045, Math.round(Number(sp.get("startYear") ?? 2030))));
  const startingAge = Math.max(35, Math.min(55, Math.round(Number(sp.get("age") ?? 43))));
  const tradDollars = Math.max(100_000, Number(sp.get("trad") ?? 950_000));
  const rothContribDollars = Math.max(0, Number(sp.get("rothContrib") ?? 140_000));
  const rothTotalDollars = Math.max(rothContribDollars, Number(sp.get("rothTotal") ?? 280_000));
  const annualConvDollars = Math.max(10_000, Number(sp.get("conv") ?? 65_000));
  const annualSpendDollars = Math.max(30_000, Number(sp.get("spend") ?? 96_000));

  const primaryWorkYears = Math.max(10, Math.min(35, Math.round(Number(sp.get("pYears") ?? 19))));
  const spouseWorkYears = Math.max(10, Math.min(35, Math.round(Number(sp.get("sYears") ?? 18))));
  const primaryAvgSalary = Math.max(30_000, Number(sp.get("pSalary") ?? 165_000));
  const spouseAvgSalary = Math.max(30_000, Number(sp.get("sSalary") ?? 140_000));
  const solvencyCut = sp.get("solvencyCut") === "true";
  const solvencyMultiplier = solvencyCut ? 0.78 : 1.0;

  const rothLadder = simulateRothConversionLadder({
    startYear,
    startingAge,
    traditionalBalanceCents: dollarsToCents(tradDollars),
    existingRothContributionsCents: dollarsToCents(rothContribDollars),
    existingRothTotalCents: dollarsToCents(rothTotalDollars),
    annualConversionTargetCents: dollarsToCents(annualConvDollars),
    annualSpendingNeedRealCents: dollarsToCents(annualSpendDollars),
    expectedRealReturn: 0.045,
  });

  const sepp = calculateSepp72t({
    iraBalanceCents: dollarsToCents(tradDollars),
    ownerAge: startingAge,
    federalMidTermRate: 0.042,
  });

  const primaryPia = estimateEarlyFireSocialSecurityPia({
    workingYears: primaryWorkYears,
    averageRealAnnualFicaEarningsCents: dollarsToCents(primaryAvgSalary),
    bendPointYear: 2026,
    solvencyMultiplier: 1.0,
  });
  const spousePia = estimateEarlyFireSocialSecurityPia({
    workingYears: spouseWorkYears,
    averageRealAnnualFicaEarningsCents: dollarsToCents(spouseAvgSalary),
    bendPointYear: 2026,
    solvencyMultiplier: 1.0,
  });

  const ssOptimization = optimizeCoupleSocialSecurity({
    primaryBirthYear: 1986,
    primaryLifeExpectancyAge: 92,
    primaryMonthlyPiaCents: primaryPia.monthlyPiaFullCents,
    spouseBirthYear: 1987,
    spouseLifeExpectancyAge: 94,
    spouseMonthlyPiaCents: spousePia.monthlyPiaFullCents,
    solvencyMultiplier,
  });

  return NextResponse.json({
    rothLadder,
    sepp,
    socialSecurity: {
      solvencyMultiplier,
      primaryPia,
      spousePia,
      optimalByNpv: ssOptimization.optimalByNpv,
      optimalBySurvivorFloor: ssOptimization.optimalBySurvivorFloor,
      split62And70: ssOptimization.split62And70,
      bothAt62: ssOptimization.bothAt62,
      bothAt67: ssOptimization.bothAt67,
      bothAt70: ssOptimization.bothAt70,
    },
  });
}
