import { z } from "zod";
import { NonNegativeCentsSchema, RateSchema } from "./money.js";

export const MortgagePayoffStrategySchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("keep_schedule"),
  }),
  z.object({
    type: z.literal("extra_monthly"),
    extraMonthlyPrincipalCents: NonNegativeCentsSchema,
  }),
  z.object({
    type: z.literal("payoff_at_retirement"),
    /** Optional tax-bucket funding order hint; defaults to cash -> taxable. */
    fundingSource: z.enum(["cash_then_taxable", "taxable_only"]).default("cash_then_taxable"),
  }),
  z.object({
    type: z.literal("lump_sum_at_year"),
    year: z.number().int().min(2020).max(2100),
    /** If omitted, pays off the entire remaining principal in that year. */
    amountCents: NonNegativeCentsSchema.optional(),
  }),
]);
export type MortgagePayoffStrategy = z.infer<typeof MortgagePayoffStrategySchema>;

export const MortgageSchema = z.object({
  id: z.string().min(1),
  householdId: z.string().min(1),
  name: z.string().min(1),
  propertyName: z.string().default("Primary Residence"),
  propertyValueCents: NonNegativeCentsSchema.default(0),
  remainingBalanceCents: NonNegativeCentsSchema,
  annualInterestRate: RateSchema, // e.g., 0.0325 for 3.25%
  remainingTermMonths: z.number().int().min(0).max(600),
  /** Monthly principal + interest payment in cents. */
  monthlyPrincipalAndInterestCents: NonNegativeCentsSchema,
  /** Annual property tax + homeowners insurance + HOA (continues even after payoff!). */
  annualEscrowAndCarryingCents: NonNegativeCentsSchema.default(0),
  payoffStrategy: MortgagePayoffStrategySchema.default({ type: "keep_schedule" }),
});
export type Mortgage = z.infer<typeof MortgageSchema>;
