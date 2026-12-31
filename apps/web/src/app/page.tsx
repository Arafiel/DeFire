import { getOrSeedWorkspaceData } from "@defire/db";
import { dollarsToCents, formatCents } from "@defire/domain";
import {
  analyzeMortgagePayoffStrategies,
  compareScenarios,
  evaluateResidencyAndSnowbirdRisk,
  sweepAcaMagiCurve,
} from "@defire/engine";
import { RetirementWorkbench } from "../components/RetirementWorkbench";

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
    />
  );
}
