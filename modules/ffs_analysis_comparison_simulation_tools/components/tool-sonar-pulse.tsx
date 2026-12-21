"use client";

import Link from "next/link";
import {
  Archive,
  BadgePercent,
  ChevronRight,
  GitCompare,
  History,
  Lock,
  Play,
} from "lucide-react";
import { HORIZON_CALIBRATION_REFLECTIONS } from "../data/sonar-insights";
import type {
  FfsAnalysisProductCatalogDTO,
  MethodologyDetailDTO,
  MonthlyRadarItemDTO,
  RunHistoryItemDTO,
  SonarMarketPulseItemDTO,
  SonarScenarioResultDTO,
} from "../types/ffs-analysis";
import {
  AnalysisAlertBox,
  AnalysisStatusBadge,
  ComplianceDisclaimerStrip,
  DemoTagBadge,
  formatDateIdShort,
  formatPctId,
  formatRpId,
} from "./analysis-badges";

/* ========================= T5: SONAR GUARD ========================= */

interface ToolSonarGuardProps {
  products: FfsAnalysisProductCatalogDTO[];
  productId: string;
  equityShockPct: number;
  horizonMonths: number;
  includeYieldShock: boolean;
  yieldShockBps: number;
  advancedSimulationAllowed: boolean;
  loading: boolean;
  error: string | null;
  result: SonarScenarioResultDTO | null;
  onChangeProduct: (id: string) => void;
  onChangeShock: (val: number) => void;
  onChangeHorizon: (val: number) => void;
  onToggleYieldShock: (val: boolean) => void;
  onChangeYieldBps: (val: number) => void;
  onRun: () => void;
  onInspect: (detail: MethodologyDetailDTO) => void;
}

