# DeFire — Canonical Agent Operating Manual

> **Single Source of Truth for ALL AI coding agents (Gemini Pro, Claude Pro, and any future assistants).**
> `CLAUDE.md` and `GEMINI.md` both point here. Update this file—never duplicate policy rules across vendor-specific files.

## 1. Mission & Product Scope

**DeFire** is a personal, local-first FIRE (Financial Independence, Retire Early) planning and post-retirement financial management platform built for a married couple transitioning from **today → early-40s retirement → end of life** in the United States.

Core product pillars (see [docs/DOMAIN_MODEL.md](docs/DOMAIN_MODEL.md)):
1. **Multiple Accounts & Tax Buckets** — Taxable brokerage, Traditional 401(k)/IRA/403(b), Roth IRA/401(k), HSA, 529, cash/HYSA, real estate, mortgages/debts, pensions, and Social Security.
2. **Multi-State Living** — Year-by-year state residency timeline, state income/capital-gains/retirement-income tax rules, cost-of-living shifts, and relocation events.
3. **USA Early-40s Healthcare Bridge** — ACA Marketplace premiums by age/state, MAGI & Premium Tax Credit (PTC) cliff/cap modeling, Roth conversion vs. ACA subsidy trade-offs, HSA strategy, and Medicare + IRMAA transition at 65.
4. **Mortgage Payoff Planning** — Amortization, extra-principal vs. invest-the-difference modeling, lump-sum payoff timing, and downstream cash-flow / ACA MAGI impacts.
5. **End-of-Life & Longevity Planning** — Joint two-spouse horizons, survivor tax-bracket shift ("widow's penalty"), Social Security survivor rules, late-life Long-Term Care (LTC) shocks, and legacy/estate floor targets.
6. **Multi-Scenario Engine & Post-Retirement Management** — Branchable scenarios (retirement age, Coast/Barista/Fat FIRE, spending phases, sequence-of-returns stress tests) plus post-retirement operational guardrails (actual vs. plan, annual withdrawal & Roth conversion execution).
7. **AI-Powered Querying via MCP** — Local Model Context Protocol (MCP) server exposing normalized household data and deterministic simulation tools so Claude and Gemini can answer complex financial questions without doing mental math.

---

## 2. Non-Negotiable Engineering Invariants

1. **Deterministic Financial Math Only (No LLM Arithmetic)**
   - All projections, tax calculations, ACA subsidy estimates, and mortgage amortizations MUST live in pure, unit-tested TypeScript inside `packages/engine`.
   - LLMs (via MCP or UI) interpret results, propose scenarios, and explain trade-offs—they NEVER compute projection tables by hand.
2. **Money Representation**
   - Store monetary amounts as **integer minor units (cents)** (`Cents` branded `number` for values safely within `Number.MAX_SAFE_INTEGER`, i.e., up to ~$90 trillion) in domain models, DB storage, and engine calculations. Never use floating-point dollars for balances or cash flows.
   - Rates (returns, inflation, tax rates) are decimal fractions (`0.07` = 7%) and explicitly labeled `real` vs. `nominal`.
3. **Strict Architectural Layering**
   - `packages/domain` — Pure types, Zod schemas, constants. **Zero I/O, zero DB, zero framework imports.**
   - `packages/engine` — Pure deterministic simulation functions. **Depends only on `@defire/domain`. Zero I/O, zero randomness unless seeded PRNG is passed explicitly.**
   - `packages/ingestion` — Pluggable data connectors (Manual, CSV/OFX export import, Monarch Money MCP bridge, Plaid). Normalizes external data into `@defire/domain` schemas.
   - `packages/db` — SQLite + Drizzle ORM persistence behind clean repository functions. Portable to PostgreSQL/Cloud SQL later.
   - `packages/mcp-server` — MCP server calling `@defire/db` and `@defire/engine`. Read-only on persisted user data by default; scenario "what-if" calculations run ephemerally in memory unless explicitly saved.
   - `apps/web` — Next.js web application (UI + API routes). Thin presentation/orchestration layer; no business math in React components.
4. **Privacy & Data Safety**
   - **NEVER commit real personal financial data**, real account numbers, Plaid tokens, Monarch credentials, or `.db` files to Git.
   - Only anonymized synthetic fixtures (e.g., `packages/db/src/seed.ts`) may exist in version control.
   - All secrets live in `.env.local` (gitignored).
5. **Local-First Portability**
   - Every feature must run cleanly locally on macOS (Mac Mini) and inside Docker, with zero mandatory cloud vendor lock-in.
   - Keep deployment compatible with Google Cloud Run (stateless HTTP app + pluggable DB/storage adapter).

