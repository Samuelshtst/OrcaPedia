import { NextRequest } from "next/server";
import { handleListProductAperdAvailability } from "@/modules/product_aperd_availability_mapping/api/aperd-availability";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ productId: string }> }
) {
  const { productId } = await context.params;
  return handleListProductAperdAvailability(productId, request);
}
