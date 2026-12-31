import type {
  AcaAgeCurveType,
  AcaEstimateOutput,
  AcaMagiSweepPoint,
  AcaPlanTier,
  Cents,
  FplRegion,
  HealthcarePlan,
} from "@defire/domain";
import { estimateAnnualTaxes, getFederalTaxTable, getStateTaxProfile } from "./taxes.js";

/**
 * ACA age rating curves:
 * - federal_3_to_1: CMS standard 3:1 curve (age 21 = 1.000, age 64 = 3.000) — used by CA, HI, and most states.
 * - ma_2_to_1: Massachusetts Health Connector custom 2:1 curve (age 21 = 1.000, age 64 = 2.000) — huge savings in 50s/60s!
 * - community_rated_1_to_1: Pure community rating (NY, VT) — flat 1.000 across all adult ages.
 */
export function getAcaAgeFactor(
  age: number,
  curveType: AcaAgeCurveType = "federal_3_to_1",
): number {
  if (curveType === "community_rated_1_to_1") return 1.0;

  const federalAnchors: Array<[number, number]> = [
    [21, 1.0],
    [30, 1.135],
    [35, 1.222],
    [40, 1.278],
    [42, 1.325],
    [45, 1.444],
    [50, 1.786],
    [55, 2.23],
    [60, 2.714],
    [64, 3.0],
  ];

  let factor = 1.5;
  if (age <= 21) {
    factor = 1.0;
  } else if (age >= 64) {
    factor = 3.0;
  } else {
    for (let i = 0; i < federalAnchors.length - 1; i++) {
      const [a0, f0] = federalAnchors[i]!;
      const [a1, f1] = federalAnchors[i + 1]!;
      if (age >= a0 && age <= a1) {
        const t = (age - a0) / (a1 - a0);
        factor = f0 + t * (f1 - f0);
        break;
      }
    }
  }

  if (curveType === "ma_2_to_1") {
    // Compress 1.0..3.0 range linearly onto Massachusetts 1.0..2.0 statutory 2:1 ceiling
    return 1.0 + (factor - 1.0) * 0.5;
  }

  return factor;
}

/**
 * Returns ACA FPL in cents honoring the statutory 1-year HHS FPL lag (26 CFR § 1.36B-1(h))
 * AND Hawaii / Alaska regional uplifts when domiciled in HI or AK!
 * - 2026 ACA (2025 FPL): Contiguous 2-person = $21,150 ($84,600 cliff); HI = $24,320 ($97,280 cliff)
 * - 2027 ACA (2026 FPL): Contiguous 2-person = $21,640 ($86,560 cliff); HI = $24,890 ($99,560 cliff)
 */
export function getFplCents(
  householdSize: 1 | 2,
  generalInflationFactor: number,
  region: FplRegion = "contiguous_48",
  taxYear = 2026,
): Cents {
  const table = getFederalTaxTable(taxYear);
  const base1 =
    region === "hawaii"
      ? table.acaFplHawaii1PersonCents
      : region === "alaska"
        ? table.acaFplAlaska1PersonCents
        : table.acaFplContiguous1PersonCents;
  const perAddl =
    region === "hawaii"
      ? table.acaFplHawaiiPerAddlCents
      : region === "alaska"
        ? table.acaFplAlaskaPerAddlCents
        : table.acaFplContiguousPerAddlCents;

  const base = householdSize === 2 ? base1 + perAddl : base1;
  return Math.round(base * Math.max(0.5, generalInflationFactor));
}

/**
 * Returns maximum expected household contribution fraction of MAGI for benchmark Silver (SLCSP).
 * Uses exact Rev. Proc. 2025-25 (2026) / Rev. Proc. 2026-26 (2027) statutory tables.
 */
