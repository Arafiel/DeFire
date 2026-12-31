"use client";

import { useEffect, useState } from "react";
import { CalendarClock, Landmark, Shield } from "lucide-react";
import type {
  AimePiaResult,
  CoupleClaimingMatrixCell,
  RothLadderPlanResult,
  Sepp72tOutput,
} from "@defire/engine";

export interface RothAndSsPayload {
  rothLadder: RothLadderPlanResult;
  sepp: Sepp72tOutput;
  socialSecurity: {
    solvencyMultiplier: number;
    primaryPia: AimePiaResult;
    spousePia: AimePiaResult;
    optimalByNpv: CoupleClaimingMatrixCell;
    optimalBySurvivorFloor: CoupleClaimingMatrixCell;
    split62And70: CoupleClaimingMatrixCell;
    bothAt62: CoupleClaimingMatrixCell;
    bothAt67: CoupleClaimingMatrixCell;
    bothAt70: CoupleClaimingMatrixCell;
  };
}

function fmtDollars(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export function RothAndSocialSecurityPanel({
  initialData,
}: {
  initialData: RothAndSsPayload;
}) {
  const [data, setData] = useState<RothAndSsPayload>(initialData);
  const [tradDollars, setTradDollars] = useState(950_000);
  const [annualConv, setAnnualConv] = useState(65_000);
  const [pYears, setPYears] = useState(19);
  const [sYears, setSYears] = useState(18);
  const [solvencyCut, setSolvencyCut] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const qs = new URLSearchParams({
          trad: String(tradDollars),
          conv: String(annualConv),
          pYears: String(pYears),
          sYears: String(sYears),
          solvencyCut: String(solvencyCut),
        });
        const res = await fetch(`/api/roth-ss?${qs.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          setData((await res.json()) as RothAndSsPayload);
        }
      } catch {
        // Ignore aborted fetches
      }
    }, 120);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [tradDollars, annualConv, pYears, sYears, solvencyCut]);

  const { rothLadder, sepp, socialSecurity: ss } = data;

  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Left Card: Early-40s Penalty-Free Bridge (Roth 5-Year Ladder vs. 72(t) SEPP) */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl space-y-5">
        <div className="border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold uppercase tracking-wider">
            <CalendarClock className="h-4 w-4" />
            <span>Early-40s Penalty-Free Access (Ages 43 &rarr; 59.5)</span>
          </div>
          <h2 className="mt-1 text-lg font-bold text-white">
            Roth 5-Year Conversion Ladder vs. 72(t) SEPP
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Models exact Form 8606 Jan 1 5-year FIFO seasoning and Notice 2022-6 § 72(t) SEPP (5%
            interest rate floor + Pub. 590-B Table I Single Life Expectancy).
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs">
          <div>
            <label className="flex justify-between text-slate-400">
              <span>Traditional 401k/IRA</span>
              <span className="font-semibold text-white">
                ${Math.round(tradDollars / 1000)}k
              </span>
            </label>
            <input
              type="range"
              min={300_000}
              max={2_500_000}
              step={50_000}
              value={tradDollars}
              onChange={(e) => setTradDollars(Number(e.target.value))}
              className="mt-1.5 w-full accent-sky-400"
            />
          </div>
          <div>
            <label className="flex justify-between text-slate-400">
              <span>Annual Roth Conversion</span>
              <span className="font-semibold text-emerald-300">
                ${Math.round(annualConv / 1000)}k/yr
              </span>
            </label>
            <input
              type="range"
              min={20_000}
              max={120_000}
              step={5_000}
              value={annualConv}
              onChange={(e) => setAnnualConv(Number(e.target.value))}
              className="mt-1.5 w-full accent-emerald-400"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-sky-500/25 bg-sky-950/20 p-3.5">
            <div className="text-[11px] font-semibold uppercase text-sky-300">
              5-Year Bridge Cash Needed
            </div>
            <div className="mt-1 tabular-nums text-xl font-bold text-white">
              {fmtDollars(rothLadder.fiveYearBridgeCashNeededCents)}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              First conversion rung unlocks <strong>Jan 1, {rothLadder.firstUnlockedYear}</strong>
            </div>
          </div>

          <div className="rounded-xl border border-indigo-500/25 bg-indigo-950/20 p-3.5">
            <div className="text-[11px] font-semibold uppercase text-indigo-300">
              72(t) SEPP Fixed Amort.
            </div>
            <div className="mt-1 tabular-nums text-xl font-bold text-white">
              {fmtDollars(sepp.fixedAmortizationAnnualCents)}
              <span className="text-xs font-normal text-slate-400">/yr</span>
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              RMD alt: {fmtDollars(sepp.rmdMethodAnnualCents)}/yr &middot; Locked{" "}
              <strong>{sepp.minimumLockInYears} yrs</strong> (Table I: {sepp.singleLifeExpectancyFactor})
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-2 pr-2">Year / Age</th>
                <th className="py-2 px-2 text-right">Convert</th>
                <th className="py-2 px-2 text-center">Unlocks</th>
                <th className="py-2 pl-2 text-right">Penalty-Free Pool</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {rothLadder.schedule.slice(0, 7).map((row) => (
                <tr key={row.year}>
                  <td className="py-2 pr-2 tabular-nums text-slate-200">
                    {row.year} <span className="text-slate-500">(Age {row.ownerAge})</span>
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums text-emerald-300">
                    {fmtDollars(row.conversionAmountCents)}
                  </td>
                  <td className="py-2 px-2 text-center tabular-nums text-sky-300">
                    Jan 1, {row.seasonedPenaltyFreeYear}
                  </td>
                  <td className="py-2 pl-2 text-right tabular-nums font-semibold text-white">
                    {fmtDollars(row.cumulativePenaltyFreeAccessibleCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right Card: Social Security 35-Year AIME & 78% Solvency Claiming Optimizer */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold uppercase tracking-wider">
              <Landmark className="h-4 w-4" />
              <span>SSA 35-Year AIME Bend Points &amp; Longevity Floor</span>
            </div>
            <h2 className="mt-1 text-lg font-bold text-white">
              Early-40s Social Security &amp; Survivor Optimizer
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Exact 2026 bend points ($1,286 / $7,749) showing why 18–19 working years still capture
              ~70%+ of max PIA, plus 2026 Trustees 78% solvency stress test.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs sm:grid-cols-3">
          <div>
            <label className="flex justify-between text-slate-400">
              <span>Primary Yrs</span>
              <span className="font-semibold text-white">{pYears} yrs</span>
            </label>
            <input
              type="range"
              min={10}
              max={35}
              value={pYears}
              onChange={(e) => setPYears(Number(e.target.value))}
              className="mt-1.5 w-full accent-amber-400"
            />
          </div>
          <div>
            <label className="flex justify-between text-slate-400">
              <span>Spouse Yrs</span>
              <span className="font-semibold text-white">{sYears} yrs</span>
            </label>
            <input
              type="range"
              min={10}
              max={35}
              value={sYears}
              onChange={(e) => setSYears(Number(e.target.value))}
              className="mt-1.5 w-full accent-amber-400"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-950/20 px-2.5 py-1.5 text-amber-200">
            <input
              type="checkbox"
              checked={solvencyCut}
              onChange={(e) => setSolvencyCut(e.target.checked)}
              className="accent-amber-400"
            />
            <span>
              <strong>78% Stress</strong>
              <span className="block text-[10px] text-amber-300/80">-22% OASI haircut</span>
            </span>
          </label>
        </div>

        {/* Bend Point PIA Summary */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="text-[11px] font-semibold uppercase text-slate-400">
              Primary PIA (FRA 67)
            </div>
            <div className="mt-1 tabular-nums text-lg font-bold text-white">
              {fmtDollars(Math.round(ss.primaryPia.monthlyPiaFullCents * ss.solvencyMultiplier))}
              <span className="text-xs font-normal text-slate-400">/mo</span>
            </div>
            <div className="mt-0.5 text-[11px] text-emerald-300">
              {(ss.primaryPia.pctOfMax35YrPia * 100).toFixed(0)}% of 35-yr max (
              {ss.primaryPia.zeroYearsIn35YrAverage} zero yrs)
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="text-[11px] font-semibold uppercase text-slate-400">
              Spouse PIA (FRA 67)
            </div>
            <div className="mt-1 tabular-nums text-lg font-bold text-white">
              {fmtDollars(Math.round(ss.spousePia.monthlyPiaFullCents * ss.solvencyMultiplier))}
              <span className="text-xs font-normal text-slate-400">/mo</span>
            </div>
            <div className="mt-0.5 text-[11px] text-emerald-300">
              {(ss.spousePia.pctOfMax35YrPia * 100).toFixed(0)}% of 35-yr max (
              {ss.spousePia.zeroYearsIn35YrAverage} zero yrs)
            </div>
          </div>
        </div>

        {/* Claiming Strategy Comparison Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-2 pr-2">Claiming Strategy</th>
                <th className="py-2 px-2 text-center">Ages</th>
                <th className="py-2 px-2 text-right">Survivor Floor</th>
                <th className="py-2 pl-2 text-right">Lifetime NPV (2% Real)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {[
                { label: "Optimal Lifetime NPV", cell: ss.optimalByNpv, highlight: true },
                { label: "Split (Higher 70 / Lower 62)", cell: ss.split62And70, highlight: false },
                { label: "Both Delay to 70", cell: ss.bothAt70, highlight: false },
                { label: "Both at FRA 67", cell: ss.bothAt67, highlight: false },
                { label: "Both Early at 62", cell: ss.bothAt62, highlight: false },
              ].map((row) => (
                <tr
                  key={row.label}
                  className={row.highlight ? "bg-emerald-950/20 font-semibold" : ""}
                >
                  <td className="py-2 pr-2 text-slate-100">
                    {row.highlight && (
                      <Shield className="mr-1 inline h-3.5 w-3.5 text-emerald-400" />
                    )}
                    {row.label}
                  </td>
                  <td className="py-2 px-2 text-center tabular-nums text-slate-300">
                    {row.cell.primaryClaimAge} / {row.cell.spouseClaimAge}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums text-amber-300">
                    {fmtDollars(row.cell.survivorMonthlyBenefitCents)}/mo
                  </td>
                  <td className="py-2 pl-2 text-right tabular-nums text-emerald-300">
                    {fmtDollars(row.cell.lifetimeRealNpvCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
