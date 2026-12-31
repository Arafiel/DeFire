import { z } from "zod";
import { NonNegativeCentsSchema, RateSchema } from "./money.js";

/**
 * Legislative regime for ACA Premium Tax Credits (PTC):
 * - statutory_400_fpl_cliff: Current 2026/2027 law — hard 400% FPL cliff ($1 over loses 100% of subsidies) + uncapped repayment (OBBBA § 71305).
 * - enhanced_arp_ira: Expired 2021-2025 regime (no cliff; 8.5% MAGI cap) — kept for legislative upside comparisons.
 */
export const AcaSubsidyRegimeSchema = z.enum([
  "enhanced_arp_ira",
  "statutory_400_fpl_cliff",
]);
export type AcaSubsidyRegime = z.infer<typeof AcaSubsidyRegimeSchema>;

/**
 * ACA Plan Tier selection:
 * - bronze_hsa: Starting Jan 1, 2026 (OBBBA § 71307 / Notice 2026-5), ALL ACA Bronze plans are HSA-eligible!
 * - silver_csr: Eligible for Cost-Sharing Reductions (94% / 87% / 73% AV) when MAGI <= 250% FPL.
 * - gold: Often priced near or below Silver due to silver loading; lower deductible for higher utilization.
 */
export const AcaPlanTierSchema = z.enum(["bronze_hsa", "silver_csr", "gold"]);
export type AcaPlanTier = z.infer<typeof AcaPlanTierSchema>;

export const HealthcarePlanSchema = z.object({
  acaSubsidyRegime: AcaSubsidyRegimeSchema.default("statutory_400_fpl_cliff"),
  acaPlanTier: AcaPlanTierSchema.default("bronze_hsa"),
  /** When on Bronze/Catastrophic (2026+ Notice 2026-5), automatically deduct family/single HSA contribution from ACA MAGI. */
  useBronzeHsaDeduction: z.boolean().default(true),
  /** Apply state-specific wrap-around subsidies (MA ConnectorCare <=500% FPL pilot, Covered CA <=150% FPL). */
  applyStateExchangeSubsidies: z.boolean().default(true),
  /** Monthly age-21 Silver benchmark (SLCSP) in today's dollars before state rating factor (~$490/mo 2026 KFF avg). */
  age21MonthlySilverBenchmarkRealCents: NonNegativeCentsSchema.default(49_000),
  /** Healthcare cost inflation rate (historically CPI + 1.5-2.5%). */
  healthcareInflationRate: RateSchema.default(0.05),
  /** Expected annual out-of-pocket medical spending while on ACA (today's dollars, per household). */
  acaAnnualOutOfPocketRealCents: NonNegativeCentsSchema.default(500_000), // $5,000/yr
  /** Annual per-person Medicare total baseline (Part B + Medigap Plan G + Part D + dental/vision, today's dollars). */
  medicareAnnualPerPersonRealCents: NonNegativeCentsSchema.default(780_000), // $7,800/yr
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
  planTier: AcaPlanTierSchema,
  grossIncomeBeforeHsaCents: NonNegativeCentsSchema,
  bronzeHsaDeductionCents: NonNegativeCentsSchema,
  magiCents: NonNegativeCentsSchema,
  fplCents: NonNegativeCentsSchema,
  fplPercent: z.number(),
  cliffMagiCents: NonNegativeCentsSchema,
  headroomToCliffCents: z.number().int(),
  csrTierLabel: z.string(),
  grossAcaPremiumCents: NonNegativeCentsSchema,
  acaSubsidyCents: NonNegativeCentsSchema,
  stateWrapSubsidyCents: NonNegativeCentsSchema,
  netAcaPremiumCents: NonNegativeCentsSchema,
  medicareAndIrmaaCents: NonNegativeCentsSchema,
  irmaaSurchargeOnlyCents: NonNegativeCentsSchema,
  outOfPocketCents: NonNegativeCentsSchema,
  totalHealthcareCostCents: NonNegativeCentsSchema,
  hitSubsidyCliff: z.boolean(),
  inMedicaidZone: z.boolean(),
});
export type AcaEstimateOutput = z.infer<typeof AcaEstimateOutputSchema>;

export const AcaMagiSweepPointSchema = z.object({
  grossIncomeCents: NonNegativeCentsSchema,
  effectiveMagiCents: NonNegativeCentsSchema,
  fplPercent: z.number(),
  bronzeHsaDeductionCents: NonNegativeCentsSchema,
  federalTaxCents: NonNegativeCentsSchema,
  stateTaxCents: NonNegativeCentsSchema,
  grossAcaPremiumCents: NonNegativeCentsSchema,
  acaSubsidyCents: NonNegativeCentsSchema,
  stateWrapSubsidyCents: NonNegativeCentsSchema,
  netAcaPremiumCents: NonNegativeCentsSchema,
  outOfPocketCents: NonNegativeCentsSchema,
  totalHealthcareCents: NonNegativeCentsSchema,
  totalTaxAndHealthcareCents: NonNegativeCentsSchema,
  csrTierLabel: z.string(),
  hitSubsidyCliff: z.boolean(),
  inMedicaidZone: z.boolean(),
  /** True effective marginal rate on the next $100 (tax + ACA subsidy loss, clamped to 2.0 for chart display while rawCliffLossCents preserves exact spike). */
  effectiveMarginalRateTotal: z.number(),
  effectiveMarginalRateTaxOnly: z.number(),
  effectiveMarginalRateAcaOnly: z.number(),
});
export type AcaMagiSweepPoint = z.infer<typeof AcaMagiSweepPointSchema>;
