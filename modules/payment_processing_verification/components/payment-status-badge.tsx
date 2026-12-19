"use client";

import {
  Ban,
  CheckCircle2,
  Clock,
  Hourglass,
  SearchCheck,
  TriangleAlert,
} from "lucide-react";
import type { PaymentAttemptStatus } from "../types/payment-processing";

export function PaymentStatusBadge({
  status,
  latePayment = false,
  reviewReasonCode = null,
}: {
  status: PaymentAttemptStatus;
  latePayment?: boolean;
  reviewReasonCode?: string | null;
}) {
  if (status === "REVIEW_REQUIRED" || (status === "SUCCESS" && latePayment)) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
        <SearchCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
        Sedang diperiksa
      </span>
    );
  }

  if (reviewReasonCode && status === "PENDING") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
        <TriangleAlert className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
        Perlu pemeriksaan
      </span>
    );
  }

  switch (status) {
    case "SUCCESS":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-[#0D9488] ring-1 ring-teal-200">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          Berhasil
        </span>
      );
    case "FAILED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
          <TriangleAlert className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          Belum berhasil
        </span>
      );
    case "EXPIRED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-[#475569] ring-1 ring-slate-200">
          <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          Kedaluwarsa
        </span>
      );
    case "CANCELED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-[#475569] ring-1 ring-slate-200">
          <Ban className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          Dibatalkan
        </span>
      );
    case "INITIATING":
    case "PENDING":
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
          <Hourglass className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          Menunggu pembayaran
        </span>
      );
  }
}

export function OrderStatusBadgePB19({ status }: { status: string }) {
  switch (status) {
    case "PAYMENT_CONFIRMED":
    case "FULFILLMENT_PENDING":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-[#0D9488] ring-1 ring-teal-200">
          <CheckCircle2 className="h-3 w-3 shrink-0" strokeWidth={2} />
          Diproses sistem (PB-17)
        </span>
      );
    case "COMPLETED":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-[#0D9488] ring-1 ring-teal-200">
          <CheckCircle2 className="h-3 w-3 shrink-0" strokeWidth={2} />
          Selesai
        </span>
      );
    case "REVIEW_REQUIRED":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
          <SearchCheck className="h-3 w-3 shrink-0" strokeWidth={2} />
          Perlu pemeriksaan
        </span>
      );
    case "EXPIRED":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-[#475569]">
          Kedaluwarsa
        </span>
      );
    case "CANCELLED":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-[#475569]">
          Dibatalkan
        </span>
      );
    case "AWAITING_PAYMENT":
    case "CREATED":
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
          <Hourglass className="h-3 w-3 shrink-0" strokeWidth={2} />
          Menunggu pembayaran
        </span>
      );
  }
}
