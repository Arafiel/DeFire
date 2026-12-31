import type { Cents, SeasonalStay } from "@defire/domain";
import { getStateTaxProfile } from "./taxes.js";

export type RiskSeverity = "critical" | "warning" | "info" | "opportunity";

export interface ResidencyRiskFinding {
  code: string;
  severity: RiskSeverity;
  title: string;
  detail: string;
  estimatedAnnualImpactCents?: Cents;
}

export interface SnowbirdStayCostBreakdown {
  stateCode: string;
  plannedDays: number;
  baseHousingCents: Cents;
  shortStayLodgingTaxCents: Cents;
  travelCents: Cents;
  totalAnnualSnowbirdCostCents: Cents;
}

export interface ResidencyRiskEvaluation {
  domicileStateCode: string;
  domicileStateName: string;
  domicileDays: number;
  totalAwayDays: number;
  estateTaxExposureFlag: boolean;
  estimatedStateEstateExemptionCents: Cents | null;
  hsaStateNonConformityAnnualDragCents: Cents;
  totalSnowbirdAnnualCostCents: Cents;
  stayBreakdowns: SnowbirdStayCostBreakdown[];
  findings: ResidencyRiskFinding[];
}

/**
 * Computes annual seasonal snowbird cost (housing + HI <180-day 18.5% TAT/GET + travel).
 */
export function computeSeasonalStaysAnnualCost(
  stays: SeasonalStay[],
  inflationFactor = 1.0,
): { totalCents: Cents; breakdowns: SnowbirdStayCostBreakdown[] } {
  const breakdowns: SnowbirdStayCostBreakdown[] = [];
  let totalCents = 0;

  for (const stay of stays) {
    const months = stay.plannedDays / 30;
    const baseHousingCents = Math.round(
      stay.monthlyHousingCostRealCents * months * inflationFactor,
    );

    // Hawaii Act 96 (eff. Jan 1, 2026): 11% state TAT + ~3% county TAT + ~4.5% GET = ~18.5% on stays <180 consecutive days!
    let shortStayLodgingTaxCents = 0;
    if (
      stay.stateCode.toUpperCase() === "HI" &&
      stay.housingMode === "seasonal_rental" &&
      stay.applyShortStayLodgingTax &&
      stay.plannedDays < 180
    ) {
      shortStayLodgingTaxCents = Math.round(baseHousingCents * 0.185);
    }

    const travelCents = Math.round(stay.annualTravelCostRealCents * inflationFactor);
    const totalAnnualSnowbirdCostCents = baseHousingCents + shortStayLodgingTaxCents + travelCents;
    totalCents += totalAnnualSnowbirdCostCents;

    breakdowns.push({
      stateCode: stay.stateCode.toUpperCase(),
      plannedDays: stay.plannedDays,
      baseHousingCents,
      shortStayLodgingTaxCents,
      travelCents,
      totalAnnualSnowbirdCostCents,
    });
  }

  return { totalCents, breakdowns };
}

/**
 * Deterministic multi-state residency, tax-conformity, estate, and snowbird risk evaluator.
 * Specifically encodes verified 2026 MA, CA, and HI corridor rules (REQ-14).
 */
