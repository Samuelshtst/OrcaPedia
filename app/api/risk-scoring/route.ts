import {
  handleGetRiskScoring,
  handleRetryRiskScoring,
} from "@/modules/risk_scoring_classification/api/scoring";

export const GET = handleGetRiskScoring;
export const POST = handleRetryRiskScoring;
