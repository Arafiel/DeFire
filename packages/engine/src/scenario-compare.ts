import type { Account, Cents, Household, Mortgage, ProjectionSummary, Scenario } from "@defire/domain";
import { runFireProjection } from "./projection.js";

export interface ScenarioComparisonEntry {
  summary: ProjectionSummary;
  deltaTerminalNetWorthRealVsBaselineCents: Cents;
  deltaLifetimeTaxesRealVsBaselineCents: Cents;
  deltaLifetimeHealthcareRealVsBaselineCents: Cents;
  deltaLifetimeAcaSubsidiesRealVsBaselineCents: Cents;
}

export interface ScenarioComparisonResult {
  baselineScenarioId: string;
  entries: ScenarioComparisonEntry[];
}

export function compareScenarios(params: {
  household: Household;
  accounts: Account[];
  mortgages: Mortgage[];
  scenarios: Scenario[];
  startYear: number;
}): ScenarioComparisonResult {
  const results = params.scenarios.map((scenario) =>
    runFireProjection({
      household: params.household,
      accounts: params.accounts,
      mortgages: params.mortgages,
      scenario,
      startYear: params.startYear,
    }),
  );

  const baseline =
    results.find((r, idx) => params.scenarios[idx]?.isBaseline) ?? results[0];

  if (!baseline) {
    return { baselineScenarioId: "", entries: [] };
  }

  const baseTaxes =
    baseline.summary.lifetimeFederalTaxRealCents + baseline.summary.lifetimeStateTaxRealCents;

  return {
    baselineScenarioId: baseline.summary.scenarioId,
    entries: results.map((r) => {
      const taxes = r.summary.lifetimeFederalTaxRealCents + r.summary.lifetimeStateTaxRealCents;
      return {
        summary: r.summary,
        deltaTerminalNetWorthRealVsBaselineCents:
          r.summary.terminalNetWorthRealCents - baseline.summary.terminalNetWorthRealCents,
        deltaLifetimeTaxesRealVsBaselineCents: taxes - baseTaxes,
        deltaLifetimeHealthcareRealVsBaselineCents:
          r.summary.lifetimeNetHealthcareRealCents -
          baseline.summary.lifetimeNetHealthcareRealCents,
        deltaLifetimeAcaSubsidiesRealVsBaselineCents:
          r.summary.lifetimeAcaSubsidiesRealCents -
          baseline.summary.lifetimeAcaSubsidiesRealCents,
      };
    }),
  };
}
