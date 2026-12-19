import { handleCancelSession } from "@/modules/referral_code_aperd_handoff/api/handoff";

export async function POST(
  _request: Request,
  context: { params: Promise<{ ref: string }> }
) {
  const { ref } = await context.params;
  return handleCancelSession(ref);
}
