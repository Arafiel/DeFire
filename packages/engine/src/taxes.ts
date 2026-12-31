import {
  FEDERAL_TAX_2026,
  FEDERAL_TAX_2027,
  type Cents,
  type FederalTaxYearTable,
  type StateTaxProfile,
  type TaxBracket,
} from "@defire/domain";

/**
 * Curated US state tax & residency profiles anchored to verified 2026 law.
 * Tier-1 Priority States: MA, CA, HI (REQ-14).
 * See docs/research/CPA_TAX_PLAYBOOK_EARLY_40S_FIRE.md & SNOWBIRD_MULTISTATE_FIRE.md.
 */
export const STATE_TAX_PROFILES: Record<string, StateTaxProfile> = {
  MA: {
    stateCode: "MA",
    stateName: "Massachusetts",
    ordinaryTopMarginalRate: 0.05,
    ltcgRate: 0.05,
    stcgRate: 0.085,
    ltcgExemptionCents: 0,
    surtaxThresholdCents: 110_775_000, // $1,107,750 in 2026 (+4% Millionaires' Surtax = 9%)
    surtaxRate: 0.04,
    taxesSocialSecurity: false,
    conformsToFederalHsa: true,
    communityProperty: false,
    stateEstateTaxExemptionCents: 200_000_000, // $2.0M non-portable
    acaAgeCurveType: "ma_2_to_1",
    fplRegion: "contiguous_48",
    medicaidExpansion: true,
    statutoryResidencyDays: 183,
    has30DayDomiciliaryException: false, // M.G.L. c. 62, § 1(f)
    domicileAuditRisk: "high",
    defaultAcaRatingFactor: 1.14,
    defaultColMultiplier: 1.22,
    stateAcaSubsidyNote:
      "MA Health Connector uses a flatter 2:1 age curve, offers ConnectorCare wrap subsidies piloted up to 500% FPL, and guarantees year-round Medigap issue at 65+.",
  },
  CA: {
    stateCode: "CA",
    stateName: "California",
    ordinaryTopMarginalRate: 0.093,
    ltcgRate: 0.093,
    ltcgExemptionCents: 0,
    surtaxThresholdCents: 100_000_000, // $1.0M MHSA (+1% on top of top brackets up to 13.3%)
    surtaxRate: 0.01,
    taxesSocialSecurity: false,
    conformsToFederalHsa: false, // CA taxes HSA contributions & annual internal earnings!
    communityProperty: true, // 100% double step-up at first spouse's death!
    stateEstateTaxExemptionCents: null, // No CA estate tax
    acaAgeCurveType: "federal_3_to_1",
    fplRegion: "contiguous_48",
    medicaidExpansion: true,
    statutoryResidencyDays: null, // No 183-day safe harbor; subjective Bragg closest-connection + 9-mo presumption
    has30DayDomiciliaryException: false,
    domicileAuditRisk: "extreme",
    defaultAcaRatingFactor: 1.18,
    defaultColMultiplier: 1.28,
    stateAcaSubsidyNote:
      "Covered California provides 2026 state subsidies preserving IRA-level premiums up to 150% FPL; enforces state individual mandate penalty. Kaiser Permanente offers CA↔HI Visiting Member synergy.",
  },
  HI: {
    stateCode: "HI",
    stateName: "Hawaii",
    ordinaryTopMarginalRate: 0.0825,
    ltcgRate: 0.0725, // Hawaii preferential LTCG cap: 7.25%
    ltcgExemptionCents: 0,
    surtaxThresholdCents: null,
    surtaxRate: 0,
    taxesSocialSecurity: false,
    conformsToFederalHsa: true,
    communityProperty: false,
    stateEstateTaxExemptionCents: 549_000_000, // $5.49M in 2026 (pro-rated for nonresident HI property)
    acaAgeCurveType: "federal_3_to_1",
    fplRegion: "hawaii", // +15% higher HHS FPL if domiciled in HI!
    medicaidExpansion: true,
    statutoryResidencyDays: 200, // HRS § 235-1 rebuttable presumption >200 days
    has30DayDomiciliaryException: false,
    domicileAuditRisk: "moderate",
    defaultAcaRatingFactor: 1.12,
    defaultColMultiplier: 1.32,
    stateAcaSubsidyNote:
      "Hawaii domicile unlocks +15% higher HHS FPL ($97,280 400% cliff in 2026). Short stays <180 consecutive days incur ~18.5% TAT (11% state + 3% county) + GET.",
  },
  WA: {
    stateCode: "WA",
    stateName: "Washington",
    ordinaryTopMarginalRate: 0.0,
    ltcgRate: 0.07,
    ltcgExemptionCents: 29_000_000, // $290k WA capital gains excise exemption in 2026
    surtaxThresholdCents: 100_000_000, // ESSB 6346: 9.9% income tax >$1M AGI starting Jan 1, 2028
    surtaxRate: 0.099,
    surtaxEffectiveYear: 2028,
    taxesSocialSecurity: false,
    conformsToFederalHsa: true,
    communityProperty: true,
    stateEstateTaxExemptionCents: 300_000_000, // $3.0M (SB 6347 eff. Jul 2026)
    acaAgeCurveType: "federal_3_to_1",
    fplRegion: "contiguous_48",
    medicaidExpansion: true,
    statutoryResidencyDays: null,
    has30DayDomiciliaryException: true,
    domicileAuditRisk: "low",
    defaultAcaRatingFactor: 1.02,
    defaultColMultiplier: 1.12,
  },
  TX: {
    stateCode: "TX",
    stateName: "Texas",
    ordinaryTopMarginalRate: 0.0,
    ltcgRate: 0.0,
    ltcgExemptionCents: 0,
    surtaxThresholdCents: null,
    surtaxRate: 0,
    taxesSocialSecurity: false,
    conformsToFederalHsa: true,
    communityProperty: true,
    stateEstateTaxExemptionCents: null,
    acaAgeCurveType: "federal_3_to_1",
    fplRegion: "contiguous_48",
    medicaidExpansion: false,
    statutoryResidencyDays: null,
    has30DayDomiciliaryException: true,
    domicileAuditRisk: "none",
    defaultAcaRatingFactor: 1.05,
    defaultColMultiplier: 0.96,
  },
  FL: {
    stateCode: "FL",
    stateName: "Florida",
    ordinaryTopMarginalRate: 0.0,
    ltcgRate: 0.0,
    ltcgExemptionCents: 0,
    surtaxThresholdCents: null,
    surtaxRate: 0,
    taxesSocialSecurity: false,
    conformsToFederalHsa: true,
    communityProperty: false,
    stateEstateTaxExemptionCents: null,
    acaAgeCurveType: "federal_3_to_1",
    fplRegion: "contiguous_48",
    medicaidExpansion: false,
    statutoryResidencyDays: null,
    has30DayDomiciliaryException: true,
    domicileAuditRisk: "none",
    defaultAcaRatingFactor: 1.08,
    defaultColMultiplier: 1.0,
  },
  NV: {
    stateCode: "NV",
    stateName: "Nevada",
    ordinaryTopMarginalRate: 0.0,
    ltcgRate: 0.0,
    ltcgExemptionCents: 0,
    surtaxThresholdCents: null,
    surtaxRate: 0,
    taxesSocialSecurity: false,
    conformsToFederalHsa: true,
    communityProperty: true,
    stateEstateTaxExemptionCents: null,
    acaAgeCurveType: "federal_3_to_1",
    fplRegion: "contiguous_48",
    medicaidExpansion: true,
    statutoryResidencyDays: null,
    has30DayDomiciliaryException: true,
    domicileAuditRisk: "none",
    defaultAcaRatingFactor: 1.04,
    defaultColMultiplier: 1.02,
  },
  CO: {
    stateCode: "CO",
    stateName: "Colorado",
    ordinaryTopMarginalRate: 0.044,
    ltcgRate: 0.044,
    ltcgExemptionCents: 0,
    surtaxThresholdCents: null,
    surtaxRate: 0,
    taxesSocialSecurity: true,
    conformsToFederalHsa: true,
    communityProperty: false,
    stateEstateTaxExemptionCents: null,
    acaAgeCurveType: "federal_3_to_1",
    fplRegion: "contiguous_48",
    medicaidExpansion: true,
    statutoryResidencyDays: 183,
    has30DayDomiciliaryException: true,
    domicileAuditRisk: "moderate",
    defaultAcaRatingFactor: 1.06,
    defaultColMultiplier: 1.06,
  },
  OR: {
    stateCode: "OR",
    stateName: "Oregon",
    ordinaryTopMarginalRate: 0.0875,
    ltcgRate: 0.0875,
    ltcgExemptionCents: 0,
    surtaxThresholdCents: null,
    surtaxRate: 0,
    taxesSocialSecurity: false,
    conformsToFederalHsa: true,
    communityProperty: false,
    stateEstateTaxExemptionCents: 100_000_000, // $1.0M lowest in US
    acaAgeCurveType: "federal_3_to_1",
    fplRegion: "contiguous_48",
    medicaidExpansion: true,
    statutoryResidencyDays: 200,
    has30DayDomiciliaryException: true,
    domicileAuditRisk: "high",
    defaultAcaRatingFactor: 1.03,
    defaultColMultiplier: 1.08,
  },
  NC: {
    stateCode: "NC",
    stateName: "North Carolina",
    ordinaryTopMarginalRate: 0.0399, // Dropped to 3.99% Jan 1, 2026
    ltcgRate: 0.0399,
    ltcgExemptionCents: 0,
    surtaxThresholdCents: null,
    surtaxRate: 0,
    taxesSocialSecurity: false,
    conformsToFederalHsa: true,
    communityProperty: false,
    stateEstateTaxExemptionCents: null,
    acaAgeCurveType: "federal_3_to_1",
    fplRegion: "contiguous_48",
    medicaidExpansion: true,
    statutoryResidencyDays: 183,
    has30DayDomiciliaryException: true,
    domicileAuditRisk: "moderate",
    defaultAcaRatingFactor: 1.05,
    defaultColMultiplier: 0.94,
  },
  AZ: {
    stateCode: "AZ",
    stateName: "Arizona",
    ordinaryTopMarginalRate: 0.025,
    ltcgRate: 0.01875, // 25% LTCG subtraction on 2.5% flat rate
    ltcgExemptionCents: 0,
    surtaxThresholdCents: null,
    surtaxRate: 0,
    taxesSocialSecurity: false,
    conformsToFederalHsa: true,
    communityProperty: true,
    stateEstateTaxExemptionCents: null,
    acaAgeCurveType: "federal_3_to_1",
    fplRegion: "contiguous_48",
    medicaidExpansion: true,
    statutoryResidencyDays: 270,
    has30DayDomiciliaryException: true,
    domicileAuditRisk: "low",
    defaultAcaRatingFactor: 0.98,
    defaultColMultiplier: 0.98,
  },
  NY: {
    stateCode: "NY",
    stateName: "New York",
    ordinaryTopMarginalRate: 0.0685,
    ltcgRate: 0.0685,
    ltcgExemptionCents: 0,
    surtaxThresholdCents: null,
    surtaxRate: 0,
    taxesSocialSecurity: false,
    conformsToFederalHsa: true,
    communityProperty: false,
    stateEstateTaxExemptionCents: 735_000_000, // $7.35M w/ 105% cliff
    acaAgeCurveType: "community_rated_1_to_1",
    fplRegion: "contiguous_48",
    medicaidExpansion: true,
    statutoryResidencyDays: 183,
    has30DayDomiciliaryException: true,
    domicileAuditRisk: "extreme",
    defaultAcaRatingFactor: 1.32,
    defaultColMultiplier: 1.24,
  },
  NJ: {
    stateCode: "NJ",
    stateName: "New Jersey",
    ordinaryTopMarginalRate: 0.0637,
    ltcgRate: 0.0637,
    ltcgExemptionCents: 0,
    surtaxThresholdCents: null,
    surtaxRate: 0,
    taxesSocialSecurity: false,
    conformsToFederalHsa: false, // NJ does not conform to federal HSA
    communityProperty: false,
    stateEstateTaxExemptionCents: null,
    acaAgeCurveType: "federal_3_to_1",
    fplRegion: "contiguous_48",
    medicaidExpansion: true,
    statutoryResidencyDays: 183,
    has30DayDomiciliaryException: true,
    domicileAuditRisk: "high",
    defaultAcaRatingFactor: 1.16,
    defaultColMultiplier: 1.18,
  },
};

