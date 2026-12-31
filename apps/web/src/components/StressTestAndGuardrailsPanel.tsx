"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, AlertTriangle, CheckCircle2, Gauge, ShieldAlert } from "lucide-react";
import type { MonteCarloResult, RiskBasedGuardrailsResult } from "@defire/engine";

export interface StressTestPayload {
  historical: {
    totalCohortsTested: number;
    fullUnwrappedCohortsTested: number;
    historicalSuccessRate: number;
    unwrappedSuccessRate: number;
    initialWithdrawalRate: number;
    medianEndingRealCents: number;
    worstCohort: {
      startYear: number;
      label: string;
      succeeded: boolean;
      failureYearOffset: number | null;
      endingPortfolioRealCents: number;
      minPortfolioRealCents: number;
    };
    keyNamedCohorts: Array<{
      startYear: number;
      label: string;
      succeeded: boolean;
      failureYearOffset: number | null;
      endingPortfolioRealCents: number;
      minPortfolioRealCents: number;
      wrappedBeyond2025: boolean;
    }>;
  };
  monteCarlo: MonteCarloResult;
  guardrails: RiskBasedGuardrailsResult;
}

function fmtDollars(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

function fmtCompact(dollars: number): string {
  if (dollars >= 1_000_000) return `$${(dollars / 1_000_000).toFixed(1)}M`;
  if (dollars >= 1_000) return `$${Math.round(dollars / 1_000)}k`;
  return `$${Math.round(dollars)}`;
}

export function StressTestAndGuardrailsPanel({
  initialData,
}: {
  initialData: StressTestPayload;
}) {
  const [data, setData] = useState<StressTestPayload>(initialData);
  const [portfolio, setPortfolio] = useState(2_800_000);
  const [spending, setSpending] = useState(96_000);
  const [horizon, setHorizon] = useState(50);
  const [equity, setEquity] = useState(0.8);
  const [bondTent, setBondTent] = useState(false);
  const [includeSs, setIncludeSs] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const qs = new URLSearchParams({
          portfolio: String(portfolio),
          spending: String(spending),
          horizon: String(horizon),
          equity: String(equity),
          bondTent: String(bondTent),
          includeSs: String(includeSs),
        });
        const res = await fetch(`/api/stress-test?${qs.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          setData((await res.json()) as StressTestPayload);
        }
      } catch {
        // Ignore cancelled requests while dragging sliders
      } finally {
        setLoading(false);
      }
    }, 120);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [portfolio, spending, horizon, equity, bondTent, includeSs]);

  const g = data.guardrails;
  const h = data.historical;
  const mc = data.monteCarlo;

  const fanSeries = mc.fanChart.map((pt) => ({
    yearOffset: pt.yearOffset,
    ageLabel: `Yr ${pt.yearOffset}`,
    p10: Math.round(pt.p10RealCents / 100),
    p25: Math.round(pt.p25RealCents / 100),
    p50: Math.round(pt.p50RealCents / 100),
    p75: Math.round(pt.p75RealCents / 100),
    p90: Math.round(pt.p90RealCents / 100),
  }));

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
            <Gauge className="h-4 w-4" />
            <span>Post-Retirement Guardrails &amp; 1928–2025 Sequence-of-Returns Stress Test</span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-white">
            Risk-Based Paycheck Guardrails &amp; Historical Market Shock Lab
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Powered by 98 years of NYU Stern Damodaran S&amp;P 500 + 10-Yr Treasury returns &amp;
            BLS CPI-U inflation (seeded 3-year block-bootstrap Monte Carlo).
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span
            className={`rounded-full px-3 py-1 font-semibold ${
              g.status === "prosperity_raise_ready"
                ? "bg-emerald-500/15 text-emerald-300"
                : g.status === "preservation_cut_needed"
                  ? "bg-rose-500/15 text-rose-300"
                  : "bg-sky-500/15 text-sky-300"
            }`}
          >
            {g.status === "prosperity_raise_ready"
              ? "Prosperity Zone (+10% Raise Ready)"
              : g.status === "preservation_cut_needed"
                ? "Preservation Alert (-10% Cut Recommended)"
                : "Inside Safe Guardrail Corridor"}
          </span>
          {loading && <span className="text-slate-400">Recalculating...</span>}
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4 md:grid-cols-3 lg:grid-cols-6">
        <div>
          <label className="flex justify-between text-xs text-slate-400">
            <span>FIRE Portfolio</span>
            <span className="font-semibold text-white">{fmtCompact(portfolio)}</span>
          </label>
          <input
            type="range"
            min={1_000_000}
            max={6_000_000}
            step={100_000}
            value={portfolio}
            onChange={(e) => setPortfolio(Number(e.target.value))}
            className="mt-2 w-full accent-emerald-400"
          />
        </div>

        <div>
          <label className="flex justify-between text-xs text-slate-400">
            <span>Annual Real Spend</span>
            <span className="font-semibold text-white">{fmtCompact(spending)}</span>
          </label>
          <input
            type="range"
            min={50_000}
            max={200_000}
            step={2_000}
            value={spending}
            onChange={(e) => setSpending(Number(e.target.value))}
            className="mt-2 w-full accent-sky-400"
          />
        </div>

        <div>
          <label className="flex justify-between text-xs text-slate-400">
            <span>Horizon</span>
            <span className="font-semibold text-white">{horizon} yrs</span>
          </label>
          <input
            type="range"
            min={30}
            max={55}
            step={5}
            value={horizon}
            onChange={(e) => setHorizon(Number(e.target.value))}
            className="mt-2 w-full accent-indigo-400"
          />
        </div>

        <div>
          <label className="flex justify-between text-xs text-slate-400">
            <span>Target Equity</span>
            <span className="font-semibold text-white">{Math.round(equity * 100)}%</span>
          </label>
          <input
            type="range"
            min={0.5}
            max={1.0}
            step={0.05}
            value={equity}
            onChange={(e) => setEquity(Number(e.target.value))}
            className="mt-2 w-full accent-amber-400"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs text-slate-200">
          <input
            type="checkbox"
            checked={bondTent}
            onChange={(e) => setBondTent(e.target.checked)}
            className="accent-emerald-400"
          />
          <span>
            <strong>Bond Tent</strong>
            <span className="block text-[10px] text-slate-400">60/40 &rarr; {Math.round(equity * 100)}% over 10y</span>
          </span>
        </label>

        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs text-slate-200">
          <input
            type="checkbox"
            checked={includeSs}
            onChange={(e) => setIncludeSs(e.target.checked)}
            className="accent-sky-400"
          />
          <span>
            <strong>SS Backstop</strong>
            <span className="block text-[10px] text-slate-400">+$48k/yr at Yr 25</span>
          </span>
        </label>
      </div>

      {/* Guardrail Monthly Paycheck & Trigger Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Monthly Retirement Paycheck
          </div>
          <div className="mt-1 tabular-nums text-2xl font-bold text-white">
            {fmtDollars(g.currentMonthlyPaycheckRealCents)}
            <span className="text-xs font-normal text-slate-400">/mo</span>
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Initial WR:{" "}
            <strong className="text-sky-300">{(g.currentWithdrawalRate * 100).toFixed(2)}%</strong>{" "}
            &middot; MC Success:{" "}
            <strong className="text-emerald-300">{(mc.successRate * 100).toFixed(1)}%</strong>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
            Upper Prosperity Trigger (+10% Raise)
          </div>
          <div className="mt-1 tabular-nums text-xl font-bold text-emerald-200">
            {fmtDollars(g.upperGuardrailPortfolioRealCents)}
          </div>
          <div className="mt-1 text-xs text-slate-300">
            Paycheck rises to{" "}
            <strong>{fmtDollars(g.upperRaiseMonthlyPaycheckRealCents)}/mo</strong> (
            {g.upsideToRaisePct > 0
              ? `+${(g.upsideToRaisePct * 100).toFixed(0)}% upside`
              : "Active now"}
            )
          </div>
        </div>

        <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
            Lower Preservation Trigger (-10% Cut)
          </div>
          <div className="mt-1 tabular-nums text-xl font-bold text-amber-200">
            {fmtDollars(g.lowerGuardrailPortfolioRealCents)}
          </div>
          <div className="mt-1 text-xs text-slate-300">
            <strong>{(g.downsideBufferPct * 100).toFixed(0)}% crash buffer</strong> before trimming
            to {fmtDollars(g.lowerCutMonthlyPaycheckRealCents)}/mo
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Published SWR Benchmarks
          </div>
          <div className="mt-1 text-sm text-slate-200 space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">ERN CAPE-35 SWR:</span>
              <span className="tabular-nums font-semibold text-sky-300">
                {(g.capeAdjustedSwr * 100).toFixed(2)}% ({fmtDollars(g.capeAdjustedAnnualSpendingRealCents)})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Bogleheads VPW:</span>
              <span className="tabular-nums font-semibold text-indigo-300">
                {(g.vpwRate * 100).toFixed(2)}% ({fmtDollars(g.vpwAnnualSpendingRealCents)})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Unwrapped History:</span>
              <span className="tabular-nums font-semibold text-emerald-300">
                {(h.unwrappedSuccessRate * 100).toFixed(1)}% ({h.fullUnwrappedCohortsTested} cohorts)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Monte Carlo Percentile Fan Chart */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <Activity className="h-4 w-4 text-sky-400" />
            <span>
              Block-Bootstrap Monte Carlo Fan Chart ({mc.iterations} Paths, 3-Yr Blocks, Real
              Today&apos;s $)
            </span>
          </div>
          <div className="flex gap-4 text-xs text-slate-400">
            <span>
              P10 End: <strong className="text-amber-300">{fmtDollars(mc.p10EndingRealCents)}</strong>
            </span>
            <span>
              P50 Median: <strong className="text-sky-300">{fmtDollars(mc.p50EndingRealCents)}</strong>
            </span>
            <span>
              P90 Upside: <strong className="text-emerald-300">{fmtDollars(mc.p90EndingRealCents)}</strong>
            </span>
          </div>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={fanSeries} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="ageLabel"
                stroke="#94a3b8"
                fontSize={11}
                interval={Math.max(4, Math.floor(horizon / 10))}
              />
              <YAxis
                stroke="#94a3b8"
                fontSize={11}
                tickFormatter={(v) => fmtCompact(Number(v ?? 0))}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  borderRadius: "10px",
                  fontSize: "12px",
                }}
                formatter={(value, name) => [
                  fmtCompact(Number(value ?? 0)),
                  String(name ?? "").toUpperCase(),
                ]}
              />
              <Area
                type="monotone"
                dataKey="p90"
                stroke="#10b981"
                fill="#10b981"
                fillOpacity={0.08}
                strokeWidth={1.5}
              />
              <Area
                type="monotone"
                dataKey="p50"
                stroke="#38bdf8"
                fill="#38bdf8"
                fillOpacity={0.18}
                strokeWidth={2.5}
              />
              <Area
                type="monotone"
                dataKey="p10"
                stroke="#f59e0b"
                fill="#f59e0b"
                fillOpacity={0.15}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Named Historical Sequence-of-Returns Shock Cards */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-200">
            Historical Shock Replays (Exact 1928–2025 US Returns &amp; CPI-U)
          </h3>
          <span className="text-xs text-slate-400">
            Worst historical start year:{" "}
            <strong className="text-amber-300">{h.worstCohort.label}</strong>
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {h.keyNamedCohorts.map((c) => (
            <div
              key={c.startYear}
              className={`rounded-xl border p-4 ${
                c.succeeded
                  ? "border-emerald-500/25 bg-emerald-950/15"
                  : "border-rose-500/35 bg-rose-950/20"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">{c.label}</span>
                {c.succeeded ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
                )}
              </div>
              <div className="mt-2 text-xs text-slate-300 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-400">Outcome:</span>
                  <span
                    className={`font-semibold ${c.succeeded ? "text-emerald-300" : "text-rose-300"}`}
                  >
                    {c.succeeded ? `Survived ${horizon}y` : `Depleted Yr ${c.failureYearOffset}`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Lowest Balance:</span>
                  <span className="tabular-nums font-medium text-slate-200">
                    {fmtDollars(c.minPortfolioRealCents)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Ending Real:</span>
                  <span className="tabular-nums font-semibold text-white">
                    {fmtDollars(c.endingPortfolioRealCents)}
                  </span>
                </div>
              </div>
              {c.wrappedBeyond2025 && (
                <div className="mt-2 flex items-center gap-1 text-[10px] text-slate-400">
                  <AlertTriangle className="h-3 w-3 text-amber-400" />
                  <span>Wrapped past 2025 into 1928+ history</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
