"use client";

import { AlertTriangle, BadgeCheck, Clock, Info } from "lucide-react";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import type { CatalogueDataMode } from "@prisma/client";
import type { GroupFreshnessStatus } from "../types/product-detail";

export function formatDetailDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function CategoryBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-md bg-[#0F172A]/5 px-2.5 py-1 text-xs font-semibold text-[#0F172A]">
      {label}
    </span>
  );
}

export function DataModeBadge({ mode }: { mode: CatalogueDataMode }) {
  if (mode === "DEMO") {
    if (!isPrototypeMode()) return null;
    return (
      <span className="inline-flex items-center rounded-md bg-[#F59E0B] px-2.5 py-1 text-xs font-semibold text-[#0F172A]">
        DEMO / SIMULASI
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md bg-[#0D9488]/10 px-2.5 py-1 text-xs font-semibold text-[#0D9488]">
      LIVE
    </span>
  );
}

export function FreshnessBadge({
  status,
  label,
}: {
  status: GroupFreshnessStatus;
  label: string;
}) {
  if (status === "FRESH") {
    return (
      <span className="inline-flex items-center rounded-full bg-[#0D9488]/10 px-2.5 py-0.5 text-xs font-semibold text-[#0D9488]">
        {label}
      </span>
    );
  }
  if (status === "STALE" || status === "PARTIAL" || status === "CONFLICT" || status === "ERROR") {
    return (
      <span className="inline-flex items-center rounded-full bg-[#F59E0B]/20 px-2.5 py-0.5 text-xs font-semibold text-[#92400E]">
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs font-semibold text-[#475569]">
      {label}
    </span>
  );
}

export function DataStatusBanner({
  ffsFreshness,
  ffsDataAsOf,
  partial,
  hasConflict,
}: {
  ffsFreshness: GroupFreshnessStatus;
  ffsDataAsOf: string | null;
  partial: boolean;
  hasConflict: boolean;
}) {
  if (hasConflict) {
    return (
      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#F59E0B] bg-[#F59E0B]/10 p-3.5 text-sm text-[#0F172A]">
        <AlertTriangle
          className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span>
          <strong>Sebagian field sedang ditinjau.</strong> Ditemukan perbedaan
          antara sumber resmi yang berbeda, sehingga nilai terkait ditahan
          sementara.
        </span>
      </div>
    );
  }

  if (ffsFreshness === "STALE") {
    return (
      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#F59E0B] bg-[#F59E0B]/10 p-3.5 text-sm text-[#0F172A]">
        <Clock
          className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span>
          <strong>Data perlu diperbarui.</strong> Terakhir diperbarui sumber
          pada{" "}
          <span className="tabular-nums font-medium">
            {formatDetailDate(ffsDataAsOf)}
          </span>
          . Periksa dokumen resmi sebelum memakainya.
        </span>
      </div>
    );
  }

  if (partial || ffsFreshness === "PARTIAL" || ffsFreshness === "MISSING") {
    return (
      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/60 bg-[#F59E0B]/10 p-3.5 text-sm text-[#0F172A]">
        <Info
          className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span>
          <strong>Sebagian data belum tersedia pada sumber.</strong> Kami tidak
          mengisinya dengan angka nol atau perkiraan.
        </span>
      </div>
    );
  }

  return (
    <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#0D9488]/25 bg-[#0D9488]/10 p-3.5 text-sm text-[#0F766E]">
      <BadgeCheck
        className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]"
        strokeWidth={2}
        aria-hidden="true"
      />
      <span>
        Data terverifikasi · FFS per{" "}
        <span className="tabular-nums font-semibold">
          {formatDetailDate(ffsDataAsOf)}
        </span>
      </span>
    </div>
  );
}

export function GlossaryTooltip({
  label,
  tip,
}: {
  label: string;
  tip: string;
}) {
  return (
    <span
      className="tip inline-block font-medium text-[#475569] focus:outline-none"
      tabIndex={0}
      data-tip={tip}
      aria-label={`${label}: ${tip}`}
    >
      {label}
    </span>
  );
}
