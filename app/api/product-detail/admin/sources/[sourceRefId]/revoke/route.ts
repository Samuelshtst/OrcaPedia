import type { NextRequest } from "next/server";
import { handleAdminRevokeDetailSourceRef } from "@/modules/mutual_fund_product_detail_information/api/product-detail";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ sourceRefId: string }> }
) {
  const { sourceRefId } = await context.params;
  return handleAdminRevokeDetailSourceRef(request, sourceRefId);
}
