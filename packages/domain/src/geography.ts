import { z } from "zod";
import { NonNegativeCentsSchema, RateSchema } from "./money.js";

export const StateCodeSchema = z
  .string()
  .length(2)
  .transform((s) => s.toUpperCase());
export type StateCode = z.infer<typeof StateCodeSchema>;

export const StateTaxProfileSchema = z.object({
  stateCode: StateCodeSchema,
  stateName: z.string().min(1),
  /** Simplified effective marginal rate for ordinary income in v1 (Phase 2 expands full brackets). */
  ordinaryTopMarginalRate: RateSchema,
  /** Effective state rate on long-term capital gains (0 for WA/TX/FL/NV etc., or ordinary rate for CA). */
  ltcgRate: RateSchema,
  /** Optional LTCG exemption threshold (e.g., WA capital gains excise threshold). */
  ltcgExemptionCents: NonNegativeCentsSchema.default(0),
  taxesSocialSecurity: z.boolean().default(false),
  /** Relative ACA benchmark Silver premium factor compared to national average (1.0). */
  defaultAcaRatingFactor: z.number().min(0.5).max(2.5).default(1.0),
  /** Relative non-housing Cost of Living multiplier compared to baseline (1.0). */
  defaultColMultiplier: z.number().min(0.5).max(2.5).default(1.0),
});
export type StateTaxProfile = z.infer<typeof StateTaxProfileSchema>;

export const ResidencyPeriodSchema = z.object({
  id: z.string().min(1),
  stateCode: StateCodeSchema,
  startYear: z.number().int().min(2020).max(2120),
  /** Inclusive end year; null/undefined means "through end of plan". */
  endYear: z.number().int().min(2020).max(2120).nullable().optional(),
  /** Override cost-of-living multiplier for this specific location/city. */
  costOfLivingMultiplier: z.number().min(0.4).max(3.0).optional(),
  /** Override ACA county/rating-area cost factor. */
  acaRatingAreaFactor: z.number().min(0.5).max(2.5).optional(),
  /** Optional one-time moving/relocation cost in today's dollars when entering this period. */
  relocationCostRealCents: NonNegativeCentsSchema.default(0),
  notes: z.string().optional(),
});
export type ResidencyPeriod = z.infer<typeof ResidencyPeriodSchema>;
