import { handleGetHandoffEligibility } from "@/modules/product_aperd_availability_mapping/api/aperd-availability";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ productId: string; aperdId: string }> }
) {
  const { productId, aperdId } = await context.params;
  return handleGetHandoffEligibility(productId, aperdId);
}
