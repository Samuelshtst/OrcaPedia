"use client";

import { AlertTriangle, CloudOff, FileText, RefreshCw } from "lucide-react";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import type {
  DetailAssetAllocationDTO,
  DetailDocumentItemDTO,
  DetailDocumentsDTO,
  DetailPerformanceDTO,
  DetailPerformancePeriodKey,
  DetailTopHoldingDTO,
  ProvenanceRowDTO,
} from "../types/product-detail";
import {
  FreshnessBadge,
  GlossaryTooltip,
  formatDetailDate,
} from "./detail-badges";

export function DetailSkeleton() {
  return (
    <div className="space-y-6 py-4" aria-busy="true" aria-label="Memuat detail produk">
      <div className="h-44 animate-pulse rounded-2xl bg-[#E2E8F0]" />
      <div className="h-12 animate-pulse rounded-xl bg-[#E2E8F0]" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-xl bg-[#E2E8F0]"
              />
            ))}
          </div>
          <div className="h-52 animate-pulse rounded-2xl bg-[#E2E8F0]" />
          <div className="h-48 animate-pulse rounded-2xl bg-[#E2E8F0]" />
        </div>
        <div className="space-y-4">
          <div className="h-60 animate-pulse rounded-2xl bg-[#E2E8F0]" />
          <div className="h-36 animate-pulse rounded-2xl bg-[#E2E8F0]" />
        </div>
      </div>
    </div>
  );
}

export function PartialErrorCard({
  title,
  message,
  onRetry,
}: {
  title: string;
  message?: string | null;
  onRetry: () => void;
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-[#F59E0B]/60 bg-white p-5 text-sm">
      <CloudOff
        className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]"
        strokeWidth={2}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-[#0F172A]">
          {title} belum dapat dimuat.
        </p>
        <p className="mt-1 text-[#475569]">
          {message || "Bagian lain halaman ini tetap bisa Anda baca."}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC]"
        >
          <RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          Coba lagi
        </button>
      </div>
    </div>
  );
}

export function MetricTile({
  label,
  tip,
  value,
  subText,
  asOf,
  conflictText,
}: {
  label: string;
  tip: string;
  value: string | null;
  subText?: string | null;
  asOf?: string | null;
  conflictText?: string | null;
}) {
  return (
    <div className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white p-4">
      <div className="text-xs">
        <GlossaryTooltip label={label} tip={tip} />
      </div>
      {conflictText ? (
        <div className="mt-2 text-xs leading-relaxed text-[#92400E]">
          <strong>Dalam peninjauan:</strong> {conflictText}
        </div>
      ) : value ? (
        <div className="font-heading mt-2 text-lg font-bold leading-snug text-[#0F172A] tabular-nums sm:text-xl">
          {value}
        </div>
      ) : (
        <div className="mt-2 text-sm font-normal leading-snug text-[#475569]">
          Tidak tersedia pada sumber
        </div>
      )}
      {subText ? (
        <p className="mt-1 text-xs text-[#475569]">{subText}</p>
      ) : null}
      {asOf ? (
        <p className="mt-auto pt-2 text-[11px] text-[#64748B] tabular-nums">
          per {formatDetailDate(asOf)}
        </p>
      ) : null}
    </div>
  );
}

export function AllocationBar({
  allocations,
  weightSum,
  warning,
}: {
  allocations: DetailAssetAllocationDTO[];
  weightSum: number | null;
  warning: string | null;
}) {
  if (allocations.length === 0) {
    return (
      <p className="mt-2 text-sm text-[#475569]">
        Komposisi aset tidak tersedia pada sumber saat ini.
      </p>
    );
  }

  return (
    <div className="mt-3">
      <div
        className="flex h-4 w-full overflow-hidden rounded-full bg-[#F1F5F9]"
        role="img"
        aria-label={`Komposisi aset: ${allocations
          .map((a) => `${a.label} ${a.displayWeight ?? "—"}`)
          .join(", ")}`}
      >
        {allocations.map((a) => (
          <div
            key={a.categoryCode}
            style={{
              width: `${Math.max(0, a.weightPercentage ?? 0)}%`,
              backgroundColor: a.color,
            }}
            title={`${a.label}: ${a.displayWeight ?? "—"}`}
          />
        ))}
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#0F172A]">
        {allocations.map((a) => (
          <li key={a.categoryCode} className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-sm"
              style={{ backgroundColor: a.color }}
              aria-hidden="true"
            />
            <span>
              {a.label}{" "}
              <strong className="tabular-nums">{a.displayWeight ?? "—"}</strong>
            </span>
          </li>
        ))}
      </ul>

      {weightSum !== null ? (
        <p className="mt-2 text-[11px] text-[#64748B] tabular-nums">
          Total bobot tercantum pada sumber:{" "}
          {new Intl.NumberFormat("id-ID", {
            minimumFractionDigits: weightSum % 1 === 0 ? 0 : 1,
            maximumFractionDigits: 2,
          }).format(weightSum)}
          %
        </p>
      ) : null}

      {warning ? (
        <p className="mt-2 flex items-start gap-2 rounded-lg border border-[#F59E0B]/50 bg-[#F59E0B]/10 p-2.5 text-xs text-[#0F172A]">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>{warning}</span>
        </p>
      ) : null}
    </div>
  );
}

