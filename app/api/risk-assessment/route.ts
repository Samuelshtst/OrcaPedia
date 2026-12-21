import {
  handleGetRiskAssessment,
  handleSaveRiskAnswer,
} from "@/modules/risk_profiling_assessment/api/assessment";

export const dynamic = "force-dynamic";

export const GET = handleGetRiskAssessment;
export const POST = handleSaveRiskAnswer;
