import { describe, expect, it } from "vitest";
import { dollarsToCents, type Mortgage } from "@defire/domain";
import { analyzeMortgagePayoffStrategies, simulateMortgageYear } from "../src/mortgage.js";

describe("mortgage engine", () => {
  const sampleMortgage: Mortgage = {
    id: "m1",
    householdId: "h1",
    name: "Primary Mortgage",
    propertyName: "Home",
    propertyValueCents: dollarsToCents(850_000),
    remainingBalanceCents: dollarsToCents(400_000),
    annualInterestRate: 0.035,
    remainingTermMonths: 260,
    monthlyPrincipalAndInterestCents: dollarsToCents(2_200),
    annualEscrowAndCarryingCents: dollarsToCents(11_000),
    payoffStrategy: { type: "keep_schedule" },
  };

  it("reduces principal smoothly over a standard year", () => {
    const step = simulateMortgageYear({
      balanceCents: sampleMortgage.remainingBalanceCents,
      annualInterestRate: sampleMortgage.annualInterestRate,
      monthlyPrincipalAndInterestCents: sampleMortgage.monthlyPrincipalAndInterestCents,
    });

    expect(step.scheduledPaymentsCents).toBe(dollarsToCents(2_200) * 12);
    expect(step.interestPaidCents).toBeGreaterThan(dollarsToCents(13_000));
    expect(step.interestPaidCents).toBeLessThan(dollarsToCents(14_200));
    expect(step.endingBalanceCents).toBe(
      sampleMortgage.remainingBalanceCents - step.principalPaidCents,
    );
    expect(step.paidOffThisYear).toBe(false);
  });

  it("saves substantial interest and frees retirement cash flow when paid off at retirement", () => {
    const comparison = analyzeMortgagePayoffStrategies({
      mortgage: sampleMortgage,
      startYear: 2026,
      retirementYear: 2031,
      extraMonthlyTestCents: dollarsToCents(1_000),
    });

    const keep = comparison[0]!;
    const extra = comparison[1]!;
    const payoffAtFire = comparison[2]!;

    expect(extra.payoffYear).toBeLessThan(keep.payoffYear);
    expect(extra.interestSavedVsKeepCents).toBeGreaterThan(0);
    expect(payoffAtFire.payoffYear).toBe(2031);
    expect(payoffAtFire.interestSavedVsKeepCents).toBeGreaterThan(extra.interestSavedVsKeepCents);
    expect(payoffAtFire.annualCashFlowFreedAtRetirementCents).toBe(dollarsToCents(2_200) * 12);
    expect(payoffAtFire.lumpSumRequiredAtRetirementCents).toBeGreaterThan(0);
  });
});
