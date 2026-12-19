"use client";

import { Info, X } from "lucide-react";
import { getComponentExplanation } from "../data/component-explanations";
import type {
  FfsExplorerComponentKey,
  FfsSnapshotDetailDTO,
} from "../types/ffs-explorer";

function formatDateId(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatNumId(n: number, decimals: number): string {
  return n.toLocaleString("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function resolveDisplayValue(
  key: FfsExplorerComponentKey,
  detail: FfsSnapshotDetailDTO
): { value: string | null; unavailable: boolean; pageNumber: number } {
  const exp = getComponentExplanation(key);

  if (
    key === "NAV_PER_UNIT" ||
    key === "AUM" ||
    key === "EXPENSE_RATIO" ||
    key === "BENCHMARK_NAME"
  ) {
    const m = detail.metrics.find((item) => item.metricCode === key);
    if (!m || m.componentStatus !== "AVAILABLE") {
      return { value: null, unavailable: true, pageNumber: exp.defaultPageNumber };
    }
    const page = m.sourcePageNumber ?? exp.defaultPageNumber;
    if (key === "BENCHMARK_NAME") {
      return {
        value: m.valueText ?? null,
        unavailable: !m.valueText,
        pageNumber: page,
      };
    }
    if (m.valueNumeric === null) {
      return { value: null, unavailable: true, pageNumber: page };
    }
    if (key === "NAV_PER_UNIT") {
      return {
        value: `Rp${formatNumId(m.valueNumeric, 4)}`,
        unavailable: false,
        pageNumber: page,
      };
    }
    if (key === "AUM") {
      const val =
        m.valueNumeric >= 1_000_000_000_000
          ? `Rp${formatNumId(m.valueNumeric / 1_000_000_000_000, 2)} triliun`
          : `Rp${formatNumId(m.valueNumeric / 1_000_000_000, 2)} miliar`;
      return { value: val, unavailable: false, pageNumber: page };
    }
    return {
      value: `${formatNumId(m.valueNumeric, 2)}%`,
      unavailable: false,
      pageNumber: page,
    };
  }

  if (key === "FFS_REPORTED_RETURN") {
    return {
      value:
        detail.reportedReturns.length > 0 ? "Lihat data pada panel utama" : null,
      unavailable: detail.reportedReturns.length === 0,
      pageNumber:
        detail.reportedReturns[0]?.sourcePageNumber ?? exp.defaultPageNumber,
    };
  }

  if (key === "ASSET_ALLOCATION") {
    return {
      value: detail.allocations.length > 0 ? "Lihat data pada panel utama" : null,
      unavailable: detail.allocations.length === 0,
      pageNumber: detail.allocations[0]?.sourcePageNumber ?? exp.defaultPageNumber,
    };
  }

  if (key === "TOP_HOLDINGS") {
    return {
      value: detail.topHoldings.length > 0 ? "Lihat data pada panel utama" : null,
      unavailable: detail.topHoldings.length === 0,
      pageNumber: detail.topHoldings[0]?.sourcePageNumber ?? exp.defaultPageNumber,
    };
  }

  return {
    value: "Lihat data pada panel utama",
    unavailable: false,
    pageNumber: exp.defaultPageNumber,
  };
}

interface ComponentInspectorBodyProps {
  componentKey: FfsExplorerComponentKey;
  detail: FfsSnapshotDetailDTO;
  forceUnapproved?: boolean;
  onCloseMobile?: () => void;
}

export function ComponentInspectorBody({
  componentKey,
  detail,
  forceUnapproved = false,
  onCloseMobile,
}: ComponentInspectorBodyProps) {
  const explanation = getComponentExplanation(componentKey, {
    forceUnapproved,
  });
  const { value, unavailable, pageNumber } = resolveDisplayValue(
    componentKey,
    detail
  );

  return (
    <div>
      <div className="flex items-start justify-between gap-2">
        <h3
          id="inspector-title"
          className="font-heading text-lg font-bold text-[#0F172A]"
        >
          {explanation.label}
        </h3>
        {onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup inspektur penjelasan"
            className="grid min-h-[48px] min-w-[48px] shrink-0 place-items-center rounded-xl text-[#475569] transition hover:bg-[#F9FAFB] hover:text-[#0F172A]"
          >
            <X strokeWidth={2} className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <div className="mt-2 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3 text-sm">
        <p className="tabular-nums font-semibold text-[#0F172A]">
          {unavailable
            ? "Tidak tersedia pada dokumen ini"
            : value ?? "Lihat data pada panel utama"}
        </p>
        <p className="tabular-nums mt-1 text-xs text-[#475569]">
          {detail.sourceDocument.documentTitle} · per{" "}
          {formatDateId(detail.snapshot.dataAsOf)} · hal. {pageNumber}
        </p>
      </div>

      {!explanation.approved ? (
        <p className="mt-3 flex gap-2 text-sm text-[#475569]">
          <Info strokeWidth={2} className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
          <span>
            Penjelasan komponen ini belum disetujui, jadi kami hanya menampilkan
            fakta dari dokumen.
          </span>
        </p>
      ) : (
        <div className="mt-3 space-y-3">
          <div>
            <p className="text-xs font-bold tracking-wide text-[#0D9488] uppercase">
              Definisi
            </p>
            <p className="mt-0.5 text-sm text-[#0F172A]">
              {explanation.definition}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold tracking-wide text-[#0D9488] uppercase">
              Cara membaca
            </p>
            <p className="mt-0.5 text-sm text-[#0F172A]">
              {explanation.howToRead}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold tracking-wide text-[#0D9488] uppercase">
              Batasan
            </p>
            <p className="mt-0.5 text-sm text-[#0F172A]">
              {explanation.limitation}
            </p>
          </div>
        </div>
      )}

      <p className="mt-4 text-[11px] text-[#475569]">{explanation.disclaimer}</p>
    </div>
  );
}
