import type { Cents } from "@defire/domain";
import {
  HISTORICAL_US_MARKET_DATA,
  computeRealPortfolioReturn,
  type HistoricalMarketYear,
} from "./historical-data.js";

/**
 * Seeded Mulberry32 deterministic PRNG (zero Math.random() calls).
 * Satisfies AGENTS.md Invariant #3 ("Zero randomness unless seeded PRNG is passed explicitly").
 */
export function createSeededPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Early Retirement Now (Karsten Jeske) CAPE-based Safe Withdrawal Rate formula:
 * SWR = a + b / CAPE
 * Default parameters for a 50-year early-40s horizon (75/25 to 80/20): a = 1.75%, b = 0.50.
 * Example: CAPE 35 -> 0.0175 + 0.50/35 = 3.18%; CAPE 20 -> 4.25%.
 */
export function computeCapeAdjustedSwr(capeRatio: number, a = 0.0175, b = 0.5): number {
  const safeCape = Math.max(5, capeRatio);
  return Math.max(0.015, Math.min(0.07, a + b / safeCape));
}

/**
 * Bogleheads Variable Percentage Withdrawal (VPW) exact closed-form rate.
 * Uses beginning-of-year annuity payment factor:
 *   r_p = equityWeight * 0.05 + (1 - equityWeight) * 0.019  (Bogleheads standard real expected returns)
 *   PMT_beg(r_p, n, -1, 0) = (r_p / (1 - (1 + r_p)^(-n))) / (1 + r_p)
 */
export function computeVpwRate(
  remainingYears: number,
  equityWeight: number,
  realStockReturn = 0.05,
  realBondReturn = 0.019,
): number {
  const n = Math.max(1, Math.round(remainingYears));
  if (n === 1) return 1.0;
  const eq = Math.max(0, Math.min(1, equityWeight));
  const r = eq * realStockReturn + (1 - eq) * realBondReturn;
  if (Math.abs(r) < 1e-9) return 1 / n;
  const pmtEnd = r / (1 - Math.pow(1 + r, -n));
  return pmtEnd / (1 + r);
}

export interface BondTentGlidepath {
  /** Starting equity allocation at retirement Year 0 (e.g., 0.60 = 60% stocks / 40% bonds). */
  startEquityWeight: number;
  /** Target equity allocation after glidepath completes (e.g., 0.80 = 80% stocks / 20% bonds). */
  endEquityWeight: number;
  /** Number of years over which equity ramps linearly from start -> end (e.g., 10 years). */
  rampYears: number;
}

export function getEquityWeightForYear(
  yearIndex: number,
  baseEquityWeight: number,
  glidepath?: BondTentGlidepath,
): number {
  if (!glidepath || glidepath.rampYears <= 0) return baseEquityWeight;
  if (yearIndex <= 0) return glidepath.startEquityWeight;
  if (yearIndex >= glidepath.rampYears) return glidepath.endEquityWeight;
  const t = yearIndex / glidepath.rampYears;
  return glidepath.startEquityWeight + t * (glidepath.endEquityWeight - glidepath.startEquityWeight);
}

export interface SupplementalRealCashFlow {
  /** Retirement year offset (0 = first year of retirement) when cash flow begins. */
  startYearOffset: number;
  /** Optional inclusive end offset (null/undefined = through end of horizon). */
  endYearOffset?: number | null;
  /** Annual real cash flow in cents (+ for inflow like Social Security/pension, - for lump expense/LTC). */
  annualRealAmountCents: Cents;
}

export interface StressTestParams {
  initialPortfolioRealCents: Cents;
  annualSpendingRealCents: Cents;
  horizonYears: number;
  equityWeight: number;
  /** Optional Bond Tent rising equity glidepath (overrides static equityWeight when provided). */
  bondTent?: BondTentGlidepath;
  /** Annual fund expense ratio (default 0.0005 = 5 bps). */
  annualFeeRate?: number;
  /** Optional real supplemental inflows/outflows (e.g., Social Security at offset 25, LTC at offset 48). */
  supplementalCashFlows?: SupplementalRealCashFlow[];
}

export interface HistoricalCohortReplay {
  startYear: number;
  label: string;
  succeeded: boolean;
  failureYearOffset: number | null;
  endingPortfolioRealCents: Cents;
  minPortfolioRealCents: Cents;
  /** True when the sequence extended beyond 2025 by wrapping cleanly to 1928. */
  wrappedBeyond2025: boolean;
  yearlyRealBalancesCents: Cents[];
}

