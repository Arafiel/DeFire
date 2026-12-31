import { z } from "zod";
import { NonNegativeCentsSchema, RateSchema } from "./money.js";

/**
 * Verified 2026 & 2027 Federal Tax, ACA, HSA, and Medicare/IRMAA parameters.
 * Source: docs/research/CPA_TAX_PLAYBOOK_EARLY_40S_FIRE.md (verified Dec 31, 2026).
 * Refresh annually each Nov-Jan when IRS Rev. Procs., HHS FPL, and CMS schedules publish.
 */
export const IndexingPolicySchema = z.enum([
  "indexed_ccpi",
  "indexed_fpl_lag_1yr",
  "indexed_fpl_current",
  "indexed_cpiu_irm",
  "unindexed_statutory",
  "sunset_scheduled",
]);
export type IndexingPolicy = z.infer<typeof IndexingPolicySchema>;

export const TaxBracketSchema = z.object({
  /** Upper bound of taxable income in cents (null = top open bracket). */
  upperCents: NonNegativeCentsSchema.nullable(),
  rate: RateSchema,
});
export type TaxBracket = z.infer<typeof TaxBracketSchema>;

export const AcaApplicablePctBandSchema = z.object({
  minFplRatio: z.number().min(0),
  maxFplRatio: z.number().min(0),
  startPct: RateSchema,
  endPct: RateSchema,
});
export type AcaApplicablePctBand = z.infer<typeof AcaApplicablePctBandSchema>;

export const IrmaaBracketSchema = z.object({
  /** Maximum MAGI in cents for this tier (null = top open tier). */
  maxMagiCents: NonNegativeCentsSchema.nullable(),
  partBMonthlySurchargeCents: NonNegativeCentsSchema,
  partDMonthlySurchargeCents: NonNegativeCentsSchema,
});
export type IrmaaBracket = z.infer<typeof IrmaaBracketSchema>;

export interface FederalTaxYearTable {
  taxYear: number;
  standardDeductionMfjCents: number;
  standardDeductionSingleCents: number;
  seniorAddlStdDedMfjPerSpouseCents: number;
  seniorAddlStdDedSingleCents: number;
  ordinaryBracketsMfj: TaxBracket[];
  ordinaryBracketsSingle: TaxBracket[];
  ltcg0LimitMfjCents: number;
  ltcg15LimitMfjCents: number;
  ltcg0LimitSingleCents: number;
  ltcg15LimitSingleCents: number;
  /** Unindexed statutory NIIT thresholds ($250k MFJ / $200k Single). */
  niitThresholdMfjCents: number;
  niitThresholdSingleCents: number;
  niitRate: number;
  /** Unindexed statutory Social Security provisional income thresholds. */
  ssProvBase1MfjCents: number;
  ssProvBase2MfjCents: number;
  ssProvBase1SingleCents: number;
  ssProvBase2SingleCents: number;
  /** Notice 2026-5 / Rev. Proc. 2025-19 & 2026-24 HSA contribution limits. */
  hsaLimitSelfCents: number;
  hsaLimitFamilyCents: number;
  hsaCatchUp55Cents: number;
  /** ACA uses 1-year lagged HHS FPL (2026 coverage -> 2025 HHS FPL; 2027 -> 2026 HHS FPL). */
  acaFplContiguous1PersonCents: number;
  acaFplContiguousPerAddlCents: number;
  acaFplHawaii1PersonCents: number;
  acaFplHawaiiPerAddlCents: number;
  acaFplAlaska1PersonCents: number;
  acaFplAlaskaPerAddlCents: number;
  /** Rev. Proc. 2025-25 (2026) / Rev. Proc. 2026-26 (2027) statutory applicable % bands. */
  acaStatutoryBands: AcaApplicablePctBand[];
  /** P.L. 119-21 § 71305 repealed excess APTC repayment caps starting 2026. */
  acaRepaymentCapEnabled: boolean;
  /** P.L. 119-21 § 71307 & Notice 2026-5: all ACA Bronze & Catastrophic plans HSA-eligible 2026+. */
  acaBronzeHsaEligible: boolean;
  /** CMS Part B base monthly premium & IRMAA tiers. */
  medicarePartBMonthlyBaseCents: number;
  irmaaBracketsMfj: IrmaaBracket[];
  irmaaBracketsSingle: IrmaaBracket[];
}

