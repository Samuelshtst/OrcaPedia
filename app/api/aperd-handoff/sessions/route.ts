import { NextRequest } from "next/server";
import { handleCreateSession } from "@/modules/referral_code_aperd_handoff/api/handoff";

export async function POST(request: NextRequest) {
  return handleCreateSession(request);
}
