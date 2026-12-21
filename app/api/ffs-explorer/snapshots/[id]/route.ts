import { NextRequest } from "next/server";
import { handleGetFfsSnapshotDetail } from "@/modules/ffs_explorer_interactive_breakdown/api/ffs-explorer";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleGetFfsSnapshotDetail(req, id);
}
