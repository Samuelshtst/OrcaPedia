import { NextRequest } from "next/server";
import { handleGetFfsExplorerContext } from "@/modules/ffs_explorer_interactive_breakdown/api/ffs-explorer";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return handleGetFfsExplorerContext(req);
}
