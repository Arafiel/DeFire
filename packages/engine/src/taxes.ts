import type { Cents, StateTaxProfile } from "@defire/domain";

/**
 * Curated starter US state tax profiles (v1 simplified effective marginal rates).
 * See docs/ASSUMPTIONS.md (MOD-05); Phase 2 expands to full 50-state bracket tables.
 */
export const STATE_TAX_PROFILES: Record<string, StateTaxProfile> = {
  CA: {
    stateCode: "CA",
    stateName: "California",
    ordinaryTopMarginalRate: 0.093,
    ltcgRate: 0.093,
    ltcgExemptionCents: 0,
    taxesSocialSecurity: false,
    defaultAcaRatingFactor: 1.18,
    defaultColMultiplier: 1.25,
  },
  WA: {
    stateCode: "WA",
    stateName: "Washington",
    ordinaryTopMarginalRate: 0.0,
    ltcgRate: 0.07,
    ltcgExemptionCents: 27_000_000, // ~$270k WA capital gains excise exemption
    taxesSocialSecurity: false,
    defaultAcaRatingFactor: 1.02,
    defaultColMultiplier: 1.12,
  },
  TX: {
    stateCode: "TX",
    stateName: "Texas",
    ordinaryTopMarginalRate: 0.0,
    ltcgRate: 0.0,
    ltcgExemptionCents: 0,
    taxesSocialSecurity: false,
    defaultAcaRatingFactor: 1.05,
    defaultColMultiplier: 0.96,
  },
  FL: {
    stateCode: "FL",
    stateName: "Florida",
    ordinaryTopMarginalRate: 0.0,
    ltcgRate: 0.0,
    ltcgExemptionCents: 0,
    taxesSocialSecurity: false,
    defaultAcaRatingFactor: 1.08,
    defaultColMultiplier: 1.0,
  },
  NV: {
    stateCode: "NV",
    stateName: "Nevada",
    ordinaryTopMarginalRate: 0.0,
    ltcgRate: 0.0,
    ltcgExemptionCents: 0,
    taxesSocialSecurity: false,
    defaultAcaRatingFactor: 1.04,
    defaultColMultiplier: 1.02,
  },
  CO: {
    stateCode: "CO",
    stateName: "Colorado",
    ordinaryTopMarginalRate: 0.044,
    ltcgRate: 0.044,
    ltcgExemptionCents: 0,
    taxesSocialSecurity: false,
    defaultAcaRatingFactor: 1.06,
    defaultColMultiplier: 1.06,
  },
  OR: {
    stateCode: "OR",
    stateName: "Oregon",
    ordinaryTopMarginalRate: 0.0875,
    ltcgRate: 0.0875,
    ltcgExemptionCents: 0,
    taxesSocialSecurity: false,
    defaultAcaRatingFactor: 1.03,
    defaultColMultiplier: 1.08,
  },
  NC: {
    stateCode: "NC",
    stateName: "North Carolina",
    ordinaryTopMarginalRate: 0.0425,
    ltcgRate: 0.0425,
    ltcgExemptionCents: 0,
    taxesSocialSecurity: false,
    defaultAcaRatingFactor: 1.05,
    defaultColMultiplier: 0.94,
  },
  AZ: {
    stateCode: "AZ",
    stateName: "Arizona",
    ordinaryTopMarginalRate: 0.025,
    ltcgRate: 0.025,
    ltcgExemptionCents: 0,
    taxesSocialSecurity: false,
    defaultAcaRatingFactor: 0.98,
    defaultColMultiplier: 0.98,
  },
  NY: {
    stateCode: "NY",
    stateName: "New York",
    ordinaryTopMarginalRate: 0.0685,
    ltcgRate: 0.0685,
    ltcgExemptionCents: 0,
    taxesSocialSecurity: false,
    defaultAcaRatingFactor: 1.32,
    defaultColMultiplier: 1.24,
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
      taxesSocialSecurity: false,
      defaultAcaRatingFactor: 1.0,
      defaultColMultiplier: 1.0,
    }
  );
}

interface Bracket {
  upToCents: number;
  rate: number;
}

// 2026 baseline federal brackets in cents (indexed each year by inflationFactor)
const FEDERAL_ORDINARY_MFJ_2026: Bracket[] = [
  { upToCents: 2_400_000, rate: 0.1 },
  { upToCents: 9_800_000, rate: 0.12 },
  { upToCents: 20_800_000, rate: 0.22 },
  { upToCents: 39_600_000, rate: 0.24 },
  { upToCents: 50_200_000, rate: 0.32 },
  { upToCents: 75_500_000, rate: 0.35 },
  { upToCents: Number.MAX_SAFE_INTEGER, rate: 0.37 },
];

const FEDERAL_ORDINARY_SINGLE_2026: Bracket[] = [
  { upToCents: 1_200_000, rate: 0.1 },
  { upToCents: 4_900_000, rate: 0.12 },
  { upToCents: 10_400_000, rate: 0.22 },
  { upToCents: 19_800_000, rate: 0.24 },
  { upToCents: 25_100_000, rate: 0.32 },
  { upToCents: 62_800_000, rate: 0.35 },
  { upToCents: Number.MAX_SAFE_INTEGER, rate: 0.37 },
];

