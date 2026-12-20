"use client";

import { ChevronRight, Play } from "lucide-react";
import type {
  DcaSimulationResultDTO,
  FfsAnalysisProductCatalogDTO,
  MethodologyDetailDTO,
} from "../types/ffs-analysis";
import {
  AnalysisAlertBox,
  AnalysisStatusBadge,
  ComplianceDisclaimerStrip,
  DemoTagBadge,
  formatDateIdShort,
  formatNumId,
  formatPctId,
  formatRpId,
} from "./analysis-badges";
import { NavLineChart } from "./nav-line-chart";

interface ToolDcaSimulatorProps {
  products: FfsAnalysisProductCatalogDTO[];
  productId: string;
  contributionAmount: number;
  frequencyCode: "MONTHLY" | "WEEKLY";
  startDate: string;
  endDate: string;
  loading: boolean;
  error: string | null;
  result: DcaSimulationResultDTO | null;
  onChangeProduct: (id: string) => void;
  onChangeAmount: (val: number) => void;
  onChangeFrequency: (freq: "MONTHLY" | "WEEKLY") => void;
  onChangeStart: (val: string) => void;
  onChangeEnd: (val: string) => void;
  onRun: (useDemoIllustrative?: boolean) => void;
  onUseEarliestDate: (date: string) => void;
  onInspect: (detail: MethodologyDetailDTO) => void;
}

