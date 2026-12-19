import type { NextRequest } from "next/server";
import { handleAdminPublishDetailVersion } from "@/modules/mutual_fund_product_detail_information/api/product-detail";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ versionId: string }> }
) {
  const { versionId } = await context.params;
  return handleAdminPublishDetailVersion(request, versionId);
}
