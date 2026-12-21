import type { NextRequest } from "next/server";
import { handleGetAnalysisRunDetail } from "@/modules/ffs_analysis_comparison_simulation_tools/api/ffs-analysis";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleGetAnalysisRunDetail(req, id);
}
