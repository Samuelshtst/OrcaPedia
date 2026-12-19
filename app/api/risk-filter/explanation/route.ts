import type { NextRequest } from "next/server";
import { handleGetFilterExplanation } from "@/modules/risk_based_product_filtering/api/risk-filter";

export async function GET(request: NextRequest) {
  return handleGetFilterExplanation(request);
}
