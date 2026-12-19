"use client";

import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Loader2,
  XCircle,
} from "lucide-react";
import {
  SESSION_STATUS_LABELS,
  type HandoffSessionStatus,
} from "../types/handoff";

export function formatIdrCurrency(amount: number, currency = "IDR"): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatShortDateId(iso: string | null): string {
  if (!iso) return "Belum tersedia";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Belum tersedia";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatCountdown(msRemaining: number): string {
  const safe = Math.max(0, Math.floor(msRemaining / 1000));
  const min = String(Math.floor(safe / 60)).padStart(2, "0");
  const sec = String(safe % 60).padStart(2, "0");
  return `${min}:${sec}`;
}

export function HandoffSessionStatusChip({
  status,
}: {
  status: HandoffSessionStatus;
}) {
  const label = SESSION_STATUS_LABELS[status] ?? status;

  if (status === "READY" || status === "REDIRECT_ISSUED") {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#F0FDFA] px-2.5 py-1 text-xs font-semibold text-[#0F766E]">
        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === "INITIATED" || status === "ELIGIBILITY_PENDING") {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#F1F5F9] px-2.5 py-1 text-xs font-semibold text-[#334155]">
        <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === "AWAITING_AUTHORIZATION") {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#EFF6FF] px-2.5 py-1 text-xs font-semibold text-[#1E3A8A]">
        <Clock className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === "BLOCKED" || status === "FAILED" || status === "EXPIRED") {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#FEF3C7] px-2.5 py-1 text-xs font-semibold text-[#92400E]">
        {status === "BLOCKED" ? (
          <Ban className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
        ) : (
          <AlertTriangle className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
        )}
        <span>{label}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#F1F5F9] px-2.5 py-1 text-xs font-semibold text-[#475569]">
      <XCircle className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
