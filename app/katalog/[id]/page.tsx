import type { Metadata } from "next";
import { ProductDetailPage } from "@/modules/mutual_fund_product_detail_information/views/product-detail-page";

export const metadata: Metadata = {
  title: "Detail Produk Reksa Dana — OrcaPedia",
  description:
    "Lihat informasi detail produk reksa dana, ringkasan Fund Fact Sheet, komposisi portofolio, kinerja historis, dan provenance sumber data secara transparan.",
};

export default async function KatalogProductDetailRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProductDetailPage productId={id} />;
}