export const FEDERAL_TAX_2026: FederalTaxYearTable = {
  taxYear: 2026,
  standardDeductionMfjCents: 3_220_000, // $32,200 (Rev. Proc. 2025-32)
  standardDeductionSingleCents: 1_610_000, // $16,100
  seniorAddlStdDedMfjPerSpouseCents: 165_000, // $1,650
  seniorAddlStdDedSingleCents: 205_000, // $2,050
  ordinaryBracketsMfj: [
    { upperCents: 2_480_000, rate: 0.1 },
    { upperCents: 10_080_000, rate: 0.12 },
    { upperCents: 21_140_000, rate: 0.22 },
    { upperCents: 40_355_000, rate: 0.24 },
    { upperCents: 51_245_000, rate: 0.32 },
    { upperCents: 76_870_000, rate: 0.35 },
    { upperCents: null, rate: 0.37 },
  ],
  ordinaryBracketsSingle: [
    { upperCents: 1_240_000, rate: 0.1 },
    { upperCents: 5_040_000, rate: 0.12 },
    { upperCents: 10_570_000, rate: 0.22 },
    { upperCents: 20_177_500, rate: 0.24 },
    { upperCents: 25_622_500, rate: 0.32 },
    { upperCents: 64_060_000, rate: 0.35 },
    { upperCents: null, rate: 0.37 },
  ],
  ltcg0LimitMfjCents: 9_890_000, // $98,900
  ltcg15LimitMfjCents: 61_370_000, // $613,700
  ltcg0LimitSingleCents: 4_945_000, // $49,450
  ltcg15LimitSingleCents: 54_550_000, // $545,500
  niitThresholdMfjCents: 25_000_000, // $250,000 unindexed
  niitThresholdSingleCents: 20_000_000, // $200,000 unindexed
  niitRate: 0.038,
  ssProvBase1MfjCents: 3_200_000, // $32,000 unindexed
  ssProvBase2MfjCents: 4_400_000, // $44,000 unindexed
  ssProvBase1SingleCents: 2_500_000, // $25,000 unindexed
  ssProvBase2SingleCents: 3_400_000, // $34,000 unindexed
  hsaLimitSelfCents: 440_000, // $4,400
  hsaLimitFamilyCents: 875_000, // $8,750
  hsaCatchUp55Cents: 100_000, // $1,000
  // 2026 ACA uses 2025 HHS FPL (1-year lag, 26 CFR § 1.36B-1(h))
  acaFplContiguous1PersonCents: 1_565_000, // $15,650 -> 2-person $21,150 -> 400% = $84,600
  acaFplContiguousPerAddlCents: 550_000,
  acaFplHawaii1PersonCents: 1_799_000, // $17,990 -> 2-person $24,320 -> 400% = $97,280
  acaFplHawaiiPerAddlCents: 633_000,
  acaFplAlaska1PersonCents: 1_955_000, // $19,550 -> 2-person $26,440
  acaFplAlaskaPerAddlCents: 689_000,
  // Rev. Proc. 2025-25 statutory 2026 ACA applicable % bands
  acaStatutoryBands: [
    { minFplRatio: 0, maxFplRatio: 1.33, startPct: 0.021, endPct: 0.021 },
    { minFplRatio: 1.33, maxFplRatio: 1.5, startPct: 0.0314, endPct: 0.0419 },
    { minFplRatio: 1.5, maxFplRatio: 2.0, startPct: 0.0419, endPct: 0.066 },
    { minFplRatio: 2.0, maxFplRatio: 2.5, startPct: 0.066, endPct: 0.0844 },
    { minFplRatio: 2.5, maxFplRatio: 3.0, startPct: 0.0844, endPct: 0.0996 },
    { minFplRatio: 3.0, maxFplRatio: 4.0, startPct: 0.0996, endPct: 0.0996 },
  ],
  acaRepaymentCapEnabled: false,
  acaBronzeHsaEligible: true,
  medicarePartBMonthlyBaseCents: 20_290, // $202.90/mo (CMS 2026)
  irmaaBracketsMfj: [
    { maxMagiCents: 21_800_000, partBMonthlySurchargeCents: 0, partDMonthlySurchargeCents: 0 },
    { maxMagiCents: 27_400_000, partBMonthlySurchargeCents: 8_120, partDMonthlySurchargeCents: 1_450 },
    { maxMagiCents: 34_200_000, partBMonthlySurchargeCents: 20_290, partDMonthlySurchargeCents: 3_750 },
    { maxMagiCents: 41_000_000, partBMonthlySurchargeCents: 32_460, partDMonthlySurchargeCents: 6_040 },
    { maxMagiCents: 75_000_000, partBMonthlySurchargeCents: 44_630, partDMonthlySurchargeCents: 8_330 },
    { maxMagiCents: null, partBMonthlySurchargeCents: 48_700, partDMonthlySurchargeCents: 9_100 },
  ],
  irmaaBracketsSingle: [
    { maxMagiCents: 10_900_000, partBMonthlySurchargeCents: 0, partDMonthlySurchargeCents: 0 },
    { maxMagiCents: 13_700_000, partBMonthlySurchargeCents: 8_120, partDMonthlySurchargeCents: 1_450 },
    { maxMagiCents: 17_100_000, partBMonthlySurchargeCents: 20_290, partDMonthlySurchargeCents: 3_750 },
    { maxMagiCents: 20_500_000, partBMonthlySurchargeCents: 32_460, partDMonthlySurchargeCents: 6_040 },
    { maxMagiCents: 50_000_000, partBMonthlySurchargeCents: 44_630, partDMonthlySurchargeCents: 8_330 },
    { maxMagiCents: null, partBMonthlySurchargeCents: 48_700, partDMonthlySurchargeCents: 9_100 },
  ],
};

