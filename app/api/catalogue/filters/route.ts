import type { NextRequest } from "next/server";
import { handleGetCatalogueFilters } from "@/modules/mutual_fund_product_catalogue/api/catalogue";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleGetCatalogueFilters(request);
}
