"use client";

import Link from "next/link";
import { AlertTriangle, Clock, HelpCircle, Info } from "lucide-react";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import type {
  FilteredProductItemDTO,
  RiskWarningDetailDTO,
} from "../types/risk-filter";

function formatIdDate(iso: string | null | undefined): string {
  if (!iso) return "Belum tercatat";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Belum tercatat";
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

interface FilteredProductCardProps {
  item: FilteredProductItemDTO;
  showEvaluation: boolean;
  onOpenWarning: (detail: RiskWarningDetailDTO, productName: string) => void;
  onPrototypeDetail?: (productName: string) => void;
  isPrototype: boolean;
}

export function FilteredProductCard({
  item,
  showEvaluation,
  onOpenWarning,
  onPrototypeDetail,
  isPrototype,
}: FilteredProductCardProps) {
  const { riskAttribute: ra, riskEvaluation: ev } = item;

  const renderEvaluationBox = () => {
    if (!showEvaluation) return null;

    if (ev.status === "EDUCATIONAL_WARNING" && ev.warningDetail) {
      return (
        <div className="mt-3 rounded-xl border border-[#F59E0B] bg-[#F59E0B]/10 p-3 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-[#92400E]">
            <AlertTriangle
              className="h-4 w-4 shrink-0 text-[#D97706]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>Peringatan edukatif</span>
          </div>
          <p className="mt-1 leading-relaxed text-[#78350F]">
            {ev.statusDescription}
          </p>
          <button
            type="button"
            onClick={() => onOpenWarning(ev.warningDetail!, item.productName)}
            className="mt-1 inline-flex min-h-12 items-center gap-1 font-semibold text-[#92400E] underline underline-offset-2 hover:text-[#78350F]"
          >
            <HelpCircle className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            <span>Mengapa peringatan ini?</span>
          </button>
        </div>
      );
    }

    if (ev.status === "NO_WARNING") {
      return (
        <div className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#334155]">
          <div className="flex items-center gap-1.5 font-semibold text-[#0F172A]">
            <Info className="h-4 w-4 shrink-0 text-[#475569]" strokeWidth={2} aria-hidden="true" />
            <span>Tanpa peringatan</span>
          </div>
          <p className="mt-1 leading-relaxed">
            Tidak ada peringatan dari aturan edukatif. Ini{" "}
            <strong className="underline">bukan</strong> jaminan produk sesuai
            untuk Anda.
          </p>
        </div>
      );
    }

    if (ev.status === "LABEL_STALE") {
      return (
        <div className="mt-3 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3 text-xs text-[#475569]">
          <div className="flex items-center gap-1.5 font-semibold text-[#0F172A]">
            <Clock className="h-4 w-4 shrink-0 text-[#64748B]" strokeWidth={2} aria-hidden="true" />
            <span>Label perlu diperbarui</span>
          </div>
          <p className="mt-1 leading-relaxed">
            Label risiko perlu diperbarui — tidak dipakai untuk penilaian.
          </p>
        </div>
      );
    }

    if (ev.status === "RISK_UNCLASSIFIED") {
      return (
        <div className="mt-3 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3 text-xs text-[#475569]">
          <p className="font-semibold text-[#0F172A]">Belum terklasifikasi</p>
          <p className="mt-1 leading-relaxed">{ev.statusDescription}</p>
        </div>
      );
    }

    return null;
  };

  return (
    <article className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5 transition hover:border-[#CBD5E1]">
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
        <span className="rounded-md bg-[#0F172A]/5 px-2.5 py-1 text-[#0F172A]">
          {item.categoryShortLabel}
        </span>
        {item.dataMode === "DEMO" ? (
          isPrototypeMode() ? (
            <span className="rounded-md bg-[#F59E0B]/20 px-2.5 py-1 text-[#92400E]">
              DEMO / SIMULASI
            </span>
          ) : null
        ) : (
          <span className="rounded-md bg-[#0D9488]/15 px-2.5 py-1 text-[#0F766E]">
            Terverifikasi
          </span>
        )}
      </div>

      <h3 className="font-heading mt-3 text-lg font-semibold leading-snug text-[#0F172A]">
        {item.productName}
      </h3>
      <p className="mt-0.5 text-sm text-[#475569]">
        {item.investmentManager.displayName}
      </p>

      <div className="mt-3 text-xs leading-relaxed text-[#475569]">
        <span>Label risiko sumber: </span>
        <strong className="text-[#0F172A]">
          {ra.verifiedStatus === "CONFLICT"
            ? "Berbeda antar sumber"
            : ra.productRiskLabel ?? "Tidak tersedia pada sumber"}
        </strong>
        {ra.productRiskLabel && ra.verifiedStatus !== "CONFLICT" && (
          <span className="tabular-nums">
            {ra.riskLabelScheme
              ? ` · skema ${ra.riskLabelScheme === "ORCA_RISK_SCHEME_V1" ? "Penilaian Risiko OrcaPedia" : ra.riskLabelScheme}`
              : " · skema belum tercatat"}
            {ra.dataAsOf ? ` · per ${formatIdDate(ra.dataAsOf)}` : ""}
          </span>
        )}
      </div>

      {renderEvaluationBox()}

      <div className="mt-auto pt-4">
        {isPrototype && onPrototypeDetail ? (
          <button
            type="button"
            onClick={() => onPrototypeDetail(item.productName)}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0F766E]"
          >
            Lihat Detail
          </button>
        ) : (
          <Link
            href={`/katalog/${item.id}`}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0F766E]"
          >
            Lihat Detail
          </Link>
        )}
      </div>
    </article>
  );
}
