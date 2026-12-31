# ADR-0005: Pluggable Multi-Source Data Ingestion (Monarch MCP, Plaid, Exports, Manual)

- **Status:** Accepted
- **Date:** 2026-12-31
- **Author:** Gemini Pro (with user)
- **Scope:** Ingestion | Domain

## Context
The user wants flexibility in how financial account balances and data enter DeFire: **Monarch Money MCP connection**, **Plaid (if available on a free/personal developer tier)**, **exports from other tools (CSV/OFX/JSON)**, and **manual entry**. External aggregators change pricing, rate limits, and APIs over time.

## Decision Drivers
- Support Monarch Money (via MCP or CSV export) as a first-class personal aggregator source.
- Allow Plaid integration if a free/personal tier is usable, without depending on paid subscriptions.
- Always retain zero-dependency fallbacks (CSV/OFX exports and manual entry).
- Keep the core domain and simulation engine completely insulated from vendor-specific schemas.

## Considered Options
1. **Pluggable `DataConnector` interface in `packages/ingestion`** normalizing every source into canonical `@defire/domain` account & snapshot payloads.
2. Hardcode Plaid directly into `apps/web` API routes.
3. Manual entry only.

## Decision
Adopt **Option 1**:
- Define a canonical `DataConnector` interface in `@defire/domain` and implement adapters in `packages/ingestion`:
  1. `manual` — Direct UI/JSON snapshot entry (always available).
  2. `csv_export` — Configurable CSV importer with built-in column presets for **Monarch Money CSV exports** and generic brokerage/bank exports.
  3. `monarch_mcp` — Adapter bridge that normalizes account/balance responses from a local or remote Monarch Money MCP server (preserving external IDs for idempotent re-syncs).
  4. `plaid` — Optional Plaid adapter gated behind environment variables (`PLAID_CLIENT_ID`, `PLAID_SECRET`, `PLAID_ENV`), usable on Plaid Sandbox / Limited Production free tiers with graceful fallback if disabled.
- Every imported account tracks `externalSource` + `externalAccountId` so repeated syncs update existing DeFire accounts cleanly without duplicating rows or overwriting user-maintained metadata (like `costBasisCents` or tax-bucket overrides).

## Consequences
### Positive
- Zero vendor lock-in: switch freely between Monarch MCP, CSV exports, Plaid, or manual updates.
- Preserves FIRE-critical metadata (tax bucket, cost basis, owner, HSA receipt vault) that aggregators often omit.

### Negative / Trade-offs
- Requires mapping logic per external source and user confirmation on first-time account classification (e.g., distinguishing Traditional vs. Roth 401k if an aggregator labels both "401k").

## Do Not Revisit Unless...
A single aggregator provides complete tax-lot cost basis, Roth conversion history, and guaranteed free personal API access permanently (unlikely).