export function evaluateResidencyAndSnowbirdRisk(params: {
  domicileStateCode: string;
  seasonalStays: SeasonalStay[];
  projectedNetWorthCents: Cents;
  hsaBalanceCents?: Cents;
  annualHsaContributionCents?: Cents;
  isPreMedicare?: boolean;
}): ResidencyRiskEvaluation {
  const domicile = getStateTaxProfile(params.domicileStateCode);
  const findings: ResidencyRiskFinding[] = [];
  const totalAwayDays = params.seasonalStays.reduce((sum, s) => sum + s.plannedDays, 0);
  const domicileDays = Math.max(0, 365 - totalAwayDays);

  const { totalCents: totalSnowbirdAnnualCostCents, breakdowns } = computeSeasonalStaysAnnualCost(
    params.seasonalStays,
    1.0,
  );

  // 1. Check CA / NJ HSA Non-Conformity
  let hsaStateNonConformityAnnualDragCents = 0;
  if (!domicile.conformsToFederalHsa) {
    const estYield = Math.round((params.hsaBalanceCents ?? 0) * 0.025); // ~2.5% annual dividends/interest/turnover
    const contrib = params.annualHsaContributionCents ?? 0;
    hsaStateNonConformityAnnualDragCents = Math.round(
      (estYield + contrib) * domicile.ordinaryTopMarginalRate,
    );
    findings.push({
      code: "HSA_STATE_NON_CONFORMITY",
      severity: "warning",
      title: `${domicile.stateName} does NOT conform to federal HSA tax breaks`,
      detail: `${domicile.stateCode} taxes HSA contributions and annual internal dividends/interest/realized gains. Consider holding zero-dividend growth ETFs or US Treasuries inside your HSA if moving to ${domicile.stateCode}, and track separate state cost basis.`,
      estimatedAnnualImpactCents: hsaStateNonConformityAnnualDragCents,
    });
  }

  // 2. Domicile Estate Tax & Community Property Step-Up
  const estateTaxExposureFlag =
    domicile.stateEstateTaxExemptionCents != null &&
    params.projectedNetWorthCents > domicile.stateEstateTaxExemptionCents;

  if (estateTaxExposureFlag && domicile.stateEstateTaxExemptionCents != null) {
    findings.push({
      code: "STATE_ESTATE_TAX_EXPOSURE",
      severity: "warning",
      title: `Net worth exceeds ${domicile.stateName}'s $${(domicile.stateEstateTaxExemptionCents / 100_000_000).toFixed(2)}M state estate tax exemption`,
      detail: `${domicile.stateCode} has a non-portable estate tax threshold. Credit-shelter trusts or relocating to a zero-estate-tax state (like CA) before late life can eliminate state estate tax.`,
    });
  }

  if (domicile.communityProperty) {
    findings.push({
      code: "COMMUNITY_PROPERTY_DOUBLE_STEP_UP",
      severity: "opportunity",
      title: `${domicile.stateName} provides 100% Double Step-Up in Basis (Community Property)`,
      detail: `Under IRC § 1014(b)(6), 100% of community-property taxable brokerage and real estate resets to fair market value at the FIRST spouse's death (vs. 50% in common-law states like MA).`,
    });
  }

  // 3. Massachusetts-specific ACA & Exit Rules
  if (domicile.stateCode === "MA") {
    findings.push({
      code: "MA_ACA_ADVANTAGE",
      severity: "opportunity",
      title: "MA Health Connector 2:1 Age Curve & Guaranteed-Issue Medigap",
      detail:
        "Massachusetts caps ACA age-rating at 2:1 (vs. 3:1 federally), keeping age 55–64 premiums much lower, pilots ConnectorCare up to 500% FPL, and guarantees year-round Medigap issue at 65+.",
    });
    if (!domicile.has30DayDomiciliaryException) {
      findings.push({
        code: "MA_NO_30_DAY_EXCEPTION",
        severity: "info",
        title: "MA has NO 30-day domiciliary exception",
        detail:
          "Under M.G.L. c. 62, § 1(f), if MA remains your domicile you owe MA resident tax regardless of days spent out of state. To exit MA cleanly (e.g., to CA), fully sever MA domicile ties.",
      });
    }
  }

  // 4. Evaluate Each Seasonal Stay (especially Hawaii!)
  for (const stay of params.seasonalStays) {
    const stayProfile = getStateTaxProfile(stay.stateCode);
    const breakdown = breakdowns.find((b) => b.stateCode === stayProfile.stateCode);

    if (stay.plannedDays > domicileDays) {
      findings.push({
        code: "AWAY_EXCEEDS_DOMICILE_DAYS",
        severity: "critical",
        title: `Spending more days in ${stayProfile.stateCode} (${stay.plannedDays}d) than domicile ${domicile.stateCode} (${domicileDays}d)`,
        detail: `Spending more calendar days in a seasonal state than in your domicile state is a primary red flag in state residency audits.`,
      });
    }

    if (stayProfile.statutoryResidencyDays != null) {
      const warnCutoff = stayProfile.statutoryResidencyDays - 30;
      if (stay.plannedDays > stayProfile.statutoryResidencyDays) {
        findings.push({
          code: "STATUTORY_RESIDENCY_TRIGGERED",
          severity: "critical",
          title: `${stayProfile.stateName} residency threshold exceeded (${stay.plannedDays} > ${stayProfile.statutoryResidencyDays} days)`,
          detail:
            stayProfile.stateCode === "HI"
              ? `Under HRS § 235-1, spending >200 days in Hawaii triggers a rebuttable presumption of Hawaii tax residency on worldwide income!`
              : `Exceeding ${stayProfile.statutoryResidencyDays} days in ${stayProfile.stateCode} while maintaining a permanent place of abode triggers dual statutory residency.`,
        });
      } else if (stay.plannedDays >= warnCutoff) {
        findings.push({
          code: "STATUTORY_RESIDENCY_BUFFER_LOW",
          severity: "warning",
          title: `Approaching ${stayProfile.stateName}'s ${stayProfile.statutoryResidencyDays}-day threshold (${stay.plannedDays} planned days)`,
          detail: `Flight delays or partial arrival/departure days count as full days in most audit states. Keep a 20–30 day safety buffer.`,
        });
      }
    }

    // Hawaii-specific 180-day TAT vs 200-day residency & healthcare portability
    if (stayProfile.stateCode === "HI") {
      if (stay.housingMode === "seasonal_rental" && stay.plannedDays < 180) {
        findings.push({
          code: "HI_SHORT_STAY_TAT_SURCHARGE",
          severity: "warning",
          title: `Hawaii <180-day stay triggers ~18.5% TAT + GET lodging tax`,
          detail: `Effective Jan 1, 2026 (Act 96), HI state TAT rose to 11% (+ ~3% county TAT + ~4.5% GET) on rentals <180 consecutive days. A 180–199 day lease is TAT-exempt while staying under HI's 200-day residency presumption.`,
          estimatedAnnualImpactCents: breakdown?.shortStayLodgingTaxCents,
        });
      } else if (stay.housingMode === "seasonal_rental" && stay.plannedDays >= 180 && stay.plannedDays <= 200) {
        findings.push({
          code: "HI_180_199_SWEET_SPOT",
          severity: "opportunity",
          title: `Hawaii ${stay.plannedDays}-day lease hits the TAT-exempt (≥180d) & non-resident (≤200d) sweet spot`,
          detail: `A consecutive lease of 180–199 days avoids ~14% Hawaii TAT while staying under HRS § 235-1's >200-day residency presumption. Verify day counts carefully so travel delays do not push you past Day 200.`,
        });
      }

      if (stay.housingMode === "owned_secondary") {
        findings.push({
          code: "HI_HARPTA_AND_VACANCY",
          severity: "info",
          title: "Owning Hawaii property triggers 7.25% HARPTA withholding on future sale & vacancy-rider checks",
          detail:
            "Nonresident sellers face 7.25% gross-price HARPTA escrow withholding unless Form N-288B is filed ≥10 business days before closing. Standard HO-3 policies also restrict coverage after 30–60 days vacant.",
        });
      }

      if (params.isPreMedicare ?? true) {
        if (domicile.stateCode === "CA") {
          findings.push({
            code: "CA_HI_KAISER_PORTABILITY",
            severity: "opportunity",
            title: "Pre-65 Healthcare Synergy: Kaiser Permanente CA ↔ Hawaii Visiting Member",
            detail:
              "Unlike most narrow mainland HMOs (emergency-only in HI), Kaiser Permanente operates clinics & hospitals in both CA and Hawaii. Verify exact Covered CA individual EOC Visiting Member copays annually.",
          });
        } else if (domicile.stateCode === "MA") {
          findings.push({
            code: "MA_HI_BLUECARD_PORTABILITY",
            severity: "info",
            title: "Pre-65 Healthcare Portability: Verify BCBS MA BlueCard® (HMSA) for Hawaii",
            detail:
              "Most MA Health Connector HMO/ConnectorCare plans cover emergencies only out of state. Confirm whether your selected BCBS MA plan includes nationwide BlueCard PPO access (via HMSA in Hawaii) or budget a cash urgent-care & mainland-return buffer.",
          });
        }
      }

      if (stay.plannedDays > 180) {
        findings.push({
          code: "MEDICARE_ADVANTAGE_6MO_TRAP",
          severity: "warning",
          title: "Post-65 Warning: Avoid Medicare Advantage for >6-month Hawaii snowbirding",
          detail:
            "Under 42 CFR § 422.74, local Medicare Advantage plans must disenroll members absent >6 consecutive months. Choose Original Medicare + Medigap Plan G at 65 for nationwide MA/CA/HI portability.",
        });
      }
    }
  }

  return {
    domicileStateCode: domicile.stateCode,
    domicileStateName: domicile.stateName,
    domicileDays,
    totalAwayDays,
    estateTaxExposureFlag,
    estimatedStateEstateExemptionCents: domicile.stateEstateTaxExemptionCents,
    hsaStateNonConformityAnnualDragCents,
    totalSnowbirdAnnualCostCents,
    stayBreakdowns: breakdowns,
    findings,
  };
}
