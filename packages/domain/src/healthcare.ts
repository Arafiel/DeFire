import { z } from "zod";
import { NonNegativeCentsSchema, RateSchema } from "./money.js";

/**
 * Legislative regime for ACA Premium Tax Credits (PTC):
 * - enhanced_arp_ira: No 400% FPL hard cliff; benchmark Silver capped at 8.5% of MAGI.
 * - statutory_400_fpl_cliff: Hard 400% FPL cliff ($1 over loses 100% of subsidies).
 */
export const AcaSubsidyRegimeSchema = z.enum([
  "enhanced_arp_ira",
  "statutory_400_fpl_cliff",
]);
export type AcaSubsidyRegime = z.infer<typeof AcaSubsidyRegimeSchema>;

export const HealthcarePlanSchema = z.object({
  acaSubsidyRegime: AcaSubsidyRegimeSchema.default("statutory_400_fpl_cliff"),
  /** Monthly age-21 Silver benchmark (SLCSP) in today's dollars before state rating factor. */
  age21MonthlySilverBenchmarkRealCents: NonNegativeCentsSchema.default(43_000), // $430/mo
  /** Healthcare cost inflation rate (historically higher than general CPI). */
  healthcareInflationRate: RateSchema.default(0.05),
  /** Expected annual out-of-pocket medical spending while on ACA (today's dollars, per household). */
  acaAnnualOutOfPocketRealCents: NonNegativeCentsSchema.default(500_000), // $5,000/yr
  /** Annual per-person Medicare total baseline (Part B + Medigap + Part D + dental/vision, today's dollars). */
  medicareAnnualPerPersonRealCents: NonNegativeCentsSchema.default(720_000), // $7,200/yr
  /** Employer-covered annual healthcare cost while working (today's dollars). */
  employerCoveredAnnualCostRealCents: NonNegativeCentsSchema.default(480_000), // $4,800/yr
});
export type HealthcarePlan = z.infer<typeof HealthcarePlanSchema>;

export const AcaEstimateOutputSchema = z.object({
  year: z.number().int(),
  primaryAge: z.number().int(),
  spouseAge: z.number().int(),
  stateCode: z.string(),
  regime: AcaSubsidyRegimeSchema,
  magiCents: NonNegativeCentsSchema,
  fplCents: NonNegativeCentsSchema,
  fplPercent: z.number(),
  grossAcaPremiumCents: NonNegativeCentsSchema,
  acaSubsidyCents: NonNegativeCentsSchema,
  netAcaPremiumCents: NonNegativeCentsSchema,
  medicareAndIrmaaCents: NonNegativeCentsSchema,
  outOfPocketCents: NonNegativeCentsSchema,
  totalHealthcareCostCents: NonNegativeCentsSchema,
  hitSubsidyCliff: z.boolean(),
});
export type AcaEstimateOutput = z.infer<typeof AcaEstimateOutputSchema>;
