import { handleGetSessionDisclosure } from "@/modules/referral_code_aperd_handoff/api/handoff";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ ref: string }> }
) {
  const { ref } = await context.params;
  return handleGetSessionDisclosure(ref);
}
