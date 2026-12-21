import type { NextRequest } from "next/server";
import {
  handleAdminCreateDraftRuleSet,
  handleAdminListRuleSets,
} from "@/modules/risk_based_product_filtering/api/risk-filter";

export const dynamic = "force-dynamic";

export async function GET() {
  return handleAdminListRuleSets();
}

export async function POST(request: NextRequest) {
  return handleAdminCreateDraftRuleSet(request);
}