export function ToolDcaSimulator({
  products,
  productId,
  contributionAmount,
  frequencyCode,
  startDate,
  endDate,
  loading,
  error,
  result,
  onChangeProduct,
  onChangeAmount,
  onChangeFrequency,
  onChangeStart,
  onChangeEnd,
  onRun,
  onUseEarliestDate,
  onInspect,
}: ToolDcaSimulatorProps) {
  const calculatedPoints =
    result?.points.filter(
      (p) =>
        p.pointStatus === "CALCULATED" &&
        p.valuationDate &&
        p.cumulativeContribution !== null &&
        p.valuationValue !== null
    ) ?? [];

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
      <h2 className="font-heading text-xl font-bold text-[#0F172A]">
        DCA Simulator
      </h2>
      <p className="mt-1 text-sm text-[#475569]">
        Simulasi menabung berkala memakai seri NAB historis. Ini ilustrasi masa
        lalu, bukan proyeksi.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="dca-product"
            className="mb-1 block text-[13px] font-semibold text-[#0F172A]"
          >
            Produk reksa dana
          </label>
          <select
            id="dca-product"
            value={productId}
            onChange={(e) => onChangeProduct(e.target.value)}
            className="min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.category}
                {!p.hasNavSeries ? " (hanya snapshot FFS)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="dca-amount"
            className="mb-1 block text-[13px] font-semibold text-[#0F172A]"
          >
            Kontribusi per periode (Rp10.000 – Rp50.000.000)
          </label>
          <div className="flex min-h-[48px] items-center rounded-xl border border-[#E2E8F0] bg-white px-3">
            <span className="mr-1.5 text-sm text-[#475569]">Rp</span>
            <input
              id="dca-amount"
              type="number"
              min={10000}
              max={50000000}
              step={50000}
              value={contributionAmount}
              onChange={(e) => onChangeAmount(Number(e.target.value) || 0)}
              className="tabular-nums w-full bg-transparent py-2 text-sm text-[#0F172A] outline-none"
            />
          </div>
        </div>

        <div>
          <p className="mb-1 text-[13px] font-semibold text-[#0F172A]">
            Frekuensi
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                ["MONTHLY", "Bulanan"],
                ["WEEKLY", "Mingguan"],
              ] as const
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                aria-pressed={frequencyCode === code}
                onClick={() => onChangeFrequency(code)}
                className={`min-h-[48px] rounded-xl border text-sm font-semibold transition ${
                  frequencyCode === code
                    ? "border-[#0F172A] bg-[#0F172A] text-white"
                    : "border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="dca-start"
            className="mb-1 block text-[13px] font-semibold text-[#0F172A]"
          >
            Tanggal mulai
          </label>
          <input
            id="dca-start"
            type="date"
            value={startDate}
            max="2026-11-30"
            onChange={(e) => onChangeStart(e.target.value)}
            className="tabular-nums min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
          />
        </div>

        <div>
          <label
            htmlFor="dca-end"
            className="mb-1 block text-[13px] font-semibold text-[#0F172A]"
          >
            Tanggal akhir
          </label>
          <input
            id="dca-end"
            type="date"
            value={endDate}
            max="2026-11-30"
            onChange={(e) => onChangeEnd(e.target.value)}
            className="tabular-nums min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
          />
        </div>
      </div>

      <div className="mt-3 space-y-1 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3.5 text-xs text-[#475569]">
        <p>
          <strong className="text-[#0F172A]">Kebijakan tanggal:</strong> jika
          jadwal jatuh di hari tanpa NAB, dipakai NAB hari bursa berikutnya
          (maks. 5 hari kalender).
        </p>
        <p>
          <strong className="text-[#0F172A]">Biaya:</strong> tidak disertakan —
          data biaya produk belum tersedia/terverifikasi.
        </p>
      </div>

      <button
        type="button"
        disabled={loading}
        onClick={() => onRun(false)}
        className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-6 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60 sm:w-auto"
      >
        <Play strokeWidth={2} className="h-4 w-4" />
        <span>{loading ? "Menghitung..." : "Jalankan Simulasi"}</span>
      </button>

      {error && (
        <div className="mt-4">
          <AnalysisAlertBox title="Periksa input simulasi" message={error} />
        </div>
      )}

      {loading && (
        <div className="mt-5 animate-pulse space-y-3" aria-busy="true">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-20 rounded-xl bg-[#E2E8F0]" />
            ))}
          </div>
          <div className="h-56 rounded-xl bg-[#E2E8F0]" />
          <p className="text-xs text-[#475569]">Menghitung dari seri NAB...</p>
        </div>
      )}

      {!loading &&
        result &&
        result.simulationStatus === "NOT_CALCULABLE" &&
        result.failureMessage && (
          <div className="mt-5 space-y-3">
            <AnalysisAlertBox
              title={
                result.failureReasonCode === "NO_HISTORICAL_NAV_SERIES"
                  ? "Seri NAB historis tidak tersedia"
                  : "Periode di luar data yang tersedia"
              }
              message={result.failureMessage}
            />

            {result.canOfferDemoDataset && (
              <div>
                <button
                  type="button"
                  onClick={() => onRun(true)}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border-2 border-[#F59E0B] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-amber-50"
                >
                  Pakai dataset DEMO ilustratif
                </button>
                <p className="mt-1 text-xs text-[#475569]">
                  Hasilnya berlabel jelas sebagai data ilustratif dan tidak
                  mewakili produk ini.
                </p>
              </div>
            )}

            {result.earliestAvailableDate && (
              <button
                type="button"
                onClick={() => onUseEarliestDate(result.earliestAvailableDate!)}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
              >
                Gunakan rentang tersedia ({formatDateIdShort(result.earliestAvailableDate)})
              </button>
            )}
          </div>
        )}

      {!loading &&
        result &&
        result.simulationStatus !== "NOT_CALCULABLE" &&
        result.totalContribution !== null && (
          <div className="mt-6">
            {result.simulationMode === "DEMO" && (
              <div className="mb-3">
                <AnalysisAlertBox
                  title="DATASET DEMO ILUSTRATIF"
                  message="Angka di bawah memakai seri buatan untuk pembelajaran, bukan NAB produk ini."
                />
              </div>
            )}

            <div className="mb-3 flex flex-wrap items-center gap-2">
              <AnalysisStatusBadge status={result.simulationStatus} />
              <span className="tabular-nums text-xs text-[#475569]">
                Run {result.inputFingerprint.slice(0, 8)} · disimpan di Riwayat Run
              </span>
              {result.environment === "DEMO" && (
                <DemoTagBadge
                  label={
                    result.simulationMode === "DEMO"
                      ? "DATA ILUSTRATIF"
                      : "DEMO"
                  }
                />
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {[
                {
                  title: "Total kontribusi",
                  val: formatRpId(result.totalContribution),
                  sub: `${result.processedCount} kali setor`,
                },
                {
                  title: "Unit terakumulasi",
                  val: formatNumId(result.accumulatedUnits ?? 0, 4),
                  sub: "unit penyertaan ilustratif",
                },
                {
                  title: "NAB valuasi akhir",
                  val: formatNumId(result.endingNav ?? 0, 2),
                  sub: formatDateIdShort(result.endingValuationDate),
                },
                {
                  title: "Nilai akhir historis",
                  val: formatRpId(result.endingValue ?? 0),
                  sub: "unit × NAB akhir",
                },
                {
                  title: "Selisih nominal",
                  val: `${(result.gainLossAmount ?? 0) >= 0 ? "+" : ""}${formatRpId(result.gainLossAmount ?? 0)}`,
                  sub:
                    result.gainLossPct !== null
                      ? `${result.gainLossPct >= 0 ? "+" : ""}${formatPctId(result.gainLossPct)} dari kontribusi`
                      : "—",
                },
                {
                  title: "Penyesuaian tanggal",
                  val: `${result.shiftedCount}`,
                  sub:
                    result.skippedCount > 0
                      ? `${result.skippedCount} jadwal dilewati`
                      : "jadwal digeser ke hari bursa",
                },
              ].map((card) => (
                <button
                  key={card.title}
                  type="button"
                  onClick={() => onInspect(result.methodology)}
                  className="min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3.5 text-left transition hover:border-[#80CBC4]"
                >
                  <p className="flex items-center justify-between text-xs text-[#475569]">
                    <span>{card.title}</span>
                    <ChevronRight strokeWidth={2} className="h-3.5 w-3.5" />
                  </p>
                  <p className="font-heading tabular-nums mt-1 text-xl font-bold text-[#0F172A]">
                    {card.val}
                  </p>
                  <p className="mt-0.5 text-xs tabular-nums text-[#475569]">{card.sub}</p>
                </button>
              ))}
            </div>

            {calculatedPoints.length > 0 && (
              <div className="mt-5">
                <h3 className="font-heading mb-2 text-sm font-bold text-[#0F172A]">
                  Kontribusi kumulatif vs nilai historis
                </h3>
                <NavLineChart
                  series={[
                    {
                      name: "Kontribusi kumulatif",
                      color: "#475569",
                      dashed: true,
                      points: calculatedPoints.map((p) => ({
                        date: p.valuationDate!,
                        value: p.cumulativeContribution!,
                      })),
                    },
                    {
                      name: "Nilai historis",
                      color: "#0D9488",
                      points: calculatedPoints.map((p) => ({
                        date: p.valuationDate!,
                        value: p.valuationValue!,
                      })),
                    },
                  ]}
                  yFormatter={(v) => `Rp${formatNumId(v / 1e6, 1)} jt`}
                  ariaLabel="Grafik kontribusi kumulatif dibandingkan nilai historis DCA"
                />
              </div>
            )}

            <details className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] px-3.5 py-1">
              <summary className="flex min-h-12 cursor-pointer items-center text-sm font-semibold tabular-nums text-[#0F172A]">
                Jadwal & tanggal valuasi ({result.points.length} titik)
              </summary>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-xs">
                  <thead className="text-[#475569]">
                    <tr>
                      <th className="py-1.5">Jadwal</th>
                      <th className="px-2 py-1.5">Tgl valuasi</th>
                      <th className="px-2 py-1.5">NAB</th>
                      <th className="px-2 py-1.5">Unit</th>
                      <th className="px-2 py-1.5">Kumulatif unit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {result.points.slice(0, 15).map((pt) => (
                      <tr key={pt.sequenceNo}>
                        <td className="tabular-nums py-1.5">
                          {formatDateIdShort(pt.scheduledDate)}
                        </td>
                        <td className="tabular-nums px-2 py-1.5">
                          {pt.valuationDate ? (
                            pt.shifted ? (
                              <span className="font-semibold text-amber-800">
                                {formatDateIdShort(pt.valuationDate)} ⚑
                              </span>
                            ) : (
                              formatDateIdShort(pt.valuationDate)
                            )
                          ) : (
                            <span className="text-amber-800">Dilewati</span>
                          )}
                        </td>
                        <td className="tabular-nums px-2 py-1.5">
                          {pt.navPerUnit !== null
                            ? formatNumId(pt.navPerUnit, 2)
                            : "—"}
                        </td>
                        <td className="tabular-nums px-2 py-1.5">
                          {pt.unitsPurchased !== null
                            ? formatNumId(pt.unitsPurchased, 4)
                            : "—"}
                        </td>
                        <td className="tabular-nums px-2 py-1.5">
                          {pt.cumulativeUnits !== null
                            ? formatNumId(pt.cumulativeUnits, 4)
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {result.points.length > 15 && (
                  <p className="mt-2 text-xs text-[#475569]">
                    Menampilkan 15 dari {result.points.length} titik jadwal. ⚑ =
                    tanggal valuasi digeser ke hari bursa berikutnya.
                  </p>
                )}
              </div>
            </details>
          </div>
        )}

      <ComplianceDisclaimerStrip extra="Hasil simulasi tidak menjamin hasil serupa di masa depan." />
    </section>
  );
}