---

## 3. Mandatory Session Protocol (Gemini ↔ Claude Handoff)

Every agent session MUST follow this lifecycle so Gemini Pro and Claude Pro can seamlessly pick up where the other left off:

### Before Starting Work
1. Read [`docs/CURRENT_STATE.md`](docs/CURRENT_STATE.md) **first** — cold-start briefing of settled decisions (do not backtrack), anti-assumptions guardrails, what is already built, and the exact next concrete task queue.
2. Read [`docs/ASSUMPTIONS.md`](docs/ASSUMPTIONS.md) to distinguish confirmed user requirements from configurable modeling placeholders.
3. Read [`docs/SESSION_LOG.md`](docs/SESSION_LOG.md) (at least the latest 3 entries) to see what the previous agent completed and any open blockers.
4. Read [`docs/decisions/README.md`](docs/decisions/README.md) to check active Architecture Decision Records (ADRs).
5. Check [`docs/ROADMAP.md`](docs/ROADMAP.md) and run `git status && git log -n 5 --oneline`.

### During Work
- Keep changes focused and verifiable.
- Never silently assume personal financial inputs or hardcode tax/ACA magic numbers; make assumptions explicit in `@defire/domain` and record them in `docs/ASSUMPTIONS.md`.
- Add or update unit tests in `packages/engine` for every financial rule or edge case.
- If you make a significant architectural, schema, modeling, dependency, or API/MCP contract decision, **record an ADR** in `docs/decisions/NNNN-short-title.md` using `docs/decisions/0000-template.md` and register it in `docs/decisions/README.md`.

### Before Ending a Session
1. Run verification commands:
   ```bash
   pnpm typecheck
   pnpm test
   pnpm build
   ```
2. Update [`docs/CURRENT_STATE.md`](docs/CURRENT_STATE.md) so the next fresh agent instance knows what is now built, any newly settled choices, and the exact next tasks.
3. Append a concise entry to `docs/SESSION_LOG.md` noting:
   - Date & Agent (`Gemini Pro` or `Claude Pro`)
   - Summary of changes & files touched
   - ADRs created or updated
   - Verification results (tests/build status)
   - Next recommended steps / open questions for the next agent
4. Use clear commit messages prefixed with scope and optionally agent trailer, e.g.:
   `feat(engine): add ACA MAGI subsidy cliff model`

---

## 4. When to Create an ADR (`docs/decisions/`)

You **MUST** create or update an ADR whenever you:
- Add or replace a major library, framework, database, or runtime.
- Change database schema tables or storage backends.
- Change core financial modeling assumptions (e.g., tax calculation approximations, ACA subsidy rules, withdrawal order, inflation convention, Monte Carlo method).
- Change MCP tool signatures or add write capabilities to the MCP server.
- Change ingestion connectors (Monarch MCP, Plaid, CSV formats) or authentication/security posture.
- Change hosting/deployment architecture (Mac Mini Docker setup vs. Google Cloud Run).

See [docs/decisions/README.md](docs/decisions/README.md) and [docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md).

---

## 5. Standard Commands

```bash
pnpm install              # Install all workspace dependencies
pnpm dev                  # Start Next.js web app locally (http://localhost:3000)
pnpm typecheck            # Type-check all packages & apps
pnpm test                 # Run Vitest unit & integration tests across workspace
pnpm build                # Build all packages & production web bundle
pnpm db:seed              # Seed local SQLite database with synthetic couple data
pnpm mcp:start            # Launch the DeFire MCP server over stdio
```

---

## 6. Key Reference Files

- Cold-start briefing: [docs/CURRENT_STATE.md](docs/CURRENT_STATE.md)
- External-benchmark math audit report: [docs/MATH_AUDIT_VERIFICATION.md](docs/MATH_AUDIT_VERIFICATION.md)
- Unified application design proposal: [docs/DESIGN_PROPOSAL.md](docs/DESIGN_PROPOSAL.md)
- Reusable CPA/tax, FIRE, snowbird & UX research: [docs/research/README.md](docs/research/README.md)
- Architecture overview: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- FIRE domain specification: [docs/DOMAIN_MODEL.md](docs/DOMAIN_MODEL.md)
- Confirmed requirements & placeholders: [docs/ASSUMPTIONS.md](docs/ASSUMPTIONS.md)
- Gemini + Claude collaboration guide: [docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md)
- Decision log index: [docs/decisions/README.md](docs/decisions/README.md)
- Phased roadmap: [docs/ROADMAP.md](docs/ROADMAP.md)
- Session handoff log: [docs/SESSION_LOG.md](docs/SESSION_LOG.md)
