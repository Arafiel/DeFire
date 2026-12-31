import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { getOrSeedWorkspaceData } from "@defire/db";
import { dollarsToCents, formatCents, type Scenario } from "@defire/domain";
import {
  analyzeMortgagePayoffStrategies,
  calculateSepp72t,
  compareScenarios,
  computeRiskBasedGuardrails,
  estimateAnnualHealthcare,
  estimateEarlyFireSocialSecurityPia,
  evaluateResidencyAndSnowbirdRisk,
  optimizeCoupleSocialSecurity,
  runBlockBootstrapMonteCarlo,
  runFireProjection,
  runHistoricalStressTest,
  simulateRothConversionLadder,
  sweepAcaMagiCurve,
} from "@defire/engine";

export function createDefireMcpServer(): McpServer {
  const server = new McpServer({
    name: "defire",
    version: "0.3.0",
  });

  server.tool(
    "get_financial_snapshot",
    "Returns the couple's current normalized financial snapshot: accounts by tax bucket, net worth, mortgages, and household retirement/longevity profile.",
    {},
    async () => {
      const data = await getOrSeedWorkspaceData();
      const byBucket: Record<string, number> = {};
      let investableCents = 0;

      for (const acc of data.accounts) {
        byBucket[acc.taxBucket] = (byBucket[acc.taxBucket] ?? 0) + acc.balanceCents;
        if (["cash", "taxable", "tax_deferred", "tax_free", "hsa"].includes(acc.taxBucket)) {
          investableCents += acc.balanceCents;
        }
      }

      const propertyValueCents = data.mortgages.reduce((s, m) => s + m.propertyValueCents, 0);
      const mortgageBalanceCents = data.mortgages.reduce((s, m) => s + m.remainingBalanceCents, 0);
      const netWorthCents = investableCents + propertyValueCents - mortgageBalanceCents;

      const summary = {
        household: data.household,
        totals: {
          investablePortfolio: formatCents(investableCents),
          propertyValue: formatCents(propertyValueCents),
          mortgageDebt: formatCents(mortgageBalanceCents),
          netWorth: formatCents(netWorthCents),
        },
        taxBuckets: Object.fromEntries(
          Object.entries(byBucket).map(([k, v]) => [k, formatCents(v)]),
        ),
        accounts: data.accounts.map((a) => ({
          id: a.id,
          name: a.name,
          taxBucket: a.taxBucket,
          owner: a.owner,
          balance: formatCents(a.balanceCents),
          costBasis: a.costBasisCents != null ? formatCents(a.costBasisCents) : null,
          externalSource: a.externalSource,
        })),
        mortgages: data.mortgages.map((m) => ({
          id: m.id,
          name: m.name,
          remainingBalance: formatCents(m.remainingBalanceCents),
          ratePercent: +(m.annualInterestRate * 100).toFixed(3),
          monthlyPI: formatCents(m.monthlyPrincipalAndInterestCents),
        })),
      };

      return {
        content: [{ type: "text", text: JSON.stringify(summary, null, 2) }],
      };
    },
  );

  server.tool(
    "list_scenarios",
    "Lists all saved FIRE scenarios (retirement ages, residency state timelines, snowbird stays, mortgage payoff strategies, ACA regimes).",
    {},
    async () => {
      const data = await getOrSeedWorkspaceData();
      const scenarios = data.scenarios.map((s) => ({
        id: s.id,
        name: s.name,
        isBaseline: s.isBaseline,
        description: s.description,
        primaryRetirementAge:
          s.primaryRetirementAgeOverride ?? data.household.primary.targetRetirementAge,
        spouseRetirementAge:
          s.spouseRetirementAgeOverride ?? data.household.spouse.targetRetirementAge,
        states: s.residencyTimeline.map((r) => {
          const stays = r.seasonalStays?.length
            ? ` + snowbird: ${r.seasonalStays.map((st) => `${st.stateCode} ${st.plannedDays}d`).join(", ")}`
            : "";
          return `${r.stateCode} (${r.startYear}+${stays})`;
        }),
        acaRegime: s.healthcare.acaSubsidyRegime,
        acaPlanTier: s.healthcare.acaPlanTier,
        mortgageOverride: s.mortgagePayoffOverride?.type ?? "inherit",
      }));

      return {
        content: [{ type: "text", text: JSON.stringify(scenarios, null, 2) }],
      };
    },
  );

  server.tool(
    "run_projection",
    "Runs a deterministic accumulation -> retirement -> end-of-life FIRE projection for a saved scenario, with optional ephemeral what-if overrides (never mutates DB).",
    {
      scenarioId: z.string().optional().describe("Scenario ID (defaults to baseline scenario)"),
      startYear: z.number().int().default(2026),
      primaryRetirementAge: z.number().int().min(25).max(80).optional(),
      spouseRetirementAge: z.number().int().min(25).max(80).optional(),
      annualLivingExpensesDollars: z.number().positive().optional(),
      moveToStateAtRetirement: z.string().length(2).optional(),
      payoffMortgageAtRetirement: z.boolean().optional(),
      acaSubsidyRegime: z.enum(["enhanced_arp_ira", "statutory_400_fpl_cliff"]).optional(),
      acaPlanTier: z.enum(["bronze_hsa", "silver_csr", "gold"]).optional(),
    },
    async (args) => {
      const data = await getOrSeedWorkspaceData();
      const base =
        (args.scenarioId
          ? data.scenarios.find((s) => s.id === args.scenarioId)
          : data.scenarios.find((s) => s.isBaseline)) ?? data.scenarios[0];

      if (!base) {
        return { content: [{ type: "text", text: "No scenarios found in database." }] };
      }

      const primaryRetAge =
        args.primaryRetirementAge ??
        base.primaryRetirementAgeOverride ??
        data.household.primary.targetRetirementAge;
      const spouseRetAge =
        args.spouseRetirementAge ??
        base.spouseRetirementAgeOverride ??
        data.household.spouse.targetRetirementAge;
      const retireYear = Math.max(
        data.household.primary.birthYear + primaryRetAge,
        data.household.spouse.birthYear + spouseRetAge,
      );

      const ephemeralScenario: Scenario = {
        ...base,
        primaryRetirementAgeOverride: primaryRetAge,
        spouseRetirementAgeOverride: spouseRetAge,
        baseAnnualLivingExpensesRealCentsOverride:
          args.annualLivingExpensesDollars != null
            ? dollarsToCents(args.annualLivingExpensesDollars)
            : base.baseAnnualLivingExpensesRealCentsOverride,
        mortgagePayoffOverride:
          args.payoffMortgageAtRetirement === true
            ? { type: "payoff_at_retirement", fundingSource: "cash_then_taxable" }
            : args.payoffMortgageAtRetirement === false
              ? { type: "keep_schedule" }
              : base.mortgagePayoffOverride,
        healthcare: {
          ...base.healthcare,
          acaSubsidyRegime: args.acaSubsidyRegime ?? base.healthcare.acaSubsidyRegime,
          acaPlanTier: args.acaPlanTier ?? base.healthcare.acaPlanTier,
        },
        residencyTimeline: args.moveToStateAtRetirement
          ? [
              {
                id: "ephemeral-pre",
                stateCode: base.residencyTimeline[0]?.stateCode ?? "MA",
                startYear: args.startYear,
                endYear: retireYear - 1,
                seasonalStays: [],
                relocationCostRealCents: 0,
              },
              {
                id: "ephemeral-post",
                stateCode: args.moveToStateAtRetirement.toUpperCase(),
                startYear: retireYear,
                seasonalStays: [],
                relocationCostRealCents: dollarsToCents(20_000),
              },
            ]
          : base.residencyTimeline,
      };

      const result = runFireProjection({
        household: data.household,
        accounts: data.accounts,
        mortgages: data.mortgages,
        scenario: ephemeralScenario,
        startYear: args.startYear,
      });

      const milestoneAges = new Set([
        primaryRetAge,
        50,
        60,
        65,
        75,
        85,
        data.household.primary.lifeExpectancyAge,
      ]);
      const milestones = result.years
        .filter((y) => milestoneAges.has(y.primaryAge) || y.year === result.summary.endYear)
        .map((y) => ({
          year: y.year,
          ages: `${y.primaryAge}/${y.spouseAge}`,
          state: y.stateCode,
          filingStatus: y.filingStatus,
          magi: formatCents(y.magiCents),
          healthcareNet: formatCents(y.healthcareCostCents),
          acaSubsidy: formatCents(y.acaSubsidyCents),
          taxes: formatCents(y.federalTaxCents + y.stateTaxCents),
          portfolioReal: formatCents(y.endingPortfolioRealCents),
          netWorthReal: formatCents(y.endingNetWorthRealCents),
        }));

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                summary: {
                  ...result.summary,
                  portfolioAtRetirementReal: formatCents(
                    result.summary.portfolioAtRetirementRealCents,
                  ),
                  terminalPortfolioReal: formatCents(result.summary.terminalPortfolioRealCents),
                  terminalNetWorthReal: formatCents(result.summary.terminalNetWorthRealCents),
                  lifetimeFederalTaxReal: formatCents(result.summary.lifetimeFederalTaxRealCents),
                  lifetimeStateTaxReal: formatCents(result.summary.lifetimeStateTaxRealCents),
                  lifetimeNetHealthcareReal: formatCents(
                    result.summary.lifetimeNetHealthcareRealCents,
                  ),
                  lifetimeAcaSubsidiesReal: formatCents(
                    result.summary.lifetimeAcaSubsidiesRealCents,
                  ),
                },
                milestones,
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  server.tool(
    "compare_scenarios",
    "Compares all saved scenarios (or a selected subset) side-by-side on terminal net worth, lifetime taxes, healthcare costs, ACA subsidies, and solvency.",
    {
      scenarioIds: z.array(z.string()).optional(),
      startYear: z.number().int().default(2026),
    },
    async (args) => {
      const data = await getOrSeedWorkspaceData();
      const selected = args.scenarioIds?.length
        ? data.scenarios.filter((s) => args.scenarioIds!.includes(s.id))
        : data.scenarios;

      const comparison = compareScenarios({
        household: data.household,
        accounts: data.accounts,
        mortgages: data.mortgages,
        scenarios: selected,
        startYear: args.startYear,
      });

      const formatted = comparison.entries.map((e) => ({
        scenarioId: e.summary.scenarioId,
        scenarioName: e.summary.scenarioName,
        retirementYear: e.summary.retirementYear,
        succeedsThroughEndOfLife: e.summary.succeedsThroughEndOfLife,
        terminalNetWorthReal: formatCents(e.summary.terminalNetWorthRealCents),
        deltaNetWorthVsBaseline: formatCents(e.deltaTerminalNetWorthRealVsBaselineCents),
        lifetimeTaxesReal: formatCents(
          e.summary.lifetimeFederalTaxRealCents + e.summary.lifetimeStateTaxRealCents,
        ),
        deltaTaxesVsBaseline: formatCents(e.deltaLifetimeTaxesRealVsBaselineCents),
        lifetimeNetHealthcareReal: formatCents(e.summary.lifetimeNetHealthcareRealCents),
        lifetimeAcaSubsidiesReal: formatCents(e.summary.lifetimeAcaSubsidiesRealCents),
        acaCliffYearsCount: e.summary.acaCliffYearsCount,
        mortgagePayoffYear: e.summary.mortgagePayoffYear,
      }));

      return {
        content: [{ type: "text", text: JSON.stringify(formatted, null, 2) }],
      };
    },
  );

  server.tool(
    "analyze_mortgage_payoff",
    "Compares mortgage payoff options (keep schedule vs extra monthly principal vs lump-sum payoff at retirement).",
    {
      startYear: z.number().int().default(2026),
      retirementYear: z.number().int().default(2030),
      extraMonthlyDollars: z.number().nonnegative().default(1000),
    },
    async (args) => {
      const data = await getOrSeedWorkspaceData();
      const mortgage = data.mortgages[0];
      if (!mortgage) {
        return { content: [{ type: "text", text: "No mortgages found in workspace." }] };
      }

      const rows = analyzeMortgagePayoffStrategies({
        mortgage,
        startYear: args.startYear,
        retirementYear: args.retirementYear,
        extraMonthlyTestCents: dollarsToCents(args.extraMonthlyDollars),
      }).map((r) => ({
        strategy: r.strategyLabel,
        payoffYear: r.payoffYear,
        totalInterest: formatCents(r.totalInterestCents),
        interestSavedVsKeep: formatCents(r.interestSavedVsKeepCents),
        annualCashFlowFreedAtRetirement: formatCents(r.annualCashFlowFreedAtRetirementCents),
        lumpSumRequiredAtRetirement: formatCents(r.lumpSumRequiredAtRetirementCents),
      }));

      return {
        content: [{ type: "text", text: JSON.stringify({ mortgage: mortgage.name, rows }, null, 2) }],
      };
    },
  );

  server.tool(
    "estimate_aca_healthcare",
    "Estimates annual 2026/2027 US ACA Marketplace premiums, Notice 2026-5 Bronze+HSA MAGI deduction, MA 2:1 / HI FPL / Covered CA subsidies, 400% FPL cliff impact, or age-65 Medicare + IRMAA costs.",
    {
      year: z.number().int().default(2026),
      primaryAge: z.number().int().min(25).max(100),
      spouseAge: z.number().int().min(25).max(100),
      stateCode: z.string().length(2),
      magiDollars: z.number().nonnegative(),
      planTier: z.enum(["bronze_hsa", "silver_csr", "gold"]).default("bronze_hsa"),
      useBronzeHsaDeduction: z.boolean().default(true),
      regime: z
        .enum(["enhanced_arp_ira", "statutory_400_fpl_cliff"])
        .default("statutory_400_fpl_cliff"),
    },
    async (args) => {
      const out = estimateAnnualHealthcare({
        year: args.year,
        primaryAge: args.primaryAge,
        spouseAge: args.spouseAge,
        primaryAlive: true,
        spouseAlive: true,
        isRetired: true,
        filingStatus: "mfj",
        stateCode: args.stateCode.toUpperCase(),
        magiCents: dollarsToCents(args.magiDollars),
        generalInflationFactor: 1.0,
        healthcareInflationFactor: 1.0,
        plan: {
          acaSubsidyRegime: args.regime,
          acaPlanTier: args.planTier,
          useBronzeHsaDeduction: args.useBronzeHsaDeduction,
          applyStateExchangeSubsidies: true,
          age21MonthlySilverBenchmarkRealCents: dollarsToCents(490),
          healthcareInflationRate: 0.05,
          acaAnnualOutOfPocketRealCents: dollarsToCents(5_000),
          medicareAnnualPerPersonRealCents: dollarsToCents(7_800),
          employerCoveredAnnualCostRealCents: dollarsToCents(4_800),
        },
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                year: out.year,
                stateCode: out.stateCode,
                ages: `${out.primaryAge} & ${out.spouseAge}`,
                regime: out.regime,
                planTier: out.planTier,
                csrTierLabel: out.csrTierLabel,
                grossIncomeBeforeHsa: formatCents(out.grossIncomeBeforeHsaCents),
                bronzeHsaDeduction: formatCents(out.bronzeHsaDeductionCents),
                effectiveMagi: formatCents(out.magiCents),
                fpl2Person: formatCents(out.fplCents),
                fplPercent: `${out.fplPercent}%`,
                cliffMagi: formatCents(out.cliffMagiCents),
                headroomToCliff: formatCents(out.headroomToCliffCents),
                hitSubsidyCliff: out.hitSubsidyCliff,
                inMedicaidZone: out.inMedicaidZone,
                grossAcaPremium: formatCents(out.grossAcaPremiumCents),
                federalAcaSubsidy: formatCents(out.acaSubsidyCents),
                stateWrapSubsidy: formatCents(out.stateWrapSubsidyCents),
                netAcaPremium: formatCents(out.netAcaPremiumCents),
                expectedOutOfPocket: formatCents(out.outOfPocketCents),
                medicareAndIrmaa: formatCents(out.medicareAndIrmaaCents),
                totalAnnualHealthcare: formatCents(out.totalHealthcareCostCents),
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  server.tool(
    "sweep_aca_magi_emr",
    "Sweeps retirement income across $25k-$135k for MA, CA, HI, or any US state to expose exact Effective Marginal Rates (federal + state + ACA subsidy phaseout + 400% FPL cliff spikes + Notice 2026-5 Bronze HSA rescue).",
    {
      year: z.number().int().default(2026),
      primaryAge: z.number().int().min(30).max(64).default(43),
      spouseAge: z.number().int().min(30).max(64).default(42),
      stateCode: z.string().length(2).default("MA"),
      planTier: z.enum(["bronze_hsa", "silver_csr", "gold"]).default("bronze_hsa"),
      useBronzeHsaDeduction: z.boolean().default(true),
      regime: z
        .enum(["enhanced_arp_ira", "statutory_400_fpl_cliff"])
        .default("statutory_400_fpl_cliff"),
      ordinaryIncomeShare: z.number().min(0).max(1).default(0.5),
    },
    async (args) => {
      const sweep = sweepAcaMagiCurve({
        year: args.year,
        primaryAge: args.primaryAge,
        spouseAge: args.spouseAge,
        stateCode: args.stateCode.toUpperCase(),
        ordinaryIncomeShare: args.ordinaryIncomeShare,
        plan: {
          acaSubsidyRegime: args.regime,
          acaPlanTier: args.planTier,
          useBronzeHsaDeduction: args.useBronzeHsaDeduction,
          applyStateExchangeSubsidies: true,
          age21MonthlySilverBenchmarkRealCents: dollarsToCents(490),
          healthcareInflationRate: 0.05,
          acaAnnualOutOfPocketRealCents: dollarsToCents(5_000),
          medicareAnnualPerPersonRealCents: dollarsToCents(7_800),
          employerCoveredAnnualCostRealCents: dollarsToCents(4_800),
        },
      });

      const keyPoints = sweep.points
        .filter((_, idx) => idx % 2 === 0 || sweep.points[idx]!.hitSubsidyCliff)
        .map((p) => ({
          grossIncome: formatCents(p.grossIncomeCents),
          effectiveMagi: formatCents(p.effectiveMagiCents),
          fplPercent: `${p.fplPercent}%`,
          taxes: formatCents(p.federalTaxCents + p.stateTaxCents),
          netHealthcare: formatCents(p.totalHealthcareCents),
          acaSubsidy: formatCents(p.acaSubsidyCents + p.stateWrapSubsidyCents),
          emrPercent: `${(p.effectiveMarginalRateTotal * 100).toFixed(1)}%`,
          hitCliff: p.hitSubsidyCliff,
        }));

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                state: `${sweep.stateName} (${sweep.stateCode})`,
                acaAgeCurveType: sweep.acaAgeCurveType,
                conformsToFederalHsa: sweep.conformsToFederalHsa,
                fpl2Person: formatCents(sweep.fplCents),
                cliffMagi: formatCents(sweep.cliffMagiCents),
                safeBufferTargetMagi: formatCents(sweep.safeBufferTargetMagiCents),
                bronzeHsaDeductionMax: formatCents(sweep.bronzeHsaDeductionMaxCents),
                stateNote: sweep.stateAcaSubsidyNote,
                sampleCurve: keyPoints,
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  server.tool(
    "evaluate_residency_risk",
    "Evaluates multi-state domicile & snowbirding risks (MA $2M estate tax & no 30-day exception, CA HSA non-conformity & 100% double step-up, HI <180d 18.5% TAT vs >200d statutory residency, Kaiser/BlueCard portability, and Medicare Advantage 6-mo trap).",
    {
      domicileStateCode: z.string().length(2).default("MA"),
      snowbirdStateCode: z.string().length(2).optional(),
      snowbirdDays: z.number().int().min(0).max(365).default(120),
      snowbirdMonthlyHousingDollars: z.number().nonnegative().default(5000),
      snowbirdHousingMode: z
        .enum(["seasonal_rental", "owned_secondary", "long_term_lease", "rv_nomad"])
        .default("seasonal_rental"),
      projectedNetWorthDollars: z.number().nonnegative().default(3_000_000),
      hsaBalanceDollars: z.number().nonnegative().default(80_000),
    },
    async (args) => {
      const result = evaluateResidencyAndSnowbirdRisk({
        domicileStateCode: args.domicileStateCode.toUpperCase(),
        seasonalStays:
          args.snowbirdStateCode && args.snowbirdDays > 0
            ? [
                {
                  id: "mcp-stay",
                  stateCode: args.snowbirdStateCode.toUpperCase(),
                  plannedDays: args.snowbirdDays,
                  housingMode: args.snowbirdHousingMode,
                  maintainsPermanentPlaceOfAbode: args.snowbirdHousingMode === "owned_secondary",
                  monthlyHousingCostRealCents: dollarsToCents(args.snowbirdMonthlyHousingDollars),
                  annualTravelCostRealCents: dollarsToCents(3_000),
                  applyShortStayLodgingTax: true,
                },
              ]
            : [],
        projectedNetWorthCents: dollarsToCents(args.projectedNetWorthDollars),
        hsaBalanceCents: dollarsToCents(args.hsaBalanceDollars),
        annualHsaContributionCents: dollarsToCents(8_750),
        isPreMedicare: true,
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                domicile: `${result.domicileStateName} (${result.domicileStateCode}) — ${result.domicileDays} days`,
                awayDays: result.totalAwayDays,
                estateTaxExposure: result.estateTaxExposureFlag,
                stateEstateExemption:
                  result.estimatedStateEstateExemptionCents != null
                    ? formatCents(result.estimatedStateEstateExemptionCents)
                    : "None",
                hsaStateNonConformityAnnualDrag: formatCents(
                  result.hsaStateNonConformityAnnualDragCents,
                ),
                totalSnowbirdAnnualCost: formatCents(result.totalSnowbirdAnnualCostCents),
                stayBreakdowns: result.stayBreakdowns.map((b) => ({
                  state: b.stateCode,
                  days: b.plannedDays,
                  baseHousing: formatCents(b.baseHousingCents),
                  shortStayLodgingTax: formatCents(b.shortStayLodgingTaxCents),
                  travel: formatCents(b.travelCents),
                  total: formatCents(b.totalAnnualSnowbirdCostCents),
                })),
                findings: result.findings.map((f) => ({
                  severity: f.severity,
                  code: f.code,
                  title: f.title,
                  detail: f.detail,
                  estimatedAnnualImpact:
                    f.estimatedAnnualImpactCents != null
                      ? formatCents(f.estimatedAnnualImpactCents)
                      : undefined,
                })),
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  server.tool(
    "run_historical_stress_test",
    "Runs rolling 1928–2025 US historical sequence-of-returns cohorts (1929 Depression, 1966 Stagflation, 2000 Dot-Com, 2022 Dual Shock) plus seeded 3-year block-bootstrap Monte Carlo (P10/P50/P90) with optional Bond Tent rising equity glidepath.",
    {
      portfolioDollars: z.number().positive(),
      annualSpendingDollars: z.number().positive(),
      horizonYears: z.number().int().min(10).max(65).default(50),
      equityWeight: z.number().min(0.2).max(1.0).default(0.8),
      useBondTent: z.boolean().default(false),
      bondTentStartEquity: z.number().min(0.3).max(0.8).default(0.6),
      bondTentRampYears: z.number().int().min(3).max(20).default(10),
      socialSecurityAnnualDollars: z.number().nonnegative().default(0),
      socialSecurityStartYearOffset: z.number().int().min(0).max(40).default(25),
      iterations: z.number().int().min(100).max(2000).default(500),
      seed: z.number().int().default(20260401),
    },
    async (args) => {
      const supplementalCashFlows =
        args.socialSecurityAnnualDollars > 0
          ? [
              {
                startYearOffset: args.socialSecurityStartYearOffset,
                annualRealAmountCents: dollarsToCents(args.socialSecurityAnnualDollars),
              },
            ]
          : [];

      const common = {
        initialPortfolioRealCents: dollarsToCents(args.portfolioDollars),
        annualSpendingRealCents: dollarsToCents(args.annualSpendingDollars),
        horizonYears: args.horizonYears,
        equityWeight: args.equityWeight,
        bondTent: args.useBondTent
          ? {
              startEquityWeight: args.bondTentStartEquity,
              endEquityWeight: args.equityWeight,
              rampYears: args.bondTentRampYears,
            }
          : undefined,
        supplementalCashFlows,
      };

      const hist = runHistoricalStressTest(common);
      const mc = runBlockBootstrapMonteCarlo({
        ...common,
        iterations: args.iterations,
        seed: args.seed,
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                initialWithdrawalRatePercent: +(hist.initialWithdrawalRate * 100).toFixed(2),
                historicalAllCohortsSuccessPercent: +(hist.historicalSuccessRate * 100).toFixed(1),
                historicalUnwrappedSuccessPercent: +(hist.unwrappedSuccessRate * 100).toFixed(1),
                fullUnwrappedCohortsTested: hist.fullUnwrappedCohortsTested,
                monteCarloSuccessPercent: +(mc.successRate * 100).toFixed(1),
                monteCarloIterations: mc.iterations,
                monteCarloEndingReal: {
                  p10: formatCents(mc.p10EndingRealCents),
                  p50: formatCents(mc.p50EndingRealCents),
                  p90: formatCents(mc.p90EndingRealCents),
                },
                worstCohort: {
                  startYear: hist.worstCohort.startYear,
                  label: hist.worstCohort.label,
                  succeeded: hist.worstCohort.succeeded,
                  failureYearOffset: hist.worstCohort.failureYearOffset,
                  endingReal: formatCents(hist.worstCohort.endingPortfolioRealCents),
                },
                keyNamedCohorts: hist.keyNamedCohorts.map((c) => ({
                  startYear: c.startYear,
                  label: c.label,
                  succeeded: c.succeeded,
                  failureYearOffset: c.failureYearOffset,
                  endingReal: formatCents(c.endingPortfolioRealCents),
                  minReal: formatCents(c.minPortfolioRealCents),
                  wrappedBeyond2025: c.wrappedBeyond2025,
                })),
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  server.tool(
    "compute_guardrail_bands",
    "Computes post-retirement Risk-Based Guardrails (monthly retirement paycheck, Upper Prosperity raise portfolio trigger, Lower Preservation cut portfolio trigger, downside buffer %) plus ERN CAPE-Adjusted SWR and Bogleheads VPW benchmarks.",
    {
      portfolioDollars: z.number().positive(),
      annualSpendingDollars: z.number().positive(),
      horizonYears: z.number().int().min(10).max(65).default(50),
      equityWeight: z.number().min(0.2).max(1.0).default(0.8),
      currentCapeRatio: z.number().min(10).max(60).default(35),
      socialSecurityAnnualDollars: z.number().nonnegative().default(0),
      socialSecurityStartYearOffset: z.number().int().min(0).max(40).default(25),
    },
    async (args) => {
      const g = computeRiskBasedGuardrails({
        initialPortfolioRealCents: dollarsToCents(args.portfolioDollars),
        annualSpendingRealCents: dollarsToCents(args.annualSpendingDollars),
        horizonYears: args.horizonYears,
        equityWeight: args.equityWeight,
        currentCapeRatio: args.currentCapeRatio,
        supplementalCashFlows:
          args.socialSecurityAnnualDollars > 0
            ? [
                {
                  startYearOffset: args.socialSecurityStartYearOffset,
                  annualRealAmountCents: dollarsToCents(args.socialSecurityAnnualDollars),
                },
              ]
            : [],
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                status: g.status,
                currentSuccessPercent: +(g.currentSuccessRate * 100).toFixed(1),
                currentWithdrawalRatePercent: +(g.currentWithdrawalRate * 100).toFixed(2),
                currentMonthlyPaycheckReal: formatCents(g.currentMonthlyPaycheckRealCents),
                upperProsperityTrigger: {
                  portfolioBalance: formatCents(g.upperGuardrailPortfolioRealCents),
                  upsideNeededPercent: +(g.upsideToRaisePct * 100).toFixed(1),
                  newMonthlyPaycheck: formatCents(g.upperRaiseMonthlyPaycheckRealCents),
                },
                lowerPreservationTrigger: {
                  portfolioBalance: formatCents(g.lowerGuardrailPortfolioRealCents),
                  downsideBufferPercent: +(g.downsideBufferPct * 100).toFixed(1),
                  newMonthlyPaycheck: formatCents(g.lowerCutMonthlyPaycheckRealCents),
                },
                benchmarks: {
                  ernCapeAdjustedSwrPercent: +(g.capeAdjustedSwr * 100).toFixed(2),
                  ernCapeAnnualSpending: formatCents(g.capeAdjustedAnnualSpendingRealCents),
                  bogleheadsVpwPercent: +(g.vpwRate * 100).toFixed(2),
                  bogleheadsVpwAnnualSpending: formatCents(g.vpwAnnualSpendingRealCents),
                },
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  server.tool(
    "optimize_roth_conversion_ladder",
    "Models an early-40s Roth 5-Year Conversion Ladder (IRC § 408A Jan 1 clock + 5-year bridge runway cash required) alongside an IRS Notice 2022-6 § 72(t) SEPP comparison (RMD & Fixed Amortization).",
    {
      startYear: z.number().int().default(2030),
      startingAge: z.number().int().min(30).max(58).default(43),
      traditionalBalanceDollars: z.number().positive(),
      existingRothContributionsDollars: z.number().nonnegative().default(120_000),
      existingRothTotalDollars: z.number().nonnegative().default(250_000),
      annualConversionTargetDollars: z.number().positive().default(65_000),
      annualSpendingNeedDollars: z.number().positive().default(95_000),
      expectedRealReturn: z.number().min(0).max(0.12).default(0.045),
      federalMidTermAfr: z.number().min(0.01).max(0.1).default(0.042),
    },
    async (args) => {
      const ladder = simulateRothConversionLadder({
        startYear: args.startYear,
        startingAge: args.startingAge,
        traditionalBalanceCents: dollarsToCents(args.traditionalBalanceDollars),
        existingRothContributionsCents: dollarsToCents(args.existingRothContributionsDollars),
        existingRothTotalCents: dollarsToCents(args.existingRothTotalDollars),
        annualConversionTargetCents: dollarsToCents(args.annualConversionTargetDollars),
        annualSpendingNeedRealCents: dollarsToCents(args.annualSpendingNeedDollars),
        expectedRealReturn: args.expectedRealReturn,
      });

      const sepp = calculateSepp72t({
        iraBalanceCents: dollarsToCents(args.traditionalBalanceDollars),
        ownerAge: args.startingAge,
        federalMidTermRate: args.federalMidTermAfr,
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                rothLadder: {
                  startYear: ladder.startYear,
                  firstUnlockedYear: ladder.firstUnlockedYear,
                  fiveYearBridgeCashNeeded: formatCents(ladder.fiveYearBridgeCashNeededCents),
                  totalConvertedBefore60: formatCents(ladder.totalConvertedCents),
                  first10Years: ladder.schedule.slice(0, 10).map((r) => ({
                    year: r.year,
                    age: r.ownerAge,
                    convert: formatCents(r.conversionAmountCents),
                    unlocksJan1: r.seasonedPenaltyFreeYear,
                    unlockedThisYear: formatCents(r.unlockedConversionThisYearCents),
                    cumulativePenaltyFreeAccessible: formatCents(
                      r.cumulativePenaltyFreeAccessibleCents,
                    ),
                  })),
                },
                sepp72tAlternative: {
                  singleLifeExpectancyFactor: sepp.singleLifeExpectancyFactor,
                  notice2022_6MaxRatePercent: +(sepp.maxPermittedInterestRate * 100).toFixed(2),
                  minimumLockInYears: sepp.minimumLockInYears,
                  rmdMethodAnnual: formatCents(sepp.rmdMethodAnnualCents),
                  fixedAmortizationAnnual: formatCents(sepp.fixedAmortizationAnnualCents),
                  fixedAmortizationMonthly: formatCents(sepp.fixedAmortizationMonthlyCents),
                },
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  server.tool(
    "optimize_social_security_claiming",
    "Computes exact SSA 35-year AIME & 2026/2027 bend-point PIA accounting for early-40s zero-earning years, applies optional 2026 Trustees 78% OASI solvency haircut, and evaluates the full 9x9 couple claiming matrix (62–70) for lifetime NPV & survivor floor.",
    {
      primaryBirthYear: z.number().int().default(1986),
      primaryWorkingYears: z.number().int().min(10).max(40).default(19),
      primaryAvgFicaSalaryDollars: z.number().positive().default(165_000),
      primaryLifeExpectancyAge: z.number().int().min(70).max(105).default(92),
      spouseBirthYear: z.number().int().default(1987),
      spouseWorkingYears: z.number().int().min(10).max(40).default(18),
      spouseAvgFicaSalaryDollars: z.number().positive().default(140_000),
      spouseLifeExpectancyAge: z.number().int().min(70).max(105).default(94),
      solvencyMultiplier: z.number().min(0.5).max(1.0).default(1.0),
      bendPointYear: z.union([z.literal(2026), z.literal(2027)]).default(2026),
    },
    async (args) => {
      const pPia = estimateEarlyFireSocialSecurityPia({
        workingYears: args.primaryWorkingYears,
        averageRealAnnualFicaEarningsCents: dollarsToCents(args.primaryAvgFicaSalaryDollars),
        bendPointYear: args.bendPointYear,
        solvencyMultiplier: 1.0,
      });
      const sPia = estimateEarlyFireSocialSecurityPia({
        workingYears: args.spouseWorkingYears,
        averageRealAnnualFicaEarningsCents: dollarsToCents(args.spouseAvgFicaSalaryDollars),
        bendPointYear: args.bendPointYear,
        solvencyMultiplier: 1.0,
      });

      const opt = optimizeCoupleSocialSecurity({
        primaryBirthYear: args.primaryBirthYear,
        primaryLifeExpectancyAge: args.primaryLifeExpectancyAge,
        primaryMonthlyPiaCents: pPia.monthlyPiaFullCents,
        spouseBirthYear: args.spouseBirthYear,
        spouseLifeExpectancyAge: args.spouseLifeExpectancyAge,
        spouseMonthlyPiaCents: sPia.monthlyPiaFullCents,
        solvencyMultiplier: args.solvencyMultiplier,
      });

      const fmtCell = (c: typeof opt.optimalByNpv) => ({
        claimAges: `${c.primaryClaimAge} / ${c.spouseClaimAge}`,
        primaryMonthly: formatCents(c.primaryMonthlyBenefitCents),
        spouseMonthly: formatCents(c.spouseMonthlyBenefitCents),
        survivorMonthlyFloor: formatCents(c.survivorMonthlyBenefitCents),
        lifetimeRealNpv: formatCents(c.lifetimeRealNpvCents),
        lifetimeRealUndiscounted: formatCents(c.lifetimeRealUndiscountedCents),
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                solvencyMultiplierPercent: +(args.solvencyMultiplier * 100).toFixed(0),
                primaryAimeAnalysis: {
                  coveredYears: pPia.coveredYearsCount,
                  zeroYearsIn35YrWindow: pPia.zeroYearsIn35YrAverage,
                  aimeMonthly: formatCents(pPia.aimeCents),
                  monthlyPiaFull: formatCents(pPia.monthlyPiaFullCents),
                  pctOfMax35YrPia: `${(pPia.pctOfMax35YrPia * 100).toFixed(1)}%`,
                },
                spouseAimeAnalysis: {
                  coveredYears: sPia.coveredYearsCount,
                  zeroYearsIn35YrWindow: sPia.zeroYearsIn35YrAverage,
                  aimeMonthly: formatCents(sPia.aimeCents),
                  monthlyPiaFull: formatCents(sPia.monthlyPiaFullCents),
                  pctOfMax35YrPia: `${(sPia.pctOfMax35YrPia * 100).toFixed(1)}%`,
                },
                strategies: {
                  optimalByNpv: fmtCell(opt.optimalByNpv),
                  optimalBySurvivorFloor: fmtCell(opt.optimalBySurvivorFloor),
                  split62And70: fmtCell(opt.split62And70),
                  bothAt62: fmtCell(opt.bothAt62),
                  bothAt67: fmtCell(opt.bothAt67),
                  bothAt70: fmtCell(opt.bothAt70),
                },
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  return server;
}

async function main() {
  const server = createDefireMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("DeFire MCP server error:", err);
  process.exit(1);
});
