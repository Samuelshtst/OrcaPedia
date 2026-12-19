import { AperdAvailabilityPage } from "@/modules/product_aperd_availability_mapping/views/aperd-availability-page";

export default async function ProductAperdAvailabilityRoute({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ back?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  return (
    <AperdAvailabilityPage
      productId={id}
      backHref={
        sp.back && sp.back.startsWith("/") ? sp.back : undefined
      }
    />
  );
}