export function getStateTaxProfile(stateCode: string): StateTaxProfile {
  const code = stateCode.toUpperCase();
  return (
    STATE_TAX_PROFILES[code] ?? {
      stateCode: code,
      stateName: code,
      ordinaryTopMarginalRate: 0.05,
      ltcgRate: 0.05,
      ltcgExemptionCents: 0,
      surtaxThresholdCents: null,
      surtaxRate: 0,
      taxesSocialSecurity: false,
      conformsToFederalHsa: true,
      communityProperty: false,
      stateEstateTaxExemptionCents: null,
      acaAgeCurveType: "federal_3_to_1",
      fplRegion: "contiguous_48",
      medicaidExpansion: true,
      statutoryResidencyDays: 183,
      has30DayDomiciliaryException: true,
      domicileAuditRisk: "moderate",
      defaultAcaRatingFactor: 1.0,
      defaultColMultiplier: 1.0,
    }
  );
}

export function getFederalTaxTable(taxYear = 2026): FederalTaxYearTable {
  return taxYear >= 2027 ? FEDERAL_TAX_2027 : FEDERAL_TAX_2026;
}

// 2026 California progressive MFJ brackets (indexed by inflationFactor)
const CA_BRACKETS_MFJ_2026: TaxBracket[] = [
  { upperCents: 2_291_200, rate: 0.01 },
  { upperCents: 5_431_800, rate: 0.02 },
  { upperCents: 8_573_000, rate: 0.04 },
  { upperCents: 11_901_400, rate: 0.06 },
  { upperCents: 15_039_400, rate: 0.08 },
  { upperCents: 76_821_800, rate: 0.093 },
  { upperCents: 92_185_400, rate: 0.103 },
  { upperCents: 153_642_600, rate: 0.113 },
  { upperCents: null, rate: 0.123 },
];

