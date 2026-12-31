# ADR-0004: Deterministic Financial Engine & Integer Cents Money Representation

- **Status:** Accepted
- **Date:** 2026-12-31
- **Author:** Gemini Pro (with user)
- **Scope:** Domain | Engine

## Context
Financial projections spanning 55+ years (early 40s to age 95–100) compound small errors over decades. Furthermore, both Gemini Pro and Claude Pro will answer financial questions via MCP; LLMs are notoriously error-prone at multi-step compounding, tax brackets, and amortization arithmetic.

## Decision Drivers
- Zero floating-point drift on balances, cost basis, cash flows, and mortgage amortization.
- Reproducible, unit-testable projections (same inputs always produce identical outputs).
- Strict separation between deterministic computation (`packages/engine`) and natural-language AI reasoning (Claude/Gemini via MCP).

## Considered Options
1. **Integer minor units (`Cents` branded `number`) in pure TypeScript `packages/engine` functions + explicit real-vs-nominal dollar tracking.**
2. Floating-point dollar `number` values throughout.
3. Heavy arbitrary-precision decimal library (`decimal.js`) everywhere.

## Decision
Adopt **Option 1**:
- Represent all monetary values as **integer cents** (`Cents` branded `number`, rounded at calculation boundaries via `Math.round`). IEEE-754 safe integers cover up to ±\$90 trillion in cents—vastly exceeding household finance scale while preserving fast arithmetic, clean JSON serialization, and exact SQLite `INTEGER` storage.
- Store rates (returns, inflation, tax rates, COL multipliers) as explicit decimal fractions (`0.07` = 7%).
- Track both **nominal** and **inflation-adjusted (real, today's dollars)** figures in projection outputs so the couple can reason intuitively in today's purchasing power while tax/mortgage/ACA nominal mechanics stay accurate.
- Keep `packages/engine` 100% pure (zero I/O, zero system clock calls—always pass `startYear` explicitly; future Monte Carlo must accept an explicit PRNG seed).

## Consequences
### Positive
- Fast, readable, deterministic calculations with zero floating-point penny drift in storage.
- Trivially serializable across SQLite, REST APIs, React UI, and MCP JSON payloads.
- AI assistants can call MCP tools and cite exact deterministic numbers.

### Negative / Trade-offs
- UI formatting and input parsing must consistently convert between display dollars and `Cents` using helper functions in `@defire/domain`.

## Do Not Revisit Unless...
Sub-cent fractional share accounting requires a dedicated `BasisPoints` or `MicroDollars` type for per-lot tax-loss harvesting (in which case keep aggregate balances in `Cents`).
