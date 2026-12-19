import type { NextRequest } from "next/server";
import { handleAdminPublishRuleSet } from "@/modules/risk_based_product_filtering/api/risk-filter";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleAdminPublishRuleSet(id);
}