function getAcaContributionFraction(
  fplRatio: number,
  regime: HealthcarePlan["acaSubsidyRegime"],
  taxYear = 2026,
): number | null {
  const round4 = (v: number) => Math.round(v * 10000) / 10000;

  if (regime === "enhanced_arp_ira") {
    if (fplRatio <= 1.5) return 0.0;
    if (fplRatio <= 2.0) return round4(((fplRatio - 1.5) / 0.5) * 0.02);
    if (fplRatio <= 2.5) return round4(0.02 + ((fplRatio - 2.0) / 0.5) * 0.02);
    if (fplRatio <= 3.0) return round4(0.04 + ((fplRatio - 2.5) / 0.5) * 0.02);
    if (fplRatio <= 4.0) return round4(0.06 + (fplRatio - 3.0) * 0.025);
    return 0.085;
  }

  // Current 2026/2027 law: hard 400% FPL cliff!
  // IRS Form 8962 Line 5 truncates percentages below 400% to whole percent; strictly > 400.00% hits the cliff.
  if (fplRatio > 4.0) return null;
  const form8962Ratio = fplRatio < 4.0 ? Math.floor(fplRatio * 100) / 100 : 4.0;
  const table = getFederalTaxTable(taxYear);
  for (const band of table.acaStatutoryBands) {
    if (form8962Ratio <= band.maxFplRatio) {
      const span = band.maxFplRatio - band.minFplRatio;
      if (span <= 0 || band.startPct === band.endPct) return band.startPct;
      const t = Math.max(0, Math.min(1, (form8962Ratio - band.minFplRatio) / span));
      return round4(band.startPct + t * (band.endPct - band.startPct));
    }
  }
  return 0.0996;
}

/**
 * Computes annual Medicare Part B + Part D IRMAA surcharge per enrolled spouse using CMS 2026/2027 tables.
 */
export function estimateIrmaaPerPersonCents(
  lookbackMagiCents: Cents,
  filingStatus: "mfj" | "single",
  generalInflationFactor: number,
  taxYear = 2026,
): Cents {
  const table = getFederalTaxTable(taxYear);
  const tiers = filingStatus === "mfj" ? table.irmaaBracketsMfj : table.irmaaBracketsSingle;
  const inflation = Math.max(0.5, generalInflationFactor);

  for (const tier of tiers) {
    const cap =
      tier.maxMagiCents == null ? Number.MAX_SAFE_INTEGER : Math.round(tier.maxMagiCents * inflation);
    if (lookbackMagiCents <= cap) {
      const monthlySurcharge = Math.round(
        (tier.partBMonthlySurchargeCents + tier.partDMonthlySurchargeCents) * inflation,
      );
      return monthlySurcharge * 12;
    }
  }
  return 0;
}

function getPlanTierMultiplier(planTier: AcaPlanTier): { premiumMult: number; oopMult: number } {
  switch (planTier) {
    case "bronze_hsa":
      // Silver-loaded Bronze plans typically price ~28% below benchmark Silver, with higher OOP risk
      return { premiumMult: 0.72, oopMult: 1.25 };
    case "gold":
      // Silver loading often prices Gold right near benchmark Silver with lower OOP utilization
      return { premiumMult: 1.02, oopMult: 0.72 };
    case "silver_csr":
    default:
      return { premiumMult: 1.0, oopMult: 1.0 };
  }
}

export interface HealthcareEstimateInput {
  year: number;
  primaryAge: number;
  spouseAge: number;
  primaryAlive: boolean;
  spouseAlive: boolean;
  isRetired: boolean;
  filingStatus: "mfj" | "single";
  stateCode: string;
  acaRatingAreaFactorOverride?: number;
  /** Gross income / MAGI BEFORE applying Notice 2026-5 Bronze HSA above-the-line deduction. */
  magiCents: Cents;
  /** Optional 2-year prior MAGI for Medicare IRMAA lookback (defaults to current magiCents if omitted). */
  irmaaLookbackMagiCents?: Cents;
  generalInflationFactor: number;
  /** Optional inflation factor relative to the statutory 2026/2027 FPL, HSA & IRMAA table year (prevents 2027 double-inflation). */
  tableInflationFactor?: number;
  healthcareInflationFactor: number;
  plan: HealthcarePlan;
}

/**
 * Deterministic 2026/2027 US healthcare estimator covering:
 * 1. Working years (employer-sponsored plan)
 * 2. Early-40s -> age-64 ACA bridge:
 *    - State-specific age curve (MA 2:1 vs federal 3:1 vs NY 1:1) & HI +15% FPL region
 *    - Notice 2026-5 Bronze+HSA above-the-line MAGI deduction ($8,750 family / $4,400 single in 2026)
 *    - Exact Rev. Proc. 2025-25 / 2026-26 PTC bands & hard 400% FPL cliff (Form 8962 4-decimal rounding)
 *    - CSR Actuarial Value tiers (94/87/73/70) + MA ConnectorCare (<=500% FPL) & Covered CA (<=150% FPL)
 * 3. Age 65+ individual spouse Medicare transition + CMS 2026/2027 2-yr lookback IRMAA tiers.
 */