const CA_BRACKETS_SINGLE_2026: TaxBracket[] = CA_BRACKETS_MFJ_2026.map((b) => ({
  upperCents: b.upperCents == null ? null : Math.round(b.upperCents / 2),
  rate: b.rate,
}));

// 2026 Hawaii progressive MFJ brackets (Act 46 / Act 24 updated schedule)
const HI_BRACKETS_MFJ_2026: TaxBracket[] = [
  { upperCents: 1_920_000, rate: 0.014 },
  { upperCents: 2_880_000, rate: 0.032 },
  { upperCents: 3_840_000, rate: 0.055 },
  { upperCents: 4_800_000, rate: 0.064 },
  { upperCents: 7_200_000, rate: 0.068 },
  { upperCents: 9_600_000, rate: 0.072 },
  { upperCents: 14_400_000, rate: 0.076 },
  { upperCents: 19_200_000, rate: 0.079 },
  { upperCents: 30_000_000, rate: 0.0825 },
  { upperCents: 40_000_000, rate: 0.09 },
  { upperCents: 60_000_000, rate: 0.1 },
  { upperCents: null, rate: 0.11 },
];

const HI_BRACKETS_SINGLE_2026: TaxBracket[] = HI_BRACKETS_MFJ_2026.map((b) => ({
  upperCents: b.upperCents == null ? null : Math.round(b.upperCents / 2),
  rate: b.rate,
}));