export interface HistoricalStressTestResult {
  totalCohortsTested: number;
  fullUnwrappedCohortsTested: number;
  historicalSuccessRate: number;
  unwrappedSuccessRate: number;
  initialWithdrawalRate: number;
  worstCohort: HistoricalCohortReplay;
  medianEndingRealCents: Cents;
  keyNamedCohorts: HistoricalCohortReplay[];
  allCohorts: HistoricalCohortReplay[];
}

function simulateSingleRealSequence(
  sequence: HistoricalMarketYear[],
  params: StressTestParams,
): {
  succeeded: boolean;
  failureYearOffset: number | null;
  endingPortfolioRealCents: Cents;
  minPortfolioRealCents: Cents;
  yearlyRealBalancesCents: Cents[];
} {
  const fee = params.annualFeeRate ?? 0.0005;
  const flows = params.supplementalCashFlows ?? [];
  let balance = Math.max(0, Math.round(params.initialPortfolioRealCents));
  let minBalance = balance;
  let failureYearOffset: number | null = null;
  const yearlyRealBalancesCents: Cents[] = [balance];

  for (let yr = 0; yr < params.horizonYears; yr++) {
    let netExternalFlow = 0;
    for (const f of flows) {
      if (yr >= f.startYearOffset && (f.endYearOffset == null || yr <= f.endYearOffset)) {
        netExternalFlow += f.annualRealAmountCents;
      }
    }

    // Beginning-of-year spending draw (conservative FIRE convention: you fund year's living expenses first)
    const netDraw = Math.max(0, params.annualSpendingRealCents - netExternalFlow);
    const surplus = Math.max(0, netExternalFlow - params.annualSpendingRealCents);

    if (balance < netDraw) {
      balance = 0;
      if (failureYearOffset === null) failureYearOffset = yr + 1;
      minBalance = 0;
      yearlyRealBalancesCents.push(0);
      continue;
    }

    balance = balance - netDraw + surplus;

    const eqWeight = getEquityWeightForYear(yr, params.equityWeight, params.bondTent);
    const marketYear = sequence[yr % sequence.length]!;
    const realReturn = computeRealPortfolioReturn(marketYear, eqWeight, fee);

    balance = Math.max(0, Math.round(balance * (1 + realReturn)));
    if (balance < minBalance) minBalance = balance;
    yearlyRealBalancesCents.push(balance);
  }

  return {
    succeeded: failureYearOffset === null && balance > 0,
    failureYearOffset,
    endingPortfolioRealCents: balance,
    minPortfolioRealCents: minBalance,
    yearlyRealBalancesCents,
  };
}

const NAMED_COHORT_LABELS: Record<number, string> = {
  1929: "1929 Great Depression",
  1966: "1966 Stagflation Decade",
  1973: "1973 Oil & Inflation Shock",
  2000: "2000 Dot-Com + GFC Lost Decade",
  2022: "2022 Rate & Inflation Dual Shock",
};

/**
 * Runs rolling historical sequence-of-returns stress tests across 1928–2025 US market history.
 * Explicitly returns full-length unwrapped stats (1928..2025-horizon+1) PLUS wrapped cohorts so
 * recent shocks (2000, 2022) can be stress-tested over a 50-year early-40s horizon.
 */
