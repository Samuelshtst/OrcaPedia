import type { NextRequest } from "next/server";
import { handleAdminArchiveProduct } from "@/modules/mutual_fund_product_catalogue/api/catalogue";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleAdminArchiveProduct(request, id);
}
