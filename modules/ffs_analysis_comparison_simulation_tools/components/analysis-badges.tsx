"use client";

import { Info, ShieldAlert } from "lucide-react";
import { isPrototypeMode } from "@/shared/lib/app-mode";

const MONTH_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export function formatDateIdShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getUTCDate()} ${MONTH_ID[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function formatNumId(val: number, decimals = 2): string {
  return val.toLocaleString("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatRpId(val: number): string {
  const sign = val < 0 ? "−" : "";
  return `${sign}Rp${Math.abs(Math.round(val)).toLocaleString("id-ID")}`;
}

export function formatPctId(ratio: number, decimals = 2): string {
  const sign = ratio < 0 ? "−" : "";
  return `${sign}${formatNumId(Math.abs(ratio * 100), decimals)}%`;
}

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  COMPLETED: {
    label: "Lengkap",
    cls: "bg-teal-50 text-teal-800 border-teal-200",
  },
  CALCULATED: {
    label: "Lengkap",
    cls: "bg-teal-50 text-teal-800 border-teal-200",
  },
  PARTIAL: {
    label: "Parsial",
    cls: "bg-amber-50 text-amber-800 border-amber-200",
  },
  NOT_CALCULABLE: {
    label: "Tidak dapat dihitung",
    cls: "bg-amber-50 text-amber-800 border-amber-200",
  },
  NOT_COMPARABLE: {
    label: "Tidak sebanding",
    cls: "bg-amber-50 text-amber-800 border-amber-200",
  },
  MISSING: {
    label: "Tidak tersedia",
    cls: "bg-slate-100 text-slate-700 border-slate-200",
  },
  MISMATCHED: {
    label: "Tanggal berbeda",
    cls: "bg-amber-50 text-amber-800 border-amber-200",
  },
};

export function AnalysisStatusBadge({ status }: { status: string }) {
  const spec = STATUS_MAP[status] ?? {
    label: status,
    cls: "bg-slate-100 text-slate-700 border-slate-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${spec.cls}`}
    >
      {spec.label}
    </span>
  );
}

export function DemoTagBadge({ label = "DEMO" }: { label?: string }) {
  if (!isPrototypeMode()) {
    return null;
  }
  return (
    <span className="inline-flex items-center rounded bg-[#0F172A] px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white">
      {label}
    </span>
  );
}

export function AnalysisAlertBox({
  title,
  message,
  tone = "amber",
}: {
  title: string;
  message: string;
  tone?: "amber" | "teal";
}) {
  const cls =
    tone === "amber"
      ? "border-amber-200 bg-amber-50 text-amber-900"
      : "border-teal-200 bg-teal-50 text-teal-900";
  const Icon = tone === "amber" ? ShieldAlert : Info;
  return (
    <div className={`flex gap-3 rounded-xl border p-3.5 text-sm ${cls}`}>
      <Icon strokeWidth={2} className="mt-0.5 h-5 w-5 shrink-0" />
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 leading-relaxed">{message}</p>
      </div>
    </div>
  );
}

export function ComplianceDisclaimerStrip({ extra }: { extra?: string }) {
  return (
    <div className="mt-5 flex gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-[13px] text-amber-900">
      <Info strokeWidth={2} className="mt-0.5 h-4 w-4 shrink-0" />
      <p className="leading-relaxed">
        <strong className="font-semibold">
          Kinerja masa lalu tidak menjamin kinerja masa depan.
        </strong>{" "}
        Hasil ini bersifat historis/hipotetis dan edukatif — bukan rekomendasi
        membeli, menjual, atau memilih produk. {extra ?? ""}
      </p>
    </div>
  );
}
