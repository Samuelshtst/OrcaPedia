import { handleGetFfsLabContext } from "@/modules/ffs_lab_access_management/api/ffs-lab";

export const dynamic = "force-dynamic";

export async function GET() {
  return handleGetFfsLabContext();
}
