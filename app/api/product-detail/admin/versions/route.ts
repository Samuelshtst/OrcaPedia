import type { NextRequest } from "next/server";
import { handleAdminCreateDetailVersion } from "@/modules/mutual_fund_product_detail_information/api/product-detail";

export async function POST(request: NextRequest) {
  return handleAdminCreateDetailVersion(request);
}
