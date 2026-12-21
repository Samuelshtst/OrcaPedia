import type { NextRequest } from "next/server";
import { handleGetProductPerformance } from "@/modules/mutual_fund_product_detail_information/api/product-detail";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleGetProductPerformance(request, id);
}
