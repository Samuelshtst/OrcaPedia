"use client";

import { History, Play } from "lucide-react";
import type {
  FfsAnalysisProductCatalogDTO,
  FfsComparisonRunResultDTO,
  HistoricalTrackingRunResultDTO,
} from "../types/ffs-analysis";
import {
  AnalysisAlertBox,
  AnalysisStatusBadge,
  ComplianceDisclaimerStrip,
  DemoTagBadge,
  formatDateIdShort,
  formatNumId,
  formatPctId,
} from "./analysis-badges";

interface ToolComparisonProps {
  products: FfsAnalysisProductCatalogDTO[];
  selectedIds: string[];
  sortBy: "name" | "expense_ratio" | "aum";
  loading: boolean;
  error: string | null;
  result: FfsComparisonRunResultDTO | null;
  onToggleProduct: (id: string) => void;
  onChangeSort: (sort: "name" | "expense_ratio" | "aum") => void;
  onRun: () => void;
}

export function ToolComparison({
  products,
  selectedIds,
  sortBy,
  loading,
  error,
  result,
  onToggleProduct,
  onChangeSort,
  onRun,
}: ToolComparisonProps) {
  const missing = <span className="text-[#475569]">Tidak tersedia</span>;

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
      <h2 className="font-heading text-xl font-bold text-[#0F172A]">
        Perbandingan FFS
      </h2>
      <p className="mt-1 text-sm text-[#475569]">
        Bandingkan 2–3 produk dari snapshot FFS berstatus PUBLISHED. Tanpa
        peringkat atau label &ldquo;terbaik&rdquo;.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {products.map((p) => {
          const on = selectedIds.includes(p.id);
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              onClick={() => onToggleProduct(p.id)}
              className={`min-h-[48px] rounded-xl border px-3.5 text-left text-sm font-medium transition ${
                on
                  ? "border-[#0D9488] bg-teal-50 text-[#0F172A]"
                  : "border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50"
              }`}
            >
              {on ? "✓ " : ""}
              {p.name}{" "}
              <span className="text-xs text-[#475569]">· {p.category}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid items-end gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="cmp-sort"
            className="mb-1 block text-[13px] font-semibold text-[#0F172A]"
          >
            Urutkan berdasarkan
          </label>
          <select
            id="cmp-sort"
            value={sortBy}
            onChange={(e) =>
              onChangeSort(e.target.value as "name" | "expense_ratio" | "aum")
            }
            className="min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
          >
            <option value="name">Nama produk (A–Z)</option>
            <option value="expense_ratio">Expense ratio terendah</option>
            <option value="aum">AUM terbesar</option>
          </select>
        </div>
        <p className="text-xs leading-relaxed text-[#475569]">
          Urutan hanya mengikuti kriteria yang Anda pilih — tidak dipengaruhi
          sponsor, komisi, atau referral.
        </p>
      </div>

      <div className="mt-4">
        <button
          type="button"
          disabled={loading || selectedIds.length < 2}
          onClick={onRun}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
        >
          <Play strokeWidth={2} className="h-4 w-4" />
          <span>{loading ? "Membandingkan..." : "Bandingkan Produk"}</span>
        </button>
      </div>

      {selectedIds.length < 2 && (
        <div className="mt-4">
          <AnalysisAlertBox
            title="Pilih minimal 2 produk"
            message="Perbandingan membutuhkan dua hingga tiga produk dari katalog."
          />
        </div>
      )}

      {error && (
        <div className="mt-4">
          <AnalysisAlertBox title="Gagal membandingkan" message={error} />
        </div>
      )}

      {result && !loading && (
        <div className="mt-5">
          {result.hasDateMismatch && (
            <div className="mb-4">
              <AnalysisAlertBox
                title="Tanggal data produk berbeda"
                message={`Nilai FFS berasal dari tanggal yang tidak sama. Sistem tidak menyetarakan tanggal secara diam-diam; sel bertanda ⚑ berbeda dari mayoritas (${formatDateIdShort(result.majorityDate)}).`}
              />
            </div>
          )}

          <div className="-mx-1 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr>
                  <th className="sticky left-0 bg-white pb-3 pr-4" />
                  {result.columns.map((col) => (
                    <th key={col.productId} className="px-3 pb-3 align-bottom">
                      <p className="font-heading text-[15px] font-semibold text-[#0F172A]">
                        {col.productName}
                      </p>
                      <p className="text-xs font-normal text-[#475569]">
                        {col.productCategory} · {col.fundManager}
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                <tr>
                  <th
                    scope="row"
                    className="sticky left-0 bg-white py-3 pr-4 text-[13px] font-medium text-[#475569]"
                  >
                    Tanggal FFS
                  </th>
                  {result.columns.map((col) => (
                    <td key={col.productId} className="tabular-nums px-3 py-3">
                      {col.dataAsOf ? (
                        col.dateMismatch ? (
                          <span className="font-semibold text-amber-800">
                            ⚑ {formatDateIdShort(col.dataAsOf)}
                          </span>
                        ) : (
                          formatDateIdShort(col.dataAsOf)
                        )
                      ) : (
                        missing
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th
                    scope="row"
                    className="sticky left-0 bg-white py-3 pr-4 text-[13px] font-medium text-[#475569]"
                  >
                    Dana kelolaan (AUM)
                  </th>
                  {result.columns.map((col) => (
                    <td key={col.productId} className="tabular-nums px-3 py-3">
                      {col.aumIdr !== null
                        ? `Rp${formatNumId(col.aumIdr / 1e9, 0)} miliar`
                        : missing}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th
                    scope="row"
                    className="sticky left-0 bg-white py-3 pr-4 text-[13px] font-medium text-[#475569]"
                  >
                    Expense ratio
                  </th>
                  {result.columns.map((col) => (
                    <td key={col.productId} className="tabular-nums px-3 py-3">
                      {col.expenseRatio !== null
                        ? `${formatNumId(col.expenseRatio, 2)}%`
                        : missing}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th
                    scope="row"
                    className="sticky left-0 bg-white py-3 pr-4 text-[13px] font-medium text-[#475569]"
                  >
                    Alokasi saham / obligasi / kas
                  </th>
                  {result.columns.map((col) => (
                    <td key={col.productId} className="tabular-nums px-3 py-3">
                      {col.equityWeight !== null &&
                      col.bondWeight !== null &&
                      col.cashWeight !== null
                        ? `${formatNumId(col.equityWeight, 1)}% / ${formatNumId(col.bondWeight, 1)}% / ${formatNumId(col.cashWeight, 1)}%`
                        : missing}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th
                    scope="row"
                    className="sticky left-0 bg-white py-3 pr-4 text-[13px] font-medium text-[#475569]"
                  >
                    Return 12 bulan (seri NAB)
                  </th>
                  {result.columns.map((col) => (
                    <td key={col.productId} className="tabular-nums px-3 py-3">
                      {col.return12m !== null ? (
                        <div>
                          <span>{formatPctId(col.return12m)}</span>
                          {col.returnPeriodShorterNote && (
                            <span className="block text-[11px] text-amber-800">
                              ⚑ {col.returnPeriodShorterNote}
                            </span>
                          )}
                        </div>
                      ) : (
                        missing
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th
                    scope="row"
                    className="sticky left-0 bg-white py-3 pr-4 text-[13px] font-medium text-[#475569]"
                  >
                    Volatilitas 12 bulan
                  </th>
                  {result.columns.map((col) => (
                    <td key={col.productId} className="tabular-nums px-3 py-3">
                      {col.volatility12m !== null
                        ? formatPctId(col.volatility12m)
                        : missing}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th
                    scope="row"
                    className="sticky left-0 bg-white py-3 pr-4 text-[13px] font-medium text-[#475569]"
                  >
                    Max drawdown 12 bulan
                  </th>
                  {result.columns.map((col) => (
                    <td key={col.productId} className="tabular-nums px-3 py-3">
                      {col.maxDrawdown12m !== null
                        ? formatPctId(col.maxDrawdown12m)
                        : missing}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th
                    scope="row"
                    className="sticky left-0 bg-white py-3 pr-4 text-[13px] font-medium text-[#475569]"
                  >
                    Kualitas data
                  </th>
                  {result.columns.map((col) => (
                    <td key={col.productId} className="px-3 py-3">
                      <AnalysisStatusBadge
                        status={col.navAvailable ? col.dataQualityStatus : "MISSING"}
                      />
                      {!col.navAvailable && (
                        <span className="mt-1 block text-[11px] text-[#475569]">
                          Seri NAB belum tersedia
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          <details className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] px-3.5 py-1 text-sm">
            <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-[#0F172A]">
              Metodologi perbandingan
            </summary>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              {result.methodologyNote}
            </p>
          </details>

          <p className="tabular-nums mt-3 flex flex-wrap items-center gap-2 text-xs text-[#475569]">
            <span>
              Run ref: CMP-{result.inputFingerprint.slice(0, 8)} · Formula{" "}
              {result.formulaVersion}
            </span>
            {result.environment === "DEMO" && <DemoTagBadge />}
          </p>
        </div>
      )}

      <ComplianceDisclaimerStrip />
    </section>
  );
}

interface ToolHistoricalTrackingProps {
  products: FfsAnalysisProductCatalogDTO[];
  productId: string;
  baseSnapshotId: string;
  targetSnapshotId: string;
  simulateDefinitionChange: boolean;
  isDemoMode: boolean;
  loading: boolean;
  error: string | null;
  result: HistoricalTrackingRunResultDTO | null;
  onChangeProduct: (id: string) => void;
  onChangeBase: (id: string) => void;
  onChangeTarget: (id: string) => void;
  onToggleDefChange: (val: boolean) => void;
  onRun: () => void;
}

export function ToolHistoricalTracking({
  products,
  productId,
  baseSnapshotId,
  targetSnapshotId,
  simulateDefinitionChange,
  isDemoMode,
  loading,
  error,
  result,
  onChangeProduct,
  onChangeBase,
  onChangeTarget,
  onToggleDefChange,
  onRun,
}: ToolHistoricalTrackingProps) {
  const currentProduct = products.find((p) => p.id === productId);
  const snapshots = currentProduct?.publishedSnapshots ?? [];

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
      <h2 className="font-heading text-xl font-bold text-[#0F172A]">
        Pelacakan FFS Historis
      </h2>
      <p className="mt-1 text-sm text-[#475569]">
        Amati perubahan komponen FFS produk yang sama antar-snapshot yang telah
        dipublikasikan.
      </p>

      <div className="mt-4">
        <label
          htmlFor="trk-product"
          className="mb-1 block text-[13px] font-semibold text-[#0F172A]"
        >
          Produk reksa dana
        </label>
        <select
          id="trk-product"
          value={productId}
          onChange={(e) => onChangeProduct(e.target.value)}
          className="min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {p.publishedSnapshots.length} snapshot PUBLISHED
            </option>
          ))}
        </select>
      </div>

      {snapshots.length < 2 ? (
        <div
          className="mt-5 rounded-xl border border-[#E2E8F0] p-8 text-center"
          style={{
            backgroundImage: "radial-gradient(#CBD5E1 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        >
          <History strokeWidth={2} className="mx-auto mb-2 h-8 w-8 text-[#475569]" />
          <h3 className="font-heading text-base font-bold text-[#0F172A]">
            Riwayat belum cukup
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-[#475569]">
            Produk ini baru memiliki {snapshots.length} snapshot FFS
            terpublikasi. Pelacakan membutuhkan minimal 2 snapshot — kami tidak
            membuat data historis buatan.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="trk-base"
                className="mb-1 block text-[13px] font-semibold text-[#0F172A]"
              >
                Snapshot awal
              </label>
              <select
                id="trk-base"
                value={baseSnapshotId}
                onChange={(e) => onChangeBase(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
              >
                {snapshots.map((s) => (
                  <option key={s.snapshotId} value={s.snapshotId}>
                    {formatDateIdShort(s.dataAsOf)} ({s.snapshotCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="trk-target"
                className="mb-1 block text-[13px] font-semibold text-[#0F172A]"
              >
                Snapshot pembanding
              </label>
              <select
                id="trk-target"
                value={targetSnapshotId}
                onChange={(e) => onChangeTarget(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
              >
                {snapshots.map((s) => (
                  <option key={s.snapshotId} value={s.snapshotId}>
                    {formatDateIdShort(s.dataAsOf)} ({s.snapshotCode})
                  </option>
                ))}
              </select>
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
              <span>{loading ? "Menghitung delta..." : "Lacak Perubahan FFS"}</span>
            </button>

            {isDemoMode && (
              <label className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 text-xs text-[#475569]">
                <input
                  type="checkbox"
                  checked={simulateDefinitionChange}
                  onChange={(e) => onToggleDefChange(e.target.checked)}
                  className="h-4 w-4 accent-[#0D9488]"
                />
                <span>Simulasi perubahan definisi kategori (NOT_COMPARABLE)</span>
              </label>
            )}
          </div>
        </>
      )}

      {error && (
        <div className="mt-4">
          <AnalysisAlertBox title="Urutan atau input tidak valid" message={error} />
        </div>
      )}

      {result && !loading && (
        <div className="mt-5">
          <div className="-mx-1 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="text-xs text-[#475569]">
                  <th className="pb-2 font-medium">Komponen</th>
                  <th className="px-2 pb-2 font-medium">
                    {formatDateIdShort(result.baseSnapshot.dataAsOf)}
                  </th>
                  <th className="px-2 pb-2 font-medium">
                    {formatDateIdShort(result.targetSnapshot.dataAsOf)}
                  </th>
                  <th className="px-2 pb-2 font-medium">Δ absolut</th>
                  <th className="px-2 pb-2 font-medium">Δ relatif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {result.rows.map((r) => (
                  <tr key={r.metricCode}>
                    <td className="py-3 pr-3 text-[13px] text-[#475569]">
                      {r.label}
                    </td>
                    <td className="tabular-nums px-2 py-3">{r.baseFormatted}</td>
                    <td className="tabular-nums px-2 py-3">{r.targetFormatted}</td>
                    {r.calculationStatus === "NOT_COMPARABLE" ||
                    r.calculationStatus === "NOT_CALCULABLE" ? (
                      <td colSpan={2} className="px-2 py-3">
                        <AnalysisStatusBadge status={r.calculationStatus} />
                        {r.reasonMessage && (
                          <span className="mt-1 block text-xs text-[#475569]">
                            {r.reasonMessage}
                          </span>
                        )}
                      </td>
                    ) : (
                      <>
                        <td className="tabular-nums px-2 py-3">
                          {r.absoluteDeltaFormatted ?? r.reasonMessage ?? "—"}
                        </td>
                        <td className="tabular-nums px-2 py-3">
                          {r.relativeDeltaFormatted ?? "—"}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 space-y-2.5">
            <h3 className="font-heading text-sm font-bold text-[#0F172A]">
              Perbandingan alokasi aset
            </h3>
            {[result.baseSnapshot, result.targetSnapshot].map((snap) => (
              <div key={snap.snapshotId}>
                <p className="tabular-nums mb-1 text-xs text-[#475569]">
                  {formatDateIdShort(snap.dataAsOf)} ({snap.snapshotCode})
                </p>
                <div className="flex h-6 overflow-hidden rounded-md bg-slate-100 text-[11px] font-semibold text-white">
                  {snap.equityWeight > 0 && (
                    <div
                      style={{ width: `${snap.equityWeight}%` }}
                      className="grid place-items-center bg-[#0F172A]"
                    >
                      {snap.equityWeight >= 10 ? `${snap.equityWeight}%` : ""}
                    </div>
                  )}
                  {snap.bondWeight > 0 && (
                    <div
                      style={{ width: `${snap.bondWeight}%` }}
                      className="grid place-items-center bg-[#0D9488]"
                    >
                      {snap.bondWeight >= 10 ? `${snap.bondWeight}%` : ""}
                    </div>
                  )}
                  {snap.cashWeight > 0 && (
                    <div
                      style={{ width: `${snap.cashWeight}%` }}
                      className="grid place-items-center bg-[#80CBC4] text-[#0F172A]"
                    >
                      {snap.cashWeight >= 10 ? `${snap.cashWeight}%` : ""}
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div className="flex flex-wrap gap-4 text-xs text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#0F172A]" /> Saham
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#0D9488]" /> Obligasi
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#80CBC4]" /> Kas/pasar uang
              </span>
            </div>
          </div>

          <p className="tabular-nums mt-3 flex flex-wrap items-center gap-2 text-xs text-[#475569]">
            <span>
              Snapshot lama tidak pernah diubah; pembaruan membuat snapshot baru.
              Ref: TRK-{result.inputFingerprint.slice(0, 8)}
            </span>
            {result.environment === "DEMO" && <DemoTagBadge />}
          </p>
        </div>
      )}

      <ComplianceDisclaimerStrip />
    </section>
  );
}
