import { describe, expect, it } from "vitest";
import { dollarsToCents } from "@defire/domain";
import { computeTaxableSocialSecurityCents, estimateAnnualTaxes } from "../src/taxes.js";
import { evaluateResidencyAndSnowbirdRisk } from "../src/residency.js";

describe("2026 CPA tax rules & MA/CA/HI snowbird residency engine", () => {
  it("computes exact 2026 federal 0% LTCG stacking and unindexed 3.8% NIIT", () => {
    // 2026 MFJ: $32,200 std ded + $98,900 0% LTCG = $131,100 pure LTCG at $0 federal tax!
    const zeroTax = estimateAnnualTaxes({
      taxYear: 2026,
      filingStatus: "mfj",
      stateCode: "TX",
      ordinaryIncomeCents: 0,
      longTermCapitalGainsCents: dollarsToCents(131_100),
      socialSecurityIncomeCents: 0,
      inflationFactor: 1.0,
    });

    expect(zeroTax.federalTaxCents).toBe(0);
    expect(zeroTax.zeroPctLtcgRoomRemainingCents).toBe(0);

    // Above $250,000 MFJ triggers unindexed 3.8% NIIT
    const highGain = estimateAnnualTaxes({
      taxYear: 2026,
      filingStatus: "mfj",
      stateCode: "TX",
      ordinaryIncomeCents: dollarsToCents(100_000),
      longTermCapitalGainsCents: dollarsToCents(200_000),
      socialSecurityIncomeCents: 0,
      inflationFactor: 1.0,
    });
    // Excess over $250k = $50k -> NIIT = 3.8% * $50k = $1,900
    expect(highGain.niitTaxCents).toBe(dollarsToCents(1_900));
  });

  it("models closed-form IRS Pub. 915 Social Security tax torpedo", () => {
    const lowProv = computeTaxableSocialSecurityCents({
      filingStatus: "mfj",
      agiExcludingSsCents: dollarsToCents(10_000),
      grossSocialSecurityCents: dollarsToCents(30_000), // prov = $25k <= $32k -> $0 taxable
    });
    expect(lowProv).toBe(0);

    const highProv = computeTaxableSocialSecurityCents({
      filingStatus: "mfj",
      agiExcludingSsCents: dollarsToCents(80_000),
      grossSocialSecurityCents: dollarsToCents(40_000), // 85% cap = $34k
    });
    expect(highProv).toBe(dollarsToCents(34_000));
  });

  it("models CA HSA non-conformity vs MA HSA conformity & MA Millionaires' Surtax", () => {
    const caWithHsa = estimateAnnualTaxes({
      taxYear: 2026,
      filingStatus: "mfj",
      stateCode: "CA",
      ordinaryIncomeCents: dollarsToCents(120_000),
      longTermCapitalGainsCents: 0,
      socialSecurityIncomeCents: 0,
      aboveTheLineHsaDeductionCents: dollarsToCents(8_750),
      hsaInternalTaxableYieldCents: dollarsToCents(2_000),
      inflationFactor: 1.0,
    });

    const maWithHsa = estimateAnnualTaxes({
      taxYear: 2026,
      filingStatus: "mfj",
      stateCode: "MA",
      ordinaryIncomeCents: dollarsToCents(120_000),
      longTermCapitalGainsCents: 0,
      socialSecurityIncomeCents: 0,
      aboveTheLineHsaDeductionCents: dollarsToCents(8_750),
      hsaInternalTaxableYieldCents: dollarsToCents(2_000),
      inflationFactor: 1.0,
    });

    expect(caWithHsa.hsaNonConformityStateTaxCents).toBeGreaterThan(0);
    expect(maWithHsa.hsaNonConformityStateTaxCents).toBe(0);

    // MA 4% surtax applies above $1,107,750 in 2026
    const maHigh = estimateAnnualTaxes({
      taxYear: 2026,
      filingStatus: "mfj",
      stateCode: "MA",
      ordinaryIncomeCents: dollarsToCents(1_300_000),
      longTermCapitalGainsCents: 0,
      socialSecurityIncomeCents: 0,
      inflationFactor: 1.0,
    });
    // Base 5% on ($1.3M - $8.8k) + 4% on excess over $1,107,750
    expect(maHigh.stateTaxCents).toBeGreaterThan(dollarsToCents(70_000));
  });

  it("evaluates MA -> CA + HI snowbirding risks including 180-day TAT vs 200-day residency", () => {
    const shortHiStay = evaluateResidencyAndSnowbirdRisk({
      domicileStateCode: "MA",
      seasonalStays: [
        {
          id: "hi-winter",
          stateCode: "HI",
          plannedDays: 120,
          housingMode: "seasonal_rental",
          maintainsPermanentPlaceOfAbode: false,
          monthlyHousingCostRealCents: dollarsToCents(5_500),
          annualTravelCostRealCents: dollarsToCents(3_000),
          applyShortStayLodgingTax: true,
        },
      ],
      projectedNetWorthCents: dollarsToCents(3_200_000),
      hsaBalanceCents: dollarsToCents(80_000),
    });

    expect(shortHiStay.estateTaxExposureFlag).toBe(true); // > $2M MA estate tax!
    expect(shortHiStay.findings.some((f) => f.code === "HI_SHORT_STAY_TAT_SURCHARGE")).toBe(true);
    expect(shortHiStay.findings.some((f) => f.code === "MA_ACA_ADVANTAGE")).toBe(true);
    expect(shortHiStay.stayBreakdowns[0]!.shortStayLodgingTaxCents).toBeGreaterThan(
      dollarsToCents(3_500),
    );

    const sweetSpotCaHi = evaluateResidencyAndSnowbirdRisk({
      domicileStateCode: "CA",
      seasonalStays: [
        {
          id: "hi-185",
          stateCode: "HI",
          plannedDays: 185,
          housingMode: "seasonal_rental",
          maintainsPermanentPlaceOfAbode: false,
          monthlyHousingCostRealCents: dollarsToCents(5_500),
          annualTravelCostRealCents: dollarsToCents(2_500),
          applyShortStayLodgingTax: true,
        },
      ],
      projectedNetWorthCents: dollarsToCents(3_200_000),
      hsaBalanceCents: dollarsToCents(80_000),
    });

    expect(sweetSpotCaHi.estateTaxExposureFlag).toBe(false); // CA has $0 estate tax!
    expect(sweetSpotCaHi.hsaStateNonConformityAnnualDragCents).toBeGreaterThan(0);
    expect(sweetSpotCaHi.stayBreakdowns[0]!.shortStayLodgingTaxCents).toBe(0); // >= 180 days TAT exempt!
    expect(sweetSpotCaHi.findings.some((f) => f.code === "HI_180_199_SWEET_SPOT")).toBe(true);
    expect(sweetSpotCaHi.findings.some((f) => f.code === "CA_HI_KAISER_PORTABILITY")).toBe(true);
    expect(sweetSpotCaHi.findings.some((f) => f.code === "COMMUNITY_PROPERTY_DOUBLE_STEP_UP")).toBe(
      true,
    );

    const over200Hi = evaluateResidencyAndSnowbirdRisk({
      domicileStateCode: "CA",
      seasonalStays: [
        {
          id: "hi-210",
          stateCode: "HI",
          plannedDays: 210,
          housingMode: "seasonal_rental",
          maintainsPermanentPlaceOfAbode: false,
          monthlyHousingCostRealCents: dollarsToCents(5_500),
          annualTravelCostRealCents: dollarsToCents(2_500),
          applyShortStayLodgingTax: true,
        },
      ],
      projectedNetWorthCents: dollarsToCents(3_200_000),
    });
    expect(over200Hi.findings.some((f) => f.code === "STATUTORY_RESIDENCY_TRIGGERED")).toBe(true);
  });
});
