import { z } from "zod";
import { NonNegativeCentsSchema, RateSchema } from "./money.js";

export const StateCodeSchema = z
  .string()
  .length(2)
  .transform((s) => s.toUpperCase());
export type StateCode = z.infer<typeof StateCodeSchema>;

export const AcaAgeCurveTypeSchema = z.enum([
  "federal_3_to_1",
  "ma_2_to_1",
  "community_rated_1_to_1",
]);
export type AcaAgeCurveType = z.infer<typeof AcaAgeCurveTypeSchema>;

export const FplRegionSchema = z.enum(["contiguous_48", "hawaii", "alaska"]);
export type FplRegion = z.infer<typeof FplRegionSchema>;

export const StateTaxProfileSchema = z.object({
  stateCode: StateCodeSchema,
  stateName: z.string().min(1),
  /** Effective top/flat ordinary income tax rate in v1/v2 simplified profiles (CA/HI use progressive helpers). */
  ordinaryTopMarginalRate: RateSchema,
  /** Effective state rate on long-term capital gains (e.g., 7.25% cap in HI, 0% in TX/FL/NV, 5% in MA). */
  ltcgRate: RateSchema,
  /** Optional short-term capital gains rate override (e.g., MA 8.5%). */
  stcgRate: RateSchema.optional(),
  /** Optional LTCG exemption threshold (e.g., WA $290k in 2026). */
  ltcgExemptionCents: NonNegativeCentsSchema.default(0),
  /** Optional high-income surtax (e.g., MA 4% > $1,107,750; CA 1% > $1M; WA 9.9% > $1M eff. 2028). */
  surtaxThresholdCents: NonNegativeCentsSchema.nullable().optional(),
  surtaxRate: RateSchema.default(0),
  surtaxEffectiveYear: z.number().int().optional(),
  taxesSocialSecurity: z.boolean().default(false),
  /** California & New Jersey do NOT conform to federal HSA tax-free treatment! */
  conformsToFederalHsa: z.boolean().default(true),
  /** 9 US community property states get 100% double step-up at first spouse's death (IRC § 1014(b)(6)). */
  communityProperty: z.boolean().default(false),
  /** State estate tax exemption in cents (null = no state estate tax; MA $2M, HI $5.49M, WA $3M, OR $1M, NY $7.35M). */
  stateEstateTaxExemptionCents: NonNegativeCentsSchema.nullable().default(null),
  /** ACA age rating curve type (MA uses 2:1; NY/VT 1:1; most states 3:1). */
  acaAgeCurveType: AcaAgeCurveTypeSchema.default("federal_3_to_1"),
  /** HHS FPL region (HI & AK have higher poverty thresholds if domiciled there). */
  fplRegion: FplRegionSchema.default("contiguous_48"),
  /** Whether the state participates in ACA Medicaid expansion (138% FPL adult floor). */
  medicaidExpansion: z.boolean().default(true),
  /** Statutory residency day threshold if maintaining a permanent place of abode (183 MA/NY/NJ; 200 OR/HI; null CA). */
  statutoryResidencyDays: z.number().int().nullable().default(183),
  /** True if state has a 30-day domiciliary exception (false for MA!). */
  has30DayDomiciliaryException: z.boolean().default(true),
  domicileAuditRisk: z.enum(["none", "low", "moderate", "high", "extreme"]).default("moderate"),
  /** Relative ACA benchmark Silver premium factor compared to national average (1.0). */
  defaultAcaRatingFactor: z.number().min(0.5).max(2.5).default(1.0),
  /** Relative non-housing Cost of Living multiplier compared to baseline (1.0). */
  defaultColMultiplier: z.number().min(0.5).max(2.5).default(1.0),
  /** Optional note about state-specific ACA wrap-around subsidies (e.g., MA ConnectorCare, Covered CA). */
  stateAcaSubsidyNote: z.string().optional(),
});
export type StateTaxProfile = z.infer<typeof StateTaxProfileSchema>;

export const SeasonalStaySchema = z.object({
  id: z.string().min(1),
  stateCode: StateCodeSchema,
  plannedDays: z.number().int().min(1).max(365),
  housingMode: z
    .enum(["seasonal_rental", "owned_secondary", "long_term_lease", "rv_nomad"])
    .default("seasonal_rental"),
  maintainsPermanentPlaceOfAbode: z.boolean().default(false),
  /** Monthly rental or incremental second-home carrying cost in today's dollars. */
  monthlyHousingCostRealCents: NonNegativeCentsSchema.default(0),
  /** Annual repositioning travel / flights / car shipping in today's dollars. */
  annualTravelCostRealCents: NonNegativeCentsSchema.default(0),
  /** For HI stays < 180 consecutive days, auto-apply ~18.5% TAT (11% state + 3% county) + GET (4.5%). */
  applyShortStayLodgingTax: z.boolean().default(true),
  notes: z.string().optional(),
});
export type SeasonalStay = z.infer<typeof SeasonalStaySchema>;

export const ResidencyPeriodSchema = z.object({
  id: z.string().min(1),
  /** Primary domicile state (governs ACA marketplace rating, FPL region, and primary state tax). */
  stateCode: StateCodeSchema,
  startYear: z.number().int().min(2020).max(2120),
  /** Inclusive end year; null/undefined means "through end of plan". */
  endYear: z.number().int().min(2020).max(2120).nullable().optional(),
  /** Optional snowbird / seasonal stays spent outside the domicile state each year. */
  seasonalStays: z.array(SeasonalStaySchema).default([]),
  /** Override cost-of-living multiplier for this specific location/city. */
  costOfLivingMultiplier: z.number().min(0.4).max(3.0).optional(),
  /** Override ACA county/rating-area cost factor. */
  acaRatingAreaFactor: z.number().min(0.5).max(2.5).optional(),
  /** Optional one-time moving/relocation cost in today's dollars when entering this period. */
  relocationCostRealCents: NonNegativeCentsSchema.default(0),
  notes: z.string().optional(),
});
export type ResidencyPeriod = z.infer<typeof ResidencyPeriodSchema>;
