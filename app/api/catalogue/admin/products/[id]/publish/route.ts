import type { NextRequest } from "next/server";
import { handleAdminPublishProduct } from "@/modules/mutual_fund_product_catalogue/api/catalogue";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleAdminPublishProduct(request, id);
}
