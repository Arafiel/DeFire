import { z } from "zod";
import { NonNegativeCentsSchema, RateSchema } from "./money.js";

export const PersonRoleSchema = z.enum(["primary", "spouse"]);
export type PersonRole = z.infer<typeof PersonRoleSchema>;

export const PersonSchema = z.object({
  role: PersonRoleSchema,
  name: z.string().min(1),
  birthYear: z.number().int().min(1940).max(2025),
  targetRetirementAge: z.number().int().min(25).max(80),
  lifeExpectancyAge: z.number().int().min(55).max(115).default(92),
  annualEarnedIncomeCents: NonNegativeCentsSchema.default(0),
  annualIncomeGrowthRate: RateSchema.default(0.03),
  /** Estimated monthly Social Security PIA in today's dollars at Full Retirement Age (67). */
  socialSecurityMonthlyFraCents: NonNegativeCentsSchema.default(0),
  socialSecurityClaimAge: z.number().int().min(62).max(70).default(67),
});
export type Person = z.infer<typeof PersonSchema>;

export const EndOfLifePlanSchema = z.object({
  /** Spending multiplier after the first spouse passes away (typically 0.70–0.85). */
  survivorSpendingMultiplier: z.number().min(0.4).max(1.2).default(0.75),
  /** Annual real Long-Term Care (LTC) shock in today's dollars during final years of each spouse. */
  ltcAnnualCostRealCents: NonNegativeCentsSchema.default(9_000_000), // $90k/yr real
  ltcYearsPerSpouse: z.number().int().min(0).max(10).default(2),
  /** Optional minimum estate / legacy target in today's dollars. */
  targetLegacyRealCents: NonNegativeCentsSchema.default(0),
});
export type EndOfLifePlan = z.infer<typeof EndOfLifePlanSchema>;

export const HouseholdSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  primary: PersonSchema,
  spouse: PersonSchema,
  /** Current baseline annual living expenses excluding mortgage P&I and healthcare (today's dollars). */
  baseAnnualLivingExpensesRealCents: NonNegativeCentsSchema,
  endOfLife: EndOfLifePlanSchema,
  updatedAt: z.string().datetime().optional(),
});
export type Household = z.infer<typeof HouseholdSchema>;
