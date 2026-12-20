"use client";

import { CircleHelp, FileText } from "lucide-react";
import type {
  FfsExplorerComponentKey,
  FfsExplorerTabId,
  FfsSnapshotDetailDTO,
} from "../types/ffs-explorer";
import { ExplorerAlert, ExplorerBadge } from "./explorer-badges";

const ALLOCATION_COLORS = [
  "#0F172A",
  "#0D9488",
  "#80CBC4",
  "#475569",
  "#CBD5E1",
];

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

export const FFS_EXPLORER_TABS: Array<{
  id: FfsExplorerTabId;
  label: string;
  defaultKey: FfsExplorerComponentKey;
}> = [
  { id: "overview", label: "Ringkasan", defaultKey: "NAV_PER_UNIT" },
  { id: "allocation", label: "Alokasi aset", defaultKey: "ASSET_ALLOCATION" },
  { id: "holdings", label: "Top holdings", defaultKey: "TOP_HOLDINGS" },
  {
    id: "performance",
    label: "Kinerja (laporan FFS)",
    defaultKey: "FFS_REPORTED_RETURN",
  },
  { id: "source", label: "Sumber", defaultKey: "SOURCE_METADATA" },
];

const OVERVIEW_CARDS: Array<{
  key: "NAV_PER_UNIT" | "AUM" | "EXPENSE_RATIO" | "BENCHMARK_NAME";
  label: string;
  defaultPage: number;
}> = [
  { key: "NAV_PER_UNIT", label: "NAB per unit", defaultPage: 1 },
  { key: "AUM", label: "AUM (dana kelolaan)", defaultPage: 1 },
  { key: "EXPENSE_RATIO", label: "Expense Ratio", defaultPage: 2 },
  { key: "BENCHMARK_NAME", label: "Benchmark", defaultPage: 1 },
];

interface SnapshotTabsProps {
  detail: FfsSnapshotDetailDTO;
  activeTab: FfsExplorerTabId;
  selectedKey: FfsExplorerComponentKey;
  showAllHoldings: boolean;
  highlightedAllocIdx: number | null;
  onSelectTab: (tab: FfsExplorerTabId) => void;
  onSelectComponent: (key: FfsExplorerComponentKey) => void;
  onToggleAllHoldings: () => void;
  onToggleHighlightAlloc: (idx: number) => void;
  onOpenSourceDocument: () => void;
}

