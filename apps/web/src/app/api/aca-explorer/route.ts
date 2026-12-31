import { NextRequest, NextResponse } from "next/server";
import { dollarsToCents, type AcaPlanTier, type AcaSubsidyRegime } from "@defire/domain";
import { sweepAcaMagiCurve } from "@defire/engine";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const year = Number(sp.get("year") ?? 2026);
  const stateCode = (sp.get("state") ?? "MA").toUpperCase().slice(0, 2);
  const primaryAge = Math.max(30, Math.min(64, Number(sp.get("primaryAge") ?? 42)));
  const spouseAge = Math.max(30, Math.min(64, Number(sp.get("spouseAge") ?? 41)));
  const planTier = (sp.get("planTier") ?? "bronze_hsa") as AcaPlanTier;
  const useBronzeHsaDeduction = sp.get("useBronzeHsa") !== "false";
  const applyStateExchangeSubsidies = sp.get("stateWrap") !== "false";
  const regime = (sp.get("regime") ?? "statutory_400_fpl_cliff") as AcaSubsidyRegime;
  const ordinaryIncomeShare = Math.max(0, Math.min(1, Number(sp.get("ordShare") ?? 0.5)));

  const result = sweepAcaMagiCurve({
    year: year >= 2027 ? 2027 : 2026,
    primaryAge,
    spouseAge,
    stateCode,
    ordinaryIncomeShare,
    plan: {
      acaSubsidyRegime: regime,
      acaPlanTier: planTier,
      useBronzeHsaDeduction,
      applyStateExchangeSubsidies,
      age21MonthlySilverBenchmarkRealCents: dollarsToCents(490),
      healthcareInflationRate: 0.05,
      acaAnnualOutOfPocketRealCents: dollarsToCents(5_000),
      medicareAnnualPerPersonRealCents: dollarsToCents(7_800),
      employerCoveredAnnualCostRealCents: dollarsToCents(4_800),
    },
  });

  return NextResponse.json(result);
}