export const FEDERAL_TAX_2027: FederalTaxYearTable = {
  ...FEDERAL_TAX_2026,
  taxYear: 2027,
  standardDeductionMfjCents: 3_320_000, // $33,200 (Rev. Proc. 2026-35)
  standardDeductionSingleCents: 1_660_000, // $16,600
  seniorAddlStdDedMfjPerSpouseCents: 170_000,
  seniorAddlStdDedSingleCents: 210_000,
  ordinaryBracketsMfj: [
    { upperCents: 2_560_000, rate: 0.1 },
    { upperCents: 10_405_000, rate: 0.12 },
    { upperCents: 21_825_000, rate: 0.22 },
    { upperCents: 41_665_000, rate: 0.24 },
    { upperCents: 52_910_000, rate: 0.32 },
    { upperCents: 79_365_000, rate: 0.35 },
    { upperCents: null, rate: 0.37 },
  ],
  ordinaryBracketsSingle: [
    { upperCents: 1_280_000, rate: 0.1 },
    { upperCents: 5_202_500, rate: 0.12 },
    { upperCents: 10_912_500, rate: 0.22 },
    { upperCents: 20_832_500, rate: 0.24 },
    { upperCents: 26_455_000, rate: 0.32 },
    { upperCents: 66_137_500, rate: 0.35 },
    { upperCents: null, rate: 0.37 },
  ],
  ltcg0LimitMfjCents: 10_210_000, // $102,100
  ltcg15LimitMfjCents: 63_360_000, // $633,600
  ltcg0LimitSingleCents: 5_105_000, // $51,050
  ltcg15LimitSingleCents: 56_320_000, // $563,200
  hsaLimitSelfCents: 450_000, // $4,500
  hsaLimitFamilyCents: 900_000, // $9,000
  // 2027 ACA uses 2026 HHS FPL
  acaFplContiguous1PersonCents: 1_596_000, // $15,960 -> 2-person $21,640 -> 400% = $86,560
  acaFplContiguousPerAddlCents: 568_000,
  acaFplHawaii1PersonCents: 1_836_000, // $18,360 -> 2-person $24,890 -> 400% = $99,560
  acaFplHawaiiPerAddlCents: 653_000,
  acaFplAlaska1PersonCents: 1_995_000,
  acaFplAlaskaPerAddlCents: 710_000,
  // Rev. Proc. 2026-26 statutory 2027 ACA applicable % bands
  acaStatutoryBands: [
    { minFplRatio: 0, maxFplRatio: 1.33, startPct: 0.0215, endPct: 0.0215 },
    { minFplRatio: 1.33, maxFplRatio: 1.5, startPct: 0.0323, endPct: 0.043 },
    { minFplRatio: 1.5, maxFplRatio: 2.0, startPct: 0.043, endPct: 0.0678 },
    { minFplRatio: 2.0, maxFplRatio: 2.5, startPct: 0.0678, endPct: 0.0866 },
    { minFplRatio: 2.5, maxFplRatio: 3.0, startPct: 0.0866, endPct: 0.1022 },
    { minFplRatio: 3.0, maxFplRatio: 4.0, startPct: 0.1022, endPct: 0.1022 },
  ],
  medicarePartBMonthlyBaseCents: 20_940, // $209.40/mo (CMS 2027)
  irmaaBracketsMfj: [
    { maxMagiCents: 22_400_000, partBMonthlySurchargeCents: 0, partDMonthlySurchargeCents: 0 },
    { maxMagiCents: 28_200_000, partBMonthlySurchargeCents: 8_370, partDMonthlySurchargeCents: 1_540 },
    { maxMagiCents: 35_400_000, partBMonthlySurchargeCents: 20_940, partDMonthlySurchargeCents: 3_970 },
    { maxMagiCents: 42_400_000, partBMonthlySurchargeCents: 33_500, partDMonthlySurchargeCents: 6_400 },
    { maxMagiCents: 75_000_000, partBMonthlySurchargeCents: 46_060, partDMonthlySurchargeCents: 8_830 },
    { maxMagiCents: null, partBMonthlySurchargeCents: 50_240, partDMonthlySurchargeCents: 9_640 },
  ],
  irmaaBracketsSingle: [
    { maxMagiCents: 11_200_000, partBMonthlySurchargeCents: 0, partDMonthlySurchargeCents: 0 },
    { maxMagiCents: 14_100_000, partBMonthlySurchargeCents: 8_370, partDMonthlySurchargeCents: 1_540 },
    { maxMagiCents: 17_700_000, partBMonthlySurchargeCents: 20_940, partDMonthlySurchargeCents: 3_970 },
    { maxMagiCents: 21_200_000, partBMonthlySurchargeCents: 33_500, partDMonthlySurchargeCents: 6_400 },
    { maxMagiCents: 50_000_000, partBMonthlySurchargeCents: 46_060, partDMonthlySurchargeCents: 8_830 },
    { maxMagiCents: null, partBMonthlySurchargeCents: 50_240, partDMonthlySurchargeCents: 9_640 },
  ],
};
