import {
  handleConsumeLevel2Quota,
  handleGetLevel2Quota,
} from "@/modules/intermediate_learning/api/level2-quota";

export const dynamic = "force-dynamic";

export const GET = handleGetLevel2Quota;
export const POST = handleConsumeLevel2Quota;