export function estimateAnnualHealthcare(input: HealthcareEstimateInput): AcaEstimateOutput {
  const table = getFederalTaxTable(input.year);
  const stateProfile = getStateTaxProfile(input.stateCode);
  const aliveCount = (input.primaryAlive ? 1 : 0) + (input.spouseAlive ? 1 : 0);
  const householdSize: 1 | 2 = aliveCount >= 2 ? 2 : 1;
  const tableInflation = Math.max(0.5, input.tableInflationFactor ?? input.generalInflationFactor);

  const fplCents = getFplCents(
    householdSize,
    tableInflation,
    stateProfile.fplRegion,
    input.year,
  );
  const cliffMagiCents = fplCents * 4;
  const planTier = input.plan.acaPlanTier ?? "bronze_hsa";

  const acaEnrolleeCount =
    (input.primaryAlive && input.primaryAge < 65 ? 1 : 0) +
    (input.spouseAlive && input.spouseAge < 65 ? 1 : 0);
  const medicareEnrolleeCount =
    (input.primaryAlive && input.primaryAge >= 65 ? 1 : 0) +
    (input.spouseAlive && input.spouseAge >= 65 ? 1 : 0);

  const grossIncomeBeforeHsaCents = Math.max(0, Math.round(input.magiCents));

  // Notice 2026-5: ALL ACA Bronze & Catastrophic plans qualify for HSA contributions starting Jan 1, 2026!
  let bronzeHsaDeductionCents = 0;
  if (
    input.isRetired &&
    acaEnrolleeCount > 0 &&
    planTier === "bronze_hsa" &&
    (input.plan.useBronzeHsaDeduction ?? true) &&
    table.acaBronzeHsaEligible
  ) {
    const baseHsaLimit =
      acaEnrolleeCount >= 2 ? table.hsaLimitFamilyCents : table.hsaLimitSelfCents;
    const catchUpCount =
      (input.primaryAlive && input.primaryAge >= 55 && input.primaryAge < 65 ? 1 : 0) +
      (input.spouseAlive && input.spouseAge >= 55 && input.spouseAge < 65 ? 1 : 0);
    const totalHsaCap =
      Math.round(baseHsaLimit * tableInflation) + catchUpCount * table.hsaCatchUp55Cents;
    bronzeHsaDeductionCents = Math.min(grossIncomeBeforeHsaCents, totalHsaCap);
  }

  const effectiveMagiCents = Math.max(0, grossIncomeBeforeHsaCents - bronzeHsaDeductionCents);
  const fplRatio = fplCents > 0 ? effectiveMagiCents / fplCents : 0;
  const headroomToCliffCents = cliffMagiCents - effectiveMagiCents;
  const inMedicaidZone = stateProfile.medicaidExpansion && fplRatio > 0 && fplRatio < 1.38;

  if (!input.isRetired) {
    const employerCost = Math.round(
      input.plan.employerCoveredAnnualCostRealCents * input.healthcareInflationFactor,
    );
    return {
      year: input.year,
      primaryAge: input.primaryAge,
      spouseAge: input.spouseAge,
      stateCode: stateProfile.stateCode,
      regime: input.plan.acaSubsidyRegime,
      planTier,
      grossIncomeBeforeHsaCents,
      bronzeHsaDeductionCents: 0,
      magiCents: grossIncomeBeforeHsaCents,
      fplCents,
      fplPercent: Math.round(fplRatio * 1000) / 10,
      cliffMagiCents,
      headroomToCliffCents,
      csrTierLabel: "Employer Coverage",
      grossAcaPremiumCents: 0,
      acaSubsidyCents: 0,
      stateWrapSubsidyCents: 0,
      netAcaPremiumCents: 0,
      medicareAndIrmaaCents: 0,
      irmaaSurchargeOnlyCents: 0,
      outOfPocketCents: 0,
      totalHealthcareCostCents: employerCost,
      hitSubsidyCliff: false,
      inMedicaidZone: false,
    };
  }

  const ratingFactor = input.acaRatingAreaFactorOverride ?? stateProfile.defaultAcaRatingFactor;
  const age21AnnualNominal =
    input.plan.age21MonthlySilverBenchmarkRealCents * 12 * input.healthcareInflationFactor;

  let slcspBenchmarkCents = 0;
  if (input.primaryAlive && input.primaryAge < 65) {
    slcspBenchmarkCents += Math.round(
      age21AnnualNominal *
        ratingFactor *
        getAcaAgeFactor(input.primaryAge, stateProfile.acaAgeCurveType),
    );
  }
  if (input.spouseAlive && input.spouseAge < 65) {
    slcspBenchmarkCents += Math.round(
      age21AnnualNominal *
        ratingFactor *
        getAcaAgeFactor(input.spouseAge, stateProfile.acaAgeCurveType),
    );
  }

  const tierPricing = getPlanTierMultiplier(planTier);
  const grossSelectedPlanPremiumCents = Math.round(slcspBenchmarkCents * tierPricing.premiumMult);

  let acaSubsidyCents = 0;
  let stateWrapSubsidyCents = 0;
  let netAcaPremiumCents = grossSelectedPlanPremiumCents;
  let hitSubsidyCliff = false;

  if (acaEnrolleeCount > 0 && slcspBenchmarkCents > 0) {
    const contribFraction = getAcaContributionFraction(
      fplRatio,
      input.plan.acaSubsidyRegime,
      input.year,
    );

    if (contribFraction === null) {
      hitSubsidyCliff = true;
      acaSubsidyCents = 0;
    } else {
      const expectedContribution = Math.round(effectiveMagiCents * contribFraction);
      // Federal PTC is anchored to SLCSP, then applied against the selected metal tier (capped at gross premium)
      const rawPtc = Math.max(0, slcspBenchmarkCents - expectedContribution);
      acaSubsidyCents = Math.min(grossSelectedPlanPremiumCents, rawPtc);
    }

    // State-specific wrap-around subsidies (MA ConnectorCare <=500% FPL pilot; Covered CA <=150% FPL)
    if (input.plan.applyStateExchangeSubsidies ?? true) {
      if (stateProfile.stateCode === "CA" && fplRatio <= 1.5 && fplRatio >= 1.38) {
        // Covered CA 2026 State Premium Subsidy brings Silver benchmark contribution to $0 up to 150% FPL
        const extraNeeded = Math.max(0, grossSelectedPlanPremiumCents - acaSubsidyCents);
        stateWrapSubsidyCents = extraNeeded;
      } else if (stateProfile.stateCode === "MA" && fplRatio > 4.0 && fplRatio <= 5.0) {
        // MA ConnectorCare 500% FPL pilot softens the 400%-500% cliff to ~8.5% cap on benchmark
        const targetCap = Math.round(effectiveMagiCents * 0.085);
        stateWrapSubsidyCents = Math.max(0, grossSelectedPlanPremiumCents - targetCap);
        hitSubsidyCliff = false;
      }
    }

    netAcaPremiumCents = Math.max(
      0,
      grossSelectedPlanPremiumCents - acaSubsidyCents - stateWrapSubsidyCents,
    );
  }

  // CSR Actuarial Value & OOP estimate
  let csrTierLabel = "Standard Plan";
  let outOfPocketCents = 0;
  if (acaEnrolleeCount > 0) {
    const baseOop = Math.round(
      input.plan.acaAnnualOutOfPocketRealCents *
        input.healthcareInflationFactor *
        tierPricing.oopMult *
        (acaEnrolleeCount === 1 && aliveCount === 2 ? 0.55 : 1.0),
    );

    if (inMedicaidZone) {
      csrTierLabel = "Medicaid Zone (<138% FPL)";
      outOfPocketCents = Math.round(baseOop * 0.15);
    } else if (planTier === "silver_csr" && fplRatio <= 1.5) {
      csrTierLabel = "Silver 94% AV (Max CSR)";
      outOfPocketCents = Math.round(baseOop * 0.25);
    } else if (planTier === "silver_csr" && fplRatio <= 2.0) {
      csrTierLabel = "Silver 87% AV (Strong CSR)";
      outOfPocketCents = Math.round(baseOop * 0.45);
    } else if (planTier === "silver_csr" && fplRatio <= 2.5) {
      csrTierLabel = "Silver 73% AV (Modest CSR)";
      outOfPocketCents = Math.round(baseOop * 0.75);
    } else if (planTier === "bronze_hsa") {
      csrTierLabel = "Bronze + HSA (Notice 2026-5)";
      outOfPocketCents = baseOop;
    } else if (planTier === "gold") {
      csrTierLabel = "Gold (Low Deductible)";
      outOfPocketCents = baseOop;
    } else {
      csrTierLabel = "Standard Silver 70% AV";
      outOfPocketCents = baseOop;
    }
  } else if (medicareEnrolleeCount > 0) {
    csrTierLabel = "Original Medicare + Medigap";
  }

  // Medicare Part B + Medigap + Part D + 2-year MAGI lookback IRMAA
  let medicareAndIrmaaCents = 0;
  let irmaaSurchargeOnlyCents = 0;
  if (medicareEnrolleeCount > 0) {
    const baseMedicarePerPerson = Math.round(
      input.plan.medicareAnnualPerPersonRealCents * input.healthcareInflationFactor,
    );
    const irmaaPerPerson = estimateIrmaaPerPersonCents(
      input.irmaaLookbackMagiCents ?? effectiveMagiCents,
      input.filingStatus,
      tableInflation,
      input.year,
    );
    irmaaSurchargeOnlyCents = medicareEnrolleeCount * irmaaPerPerson;
    medicareAndIrmaaCents = medicareEnrolleeCount * baseMedicarePerPerson + irmaaSurchargeOnlyCents;
  }

  const totalHealthcareCostCents = netAcaPremiumCents + outOfPocketCents + medicareAndIrmaaCents;

  return {
    year: input.year,
    primaryAge: input.primaryAge,
    spouseAge: input.spouseAge,
    stateCode: stateProfile.stateCode,
    regime: input.plan.acaSubsidyRegime,
    planTier,
    grossIncomeBeforeHsaCents,
    bronzeHsaDeductionCents,
    magiCents: effectiveMagiCents,
    fplCents,
    fplPercent: Math.round(fplRatio * 1000) / 10,
    cliffMagiCents,
    headroomToCliffCents,
    csrTierLabel,
    grossAcaPremiumCents: grossSelectedPlanPremiumCents,
    acaSubsidyCents,
    stateWrapSubsidyCents,
    netAcaPremiumCents,
    medicareAndIrmaaCents,
    irmaaSurchargeOnlyCents,
    outOfPocketCents,
    totalHealthcareCostCents,
    hitSubsidyCliff,
    inMedicaidZone,
  };
}