function computeProgressiveTax(
  taxableCents: Cents,
  brackets: TaxBracket[],
  inflationFactor: number,
): Cents {
  if (taxableCents <= 0) return 0;
  let tax = 0;
  let prevCap = 0;
  for (const bracket of brackets) {
    const cap =
      bracket.upperCents == null
        ? Number.MAX_SAFE_INTEGER
        : Math.round(bracket.upperCents * inflationFactor);
    if (taxableCents <= prevCap) break;
    const slice = Math.min(taxableCents, cap) - prevCap;
    if (slice > 0) {
      tax += slice * bracket.rate;
    }
    prevCap = cap;
  }
  return Math.round(tax);
}

/**
 * Exact closed-form IRS Pub. 915 Social Security taxability (0% / 50% / 85% tiers).
 * Note: Thresholds ($32k/$44k MFJ, $25k/$34k Single) are UNINDEXED by statute, creating the "SS Tax Torpedo".
 */
export function computeTaxableSocialSecurityCents(params: {
  filingStatus: "mfj" | "single";
  agiExcludingSsCents: Cents;
  taxExemptInterestCents?: Cents;
  grossSocialSecurityCents: Cents;
}): Cents {
  const grossSs = Math.max(0, Math.round(params.grossSocialSecurityCents));
  if (grossSs === 0) return 0;

  const base1 = params.filingStatus === "mfj" ? 3_200_000 : 2_500_000;
  const base2 = params.filingStatus === "mfj" ? 4_400_000 : 3_400_000;
  const provisional =
    Math.max(0, params.agiExcludingSsCents) +
    Math.max(0, params.taxExemptInterestCents ?? 0) +
    Math.round(grossSs * 0.5);

  if (provisional <= base1) return 0;
  if (provisional <= base2) {
    return Math.round(Math.min(0.5 * grossSs, 0.5 * (provisional - base1)));
  }

  const tier1Max = Math.round(0.5 * (base2 - base1));
  const tier1Portion = Math.min(tier1Max, Math.round(0.5 * grossSs));
  const tier2Portion = Math.round(0.85 * (provisional - base2));
  return Math.min(Math.round(0.85 * grossSs), tier1Portion + tier2Portion);
}

