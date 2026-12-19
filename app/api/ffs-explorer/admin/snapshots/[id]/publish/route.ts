import { NextRequest } from "next/server";
import { handleAdminPublishSnapshot } from "@/modules/ffs_explorer_interactive_breakdown/api/ffs-explorer";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleAdminPublishSnapshot(req, id);
}
