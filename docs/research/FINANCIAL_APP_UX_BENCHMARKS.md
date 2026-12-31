# Best-in-Class Financial Management & FIRE App UX Benchmarks

**Verification Date:** December 31, 2026  
**Scope:** Reusable product & UI/UX design reference for DeFire (`apps/web`, `@defire/engine`, `@defire/ingestion`, `@defire/mcp-server`).

---

## 1. Competitive Landscape Synthesis (13 Benchmarked Apps)

| App | Best-in-Class Patterns to Adopt | Gaps for Early-40s US FIRE Couples |
| :--- | :--- | :--- |
| **ProjectionLab** | Cash-Flow Sankey; Life Map milestones; Tax Analytics with *Full Plan vs. Selected Year* slider; Gain Harvesting; inline Compare deltas; Fixed-Date + Actual Progress. | Heuristic tax optimizer stumbles on 400% FPL cliff discontinuities; no bank sync or daily spending cockpit. |
| **Boldin** *(NewRetirement)* | Roth Conversion Explorer (4 named objectives: Highest Estate, Lowest Tax, Tax Bracket Limit, IRMAA Limit); dedicated Medicare & IRMAA report. | Heavy onboarding (~4–5 hrs); lacks transparent Form-1040 tabular auditability; built primarily for 60+ retirees. |
| **Monarch Money** | Gold-standard Couples UX (*Shared Views*: Yours/Mine/Shared); clear Sync Status ("up to date, no new data" vs. "broken"); provider-switch preserving history; Sankey + Treemap; Demo Mode; official Monarch MCP. | Backward-looking cash flow; lacks deep early-40s ACA/Roth-ladder/IRMAA/tax modeling; cloud SaaS. |
| **Kubera** | Calm spreadsheet-like multi-asset balance sheet; per-holding cost basis & IRR; **Life Beat** surviving-spouse handoff & e-vault. | Zero cash-flow ops, tax-lot engine, or ACA/retirement simulation; $250/yr manual-heavy. |
| **RightCapital** | **Snapshot™** one-page printable family plan; **Tax Calibration Tab** (stacked bracket & IRMAA "fill-up" sliders). | Advisor-gated; weak pre-Medicare ACA subsidy modeling. |
| **Pralana Online** | Zero-black-box auditability: Quick Start → Build → Review; tabular drill-downs; **projected Form 1040 + Schedules**; Monte Carlo + historical backtesting. | Steep learning curve; no account sync; limits scenarios to 3 sharing identical base balances. |
| **MaxiFi** | Frames success as **Max Sustainable Living Standard** (real annual spending) + *Upside Investing* floor vs. risk split. | Jargon-heavy; minimal post-retirement execution tooling. |
| **Income Lab** | Single clear **Monthly Retirement Paycheck**; **Risk-Based Guardrails** (asymmetric rules avoiding crash whipsaw); visualizes the "distribution hatchet." | Advisor-only; 60+ focus; no ACA bridge or local-first setup. |
| **YNAB / Copilot / Empower / Origin / Domicile365** | YNAB **True Expenses** lumpy-bill reserves; Copilot 3-metric Cash Flow strip & polish; Empower Fee Analyzer; Origin proactive Advice feed; **Domicile365** rolling 365-day independent spouse day-count tracker (183-day alerts). | Disconnected point tools—none unify live actuals, early-40s ACA/snowbird math, and Form-1040-grade deterministic projections. |

### DeFire's Competitive Wedge
Unite three strengths no single 2026 product combines:
1. **Monarch's household clarity & live-sync UX** (local-first, zero SaaS lock-in),
2. **ProjectionLab + RightCapital's visual storytelling & tax/MAGI sliders** (built natively for a 20–25 yr early-40s ACA cliff, snowbirding, and mortgage-MAGI interaction), and
3. **Pralana's deterministic Form-1040 auditability** (paired with a local **MCP server** for Claude Pro & Gemini Pro).

---

## 2. Dual-Mode Information Architecture & Couple/Survivor UX

### Persistent Global Context Bar
- **Lifecycle Mode Toggle:** `Plan` (Pre-FIRE / Scenarios) ↔ `Operate` (Post-FIRE / "This Year" Execution) — supports staggered/CoastFIRE couples without locking out either mode.
- **View Lens Toggle:** `At-a-Glance` (calm 1-page Executive Summary for both spouses, PDF-printable) ↔ `Workbench` (full override sliders, tax tables, and Form 1040/8962 audit drawer).
- **Active Scenario Chip**, **`Today's $ (Real)` / `Future $ (Nominal)` Toggle**, **Privacy / Demo Mode Mask**, and **Data Freshness Pill**.

