"use client";

import { ChevronRight, Play } from "lucide-react";
import type {
  FfsAnalysisProductCatalogDTO,
  MethodologyDetailDTO,
  PerformanceRiskRunResultDTO,
} from "../types/ffs-analysis";
import {
  AnalysisAlertBox,
  AnalysisStatusBadge,
  ComplianceDisclaimerStrip,
  DemoTagBadge,
  formatDateIdShort,
  formatNumId,
} from "./analysis-badges";
import { NavLineChart } from "./nav-line-chart";

interface ToolPerformanceRiskProps {
  products: FfsAnalysisProductCatalogDTO[];
  productId: string;
  periodPreset: string;
  periodStart: string;
  periodEnd: string;
  simulatePartialGap: boolean;
  isDemoMode: boolean;
  loading: boolean;
  error: string | null;
  result: PerformanceRiskRunResultDTO | null;
  onChangeProduct: (id: string) => void;
  onSelectPreset: (preset: "3B" | "6B" | "1T" | "2T" | "3T") => void;
  onChangeStart: (val: string) => void;
  onChangeEnd: (val: string) => void;
  onTogglePartialGap: (val: boolean) => void;
  onRun: () => void;
  onInspect: (detail: MethodologyDetailDTO) => void;
}

const PRESETS: Array<"3B" | "6B" | "1T" | "2T" | "3T"> = [
  "3B",
  "6B",
  "1T",
  "2T",
  "3T",
];

