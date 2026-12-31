# ADR-0008: Web UI Stack (Tailwind + Recharts + Lucide) & Retirement-Brain-First Sequencing

- **Status:** Accepted
- **Date:** 2026-12-31
- **Author:** Gemini Pro (with user)
- **Scope:** Architecture | UI | Roadmap

## Context
The user already relies on Monarch Money for their day-to-day balance and cash-flow dashboard. Their primary uncertainty is **retirement readiness and post-retirement financial management** (early-40s FIRE, 2026 ACA cliff & Bronze HSA rules, MA → optional CA relocation, HI snowbirding, mortgage payoff, and longevity). In addition, `apps/web` needs a maintainable, zero-lock-in styling and interactive charting toolkit.

## Decision Drivers
- Deliver immediate high-value clarity on retirement readiness, ACA MAGI cliffs, MA/CA/HI tax & snowbirding trade-offs, and post-retirement modeling before building redundant current-balance dashboards.
- Choose open-source, React 19 / Next.js 15 compatible UI & charting libraries well understood by both Gemini Pro and Claude Pro.

## Considered Options
1. **Tailwind CSS v4 + Lucide icons + Recharts** in `apps/web`, and execute **Option B (2026 CPA Tax + ACA Bronze-HSA + MA/CA/HI Engine + Interactive ACA MAGI Cliff Explorer)** before Account CRUD / Monarch sync.
2. Hand-rolled CSS + custom SVG charts, starting with Account CRUD first.

## Decision
Adopt **Option 1**:
- Add `tailwindcss`, `@tailwindcss/postcss`, `lucide-react`, and `recharts` to `apps/web` for clean responsive layout, accessible visual hierarchy, and interactive charts (with TanStack Table added when the full Form-1040 audit table lands).
- Prioritize the **2026 CPA Tax, ACA Cliff/EMR Explorer, MA/CA/HI State & Snowbird Risk Engine, and Retirement Readiness Workbench** first, followed by Account/Household CRUD and Monarch CSV/MCP ingestion once the core planning brain is proven.

## Consequences
### Positive
- Immediately validates the highest-risk early-40s FIRE questions (MA vs. CA taxes & HSA conformity, HI 180-day TAT vs. 200-day residency, restored 2026 400% FPL cliff & Bronze-HSA MAGI deductions).
- Gives both Gemini and Claude a clean, idiomatic Tailwind + Recharts UI foundation.

### Negative / Trade-offs
- Users initially interact with synthetic MA/CA/HI demo scenarios and interactive sliders until Phase 1 CRUD & Monarch sync land next.

## Do Not Revisit Unless...
A chart requirement (such as complex multi-layer Sankeys or 10,000-point canvas fan charts) exceeds Recharts performance, in which case add ECharts or `d3-sankey` alongside Recharts via a small ADR.
