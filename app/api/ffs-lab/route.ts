import { handleGetFfsLabContext } from "@/modules/ffs_lab_access_management/api/ffs-lab";

export async function GET() {
  return handleGetFfsLabContext();
}
