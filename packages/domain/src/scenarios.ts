import { z } from "zod";
import { CentsSchema, NonNegativeCentsSchema, RateSchema } from "./money.js";
import { ResidencyPeriodSchema } from "./geography.js";
import { HealthcarePlanSchema } from "./healthcare.js";
import { MortgagePayoffStrategySchema } from "./mortgage.js";

export const SpendingPhaseSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1), // e.g., "Go-Go Travel Decade", "Slow-Go", "No-Go"
  startAgePrimary: z.number().int().min(20).max(115),
  endAgePrimary: z.number().int().min(20).max(115),
  /** Multiplier applied to base annual living expenses during this phase. */
  expenseMultiplier: z.number().min(0.2).max(3.0).default(1.0),
  /** Additional annual real discretionary budget (e.g., travel, hobbies) in today's dollars. */
  extraAnnualRealCents: NonNegativeCentsSchema.default(0),
});
export type SpendingPhase = z.infer<typeof SpendingPhaseSchema>;

export const LifeEventSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1), // e.g., "Sabbatical", "Part-Time Consulting", "New Car", "Home Remodel"
  year: z.number().int().min(2020).max(2120),
  durationYears: z.number().int().min(1).max(40).default(1),
  /** Positive = inflow (e.g., Coast/Barista income, inheritance); Negative = outflow (e.g., remodel, travel). */
  annualRealAmountCents: CentsSchema,
  taxableAsOrdinaryIncome: z.boolean().default(false),
});
export type LifeEvent = z.infer<typeof LifeEventSchema>;

export const WithdrawalStrategySchema = z.enum([
  "cash_taxable_deferred_roth",
  "aca_magi_aware",
]);
export type WithdrawalStrategy = z.infer<typeof WithdrawalStrategySchema>;

export const ScenarioSchema = z.object({
  id: z.string().min(1),
  householdId: z.string().min(1),
  name: z.string().min(1),
  description: z.string().default(""),
  isBaseline: z.boolean().default(false),
  /** Optional retirement age overrides (null/undefined = inherit from household). */
  primaryRetirementAgeOverride: z.number().int().min(25).max(80).nullable().optional(),
  spouseRetirementAgeOverride: z.number().int().min(25).max(80).nullable().optional(),
  /** Optional override for annual living expenses in today's dollars. */
  baseAnnualLivingExpensesRealCentsOverride: NonNegativeCentsSchema.nullable().optional(),
  generalInflationRate: RateSchema.default(0.025),
  /** Override portfolio return uniformly if set; otherwise uses each account's expectedAnnualReturn. */
  portfolioReturnOverride: RateSchema.nullable().optional(),
  residencyTimeline: z.array(ResidencyPeriodSchema).min(1),
  healthcare: HealthcarePlanSchema,
  mortgagePayoffOverride: MortgagePayoffStrategySchema.nullable().optional(),
  spendingPhases: z.array(SpendingPhaseSchema).default([]),
  lifeEvents: z.array(LifeEventSchema).default([]),
  withdrawalStrategy: WithdrawalStrategySchema.default("aca_magi_aware"),
  /** Target annual Roth conversion ceiling as % of FPL when retired and pre-Medicare (0 = disabled). */
  rothConversionTargetFplRatio: z.number().min(0).max(8).default(3.8),
  updatedAt: z.string().datetime().optional(),
});
export type Scenario = z.infer<typeof ScenarioSchema>;

export const ProjectionYearSchema = z.object({
  year: z.number().int(),
  primaryAge: z.number().int(),
  spouseAge: z.number().int(),
  primaryAlive: z.boolean(),
  spouseAlive: z.boolean(),
  isRetired: z.boolean(),
  filingStatus: z.enum(["mfj", "single"]),
  stateCode: z.string(),
  earnedIncomeCents: NonNegativeCentsSchema,
  socialSecurityIncomeCents: NonNegativeCentsSchema,
  lifeEventNetCents: CentsSchema,
  livingExpensesCents: NonNegativeCentsSchema,
  mortgagePaymentCents: NonNegativeCentsSchema,
  mortgagePayoffLumpSumCents: NonNegativeCentsSchema,
  healthcareCostCents: NonNegativeCentsSchema,
  acaSubsidyCents: NonNegativeCentsSchema,
  ltcCostCents: NonNegativeCentsSchema,
  federalTaxCents: NonNegativeCentsSchema,
  stateTaxCents: NonNegativeCentsSchema,
  magiCents: NonNegativeCentsSchema,
  portfolioWithdrawalCents: NonNegativeCentsSchema,
  endingPortfolioNominalCents: CentsSchema,
  endingPortfolioRealCents: CentsSchema,
  endingMortgageBalanceCents: NonNegativeCentsSchema,
  endingNetWorthNominalCents: CentsSchema,
  endingNetWorthRealCents: CentsSchema,
  depleted: z.boolean(),
});
export type ProjectionYear = z.infer<typeof ProjectionYearSchema>;

export const ProjectionSummarySchema = z.object({
  scenarioId: z.string(),
  scenarioName: z.string(),
  startYear: z.number().int(),
  endYear: z.number().int(),
  retirementYear: z.number().int(),
  primaryRetirementAge: z.number().int(),
  spouseRetirementAge: z.number().int(),
  succeedsThroughEndOfLife: z.boolean(),
  firstDepletionYear: z.number().int().nullable(),
  meetsLegacyTarget: z.boolean(),
  portfolioAtRetirementRealCents: CentsSchema,
  terminalPortfolioRealCents: CentsSchema,
  terminalNetWorthRealCents: CentsSchema,
  lifetimeFederalTaxRealCents: NonNegativeCentsSchema,
  lifetimeStateTaxRealCents: NonNegativeCentsSchema,
  lifetimeNetHealthcareRealCents: NonNegativeCentsSchema,
  lifetimeAcaSubsidiesRealCents: NonNegativeCentsSchema,
  mortgagePayoffYear: z.number().int().nullable(),
  acaCliffYearsCount: z.number().int(),
});
export type ProjectionSummary = z.infer<typeof ProjectionSummarySchema>;

export const ProjectionResultSchema = z.object({
  summary: ProjectionSummarySchema,
  years: z.array(ProjectionYearSchema),
});
export type ProjectionResult = z.infer<typeof ProjectionResultSchema>;
