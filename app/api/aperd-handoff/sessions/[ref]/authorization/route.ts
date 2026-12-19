import { NextRequest } from "next/server";
import { handleRecordAuthorization } from "@/modules/referral_code_aperd_handoff/api/handoff";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ ref: string }> }
) {
  const { ref } = await context.params;
  return handleRecordAuthorization(ref, request);
}
