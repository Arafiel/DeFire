import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { getOrSeedWorkspaceData } from "@defire/db";
import { dollarsToCents, formatCents, type Scenario } from "@defire/domain";
import {
  analyzeMortgagePayoffStrategies,
  compareScenarios,
  estimateAnnualHealthcare,
  runFireProjection,
} from "@defire/engine";

export function createDefireMcpServer(): McpServer {
  const server = new McpServer({
    name: "defire",
    version: "0.1.0",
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
    "Lists all saved FIRE scenarios (retirement ages, residency state timelines, mortgage payoff strategies, ACA regimes).",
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
        states: s.residencyTimeline.map((r) => `${r.stateCode} (${r.startYear}+)`),
        acaRegime: s.healthcare.acaSubsidyRegime,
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
        },
        residencyTimeline: args.moveToStateAtRetirement
          ? [
              {
                id: "ephemeral-pre",
                stateCode: base.residencyTimeline[0]?.stateCode ?? "CA",
                startYear: args.startYear,
                endYear: retireYear - 1,
                relocationCostRealCents: 0,
              },
              {
                id: "ephemeral-post",
                stateCode: args.moveToStateAtRetirement.toUpperCase(),
                startYear: retireYear,
                relocationCostRealCents: dollarsToCents(18_000),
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

      const milestoneAges = new Set([primaryRetAge, 50, 60, 65, 75, 85, data.household.primary.lifeExpectancyAge]);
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
                  portfolioAtRetirementReal: formatCents(result.summary.portfolioAtRetirementRealCents),
                  terminalPortfolioReal: formatCents(result.summary.terminalPortfolioRealCents),
                  terminalNetWorthReal: formatCents(result.summary.terminalNetWorthRealCents),
                  lifetimeFederalTaxReal: formatCents(result.summary.lifetimeFederalTaxRealCents),
                  lifetimeStateTaxReal: formatCents(result.summary.lifetimeStateTaxRealCents),
                  lifetimeNetHealthcareReal: formatCents(result.summary.lifetimeNetHealthcareRealCents),
                  lifetimeAcaSubsidiesReal: formatCents(result.summary.lifetimeAcaSubsidiesRealCents),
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
    "Estimates annual US ACA Marketplace premiums, MAGI subsidies, 400% FPL cliff impact, or age-65 Medicare + IRMAA costs for a couple.",
    {
      primaryAge: z.number().int().min(25).max(100),
      spouseAge: z.number().int().min(25).max(100),
      stateCode: z.string().length(2),
      magiDollars: z.number().nonnegative(),
      regime: z.enum(["enhanced_arp_ira", "statutory_400_fpl_cliff"]).default("statutory_400_fpl_cliff"),
    },
    async (args) => {
      const out = estimateAnnualHealthcare({
        year: 2026,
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
          age21MonthlySilverBenchmarkRealCents: dollarsToCents(430),
          healthcareInflationRate: 0.05,
          acaAnnualOutOfPocketRealCents: dollarsToCents(5_000),
          medicareAnnualPerPersonRealCents: dollarsToCents(7_200),
          employerCoveredAnnualCostRealCents: dollarsToCents(4_800),
        },
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                stateCode: out.stateCode,
                ages: `${out.primaryAge} & ${out.spouseAge}`,
                regime: out.regime,
                magi: formatCents(out.magiCents),
                fpl2Person: formatCents(out.fplCents),
                fplPercent: `${out.fplPercent}%`,
                hitSubsidyCliff: out.hitSubsidyCliff,
                grossAcaPremium: formatCents(out.grossAcaPremiumCents),
                acaSubsidy: formatCents(out.acaSubsidyCents),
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
