# ADR-0007: 2026 Tax/ACA Regulatory Baseline, Snowbird Residency & Risk-Based Guardrails

- **Status:** Accepted
- **Date:** 2026-12-31
- **Author:** Gemini Pro (with user)
- **Scope:** Domain | Engine | MCP

## Context
Four parallel deep-research studies (UX Benchmarks, Early-40s FIRE Planning, Early-Retirement CPA/Tax Strategy, and Snowbirding/Multi-State FIRE) were completed on December 31, 2026 and stored permanently under `docs/research/` alongside the collated blueprint in `docs/DESIGN_PROPOSAL.md`. Several verified 2025–2026 US statutory changes and empirical findings require formally updating DeFire's modeling baseline so future agents never revert to outdated pre-2026 rules.

## Decision Drivers
- Keep deterministic engine rules aligned with enacted US federal and state law (OBBBA P.L. 119-21, IRS Rev. Procs. 2025-25 / 2025-32 / 2026-26 / 2026-35, IRS Notice 2026-5, CMS 2026–2027 schedules, WA ESSB 6346, FL Amendment 3).
- Preserve all CPA/tax and multi-state research inside the repo so neither Gemini Pro nor Claude Pro has to redo baseline research in future sessions.
- Adopt empirically superior 50–60 yr withdrawal guardrails and snowbird residency modeling.

## Considered Options
1. **Codify the verified 2026–2027 statutory baseline, snowbird domicile/day-count model, Risk-Based Guardrails default, and reusable `docs/research/` knowledge base now.**
2. Keep simplified pre-2026 placeholders until late phases and re-research tax rules on demand.

## Decision
Adopt **Option 1**:
1. **Permanent Reusable Research Store (`docs/research/`):** Store all four verified playbooks permanently and require agents to read `docs/research/CPA_TAX_PLAYBOOK_EARLY_40S_FIRE.md` and `docs/research/SNOWBIRD_MULTISTATE_FIRE.md` before modifying tax, healthcare, or residency code (refreshing only annually indexed tables each Nov–Jan).
2. **2026–2027 Enacted ACA & OBBBA Tax Baseline:**
   - Enhanced ARP/IRA ACA subsidies expired Dec 31, 2025; `statutory_400_fpl_cliff` is current law (`2026`: `$84,600` cliff using 2025 HHS FPL `$21,150`; `2027`: `$86,560` using 2026 FPL `$21,640` — explicit 1-year HHS FPL lag).
   - `acaRepaymentCapEnabled: false` for 2026+ per P.L. 119-21 § 71305 (100% uncapped excess APTC clawback; default UI/engine safe target ≤385% FPL).
   - `acaBronzeHsaEligible: true` for 2026+ per P.L. 119-21 § 71307 & IRS Notice 2026-5 (all Exchange Bronze & Catastrophic plans unlock `$8,750`/`$9,000` family above-the-line MAGI deduction).
   - Permanent TCJA brackets, `$32,200` MFJ std. ded. (2026), `$98,900` 0% LTCG MFJ, 50% AMT phaseout (2026+), RMD age **75** for 1960+ cohorts, and state conformity flags (`CA`/`NJ` non-conforming HSAs, `WA` CGT + 2028 9.9% >`$1M` tax, 9 community-property double step-up states).
3. **First-Class Snowbird & Multi-State Modeling:** Split residency into `domicileStateCode` + `seasonalStays[]`, track independent spouse day counts against 150/183/200-day statutory residency & 6-month Medicare Advantage disenrollment rules, model `4 U.S.C. § 114` retirement source-tax protection vs. state-sourced RSUs/rentals, and flag vacant-home (>30–60 day) & duplicate-homestead risks.
4. **Withdrawal & UX Architecture:** Adopt **Risk-Based Guardrails** (with CAPE-adjusted SWR, Bond Tent, and Rolling Historical + Seeded Block-Bootstrap Monte Carlo) as the operational post-retirement standard, alongside Dual-Mode (`Plan` / `Operate`) and Dual-Lens (`At-a-Glance` / `Workbench`) UX with strict Engine-vs-AI-via-MCP provenance separation.

## Consequences
### Positive
- Eliminates redundant research across Gemini and Claude sessions.
- Prevents catastrophic modeling bugs (e.g., assuming expired 8.5% ACA caps, ignoring uncapped APTC clawback, missing Bronze HSA eligibility, or treating WA as pure 0% post-2027).

### Negative / Trade-offs
- Requires an annual Nov–Jan table refresh commit when new IRS Rev. Procs., HHS FPL, and CMS Medicare/IRMAA figures are published.

## Do Not Revisit Unless...
Congress enacts new federal ACA subsidy or tax-bracket legislation, or target states amend residency/income tax statutes (in which case update `docs/research/CPA_TAX_PLAYBOOK_EARLY_40S_FIRE.md`, `docs/ASSUMPTIONS.md`, and log a follow-up ADR).