export function runHistoricalStressTest(params: StressTestParams): HistoricalStressTestResult {
  const n = HISTORICAL_US_MARKET_DATA.length;
  const horizon = Math.max(1, Math.round(params.horizonYears));
  const allCohorts: HistoricalCohortReplay[] = [];

  for (let startIdx = 0; startIdx < n; startIdx++) {
    const startYear = HISTORICAL_US_MARKET_DATA[startIdx]!.year;
    const wrappedBeyond2025 = startIdx + horizon > n;
    const seq: HistoricalMarketYear[] = [];
    for (let yr = 0; yr < horizon; yr++) {
      seq.push(HISTORICAL_US_MARKET_DATA[(startIdx + yr) % n]!);
    }

    const sim = simulateSingleRealSequence(seq, params);
    allCohorts.push({
      startYear,
      label: NAMED_COHORT_LABELS[startYear] ?? `${startYear} Cohort`,
      succeeded: sim.succeeded,
      failureYearOffset: sim.failureYearOffset,
      endingPortfolioRealCents: sim.endingPortfolioRealCents,
      minPortfolioRealCents: sim.minPortfolioRealCents,
      wrappedBeyond2025,
      yearlyRealBalancesCents: sim.yearlyRealBalancesCents,
    });
  }

  const unwrapped = allCohorts.filter((c) => !c.wrappedBeyond2025);
  const successCount = allCohorts.filter((c) => c.succeeded).length;
  const unwrappedSuccessCount = unwrapped.filter((c) => c.succeeded).length;

  const sortedEnding = [...allCohorts]
    .map((c) => c.endingPortfolioRealCents)
    .sort((a, b) => a - b);
  const medianEndingRealCents = sortedEnding[Math.floor(sortedEnding.length / 2)] ?? 0;

  // Worst cohort: earliest failure year first, then lowest ending balance
  const worstCohort = [...allCohorts].sort((a, b) => {
    const aFail = a.failureYearOffset ?? Number.MAX_SAFE_INTEGER;
    const bFail = b.failureYearOffset ?? Number.MAX_SAFE_INTEGER;
    if (aFail !== bFail) return aFail - bFail;
    return a.endingPortfolioRealCents - b.endingPortfolioRealCents;
  })[0]!;

  const namedYears = [1929, 1966, 2000, 2022];
  const keyNamedCohorts = namedYears
    .map((yr) => allCohorts.find((c) => c.startYear === yr))
    .filter((c): c is HistoricalCohortReplay => c != null);

  const initialWithdrawalRate =
    params.initialPortfolioRealCents > 0
      ? params.annualSpendingRealCents / params.initialPortfolioRealCents
      : 0;

  return {
    totalCohortsTested: allCohorts.length,
    fullUnwrappedCohortsTested: unwrapped.length,
    historicalSuccessRate: allCohorts.length > 0 ? successCount / allCohorts.length : 0,
    unwrappedSuccessRate: unwrapped.length > 0 ? unwrappedSuccessCount / unwrapped.length : 0,
    initialWithdrawalRate,
    worstCohort,
    medianEndingRealCents,
    keyNamedCohorts,
    allCohorts,
  };
}

export interface MonteCarloParams extends StressTestParams {
  /** Number of simulated lifetime paths (default 500 for sub-50ms interactive response). */
  iterations?: number;
  /** Contiguous historical block length in years (default 3 to preserve inflation/drawdown autocorrelation). */
  blockSizeYears?: number;
  /** Deterministic PRNG seed (default 20260401). */
  seed?: number;
}

export interface MonteCarloYearFanPoint {
  yearOffset: number;
  p10RealCents: Cents;
  p25RealCents: Cents;
  p50RealCents: Cents;
  p75RealCents: Cents;
  p90RealCents: Cents;
}

export interface MonteCarloResult {
  iterations: number;
  blockSizeYears: number;
  seed: number;
  horizonYears: number;
  successRate: number;
  p10EndingRealCents: Cents;
  p50EndingRealCents: Cents;
  p90EndingRealCents: Cents;
  fanChart: MonteCarloYearFanPoint[];
}

function percentileSorted(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor(p * (sorted.length - 1))));
  return sorted[idx]!;
}

/**
 * Seeded Block-Bootstrap Monte Carlo simulator.
 * Draws contiguous historical multi-year blocks (default 3 years) from 1928–2025 US history,
 * preserving fat tails, stock-bond correlation breaks (e.g. 2022), and inflation clustering.
 */
