import { handleAdjustFfsLabUsage } from "@/modules/ffs_lab_access_management/api/ffs-lab";

export async function POST(request: Request) {
  return handleAdjustFfsLabUsage(request);
}