export function ToolPerformanceRisk({
  products,
  productId,
  periodPreset,
  periodStart,
  periodEnd,
  simulatePartialGap,
  isDemoMode,
  loading,
  error,
  result,
  onChangeProduct,
  onSelectPreset,
  onChangeStart,
  onChangeEnd,
  onTogglePartialGap,
  onRun,
  onInspect,
}: ToolPerformanceRiskProps) {
  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
      <h2 className="font-heading text-xl font-bold text-[#0F172A]">
        Kinerja & Risiko
      </h2>
      <p className="mt-1 text-sm text-[#475569]">
        Lihat kinerja historis dan indikator risiko dari seri NAB. Bersifat
        deskriptif, bukan prediksi.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="perf-product"
            className="mb-1 block text-[13px] font-semibold text-[#0F172A]"
          >
            Produk reksa dana
          </label>
          <select
            id="perf-product"
            value={productId}
            onChange={(e) => onChangeProduct(e.target.value)}
            className="min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.category}
                {!p.hasNavSeries ? " (tanpa seri NAB)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <p className="mb-1 text-[13px] font-semibold text-[#0F172A]">
            Periode cepat
          </p>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={periodPreset === p}
                onClick={() => onSelectPreset(p)}
                className={`min-h-[48px] rounded-xl border px-3.5 text-sm font-semibold transition ${
                  periodPreset === p
                    ? "border-[#0F172A] bg-[#0F172A] text-white"
                    : "border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="perf-start"
            className="mb-1 block text-[13px] font-semibold text-[#0F172A]"
          >
            Tanggal mulai
          </label>
          <input
            id="perf-start"
            type="date"
            value={periodStart}
            max="2026-11-30"
            onChange={(e) => onChangeStart(e.target.value)}
            className="tabular-nums min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
          />
        </div>
        <div>
          <label
            htmlFor="perf-end"
            className="mb-1 block text-[13px] font-semibold text-[#0F172A]"
          >
            Tanggal akhir
          </label>
          <input
            id="perf-end"
            type="date"
            value={periodEnd}
            max="2026-11-30"
            onChange={(e) => onChangeEnd(e.target.value)}
            className="tabular-nums min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={loading}
          onClick={onRun}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
        >
          <Play strokeWidth={2} className="h-4 w-4" />
          <span>{loading ? "Menghitung..." : "Jalankan Analisis & Simpan Run"}</span>
        </button>

        {isDemoMode && (
          <label className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 text-xs text-[#475569]">
            <input
              type="checkbox"
              checked={simulatePartialGap}
              onChange={(e) => onTogglePartialGap(e.target.checked)}
              className="h-4 w-4 accent-[#0D9488]"
            />
            <span>Simulasi jeda data 14 hari (status Parsial)</span>
          </label>
        )}
      </div>

      {error && (
        <div className="mt-4">
          <AnalysisAlertBox title="Periode atau permintaan tidak valid" message={error} />
        </div>
      )}

      {loading && (
        <div className="mt-5 animate-pulse space-y-3" aria-busy="true">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-24 rounded-xl bg-[#E2E8F0]" />
            ))}
          </div>
          <div className="h-56 rounded-xl bg-[#E2E8F0]" />
        </div>
      )}

      {!loading && result && (
        <div className="mt-5">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <AnalysisStatusBadge status={result.runStatus} />
            <span className="tabular-nums text-xs text-[#475569]">
              Data per {formatDateIdShort(result.dataAsOf)} · Run{" "}
              {result.inputFingerprint.slice(0, 8)}
            </span>
            {result.environment === "DEMO" && <DemoTagBadge />}
          </div>

          {result.runStatus === "NOT_CALCULABLE" && result.failureMessage && (
            <AnalysisAlertBox
              title="Hasil belum dapat dihitung"
              message={result.failureMessage}
            />
          )}

          {result.notes.map((note, idx) => (
            <div key={idx} className="mb-3">
              <AnalysisAlertBox title="Data parsial" message={note} />
            </div>
          ))}

          {result.metrics.length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {result.metrics.map((m) => (
                <button
                  key={m.metricCode}
                  type="button"
                  onClick={() => onInspect(m.methodology)}
                  className="min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3.5 text-left transition hover:border-[#80CBC4]"
                >
                  <p className="flex items-center justify-between text-xs text-[#475569]">
                    <span>{m.label}</span>
                    <ChevronRight strokeWidth={2} className="h-3.5 w-3.5" />
                  </p>
                  {m.calculationStatus === "NOT_CALCULABLE" ? (
                    <div className="mt-2">
                      <AnalysisStatusBadge status="NOT_CALCULABLE" />
                      <p className="mt-1.5 text-xs leading-snug text-[#475569]">
                        {m.reasonMessage}
                      </p>
                    </div>
                  ) : (
                    <>
                      <p className="font-heading tabular-nums mt-1 text-2xl font-bold text-[#0F172A]">
                        {m.formattedValue}
                      </p>
                      <p className="mt-0.5 text-xs text-[#475569]">{m.subLabel}</p>
                    </>
                  )}
                </button>
              ))}

              <button
                type="button"
                onClick={() =>
                  onInspect({
                    title: "Kualitas & kelengkapan data",
                    formulaVersion: result.formulaVersion,
                    methodologyCode: result.methodologyCode,
                    formulaDescription:
                      "Observasi valid minimum 20 hari bursa. Tidak ada pengisian nol, interpolasi, atau forward-fill diam-diam.",
                    inputFingerprint: result.inputFingerprint,
                    rows: [
                      { label: "Produk", value: result.productName },
                      {
                        label: "Observasi valid",
                        value: `${result.observationCount} hari bursa`,
                      },
                      {
                        label: "Sumber",
                        value: `${result.sourceId} (${result.datasetVersion})`,
                      },
                      { label: "Lingkungan", value: result.environment === "DEMO" ? "Demo" : result.environment },
                      { label: "Versi formula", value: result.formulaVersion },
                    ],
                  })
                }
                className="min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3.5 text-left transition hover:border-[#80CBC4]"
              >
                <p className="flex items-center justify-between text-xs text-[#475569]">
                  <span>Observasi</span>
                  <ChevronRight strokeWidth={2} className="h-3.5 w-3.5" />
                </p>
                <p className="font-heading tabular-nums mt-1 text-2xl font-bold text-[#0F172A]">
                  {result.observationCount}
                </p>
                <p className="mt-0.5 text-xs text-[#475569]">hari bursa valid</p>
              </button>
            </div>
          )}

          {result.series.length > 0 && (
            <div className="mt-5">
              <h3 className="font-heading mb-2 text-sm font-bold text-[#0F172A]">
                Grafik NAB per unit
              </h3>
              <NavLineChart
                series={[
                  {
                    name: "NAB per unit",
                    color: "#0F172A",
                    points: result.series.map((s) => ({
                      date: s.date,
                      value: s.navPerUnit,
                    })),
                  },
                ]}
                markers={[
                  ...(result.peakPoint
                    ? [
                        {
                          date: result.peakPoint.date,
                          value: result.peakPoint.navPerUnit,
                          label: `Puncak ${formatDateIdShort(result.peakPoint.date)}`,
                        },
                      ]
                    : []),
                  ...(result.troughPoint
                    ? [
                        {
                          date: result.troughPoint.date,
                          value: result.troughPoint.navPerUnit,
                          label: `Lembah ${formatDateIdShort(result.troughPoint.date)}`,
                        },
                      ]
                    : []),
                ]}
                yFormatter={(v) => formatNumId(v, 0)}
                ariaLabel="Grafik NAB per unit dengan penanda puncak dan lembah drawdown"
              />
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#475569]">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
                Titik amber menandai puncak dan lembah drawdown terbesar pada periode terpilih.
              </p>
            </div>
          )}

          <p className="mt-3 text-xs text-[#475569]">
            Sumber: {result.sourceId} ({result.datasetVersion}) · Formula{" "}
            {result.formulaVersion} · Lingkungan {result.environment === "DEMO" ? "Demo" : result.environment}
          </p>
        </div>
      )}

      <ComplianceDisclaimerStrip />
    </section>
  );
}
