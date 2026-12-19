import { NextRequest } from "next/server";
import { handleResolveFfsDocument } from "@/modules/ffs_explorer_interactive_breakdown/api/ffs-explorer";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleResolveFfsDocument(req, id);
}
