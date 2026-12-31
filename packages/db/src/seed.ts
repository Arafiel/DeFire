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
 * Models an illustrative US married couple in Massachusetts aiming for early-40s FIRE,
 * exploring staying in MA vs. relocating to CA before retirement and snowbirding to Hawaii.
 */
export function buildDemoWorkspaceData(): WorkspaceData {
  const householdId = "hh-demo-couple";

  const household: Household = {
    id: householdId,
    name: "Demo Early-40s FIRE Household — MA / CA / HI (Synthetic)",
    primary: {
      role: "primary",
      name: "Spouse A",
      birthYear: 1988, // 38 in 2026
      targetRetirementAge: 42, // Retires 2030
      lifeExpectancyAge: 91,
      annualEarnedIncomeCents: dollarsToCents(210_000),
      annualIncomeGrowthRate: 0.03,
      socialSecurityMonthlyFraCents: dollarsToCents(2_700),
      socialSecurityClaimAge: 70, // Higher earner delays to 70 for survivor benefit maximization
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
    baseAnnualLivingExpensesRealCents: dollarsToCents(78_000),
    endOfLife: {
      survivorSpendingMultiplier: 0.75,
      ltcAnnualCostRealCents: dollarsToCents(115_000), // CareScout 2026 semi-private median
      ltcYearsPerSpouse: 2,
      targetLegacyRealCents: dollarsToCents(500_000),
    },
  };

  const accounts: Account[] = [
    {
      id: "demo-hysa",
      householdId,
      name: "Joint HYSA Cash Tent",
      institution: "Demo Bank",
      owner: "joint",
      type: "hysa",
      taxBucket: "cash",
      balanceCents: dollarsToCents(145_000),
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
      balanceCents: dollarsToCents(720_000),
      costBasisCents: dollarsToCents(460_000),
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
      balanceCents: dollarsToCents(440_000),
      annualContributionCents: dollarsToCents(24_500),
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
      balanceCents: dollarsToCents(320_000),
      annualContributionCents: dollarsToCents(24_500),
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
      balanceCents: dollarsToCents(255_000),
      annualContributionCents: dollarsToCents(15_000),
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
      balanceCents: dollarsToCents(82_000),
      hsaReceiptVaultCents: dollarsToCents(26_000),
      annualContributionCents: dollarsToCents(8_750),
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
      propertyValueCents: dollarsToCents(950_000),
      remainingBalanceCents: dollarsToCents(420_000),
      annualInterestRate: 0.0325,
      remainingTermMonths: 264,
      monthlyPrincipalAndInterestCents: dollarsToCents(2_240),
      annualEscrowAndCarryingCents: dollarsToCents(12_000),
      payoffStrategy: { type: "keep_schedule" },
    },
  ];

  const baseHealthcare2026 = {
    acaSubsidyRegime: "statutory_400_fpl_cliff" as const,
    acaPlanTier: "bronze_hsa" as const,
    useBronzeHsaDeduction: true,
    applyStateExchangeSubsidies: true,
    age21MonthlySilverBenchmarkRealCents: dollarsToCents(490),
    healthcareInflationRate: 0.05,
    acaAnnualOutOfPocketRealCents: dollarsToCents(5_000),
    medicareAnnualPerPersonRealCents: dollarsToCents(7_800),
    employerCoveredAnnualCostRealCents: dollarsToCents(4_800),
  };

  const scenarios: Scenario[] = [
    {
      id: "sc-baseline-ma",
      householdId,
      name: "Baseline: Retire at 42 in MA (Keep Mortgage, Bronze+HSA)",
      description:
        "Stay domiciled in Massachusetts (5% flat, 2:1 ACA age curve, ConnectorCare, HSA conforms), keep 3.25% mortgage.",
      isBaseline: true,
      generalInflationRate: 0.025,
      residencyTimeline: [
        {
          id: "r-ma-base",
          stateCode: "MA",
          startYear: 2026,
          seasonalStays: [],
          relocationCostRealCents: 0,
        },
      ],
      healthcare: baseHealthcare2026,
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
      id: "sc-ma-hi-snowbird-payoff",
      householdId,
      name: "Stay in MA + Pay Off Mortgage at FIRE + Snowbird HI (185d TAT-Exempt)",
      description:
        "Eliminate mortgage P&I at retirement to protect ACA subsidies, and lease in Hawaii for 185 days/yr (TAT-exempt ≥180d & under 200d HI residency).",
      isBaseline: false,
      generalInflationRate: 0.025,
      residencyTimeline: [
        {
          id: "r-ma-pre",
          stateCode: "MA",
          startYear: 2026,
          endYear: 2029,
          seasonalStays: [],
          relocationCostRealCents: 0,
        },
        {
          id: "r-ma-hi-snow",
          stateCode: "MA",
          startYear: 2030,
          seasonalStays: [
            {
              id: "stay-hi-185",
              stateCode: "HI",
              plannedDays: 185,
              housingMode: "seasonal_rental",
              maintainsPermanentPlaceOfAbode: false,
              monthlyHousingCostRealCents: dollarsToCents(4_800),
              annualTravelCostRealCents: dollarsToCents(3_500),
              applyShortStayLodgingTax: true,
              notes: "185-day lease avoids ~18.5% HI TAT+GET while staying <=200 days",
            },
          ],
          relocationCostRealCents: 0,
        },
      ],
      healthcare: baseHealthcare2026,
      mortgagePayoffOverride: { type: "payoff_at_retirement", fundingSource: "cash_then_taxable" },
      spendingPhases: [
        {
          id: "ph-gogo-ma-hi",
          name: "Go-Go Snowbird Years",
          startAgePrimary: 42,
          endAgePrimary: 69,
          expenseMultiplier: 1.0,
          extraAnnualRealCents: 0,
        },
      ],
      lifeEvents: [],
      withdrawalStrategy: "aca_magi_aware",
      rothConversionTargetFplRatio: 3.8,
    },
    {
      id: "sc-move-ca-hi-snowbird",
      householdId,
      name: "Move MA → CA Pre-FIRE (2028) + Snowbird HI (120d w/ TAT)",
      description:
        "Relocate to CA before retirement (0% estate tax, 100% double step-up, Kaiser CA↔HI synergy, but CA HSA non-conformity & higher income/LTCG tax) + 4-month Hawaii winters.",
      isBaseline: false,
      generalInflationRate: 0.025,
      residencyTimeline: [
        {
          id: "r-ma-26-27",
          stateCode: "MA",
          startYear: 2026,
          endYear: 2027,
          seasonalStays: [],
          relocationCostRealCents: 0,
        },
        {
          id: "r-ca-28-29",
          stateCode: "CA",
          startYear: 2028,
          endYear: 2029,
          seasonalStays: [],
          relocationCostRealCents: dollarsToCents(22_000),
        },
        {
          id: "r-ca-hi-30",
          stateCode: "CA",
          startYear: 2030,
          seasonalStays: [
            {
              id: "stay-hi-120",
              stateCode: "HI",
              plannedDays: 120,
              housingMode: "seasonal_rental",
              maintainsPermanentPlaceOfAbode: false,
              monthlyHousingCostRealCents: dollarsToCents(5_200),
              annualTravelCostRealCents: dollarsToCents(2_400),
              applyShortStayLodgingTax: true,
              notes: "4-month winter stay incurs ~18.5% HI TAT+GET (<180d)",
            },
          ],
          relocationCostRealCents: 0,
        },
      ],
      healthcare: baseHealthcare2026,
      spendingPhases: [],
      lifeEvents: [],
      withdrawalStrategy: "aca_magi_aware",
      rothConversionTargetFplRatio: 3.8,
    },
    {
      id: "sc-retire-44-ca-payoff",
      householdId,
      name: "Work to 44 + Move CA + Pay Off Mortgage + 120d HI Winters",
      description:
        "Add 2 peak earning years before retiring at 44, relocate to CA, pay off mortgage at FIRE, and fund 4-month Hawaii winters with generous travel buffer.",
      isBaseline: false,
      primaryRetirementAgeOverride: 44,
      spouseRetirementAgeOverride: 43,
      generalInflationRate: 0.025,
      residencyTimeline: [
        {
          id: "r-ma-44",
          stateCode: "MA",
          startYear: 2026,
          endYear: 2028,
          seasonalStays: [],
          relocationCostRealCents: 0,
        },
        {
          id: "r-ca-44-pre",
          stateCode: "CA",
          startYear: 2029,
          endYear: 2031,
          seasonalStays: [],
          relocationCostRealCents: dollarsToCents(22_000),
        },
        {
          id: "r-ca-hi-44",
          stateCode: "CA",
          startYear: 2032,
          seasonalStays: [
            {
              id: "stay-hi-120-44",
              stateCode: "HI",
              plannedDays: 120,
              housingMode: "seasonal_rental",
              maintainsPermanentPlaceOfAbode: false,
              monthlyHousingCostRealCents: dollarsToCents(5_200),
              annualTravelCostRealCents: dollarsToCents(2_400),
              applyShortStayLodgingTax: true,
            },
          ],
          relocationCostRealCents: 0,
        },
      ],
      healthcare: baseHealthcare2026,
      mortgagePayoffOverride: { type: "payoff_at_retirement", fundingSource: "cash_then_taxable" },
      spendingPhases: [
        {
          id: "ph-travel-44",
          name: "Go-Go Travel Decade",
          startAgePrimary: 44,
          endAgePrimary: 54,
          expenseMultiplier: 1.0,
          extraAnnualRealCents: dollarsToCents(12_000),
        },
      ],
      lifeEvents: [],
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