export function runBlockBootstrapMonteCarlo(params: MonteCarloParams): MonteCarloResult {
  const iterations = Math.max(50, Math.round(params.iterations ?? 500));
  const blockSize = Math.max(1, Math.min(10, Math.round(params.blockSizeYears ?? 3)));
  const seed = params.seed ?? 20260401;
  const horizon = Math.max(1, Math.round(params.horizonYears));
  const rng = createSeededPrng(seed);
  const n = HISTORICAL_US_MARKET_DATA.length;

  // Store balances per yearOffset across iterations to build percentile fan chart
  const balancesByYear: number[][] = Array.from({ length: horizon + 1 }, () => []);
  let successes = 0;

  for (let i = 0; i < iterations; i++) {
    const seq: HistoricalMarketYear[] = [];
    while (seq.length < horizon) {
      const startIdx = Math.floor(rng() * n);
      for (let b = 0; b < blockSize && seq.length < horizon; b++) {
        seq.push(HISTORICAL_US_MARKET_DATA[(startIdx + b) % n]!);
      }
    }

    const sim = simulateSingleRealSequence(seq, params);
    if (sim.succeeded) successes += 1;

    for (let yr = 0; yr <= horizon; yr++) {
      balancesByYear[yr]!.push(sim.yearlyRealBalancesCents[yr] ?? 0);
    }
  }

  const fanChart: MonteCarloYearFanPoint[] = balancesByYear.map((vals, yearOffset) => {
    const sorted = [...vals].sort((a, b) => a - b);
    return {
      yearOffset,
      p10RealCents: percentileSorted(sorted, 0.1),
      p25RealCents: percentileSorted(sorted, 0.25),
      p50RealCents: percentileSorted(sorted, 0.5),
      p75RealCents: percentileSorted(sorted, 0.75),
      p90RealCents: percentileSorted(sorted, 0.9),
    };
  });

  const lastFan = fanChart[fanChart.length - 1]!;
  return {
    iterations,
    blockSizeYears: blockSize,
    seed,
    horizonYears: horizon,
    successRate: successes / iterations,
    p10EndingRealCents: lastFan.p10RealCents,
    p50EndingRealCents: lastFan.p50RealCents,
    p90EndingRealCents: lastFan.p90RealCents,
    fanChart,
  };
}

export interface RiskBasedGuardrailsParams extends StressTestParams {
  /** Target steady-state probability of success (default 0.80 = 80%). */
  targetSuccessRate?: number;
  /** Upper prosperity trigger probability of success (default 0.95 = 95% -> +10% spending raise). */
  upperSuccessRate?: number;
  /** Lower preservation trigger probability of success (default 0.50 = 50% -> -10% spending cut). */
  lowerSuccessRate?: number;
  /** Adjustment step size when guardrail hits (default 0.10 = 10%). */
  adjustmentFraction?: number;
  /** Current Shiller CAPE ratio for ERN CAPE-adjusted SWR comparison (default 35). */
  currentCapeRatio?: number;
  seed?: number;
}

export interface RiskBasedGuardrailsResult {
  currentPortfolioRealCents: Cents;
  currentAnnualSpendingRealCents: Cents;
  currentMonthlyPaycheckRealCents: Cents;
  currentSuccessRate: number;
  currentWithdrawalRate: number;
  status: "prosperity_raise_ready" | "safe_corridor" | "preservation_cut_needed";
  /** Portfolio balance at which PoS reaches upperSuccessRate -> safe to take a raise. */
  upperGuardrailPortfolioRealCents: Cents;
  upperRaiseAnnualSpendingRealCents: Cents;
  upperRaiseMonthlyPaycheckRealCents: Cents;
  /** Portfolio balance at which PoS drops to lowerSuccessRate -> trim spending to protect plan. */
  lowerGuardrailPortfolioRealCents: Cents;
  lowerCutAnnualSpendingRealCents: Cents;
  lowerCutMonthlyPaycheckRealCents: Cents;
  /** Buffer (%) current portfolio can fall before hitting lower guardrail. */
  downsideBufferPct: number;
  /** Upside (%) current portfolio needs to reach upper prosperity raise trigger. */
  upsideToRaisePct: number;
  /** ERN CAPE-adjusted SWR benchmark for comparison. */
  capeAdjustedSwr: number;
  capeAdjustedAnnualSpendingRealCents: Cents;
  /** Bogleheads VPW benchmark for comparison. */
  vpwRate: number;
  vpwAnnualSpendingRealCents: Cents;
}

/**
 * Computes Risk-Based Guardrails (Income Lab / Guyton-Klinger inspired modern framework):
 * Translates opaque Monte Carlo probabilities into concrete portfolio-balance triggers
 * ("If your portfolio drops to $X, cut monthly paycheck by 10%; if it rises to $Y, take a 10% raise").
 */
