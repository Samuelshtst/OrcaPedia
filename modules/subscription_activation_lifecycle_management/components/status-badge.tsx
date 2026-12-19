"use client";

import {
  CheckCircle2,
  Clock3,
  Loader2,
  PauseCircle,
  SearchCheck,
  ShieldCheck,
} from "lucide-react";

export type SubscriptionVisualStatus =
  | "ACTIVE"
  | "EXPIRING_SOON"
  | "EXPIRED"
  | "SUSPENDED"
  | "CANCELLED"
  | "TERMINATED"
  | "UNDER_REVIEW"
  | "PROCESSING";

/**
 * StatusBadge WF-20 §4:
 * Aktif (teal), Kedaluwarsa (slate), Ditangguhkan (amber),
 * Perlu tinjauan (amber), Memproses (navy outline). Tanpa warna merah.
 */
export function SubscriptionStatusBadge({
  status,
}: {
  status: SubscriptionVisualStatus;
}) {
  if (status === "ACTIVE") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-[#0D9488] ring-1 ring-inset ring-teal-200">
        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
        Aktif
      </span>
    );
  }

  if (status === "EXPIRING_SOON") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
        <Clock3 className="h-3.5 w-3.5" strokeWidth={2} />
        Hampir Berakhir
      </span>
    );
  }

  if (status === "PROCESSING") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0F172A] bg-white px-3 py-1 text-xs font-semibold text-[#0F172A]">
        <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
        Memproses
      </span>
    );
  }

  if (status === "SUSPENDED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
        <PauseCircle className="h-3.5 w-3.5" strokeWidth={2} />
        Ditangguhkan
      </span>
    );
  }

  if (status === "UNDER_REVIEW") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
        <SearchCheck className="h-3.5 w-3.5" strokeWidth={2} />
        Perlu Tinjauan
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-[#475569] ring-1 ring-inset ring-slate-200">
      <Clock3 className="h-3.5 w-3.5" strokeWidth={2} />
      {status === "CANCELLED"
        ? "Dibatalkan"
        : status === "TERMINATED"
          ? "Dihentikan"
          : "Kedaluwarsa"}
    </span>
  );
}

/**
 * RenewalModeBadge WF-20 §4:
 * Menegaskan perpanjangan manual tanpa auto-debit; tidak ada toggle auto-renew.
 */
export function RenewalModeBadge() {
  return (
    <div className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F9FAFB] px-3 py-1.5 text-xs font-medium text-[#475569]">
      <ShieldCheck className="h-4 w-4 shrink-0 text-[#0D9488]" strokeWidth={2} />
      <span>Perpanjangan manual — tidak ada auto-debit</span>
    </div>
  );
}
