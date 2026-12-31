import {
  dollarsToCents,
  type Account,
  type Household,
  type Mortgage,
  type Scenario,
} from "@defire/domain";
import {
  getActiveWorkspaceData,
  upsertAccounts,
  upsertHousehold,
  upsertMortgages,
  upsertScenarios,
  type WorkspaceData,
} from "./repository.js";

/**
 * SYNTHETIC PLACEHOLDER DATA ONLY — NEVER COMMIT REAL PERSONAL FINANCIAL DATA.
 * Models an illustrative US married couple in their late 30s aiming for early-40s FIRE.
 */
export function buildDemoWorkspaceData(): WorkspaceData {
  const householdId = "hh-demo-couple";

  const household: Household = {
    id: householdId,
    name: "Demo Early-40s FIRE Household (Synthetic)",
    primary: {
      role: "primary",
      name: "Spouse A",
      birthYear: 1988, // 38 in 2026
      targetRetirementAge: 42, // Retires 2030
      lifeExpectancyAge: 91,
      annualEarnedIncomeCents: dollarsToCents(210_000),
      annualIncomeGrowthRate: 0.03,
      socialSecurityMonthlyFraCents: dollarsToCents(2_700),
      socialSecurityClaimAge: 67,
    },
    spouse: {
      role: "spouse",
      name: "Spouse B",
      birthYear: 1989, // 37 in 2026
      targetRetirementAge: 41, // Retires 2030
      lifeExpectancyAge: 95,
      annualEarnedIncomeCents: dollarsToCents(155_000),
      annualIncomeGrowthRate: 0.03,
      socialSecurityMonthlyFraCents: dollarsToCents(2_300),
      socialSecurityClaimAge: 67,
    },
    baseAnnualLivingExpensesRealCents: dollarsToCents(76_000),
    endOfLife: {
      survivorSpendingMultiplier: 0.75,
      ltcAnnualCostRealCents: dollarsToCents(95_000),
      ltcYearsPerSpouse: 2,
      targetLegacyRealCents: dollarsToCents(500_000),
    },
  };

  const accounts: Account[] = [
    {
      id: "demo-hysa",
      householdId,
      name: "Joint HYSA Cash Tent",
      institution: "Ally (Demo)",
      owner: "joint",
      type: "hysa",
      taxBucket: "cash",
      balanceCents: dollarsToCents(135_000),
      annualContributionCents: dollarsToCents(12_000),
      employerMatchCents: 0,
      expectedAnnualReturn: 0.035,
      externalSource: "manual",
    },
    {
      id: "demo-brokerage",
      householdId,
      name: "Joint Taxable Brokerage",
      institution: "Vanguard (Demo)",
      owner: "joint",
      type: "taxable_brokerage",
      taxBucket: "taxable",
      balanceCents: dollarsToCents(680_000),
      costBasisCents: dollarsToCents(440_000),
      annualContributionCents: dollarsToCents(52_000),
      employerMatchCents: 0,
      expectedAnnualReturn: 0.07,
      externalSource: "manual",
    },
    {
      id: "demo-401k-a",
      householdId,
      name: "Spouse A 401(k)",
      institution: "Fidelity (Demo)",
      owner: "primary",
      type: "traditional_401k",
      taxBucket: "tax_deferred",
      balanceCents: dollarsToCents(420_000),
      annualContributionCents: dollarsToCents(23_500),
      employerMatchCents: dollarsToCents(9_000),
      expectedAnnualReturn: 0.07,
      externalSource: "manual",
    },
    {
      id: "demo-401k-b",
      householdId,
      name: "Spouse B 401(k)",
      institution: "Fidelity (Demo)",
      owner: "spouse",
      type: "traditional_401k",
      taxBucket: "tax_deferred",
      balanceCents: dollarsToCents(310_000),
      annualContributionCents: dollarsToCents(23_500),
      employerMatchCents: dollarsToCents(6_000),
      expectedAnnualReturn: 0.07,
      externalSource: "manual",
    },
    {
      id: "demo-roth",
      householdId,
      name: "Combined Roth IRAs",
      institution: "Vanguard (Demo)",
      owner: "joint",
      type: "roth_ira",
      taxBucket: "tax_free",
      balanceCents: dollarsToCents(240_000),
      annualContributionCents: dollarsToCents(14_000),
      employerMatchCents: 0,
      expectedAnnualReturn: 0.075,
      externalSource: "manual",
    },
    {
      id: "demo-hsa",
      householdId,
      name: "Family HSA (Receipt Vault)",
      institution: "Fidelity (Demo)",
      owner: "joint",
      type: "hsa",
      taxBucket: "hsa",
      balanceCents: dollarsToCents(72_000),
      hsaReceiptVaultCents: dollarsToCents(24_000),
      annualContributionCents: dollarsToCents(8_550),
      employerMatchCents: 0,
      expectedAnnualReturn: 0.07,
      externalSource: "manual",
    },
  ];

  const mortgages: Mortgage[] = [
    {
      id: "demo-mortgage-1",
      householdId,
      name: "Primary Residence Mortgage (3.25%)",
      propertyName: "Primary Residence",
      propertyValueCents: dollarsToCents(900_000),
      remainingBalanceCents: dollarsToCents(420_000),
      annualInterestRate: 0.0325,
      remainingTermMonths: 264,
      monthlyPrincipalAndInterestCents: dollarsToCents(2_240),
      annualEscrowAndCarryingCents: dollarsToCents(11_500),
      payoffStrategy: { type: "keep_schedule" },
    },
  ];

  const baseHealthcare = {
    acaSubsidyRegime: "statutory_400_fpl_cliff" as const,
    age21MonthlySilverBenchmarkRealCents: dollarsToCents(430),
    healthcareInflationRate: 0.05,
    acaAnnualOutOfPocketRealCents: dollarsToCents(5_000),
    medicareAnnualPerPersonRealCents: dollarsToCents(7_200),
    employerCoveredAnnualCostRealCents: dollarsToCents(4_800),
  };

  const scenarios: Scenario[] = [
    {
      id: "sc-baseline-ca",
      householdId,
      name: "Baseline: Retire at 42 in CA (Keep Mortgage)",
      description: "Stay in California, keep 3.25% mortgage schedule, conservative 400% FPL ACA cliff.",
      isBaseline: true,
      generalInflationRate: 0.025,
      residencyTimeline: [
        { id: "r-ca", stateCode: "CA", startYear: 2026, relocationCostRealCents: 0 },
      ],
      healthcare: baseHealthcare,
      spendingPhases: [
        {
          id: "ph-gogo",
          name: "Go-Go Early Retirement",
          startAgePrimary: 42,
          endAgePrimary: 59,
          expenseMultiplier: 1.05,
          extraAnnualRealCents: dollarsToCents(8_000),
        },
        {
          id: "ph-slowgo",
          name: "Slow-Go Retirement",
          startAgePrimary: 60,
          endAgePrimary: 79,
          expenseMultiplier: 0.92,
          extraAnnualRealCents: 0,
        },
      ],
      lifeEvents: [],
      withdrawalStrategy: "aca_magi_aware",
      rothConversionTargetFplRatio: 3.8,
    },
    {
      id: "sc-move-wa-payoff",
      householdId,
      name: "Retire at 42 + Move to WA + Pay Off Mortgage",
      description:
        "Relocate from CA to WA at retirement and pay off the mortgage to slash retirement MAGI and protect ACA subsidies.",
      isBaseline: false,
      generalInflationRate: 0.025,
      residencyTimeline: [
        { id: "r-ca-pre", stateCode: "CA", startYear: 2026, endYear: 2029, relocationCostRealCents: 0 },
        {
          id: "r-wa-fire",
          stateCode: "WA",
          startYear: 2030,
          relocationCostRealCents: dollarsToCents(20_000),
        },
      ],
      healthcare: baseHealthcare,
      mortgagePayoffOverride: { type: "payoff_at_retirement", fundingSource: "cash_then_taxable" },
      spendingPhases: [
        {
          id: "ph-gogo-wa",
          name: "Go-Go Early Retirement",
          startAgePrimary: 42,
          endAgePrimary: 59,
          expenseMultiplier: 1.05,
          extraAnnualRealCents: dollarsToCents(8_000),
        },
      ],
      lifeEvents: [],
      withdrawalStrategy: "aca_magi_aware",
      rothConversionTargetFplRatio: 3.8,
    },
    {
      id: "sc-retire-44-travel",
      householdId,
      name: "Retire at 44 + Big Travel Decade (Enhanced ACA)",
      description:
        "Work 2 extra years to age 44, fund $18k/yr extra travel for 10 years, modeled under 8.5% ACA cap.",
      isBaseline: false,
      primaryRetirementAgeOverride: 44,
      spouseRetirementAgeOverride: 43,
      generalInflationRate: 0.025,
      residencyTimeline: [
        { id: "r-ca-44", stateCode: "CA", startYear: 2026, endYear: 2031, relocationCostRealCents: 0 },
        {
          id: "r-co-fire",
          stateCode: "CO",
          startYear: 2032,
          relocationCostRealCents: dollarsToCents(18_000),
        },
      ],
      healthcare: { ...baseHealthcare, acaSubsidyRegime: "enhanced_arp_ira" },
      spendingPhases: [
        {
          id: "ph-travel",
          name: "Travel Decade",
          startAgePrimary: 44,
          endAgePrimary: 54,
          expenseMultiplier: 1.0,
          extraAnnualRealCents: dollarsToCents(18_000),
        },
      ],
      lifeEvents: [],
      withdrawalStrategy: "aca_magi_aware",
      rothConversionTargetFplRatio: 3.8,
    },
    {
      id: "sc-coast-tx",
      householdId,
      name: "CoastFIRE at 40 + Part-Time Consulting + Move to TX",
      description:
        "Step down at 40 with $45k/yr part-time consulting for 5 years and relocate to Texas (0% state tax).",
      isBaseline: false,
      primaryRetirementAgeOverride: 40,
      spouseRetirementAgeOverride: 39,
      generalInflationRate: 0.025,
      residencyTimeline: [
        { id: "r-ca-coast", stateCode: "CA", startYear: 2026, endYear: 2027, relocationCostRealCents: 0 },
        {
          id: "r-tx-coast",
          stateCode: "TX",
          startYear: 2028,
          relocationCostRealCents: dollarsToCents(18_000),
        },
      ],
      healthcare: baseHealthcare,
      spendingPhases: [],
      lifeEvents: [
        {
          id: "ev-consulting",
          name: "Part-Time Consulting (CoastFIRE)",
          year: 2028,
          durationYears: 5,
          annualRealAmountCents: dollarsToCents(45_000),
          taxableAsOrdinaryIncome: true,
        },
      ],
      withdrawalStrategy: "aca_magi_aware",
      rothConversionTargetFplRatio: 3.8,
    },
  ];

  return { household, accounts, mortgages, scenarios };
}

export async function seedDemoWorkspace(dbUrl?: string): Promise<WorkspaceData> {
  const data = buildDemoWorkspaceData();
  await upsertHousehold(data.household, dbUrl);
  await upsertAccounts(data.accounts, dbUrl);
  await upsertMortgages(data.mortgages, dbUrl);
  await upsertScenarios(data.scenarios, dbUrl);
  return data;
}

export async function getOrSeedWorkspaceData(dbUrl?: string): Promise<WorkspaceData> {
  const existing = await getActiveWorkspaceData(dbUrl);
  if (existing) return existing;
  return seedDemoWorkspace(dbUrl);
}
