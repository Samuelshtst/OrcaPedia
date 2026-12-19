import type { NextRequest } from "next/server";
import { handleGetCatalogueFilters } from "@/modules/mutual_fund_product_catalogue/api/catalogue";

export async function GET(request: NextRequest) {
  return handleGetCatalogueFilters(request);
}