export function SnapshotTabs({
  detail,
  activeTab,
  selectedKey,
  showAllHoldings,
  highlightedAllocIdx,
  onSelectTab,
  onSelectComponent,
  onToggleAllHoldings,
  onToggleHighlightAlloc,
  onOpenSourceDocument,
}: SnapshotTabsProps) {
  const asOfLabel = formatDateId(detail.snapshot.dataAsOf);

  const renderOverview = () => (
    <div className="grid gap-3 sm:grid-cols-2">
      {OVERVIEW_CARDS.map((card) => {
        const m = detail.metrics.find((x) => x.metricCode === card.key);
        const isAvailable =
          m &&
          m.componentStatus === "AVAILABLE" &&
          (m.valueNumeric !== null ||
            (m.valueText !== null && m.valueText.trim() !== ""));

        let displayVal = "";
        if (isAvailable && m) {
          if (card.key === "NAV_PER_UNIT" && m.valueNumeric !== null) {
            displayVal = `Rp${formatNumId(m.valueNumeric, 4)}`;
          } else if (card.key === "AUM" && m.valueNumeric !== null) {
            displayVal =
              m.valueNumeric >= 1_000_000_000_000
                ? `Rp${formatNumId(m.valueNumeric / 1_000_000_000_000, 2)} triliun`
                : `Rp${formatNumId(m.valueNumeric / 1_000_000_000, 2)} miliar`;
          } else if (card.key === "EXPENSE_RATIO" && m.valueNumeric !== null) {
            displayVal = `${formatNumId(m.valueNumeric, 2)}%`;
          } else if (card.key === "BENCHMARK_NAME" && m.valueText) {
            displayVal = m.valueText;
          }
        }

        const isSelected = selectedKey === card.key;
        const pageNum = m?.sourcePageNumber ?? card.defaultPage;

        return (
          <button
            key={card.key}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelectComponent(card.key)}
            className={`min-h-[48px] rounded-xl border p-4 text-left transition ${
              !isAvailable ? "border-dashed bg-[#F9FAFB]" : "bg-white"
            } ${
              isSelected
                ? "border-[#0D9488] ring-1 ring-[#0D9488]"
                : "border-[#E2E8F0] hover:border-[#0D9488]"
            }`}
          >
            <span className="flex items-center justify-between text-xs font-semibold text-[#475569]">
              <span>{card.label}</span>
              <CircleHelp strokeWidth={2} className="h-4 w-4 shrink-0" />
            </span>

            {!isAvailable ? (
              <span className="mt-2 block text-sm text-[#475569]">
                Tidak tersedia pada dokumen ini
              </span>
            ) : (
              <span
                className={`font-heading tabular-nums mt-1.5 block font-bold text-[#0F172A] ${
                  card.key === "BENCHMARK_NAME" ? "text-base" : "text-xl"
                }`}
              >
                {displayVal}
              </span>
            )}

            <span className="tabular-nums mt-1.5 block text-[11px] text-[#475569]">
              {card.key === "EXPENSE_RATIO" ? "per tahun · " : ""}per{" "}
              {asOfLabel} · hal. {pageNum}
            </span>
          </button>
        );
      })}
    </div>
  );

  const renderAllocation = () => {
    if (detail.allocations.length === 0) {
      return (
        <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-[#F9FAFB] p-5 text-sm text-[#475569]">
          <p className="font-semibold text-[#0F172A]">
            Tidak tersedia pada dokumen ini
          </p>
          <p className="mt-1">
            Dokumen ini tidak mencantumkan rincian alokasi aset.
          </p>
        </div>
      );
    }

    return (
      <div>
        <div
          className="flex h-6 overflow-hidden rounded-full bg-[#E2E8F0]"
          role="img"
          aria-label="Alokasi aset"
        >
          {detail.allocations.map((a, idx) => {
            const pct = a.weightPercentage ?? 0;
            const color = ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length];
            const isHi = highlightedAllocIdx === idx;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => onToggleHighlightAlloc(idx)}
                title={`${a.categoryLabelSource} ${formatNumId(pct, 1)}%`}
                aria-label={`${a.categoryLabelSource} ${formatNumId(pct, 1)} persen`}
                style={{ width: `${pct}%`, backgroundColor: color }}
                className={`h-full transition ${
                  isHi ? "ring-2 ring-white ring-inset" : ""
                }`}
              />
            );
          })}
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">Alokasi aset</caption>
            <thead className="text-left text-xs text-[#475569]">
              <tr>
                <th className="py-2 font-semibold">Kategori</th>
                <th className="py-2 text-right font-semibold">Bobot</th>
              </tr>
            </thead>
            <tbody>
              {detail.allocations.map((a, idx) => {
                const color = ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length];
                const isHi = highlightedAllocIdx === idx;
                return (
                  <tr
                    key={a.id}
                    onClick={() => onToggleHighlightAlloc(idx)}
                    className={`cursor-pointer border-t border-[#E2E8F0] transition ${
                      isHi ? "bg-[#0D9488]/5" : "hover:bg-slate-50"
                    }`}
                  >
                    <td className="py-2.5 text-[#0F172A]">
                      <span className="flex items-center gap-2">
                        <span
                          className="h-3 w-3 shrink-0 rounded-sm"
                          style={{ backgroundColor: color }}
                        />
                        <span>{a.categoryLabelSource}</span>
                      </span>
                    </td>
                    <td className="tabular-nums py-2.5 text-right font-semibold text-[#0F172A]">
                      {a.weightPercentage !== null
                        ? `${formatNumId(a.weightPercentage, 1)}%`
                        : "—"}
                    </td>
                  </tr>
                );
              })}
              <tr className="border-t border-[#E2E8F0] font-semibold text-[#0F172A]">
                <td className="py-2.5">Jumlah</td>
                <td className="tabular-nums py-2.5 text-right">
                  {formatNumId(detail.allocationSumPercentage, 1)}%
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {detail.allocationSumDiffersFrom100 ? (
          <div className="mt-3">
            <ExplorerAlert
              tone="amber"
              icon="triangle"
              title={`Jumlah bobot ${formatNumId(detail.allocationSumPercentage, 1)}%, bukan 100%`}
              body="Angka ditampilkan sesuai dokumen. Selisih dapat berasal dari pembulatan atau kategori lain; kami tidak mengoreksinya."
            />
          </div>
        ) : null}
      </div>
    );
  };

  const renderHoldings = () => {
    if (detail.topHoldings.length === 0) {
      return (
        <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-[#F9FAFB] p-5 text-sm text-[#475569]">
          <p className="font-semibold text-[#0F172A]">
            Tidak tersedia pada dokumen ini
          </p>
          <p className="mt-1">
            Dokumen ini tidak mencantumkan daftar top holdings.
          </p>
        </div>
      );
    }

    const visibleList = showAllHoldings
      ? detail.topHoldings
      : detail.topHoldings.slice(0, 5);
    const maxWeight = Math.max(
      ...detail.topHoldings.map((h) => h.portfolioWeightPercentage ?? 0),
      1
    );

    return (
      <div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">Top holdings</caption>
            <thead className="text-left text-xs text-[#475569]">
              <tr>
                <th className="w-8 py-2 font-semibold">#</th>
                <th className="py-2 font-semibold">Instrumen / penerbit</th>
                <th className="py-2 text-right font-semibold">Bobot</th>
              </tr>
            </thead>
            <tbody>
              {visibleList.map((h) => {
                const weight = h.portfolioWeightPercentage;
                const barPct =
                  weight !== null ? Math.min(100, (weight / maxWeight) * 100) : 0;
                return (
                  <tr key={h.id} className="border-t border-[#E2E8F0]">
                    <td className="tabular-nums py-2.5 text-[#475569]">
                      {h.rankPosition}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className="block text-[#0F172A]">
                        {h.holdingName}
                      </span>
                      {weight !== null ? (
                        <span
                          className="mt-1.5 block h-1.5 rounded-full bg-[#0D9488]/70"
                          style={{ width: `${barPct}%` }}
                        />
                      ) : null}
                    </td>
                    <td className="tabular-nums py-2.5 text-right font-semibold text-[#0F172A]">
                      {weight !== null ? `${formatNumId(weight, 1)}%` : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
          <span className="tabular-nums">
            Menampilkan {visibleList.length} dari {detail.topHoldings.length}{" "}
            yang dipublikasikan · per {asOfLabel}
          </span>
          {detail.topHoldings.length > 5 ? (
            <button
              type="button"
              onClick={onToggleAllHoldings}
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
            >
              {showAllHoldings ? "Ringkas" : "Tampilkan semua"}
            </button>
          ) : null}
        </div>
      </div>
    );
  };

  const renderPerformance = () => {
    if (detail.reportedReturns.length === 0) {
      return (
        <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-[#F9FAFB] p-5 text-sm text-[#475569]">
          <p className="font-semibold text-[#0F172A]">
            Tidak tersedia pada dokumen ini
          </p>
          <p className="mt-1">
            Dokumen ini tidak mencantumkan data kinerja, sehingga tidak ada
            angka yang ditampilkan.
          </p>
        </div>
      );
    }

    return (
      <div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">Kinerja yang tercantum di FFS</caption>
            <thead className="text-left text-xs text-[#475569]">
              <tr>
                <th className="py-2 font-semibold">Periode</th>
                <th className="py-2 text-right font-semibold">
                  Kinerja (sesuai FFS)
                </th>
              </tr>
            </thead>
            <tbody>
              {detail.reportedReturns.map((r) => (
                <tr key={r.metricCode} className="border-t border-[#E2E8F0]">
                  <td className="py-2.5 text-[#0F172A]">{r.periodLabel}</td>
                  <td className="tabular-nums py-2.5 text-right font-semibold text-[#0F172A]">
                    {r.valuePercentage < 0 ? "−" : ""}
                    {formatNumId(Math.abs(r.valuePercentage), 2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-3">
          <ExplorerAlert
            tone="teal"
            icon="info"
            title="Kinerja masa lalu tidak menjamin kinerja masa depan"
            body={`Angka disalin dari FFS per ${asOfLabel} dan tidak dihitung ulang oleh OrcaPedia.`}
          />
        </div>
      </div>
    );
  };

  const renderSource = () => (
    <div>
      <dl className="space-y-2.5 text-sm">
        <div className="grid gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="text-[#475569]">Dokumen</dt>
          <dd className="font-medium text-[#0F172A]">
            {detail.sourceDocument.documentTitle}
          </dd>
        </div>
        <div className="grid gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="text-[#475569]">Jenis sumber</dt>
          <dd className="font-medium text-[#0F172A]">
            {detail.snapshot.isDemo
              ? "FFS resmi manajer investasi (simulasi)"
              : detail.sourceDocument.sourceType}
          </dd>
        </div>
        <div className="grid gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="text-[#475569]">Data per (data_as_of)</dt>
          <dd className="tabular-nums font-medium text-[#0F172A]">
            {asOfLabel}
          </dd>
        </div>
        <div className="grid gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="text-[#475569]">Periode laporan</dt>
          <dd className="font-medium text-[#0F172A]">
            {detail.snapshot.reportingPeriodLabel ?? "—"}
          </dd>
        </div>
        <div className="grid gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="text-[#475569]">Versi snapshot</dt>
          <dd className="tabular-nums font-medium text-[#0F172A]">
            v{detail.snapshot.snapshotVersion} · {detail.snapshot.snapshotCode}
          </dd>
        </div>
        <div className="grid gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="text-[#475569]">Dikumpulkan</dt>
          <dd className="tabular-nums font-medium text-[#0F172A]">
            {formatDateId(detail.sourceDocument.collectedAt)}
          </dd>
        </div>
        <div className="grid gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="text-[#475569]">Status verifikasi</dt>
          <dd>
            <ExplorerBadge label="Terverifikasi" tone="teal" />
          </dd>
        </div>
        <div className="grid gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="text-[#475569]">Halaman acuan</dt>
          <dd className="font-medium text-[#0F172A]">
            NAB/AUM hal. 1 · Biaya &amp; alokasi hal. 2 · Holdings &amp; kinerja
            hal. 3
          </dd>
        </div>
      </dl>

      <div className="mt-4">
        <button
          type="button"
          onClick={onOpenSourceDocument}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          <FileText strokeWidth={2} className="h-4 w-4" />
          <span>Lihat dokumen sumber</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-3">
      <div
        role="tablist"
        aria-label="Komponen FFS"
        className="flex gap-1 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-1"
      >
        {FFS_EXPLORER_TABS.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={isSelected}
              onClick={() => onSelectTab(tab.id)}
              className={`min-h-[48px] shrink-0 rounded-lg px-3.5 text-sm font-semibold whitespace-nowrap transition ${
                isSelected
                  ? "bg-[#0F172A] text-white"
                  : "text-[#475569] hover:bg-white hover:text-[#0F172A]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
        {activeTab === "overview" && renderOverview()}
        {activeTab === "allocation" && renderAllocation()}
        {activeTab === "holdings" && renderHoldings()}
        {activeTab === "performance" && renderPerformance()}
        {activeTab === "source" && renderSource()}
      </div>
    </div>
  );
}