export interface AcaMagiSweepParams {
  year?: number;
  primaryAge: number;
  spouseAge: number;
  stateCode: string;
  plan: HealthcarePlan;
  /** Fraction of income coming from ordinary income vs. LTCG (0 = 100% LTCG, 1 = 100% ordinary/Roth conversion). */
  ordinaryIncomeShare?: number;
  minIncomeCents?: Cents;
  maxIncomeCents?: Cents;
  stepCents?: Cents;
}

export interface AcaMagiSweepResult {
  year: number;
  stateCode: string;
  stateName: string;
  acaAgeCurveType: AcaAgeCurveType;
  conformsToFederalHsa: boolean;
  fplCents: Cents;
  cliffMagiCents: Cents;
  safeBufferTargetMagiCents: Cents;
  bronzeHsaDeductionMaxCents: Cents;
  stateAcaSubsidyNote?: string;
  points: AcaMagiSweepPoint[];
}

/**
 * Generates an interactive MAGI sweep curve showing exact taxes, ACA subsidies, net healthcare,
 * and true Effective Marginal Rate (EMR) across income levels — powering the ACA Cliff Explorer UI and MCP tool.
 */
export function sweepAcaMagiCurve(params: AcaMagiSweepParams): AcaMagiSweepResult {
  const year = params.year ?? 2026;
  const stateProfile = getStateTaxProfile(params.stateCode);
  const fplCents = getFplCents(2, 1.0, stateProfile.fplRegion, year);
  const cliffMagiCents = fplCents * 4;
  const safeBufferTargetMagiCents = Math.max(0, cliffMagiCents - 250_000); // $2,500 safety buffer for uncapped clawback
  const ordShare = Math.max(0, Math.min(1, params.ordinaryIncomeShare ?? 0.5));

  const minCents = params.minIncomeCents ?? 2_500_000; // $25k
  const maxCents = params.maxIncomeCents ?? 13_500_000; // $135k
  const stepCents = params.stepCents ?? 250_000; // $2,500 increments

  const sampleGrid = new Set<number>();
  for (let inc = minCents; inc <= maxCents; inc += stepCents) {
    sampleGrid.add(inc);
  }
  // Ensure exact cliff boundaries & HSA-shifted cliff boundaries are present
  const probeTable = getFederalTaxTable(year);
  const maxHsa =
    params.plan.acaPlanTier === "bronze_hsa" && (params.plan.useBronzeHsaDeduction ?? true)
      ? probeTable.hsaLimitFamilyCents
      : 0;
  for (const exact of [
    Math.round(fplCents * 1.5),
    Math.round(fplCents * 2.0),
    Math.round(fplCents * 2.5),
    cliffMagiCents,
    cliffMagiCents + 10_000,
    cliffMagiCents + maxHsa,
    cliffMagiCents + maxHsa + 10_000,
  ]) {
    if (exact >= minCents && exact <= maxCents) sampleGrid.add(exact);
  }

  const sortedIncomes = [...sampleGrid].sort((a, b) => a - b);

  const evaluateAt = (grossIncomeCents: Cents) => {
    const hc = estimateAnnualHealthcare({
      year,
      primaryAge: params.primaryAge,
      spouseAge: params.spouseAge,
      primaryAlive: true,
      spouseAlive: true,
      isRetired: true,
      filingStatus: "mfj",
      stateCode: stateProfile.stateCode,
      magiCents: grossIncomeCents,
      generalInflationFactor: 1.0,
      healthcareInflationFactor: 1.0,
      plan: params.plan,
    });

    const ord = Math.round(grossIncomeCents * ordShare);
    const ltcg = grossIncomeCents - ord;
    const tax = estimateAnnualTaxes({
      taxYear: year,
      filingStatus: "mfj",
      stateCode: stateProfile.stateCode,
      ordinaryIncomeCents: ord,
      longTermCapitalGainsCents: ltcg,
      socialSecurityIncomeCents: 0,
      aboveTheLineHsaDeductionCents: hc.bronzeHsaDeductionCents,
      inflationFactor: 1.0,
    });

    return { hc, tax };
  };

  const deltaCents = 10_000; // $100 finite-difference probe for true marginal rate
  const points: AcaMagiSweepPoint[] = sortedIncomes.map((grossIncomeCents) => {
    const curr = evaluateAt(grossIncomeCents);
    const next = evaluateAt(grossIncomeCents + deltaCents);

    const dTax = next.tax.totalTaxCents - curr.tax.totalTaxCents;
    const dHc = next.hc.totalHealthcareCostCents - curr.hc.totalHealthcareCostCents;

    const rawTaxRate = dTax / deltaCents;
    const rawAcaRate = dHc / deltaCents;
    // Clamp displayed EMR at 150% (1.5) so cliff spikes read cleanly on chart without crushing normal 10-35% bands
    const clampedAcaRate = Math.max(-0.5, Math.min(1.5, rawAcaRate));
    const clampedTotalRate = Math.max(0, Math.min(1.5, rawTaxRate + clampedAcaRate));

    return {
      grossIncomeCents,
      effectiveMagiCents: curr.hc.magiCents,
      fplPercent: curr.hc.fplPercent,
      bronzeHsaDeductionCents: curr.hc.bronzeHsaDeductionCents,
      federalTaxCents: curr.tax.federalTaxCents,
      stateTaxCents: curr.tax.stateTaxCents,
      grossAcaPremiumCents: curr.hc.grossAcaPremiumCents,
      acaSubsidyCents: curr.hc.acaSubsidyCents,
      stateWrapSubsidyCents: curr.hc.stateWrapSubsidyCents,
      netAcaPremiumCents: curr.hc.netAcaPremiumCents,
      outOfPocketCents: curr.hc.outOfPocketCents,
      totalHealthcareCents: curr.hc.totalHealthcareCostCents,
      totalTaxAndHealthcareCents: curr.tax.totalTaxCents + curr.hc.totalHealthcareCostCents,
      csrTierLabel: curr.hc.csrTierLabel,
      hitSubsidyCliff: curr.hc.hitSubsidyCliff,
      inMedicaidZone: curr.hc.inMedicaidZone,
      effectiveMarginalRateTotal: Math.round(clampedTotalRate * 1000) / 1000,
      effectiveMarginalRateTaxOnly: Math.round(rawTaxRate * 1000) / 1000,
      effectiveMarginalRateAcaOnly: Math.round(clampedAcaRate * 1000) / 1000,
    };
  });

  return {
    year,
    stateCode: stateProfile.stateCode,
    stateName: stateProfile.stateName,
    acaAgeCurveType: stateProfile.acaAgeCurveType,
    conformsToFederalHsa: stateProfile.conformsToFederalHsa,
    fplCents,
    cliffMagiCents,
    safeBufferTargetMagiCents,
    bronzeHsaDeductionMaxCents: maxHsa,
    stateAcaSubsidyNote: stateProfile.stateAcaSubsidyNote,
    points,
  };
}
