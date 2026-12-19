"use client";

import {
  BadgeCheck,
  CircleSlash,
  Clock,
  RefreshCw,
} from "lucide-react";
import type {
  AperdAvailabilityStatus,
  AperdTermsFieldStatus,
} from "../types/aperd-availability";

export const STATUS_META: Record<
  AperdAvailabilityStatus,
  {
    label: string;
    className: string;
    Icon: typeof BadgeCheck;
  }
> = {
  AVAILABLE: {
    label: "Tersedia",
    className: "bg-[#0D9488]/10 text-[#0D9488] border border-transparent",
    Icon: BadgeCheck,
  },
  NOT_AVAILABLE: {
    label: "Tidak tersedia",
    className: "bg-[#F1F5F9] text-[#475569] border border-transparent",
    Icon: CircleSlash,
  },
  PENDING_VERIFICATION: {
    label: "Menunggu verifikasi",
    className: "bg-[#F59E0B]/20 text-[#92400E] border border-transparent",
    Icon: Clock,
  },
  OUTDATED_NEEDS_UPDATE: {
    label: "Perlu pembaruan",
    className:
      "bg-[#F59E0B]/15 text-[#92400E] border border-dashed border-[#F59E0B]",
    Icon: RefreshCw,
  },
};

export function AvailabilityStatusBadge({
  status,
}: {
  status: AperdAvailabilityStatus;
}) {
  const meta = STATUS_META[status];
  const Icon = meta.Icon;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function formatAperdDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatTermsMoney(
  amount: number | null | undefined,
  fieldStatus: AperdTermsFieldStatus,
  currencyCode: string | null | undefined
): string {
  if (fieldStatus === "NOT_APPLICABLE") return "Tidak berlaku";
  if (fieldStatus === "CONFLICT_REVIEW") return "Sedang ditinjau (konflik sumber)";
  if (fieldStatus === "PENDING_VERIFICATION") return "Menunggu verifikasi";
  if (amount === null || amount === undefined || fieldStatus === "NOT_PROVIDED") {
    return "Tidak disediakan sumber";
  }
  const prefix = !currencyCode || currencyCode === "IDR" ? "Rp" : `${currencyCode} `;
  return `${prefix}${amount.toLocaleString("id-ID", {
    maximumFractionDigits: 0,
  })}`;
}
