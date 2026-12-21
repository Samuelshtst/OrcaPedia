import { NextRequest } from "next/server";
import { handleCheckEligibility } from "@/modules/referral_code_aperd_handoff/api/handoff";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleCheckEligibility(request);
}
