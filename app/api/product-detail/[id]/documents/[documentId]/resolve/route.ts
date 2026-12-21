import { handleResolveProductDocument } from "@/modules/mutual_fund_product_detail_information/api/product-detail";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string; documentId: string }> }
) {
  const { id, documentId } = await context.params;
  return handleResolveProductDocument(id, documentId);
}
