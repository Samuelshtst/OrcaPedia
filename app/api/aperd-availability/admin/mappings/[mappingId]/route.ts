import { handleAdminGetMappingDetail } from "@/modules/product_aperd_availability_mapping/api/aperd-availability";

export async function GET(
  _request: Request,
  context: { params: Promise<{ mappingId: string }> }
) {
  const { mappingId } = await context.params;
  return handleAdminGetMappingDetail(mappingId);
}
