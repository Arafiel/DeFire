import type { AcaEstimateOutput, Cents, HealthcarePlan } from "@defire/domain";
import { getStateTaxProfile } from "./taxes.js";

/**
 * CMS standard 3:1 ACA age rating curve approximation (age 21 = 1.000, age 64 = 3.000).
 * Captures the steep rise in premiums across an early-40s -> age-64 FIRE bridge.
 */
export function getAcaAgeFactor(age: number): number {
  if (age <= 21) return 1.0;
  if (age >= 64) return 3.0;
  const anchors: Array<[number, number]> = [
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
  for (let i = 0; i < anchors.length - 1; i++) {
    const [a0, f0] = anchors[i]!;
    const [a1, f1] = anchors[i + 1]!;
    if (age >= a0 && age <= a1) {
      const t = (age - a0) / (a1 - a0);
      return f0 + t * (f1 - f0);
    }
  }
  return 1.5;
}

/**
 * 2026 baseline Federal Poverty Level (FPL) in cents for contiguous US states.
 * 1 person: ~$15,650; 2 persons: ~$21,150.
 */
export function getFplCents(householdSize: 1 | 2, generalInflationFactor: number): Cents {
  const base2026 = householdSize === 2 ? 2_115_000 : 1_565_000;
  return Math.round(base2026 * Math.max(0.5, generalInflationFactor));
}

/**
 * Returns the maximum expected household contribution fraction of MAGI for the benchmark Silver plan.
 * Returns null when ineligible for subsidies (e.g., > 400% FPL under statutory cliff).
 */
function getAcaContributionFraction(
  fplRatio: number,
  regime: HealthcarePlan["acaSubsidyRegime"],
): number | null {
  if (regime === "enhanced_arp_ira") {
    if (fplRatio <= 1.5) return 0.0;
    if (fplRatio <= 2.0) return ((fplRatio - 1.5) / 0.5) * 0.02;
    if (fplRatio <= 2.5) return 0.02 + ((fplRatio - 2.0) / 0.5) * 0.02;
    if (fplRatio <= 3.0) return 0.04 + ((fplRatio - 2.5) / 0.5) * 0.02;
    if (fplRatio <= 4.0) return 0.06 + (fplRatio - 3.0) * 0.025;
    return 0.085; // 8.5% cap, no cliff
  }

  // statutory_400_fpl_cliff (hard cliff at 400% FPL!)
  if (fplRatio > 4.0) return null;
  if (fplRatio <= 1.33) return 0.02;
  if (fplRatio <= 1.5) return 0.03 + ((fplRatio - 1.33) / 0.17) * 0.01;
  if (fplRatio <= 2.0) return 0.04 + ((fplRatio - 1.5) / 0.5) * 0.025;
  if (fplRatio <= 2.5) return 0.065 + ((fplRatio - 2.0) / 0.5) * 0.018;
  if (fplRatio <= 3.0) return 0.083 + ((fplRatio - 2.5) / 0.5) * 0.015;
  return 0.0983; // ~9.83% up to 400% FPL, then hard cliff above 400%
}

/**
 * Estimates annual Medicare Part B + Part D IRMAA surcharge per enrolled spouse.
 */
function estimateIrmaaPerPersonCents(
  magiCents: Cents,
  filingStatus: "mfj" | "single",
  generalInflationFactor: number,
): Cents {
  const mfjMultiplier = filingStatus === "mfj" ? 2 : 1;
  const t1 = Math.round(10_600_000 * mfjMultiplier * generalInflationFactor);
  const t2 = Math.round(13_300_000 * mfjMultiplier * generalInflationFactor);
  const t3 = Math.round(16_700_000 * mfjMultiplier * generalInflationFactor);

  if (magiCents <= t1) return 0;
  if (magiCents <= t2) return Math.round(105_000 * generalInflationFactor); // ~$1,050/yr
  if (magiCents <= t3) return Math.round(265_000 * generalInflationFactor); // ~$2,650/yr
  return Math.round(430_000 * generalInflationFactor); // ~$4,300/yr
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
  magiCents: Cents;
  generalInflationFactor: number;
  healthcareInflationFactor: number;
  plan: HealthcarePlan;
}

/**
 * Deterministic US healthcare estimator covering:
 * 1. Working years (employer-sponsored plan)
 * 2. Early-40s -> age-64 ACA Marketplace bridge (individual age curves + MAGI subsidies + cliff detection)
 * 3. Age 65+ individual spouse transition to Medicare + IRMAA surcharges
 */
export function estimateAnnualHealthcare(input: HealthcareEstimateInput): AcaEstimateOutput {
  const aliveCount = (input.primaryAlive ? 1 : 0) + (input.spouseAlive ? 1 : 0);
  const householdSize: 1 | 2 = aliveCount >= 2 ? 2 : 1;
  const fplCents = getFplCents(householdSize, input.generalInflationFactor);
  const fplRatio = fplCents > 0 ? input.magiCents / fplCents : 0;

  if (!input.isRetired) {
    const employerCost = Math.round(
      input.plan.employerCoveredAnnualCostRealCents * input.healthcareInflationFactor,
    );
    return {
      year: input.year,
      primaryAge: input.primaryAge,
      spouseAge: input.spouseAge,
      stateCode: input.stateCode,
      regime: input.plan.acaSubsidyRegime,
      magiCents: Math.max(0, input.magiCents),
      fplCents,
      fplPercent: Math.round(fplRatio * 1000) / 10,
      grossAcaPremiumCents: 0,
      acaSubsidyCents: 0,
      netAcaPremiumCents: 0,
      medicareAndIrmaaCents: 0,
      outOfPocketCents: 0,
      totalHealthcareCostCents: employerCost,
      hitSubsidyCliff: false,
    };
  }

  const stateProfile = getStateTaxProfile(input.stateCode);
  const ratingFactor = input.acaRatingAreaFactorOverride ?? stateProfile.defaultAcaRatingFactor;
  const age21AnnualNominal =
    input.plan.age21MonthlySilverBenchmarkRealCents * 12 * input.healthcareInflationFactor;

  let grossAcaPremiumCents = 0;
  let acaEnrolleeCount = 0;
  let medicareEnrolleeCount = 0;

  if (input.primaryAlive) {
    if (input.primaryAge < 65) {
      grossAcaPremiumCents += Math.round(
        age21AnnualNominal * ratingFactor * getAcaAgeFactor(input.primaryAge),
      );
      acaEnrolleeCount += 1;
    } else {
      medicareEnrolleeCount += 1;
    }
  }

  if (input.spouseAlive) {
    if (input.spouseAge < 65) {
      grossAcaPremiumCents += Math.round(
        age21AnnualNominal * ratingFactor * getAcaAgeFactor(input.spouseAge),
      );
      acaEnrolleeCount += 1;
    } else {
      medicareEnrolleeCount += 1;
    }
  }

  let acaSubsidyCents = 0;
  let netAcaPremiumCents = grossAcaPremiumCents;
  let hitSubsidyCliff = false;

  if (acaEnrolleeCount > 0 && grossAcaPremiumCents > 0) {
    const contribFraction = getAcaContributionFraction(fplRatio, input.plan.acaSubsidyRegime);
    if (contribFraction === null) {
      hitSubsidyCliff = true;
      acaSubsidyCents = 0;
      netAcaPremiumCents = grossAcaPremiumCents;
    } else {
      const expectedContribution = Math.round(Math.max(0, input.magiCents) * contribFraction);
      acaSubsidyCents = Math.max(0, grossAcaPremiumCents - expectedContribution);
      netAcaPremiumCents = Math.max(0, grossAcaPremiumCents - acaSubsidyCents);
    }
  }

  // Out-of-pocket medical budget while on ACA (CSR reduces OOP below 250% FPL)
  let outOfPocketCents = 0;
  if (acaEnrolleeCount > 0) {
    const baseOop = Math.round(
      input.plan.acaAnnualOutOfPocketRealCents *
        input.healthcareInflationFactor *
        (acaEnrolleeCount === 1 && aliveCount === 2 ? 0.55 : 1.0),
    );
    const csrDiscount = fplRatio < 2.0 ? 0.45 : fplRatio < 2.5 ? 0.7 : 1.0;
    outOfPocketCents = Math.round(baseOop * csrDiscount);
  }

  let medicareAndIrmaaCents = 0;
  if (medicareEnrolleeCount > 0) {
    const baseMedicarePerPerson = Math.round(
      input.plan.medicareAnnualPerPersonRealCents * input.healthcareInflationFactor,
    );
    const irmaaPerPerson = estimateIrmaaPerPersonCents(
      input.magiCents,
      input.filingStatus,
      input.generalInflationFactor,
    );
    medicareAndIrmaaCents = medicareEnrolleeCount * (baseMedicarePerPerson + irmaaPerPerson);
  }

  const totalHealthcareCostCents = netAcaPremiumCents + outOfPocketCents + medicareAndIrmaaCents;

  return {
    year: input.year,
    primaryAge: input.primaryAge,
    spouseAge: input.spouseAge,
    stateCode: input.stateCode,
    regime: input.plan.acaSubsidyRegime,
    magiCents: Math.max(0, input.magiCents),
    fplCents,
    fplPercent: Math.round(fplRatio * 1000) / 10,
    grossAcaPremiumCents,
    acaSubsidyCents,
    netAcaPremiumCents,
    medicareAndIrmaaCents,
    outOfPocketCents,
    totalHealthcareCostCents,
    hitSubsidyCliff,
  };
}
