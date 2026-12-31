import type { Cents, Mortgage, MortgagePayoffStrategy } from "@defire/domain";

export interface MortgageYearStepResult {
  startingBalanceCents: Cents;
  endingBalanceCents: Cents;
  scheduledPaymentsCents: Cents;
  extraPrincipalPaidCents: Cents;
  lumpSumPayoffCents: Cents;
  interestPaidCents: Cents;
  principalPaidCents: Cents;
  paidOffThisYear: boolean;
}

/**
 * Advances a single mortgage by 12 monthly compounding periods in integer cents.
 */
export function simulateMortgageYear(params: {
  balanceCents: Cents;
  annualInterestRate: number;
  monthlyPrincipalAndInterestCents: Cents;
  extraMonthlyPrincipalCents?: Cents;
  lumpSumPayoffCents?: Cents;
  payOffCompletely?: boolean;
}): MortgageYearStepResult {
  const startingBalanceCents = Math.max(0, Math.round(params.balanceCents));
  if (startingBalanceCents === 0) {
    return {
      startingBalanceCents: 0,
      endingBalanceCents: 0,
      scheduledPaymentsCents: 0,
      extraPrincipalPaidCents: 0,
      lumpSumPayoffCents: 0,
      interestPaidCents: 0,
      principalPaidCents: 0,
      paidOffThisYear: false,
    };
  }

  // Immediate full payoff at start of year (e.g., payoff_at_retirement)
  if (params.payOffCompletely) {
    return {
      startingBalanceCents,
      endingBalanceCents: 0,
      scheduledPaymentsCents: 0,
      extraPrincipalPaidCents: 0,
      lumpSumPayoffCents: startingBalanceCents,
      interestPaidCents: 0,
      principalPaidCents: startingBalanceCents,
      paidOffThisYear: true,
    };
  }

  let balance = startingBalanceCents;
  const monthlyRate = params.annualInterestRate / 12;
  const extraMonthly = Math.max(0, Math.round(params.extraMonthlyPrincipalCents ?? 0));
  let scheduledPaymentsCents = 0;
  let extraPrincipalPaidCents = 0;
  let interestPaidCents = 0;
  let principalPaidCents = 0;
  let lumpSumPaid = 0;

  if (params.lumpSumPayoffCents && params.lumpSumPayoffCents > 0) {
    lumpSumPaid = Math.min(balance, Math.round(params.lumpSumPayoffCents));
    balance -= lumpSumPaid;
    principalPaidCents += lumpSumPaid;
  }

  for (let month = 0; month < 12 && balance > 0; month++) {
    const interest = Math.round(balance * monthlyRate);
    const totalDueToClose = balance + interest;
    const basePayment = Math.min(
      Math.max(0, Math.round(params.monthlyPrincipalAndInterestCents)),
      totalDueToClose,
    );
    const basePrincipal = Math.max(0, basePayment - interest);

    interestPaidCents += interest;
    scheduledPaymentsCents += basePayment;
    principalPaidCents += basePrincipal;
    balance = Math.max(0, balance - basePrincipal);

    if (balance > 0 && extraMonthly > 0) {
      const appliedExtra = Math.min(balance, extraMonthly);
      balance -= appliedExtra;
      extraPrincipalPaidCents += appliedExtra;
      principalPaidCents += appliedExtra;
    }
  }

  return {
    startingBalanceCents,
    endingBalanceCents: balance,
    scheduledPaymentsCents,
    extraPrincipalPaidCents,
    lumpSumPayoffCents: lumpSumPaid,
    interestPaidCents,
    principalPaidCents,
    paidOffThisYear: startingBalanceCents > 0 && balance === 0,
  };
}

export interface MortgagePayoffComparisonRow {
  strategyLabel: string;
  strategy: MortgagePayoffStrategy;
  payoffYear: number;
  yearsRemaining: number;
  totalInterestCents: Cents;
  interestSavedVsKeepCents: Cents;
  annualCashFlowFreedAtRetirementCents: Cents;
  lumpSumRequiredAtRetirementCents: Cents;
}

/**
 * Pure standalone comparison of mortgage payoff strategies to help decide
 * whether to carry a mortgage into early-40s retirement or pay it off.
 */
export function analyzeMortgagePayoffStrategies(params: {
  mortgage: Mortgage;
  startYear: number;
  retirementYear: number;
  extraMonthlyTestCents?: Cents;
}): MortgagePayoffComparisonRow[] {
  const { mortgage, startYear, retirementYear } = params;
  const extraTest = params.extraMonthlyTestCents ?? 100_000; // $1,000/mo default comparison

  const strategies: Array<{ label: string; strategy: MortgagePayoffStrategy }> = [
    { label: "Keep Current Schedule", strategy: { type: "keep_schedule" } },
    {
      label: `Extra $${Math.round(extraTest / 100).toLocaleString("en-US")}/mo Principal`,
      strategy: { type: "extra_monthly", extraMonthlyPrincipalCents: extraTest },
    },
    {
      label: `Pay Off at Retirement (${retirementYear})`,
      strategy: { type: "payoff_at_retirement", fundingSource: "cash_then_taxable" },
    },
  ];

  const rawResults = strategies.map(({ label, strategy }) => {
    let balance = mortgage.remainingBalanceCents;
    let totalInterest = 0;
    let payoffYear = startYear;
    let lumpSumAtRetire = 0;
    let paymentInRetirementYear = 0;

    for (let offset = 0; offset < 45 && balance > 0; offset++) {
      const year = startYear + offset;
      const payOffNow = strategy.type === "payoff_at_retirement" && year === retirementYear;
      const extraMonthly =
        strategy.type === "extra_monthly" ? strategy.extraMonthlyPrincipalCents : 0;

      const step = simulateMortgageYear({
        balanceCents: balance,
        annualInterestRate: mortgage.annualInterestRate,
        monthlyPrincipalAndInterestCents: mortgage.monthlyPrincipalAndInterestCents,
        extraMonthlyPrincipalCents: extraMonthly,
        payOffCompletely: payOffNow,
      });

      totalInterest += step.interestPaidCents;
      if (payOffNow) {
        lumpSumAtRetire = step.lumpSumPayoffCents;
      }
      if (year === retirementYear) {
        paymentInRetirementYear = step.scheduledPaymentsCents + step.extraPrincipalPaidCents;
      }
      balance = step.endingBalanceCents;
      if (step.paidOffThisYear) {
        payoffYear = year;
      }
    }

    return {
      strategyLabel: label,
      strategy,
      payoffYear,
      yearsRemaining: Math.max(0, payoffYear - startYear + 1),
      totalInterestCents: totalInterest,
      lumpSumRequiredAtRetirementCents: lumpSumAtRetire,
      paymentInRetirementYear,
    };
  });

  const baselineInterest = rawResults[0]?.totalInterestCents ?? 0;
  const baselineRetirePayment = rawResults[0]?.paymentInRetirementYear ?? 0;

  return rawResults.map((row) => ({
    strategyLabel: row.strategyLabel,
    strategy: row.strategy,
    payoffYear: row.payoffYear,
    yearsRemaining: row.yearsRemaining,
    totalInterestCents: row.totalInterestCents,
    interestSavedVsKeepCents: Math.max(0, baselineInterest - row.totalInterestCents),
    annualCashFlowFreedAtRetirementCents: Math.max(
      0,
      baselineRetirePayment - row.paymentInRetirementYear,
    ),
    lumpSumRequiredAtRetirementCents: row.lumpSumRequiredAtRetirementCents,
  }));
}
