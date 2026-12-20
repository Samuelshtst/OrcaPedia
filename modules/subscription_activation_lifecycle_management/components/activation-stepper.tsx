"use client";

import { CheckCircle2, Clock3, Loader2, RefreshCw } from "lucide-react";
import { formatRupiah } from "@/shared/lib/format";
import type { PendingActivationOrderDTO } from "../types/subscription-lifecycle";

/**
 * ActivationStepper WF-20 §4:
 * Pembayaran terverifikasi -> Order siap -> Aktivasi paket -> Selesai.
 * Menegaskan parameter URL seperti ?success=true tidak pernah mengaktifkan paket.
 */
export function ActivationStepper({
  order,
  isFulfilling,
  onTriggerFulfill,
}: {
  order: PendingActivationOrderDTO;
  isFulfilling: boolean;
  onTriggerFulfill: () => void;
}) {
  const isReview = order.orderStatus === "REVIEW_REQUIRED";
  const steps = [
    {
      label: "Pembayaran terverifikasi",
      state: "done" as const,
    },
    {
      label: "Order siap dipenuhi",
      state: "done" as const,
    },
    {
      label: "Aktivasi paket (PB-20)",
      state: isReview ? ("hold" as const) : ("active" as const),
    },
    {
      label: "Selesai",
      state: "pending" as const,
    },
  ];

  return (
    <section
      aria-label="Tahapan aktivasi langganan"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-base font-bold text-[#0F172A]">
            {isReview
              ? "Aktivasi Paket Ditahan untuk Tinjauan"
              : "Memproses Aktivasi Langganan"}
          </h2>
          <p className="mt-1 text-sm tabular-nums text-[#475569]">
            {isReview
              ? `Pesanan ${order.orderNumber} (${order.packageName}) memerlukan peninjauan tim operasional sebelum paket diaktifkan.`
              : `Pembayaran untuk ${order.packageName} (${formatRupiah(order.totalAmount)}) telah terverifikasi. Menunggu penyelesaian aktivasi dari server.`}
          </p>
        </div>
        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-[#475569] tabular-nums">
          {order.orderNumber}
        </span>
      </div>

      <ol className="mt-5 grid gap-3 sm:grid-cols-4">
        {steps.map((step, idx) => (
          <li
            key={step.label}
            className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-medium ${
              step.state === "done"
                ? "border-teal-200 bg-teal-50/70 text-[#0D9488]"
                : step.state === "active"
                  ? "border-[#0F172A] bg-white text-[#0F172A]"
                  : step.state === "hold"
                    ? "border-amber-200 bg-amber-50 text-amber-800"
                    : "border-[#E2E8F0] bg-[#F9FAFB] text-slate-400"
            }`}
          >
            {step.state === "done" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2} />
            ) : step.state === "active" ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" strokeWidth={2} />
            ) : (
              <Clock3 className="h-4 w-4 shrink-0" strokeWidth={2} />
            )}
            <span>
              {idx + 1}. {step.label}
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-4 flex flex-col justify-between gap-3 border-t border-[#E2E8F0] pt-4 sm:flex-row sm:items-center">
        <p className="text-xs text-[#475569]">
          Aktivasi hanya berjalan setelah pembayaran terverifikasi oleh sistem,
          bukan dari halaman ini atau parameter URL.
        </p>
        {!isReview && (
          <button
            type="button"
            onClick={onTriggerFulfill}
            disabled={isFulfilling}
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${isFulfilling ? "animate-spin" : ""}`}
              strokeWidth={2}
            />
            {isFulfilling ? "Memproses aktivasi..." : "Proses Aktivasi Sekarang"}
          </button>
        )}
      </div>
    </section>
  );
}
