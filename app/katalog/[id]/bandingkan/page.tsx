import { MultiAperdComparisonPage } from "@/modules/multi_aperd_product_comparison/views/multi-aperd-comparison-page";

export default async function MultiAperdComparisonRoute({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ back?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  return (
    <MultiAperdComparisonPage
      productId={id}
      backHref={sp.back && sp.back.startsWith("/") ? sp.back : undefined}
    />
  );
}
