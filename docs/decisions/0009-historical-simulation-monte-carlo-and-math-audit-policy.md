# ADR-0009: Embedded 1928–2025 Historical Simulation, Seeded Block-Bootstrap Monte Carlo, & External Math Audit Policy

- **Status:** Accepted
- **Date:** 2026-12-31
- **Author:** Gemini Pro (with user)

## Context
Early-40s US FIRE retirement spans 45–55 years, exposing households to severe sequence-of-returns risk (1929 Depression, 1966 Stagflation, 2000 Dot-Com + GFC, 2022 stock/bond/inflation dual shock), early-withdrawal penalty traps before age 59.5 (Form 8606 Roth 5-year FIFO & Notice 2022-6 § 72(t) SEPP), and 35-year AIME zero-earning gaps in Social Security. Additionally, the user requested that all financial math be stress-tested against authoritative online calculators, IRS/SSA/CMS worksheets, and finance/accounting textbooks.

## Decision
1. **Embedded 1928–2025 US Historical Dataset (`packages/engine/src/historical-data.ts`):**
   - Embed 98 contiguous years of verified NYU Stern Damodaran S&P 500 + 10-Year US Treasury nominal returns and Minneapolis Fed / BLS CPI-U annual inflation directly in `@defire/engine` with exact Fisher real return conversion `(1 + r_nom)/(1 + i) - 1` and zero network dependencies.
2. **Seeded 3-Year Block-Bootstrap Monte Carlo & Risk-Based Guardrails (`packages/engine/src/simulation.ts`):**
   - Use a deterministic **Mulberry32** seeded PRNG (zero `Math.random()` calls) sampling contiguous 3-year historical blocks to preserve inflation clustering and stock-bond correlation breaks (e.g., 2022).
   - Compute Risk-Based Guardrails via deterministic binary search over portfolio balance for Upper Prosperity (`95%` PoS → `+10%` paycheck raise) and Lower Preservation (`50%` PoS → `-10%` paycheck cut) triggers, displayed alongside ERN CAPE-Adjusted SWR and Bogleheads VPW.
3. **Exact Statutory Early-40s Bridge & Social Security Modules (`roth-ladder.ts`, `social-security.ts`):**
   - Implement per-spouse Form 8606 / Treas. Reg. § 1.408A-6 Q&A-8 FIFO ordering (Tier 1 → Tier 2a taxable before Tier 2b non-taxable per year, Jan 1 5-yr clock → Tier 3 earnings), Notice 2022-6 72(t) SEPP (5% floor + Pub. 590-B Table I), and exact SSA 35-yr AIME / 2026–2027 bend points / FRA 67 monthly factors (`-5/9%`, `-5/12%`, `+2/3%`) + 78% Trustees solvency stress test.
4. **Expanded MCP Tool Surface (12 Read-Only Deterministic Tools):**
   - Expose `run_historical_stress_test`, `compute_guardrail_bands`, `optimize_roth_conversion_ladder`, and `optimize_social_security_claiming` in `@defire/mcp-server` (`v0.3.0`).
5. **External-Benchmark Regression Audit Policy (`packages/engine/test/audit-verification.test.ts` & `docs/MATH_AUDIT_VERIFICATION.md`):**
   - Every core financial calculator must be covered by external-benchmark assertions against published IRS/SSA/CMS worksheets, Excel/Bankrate amortization, and Trinity/ERN/VPW reference results.

## Consequences
- **Positive:** 100% reproducible simulations across Gemini Pro, Claude Pro, and the web UI; zero LLM mental math; immediate regression protection against subtle multi-year accounting bugs (already caught and fixed 2027 double-inflation, Form 8962 4-decimal rounding, and linear SS approximation).
- **Trade-off:** Historical returns array must be appended once per year each January as Damodaran & BLS publish prior-year final numbers.

## Do Not Revisit Unless...
- Do not replace the seeded block-bootstrap Monte Carlo with unseeded `Math.random()` or Gaussian-only i.i.d. normal draws (which systematically understate 1966/2022 inflation & stock-bond correlation shocks).
- Do not remove the external-benchmark verification suite in `packages/engine/test/audit-verification.test.ts`.
