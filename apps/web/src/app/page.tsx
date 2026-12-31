import { getOrSeedWorkspaceData } from "@defire/db";
import { dollarsToCents, formatCents } from "@defire/domain";
import {
  analyzeMortgagePayoffStrategies,
  compareScenarios,
  estimateAnnualHealthcare,
} from "@defire/engine";
import { createDefaultConnectorRegistry } from "@defire/ingestion";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getOrSeedWorkspaceData();
  const startYear = 2026;

  const investableCents = data.accounts
    .filter((a) => ["cash", "taxable", "tax_deferred", "tax_free", "hsa"].includes(a.taxBucket))
    .reduce((sum, a) => sum + a.balanceCents, 0);

  const propertyValueCents = data.mortgages.reduce((s, m) => s + m.propertyValueCents, 0);
  const mortgageDebtCents = data.mortgages.reduce((s, m) => s + m.remainingBalanceCents, 0);
  const netWorthCents = investableCents + propertyValueCents - mortgageDebtCents;

  const comparison = compareScenarios({
    household: data.household,
    accounts: data.accounts,
    mortgages: data.mortgages,
    scenarios: data.scenarios,
    startYear,
  });

  const primaryRetireYear =
    data.household.primary.birthYear + data.household.primary.targetRetirementAge;

  const mortgageAnalysis = data.mortgages[0]
    ? analyzeMortgagePayoffStrategies({
        mortgage: data.mortgages[0],
        startYear,
        retirementYear: primaryRetireYear,
      })
    : [];

  // Illustrative early-40s -> 65 US healthcare bridge preview across key ages (at $78k MAGI in CA)
  const samplePlan = data.scenarios[0]!.healthcare;
  const acaMilestones = [
    { label: "Ages 42 / 41 (FIRE Start)", pAge: 42, sAge: 41, magi: 78_000 },
    { label: "Ages 52 / 51 (Mid Bridge)", pAge: 52, sAge: 51, magi: 78_000 },
    { label: "Ages 62 / 61 (Peak ACA Age)", pAge: 62, sAge: 61, magi: 78_000 },
    { label: "Ages 62 / 61 (Above 400% Cliff)", pAge: 62, sAge: 61, magi: 92_000 },
    { label: "Ages 66 / 65 (Both Medicare)", pAge: 66, sAge: 65, magi: 92_000 },
  ].map((row) => ({
    label: row.label,
    result: estimateAnnualHealthcare({
      year: startYear,
      primaryAge: row.pAge,
      spouseAge: row.sAge,
      primaryAlive: true,
      spouseAlive: true,
      isRetired: true,
      filingStatus: "mfj",
      stateCode: "CA",
      magiCents: dollarsToCents(row.magi),
      generalInflationFactor: 1.0,
      healthcareInflationFactor: 1.0,
      plan: samplePlan,
    }),
  }));

  const connectors = createDefaultConnectorRegistry();

  return (
    <main className="container">
      <header className="header">
        <div>
          <h1 className="title">DeFire</h1>
          <p className="subtitle">
            {data.household.name} &middot; Today &rarr; Early-40s FIRE &rarr; End of Life
          </p>
        </div>
        <span className="badge badge-good">Local-First SQLite &middot; MCP Ready</span>
      </header>

      <div className="banner">
        <strong>Synthetic Demo Dataset Active:</strong> Currently displaying anonymized placeholder
        numbers seeded into local <code>./data/defire.db</code>. Replace with your own accounts via
        Monarch MCP, CSV export, Plaid, or manual entry (never commit real financial data to Git).
      </div>

      <section className="grid-4">
        <div className="card">
          <div className="kpi-label">Net Worth</div>
          <div className="kpi-value">{formatCents(netWorthCents)}</div>
          <div className="kpi-sub">
            Home equity {formatCents(propertyValueCents - mortgageDebtCents)}
          </div>
        </div>
        <div className="card">
          <div className="kpi-label">Investable Portfolio</div>
          <div className="kpi-value">{formatCents(investableCents)}</div>
          <div className="kpi-sub">{data.accounts.length} tracked accounts across tax buckets</div>
        </div>
        <div className="card">
          <div className="kpi-label">Mortgage Balance</div>
          <div className="kpi-value">{formatCents(mortgageDebtCents)}</div>
          <div className="kpi-sub">
            {data.mortgages[0]
              ? `${(data.mortgages[0].annualInterestRate * 100).toFixed(2)}% · ${formatCents(data.mortgages[0].monthlyPrincipalAndInterestCents)}/mo P&I`
              : "Debt-free"}
          </div>
        </div>
        <div className="card">
          <div className="kpi-label">Target FIRE Horizon</div>
          <div className="kpi-value">
            Ages {data.household.primary.targetRetirementAge} &amp;{" "}
            {data.household.spouse.targetRetirementAge}
          </div>
          <div className="kpi-sub">
            Longevity modeled to {data.household.primary.lifeExpectancyAge} /{" "}
            {data.household.spouse.lifeExpectancyAge} (survivor + LTC)
          </div>
        </div>
      </section>

      <section className="card section">
        <h2>Multi-Scenario FIRE Comparison (Today&apos;s Real Dollars)</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Scenario</th>
                <th>Retire Yr</th>
                <th>Status</th>
                <th className="num">Terminal Net Worth</th>
                <th className="num">Lifetime Taxes</th>
                <th className="num">Net Healthcare</th>
                <th className="num">ACA Subsidies</th>
                <th className="num">Cliff Yrs</th>
              </tr>
            </thead>
            <tbody>
              {comparison.entries.map(({ summary }) => (
                <tr key={summary.scenarioId}>
                  <td>
                    <strong>{summary.scenarioName}</strong>
                  </td>
                  <td>{summary.retirementYear}</td>
                  <td>
                    <span
                      className={`badge ${summary.succeedsThroughEndOfLife ? "badge-good" : "badge-warn"}`}
                    >
                      {summary.succeedsThroughEndOfLife
                        ? "Funded to EOL"
                        : `Depletes ${summary.firstDepletionYear}`}
                    </span>
                  </td>
                  <td className="num">{formatCents(summary.terminalNetWorthRealCents)}</td>
                  <td className="num">
                    {formatCents(
                      summary.lifetimeFederalTaxRealCents + summary.lifetimeStateTaxRealCents,
                    )}
                  </td>
                  <td className="num">{formatCents(summary.lifetimeNetHealthcareRealCents)}</td>
                  <td className="num good">{formatCents(summary.lifetimeAcaSubsidiesRealCents)}</td>
                  <td className="num">
                    <span className={summary.acaCliffYearsCount > 0 ? "warn" : "good"}>
                      {summary.acaCliffYearsCount}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <h2>Mortgage Payoff Strategy Comparison</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Strategy</th>
                  <th>Payoff Yr</th>
                  <th className="num">Interest Saved</th>
                  <th className="num">Retire Cash Freed/Yr</th>
                </tr>
              </thead>
              <tbody>
                {mortgageAnalysis.map((row) => (
                  <tr key={row.strategyLabel}>
                    <td>{row.strategyLabel}</td>
                    <td>{row.payoffYear}</td>
                    <td className="num good">{formatCents(row.interestSavedVsKeepCents)}</td>
                    <td className="num">{formatCents(row.annualCashFlowFreedAtRetirementCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <h2>Early-40s US Healthcare &amp; ACA Cliff Preview (CA, Today&apos;s $)</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Milestone</th>
                  <th className="num">MAGI</th>
                  <th className="num">ACA Subsidy</th>
                  <th className="num">Total Net Cost</th>
                </tr>
              </thead>
              <tbody>
                {acaMilestones.map(({ label, result }) => (
                  <tr key={label}>
                    <td>
                      {label}{" "}
                      {result.hitSubsidyCliff ? (
                        <span className="badge badge-warn">Cliff</span>
                      ) : null}
                    </td>
                    <td className="num">{formatCents(result.magiCents)}</td>
                    <td className="num good">{formatCents(result.acaSubsidyCents)}</td>
                    <td className="num">{formatCents(result.totalHealthcareCostCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="card">
        <h2>Data Ingestion Connectors &amp; AI MCP Readiness</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Connector</th>
                <th>Purpose</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {connectors.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.displayName}</strong>
                  </td>
                  <td>{c.description}</td>
                  <td>
                    <span className={`badge ${c.isConfigured() ? "badge-good" : "badge-muted"}`}>
                      {c.isConfigured() ? "Ready" : "Configure in .env.local"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
