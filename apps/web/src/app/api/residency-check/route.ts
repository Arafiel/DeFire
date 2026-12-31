import { NextRequest, NextResponse } from "next/server";
import { dollarsToCents } from "@defire/domain";
import { evaluateResidencyAndSnowbirdRisk } from "@defire/engine";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const domicile = (sp.get("domicile") ?? "MA").toUpperCase().slice(0, 2);
  const snowbirdState = (sp.get("snowbirdState") ?? "HI").toUpperCase().slice(0, 2);
  const days = Math.max(0, Math.min(260, Number(sp.get("days") ?? 120)));
  const monthlyHousingDollars = Math.max(0, Number(sp.get("monthlyHousing") ?? 5200));
  const housingMode =
    (sp.get("housingMode") as "seasonal_rental" | "owned_secondary" | "long_term_lease") ??
    "seasonal_rental";
  const netWorthDollars = Math.max(0, Number(sp.get("netWorth") ?? 2_500_000));
  const hsaBalanceDollars = Math.max(0, Number(sp.get("hsaBalance") ?? 82_000));

  const evaluation = evaluateResidencyAndSnowbirdRisk({
    domicileStateCode: domicile,
    seasonalStays:
      days > 0
        ? [
            {
              id: "interactive-stay",
              stateCode: snowbirdState,
              plannedDays: days,
              housingMode,
              maintainsPermanentPlaceOfAbode: housingMode === "owned_secondary",
              monthlyHousingCostRealCents: dollarsToCents(monthlyHousingDollars),
              annualTravelCostRealCents: dollarsToCents(3_000),
              applyShortStayLodgingTax: true,
            },
          ]
        : [],
    projectedNetWorthCents: dollarsToCents(netWorthDollars),
    hsaBalanceCents: dollarsToCents(hsaBalanceDollars),
    annualHsaContributionCents: dollarsToCents(8_750),
    isPreMedicare: true,
  });

  return NextResponse.json(evaluation);
}
