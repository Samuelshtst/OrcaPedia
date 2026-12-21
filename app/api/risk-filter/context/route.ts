import { handleGetPersonalContext } from "@/modules/risk_based_product_filtering/api/risk-filter";

export const dynamic = "force-dynamic";

export async function GET() {
  return handleGetPersonalContext();
}
