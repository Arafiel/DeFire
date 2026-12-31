"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, Calculator, HeartPulse, ShieldCheck, Sparkles } from "lucide-react";
import type { AcaMagiSweepResult } from "@defire/engine";

function fmtDollars(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

const STATE_OPTIONS = [
  { code: "MA", label: "MA", hint: "2:1 age curve · ConnectorCare" },
  { code: "CA", label: "CA", hint: "3:1 curve · HSA non-conforming" },
  { code: "HI", label: "HI", hint: "+15% FPL if domiciled" },
  { code: "WA", label: "WA", hint: "0% ordinary · 7% CGT >$290k" },
  { code: "FL", label: "FL", hint: "0% tax · BlueCard PPO" },
];

const AGE_PRESETS = [
  { label: "42 / 41 (FIRE Start)", primary: 42, spouse: 41 },
  { label: "52 / 51 (Mid-Bridge)", primary: 52, spouse: 51 },
  { label: "62 / 61 (Peak ACA)", primary: 62, spouse: 61 },
];

export function AcaMagiExplorer({ initialData }: { initialData: AcaMagiSweepResult }) {
  const [data, setData] = useState<AcaMagiSweepResult>(initialData);
  const [stateCode, setStateCode] = useState(initialData.stateCode);
  const [agePresetIdx, setAgePresetIdx] = useState(0);
  const [planTier, setPlanTier] = useState<"bronze_hsa" | "silver_csr" | "gold">("bronze_hsa");
  const [regime, setRegime] = useState<"statutory_400_fpl_cliff" | "enhanced_arp_ira">(
    "statutory_400_fpl_cliff",
  );
  const [selectedIncomeDollars, setSelectedIncomeDollars] = useState(82_000);
  const [loading, setLoading] = useState(false);

  const ages = AGE_PRESETS[agePresetIdx] ?? AGE_PRESETS[0]!;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const qs = new URLSearchParams({
      year: "2026",
      state: stateCode,
      primaryAge: String(ages.primary),
      spouseAge: String(ages.spouse),
      planTier,
      useBronzeHsa: planTier === "bronze_hsa" ? "true" : "false",
      regime,
      ordShare: "0.5",
    });

    fetch(`/api/aca-explorer?${qs.toString()}`)
      .then((r) => r.json())
      .then((json: AcaMagiSweepResult) => {
        if (!cancelled) {
          setData(json);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [stateCode, ages.primary, ages.spouse, planTier, regime]);

  const chartData = useMemo(
    () =>
      data.points.map((p) => ({
        income: Math.round(p.grossIncomeCents / 100),
        effectiveMagi: Math.round(p.effectiveMagiCents / 100),
        fplPercent: p.fplPercent,
        netHealthcare: Math.round(p.totalHealthcareCents / 100),
        subsidy: Math.round((p.acaSubsidyCents + p.stateWrapSubsidyCents) / 100),
        taxes: Math.round((p.federalTaxCents + p.stateTaxCents) / 100),
        emrTotalPct: Math.round(p.effectiveMarginalRateTotal * 1000) / 10,
        emrTaxPct: Math.round(p.effectiveMarginalRateTaxOnly * 1000) / 10,
        hitCliff: p.hitSubsidyCliff,
        raw: p,
      })),
    [data],
  );

  // Find closest sweep point to slider
  const activePoint = useMemo(() => {
    if (data.points.length === 0) return null;
    const targetCents = selectedIncomeDollars * 100;
    return data.points.reduce((best, curr) =>
      Math.abs(curr.grossIncomeCents - targetCents) < Math.abs(best.grossIncomeCents - targetCents)
        ? curr
        : best,
    );
  }, [data.points, selectedIncomeDollars]);

  const cliffDollars = Math.round(data.cliffMagiCents / 100);
  const safeTargetDollars = Math.round(data.safeBufferTargetMagiCents / 100);
  const headroomCents = activePoint ? data.cliffMagiCents - activePoint.effectiveMagiCents : 0;

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold uppercase tracking-wider">
            <HeartPulse className="h-4 w-4" />
            <span>2026 CPA &amp; Healthcare Brain</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
              <Calculator className="h-3 w-3 text-emerald-400" /> Deterministic Engine
            </span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-white">
            Early-40s ACA Subsidy Cliff &amp; Stealth Tax Explorer
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Drag your retirement income to see exact 2026 federal/state taxes, 400% FPL cliff loss
            (uncapped clawback), and Notice 2026-5 Bronze+HSA MAGI rescue.
          </p>
        </div>
        {loading ? (
          <span className="rounded-full bg-sky-500/15 px-3 py-1 text-xs font-medium text-sky-300">
            Recalculating…
          </span>
        ) : null}
      </div>

      {/* Controls Row */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Domicile State
          </div>
          <div className="flex flex-wrap gap-2">
            {STATE_OPTIONS.map((st) => (
              <button
                key={st.code}
                type="button"
                onClick={() => setStateCode(st.code)}
                className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                  stateCode === st.code
                    ? "border-sky-400 bg-sky-500/20 text-sky-200"
                    : "border-slate-700 bg-slate-800/60 text-slate-300 hover:border-slate-600"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            ACA Plan Tier (2026 Notice 2026-5)
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "bronze_hsa" as const, label: "Bronze + HSA (-$8,750 MAGI)" },
              { id: "silver_csr" as const, label: "Silver (CSR)" },
              { id: "gold" as const, label: "Gold" },
            ].map((tier) => (
              <button
                key={tier.id}
                type="button"
                onClick={() => setPlanTier(tier.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  planTier === tier.id
                    ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                    : "border-slate-700 bg-slate-800/60 text-slate-300 hover:border-slate-600"
                }`}
              >
                {tier.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Ages &amp; Law Regime
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Couple Ages"
              value={agePresetIdx}
              onChange={(e) => setAgePresetIdx(Number(e.target.value))}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200"
            >
              {AGE_PRESETS.map((p, idx) => (
                <option key={p.label} value={idx}>
                  {p.label}
                </option>
              ))}
            </select>
            <select
              aria-label="ACA Subsidy Regime"
              value={regime}
              onChange={(e) =>
                setRegime(e.target.value as "statutory_400_fpl_cliff" | "enhanced_arp_ira")
              }
              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200"
            >
              <option value="statutory_400_fpl_cliff">2026 Law: 400% Cliff</option>
              <option value="enhanced_arp_ira">What-If: 8.5% Cap</option>
            </select>
          </div>
        </div>
      </div>

      {/* Interactive Income Slider */}
      <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="magi-slider" className="text-sm font-medium text-slate-200">
            Simulated Retirement Gross Income (50% Ordinary / 50% LTCG):{" "}
            <span className="tabular-nums text-lg font-bold text-sky-300">
              ${selectedIncomeDollars.toLocaleString("en-US")}/yr
            </span>
          </label>
          <div className="flex flex-wrap gap-2 text-xs text-slate-400">
            <span>
              400% FPL Cliff:{" "}
              <strong className="tabular-nums text-amber-300">
                ${cliffDollars.toLocaleString("en-US")}
              </strong>
            </span>
            <span>&middot;</span>
            <span>
              Safe Target (Buffer):{" "}
              <strong className="tabular-nums text-emerald-300">
                ${safeTargetDollars.toLocaleString("en-US")}
              </strong>
            </span>
          </div>
        </div>
        <input
          id="magi-slider"
          type="range"
          min={25000}
          max={135000}
          step={1000}
          value={selectedIncomeDollars}
          onChange={(e) => setSelectedIncomeDollars(Number(e.target.value))}
          className="mt-3 w-full accent-sky-400 cursor-pointer"
        />
        <div className="mt-1 flex justify-between text-[11px] tabular-nums text-slate-500">
          <span>$25k</span>
          <span>$50k</span>
          <span>$75k</span>
          <span>$84.6k (400% FPL)</span>
          <span>$100k</span>
          <span>$135k</span>
        </div>
      </div>

      {/* Plain-English Headline Cards */}
      {activePoint ? (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div
            className={`rounded-xl border p-4 ${
              activePoint.hitSubsidyCliff
                ? "border-rose-500/50 bg-rose-950/30"
                : headroomCents < 300_000
                  ? "border-amber-500/50 bg-amber-950/30"
                  : "border-emerald-500/40 bg-emerald-950/20"
            }`}
          >
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-300">
              <span>ACA Cliff Status</span>
              {activePoint.hitSubsidyCliff ? (
                <AlertTriangle className="h-4 w-4 text-rose-400" />
              ) : (
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
              )}
            </div>
            <div className="mt-2 tabular-nums text-2xl font-bold text-white">
              {activePoint.hitSubsidyCliff
                ? "Over 400% Cliff"
                : `${fmtDollars(Math.max(0, headroomCents))} left`}
            </div>
            <p className="mt-1 text-xs text-slate-300">
              Effective MAGI:{" "}
              <strong className="tabular-nums">{fmtDollars(activePoint.effectiveMagiCents)}</strong>{" "}
              ({activePoint.fplPercent}% FPL)
              {activePoint.bronzeHsaDeductionCents > 0
                ? ` after -${fmtDollars(activePoint.bronzeHsaDeductionCents)} Bronze HSA deduction.`
                : "."}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Annual Net Healthcare (Premium + Est. OOP)
            </div>
            <div className="mt-2 tabular-nums text-2xl font-bold text-white">
              {fmtDollars(activePoint.totalHealthcareCents)}/yr
            </div>
            <p className="mt-1 text-xs text-slate-300">
              Subsidies:{" "}
              <strong className="tabular-nums text-emerald-300">
                {fmtDollars(activePoint.acaSubsidyCents + activePoint.stateWrapSubsidyCents)}
              </strong>{" "}
              &middot; Tier: <span className="text-sky-300">{activePoint.csrTierLabel}</span>
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
              <span>True Marginal Cost on Next $1,000</span>
              <Sparkles className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-2 tabular-nums text-2xl font-bold text-amber-300">
              {(activePoint.effectiveMarginalRateTotal * 100).toFixed(1)}%
            </div>
            <p className="mt-1 text-xs text-slate-300">
              Tax only:{" "}
              <strong className="tabular-nums">
                {(activePoint.effectiveMarginalRateTaxOnly * 100).toFixed(1)}%
              </strong>{" "}
              + ACA subsidy loss:{" "}
              <strong className="tabular-nums text-amber-300">
                {(activePoint.effectiveMarginalRateAcaOnly * 100).toFixed(1)}%
              </strong>
            </p>
          </div>
        </div>
      ) : null}

      {/* State-Specific Insight Callout */}
      {data.stateAcaSubsidyNote ? (
        <div className="mt-4 rounded-xl border border-sky-500/30 bg-sky-950/20 px-4 py-3 text-xs text-sky-200">
          <strong>
            {data.stateName} ({data.stateCode}) Rule Note:
          </strong>{" "}
          {data.stateAcaSubsidyNote}
          {!data.conformsToFederalHsa ? (
            <span className="ml-2 font-semibold text-amber-300">
              Note: {data.stateCode} does NOT deduct HSA contributions on your state return.
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Two Synchronized Recharts Panels */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <h3 className="text-sm font-semibold text-slate-200">
            Net Annual Healthcare Cost vs. ACA Subsidies ($)
          </h3>
          <p className="text-xs text-slate-400 mb-3">
            Watch the jump when income crosses the 400% FPL cliff (orange dashed line).
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="income"
                  tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                  stroke="#94a3b8"
                  fontSize={11}
                />
                <YAxis
                  tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                  stroke="#94a3b8"
                  fontSize={11}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                  formatter={(value, name) => [
                    `$${Number(value ?? 0).toLocaleString("en-US")}`,
                    String(name ?? ""),
                  ]}
                  labelFormatter={(label) => `Gross Income: $${Number(label).toLocaleString("en-US")}`}
                />
                <ReferenceLine
                  x={cliffDollars}
                  stroke="#fbbf24"
                  strokeDasharray="4 4"
                  label={{ value: "400% FPL", fill: "#fbbf24", fontSize: 10, position: "top" }}
                />
                <ReferenceLine x={selectedIncomeDollars} stroke="#38bdf8" strokeWidth={2} />
                <Area
                  type="monotone"
                  dataKey="netHealthcare"
                  name="Net Healthcare Cost"
                  stroke="#f43f5e"
                  fill="#f43f5e"
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="subsidy"
                  name="Total ACA Subsidy"
                  stroke="#34d399"
                  fill="#34d399"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <h3 className="text-sm font-semibold text-slate-200">
            Stealth Effective Marginal Rate (Tax + ACA Loss %)
          </h3>
          <p className="text-xs text-slate-400 mb-3">
            Exposes where pulling an extra $1,000 triggers 25%–35%+ hidden subsidy loss or cliff spikes.
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="income"
                  tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                  stroke="#94a3b8"
                  fontSize={11}
                />
                <YAxis
                  domain={[0, 150]}
                  tickFormatter={(v) => `${v}%`}
                  stroke="#94a3b8"
                  fontSize={11}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                  formatter={(value, name) => [`${Number(value ?? 0)}%`, String(name ?? "")]}
                  labelFormatter={(label) => `Gross Income: $${Number(label).toLocaleString("en-US")}`}
                />
                <ReferenceLine x={cliffDollars} stroke="#fbbf24" strokeDasharray="4 4" />
                <ReferenceLine x={selectedIncomeDollars} stroke="#38bdf8" strokeWidth={2} />
                <Area
                  type="stepAfter"
                  dataKey="emrTotalPct"
                  name="Total EMR (Tax + ACA)"
                  stroke="#fbbf24"
                  fill="#fbbf24"
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
                <Line
                  type="stepAfter"
                  dataKey="emrTaxPct"
                  name="Tax-Only Marginal Rate"
                  stroke="#38bdf8"
                  dot={false}
                  strokeWidth={2}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
}
