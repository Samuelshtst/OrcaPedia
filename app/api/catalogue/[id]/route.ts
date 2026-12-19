import { handleGetProductReference } from "@/modules/mutual_fund_product_catalogue/api/catalogue";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleGetProductReference(id);
}
