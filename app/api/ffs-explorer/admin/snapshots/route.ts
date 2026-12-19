import { NextRequest } from "next/server";
import { handleAdminIngestSnapshot } from "@/modules/ffs_explorer_interactive_breakdown/api/ffs-explorer";

export async function POST(req: NextRequest) {
  return handleAdminIngestSnapshot(req);
}
