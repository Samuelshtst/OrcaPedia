import type { NextRequest } from "next/server";
import { handleAdminUpsertProfileRule } from "@/modules/risk_based_product_filtering/api/risk-filter";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleAdminUpsertProfileRule(request, id);
}