export interface TaxEstimateInput {
  taxYear?: number;
  filingStatus: "mfj" | "single";
  stateCode: string;
  ordinaryIncomeCents: Cents;
  longTermCapitalGainsCents: Cents;
  socialSecurityIncomeCents: Cents;
  taxExemptInterestCents?: Cents;
  /** Above-the-line HSA contribution deduction (e.g. $8,750 family in 2026 under Notice 2026-5 Bronze plan). */
  aboveTheLineHsaDeductionCents?: Cents;
  /** Estimated annual dividends/interest/realized gains inside HSA (taxed by non-conforming states CA & NJ!). */
  hsaInternalTaxableYieldCents?: Cents;
  /** Inflation factor relative to the selected federal tax table base year (1.0 for exact 2026 or 2027 tables). */
  inflationFactor: number;
  /** Optional inflation factor relative to 2026 for 2026-anchored state tax schedules (defaults to inflationFactor). */
  stateInflationFactor?: number;
}

export interface TaxEstimateOutput {
  federalOrdinaryTaxCents: Cents;
  federalLtcgTaxCents: Cents;
  niitTaxCents: Cents;
  federalTaxCents: Cents;
  stateTaxCents: Cents;
  hsaNonConformityStateTaxCents: Cents;
  totalTaxCents: Cents;
  taxableSocialSecurityCents: Cents;
  agiCents: Cents;
  /** ACA MAGI = AGI + Tax-Exempt Interest + Non-Taxable SS (IRC § 36B(d)(2)(B)). */
  magiCents: Cents;
  /** IRMAA MAGI = AGI + Tax-Exempt Interest (excludes non-taxable SS). */
  irmaaMagiCents: Cents;
  zeroPctLtcgRoomRemainingCents: Cents;
}

/**
 * CPA-grade annual federal + state tax calculator aligned with 2026/2027 OBBBA law.
 * Explicitly models:
 * - Rev. Proc. 2025-32 / 2026-35 progressive brackets & LTCG stacking
 * - Unindexed 3.8% NIIT & Social Security tax torpedo (Pub. 915)
 * - Exact Tier-1 state rules for MA (5%+4% surtax), CA (progressive + 1% MHSA + HSA non-conformity),
 *   and HI (progressive + 7.25% LTCG cap), plus WA 2026 CGT & 2028 9.9% >$1M surtax.
 */