export function ToolSonarGuard({
  products,
  productId,
  equityShockPct,
  horizonMonths,
  includeYieldShock,
  yieldShockBps,
  advancedSimulationAllowed,
  loading,
  error,
  result,
  onChangeProduct,
  onChangeShock,
  onChangeHorizon,
  onToggleYieldShock,
  onChangeYieldBps,
  onRun,
  onInspect,
}: ToolSonarGuardProps) {
  const eligibleProducts = products.filter(
    (p) => p.publishedSnapshots.length > 0
  );

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-heading text-xl font-bold text-[#0F172A]">
          Sonar Behavioral Guard
        </h2>
        <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
          Skenario hipotetis
        </span>
      </div>
      <p className="mt-1 text-sm text-[#475569]">
        Latih intuisi: bagaimana alokasi suatu produk bereaksi jika pasar turun?
        Bukan prediksi pasar.
      </p>

      <div className="mt-4">
        <AnalysisAlertBox
          title="Alokasi ilustratif — bukan portofolio aktual Anda"
          message="Komposisi diambil dari snapshot FFS produk pada nilai ilustratif Rp10.000.000. OrcaPedia tidak mengakses portofolio atau akun APERD Anda."
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="sng-product"
            className="mb-1 block text-[13px] font-semibold text-[#0F172A]"
          >
            Produk (komposisi ilustratif)
          </label>
          <select
            id="sng-product"
            value={productId}
            onChange={(e) => onChangeProduct(e.target.value)}
            className="min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
          >
            {eligibleProducts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.category}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="sng-shock"
            className="flex justify-between text-[13px] font-semibold text-[#0F172A]"
          >
            <span>Penurunan pasar saham</span>
            <span className="tabular-nums font-bold">{equityShockPct}%</span>
          </label>
          <input
            id="sng-shock"
            type="range"
            min={-50}
            max={-1}
            value={equityShockPct}
            onChange={(e) => onChangeShock(Number(e.target.value))}
            className="mt-2 w-full accent-[#0D9488]"
          />
          <p className="mt-1 text-[11px] text-[#475569]">
            Batas −50% s.d. −1% ditetapkan server.
          </p>
        </div>

        <div>
          <label
            htmlFor="sng-horizon"
            className="flex justify-between text-[13px] font-semibold text-[#0F172A]"
          >
            <span>Horizon pengamatan</span>
            <span className="tabular-nums font-bold">{horizonMonths} bulan</span>
          </label>
          <input
            id="sng-horizon"
            type="range"
            min={3}
            max={36}
            step={3}
            value={horizonMonths}
            onChange={(e) => onChangeHorizon(Number(e.target.value))}
            className="mt-2 w-full accent-[#0D9488]"
          />
          <p className="mt-1 text-[11px] text-[#475569]">
            Pemulihan tidak diproyeksikan.
          </p>
        </div>
      </div>

      {advancedSimulationAllowed ? (
        <div className="mt-4 rounded-xl border border-[#E2E8F0] p-4">
          <label className="flex min-h-[48px] cursor-pointer items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={includeYieldShock}
              onChange={(e) => onToggleYieldShock(e.target.checked)}
              className="h-5 w-5 accent-[#0D9488]"
            />
            <span>
              <strong className="font-semibold text-[#0F172A]">
                Advanced Simulation:
              </strong>{" "}
              tambahkan skenario kenaikan yield obligasi
            </span>
          </label>
          {includeYieldShock && (
            <div className="mt-2">
              <label
                htmlFor="sng-yield"
                className="flex justify-between text-[13px] font-semibold text-[#0F172A]"
              >
                <span>Kenaikan yield obligasi</span>
                <span className="tabular-nums font-bold">+{yieldShockBps} bps</span>
              </label>
              <input
                id="sng-yield"
                type="range"
                min={25}
                max={300}
                step={25}
                value={yieldShockBps}
                onChange={(e) => onChangeYieldBps(Number(e.target.value))}
                className="mt-2 w-full accent-[#0D9488]"
              />
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-dashed border-[#80CBC4] bg-teal-50/50 p-4 text-sm">
          <Lock strokeWidth={2} className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" />
          <div>
            <p className="font-semibold text-[#0F172A]">
              Advanced Simulation tersedia di paket Premium
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#475569]">
              Paket Plus mencakup skenario dasar Behavioral Guard. Akses
              ditentukan oleh benefit paket aktif di server.
            </p>
            <Link
              href="/paket"
              className="mt-2.5 inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#0D9488] bg-white px-4 text-xs font-semibold text-[#0D9488] transition hover:bg-teal-50"
            >
              Lihat Paket Premium (Rp30.000/bln)
            </Link>
          </div>
        </div>
      )}

      <button
        type="button"
        disabled={loading}
        onClick={onRun}
        className="mt-4 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-6 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
      >
        <Play strokeWidth={2} className="h-4 w-4" />
        <span>{loading ? "Menjalankan skenario..." : "Jalankan Skenario"}</span>
      </button>

      {error && (
        <div className="mt-4">
          <AnalysisAlertBox title="Skenario ditolak" message={error} />
        </div>
      )}

      {result && !loading && (
        <div className="mt-6">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <AnalysisStatusBadge status={result.runStatus} />
            <span className="tabular-nums text-xs text-[#475569]">
              Run {result.inputFingerprint.slice(0, 8)} · Formula{" "}
              {result.formulaVersion}
            </span>
            <DemoTagBadge label="HIPOTETIS" />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onInspect(result.methodology)}
              className="min-h-[48px] rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3.5 text-left transition hover:border-[#80CBC4]"
            >
              <p className="flex items-center justify-between text-xs text-[#475569]">
                <span>Dampak hipotetis</span>
                <ChevronRight strokeWidth={2} className="h-3.5 w-3.5" />
              </p>
              <p className="font-heading tabular-nums mt-1 text-2xl font-bold text-[#0F172A]">
                {result.totalImpactAmount >= 0 ? "+" : ""}
                {formatRpId(result.totalImpactAmount)}
              </p>
              <p className="mt-0.5 text-xs tabular-nums text-[#475569]">
                {formatPctId(result.totalImpactPct)} dari nilai ilustratif
              </p>
            </button>

            <button
              type="button"
              onClick={() => onInspect(result.methodology)}
              className="min-h-[48px] rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3.5 text-left transition hover:border-[#80CBC4]"
            >
              <p className="flex items-center justify-between text-xs text-[#475569]">
                <span>Nilai ilustratif setelah skenario</span>
                <ChevronRight strokeWidth={2} className="h-3.5 w-3.5" />
              </p>
              <p className="font-heading tabular-nums mt-1 text-2xl font-bold text-[#0F172A]">
                {formatRpId(result.endingIllustrativeValue)}
              </p>
              <p className="mt-0.5 text-xs text-[#475569]">
                dari Rp10.000.000 ilustratif
              </p>
            </button>
          </div>

          <div className="mt-5">
            <h3 className="font-heading mb-2.5 text-sm font-bold text-[#0F172A]">
              Dampak per kelas aset
            </h3>
            <div className="space-y-3">
              {(() => {
                const maxAbs = Math.max(
                  ...result.components.map((c) => Math.abs(c.impactValue)),
                  1
                );
                return result.components.map((c) => (
                  <div key={c.componentCode}>
                    <div className="flex justify-between text-xs">
                      <span className="text-[#0F172A]">
                        {c.label}{" "}
                        <span className="tabular-nums text-[#475569]">
                          ({formatRpId(c.baseValue)})
                        </span>
                      </span>
                      <span className="tabular-nums font-semibold text-[#0F172A]">
                        {c.impactValue >= 0 ? "+" : ""}
                        {formatRpId(c.impactValue)}
                      </span>
                    </div>
                    <div className="mt-1 h-3 rounded bg-[#F1F5F9]">
                      <div
                        className={`h-3 rounded ${
                          c.impactValue < 0 ? "bg-[#F59E0B]" : "bg-[#80CBC4]"
                        }`}
                        style={{
                          width: `${Math.min(100, (Math.abs(c.impactValue) / maxAbs) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-[#475569]">
            <strong className="text-[#0F172A]">Catatan belajar:</strong>{" "}
            {result.learningNote}
          </p>
        </div>
      )}

      <ComplianceDisclaimerStrip extra="Skenario ini hipotetis, bukan proyeksi pasar atau instruksi transaksi." />
    </section>
  );
}

/* ========================= T6: MARKET PULSE & RADAR ========================= */

interface ToolMarketPulseProps {
  subTab: "brief" | "radar" | "horizon";
  marketPulse: SonarMarketPulseItemDTO[];
  monthlyRadar: MonthlyRadarItemDTO[];
  simulateWithdrawn: boolean;
  isDemoMode: boolean;
  horizonChoice: "" | "UNDER_1Y" | "1_TO_3Y" | "3_TO_5Y" | "OVER_5Y";
  horizonChecks: [boolean, boolean, boolean];
  onChangeSubTab: (t: "brief" | "radar" | "horizon") => void;
  onToggleWithdrawn: (val: boolean) => void;
  onChangeHorizonChoice: (
    val: "" | "UNDER_1Y" | "1_TO_3Y" | "3_TO_5Y" | "OVER_5Y"
  ) => void;
  onToggleHorizonCheck: (idx: 0 | 1 | 2) => void;
  onJumpToPerf: () => void;
  onJumpToTracking: (productId: string) => void;
}

export function ToolMarketPulse({
  subTab,
  marketPulse,
  monthlyRadar,
  simulateWithdrawn,
  isDemoMode,
  horizonChoice,
  horizonChecks,
  onChangeSubTab,
  onToggleWithdrawn,
  onChangeHorizonChoice,
  onToggleHorizonCheck,
  onJumpToPerf,
  onJumpToTracking,
}: ToolMarketPulseProps) {
  const activeBrief = marketPulse[0] ?? null;
  const reflection = horizonChoice
    ? HORIZON_CALIBRATION_REFLECTIONS[horizonChoice]
    : null;

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
      <h2 className="font-heading text-xl font-bold text-[#0F172A]">
        Market Pulse, Radar & Horizon
      </h2>
      <p className="mt-1 text-sm text-[#475569]">
        Konten edukatif berkala yang ditinjau tim editorial — tanpa saran
        transaksi dan tanpa pengaruh sponsor pada urutan produk.
      </p>

      <div
        role="tablist"
        aria-label="Sub-fitur Market Pulse"
        className="mt-4 flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3"
      >
        {(
          [
            ["brief", "Sonar Market Pulse"],
            ["radar", "Monthly FFS & DCA Radar"],
            ["horizon", "Horizon Calibration"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={subTab === key}
            onClick={() => onChangeSubTab(key)}
            className={`min-h-[48px] rounded-xl border px-4 text-sm font-semibold transition ${
              subTab === key
                ? "border-[#0F172A] bg-[#0F172A] text-white"
                : "border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === "brief" && (
        <div className="mt-4">
          {isDemoMode && (
            <label className="mb-4 inline-flex min-h-[48px] cursor-pointer items-center gap-2 text-xs text-[#475569]">
              <input
                type="checkbox"
                checked={simulateWithdrawn}
                onChange={(e) => onToggleWithdrawn(e.target.checked)}
                className="h-4 w-4 accent-[#0D9488]"
              />
              <span>Simulasi konten ditarik editor (WITHDRAWN)</span>
            </label>
          )}

          {simulateWithdrawn || !activeBrief ? (
            <div
              className="rounded-xl border border-[#E2E8F0] p-8 text-center"
              style={{
                backgroundImage: "radial-gradient(#CBD5E1 1px, transparent 1px)",
                backgroundSize: "24px 24px",
              }}
            >
              <Archive
                strokeWidth={2}
                className="mx-auto mb-2 h-8 w-8 text-[#475569]"
              />
              <h3 className="font-heading text-base font-bold text-[#0F172A]">
                Insight ini sudah ditarik
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-[#475569]">
                Konten yang ditarik editor tidak ditampilkan sebagai insight
                aktif. Insight terbaru akan muncul di sini setelah terbit.
              </p>
            </div>
          ) : (
            <article>
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-[#475569]">
                <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 font-semibold text-teal-800">
                  Terbit · Ditinjau
                </span>
                <span className="tabular-nums">
                  Diterbitkan {formatDateIdShort(activeBrief.publishedAt)}
                </span>
                <span>· {activeBrief.reviewerLabel}</span>
              </div>

              <h3 className="font-heading text-xl font-bold text-[#0F172A]">
                {activeBrief.title}
              </h3>

              <div className="mt-4 space-y-4 text-sm leading-relaxed text-[#0F172A]">
                <div className="border-l-4 border-[#0D9488] pl-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#0D9488]">
                    1 · Ringkasan dampak
                  </p>
                  <p className="mt-1">{activeBrief.impactSummary}</p>
                </div>
                <div className="border-l-4 border-[#80CBC4] pl-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#0D9488]">
                    2 · Konteks historis
                  </p>
                  <p className="mt-1">
                    {activeBrief.historicalContext}{" "}
                    <button
                      type="button"
                      onClick={onJumpToPerf}
                      className="inline-flex min-h-12 items-center font-semibold text-[#0D9488] underline"
                    >
                      Buka Kinerja & Risiko
                    </button>
                  </p>
                </div>
                <div className="border-l-4 border-[#F59E0B] pl-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                    3 · Catatan risiko
                  </p>
                  <p className="mt-1">{activeBrief.riskNote}</p>
                </div>
              </div>

              <p className="mt-4 text-xs text-[#475569]">
                Sumber: {activeBrief.sourceLabel} · Disclosure:{" "}
                {activeBrief.disclosureLabel}
              </p>
            </article>
          )}
        </div>
      )}

      {subTab === "radar" && (
        <div className="mt-4">
          <p className="mb-3 text-sm text-[#475569]">
            Ringkasan bulanan perubahan FFS dan informasi biaya/promo APERD yang
            telah diverifikasi.{" "}
            <strong className="text-[#0F172A]">
              Tidak memengaruhi urutan produk.
            </strong>
          </p>
          <div className="space-y-3">
            {monthlyRadar.map((item) => (
              <div
                key={item.id}
                className="flex gap-3 rounded-xl border border-[#E2E8F0] p-3.5"
              >
                {item.category === "PERUBAHAN_FFS" ? (
                  <GitCompare
                    strokeWidth={2}
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]"
                  />
                ) : (
                  <BadgePercent
                    strokeWidth={2}
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]"
                  />
                )}
                <div className="flex-1 text-sm">
                  <p className="text-[11px] font-semibold uppercase text-[#475569]">
                    {item.categoryLabel}
                  </p>
                  <p className="font-medium text-[#0F172A]">{item.title}</p>
                  <p className="tabular-nums mt-0.5 text-xs text-[#475569]">
                    {formatDateIdShort(item.verifiedDate)} · {item.sourceLabel}
                  </p>
                  {item.relatedProductId && (
                    <button
                      type="button"
                      onClick={() => onJumpToTracking(item.relatedProductId!)}
                      className="mt-1 inline-flex min-h-12 items-center text-xs font-semibold text-[#0D9488] underline"
                    >
                      Lihat di Pelacakan FFS
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === "horizon" && (
        <div className="mt-4">
          <p className="mb-3 text-sm text-[#475569]">
            Refleksi singkat untuk meninjau kembali jangka waktu tujuan dan
            pemahaman risiko Anda. Tidak ada jawaban &ldquo;benar&rdquo;, dan
            ini bukan instruksi transaksi.
          </p>

          <div>
            <label
              htmlFor="hz-select"
              className="mb-1 block text-[13px] font-semibold text-[#0F172A]"
            >
              Kapan dana ini kemungkinan dibutuhkan?
            </label>
            <select
              id="hz-select"
              value={horizonChoice}
              onChange={(e) =>
                onChangeHorizonChoice(
                  e.target.value as
                    | ""
                    | "UNDER_1Y"
                    | "1_TO_3Y"
                    | "3_TO_5Y"
                    | "OVER_5Y"
                )
              }
              className="min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
            >
              <option value="">Pilih horizon tujuan</option>
              <option value="UNDER_1Y">Kurang dari 1 tahun</option>
              <option value="1_TO_3Y">1–3 tahun</option>
              <option value="3_TO_5Y">3–5 tahun</option>
              <option value="OVER_5Y">Lebih dari 5 tahun</option>
            </select>
          </div>

          <div className="mt-4 space-y-1">
            {[
              "Saya memahami nilai reksa dana dapat naik maupun turun",
              "Saya memahami kinerja masa lalu tidak menjamin kinerja masa depan",
              "Dana ini bukan dana darurat utama saya",
            ].map((text, idx) => (
              <label
                key={text}
                className="flex min-h-[48px] cursor-pointer items-center gap-3 text-sm text-[#0F172A]"
              >
                <input
                  type="checkbox"
                  checked={horizonChecks[idx as 0 | 1 | 2]}
                  onChange={() => onToggleHorizonCheck(idx as 0 | 1 | 2)}
                  className="h-5 w-5 accent-[#0D9488]"
                />
                <span>{text}</span>
              </label>
            ))}
          </div>

          {reflection && (
            <div className="mt-4">
              <AnalysisAlertBox
                title={`Bahan refleksi (${reflection.label})`}
                message={reflection.guidance}
                tone="teal"
              />
            </div>
          )}
        </div>
      )}

      <ComplianceDisclaimerStrip />
    </section>
  );
}

/* ========================= RIWAYAT RUN ========================= */

export function RunHistoryPanel({ runs }: { runs: RunHistoryItemDTO[] }) {
  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
      <h2 className="font-heading text-xl font-bold text-[#0F172A]">
        Riwayat Run
      </h2>
      <p className="mt-1 text-sm text-[#475569]">
        Catatan run analisis dan simulasi yang tersimpan (immutable). Setiap
        perubahan parameter atau formula menghasilkan run baru.
      </p>

      {runs.length === 0 ? (
        <div
          className="mt-5 rounded-xl border border-[#E2E8F0] p-8 text-center"
          style={{
            backgroundImage: "radial-gradient(#CBD5E1 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        >
          <History strokeWidth={2} className="mx-auto mb-2 h-8 w-8 text-[#475569]" />
          <h3 className="font-heading text-base font-bold text-[#0F172A]">
            Belum ada run tersimpan
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-[#475569]">
            Jalankan Kinerja & Risiko, Perbandingan FFS, Pelacakan FFS, DCA
            Simulator, atau Sonar Guard untuk menyimpan jejak perhitungan yang
            dapat direproduksi.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {runs.map((run) => (
            <div
              key={run.id}
              className="rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0F172A] border border-[#E2E8F0]">
                    {run.toolLabel}
                  </span>
                  <AnalysisStatusBadge status={run.status} />
                  {run.isIllustrativeDemo && (
                    <DemoTagBadge
                      label={
                        run.kind === "SONAR"
                          ? "HIPOTETIS"
                          : run.environment === "DEMO"
                            ? "DEMO"
                            : "ILUSTRATIF"
                      }
                    />
                  )}
                </div>
                <span className="tabular-nums text-[11px] text-[#475569]">
                  {formatDateIdShort(run.createdAt)} · {run.formulaVersion}
                </span>
              </div>
              <p className="mt-2 text-sm font-semibold text-[#0F172A]">
                {run.title}
              </p>
              <p className="tabular-nums mt-0.5 text-xs text-[#475569]">
                {run.summary}
              </p>
              <p className="tabular-nums mt-1.5 text-[11px] text-[#475569]">
                Fingerprint: {run.inputFingerprint} · Lingkungan {run.environment === "DEMO" ? "Demo" : run.environment}
              </p>
            </div>
          ))}
        </div>
      )}

      <ComplianceDisclaimerStrip />
    </section>
  );
}
