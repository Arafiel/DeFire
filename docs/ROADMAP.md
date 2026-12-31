# DeFire — Phased Implementation Roadmap

Shared backlog for **Gemini Pro** and **Claude Pro**. Update statuses here as milestones are completed and log details in [`docs/SESSION_LOG.md`](SESSION_LOG.md).

## Phase 0: Foundation, AI Governance & Runnable Scaffold (Current)
- [x] Dual-agent collaboration contract (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.mcp.json`, `docs/AI_WORKFLOW.md`)
- [x] Architecture Decision Record (ADR) log (`docs/decisions/0000`–`0006`)
- [x] Architecture & 7-pillar Domain Model specs (`docs/ARCHITECTURE.md`, `docs/DOMAIN_MODEL.md`)
- [x] TypeScript pnpm monorepo (`@defire/domain`, `@defire/engine`, `@defire/db`, `@defire/ingestion`, `@defire/mcp-server`, `apps/web`)
- [x] Working v1 deterministic projection, mortgage payoff, multi-state tax, and early-40s ACA/Medicare engine with Vitest suite
- [x] Working local SQLite + Drizzle persistence with synthetic early-40s couple seed data
- [x] Working DeFire MCP server exposing live DB + deterministic engine tools
- [x] Starter Next.js dashboard & Docker Compose / Cloud Run Dockerfile

## Phase 1: Core Financial Data & Ingestion
- [ ] Full CRUD UI & API for Household Profile, Accounts (with cost basis & tax bucket), and Mortgages
- [ ] Historical Balance Snapshots (track net worth over time)
- [ ] Monarch Money CSV account/balance/transaction importer (`packages/ingestion`)
- [ ] Monarch Money MCP bridge client (`packages/ingestion/src/monarch-mcp.ts`)
- [ ] Plaid Link / Development-tier sync adapter (optional, gated behind env config)
- [ ] Encrypted local JSON export/backup & restore tool

## Phase 2: Deep Engine Accuracy (Taxes, Healthcare & Early-40s Bridge)
- [ ] Full federal tax engine (ordinary brackets, preferential LTCG/qualified dividends stacking, NIIT, standard deduction, MFJ → Single survivor switch)
- [ ] Expanded 50-state tax profile table (ordinary, cap gains, Social Security, pension, state-specific deductions, part-year residency proration)
- [ ] Detailed ACA Marketplace module (FPL inflation indexing, CMS age-curve factors, benchmark Silver plan lookup by state/county, CSR tiers, configurable post-2025 cliff vs. 8.5% cap)
- [ ] Roth Conversion Ladder & 5-year seasoning queue + Rule of 55 / 72(t) SEPP early access modeling
- [ ] HSA receipt vault tracking & tax-free draw prioritization
- [ ] Social Security estimator (PIA, claiming age 62–70 adjustments, spousal & survivor rules)
- [ ] Medicare Part B/D + 2-year MAGI lookback IRMAA brackets
- [ ] End-of-life modeling: asymmetric spouse death ages, widow's tax penalty, LTC shock curves, estate tax-character summary

## Phase 3: Multi-Scenario Workbench & Monte Carlo
- [ ] Visual Scenario Builder & Side-by-Side Diff Dashboard (Retire at 41 vs 43 vs 45, State A → State B, Pay off mortgage vs keep)
- [ ] Seeded Monte Carlo & Historical Sequence-of-Returns simulator (1926–present / Shiller dataset)
- [ ] Mortgage Payoff vs. Invest-the-Difference & ACA Subsidy Interaction analyzer
- [ ] Interactive ACA MAGI "Cliff Explorer" chart showing marginal effective tax + subsidy-loss rates

## Phase 4: Post-Retirement Operations Cockpit
- [ ] "This Year" Execution Dashboard: YTD realized income/MAGI vs. ACA & tax bracket targets
- [ ] Annual Withdrawal & Roth Conversion Playbook generator
- [ ] Dynamic Spending Guardrails (Guyton-Klinger / VPW / floor-and-ceiling) with actual-vs-plan variance alerts
- [ ] Rebalancing & Cash-Tent / Bond-Tent tracker

## Phase 5: Deployment Hardening & Cloud Portability
- [ ] Mac Mini production `docker-compose.prod.yml` with automated encrypted SQLite backups
- [ ] Optional Google Cloud Run deployment guide & Drizzle PostgreSQL / Litestream adapter
- [ ] Remote authenticated Streamable HTTP MCP transport (for mobile / cloud Claude & Gemini access)