export function HoldingsList({
  holdings,
}: {
  holdings: DetailTopHoldingDTO[];
}) {
  if (holdings.length === 0) {
    return (
      <p className="mt-2 text-sm text-[#475569]">
        Daftar efek terbesar (Top Holdings) tidak tersedia pada sumber saat ini.
      </p>
    );
  }

  return (
    <ol className="mt-2 divide-y divide-[#E2E8F0] text-sm">
      {holdings.map((h) => (
        <li
          key={h.rankPosition}
          className="flex min-h-[48px] items-center gap-3 py-2.5"
        >
          <span className="w-6 shrink-0 text-xs font-semibold text-[#64748B] tabular-nums">
            {h.rankPosition}.
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-[#0F172A]">
              {h.holdingName}
            </p>
            {h.holdingType ? (
              <p className="text-xs text-[#64748B]">
                {({
                  EQUITY: "Saham",
                  GOV_BOND: "Obligasi Pemerintah",
                  CORP_BOND: "Obligasi Korporasi",
                  DEPOSIT: "Deposito",
                  MONEY_MARKET: "Pasar Uang",
                  BOND: "Obligasi",
                  CASH_EQUIV: "Kas & Setara Kas",
                } as Record<string, string>)[h.holdingType] ?? h.holdingType}
              </p>
            ) : null}
          </div>
          <span className="shrink-0 font-semibold text-[#0F172A] tabular-nums">
            {h.displayWeight ?? "—"}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function PerformancePanel({
  performance,
  selectedPeriod,
  onSelectPeriod,
  onRetry,
}: {
  performance: DetailPerformanceDTO;
  selectedPeriod: DetailPerformancePeriodKey;
  onSelectPeriod: (period: DetailPerformancePeriodKey) => void;
  onRetry: () => void;
}) {
  if (performance.sectionStatus === "ERROR") {
    return (
      <PartialErrorCard
        title="Kinerja historis"
        message={performance.errorMessage}
        onRetry={onRetry}
      />
    );
  }

  const activeItem =
    performance.periods.find((p) => p.periodKey === selectedPeriod) ??
    performance.periods[0] ??
    null;

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pilih periode kinerja">
        {performance.periods.map((item) => {
          const isSelected = item.periodKey === selectedPeriod;
          const isDisabled = item.calculationStatus !== "CALCULATED";
          return (
            <button
              key={item.periodKey}
              type="button"
              role="tab"
              aria-selected={isSelected}
              disabled={isDisabled}
              onClick={() => onSelectPeriod(item.periodKey)}
              className={`min-h-[48px] min-w-[56px] rounded-xl border px-3.5 text-sm font-semibold tabular-nums transition ${
                isSelected
                  ? "border-[#0F172A] bg-[#0F172A] text-white"
                  : isDisabled
                    ? "cursor-not-allowed border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8]"
                    : "border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#0D9488]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {performance.sectionStatus === "MISSING" ||
      !activeItem ||
      activeItem.calculationStatus !== "CALCULATED" ? (
        <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm text-[#475569]">
          <p className="font-semibold text-[#0F172A]">
            Data historis belum cukup untuk periode ini.
          </p>
          <p className="mt-1">
            Kami tidak menampilkan angka nol atau estimasi ketika seri NAB
            historis terverifikasi belum tersedia.
          </p>
        </div>
      ) : (
        <div className="mt-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-[#475569]">
                Return NAB · Periode {activeItem.label}
              </p>
              <p className="font-heading mt-1 text-3xl font-bold text-[#0F172A] tabular-nums">
                {activeItem.displayValue}
              </p>
            </div>
            <div className="text-right text-xs text-[#475569] tabular-nums">
              <p>
                {formatDetailDate(activeItem.periodStart)} s.d.{" "}
                {formatDetailDate(activeItem.periodEnd)}
              </p>
              <p className="mt-0.5 text-[#64748B]">
                Metodologi:{" "}
                {performance.methodologyCode === "SIMPLE_NAV_RETURN"
                  ? "Perubahan NAB Sederhana"
                  : performance.methodologyCode}{" "}
                ({performance.formulaVersion})
              </p>
            </div>
          </div>

          <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
            <div
              className="h-full rounded-full bg-[#0D9488] transition-all"
              style={{
                width: `${Math.min(
                  100,
                  Math.max(8, Math.abs(activeItem.valuePercent ?? 0) * 10)
                )}%`,
              }}
            />
          </div>
          {activeItem.valuePercent !== null && activeItem.valuePercent < 0 ? (
            <p className="mt-2 text-xs text-[#475569]">
              Catatan: pada periode ini tercatat penurunan nilai NAB historis.
              Angka ditampilkan netral tanpa warna sensasional.
            </p>
          ) : null}
        </div>
      )}

      {performance.hasPartialGap ? (
        <p className="mt-3 text-xs text-[#92400E]">
          Sebagian tanggal observasi historis memiliki jeda (gap); perhitungan
          menggunakan titik terverifikasi terdekat sesuai metodologi analisis OrcaPedia.
        </p>
      ) : null}

      <p className="mt-4 flex items-start gap-2 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3 text-xs leading-relaxed text-[#0F172A]">
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span>
          <strong>Kinerja masa lalu tidak menjamin kinerja masa depan.</strong>{" "}
          Angka ini disajikan sebagai informasi edukatif, bukan janji hasil.
        </span>
      </p>
    </div>
  );
}

export function DocumentList({
  documents,
  onOpenDocument,
}: {
  documents: DetailDocumentsDTO;
  onOpenDocument: (doc: DetailDocumentItemDTO) => void;
}) {
  if (documents.sectionStatus === "ERROR") {
    return (
      <div className="rounded-xl border border-[#F59E0B]/50 bg-white p-4 text-sm text-[#475569]">
        Daftar dokumen FFS belum dapat dimuat saat ini.
      </div>
    );
  }

  if (documents.items.length === 0) {
    return (
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 text-sm text-[#475569]">
        Dokumen Fund Fact Sheet belum tersedia pada sumber untuk produk ini.
      </div>
    );
  }

  return (
    <ul className="divide-y divide-[#E2E8F0] rounded-2xl border border-[#E2E8F0] bg-white">
      {documents.items.map((doc) => (
        <li
          key={doc.id}
          className="flex flex-wrap items-center gap-3 p-4"
        >
          <FileText
            className="h-5 w-5 shrink-0 text-[#0D9488]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#0F172A]">{doc.title}</p>
            <p className="mt-0.5 text-xs text-[#475569]">
              {doc.documentTypeLabel}
              {doc.periodLabel ? ` · ${doc.periodLabel}` : ""} ·{" "}
              {doc.sourceName}
            </p>
          </div>
          <button
            type="button"
            disabled={!doc.resolverAvailable}
            onClick={() => onOpenDocument(doc)}
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:bg-[#F1F5F9] disabled:text-[#94A3B8]"
          >
            {doc.resolverAvailable ? "Buka" : "Tidak tersedia"}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function ProvenanceTable({ rows }: { rows: ProvenanceRowDTO[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-[#E2E8F0] bg-white">
      <table className="w-full min-w-[680px] text-left text-sm">
        <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#475569]">
          <tr>
            <th className="px-4 py-3">Kelompok</th>
            <th className="px-4 py-3">Sumber</th>
            <th className="px-4 py-3">Data as-of</th>
            <th className="px-4 py-3">Diambil</th>
            <th className="px-4 py-3">Diverifikasi</th>
            <th className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E2E8F0]">
          {rows.map((row) => (
            <tr key={row.groupKey}>
              <td className="px-4 py-3 font-semibold text-[#0F172A]">
                {row.groupLabel}
                {isPrototypeMode() ? (
                  <span className="ml-1.5 text-[11px] font-normal text-[#64748B]">
                    ({row.ownerDomain})
                  </span>
                ) : null}
              </td>
              <td className="px-4 py-3 text-[#475569]">{row.sourceLabel}</td>
              <td className="px-4 py-3 text-[#0F172A] tabular-nums">
                {formatDetailDate(row.dataAsOf)}
              </td>
              <td className="px-4 py-3 text-[#0F172A] tabular-nums">
                {formatDetailDate(row.retrievedAt)}
              </td>
              <td className="px-4 py-3 text-[#0F172A] tabular-nums">
                {formatDetailDate(row.verifiedAt)}
              </td>
              <td className="px-4 py-3">
                <FreshnessBadge
                  status={row.freshnessStatus}
                  label={row.statusLabel}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
