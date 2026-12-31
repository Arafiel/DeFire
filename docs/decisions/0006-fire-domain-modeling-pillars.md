# ADR-0006: 7-Pillar US Early-40s FIRE Domain Architecture & MCP Query Layer

- **Status:** Accepted
- **Date:** 2026-12-31
- **Author:** Gemini Pro (with user)
- **Scope:** Domain | Engine | MCP

## Context
Generic retirement calculators fail US couples retiring in their **early 40s** because they ignore the 20–25 year ACA healthcare bridge, multi-state moves, mortgage-driven MAGI inflation, pre-59½ withdrawal access, asymmetric spousal longevity ("widow's tax penalty"), and post-retirement operational management.

## Decision Drivers
- Accurately model all 7 user-specified pillars in one coherent schema and engine.
- Support unlimited branchable scenarios ("when we retire" and "what we do in retirement") without duplicating base financial data.
- Enable Claude Pro and Gemini Pro to answer rich natural-language financial questions via MCP backed by deterministic engine outputs.

## Considered Options
1. **Unified 7-pillar domain schema (`@defire/domain`) + Base-Plan-with-Scenario-Overrides model + read-only-by-default MCP server (`@defire/mcp-server`).**
2. Separate disconnected spreadsheets/calculators per topic (mortgage calculator, ACA calculator, retirement calculator).

## Decision
Adopt **Option 1**:
1. **Two-spouse household + multi-account tax buckets** (Cash, Taxable with cost basis, Tax-Deferred, Roth/Tax-Free, HSA with receipt vault, Education, Real Estate, Liabilities).
2. **Residency timeline** supporting multi-state moves with state tax profiles, COL multipliers, and ACA rating-area factors.
3. **Early-40s US Healthcare model** implementing CMS 3:1 age-curve scaling, MAGI-based ACA subsidies with configurable legislative regimes (`enhanced_arp_ira` 8.5% cap vs. `statutory_400_fpl_cliff`), expected OOP utilization, and individual age-65 Medicare + IRMAA transition.
4. **Integrated mortgage amortization & payoff strategies** (`keep_schedule`, `extra_monthly`, `payoff_at_retirement`, `lump_sum_at_year`) evaluated together with tax and ACA MAGI impacts.
5. **End-of-life modeling** supporting independent spouse death ages, MFJ → Single survivor tax shift, survivor spending adjustment, Social Security survivor rules, late-life LTC shocks, and legacy floor tracking.
6. **Declarative Scenario Overrides** layered on top of the Base Plan so scenarios stay live as real account balances update, supporting both pre-FIRE planning and post-retirement guardrails.
7. **Local stdio MCP server (`@defire/mcp-server`)** exposing `get_financial_snapshot`, `list_scenarios`, `run_projection`, `compare_scenarios`, `analyze_mortgage_payoff`, and `estimate_aca_healthcare`.

## Consequences
### Positive
- Cross-domain interactions (e.g., *mortgage payoff → lower retirement cash flow → lower MAGI → thousands/year in ACA subsidies*) emerge naturally from one integrated simulation.
- Both Claude Pro and Gemini Pro can run exact what-if comparisons via MCP.

### Negative / Trade-offs
- v1 uses simplified progressive federal/starter-state tax tables and approximated ACA SLCSP benchmarks (explicitly tracked in `docs/ASSUMPTIONS.md`) to deliver a working vertical slice quickly; Phase 2 will refine exact tax-year brackets and Roth conversion ladder queuing.

## Do Not Revisit Unless...
The user changes core scope (e.g., expatriating outside the USA, which would require adding international tax/healthcare modules via a new ADR).
