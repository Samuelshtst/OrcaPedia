import type { Metadata } from "next";
import { SubscriptionCheckoutPage } from "@/modules/subscription_checkout_order_management/views/subscription-checkout-page";

export const metadata: Metadata = {
  title: "Checkout & Riwayat Order — OrcaPedia",
  description:
    "Ringkasan order, pembayaran, invoice, receipt, dan riwayat transaksi layanan edukasi OrcaPedia.",
};

export default function CheckoutRoutePage() {
  return <SubscriptionCheckoutPage />;
}
