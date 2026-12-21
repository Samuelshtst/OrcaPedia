import { AperdHandoffPage } from "@/modules/referral_code_aperd_handoff/views/aperd-handoff-page";

export default async function AperdHandoffRoute({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    aperdId?: string;
    mappingId?: string;
    termsVersionId?: string;
    source?: string;
    entry?: string;
    back?: string;
  }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const rawSource = sp.source ?? sp.entry;
  const sourceEntryPoint =
    rawSource === "PRODUCT_DETAIL"
      ? "PRODUCT_DETAIL"
      : "MULTI_APERD_COMPARISON";

  return (
    <AperdHandoffPage
      productId={id}
      aperdId={sp.aperdId ?? ""}
      availabilityMappingId={sp.mappingId}
      termsVersionId={sp.termsVersionId}
      sourceEntryPoint={sourceEntryPoint}
      backHref={sp.back && sp.back.startsWith("/") ? sp.back : undefined}
    />
  );
}
