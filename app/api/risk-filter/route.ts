import type { NextRequest } from "next/server";
import { handleEvaluateRiskFilter } from "@/modules/risk_based_product_filtering/api/risk-filter";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleEvaluateRiskFilter(request);
}
