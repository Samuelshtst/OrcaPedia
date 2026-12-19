import type { NextRequest } from "next/server";
import { handleCreateDcaSimulation } from "@/modules/ffs_analysis_comparison_simulation_tools/api/ffs-analysis";

export async function POST(req: NextRequest) {
  return handleCreateDcaSimulation(req);
}
