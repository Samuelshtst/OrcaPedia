import { Suspense } from "react";
import type { Metadata } from "next";
import { PaymentProcessingPage } from "@/modules/payment_processing_verification/views/payment-processing-page";

export const metadata: Metadata = {
  title: "Pembayaran & Verifikasi — OrcaPedia",
  description:
    "Pemrosesan instruksi pembayaran, verifikasi server-side, bukti transaksi, dan riwayat percobaan pembayaran layanan edukasi OrcaPedia.",
};

export default function PembayaranRoutePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F9FAFB] p-8 text-center text-sm text-[#475569]">
          Memuat halaman pembayaran…
        </div>
      }
    >
      <PaymentProcessingPage />
    </Suspense>
  );
}
