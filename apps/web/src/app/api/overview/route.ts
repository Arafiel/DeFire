import { NextResponse } from "next/server";
import { getOrSeedWorkspaceData } from "@defire/db";
import { analyzeMortgagePayoffStrategies, compareScenarios } from "@defire/engine";
import { createDefaultConnectorRegistry } from "@defire/ingestion";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = await getOrSeedWorkspaceData();
  const startYear = 2026;

  const comparison = compareScenarios({
    household: data.household,
    accounts: data.accounts,
    mortgages: data.mortgages,
    scenarios: data.scenarios,
    startYear,
  });

  const mortgageAnalysis = data.mortgages[0]
    ? analyzeMortgagePayoffStrategies({
        mortgage: data.mortgages[0],
        startYear,
        retirementYear: data.household.primary.birthYear + data.household.primary.targetRetirementAge,
      })
    : [];

  const connectors = createDefaultConnectorRegistry().map((c) => ({
    id: c.id,
    displayName: c.displayName,
    description: c.description,
    configured: c.isConfigured(),
  }));

  return NextResponse.json({
    household: data.household,
    accounts: data.accounts,
    mortgages: data.mortgages,
    comparison,
    mortgageAnalysis,
    connectors,
  });
}
