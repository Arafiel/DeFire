# DeFire — System Architecture

## 1. Architectural Vision

DeFire is a **local-first, container-portable, TypeScript monorepo** engineered around one core principle:

> **Deterministic financial math lives in a pure, testable engine; AI assistants (Gemini Pro & Claude Pro) interact with live household data and scenarios through a clean MCP layer—never by doing mental math.**

The architecture is designed to run effortlessly on a **Mac Mini** (natively or via Docker Compose with a local SQLite file) and deploy cleanly to **Google Cloud Run** (stateless HTTP container + managed PostgreSQL/Cloud SQL or replicated SQLite) with minimal friction.

---

## 2. High-Level System Diagram

```mermaid
flowchart TB
    subgraph AI["AI Assistants (Gemini Pro & Claude Pro)"]
        Claude["Claude Pro / Desktop / Code"]
        Gemini["Gemini Pro / CLI / Antigravity"]
    end

    subgraph Sources["External Financial Data Sources"]
        Manual["Manual Entry / JSON"]
        Exports["CSV / OFX Exports (Monarch, Brokerages)"]
        MonarchMCP["Monarch Money MCP Server"]
        Plaid["Plaid (Free/Dev Tier)"]
    end

    subgraph DeFire["DeFire Monorepo"]
        Web["apps/web (Next.js App Router UI + API)"]
        MCP["packages/mcp-server (MCP stdio / HTTP)"]
        Ingest["packages/ingestion (Pluggable DataConnector)"]
        Engine["packages/engine (Pure Deterministic FIRE Engine)"]
        Domain["packages/domain (Zod Schemas & Types)"]
        DB["packages/db (Drizzle ORM Repository)"]
    end

    subgraph Storage["Storage Layer"]
        SQLite[("Local SQLite (.db)\nMac Mini Default")]
        PG[("PostgreSQL / Cloud SQL\nOptional Cloud Target")]
    end

    Claude -->|MCP| MCP
    Gemini -->|MCP| MCP
    Sources --> Ingest
    Ingest --> Domain
    Ingest --> DB
    Web --> Engine
    Web --> DB
    Web --> Ingest
    MCP --> Engine
    MCP --> DB
    Engine --> Domain
    DB --> Domain
    DB --> SQLite
    DB -.->|Future Cloud Adapter| PG
```

---

## 3. Package Boundaries & Dependency Rules

Strict acyclic dependencies enforce modularity so Gemini and Claude can work in any package safely:

| Package | Responsibility | Allowed Internal Deps | I/O Allowed? |
| --- | --- | --- | --- |
| `@defire/domain` | Zod schemas, branded `Cents` types, domain contracts for accounts, states, ACA healthcare, mortgages, longevity, scenarios, and ingestion. | None | **No** |
| `@defire/engine` | Pure deterministic calculators: year-by-year accumulation/decumulation projection, mortgage amortization/payoff, ACA MAGI/subsidy & Medicare/IRMAA estimator, multi-state + federal taxes, scenario comparison, Monte Carlo (seeded). | `@defire/domain` | **No** |
| `@defire/ingestion` | Pluggable `DataConnector` implementations: Manual JSON, CSV/OFX parser (including Monarch CSV export), Monarch Money MCP adapter, Plaid adapter. | `@defire/domain` | Network/File (connector-scoped) |
| `@defire/db` | Drizzle ORM schema, SQLite connection manager, repository queries, and synthetic demo seeder. | `@defire/domain` | SQLite / DB |
| `@defire/mcp-server` | Model Context Protocol server exposing read-only household snapshots, scenario listings, and ephemeral deterministic "what-if" tools. | `@defire/domain`, `@defire/engine`, `@defire/db` | stdio / DB |
| `@defire/web` (`apps/web`) | Next.js App Router dashboard, interactive scenario workbench, post-retirement ledger/guardrails, and REST/RPC API handlers. | All packages | HTTP / DB |

---

## 4. Two Operating Modes (Lifecycle Continuity)

DeFire supports the full journey in one unified data model:

1. **Pre-FIRE Planning Mode (Today → Retirement)**
   - Tracks current balances across all tax buckets (Taxable, Pre-Tax 401k/IRA, Roth, HSA, Cash, Real Estate, Mortgages).
   - Models savings rate, employer matches, mortgage payoff schedules, target FIRE date, and early-40s healthcare/tax readiness (e.g., building taxable & Roth conversion bridge runway before age 59½).
   - Compares unlimited named **Scenarios** (e.g., *Retire at 42 + Pay Off Mortgage*, *Retire at 44 + Keep Low-Rate Mortgage*, *Move to No-Income-Tax State at 43*, *BaristaFIRE*).

2. **Post-FIRE Management Mode (Retirement → End of Life)**
   - Shifts from purely hypothetical projections to **plan vs. actual** operational tracking:
     - Actual annual spending vs. guardrail bands (e.g., Guyton-Klinger / floor-and-ceiling).
     - **Annual Tax & ACA MAGI Cockpit**: tracks YTD realized capital gains, dividends, Roth conversions, and Traditional withdrawals against ACA Federal Poverty Level (FPL) cliff/subsidy thresholds and federal/state tax brackets.
     - **Withdrawal Execution Plan**: generates a year-specific withdrawal & Roth conversion ladder playbook (Respecting 5-year Roth conversion seasoning, Rule of 55 / 72(t) SEPP if needed, and HSA receipt reimbursement vault).
     - **Periodic Balance Snapshots**: ingests fresh balances from Monarch Money MCP, CSV exports, Plaid, or manual entry to re-baseline projections against reality.

---

## 5. Portability Strategy (Mac Mini ↔ Google Cloud Run)

| Concern | Local / Mac Mini (Default) | Google Cloud Run (Optional Future Target) |
| --- | --- | --- |
| **Packaging** | `pnpm dev` or `docker compose up` | Same multi-stage `Dockerfile` (`next start` standalone on `$PORT`) |
| **Database** | Local SQLite file mounted at `./data/defire.db` (easy Time Machine / encrypted iCloud / restic backups) | Cloud SQL (PostgreSQL via Drizzle) or SQLite with Litestream → GCS bucket |
| **Authentication** | Localhost / Tailscale private network (optional PIN/passkey) | Identity-Aware Proxy (IAP), Firebase Auth, or single-household OAuth allowlist |
| **AI / MCP Access** | Local stdio MCP server directly connected to Claude Desktop / Claude Code / Gemini CLI | Remote Streamable HTTP MCP endpoint protected by OAuth/bearer token |
| **Secrets** | `.env.local` (gitignored) | Google Secret Manager injected as env vars |

---

## 6. Security & Privacy Principles

- **Zero financial PII in Git:** Real exports, `.db` files, and credentials are gitignored and explicitly denied in `.claude/settings.json`.
- **Least-privilege MCP:** MCP tools are **read-only** against persisted financial data by default. What-if simulations accept override parameters in memory and return computed deltas without mutating saved plans.
- **No external telemetry:** DeFire phones home nowhere unless an explicit user-configured ingestion connector (e.g., Plaid) is invoked.
