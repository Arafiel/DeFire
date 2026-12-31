# Architecture Decision Records (ADRs)

This directory is the permanent decision log for **DeFire**, shared by **Gemini Pro**, **Claude Pro**, and the user.

## Governance Rules

1. **Immutability:** Accepted ADRs are never deleted or silently edited to reverse a decision. To change a prior decision, create a new ADR that marks the old one `Superseded by ADR-NNNN`.
2. **When a new ADR is required:**
   - Adding/replacing a framework, runtime, ORM, or database backend
   - Modifying core database tables or storage strategies
   - Changing core financial modeling assumptions (tax rules, ACA subsidy cliff/cap logic, withdrawal ordering, inflation conventions, Monte Carlo approach)
   - Changing MCP tool contracts or adding write capabilities
   - Changing data ingestion architecture (Monarch MCP, Plaid, CSV/OFX)
   - Changing hosting/deployment architecture (Mac Mini vs. Google Cloud Run)
3. **Preventing Agent Backtracking:** Every ADR includes a **"Do Not Revisit Unless..."** section. New agent instances MUST respect `Accepted` ADRs unless the user explicitly asks to reconsider them.

## Decision Index

| ID | Title | Status | Date | Author |
| --- | --- | --- | --- | --- |
| [0000](0000-template.md) | ADR Template | Template | 2026-12-31 | Gemini Pro |
| [0001](0001-dual-ai-collaboration-and-adr-governance.md) | Dual-AI Collaboration (`AGENTS.md`) & Cold-Start Governance | Accepted | 2026-12-31 | Gemini Pro (with user) |
| [0002](0002-typescript-monorepo-architecture.md) | End-to-End TypeScript Monorepo Architecture (`pnpm` Workspaces) | Accepted | 2026-12-31 | Gemini Pro (with user) |
| [0003](0003-local-first-portable-storage-and-hosting.md) | Local-First SQLite/Drizzle Storage & Portable Docker Hosting | Accepted | 2026-12-31 | Gemini Pro (with user) |
| [0004](0004-deterministic-financial-engine-and-money-representation.md) | Deterministic Financial Engine & Integer Cents Money Representation | Accepted | 2026-12-31 | Gemini Pro (with user) |
| [0005](0005-multi-source-data-ingestion-strategy.md) | Pluggable Multi-Source Data Ingestion (Monarch MCP, Plaid, Exports, Manual) | Accepted | 2026-12-31 | Gemini Pro (with user) |
| [0006](0006-fire-domain-modeling-pillars.md) | 7-Pillar US Early-40s FIRE Domain Architecture & MCP Query Layer | Accepted | 2026-12-31 | Gemini Pro (with user) |
| [0007](0007-2026-tax-aca-snowbird-research-baseline.md) | 2026 Tax/ACA Regulatory Baseline, Snowbird Residency & Risk-Based Guardrails | Accepted | 2026-12-31 | Gemini Pro (with user) |
| [0008](0008-ui-stack-and-retirement-brain-first.md) | Web UI Stack (Tailwind + Recharts + Lucide) & Retirement-Brain-First Sequencing | Accepted | 2026-12-31 | Gemini Pro (with user) |
| [0009](0009-historical-simulation-monte-carlo-and-math-audit-policy.md) | Embedded 1928–2025 Historical Simulation, Seeded Block-Bootstrap Monte Carlo, & External Math Audit Policy | Accepted | 2026-12-31 | Gemini Pro (with user) |