### Plain-English Translation & Surviving-Spouse Binder
- Render every complex metric as **Human Sentence + Exact Number** (e.g., *"\$2,540 of ACA headroom left — earning \$2,541 more crosses the 400% cliff and forfeits \$16,800 in health credits"*).
- Explicitly badge **`Monthly` vs. `Annual`** and **`Real` vs. `Nominal`** on every numeric input.
- Dedicated printable **"If Something Happens" Surviving-Spouse Binder**: First-90-Days checklist, Where Everything Lives inventory (no passwords/secrets stored in app!), 1-click survivor simulation toggle (MFJ→Single, SS step-down, LTC reserve), and simplified read-only Guided Mode.

---

## 3. Eight Signature Visualizations & Interactive Sandboxes

1. **Year-Scrubbable Cash-Flow Sankey** (Sources → Household Pool → Living / Mortgage / ACA / Taxes / Savings across ages 38→100).
2. **Tax-Bucket Stacked Area + Pre-59½ Early-Access Runway** (splitting Taxable Basis vs. Gain, Roth Seasoned vs. <5 yr, HSA Receipt Vault vs. Invested, with milestones at FIRE / 59½ / 65 / SS / RMD 75 / First Death).
3. **ACA MAGI Cliff & Effective Marginal Rate (EMR) Explorer** *(Signature View)* — Top panel plots stacked EMR curve (Fed + State + SS Torpedo + ACA PTC Phaseout + clamped >100% cliff spikes with exact dollar-loss callouts); Bottom panel shows RightCapital-style fill-up ruler (`138% Medicaid`, `150/200/250% CSR`, `400% Cliff`, `0% LTCG`, `IRMAA Tier 1`) with live Roth-conversion / gain-harvest slider & regime toggle.
4. **Scenario Diff Scorecard** — Side-by-side matrix with delta pills (`+$184k`, `-2 yrs`, `-$62k tax`), Max Sustainable Living Standard, and overlaid Absolute vs. Delta-vs-Base curve.
5. **Monte Carlo + Historical Cohort (1929 / 1966 / 2000 / 2022) Fan Chart + Guardrail Ribbon** — Displays explicit Upper Raise / Lower Cut portfolio dollar triggers.
6. **Multi-State Residency Gantt + Snowbird 365-Day Tracker** — Horizontal state ribbon + independent Primary/Spouse rolling day counters with 150/183/200-day statutory residency alerts.
7. **Mortgage Payoff vs. Keep (+ ACA MAGI Cost) Analyzer** — Stacked True Effective Borrowing Cost bar exposing lost ACA subsidies alongside nominal interest, plus Year-1 Payoff & Sidecar comparisons.
8. **Tabular Year-by-Year Audit Ledger + Simulated Form 1040 / Form 8962 Drawer** — Click any year from any chart to inspect every line item with CSV export.

---

## 4. Hybrid Data Sync & Engine-vs-AI Trust Provenance UX

- **Field-Level Merge Protection:** Live aggregators (`Plaid` `/investments/holdings/get`, `Monarch`) often return `null` for `cost_basis`. **NEVER overwrite a known `costBasisCents` with `null` or `0`!** Keep `taxTreatment`, `owner`, `hsaReceiptVaultCents`, `rothConversionLots`, and `beneficiaries` local-authoritative; show an amber `Basis Missing — Verify` pill when unknown.
- **Staging Diff Modal & Per-Account Sync Status:** Preview Matched/New/Delta/Conflicts before committing CSV or Monarch MCP imports; distinguish `Synced · No Change`, `Synced · Updated`, `Needs Review`, and `Re-auth Needed`.
- **Two-Layer Visual Grammar for AI/MCP:**
  - **Engine Output (`Calculated`):** Crisp neutral card, `tabular-nums`, calculator/shield badge, clickable `Inspect Math →`.
  - **AI Narrative (`AI Summary · via MCP`):** Distinct subtle accent bar explicitly displaying tool provenance (`compare_scenarios`, scenario IDs, JSON inputs) so prose is never confused with deterministic math.
  - **Ephemeral What-If Deep Links:** MCP tools can emit URLs that open an **Unsaved Preview** banner in `apps/web` with explicit `Save as New Scenario` vs. `Discard`.
