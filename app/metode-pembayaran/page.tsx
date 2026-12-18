import type { Metadata } from "next";
import { PaymentMethodManagementPage } from "@/modules/payment_method_management/views/payment-method-management-page";

export const metadata: Metadata = {
  title: "Metode Pembayaran & Admin Console — OrcaPedia",
  description:
    "Katalog metode pembayaran aktif, aturan kelayakan fail-closed, dan konsol manajemen metode pembayaran layanan edukasi OrcaPedia.",
};

export default function PaymentMethodRoutePage() {
  return <PaymentMethodManagementPage />;
}
