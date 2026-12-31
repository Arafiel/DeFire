import { describe, expect, it } from "vitest";
import {
  dollarsToCents,
  type Account,
  type Household,
  type Mortgage,
  type Scenario,
} from "@defire/domain";
import { compareScenarios } from "../src/scenario-compare.js";
import { runFireProjection } from "../src/projection.js";

const testHousehold: Household = {
  id: "hh-test",
  name: "Test FIRE Couple",
  primary: {
    role: "primary",
    name: "Alex",
    birthYear: 1988, // 38 in 2026
    targetRetirementAge: 42, // Retires 2030
    lifeExpectancyAge: 90,
    annualEarnedIncomeCents: dollarsToCents(190_000),
    annualIncomeGrowthRate: 0.03,
    socialSecurityMonthlyFraCents: dollarsToCents(2_600),
    socialSecurityClaimAge: 67,
  },
  spouse: {
    role: "spouse",
    name: "Jordan",
    birthYear: 1989, // 37 in 2026
    targetRetirementAge: 41, // Retires 2030
    lifeExpectancyAge: 94, // Asymmetric longevity!
    annualEarnedIncomeCents: dollarsToCents(140_000),
    annualIncomeGrowthRate: 0.03,
    socialSecurityMonthlyFraCents: dollarsToCents(2_200),
    socialSecurityClaimAge: 67,
  },
  baseAnnualLivingExpensesRealCents: dollarsToCents(72_000),
  endOfLife: {
    survivorSpendingMultiplier: 0.75,
    ltcAnnualCostRealCents: dollarsToCents(90_000),
    ltcYearsPerSpouse: 2,
    targetLegacyRealCents: dollarsToCents(500_000),
  },
};

const testAccounts: Account[] = [
  {
    id: "acc-cash",
    householdId: "hh-test",
    name: "HYSA",
    institution: "Demo Bank",
    owner: "joint",
    type: "hysa",
    taxBucket: "cash",
    balanceCents: dollarsToCents(120_000),
    annualContributionCents: dollarsToCents(10_000),
    employerMatchCents: 0,
    expectedAnnualReturn: 0.035,
    externalSource: "manual",
  },
  {
    id: "acc-taxable",
    householdId: "hh-test",
    name: "Joint Brokerage",
    institution: "Vanguard",
    owner: "joint",
    type: "taxable_brokerage",
    taxBucket: "taxable",
    balanceCents: dollarsToCents(650_000),
    costBasisCents: dollarsToCents(420_000),
    annualContributionCents: dollarsToCents(45_000),
    employerMatchCents: 0,
    expectedAnnualReturn: 0.07,
    externalSource: "manual",
  },
  {
    id: "acc-401k",
    householdId: "hh-test",
    name: "Traditional 401k",
    institution: "Fidelity",
    owner: "primary",
    type: "traditional_401k",
    taxBucket: "tax_deferred",
    balanceCents: dollarsToCents(600_000),
    annualContributionCents: dollarsToCents(47_000),
    employerMatchCents: dollarsToCents(12_000),
    expectedAnnualReturn: 0.07,
    externalSource: "manual",
  },
  {
    id: "acc-roth",
    householdId: "hh-test",
    name: "Roth IRAs",
    institution: "Vanguard",
    owner: "joint",
    type: "roth_ira",
    taxBucket: "tax_free",
    balanceCents: dollarsToCents(220_000),
    annualContributionCents: dollarsToCents(14_000),
    employerMatchCents: 0,
    expectedAnnualReturn: 0.075,
    externalSource: "manual",
  },
  {
    id: "acc-hsa",
    householdId: "hh-test",
    name: "Family HSA",
    institution: "Fidelity",
    owner: "joint",
    type: "hsa",
    taxBucket: "hsa",
    balanceCents: dollarsToCents(65_000),
    hsaReceiptVaultCents: dollarsToCents(20_000),
    annualContributionCents: dollarsToCents(8_550),
    employerMatchCents: 0,
    expectedAnnualReturn: 0.07,
    externalSource: "manual",
  },
];

