import { describe, expect, it } from "vitest";
import { dollarsToCents, type HealthcarePlan } from "@defire/domain";
import {
  estimateAnnualHealthcare,
  getAcaAgeFactor,
  sweepAcaMagiCurve,
} from "../src/healthcare.js";

describe("early-40s US healthcare & 2026 ACA engine", () => {
  const baseSilverPlan: HealthcarePlan = {
    acaSubsidyRegime: "statutory_400_fpl_cliff",
    acaPlanTier: "silver_csr",
    useBronzeHsaDeduction: false,
    applyStateExchangeSubsidies: true,
    age21MonthlySilverBenchmarkRealCents: dollarsToCents(490),
    healthcareInflationRate: 0.05,
    acaAnnualOutOfPocketRealCents: dollarsToCents(5_000),
    medicareAnnualPerPersonRealCents: dollarsToCents(7_800),
    employerCoveredAnnualCostRealCents: dollarsToCents(4_800),
  };

  it("models MA custom 2:1 age curve significantly flatter than federal 3:1 curve", () => {
    expect(getAcaAgeFactor(64, "federal_3_to_1")).toBe(3.0);
    expect(getAcaAgeFactor(64, "ma_2_to_1")).toBe(2.0);
    expect(getAcaAgeFactor(60, "ma_2_to_1")).toBeLessThan(getAcaAgeFactor(60, "federal_3_to_1"));
    expect(getAcaAgeFactor(55, "community_rated_1_to_1")).toBe(1.0);
  });

  it("detects the 2026 400% FPL ACA subsidy cliff ($84,600) vs 8.5% enhanced cap", () => {
    const belowCliff = estimateAnnualHealthcare({
      year: 2026,
      primaryAge: 43,
      spouseAge: 42,
      primaryAlive: true,
      spouseAlive: true,
      isRetired: true,
      filingStatus: "mfj",
      stateCode: "CA",
      magiCents: dollarsToCents(82_000),
      generalInflationFactor: 1.0,
      healthcareInflationFactor: 1.0,
      plan: baseSilverPlan,
    });

    const aboveCliff = estimateAnnualHealthcare({
      year: 2026,
      primaryAge: 43,
      spouseAge: 42,
      primaryAlive: true,
      spouseAlive: true,
      isRetired: true,
      filingStatus: "mfj",
      stateCode: "CA",
      magiCents: dollarsToCents(86_000),
      generalInflationFactor: 1.0,
      healthcareInflationFactor: 1.0,
      plan: baseSilverPlan,
    });

    const aboveCliffEnhanced = estimateAnnualHealthcare({
      year: 2026,
      primaryAge: 43,
      spouseAge: 42,
      primaryAlive: true,
      spouseAlive: true,
      isRetired: true,
      filingStatus: "mfj",
      stateCode: "CA",
      magiCents: dollarsToCents(86_000),
      generalInflationFactor: 1.0,
      healthcareInflationFactor: 1.0,
      plan: { ...baseSilverPlan, acaSubsidyRegime: "enhanced_arp_ira" },
    });

    expect(belowCliff.fplCents).toBe(dollarsToCents(21_150));
    expect(belowCliff.cliffMagiCents).toBe(dollarsToCents(84_600));
    expect(belowCliff.hitSubsidyCliff).toBe(false);
    expect(belowCliff.acaSubsidyCents).toBeGreaterThan(0);

    expect(aboveCliff.hitSubsidyCliff).toBe(true);
    expect(aboveCliff.acaSubsidyCents).toBe(0);
    expect(aboveCliff.netAcaPremiumCents).toBeGreaterThan(belowCliff.netAcaPremiumCents);

    expect(aboveCliffEnhanced.hitSubsidyCliff).toBe(false);
    expect(aboveCliffEnhanced.acaSubsidyCents).toBeGreaterThan(0);
  });

  it("models Notice 2026-5 Bronze+HSA $8,750 MAGI deduction rescuing a couple from the 400% cliff", () => {
    // At $90,000 gross income: Silver loses 100% of subsidies (> $84,600),
    // but Bronze+HSA deducts $8,750 -> $81,250 effective MAGI -> stays under 400% cliff!
    const silverHit = estimateAnnualHealthcare({
      year: 2026,
      primaryAge: 52,
      spouseAge: 51,
      primaryAlive: true,
      spouseAlive: true,
      isRetired: true,
      filingStatus: "mfj",
      stateCode: "CA",
      magiCents: dollarsToCents(90_000),
      generalInflationFactor: 1.0,
      healthcareInflationFactor: 1.0,
      plan: baseSilverPlan,
    });

    const bronzeRescued = estimateAnnualHealthcare({
      year: 2026,
      primaryAge: 52,
      spouseAge: 51,
      primaryAlive: true,
      spouseAlive: true,
      isRetired: true,
      filingStatus: "mfj",
      stateCode: "CA",
      magiCents: dollarsToCents(90_000),
      generalInflationFactor: 1.0,
      healthcareInflationFactor: 1.0,
      plan: { ...baseSilverPlan, acaPlanTier: "bronze_hsa", useBronzeHsaDeduction: true },
    });

    expect(silverHit.hitSubsidyCliff).toBe(true);
    expect(bronzeRescued.bronzeHsaDeductionCents).toBe(dollarsToCents(8_750));
    expect(bronzeRescued.magiCents).toBe(dollarsToCents(81_250));
    expect(bronzeRescued.hitSubsidyCliff).toBe(false);
    expect(bronzeRescued.acaSubsidyCents).toBeGreaterThan(dollarsToCents(10_000));
  });

  it("models Hawaii +15% higher FPL ($97,280 cliff in 2026) and MA ConnectorCare 400-500% wrap", () => {
    const hiResident = estimateAnnualHealthcare({
      year: 2026,
      primaryAge: 45,
      spouseAge: 44,
      primaryAlive: true,
      spouseAlive: true,
      isRetired: true,
      filingStatus: "mfj",
      stateCode: "HI",
      magiCents: dollarsToCents(92_000),
      generalInflationFactor: 1.0,
      healthcareInflationFactor: 1.0,
      plan: baseSilverPlan,
    });

    expect(hiResident.fplCents).toBe(dollarsToCents(24_320));
    expect(hiResident.cliffMagiCents).toBe(dollarsToCents(97_280));
    expect(hiResident.hitSubsidyCliff).toBe(false);

    const maConnectorCare = estimateAnnualHealthcare({
      year: 2026,
      primaryAge: 50,
      spouseAge: 49,
      primaryAlive: true,
      spouseAlive: true,
      isRetired: true,
      filingStatus: "mfj",
      stateCode: "MA",
      magiCents: dollarsToCents(95_000), // ~449% FPL — softened by MA ConnectorCare pilot!
      generalInflationFactor: 1.0,
      healthcareInflationFactor: 1.0,
      plan: baseSilverPlan,
    });

    expect(maConnectorCare.hitSubsidyCliff).toBe(false);
    expect(maConnectorCare.stateWrapSubsidyCents).toBeGreaterThan(0);
  });

  it("transitions each spouse individually to Medicare at age 65 and applies CMS 2026 IRMAA lookback", () => {
    const splitTransition = estimateAnnualHealthcare({
      year: 2026,
      primaryAge: 65,
      spouseAge: 63,
      primaryAlive: true,
      spouseAlive: true,
      isRetired: true,
      filingStatus: "mfj",
      stateCode: "MA",
      magiCents: dollarsToCents(75_000),
      irmaaLookbackMagiCents: dollarsToCents(240_000), // Age-63 conversion > $218k MFJ Tier 1!
      generalInflationFactor: 1.0,
      healthcareInflationFactor: 1.0,
      plan: baseSilverPlan,
    });

    expect(splitTransition.grossAcaPremiumCents).toBeGreaterThan(0);
    // Tier 1 IRMAA = ($81.20 Part B + $14.50 Part D) * 12 = $1,148.40 for 1 Medicare spouse
    expect(splitTransition.irmaaSurchargeOnlyCents).toBe(dollarsToCents(1_148.4));
  });

  it("sweeps ACA MAGI curve and captures cliff EMR spike cleanly", () => {
    const sweep = sweepAcaMagiCurve({
      year: 2026,
      primaryAge: 48,
      spouseAge: 47,
      stateCode: "CA",
      plan: baseSilverPlan,
    });

    expect(sweep.cliffMagiCents).toBe(dollarsToCents(84_600));
    const atCliff = sweep.points.find((p) => p.grossIncomeCents === dollarsToCents(84_600));
    expect(atCliff).toBeDefined();
    expect(atCliff!.hitSubsidyCliff).toBe(false);
    // Stepping +$100 across $84,600 triggers capped cliff EMR spike (1.5)
    expect(atCliff!.effectiveMarginalRateTotal).toBeGreaterThanOrEqual(1.0);
  });
});