const STANDARD_DEDUCTION_MFJ_2026 = 3_080_000; // $30,800
const STANDARD_DEDUCTION_SINGLE_2026 = 1_540_000; // $15,400

const LTCG_0_LIMIT_MFJ_2026 = 9_700_000; // $97,000
const LTCG_15_LIMIT_MFJ_2026 = 60_000_000; // $600,000
const LTCG_0_LIMIT_SINGLE_2026 = 4_850_000; // $48,500
const LTCG_15_LIMIT_SINGLE_2026 = 53_300_000; // $533,000

function computeProgressiveTax(taxableCents: Cents, brackets: Bracket[], inflationFactor: number): Cents {
  if (taxableCents <= 0) return 0;
  let tax = 0;
  let prevCap = 0;
  for (const bracket of brackets) {
    const cap =
      bracket.upToCents === Number.MAX_SAFE_INTEGER
        ? Number.MAX_SAFE_INTEGER
        : Math.round(bracket.upToCents * inflationFactor);
    if (taxableCents <= prevCap) break;
    const slice = Math.min(taxableCents, cap) - prevCap;
    if (slice > 0) {
      tax += slice * bracket.rate;
    }
    prevCap = cap;
  }
  return Math.round(tax);
}

export interface TaxEstimateInput {
  filingStatus: "mfj" | "single";
  stateCode: string;
  ordinaryIncomeCents: Cents;
  longTermCapitalGainsCents: Cents;
  socialSecurityIncomeCents: Cents;
  inflationFactor: number;
}

export interface TaxEstimateOutput {
  federalTaxCents: Cents;
  stateTaxCents: Cents;
  totalTaxCents: Cents;
  magiCents: Cents;
}

/**
 * Estimates annual federal + state taxes and ACA/IRMAA MAGI.
 * Explicitly reflects MFJ -> Single survivor transition ("widow's penalty") and multi-state rules.
 */
export function estimateAnnualTaxes(input: TaxEstimateInput): TaxEstimateOutput {
  const inflation = Math.max(0.5, input.inflationFactor);
  const ordinary = Math.max(0, Math.round(input.ordinaryIncomeCents));
  const ltcg = Math.max(0, Math.round(input.longTermCapitalGainsCents));
  const ss = Math.max(0, Math.round(input.socialSecurityIncomeCents));

  // Up to 85% of Social Security is federally taxable for moderate/higher-income retirees
  const taxableSs = Math.round(ss * 0.85);
  const grossOrdinaryForFederal = ordinary + taxableSs;

  // MAGI includes full Social Security + ordinary income + realized capital gains
  const magiCents = ordinary + ltcg + ss;

  const standardDeduction = Math.round(
    (input.filingStatus === "mfj" ? STANDARD_DEDUCTION_MFJ_2026 : STANDARD_DEDUCTION_SINGLE_2026) *
      inflation,
  );

  const taxableOrdinary = Math.max(0, grossOrdinaryForFederal - standardDeduction);
  const unusedDeduction = Math.max(0, standardDeduction - grossOrdinaryForFederal);
  const taxableLtcg = Math.max(0, ltcg - unusedDeduction);

  const brackets =
    input.filingStatus === "mfj" ? FEDERAL_ORDINARY_MFJ_2026 : FEDERAL_ORDINARY_SINGLE_2026;
  const federalOrdinaryTax = computeProgressiveTax(taxableOrdinary, brackets, inflation);

  // Stack LTCG on top of taxable ordinary income (0% / 15% / 20%)
  const ltcg0Limit = Math.round(
    (input.filingStatus === "mfj" ? LTCG_0_LIMIT_MFJ_2026 : LTCG_0_LIMIT_SINGLE_2026) * inflation,
  );
  const ltcg15Limit = Math.round(
    (input.filingStatus === "mfj" ? LTCG_15_LIMIT_MFJ_2026 : LTCG_15_LIMIT_SINGLE_2026) * inflation,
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

  const federalTaxCents = Math.round(federalOrdinaryTax + federalLtcgTax);

  // State tax computation using active residency profile
  const stateProfile = getStateTaxProfile(input.stateCode);
  const stateTaxableOrdinary = Math.max(
    0,
    ordinary + (stateProfile.taxesSocialSecurity ? taxableSs : 0) - Math.round(standardDeduction * 0.5),
  );
  const stateOrdinaryTax = stateTaxableOrdinary * stateProfile.ordinaryTopMarginalRate;

  const stateLtcgExemption = Math.round(stateProfile.ltcgExemptionCents * inflation);
  const stateTaxableLtcg = Math.max(0, ltcg - stateLtcgExemption);
  const stateLtcgTax = stateTaxableLtcg * stateProfile.ltcgRate;

  const stateTaxCents = Math.round(stateOrdinaryTax + stateLtcgTax);

  return {
    federalTaxCents,
    stateTaxCents,
    totalTaxCents: federalTaxCents + stateTaxCents,
    magiCents,
  };
}
