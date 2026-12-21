import { NextRequest } from "next/server";
import { handleGetFfsComponentDetail } from "@/modules/ffs_explorer_interactive_breakdown/api/ffs-explorer";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string; code: string }> }
) {
  const { id, code } = await context.params;
  return handleGetFfsComponentDetail(req, id, code);
}
