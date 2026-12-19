"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  HelpCircle,
  Lock,
  ShieldAlert,
} from "lucide-react";

export function StatusChip({ status }: { status: string }) {
  const s = status.toUpperCase();

  if (
    s === "ACTIVE" ||
    s === "NORMAL" ||
    s === "SUCCESS" ||
    s === "APPROVED" ||
    s === "PUBLISHED" ||
    s === "COMPLETED" ||
    s === "AVAILABLE" ||
    s === "YA"
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-200 px-2.5 py-0.5 text-xs font-semibold text-teal-800 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
        {labelForStatus(s)}
      </span>
    );
  }

  if (
    s === "DEGRADED" ||
    s === "DENIED" ||
    s === "BLOCKED" ||
    s === "FAILED" ||
    s === "REJECTED" ||
    s === "IN_REVIEW" ||
    s === "PENDING_VERIFICATION" ||
    s === "PENDING" ||
    s === "AWAITING_PAYMENT"
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-800 whitespace-nowrap">
        {s === "DENIED" || s === "BLOCKED" ? (
          <ShieldAlert className="h-3.5 w-3.5" strokeWidth={2} />
        ) : (
          <AlertTriangle className="h-3.5 w-3.5" strokeWidth={2} />
        )}
        {labelForStatus(s)}
      </span>
    );
  }

  if (s === "UNKNOWN" || s === "DATA_UNAVAILABLE") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-300 px-2.5 py-0.5 text-xs font-semibold text-slate-700 whitespace-nowrap">
        <HelpCircle className="h-3.5 w-3.5" strokeWidth={2} />
        Data tidak tersedia
      </span>
    );
  }

  if (s === "REVOKED" || s === "EXPIRED" || s === "ARCHIVED" || s === "SUPERSEDED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200 border border-slate-300 px-2.5 py-0.5 text-xs font-semibold text-slate-700 whitespace-nowrap">
        <Lock className="h-3.5 w-3.5" strokeWidth={2} />
        {labelForStatus(s)}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-600 whitespace-nowrap">
      <Clock className="h-3.5 w-3.5" strokeWidth={2} />
      {labelForStatus(s)}
    </span>
  );
}

function labelForStatus(s: string): string {
  switch (s) {
    case "ACTIVE":
      return "Aktif";
    case "NORMAL":
      return "Normal";
    case "DEGRADED":
      return "Terganggu";
    case "SUCCESS":
      return "Berhasil";
    case "FAILED":
      return "Gagal";
    case "DENIED":
      return "Ditolak";
    case "BLOCKED":
      return "Diblokir";
    case "APPROVED":
      return "Disetujui";
    case "PUBLISHED":
      return "Terbit";
    case "UNPUBLISHED":
      return "Belum terbit";
    case "SUPERSEDED":
      return "Digantikan";
    case "ARCHIVED":
      return "Diarsipkan";
    case "DRAFT":
      return "Draf";
    case "IN_REVIEW":
      return "Dalam tinjauan";
    case "REJECTED":
      return "Ditolak";
    case "REVOKED":
      return "Dicabut";
    case "EXPIRED":
      return "Kedaluwarsa";
    case "PENDING_VERIFICATION":
      return "Menunggu Verifikasi";
    case "PENDING":
      return "Menunggu";
    case "AWAITING_PAYMENT":
      return "Menunggu Pembayaran";
    case "COMPLETED":
      return "Selesai";
    case "AVAILABLE":
      return "Tersedia";
    case "PROSPECT":
      return "Prospek";
    default:
      return s.replaceAll("_", " ");
  }
}

export function DataSourcePill({ source }: { source: "DATABASE" | "DEMO_FALLBACK" }) {
  return (
    <span
      className={
        source === "DATABASE"
          ? "inline-flex items-center gap-1 rounded-full bg-teal-50 border border-teal-200 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800"
          : "inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800"
      }
    >
      {source === "DATABASE" ? "Sumber: Database" : "Sumber: Simulasi Demo"}
    </span>
  );
}