export function estimateAnnualTaxes(input: TaxEstimateInput): TaxEstimateOutput {
  const taxYear = input.taxYear ?? 2026;
  const table = getFederalTaxTable(taxYear);
  // Relative inflation factor from the selected federal table's base year (2026 or 2027)
  const inflation = Math.max(0.5, input.inflationFactor);
  const stateInflation = Math.max(0.5, input.stateInflationFactor ?? input.inflationFactor);

  const rawOrdinary = Math.max(0, Math.round(input.ordinaryIncomeCents));
  const hsaDed = Math.min(rawOrdinary, Math.max(0, Math.round(input.aboveTheLineHsaDeductionCents ?? 0)));
  const ordinary = rawOrdinary - hsaDed;
  const ltcg = Math.max(0, Math.round(input.longTermCapitalGainsCents));
  const ss = Math.max(0, Math.round(input.socialSecurityIncomeCents));
  const muni = Math.max(0, Math.round(input.taxExemptInterestCents ?? 0));

  const taxableSs = computeTaxableSocialSecurityCents({
    filingStatus: input.filingStatus,
    agiExcludingSsCents: ordinary + ltcg,
    taxExemptInterestCents: muni,
    grossSocialSecurityCents: ss,
  });
  const nonTaxableSs = Math.max(0, ss - taxableSs);

  const agiCents = ordinary + ltcg + taxableSs;
  const magiCents = agiCents + muni + nonTaxableSs;
  const irmaaMagiCents = agiCents + muni;

  const standardDeduction = Math.round(
    (input.filingStatus === "mfj"
      ? table.standardDeductionMfjCents
      : table.standardDeductionSingleCents) * inflation,
  );

  const grossOrdinaryForFederal = ordinary + taxableSs;
  const taxableOrdinary = Math.max(0, grossOrdinaryForFederal - standardDeduction);
  const unusedDeduction = Math.max(0, standardDeduction - grossOrdinaryForFederal);
  const taxableLtcg = Math.max(0, ltcg - unusedDeduction);

  const brackets =
    input.filingStatus === "mfj" ? table.ordinaryBracketsMfj : table.ordinaryBracketsSingle;
  const federalOrdinaryTaxCents = computeProgressiveTax(taxableOrdinary, brackets, inflation);

  // Stack LTCG strictly on top of taxable ordinary income
  const ltcg0Limit = Math.round(
    (input.filingStatus === "mfj" ? table.ltcg0LimitMfjCents : table.ltcg0LimitSingleCents) *
      inflation,
  );
  const ltcg15Limit = Math.round(
    (input.filingStatus === "mfj" ? table.ltcg15LimitMfjCents : table.ltcg15LimitSingleCents) *
      inflation,
  );

  let federalLtcgTax = 0;
  if (taxableLtcg > 0) {
    const start = taxableOrdinary;
    const end = taxableOrdinary + taxableLtcg;

    const in15Start = Math.max(start, ltcg0Limit);
    const in15End = Math.min(end, ltcg15Limit);
    if (in15End > in15Start) {
      federalLtcgTax += (in15End - in15Start) * 0.15;
    }

    const in20Start = Math.max(start, ltcg15Limit);
    if (end > in20Start) {
      federalLtcgTax += (end - in20Start) * 0.2;
    }
  }
  const federalLtcgTaxCents = Math.round(federalLtcgTax);
  const zeroPctLtcgRoomRemainingCents = Math.max(0, ltcg0Limit - (taxableOrdinary + taxableLtcg));

  // 3.8% Net Investment Income Tax (UNINDEXED $250k MFJ / $200k Single!)
  const niitThreshold =
    input.filingStatus === "mfj" ? table.niitThresholdMfjCents : table.niitThresholdSingleCents;
  const niitExcessMagi = Math.max(0, agiCents - niitThreshold);
  const niitTaxCents = Math.round(Math.min(ltcg, niitExcessMagi) * table.niitRate);

  const federalTaxCents = federalOrdinaryTaxCents + federalLtcgTaxCents + niitTaxCents;

  // State Tax Computation
  const stateProfile = getStateTaxProfile(input.stateCode);
  let stateTaxCents = 0;
  let hsaNonConformityStateTaxCents = 0;

  // CA & NJ add back federal HSA contribution deduction AND tax internal HSA dividends/gains!
  const hsaNonConformityAddBack = !stateProfile.conformsToFederalHsa
    ? hsaDed + Math.max(0, Math.round(input.hsaInternalTaxableYieldCents ?? 0))
    : 0;

  if (stateProfile.stateCode === "CA") {
    const caStdDed = Math.round((input.filingStatus === "mfj" ? 1_180_000 : 590_000) * stateInflation);
    const caTaxableBase = Math.max(0, ordinary + ltcg - caStdDed);
    const caTaxableWithHsa = Math.max(0, ordinary + ltcg + hsaNonConformityAddBack - caStdDed);
    const caBrackets =
      input.filingStatus === "mfj" ? CA_BRACKETS_MFJ_2026 : CA_BRACKETS_SINGLE_2026;
    const baseTax = computeProgressiveTax(caTaxableBase, caBrackets, stateInflation);
    const withHsaTax = computeProgressiveTax(caTaxableWithHsa, caBrackets, stateInflation);
    // Unindexed 1% Mental Health Services Act surtax > $1M
    const mhsa = Math.round(Math.max(0, caTaxableWithHsa - 100_000_000) * 0.01);
    hsaNonConformityStateTaxCents = Math.max(0, withHsaTax - baseTax);
    stateTaxCents = withHsaTax + mhsa;
  } else if (stateProfile.stateCode === "HI") {
    const hiStdDed = Math.round((input.filingStatus === "mfj" ? 880_000 : 440_000) * stateInflation);
    const hiBrackets =
      input.filingStatus === "mfj" ? HI_BRACKETS_MFJ_2026 : HI_BRACKETS_SINGLE_2026;
    const hiTaxableOrd = Math.max(0, ordinary - hiStdDed);
    const hiUnusedDed = Math.max(0, hiStdDed - ordinary);
    const hiTaxableLtcg = Math.max(0, ltcg - hiUnusedDed);
    // Hawaii preferential LTCG max rate = 7.25%
    const ordTax = computeProgressiveTax(hiTaxableOrd, hiBrackets, stateInflation);
    const ltcgTax = Math.round(hiTaxableLtcg * stateProfile.ltcgRate);
    stateTaxCents = ordTax + ltcgTax;
  } else if (stateProfile.stateCode === "MA") {
    const maExemption = Math.round((input.filingStatus === "mfj" ? 880_000 : 440_000) * stateInflation);
    const maTaxable = Math.max(0, ordinary + ltcg - maExemption);
    const baseTax = Math.round(maTaxable * stateProfile.ordinaryTopMarginalRate);
    const surtaxThreshold = Math.round((stateProfile.surtaxThresholdCents ?? 110_775_000) * stateInflation);
    const surtax = Math.round(Math.max(0, maTaxable - surtaxThreshold) * stateProfile.surtaxRate);
    stateTaxCents = baseTax + surtax;
  } else {
    const stateTaxableOrdinary = Math.max(
      0,
      ordinary +
        (stateProfile.taxesSocialSecurity ? taxableSs : 0) -
        Math.round(standardDeduction * 0.5),
    );
    const stateOrdinaryTax = Math.round(
      stateTaxableOrdinary * stateProfile.ordinaryTopMarginalRate,
    );
    const stateLtcgExemption = Math.round(stateProfile.ltcgExemptionCents * stateInflation);
    const stateTaxableLtcg = Math.max(0, ltcg - stateLtcgExemption);
    let stateLtcgTax = Math.round(stateTaxableLtcg * stateProfile.ltcgRate);

    // WA ESSB 5813 (9.9% > $1M taxable gain) & ESSB 6346 (9.9% > $1M AGI eff. 2028 w/ credit coordination)
    let stateSurtax = 0;
    if (stateProfile.stateCode === "WA") {
      if (stateTaxableLtcg > 100_000_000) {
        stateLtcgTax += Math.round((stateTaxableLtcg - 100_000_000) * 0.029);
      }
      if (
        stateProfile.surtaxThresholdCents != null &&
        taxYear >= (stateProfile.surtaxEffectiveYear ?? 2028)
      ) {
        const waIncomeSurtax = Math.round(
          Math.max(0, agiCents - stateProfile.surtaxThresholdCents) * stateProfile.surtaxRate,
        );
        // Sec. 205 credit coordinates WA millionaire tax against WA CGT
        stateSurtax = Math.max(0, waIncomeSurtax - stateLtcgTax);
      }
    }

    if (hsaNonConformityAddBack > 0) {
      hsaNonConformityStateTaxCents = Math.round(
        hsaNonConformityAddBack * stateProfile.ordinaryTopMarginalRate,
      );
    }

    stateTaxCents = stateOrdinaryTax + stateLtcgTax + stateSurtax + hsaNonConformityStateTaxCents;
  }

  return {
    federalOrdinaryTaxCents,
    federalLtcgTaxCents,
    niitTaxCents,
    federalTaxCents,
    stateTaxCents,
    hsaNonConformityStateTaxCents,
    totalTaxCents: federalTaxCents + stateTaxCents,
    taxableSocialSecurityCents: taxableSs,
    agiCents,
    magiCents,
    irmaaMagiCents,
    zeroPctLtcgRoomRemainingCents,
  };
}
