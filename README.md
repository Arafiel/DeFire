# DeFire

A local-first, container-portable **FIRE (Financial Independence, Retire Early)** planning and post-retirement financial management platform built for a US married couple navigating **today → early-40s retirement → end of life**.

Co-developed by **Gemini Pro** and **Claude Pro** using shared governance ([`AGENTS.md`](AGENTS.md)), Architecture Decision Records ([`docs/decisions/`](docs/decisions/README.md)), and a cold-start context system ([`docs/CURRENT_STATE.md`](docs/CURRENT_STATE.md)).

## Key Capabilities
- **Multiple Accounts & Tax Buckets:** Cash/HYSA, Taxable Brokerage (with cost basis), Traditional 401k/IRA/403b/457b, Roth IRA/401k, HSA (with receipt vault), 529, Real Estate, and Mortgages.
- **Multi-State Living:** Year-by-year residency timeline modeling state income/cap-gains taxes, cost-of-living shifts, and ACA rating areas.
- **USA Early-40s Healthcare Bridge:** CMS 3:1 age-curve ACA premiums, MAGI & Premium Tax Credit modeling (both 8.5% cap and 400% FPL cliff regimes), OOP buffers, HSA strategy, and individual age-65 Medicare + IRMAA transitions.
- **Mortgage Payoff Planning:** Amortization, extra principal, lump-sum payoff at retirement, and downstream ACA MAGI / tax interactions.
- **End-of-Life & Longevity:** Independent two-spouse horizons, MFJ → Single survivor tax-bracket transition ("widow's penalty"), Social Security survivor rules, late-life LTC shocks, and legacy floors.
- **Multi-Scenario Workbench & Post-Retirement Mode:** Declarative scenario overrides on top of a live Base Plan, plus post-retirement withdrawal & MAGI guardrails.
- **Pluggable Data Ingestion:** Manual entry, CSV/OFX exports (including Monarch Money CSV), Monarch Money MCP bridge, and optional Plaid free/dev tier.
- **AI-Powered Financial Q&A via MCP:** Built-in Model Context Protocol server (`packages/mcp-server`) exposing deterministic `@defire/engine` calculations directly to Claude Pro and Gemini Pro.

## Quickstart (Local / Mac Mini)

```bash
cp .env.example .env.local
pnpm install
pnpm build
pnpm db:seed       # Populates ./data/defire.db with synthetic demo couple data
pnpm test          # Runs deterministic engine & ingestion unit tests
pnpm dev           # Starts web dashboard at http://localhost:3000
```

## Docker (Mac Mini & Google Cloud Run Ready)

```bash
docker compose up --build
```

## Connecting Claude Pro or Gemini Pro via MCP
See [`docs/AI_WORKFLOW.md`](docs/AI_WORKFLOW.md) and [`.mcp.json`](.mcp.json) for ready-to-use MCP server configurations.

## For AI Agents
Read [`AGENTS.md`](AGENTS.md) and [`docs/CURRENT_STATE.md`](docs/CURRENT_STATE.md) before making any changes.
