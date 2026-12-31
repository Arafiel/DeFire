"use client";

import { useState } from "react";
import {
  Compass,
  Eye,
  Home,
  Layers,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
} from "lucide-react";
import type {
  AcaMagiSweepResult,
  MortgagePayoffComparisonRow,
  ResidencyRiskEvaluation,
  ScenarioComparisonResult,
} from "@defire/engine";
import { AcaMagiExplorer } from "./AcaMagiExplorer";
import {
  RothAndSocialSecurityPanel,
  type RothAndSsPayload,
} from "./RothAndSocialSecurityPanel";
import { SnowbirdCorridorPanel } from "./SnowbirdCorridorPanel";
import {
  StressTestAndGuardrailsPanel,
  type StressTestPayload,
} from "./StressTestAndGuardrailsPanel";

function fmtDollars(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

interface RetirementWorkbenchProps {
  householdName: string;
  targetAgesLabel: string;
  longevityLabel: string;
  netWorthCents: number;
  investableCents: number;
  homeEquityCents: number;
  mortgageBalanceCents: number;
  mortgageLabel: string;
  comparison: ScenarioComparisonResult;
  mortgageAnalysis: MortgagePayoffComparisonRow[];
  initialAcaSweep: AcaMagiSweepResult;
  initialSnowbirdEval: ResidencyRiskEvaluation;
  initialStressTest: StressTestPayload;
  initialRothAndSs: RothAndSsPayload;
}

export function RetirementWorkbench(props: RetirementWorkbenchProps) {
  const [lens, setLens] = useState<"workbench" | "summary">("workbench");
  const baseline = props.comparison.entries[0]?.summary;

  return (
    <div className="min-h-screen bg-[#090e1a] text-slate-100">
      {/* Persistent Global Context Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-800/90 bg-[#090e1a]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-emerald-400 text-slate-950 font-black">
              DF
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white">DeFire</h1>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  2026 CPA Engine &middot; MA / CA / HI
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Retirement Readiness &amp; Post-Retirement Financial Management
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900 p-1 text-xs">
              <button
                type="button"
                onClick={() => setLens("summary")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition ${
                  lens === "summary"
                    ? "bg-sky-500/20 text-sky-200"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Eye className="h-3.5 w-3.5" /> At-a-Glance
              </button>
              <button
                type="button"
                onClick={() => setLens("workbench")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition ${
                  lens === "workbench"
                    ? "bg-sky-500/20 text-sky-200"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> Workbench
              </button>
            </div>
            <span className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-300">
              Today&apos;s $ (Real)
            </span>
            <span className="rounded-lg border border-emerald-500/30 bg-emerald-950/30 px-3 py-1.5 text-xs font-medium text-emerald-300">
              MCP Ready (12 Tools)
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-6 py-8">
        {/* Demo Data Reminder Banner */}
        <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 px-4 py-3 text-xs text-amber-200">
          <strong>Synthetic MA/CA/HI Demo Household Active:</strong> Exploring retirement readiness
          and post-retirement tax/ACA/snowbird mechanics with placeholder balances in local{" "}
          <code className="rounded bg-amber-950/60 px-1 py-0.5">./data/defire.db</code>. Next
          phase connects Monarch Money CSV/MCP and account editing.
        </div>

        {/* 4 Executive Summary KPI Cards (Visible in Both At-a-Glance & Workbench) */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
              <span>Readiness Status</span>
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-emerald-300">
              {baseline?.succeedsThroughEndOfLife ? "Funded to EOL" : "Needs Adjustment"}
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Target FIRE {props.targetAgesLabel} &middot; Modeled to {props.longevityLabel}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
              <span>Demo Portfolio / Net Worth</span>
              <TrendingUp className="h-4 w-4 text-sky-400" />
            </div>
            <div className="mt-2 tabular-nums text-2xl font-bold text-white">
              {fmtDollars(props.investableCents)}
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Net Worth {fmtDollars(props.netWorthCents)} (Home equity{" "}
              {fmtDollars(props.homeEquityCents)})
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
              <span>2026 ACA Cliff Guardrail</span>
              <Compass className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-2 tabular-nums text-2xl font-bold text-amber-300">$84,600 MAGI</div>
            <p className="mt-1 text-xs text-slate-400">
              Safe target $82,100 &middot; Bronze+HSA adds $8,750 cushion
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
              <span>Mortgage Carry</span>
              <Home className="h-4 w-4 text-indigo-400" />
            </div>
            <div className="mt-2 tabular-nums text-2xl font-bold text-white">
              {fmtDollars(props.mortgageBalanceCents)}
            </div>
            <p className="mt-1 text-xs text-slate-400">{props.mortgageLabel}</p>
          </div>
        </section>

        {/* Multi-Scenario MA / CA / HI Comparison Scorecard */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold uppercase tracking-wider">
                <Layers className="h-4 w-4" />
                <span>Multi-Scenario Retirement Readiness</span>
              </div>
              <h2 className="mt-1 text-xl font-bold text-white">
                MA vs. CA Relocation, Hawaii Snowbirding &amp; Mortgage Payoff (Today&apos;s $)
              </h2>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                  <th className="py-3 pr-4">Scenario</th>
                  <th className="py-3 px-3">FIRE Yr</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Terminal Net Worth</th>
                  <th className="py-3 px-3 text-right">Lifetime Taxes</th>
                  <th className="py-3 px-3 text-right">Net Healthcare</th>
                  <th className="py-3 px-3 text-right">ACA Subsidies</th>
                  <th className="py-3 pl-3 text-right">Cliff Yrs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {props.comparison.entries.map(({ summary }) => (
                  <tr key={summary.scenarioId} className="hover:bg-slate-800/30">
                    <td className="py-3.5 pr-4 font-medium text-slate-100">
                      {summary.scenarioName}
                    </td>
                    <td className="py-3.5 px-3 tabular-nums text-slate-300">
                      {summary.retirementYear}
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          summary.succeedsThroughEndOfLife
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-amber-500/15 text-amber-300"
                        }`}
                      >
                        {summary.succeedsThroughEndOfLife
                          ? "Funded to EOL"
                          : `Depletes ${summary.firstDepletionYear}`}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-white">
                      {fmtDollars(summary.terminalNetWorthRealCents)}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums text-slate-300">
                      {fmtDollars(
                        summary.lifetimeFederalTaxRealCents + summary.lifetimeStateTaxRealCents,
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums text-slate-300">
                      {fmtDollars(summary.lifetimeNetHealthcareRealCents)}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums text-emerald-300">
                      {fmtDollars(summary.lifetimeAcaSubsidiesRealCents)}
                    </td>
                    <td className="py-3.5 pl-3 text-right tabular-nums">
                      <span
                        className={
                          summary.acaCliffYearsCount > 0
                            ? "font-semibold text-amber-300"
                            : "text-emerald-300"
                        }
                      >
                        {summary.acaCliffYearsCount}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Interactive Retirement Readiness & Post-Retirement Workbench Panels */}
        {lens === "workbench" ? (
          <>
            <StressTestAndGuardrailsPanel initialData={props.initialStressTest} />
            <RothAndSocialSecurityPanel initialData={props.initialRothAndSs} />
            <AcaMagiExplorer initialData={props.initialAcaSweep} />
            <SnowbirdCorridorPanel initialData={props.initialSnowbirdEval} />
          </>
        ) : (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
            <h2 className="text-lg font-bold text-white">Partner Summary — Key Takeaways</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li>
                &bull; <strong>Risk-Based Paycheck Guardrails:</strong> Monthly spending stays safe
                inside a concrete portfolio corridor ({" "}
                <strong>
                  {fmtDollars(props.initialStressTest.guardrails.lowerGuardrailPortfolioRealCents)}
                </strong>{" "}
                preservation floor to{" "}
                <strong>
                  {fmtDollars(props.initialStressTest.guardrails.upperGuardrailPortfolioRealCents)}
                </strong>{" "}
                prosperity raise trigger), tested across 98 years of US market shocks (1929, 1966,
                2000, 2022).
              </li>
              <li>
                &bull; <strong>ACA Bridge:</strong> Staying below <strong>$84,600 MAGI</strong>{" "}
                (or <strong>$93,350 gross</strong> using a 2026 Bronze+HSA plan) protects thousands
                per year in health insurance credits with zero surprise tax-time clawback.
              </li>
              <li>
                &bull; <strong>MA vs. CA:</strong> Staying in MA gives flatter age-60 healthcare
                pricing and HSA tax-free growth, but triggers a $2M estate tax. Moving to CA removes
                state estate tax and adds a 100% double basis step-up—plus Kaiser Permanente care in
                both CA and Hawaii—at the cost of higher income/LTCG taxes and CA HSA taxes.
              </li>
              <li>
                &bull; <strong>Hawaii Snowbirding:</strong> Stays under 180 days incur ~18.5%
                lodging tax, while a 180–199 day lease is lodging-tax-exempt and stays safely under
                Hawaii&apos;s 200-day residency threshold.
              </li>
            </ul>
            <button
              type="button"
              onClick={() => setLens("workbench")}
              className="mt-4 rounded-lg bg-sky-500/20 border border-sky-400/40 px-4 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/30"
            >
              Open Full Interactive Workbench &rarr;
            </button>
          </section>
        )}

        {/* Mortgage Payoff Strategy Comparison */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl">
          <h2 className="text-lg font-bold text-white">
            Mortgage Payoff vs. Keep Strategy Comparison
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Eliminating P&amp;I lowers required retirement withdrawals, which lowers MAGI and
            shields ACA subsidies across ages 42–64.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-4">Strategy</th>
                  <th className="py-2.5 px-3">Payoff Year</th>
                  <th className="py-2.5 px-3 text-right">Interest Saved</th>
                  <th className="py-2.5 px-3 text-right">Retire Cash Freed / Yr</th>
                  <th className="py-2.5 pl-3 text-right">Lump Sum at FIRE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {props.mortgageAnalysis.map((row) => (
                  <tr key={row.strategyLabel}>
                    <td className="py-3 pr-4 font-medium text-slate-100">{row.strategyLabel}</td>
                    <td className="py-3 px-3 tabular-nums text-slate-300">{row.payoffYear}</td>
                    <td className="py-3 px-3 text-right tabular-nums text-emerald-300">
                      {fmtDollars(row.interestSavedVsKeepCents)}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-sky-300">
                      {fmtDollars(row.annualCashFlowFreedAtRetirementCents)}
                    </td>
                    <td className="py-3 pl-3 text-right tabular-nums text-slate-300">
                      {row.lumpSumRequiredAtRetirementCents > 0
                        ? fmtDollars(row.lumpSumRequiredAtRetirementCents)
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
