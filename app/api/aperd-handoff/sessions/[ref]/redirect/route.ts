import { NextRequest } from "next/server";
import { handleResolveRedirect } from "@/modules/referral_code_aperd_handoff/api/handoff";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ ref: string }> }
) {
  const { ref } = await context.params;
  return handleResolveRedirect(ref, request);
}