const testMortgages: Mortgage[] = [
  {
    id: "m-home",
    householdId: "hh-test",
    name: "Primary Home Loan",
    propertyName: "Primary Residence",
    propertyValueCents: dollarsToCents(850_000),
    remainingBalanceCents: dollarsToCents(380_000),
    annualInterestRate: 0.0325,
    remainingTermMonths: 252,
    monthlyPrincipalAndInterestCents: dollarsToCents(2_150),
    annualEscrowAndCarryingCents: dollarsToCents(11_000),
    payoffStrategy: { type: "keep_schedule" },
  },
];

const baseScenario: Scenario = {
  id: "sc-ca",
  householdId: "hh-test",
  name: "Stay in CA, Keep Mortgage",
  description: "Baseline in California",
  isBaseline: true,
  generalInflationRate: 0.025,
  residencyTimeline: [
    { id: "r1", stateCode: "CA", startYear: 2026, seasonalStays: [], relocationCostRealCents: 0 },
  ],
  healthcare: {
    acaSubsidyRegime: "statutory_400_fpl_cliff",
    acaPlanTier: "bronze_hsa",
    useBronzeHsaDeduction: true,
    applyStateExchangeSubsidies: true,
    age21MonthlySilverBenchmarkRealCents: dollarsToCents(490),
    healthcareInflationRate: 0.05,
    acaAnnualOutOfPocketRealCents: dollarsToCents(5_000),
    medicareAnnualPerPersonRealCents: dollarsToCents(7_800),
    employerCoveredAnnualCostRealCents: dollarsToCents(4_800),
  },
  spendingPhases: [],
  lifeEvents: [],
  withdrawalStrategy: "aca_magi_aware",
  rothConversionTargetFplRatio: 3.8,
};

describe("FIRE projection engine", () => {
  it("models multi-state relocation tax savings and asymmetric end-of-life survivor filing", () => {
    const moveToWaScenario: Scenario = {
      ...baseScenario,
      id: "sc-wa",
      name: "Move to WA at Retirement",
      isBaseline: false,
      residencyTimeline: [
        { id: "r1", stateCode: "CA", startYear: 2026, endYear: 2029, seasonalStays: [], relocationCostRealCents: 0 },
        { id: "r2", stateCode: "WA", startYear: 2030, seasonalStays: [], relocationCostRealCents: dollarsToCents(18_000) },
      ],
    };

    const caResult = runFireProjection({
      household: testHousehold,
      accounts: testAccounts,
      mortgages: testMortgages,
      scenario: baseScenario,
      startYear: 2026,
    });

    const waResult = runFireProjection({
      household: testHousehold,
      accounts: testAccounts,
      mortgages: testMortgages,
      scenario: moveToWaScenario,
      startYear: 2026,
    });

    // Moving to WA (0% ordinary income tax) should reduce lifetime state taxes substantially
    expect(waResult.summary.lifetimeStateTaxRealCents).toBeLessThan(
      caResult.summary.lifetimeStateTaxRealCents,
    );

    // Check end-of-life asymmetric survivor transition (primary dies in 2078, spouse lives to 2083)
    const yearBeforePrimaryDeath = caResult.years.find((y) => y.year === 2078);
    const survivorYear = caResult.years.find((y) => y.year === 2079);
    expect(yearBeforePrimaryDeath?.filingStatus).toBe("mfj");
    expect(survivorYear?.primaryAlive).toBe(false);
    expect(survivorYear?.spouseAlive).toBe(true);
    expect(survivorYear?.filingStatus).toBe("single");
    // Late-life LTC costs must be triggered in final years
    expect(yearBeforePrimaryDeath?.ltcCostCents).toBeGreaterThan(0);
  });

  it("compares multiple scenarios cleanly including mortgage payoff at retirement", () => {
    const payoffScenario: Scenario = {
      ...baseScenario,
      id: "sc-payoff",
      name: "Pay Off Mortgage at FIRE",
      isBaseline: false,
      mortgagePayoffOverride: { type: "payoff_at_retirement", fundingSource: "cash_then_taxable" },
    };

    const comparison = compareScenarios({
      household: testHousehold,
      accounts: testAccounts,
      mortgages: testMortgages,
      scenarios: [baseScenario, payoffScenario],
      startYear: 2026,
    });

    expect(comparison.baselineScenarioId).toBe("sc-ca");
    expect(comparison.entries).toHaveLength(2);
    const payoffSummary = comparison.entries[1]!.summary;
    expect(payoffSummary.mortgagePayoffYear).toBe(2030);
  });
});
