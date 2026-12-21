import type { Metadata } from "next";
import { Suspense } from "react";
import { SubscriptionCheckoutPage } from "@/modules/subscription_checkout_order_management/views/subscription-checkout-page";

export const metadata: Metadata = {
  title: "Checkout & Riwayat Order — OrcaPedia",
  description:
    "Ringkasan order, pembayaran, invoice, receipt, dan riwayat transaksi layanan edukasi OrcaPedia.",
};

export default function CheckoutRoutePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F9FAFB] text-sm text-[#475569]">
          Memuat halaman checkout…
        </div>
      }
    >
      <SubscriptionCheckoutPage />
    </Suspense>
  );
}
