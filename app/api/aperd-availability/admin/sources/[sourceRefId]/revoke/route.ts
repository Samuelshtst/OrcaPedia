import { NextRequest } from "next/server";
import { handleAdminRevokeSource } from "@/modules/product_aperd_availability_mapping/api/aperd-availability";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ sourceRefId: string }> }
) {
  const { sourceRefId } = await context.params;
  return handleAdminRevokeSource(sourceRefId, request);
}
