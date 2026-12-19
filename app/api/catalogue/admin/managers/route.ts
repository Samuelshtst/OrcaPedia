import type { NextRequest } from "next/server";
import { handleAdminUpsertManager } from "@/modules/mutual_fund_product_catalogue/api/catalogue";

export async function POST(request: NextRequest) {
  return handleAdminUpsertManager(request);
}
