"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Info, Palmtree, ShieldAlert } from "lucide-react";
import type { ResidencyRiskEvaluation } from "@defire/engine";

function fmtDollars(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export function SnowbirdCorridorPanel({
  initialData,
}: {
  initialData: ResidencyRiskEvaluation;
}) {
  const [data, setData] = useState<ResidencyRiskEvaluation>(initialData);
  const [domicile, setDomicile] = useState<"MA" | "CA">(
    initialData.domicileStateCode === "CA" ? "CA" : "MA",
  );
  const [hiDays, setHiDays] = useState(120);
  const [housingMode, setHousingMode] = useState<"seasonal_rental" | "owned_secondary">(
    "seasonal_rental",
  );
  const [monthlyHousing, setMonthlyHousing] = useState(5200);

  useEffect(() => {
    let cancelled = false;
    const qs = new URLSearchParams({
      domicile,
      snowbirdState: "HI",
      days: String(hiDays),
      housingMode,
      monthlyHousing: String(monthlyHousing),
      netWorth: "2800000",
      hsaBalance: "82000",
    });

    fetch(`/api/residency-check?${qs.toString()}`)
      .then((r) => r.json())
      .then((json: ResidencyRiskEvaluation) => {
        if (!cancelled) setData(json);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [domicile, hiDays, housingMode, monthlyHousing]);

  const stayBreakdown = data.stayBreakdowns[0];

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
            <Palmtree className="h-4 w-4" />
            <span>Your Priority Corridor: MA → Optional CA + Hawaii Snowbirding</span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-white">
            Multi-State Domicile, HI 180-Day TAT &amp; Residency Audit Sandbox
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Test staying in Massachusetts vs. moving to California and sliding your annual Hawaii
            stay across the 180-day TAT exemption and 200-day residency threshold.
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Primary Domicile State
          </div>
          <div className="flex gap-2">
            {(["MA", "CA"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setDomicile(st)}
                className={`flex-1 rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                  domicile === st
                    ? "border-sky-400 bg-sky-500/20 text-sky-200"
                    : "border-slate-700 bg-slate-800/60 text-slate-300 hover:border-slate-600"
                }`}
              >
                {st === "MA" ? "Massachusetts (MA)" : "California (CA)"}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-400">
            {domicile === "MA"
              ? "5% flat (+4% >$1.108M), $2M estate tax, HSA conforms, 2:1 ACA curve."
              : "1–13.3%, $0 estate tax, 100% double step-up, HSA taxed, Kaiser CA↔HI."}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
            <span>Hawaii Days / Year</span>
            <span
              className={`tabular-nums font-bold ${
                hiDays > 200
                  ? "text-rose-400"
                  : hiDays >= 180
                    ? "text-emerald-400"
                    : "text-amber-300"
              }`}
            >
              {hiDays} days ({365 - hiDays}d in {domicile})
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={220}
            step={5}
            value={hiDays}
            onChange={(e) => setHiDays(Number(e.target.value))}
            className="mt-3 w-full accent-emerald-400 cursor-pointer"
          />
          <div className="mt-1 flex justify-between text-[11px] tabular-nums text-slate-500">
            <span>0d</span>
            <span>120d (TAT ~18.5%)</span>
            <span className="text-emerald-400">180–200d</span>
            <span className="text-rose-400">&gt;200d Tax Res</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Hawaii Housing Mode
          </div>
          <div className="flex gap-2">
            {[
              { id: "seasonal_rental" as const, label: "Seasonal Lease" },
              { id: "owned_secondary" as const, label: "Own 2nd Home" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setHousingMode(opt.id)}
                className={`flex-1 rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                  housingMode === opt.id
                    ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                    : "border-slate-700 bg-slate-800/60 text-slate-300 hover:border-slate-600"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-300">
            <span>Est. Monthly Cost:</span>
            <select
              aria-label="Monthly Hawaii Housing Cost"
              value={monthlyHousing}
              onChange={(e) => setMonthlyHousing(Number(e.target.value))}
              className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-xs tabular-nums"
            >
              <option value={4000}>$4,000/mo</option>
              <option value={5200}>$5,200/mo</option>
              <option value={6500}>$6,500/mo</option>
              <option value={8000}>$8,000/mo</option>
            </select>
          </div>
        </div>
      </div>

      {/* Cost & Tax Quick Summary */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
          <div className="text-xs text-slate-400">Est. Annual Hawaii Stay Cost</div>
          <div className="mt-1 tabular-nums text-xl font-bold text-white">
            {fmtDollars(data.totalSnowbirdAnnualCostCents)}
          </div>
          <div className="text-xs text-slate-400">
            {stayBreakdown && stayBreakdown.shortStayLodgingTaxCents > 0
              ? `Includes ${fmtDollars(stayBreakdown.shortStayLodgingTaxCents)} HI TAT+GET (<180d)`
              : hiDays >= 180 && housingMode === "seasonal_rental"
                ? "$0 HI TAT (≥180 consecutive day exemption)"
                : "Housing + round-trip travel"}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
          <div className="text-xs text-slate-400">State Estate Tax Threshold</div>
          <div className="mt-1 tabular-nums text-xl font-bold text-white">
            {data.estimatedStateEstateExemptionCents != null
              ? fmtDollars(data.estimatedStateEstateExemptionCents)
              : "None ($0 State)"}
          </div>
          <div className="text-xs text-slate-400">
            {data.estateTaxExposureFlag
              ? "Exposed above threshold on projected net worth"
              : "No state estate tax exposure in domicile"}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
          <div className="text-xs text-slate-400">HSA State Non-Conformity Drag</div>
          <div className="mt-1 tabular-nums text-xl font-bold text-white">
            {fmtDollars(data.hsaStateNonConformityAnnualDragCents)}/yr
          </div>
          <div className="text-xs text-slate-400">
            {data.hsaStateNonConformityAnnualDragCents > 0
              ? "CA taxes HSA contribs & internal yield"
              : "MA conforms cleanly to federal HSA"}
          </div>
        </div>
      </div>

      {/* Deterministic Findings Feed */}
      <div className="mt-5 space-y-2.5">
        {data.findings.map((f) => {
          const styles =
            f.severity === "critical"
              ? "border-rose-500/40 bg-rose-950/30 text-rose-100"
              : f.severity === "warning"
                ? "border-amber-500/40 bg-amber-950/25 text-amber-100"
                : f.severity === "opportunity"
                  ? "border-emerald-500/40 bg-emerald-950/20 text-emerald-100"
                  : "border-slate-700 bg-slate-800/40 text-slate-200";
          const Icon =
            f.severity === "critical"
              ? ShieldAlert
              : f.severity === "warning"
                ? AlertCircle
                : f.severity === "opportunity"
                  ? CheckCircle2
                  : Info;

          return (
            <div key={f.code} className={`flex items-start gap-3 rounded-xl border p-3.5 ${styles}`}>
              <Icon className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="text-xs leading-relaxed">
                <div className="font-semibold text-sm">{f.title}</div>
                <p className="mt-0.5 opacity-90">{f.detail}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
