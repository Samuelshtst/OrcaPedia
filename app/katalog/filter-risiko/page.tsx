import type { Metadata } from "next";
import { RiskBasedFilterPage } from "@/modules/risk_based_product_filtering/views/risk-based-filter-page";

export const metadata: Metadata = {
  title: "Saring Katalog Sesuai Profil Risiko — OrcaPedia",
  description:
    "Saring katalog reksa dana berdasarkan profil risiko, tujuan, dan jangka waktu secara edukatif dan transparan.",
};

export default function RiskBasedFilterRoutePage() {
  return <RiskBasedFilterPage />;
}
