import { handleGetFfsAnalysisContext } from "@/modules/ffs_analysis_comparison_simulation_tools/api/ffs-analysis";

export async function GET() {
  return handleGetFfsAnalysisContext();
}
