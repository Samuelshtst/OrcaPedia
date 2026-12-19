import { NextRequest } from "next/server";
import { handleCheckHandoffEligibility } from "@/modules/multi_aperd_product_comparison/api/multi-aperd-comparison";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ productId: string }> }
) {
  const { productId } = await context.params;
  return handleCheckHandoffEligibility(productId, request);
}
