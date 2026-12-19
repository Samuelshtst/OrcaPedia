import type { Metadata } from "next";
import { MutualFundCataloguePage } from "@/modules/mutual_fund_product_catalogue/views/mutual-fund-catalogue-page";

export const metadata: Metadata = {
  title: "Katalog Reksa Dana — OrcaPedia",
  description:
    "Jelajahi katalog produk reksa dana RDPU, RDPT, RD Campuran, dan RD Saham secara netral dengan provenance sumber data yang transparan.",
};

export default function KatalogPage() {
  return <MutualFundCataloguePage />;
}
