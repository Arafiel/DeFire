import { describe, expect, it } from "vitest";
import { dollarsToCents, type HealthcarePlan } from "@defire/domain";
import { estimateAnnualHealthcare, getAcaAgeFactor } from "../src/healthcare.js";

describe("early-40s US healthcare & ACA engine", () => {
  const basePlan: HealthcarePlan = {
    acaSubsidyRegime: "statutory_400_fpl_cliff",
    age21MonthlySilverBenchmarkRealCents: dollarsToCents(430),
    healthcareInflationRate: 0.05,
    acaAnnualOutOfPocketRealCents: dollarsToCents(5_000),
    medicareAnnualPerPersonRealCents: dollarsToCents(7_200),
    employerCoveredAnnualCostRealCents: dollarsToCents(4_800),
  };

  it("scales ACA premiums significantly from early 40s to age 60+", () => {
    expect(getAcaAgeFactor(42)).toBeLessThan(getAcaAgeFactor(52));
    expect(getAcaAgeFactor(52)).toBeLessThan(getAcaAgeFactor(62));
    expect(getAcaAgeFactor(64)).toBe(3.0);
  });

  it("detects the 400% FPL ACA subsidy cliff vs 8.5% enhanced cap", () => {
    // 2-person FPL in 2026 is ~$21,150 -> 400% FPL is ~$84,600.
    // Test MAGI just below ($80k) vs just above ($88k) the cliff.
    const belowCliff = estimateAnnualHealthcare({
      year: 2026,
      primaryAge: 43,
      spouseAge: 42,
      primaryAlive: true,
      spouseAlive: true,
      isRetired: true,
      filingStatus: "mfj",
      stateCode: "CA",
      magiCents: dollarsToCents(80_000),
      generalInflationFactor: 1.0,
      healthcareInflationFactor: 1.0,
      plan: basePlan,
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
      magiCents: dollarsToCents(88_000),
      generalInflationFactor: 1.0,
      healthcareInflationFactor: 1.0,
      plan: basePlan,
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
      magiCents: dollarsToCents(88_000),
      generalInflationFactor: 1.0,
      healthcareInflationFactor: 1.0,
      plan: { ...basePlan, acaSubsidyRegime: "enhanced_arp_ira" },
    });

    expect(belowCliff.hitSubsidyCliff).toBe(false);
    expect(belowCliff.acaSubsidyCents).toBeGreaterThan(0);

    expect(aboveCliff.hitSubsidyCliff).toBe(true);
    expect(aboveCliff.acaSubsidyCents).toBe(0);
    expect(aboveCliff.netAcaPremiumCents).toBeGreaterThan(belowCliff.netAcaPremiumCents);

    expect(aboveCliffEnhanced.hitSubsidyCliff).toBe(false);
    expect(aboveCliffEnhanced.acaSubsidyCents).toBeGreaterThan(0);
    expect(aboveCliffEnhanced.netAcaPremiumCents).toBeLessThan(aboveCliff.netAcaPremiumCents);
  });

  it("transitions each spouse individually to Medicare at age 65", () => {
    // Primary is 65 (Medicare), Spouse is 63 (still ACA)
    const splitTransition = estimateAnnualHealthcare({
      year: 2048,
      primaryAge: 65,
      spouseAge: 63,
      primaryAlive: true,
      spouseAlive: true,
      isRetired: true,
      filingStatus: "mfj",
      stateCode: "WA",
      magiCents: dollarsToCents(75_000),
      generalInflationFactor: 1.0,
      healthcareInflationFactor: 1.0,
      plan: basePlan,
    });

    expect(splitTransition.grossAcaPremiumCents).toBeGreaterThan(0);
    expect(splitTransition.medicareAndIrmaaCents).toBe(dollarsToCents(7_200));
  });
});
