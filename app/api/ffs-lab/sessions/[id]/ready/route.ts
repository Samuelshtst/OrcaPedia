import { handleMarkWorkspaceReady } from "@/modules/ffs_lab_access_management/api/ffs-lab";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleMarkWorkspaceReady(id, request);
}
