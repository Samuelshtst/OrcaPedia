import { NextRequest } from "next/server";
import { handleAdminAttachSource } from "@/modules/product_aperd_availability_mapping/api/aperd-availability";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ mappingId: string }> }
) {
  const { mappingId } = await context.params;
  return handleAdminAttachSource(mappingId, request);
}
