import type { NextRequest } from "next/server";
import { handleListCatalogue } from "@/modules/mutual_fund_product_catalogue/api/catalogue";

export async function GET(request: NextRequest) {
  return handleListCatalogue(request);
}
