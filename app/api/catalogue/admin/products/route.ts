import type { NextRequest } from "next/server";
import { handleAdminUpsertProduct } from "@/modules/mutual_fund_product_catalogue/api/catalogue";

export async function POST(request: NextRequest) {
  return handleAdminUpsertProduct(request);
}