export function computeRiskBasedGuardrails(
  params: RiskBasedGuardrailsParams,
): RiskBasedGuardrailsResult {
  const upperTarget = params.upperSuccessRate ?? 0.95;
  const lowerTarget = params.lowerSuccessRate ?? 0.5;
  const adj = params.adjustmentFraction ?? 0.1;
  const seed = params.seed ?? 20260401;
  const iterations = 300; // Fast & stable for binary search (~40ms total)

  const evalSuccessAtPortfolio = (portfolioCents: Cents): number => {
    const mc = runBlockBootstrapMonteCarlo({
      ...params,
      initialPortfolioRealCents: portfolioCents,
      iterations,
      seed,
    });
    return mc.successRate;
  };

  const currentSuccessRate = evalSuccessAtPortfolio(params.initialPortfolioRealCents);

  // Binary search portfolio balance where PoS crosses a target threshold (monotonically non-decreasing)
  const findPortfolioForSuccessRate = (targetRate: number): Cents => {
    let low = Math.max(10_000_000, Math.round(params.initialPortfolioRealCents * 0.25));
    let high = Math.max(low * 2, Math.round(params.initialPortfolioRealCents * 2.5));

    // Expand bounds if needed
    while (evalSuccessAtPortfolio(high) < targetRate && high < params.initialPortfolioRealCents * 6) {
      high = Math.round(high * 1.5);
    }
    while (evalSuccessAtPortfolio(low) > targetRate && low > 5_000_000) {
      low = Math.round(low * 0.6);
    }

    for (let step = 0; step < 12; step++) {
      const mid = Math.round((low + high) / 2);
      const rate = evalSuccessAtPortfolio(mid);
      if (rate < targetRate) {
        low = mid;
      } else {
        high = mid;
      }
    }
    return Math.round(((low + high) / 2) / 100_000) * 100_000; // Round to nearest $1,000
  };

  const upperGuardrailPortfolioRealCents = findPortfolioForSuccessRate(upperTarget);
  const lowerGuardrailPortfolioRealCents = Math.min(
    upperGuardrailPortfolioRealCents,
    findPortfolioForSuccessRate(lowerTarget),
  );

  let status: RiskBasedGuardrailsResult["status"] = "safe_corridor";
  if (currentSuccessRate >= upperTarget) {
    status = "prosperity_raise_ready";
  } else if (currentSuccessRate <= lowerTarget) {
    status = "preservation_cut_needed";
  }

  const currentMonthlyPaycheckRealCents = Math.round(params.annualSpendingRealCents / 12);
  const upperRaiseAnnualSpendingRealCents = Math.round(params.annualSpendingRealCents * (1 + adj));
  const lowerCutAnnualSpendingRealCents = Math.round(params.annualSpendingRealCents * (1 - adj));

  const downsideBufferPct =
    params.initialPortfolioRealCents > 0
      ? Math.max(
          0,
          (params.initialPortfolioRealCents - lowerGuardrailPortfolioRealCents) /
            params.initialPortfolioRealCents,
        )
      : 0;
  const upsideToRaisePct =
    params.initialPortfolioRealCents > 0
      ? Math.max(
          0,
          (upperGuardrailPortfolioRealCents - params.initialPortfolioRealCents) /
            params.initialPortfolioRealCents,
        )
      : 0;

  const capeAdjustedSwr = computeCapeAdjustedSwr(params.currentCapeRatio ?? 35);
  const vpwRate = computeVpwRate(params.horizonYears, params.equityWeight);

  return {
    currentPortfolioRealCents: params.initialPortfolioRealCents,
    currentAnnualSpendingRealCents: params.annualSpendingRealCents,
    currentMonthlyPaycheckRealCents,
    currentSuccessRate,
    currentWithdrawalRate:
      params.initialPortfolioRealCents > 0
        ? params.annualSpendingRealCents / params.initialPortfolioRealCents
        : 0,
    status,
    upperGuardrailPortfolioRealCents,
    upperRaiseAnnualSpendingRealCents,
    upperRaiseMonthlyPaycheckRealCents: Math.round(upperRaiseAnnualSpendingRealCents / 12),
    lowerGuardrailPortfolioRealCents,
    lowerCutAnnualSpendingRealCents,
    lowerCutMonthlyPaycheckRealCents: Math.round(lowerCutAnnualSpendingRealCents / 12),
    downsideBufferPct,
    upsideToRaisePct,
    capeAdjustedSwr,
    capeAdjustedAnnualSpendingRealCents: Math.round(
      params.initialPortfolioRealCents * capeAdjustedSwr,
    ),
    vpwRate,
    vpwAnnualSpendingRealCents: Math.round(params.initialPortfolioRealCents * vpwRate),
  };
}
