"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  FlaskConical,
  Info,
  LayoutGrid,
  ShieldCheck,
  SlidersHorizontal,
  Table2,
  UserRoundCheck,
} from "lucide-react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import { useAuthStatus } from "@/shared/lib/use-auth-status";
import type {
  ComparisonProviderRowDTO,
  ComparisonSortCode,
  MultiAperdComparisonDTO,
} from "../types/comparison";
import {
  buildPrototypeComparisonDTO,
  PROTOTYPE_SCENARIO_LABELS,
  type PrototypeScenarioKey,
} from "../lib/mock-scenarios";
import { ComparisonTable } from "../components/comparison-table";
import { ComparisonCards } from "../components/comparison-cards";
import { HandoffSummaryModal } from "../components/handoff-summary-modal";
import {
  ComparisonErrorState,
  ComparisonLegendAndUnmapped,
  ComparisonProductNotFoundState,
  ComparisonSkeleton,
} from "../components/comparison-states";

type FilterKey =
  | "ALL"
  | "AVAILABLE"
  | "PENDING_VERIFICATION"
  | "OUTDATED_NEEDS_UPDATE"
  | "NOT_AVAILABLE";

const FILTER_OPTIONS: Array<{ key: FilterKey; label: string }> = [
  { key: "ALL", label: "Semua" },
  { key: "AVAILABLE", label: "Tersedia" },
  { key: "PENDING_VERIFICATION", label: "Menunggu Verifikasi" },
  { key: "OUTDATED_NEEDS_UPDATE", label: "Kedaluwarsa" },
  { key: "NOT_AVAILABLE", label: "Tidak tersedia" },
];

export function MultiAperdComparisonPage({
  productId,
  backHref,
}: {
  productId: string;
  backHref?: string;
}) {
  const router = useRouter();
  const isAuthenticated = useAuthStatus();

  const [prototypeMode, setPrototypeMode] = useState(false);
  const [protoScenario, setProtoScenario] =
    useState<PrototypeScenarioKey>("normal");
  const [protoIsRegistered, setProtoIsRegistered] = useState(true);

  const [statusFilter, setStatusFilter] = useState<FilterKey>("ALL");
  const [sortCode, setSortCode] =
    useState<ComparisonSortCode>("APERD_NAME_ASC");
  const [showSourceDetail, setShowSourceDetail] = useState(false);
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [showMethodology, setShowMethodology] = useState(false);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [runtimeData, setRuntimeData] =
    useState<MultiAperdComparisonDTO | null>(null);

  const [modalProvider, setModalProvider] =
    useState<ComparisonProviderRowDTO | null>(null);
  const [checkingEligibility, setCheckingEligibility] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 4000);
  }, []);

  const fetchRuntimeComparison = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    setNotFound(false);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== "ALL") qs.set("status", statusFilter);
      qs.set("sort", sortCode);

      const res = await fetch(
        `/api/multi-aperd-comparison/${encodeURIComponent(productId)}?${qs.toString()}`,
        { cache: "no-store" }
      );
      const json = (await res.json()) as {
        data?: MultiAperdComparisonDTO;
        error?: { code?: string; message?: string };
      };
      if (res.status === 404 || json.error?.code === "PRODUCT_NOT_FOUND") {
        setRuntimeData(null);
        setNotFound(true);
        return;
      }
      if (!res.ok || !json.data) {
        setRuntimeData(null);
        setErrorMsg(
          json.error?.message ??
            "Data perbandingan belum dapat dimuat. Kami tidak menampilkan data lama sebagai data terkini."
        );
        return;
      }
      setRuntimeData(json.data);
    } catch {
      setRuntimeData(null);
      setErrorMsg(
        "Data perbandingan belum dapat dimuat. Kami tidak menampilkan data lama sebagai data terkini."
      );
    } finally {
      setLoading(false);
    }
  }, [productId, statusFilter, sortCode]);

  useEffect(() => {
    if (prototypeMode) {
      setLoading(protoScenario === "load");
      setErrorMsg(null);
      setNotFound(false);
      return;
    }
    void fetchRuntimeComparison();
  }, [prototypeMode, protoScenario, statusFilter, sortCode, fetchRuntimeComparison]);

  const effectiveData: MultiAperdComparisonDTO | null = useMemo(() => {
    if (!prototypeMode) return runtimeData;
    if (
      protoScenario === "down" ||
      protoScenario === "unpub" ||
      protoScenario === "load"
    ) {
      return null;
    }
    return buildPrototypeComparisonDTO({
      scenario: protoScenario,
      statusFilter,
      sortCode,
    });
  }, [prototypeMode, runtimeData, protoScenario, statusFilter, sortCode]);

  const isUserLoggedIn = prototypeMode ? protoIsRegistered : isAuthenticated;
  const detailBackHref = backHref || `/katalog/${encodeURIComponent(productId)}`;

  const handleConfirmProceed = async (provider: ComparisonProviderRowDTO) => {
    const qs = new URLSearchParams({
      aperdId: provider.aperdId,
      source: "MULTI_APERD_COMPARISON",
    });
    if (provider.mappingId) qs.set("mappingId", provider.mappingId);
    if (provider.termsVersionId) qs.set("termsVersionId", provider.termsVersionId);

    if (prototypeMode) {
      setModalProvider(null);
      router.push(
        `/katalog/${encodeURIComponent(productId)}/lanjut?${qs.toString()}`
      );
      return;
    }

    setCheckingEligibility(true);
    try {
      const checkQs = new URLSearchParams({ aperdId: provider.aperdId });
      if (provider.mappingId) checkQs.set("mappingId", provider.mappingId);
      if (provider.termsVersionId)
        checkQs.set("termsVersionId", provider.termsVersionId);

      const res = await fetch(
        `/api/multi-aperd-comparison/${encodeURIComponent(productId)}/eligibility?${checkQs.toString()}`,
        { cache: "no-store" }
      );
      const json = (await res.json()) as {
        data?: { eligible: boolean; handoffNotice: string; aperdName: string };
      };
      setModalProvider(null);
      if (!res.ok || !json.data?.eligible) {
        showToast(
          "Status ketersediaan atau ketentuan berubah; penerusan dibatalkan dan data dimuat ulang."
        );
        void fetchRuntimeComparison();
        return;
      }
      router.push(
        `/katalog/${encodeURIComponent(productId)}/lanjut?${qs.toString()}`
      );
    } catch {
      setModalProvider(null);
      showToast("Gagal memeriksa kelayakan handoff saat ini. Coba lagi.");
    } finally {
      setCheckingEligibility(false);
    }
  };

  const handleRetry = () => {
    if (prototypeMode) {
      setProtoScenario("normal");
      showToast("Data dimuat ulang (simulasi).");
      return;
    }
    void fetchRuntimeComparison();
  };

  const showError = prototypeMode ? protoScenario === "down" : Boolean(errorMsg);
  const showNotFound = prototypeMode ? protoScenario === "unpub" : notFound;

  return (
    <div className="min-h-screen bg-[#F9FAFB] font-sans text-[#0F172A]">
      {/* Banner DEMO permanen */}
      <div className="flex items-center justify-center gap-2 bg-[#FEF3C7] px-3 py-1.5 text-center text-xs font-semibold text-[#92400E]">
        <FlaskConical
          className="h-4 w-4 shrink-0"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span>
          DATA DEMO / SIMULASI — nama APERD, ketentuan, dan sumber di halaman ini
          bersifat simulasi sebelum kerja sama mitra aktif.
        </span>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
          <BrandLogo />
          <nav
            aria-label="Navigasi utama"
            className="ml-4 hidden items-center gap-1 text-sm font-semibold text-[#475569] md:flex"
          >
            <Link
              href="/foundation"
              className="inline-flex min-h-[48px] items-center rounded-xl px-3.5 hover:bg-[#F1F5F9]"
            >
              Belajar
            </Link>
            <Link
              href="/katalog"
              className="inline-flex min-h-[48px] items-center rounded-xl bg-[#0F172A] px-3.5 text-white"
            >
              Katalog Produk
            </Link>
            <Link
              href="/ffs-lab"
              className="inline-flex min-h-[48px] items-center rounded-xl px-3.5 hover:bg-[#F1F5F9]"
            >
              FFS Lab
            </Link>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {isUserLoggedIn ? (
              <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#0D9488]/10 px-3 py-1 text-xs font-semibold text-[#0D9488]">
                <UserRoundCheck
                  className="h-3.5 w-3.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>Terdaftar</span>
              </span>
            ) : (
              <>
                <Link
                  href="/masuk"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
                >
                  Masuk
                </Link>
                <Link
                  href="/daftar"
                  className="hidden min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0F766E] sm:inline-flex"
                >
                  Daftar Gratis
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6" aria-live="polite">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-[#475569]"
        >
          <Link href="/katalog" className="font-medium hover:text-[#0D9488]">
            Katalog Produk
          </Link>
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          <Link
            href={detailBackHref}
            className="font-medium hover:text-[#0D9488]"
          >
            Detail Produk
          </Link>
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          <span className="font-semibold text-[#0F172A]">Bandingkan APERD</span>
        </nav>

        {/* Kepala Produk */}
        <section className="mt-3 rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-heading text-xs font-bold uppercase tracking-wider text-[#0D9488]">
                Bandingkan ketersediaan APERD
              </p>
              <h1 className="mt-1 font-heading text-2xl font-bold leading-tight text-[#0F172A] md:text-3xl">
                {effectiveData
                  ? effectiveData.productContext.productName
                  : "Perbandingan Multi-APERD"}
              </h1>
              {effectiveData ? (
                <p className="mt-1.5 text-sm text-[#475569]">
                  {effectiveData.productContext.categoryLabel} · MI:{" "}
                  {effectiveData.productContext.investmentManagerName}
                  {effectiveData.productContext.externalProductCode
                    ? ` · ${effectiveData.productContext.externalProductCode}`
                    : ""}
                </p>
              ) : (
                <p className="mt-1.5 text-sm text-[#475569]">
                  Satu produk yang sama, beberapa APERD — ditampilkan apa adanya
                  tanpa skor atau label &ldquo;terbaik&rdquo;.
                </p>
              )}
            </div>
            <Link
              href={detailBackHref}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F1F5F9]"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Kembali ke Detail</span>
            </Link>
          </div>
        </section>

        {/* Disclosure netralitas + metodologi */}
        <section className="mt-4 rounded-2xl border border-[#0D9488]/30 bg-[#F0FDFA] p-4 text-sm">
          <div className="flex items-start gap-3">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[#0F172A]">
                <strong className="font-semibold">
                  Informasi, bukan rekomendasi.
                </strong>{" "}
                Satu produk yang sama, beberapa APERD. Kami menampilkan ketentuan
                layanan tiap APERD apa adanya — tanpa skor, tanpa label
                &ldquo;terbaik&rdquo;. Registrasi, KYC, dan transaksi dilakukan di
                APERD, bukan di OrcaPedia.
              </p>
              <button
                type="button"
                aria-expanded={showMethodology}
                onClick={() => setShowMethodology((v) => !v)}
                className="mt-1 inline-flex min-h-[48px] items-center text-xs font-semibold text-[#0D9488] underline underline-offset-4 hover:text-[#0F766E]"
              >
                {showMethodology
                  ? "Tutup cara kami membandingkan"
                  : "Cara kami membandingkan"}
              </button>
            </div>
          </div>

          {showMethodology ? (
            <ul className="mt-2 list-disc space-y-1.5 border-t border-[#0D9488]/20 pl-9 pt-3 text-xs leading-relaxed text-[#334155]">
              {(effectiveData?.methodologyPoints ?? [
                "Daftar APERD dan status berasal dari data pemetaan yang diverifikasi; kami tidak menebak ketersediaan.",
                "Urutan awal A–Z. Komisi, referral, atau sponsor tidak memengaruhi urutan atau tampilan.",
                "Angka hanya diurutkan bila jenis biaya, satuan, mata uang, dasar hitung, dan periodenya setara.",
                'Nilai kosong ditulis "Belum disediakan", tidak pernah diganti Rp0 atau perkiraan.',
                "Setiap kelompok data punya tanggal dan sumbernya sendiri.",
              ]).map((pt) => (
                <li key={pt}>{pt}</li>
              ))}
            </ul>
          ) : null}
        </section>

        {/* Panel Kontrol Prototipe (default: Runtime Database) */}
        <details className="mt-4 rounded-2xl border border-dashed border-[#F59E0B] bg-white p-4">
          <summary className="flex min-h-[48px] cursor-pointer list-none items-center gap-2 text-sm font-semibold text-[#92400E]">
            <SlidersHorizontal
              className="h-4 w-4 shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>Kontrol prototipe (DEMO / SIMULASI — default Runtime Database)</span>
          </summary>
          <div className="mt-3 flex flex-wrap items-end gap-4 border-t border-[#E2E8F0] pt-3 text-sm">
            <label className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 font-medium text-[#0F172A]">
              <input
                type="checkbox"
                checked={prototypeMode}
                onChange={(e) => {
                  setPrototypeMode(e.target.checked);
                  setStatusFilter("ALL");
                  setSortCode("APERD_NAME_ASC");
                }}
                className="h-4 w-4 accent-[#0D9488]"
              />
              <span>Aktifkan skenario simulasi MO-28</span>
            </label>

            {prototypeMode ? (
              <>
                <label className="flex flex-col gap-1 text-xs text-[#475569]">
                  <span>Skenario</span>
                  <select
                    value={protoScenario}
                    onChange={(e) => {
                      setProtoScenario(e.target.value as PrototypeScenarioKey);
                      setStatusFilter("ALL");
                    }}
                    className="min-h-[48px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A]"
                  >
                    {(
                      Object.entries(PROTOTYPE_SCENARIO_LABELS) as Array<
                        [PrototypeScenarioKey, string]
                      >
                    ).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs text-[#475569]">
                  <span>Status pengguna</span>
                  <select
                    value={protoIsRegistered ? "1" : "0"}
                    onChange={(e) =>
                      setProtoIsRegistered(e.target.value === "1")
                    }
                    className="min-h-[48px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A]"
                  >
                    <option value="1">Registered User</option>
                    <option value="0">Visitor</option>
                  </select>
                </label>
              </>
            ) : null}
          </div>
        </details>

        {/* Body */}
        <div className="mt-4">
          {loading ? (
            <ComparisonSkeleton />
          ) : showNotFound ? (
            <ComparisonProductNotFoundState backHref="/katalog" />
          ) : showError ? (
            <ComparisonErrorState message={errorMsg} onRetry={handleRetry} />
          ) : effectiveData ? (
            <>
              {/* Toolbar Filter, Sort, Detail Sumber, View Toggle */}
              <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                <div
                  role="group"
                  aria-label="Filter status ketersediaan APERD"
                  className="flex gap-2 overflow-x-auto pb-1"
                >
                  {FILTER_OPTIONS.map((f) => {
                    const count =
                      f.key === "ALL"
                        ? effectiveData.counts.total
                        : effectiveData.counts[f.key];
                    const active = statusFilter === f.key;
                    return (
                      <button
                        key={f.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setStatusFilter(f.key)}
                        className={`inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition ${
                          active
                            ? "border-[#0F172A] bg-[#0F172A] text-white"
                            : "border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F8FAFC]"
                        }`}
                      >
                        <span>{f.label}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                            active
                              ? "bg-white/20 text-white"
                              : "bg-[#F1F5F9] text-[#0F172A]"
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[#E2E8F0] pt-3">
                  <label className="flex flex-1 flex-wrap items-center gap-2 text-xs text-[#475569] sm:flex-none">
                    <span className="font-semibold text-[#0F172A]">Urutkan</span>
                    <select
                      value={sortCode}
                      onChange={(e) =>
                        setSortCode(e.target.value as ComparisonSortCode)
                      }
                      className="min-h-[48px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] sm:w-auto sm:min-w-[280px]"
                    >
                      {effectiveData.comparability.sortOptions.map((opt) => (
                        <option
                          key={opt.code}
                          value={opt.code}
                          disabled={!opt.isComparable}
                        >
                          {opt.label}
                          {!opt.isComparable ? " (tidak setara)" : ""}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-sm font-medium text-[#0F172A]">
                    <input
                      type="checkbox"
                      checked={showSourceDetail}
                      onChange={(e) => setShowSourceDetail(e.target.checked)}
                      className="h-4 w-4 accent-[#0D9488]"
                    />
                    <span>Detail sumber</span>
                  </label>

                  <div
                    role="group"
                    aria-label="Mode tampilan"
                    className="ml-auto hidden items-center rounded-xl border border-[#CBD5E1] bg-white p-1 md:inline-flex"
                  >
                    <button
                      type="button"
                      aria-pressed={viewMode === "table"}
                      onClick={() => setViewMode("table")}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
                        viewMode === "table"
                          ? "bg-[#0F172A] text-white"
                          : "text-[#475569] hover:bg-[#F1F5F9]"
                      }`}
                    >
                      <Table2
                        className="h-4 w-4"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>Tabel</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={viewMode === "cards"}
                      onClick={() => setViewMode("cards")}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
                        viewMode === "cards"
                          ? "bg-[#0F172A] text-white"
                          : "text-[#475569] hover:bg-[#F1F5F9]"
                      }`}
                    >
                      <LayoutGrid
                        className="h-4 w-4"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>Kartu</span>
                    </button>
                  </div>
                </div>

                <p className="mt-2.5 text-xs text-[#475569]">
                  {effectiveData.comparability.activeSortNotice}
                </p>

                {/* Banner penolakan / ketidaksetaraan biaya */}
                {effectiveData.comparability.feeSubscription.message &&
                (effectiveData.comparability.feeSubscription.mixedUnits ||
                  effectiveData.comparability.feeSubscription.mixedCurrencies ||
                  effectiveData.comparability.feeSubscription.mixedBases) ? (
                  <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/60 bg-[#FFFBEB] p-3 text-xs leading-relaxed text-[#92400E]">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>
                      {effectiveData.comparability.feeSubscription.message}
                    </span>
                  </div>
                ) : null}

                {effectiveData.comparability.activeSortWarning ? (
                  <div className="mt-2 flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/60 bg-[#FFFBEB] p-3 text-xs leading-relaxed text-[#92400E]">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>
                      Urutan dikembalikan ke A–Z (netral):{" "}
                      {effectiveData.comparability.activeSortWarning}
                    </span>
                  </div>
                ) : null}
              </section>

              {/* Banner gangguan parsial */}
              {effectiveData.meta.partialFailure ? (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/60 bg-[#FFFBEB] p-3.5 text-sm text-[#92400E]">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>
                    Sebagian data APERD gagal dimuat sementara. Data APERD lain
                    tetap ditampilkan dan APERD yang gagal{" "}
                    <strong>tidak</strong> dilabeli sebagai &ldquo;Tidak
                    tersedia&rdquo;.
                  </span>
                </div>
              ) : null}

              {/* Info hanya satu APERD */}
              {effectiveData.counts.total === 1 ? (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#CBD5E1] bg-white p-3.5 text-sm text-[#475569]">
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>
                    Baru satu APERD yang memiliki data pemetaan untuk produk ini.
                  </span>
                </div>
              ) : null}

              {/* Hasil perbandingan */}
              <div className="mt-4">
                {effectiveData.counts.total === 0 ? (
                  <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center">
                    <Info
                      className="mx-auto h-9 w-9 text-[#F59E0B]"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <h2 className="mt-3 font-heading text-lg font-bold text-[#0F172A]">
                      Belum ada data pemetaan APERD untuk produk ini
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-sm text-[#475569]">
                      Belum ada data pemetaan. Ini bukan berarti produk tidak
                      tersedia di seluruh APERD.
                    </p>
                  </div>
                ) : effectiveData.providers.length === 0 ? (
                  <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#475569]">
                    Tidak ada APERD dengan status ini.{" "}
                    <button
                      type="button"
                      onClick={() => setStatusFilter("ALL")}
                      className="min-h-[48px] font-semibold text-[#0D9488] underline underline-offset-4"
                    >
                      Tampilkan semua
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Mobile selalu Kartu; Desktop sesuai toggle */}
                    <div className="md:hidden">
                      <ComparisonCards
                        providers={effectiveData.providers}
                        showSourceDetail={showSourceDetail}
                        onSelectProceed={setModalProvider}
                        onRetryPartial={handleRetry}
                      />
                    </div>
                    <div className="hidden md:block">
                      {viewMode === "table" ? (
                        <ComparisonTable
                          providers={effectiveData.providers}
                          showSourceDetail={showSourceDetail}
                          onSelectProceed={setModalProvider}
                          onRetryPartial={handleRetry}
                        />
                      ) : (
                        <ComparisonCards
                          providers={effectiveData.providers}
                          showSourceDetail={showSourceDetail}
                          onSelectProceed={setModalProvider}
                          onRetryPartial={handleRetry}
                        />
                      )}
                    </div>
                  </>
                )}
              </div>

              <ComparisonLegendAndUnmapped
                unmappedProviders={effectiveData.unmappedProviders}
              />
            </>
          ) : null}
        </div>
      </main>

      {/* Footer Kepatuhan */}
      <footer className="mt-10 bg-[#0F172A] text-[#CBD5E1]">
        <div className="mx-auto grid max-w-6xl items-start gap-6 px-4 py-8 md:grid-cols-[auto_1fr]">
          <BrandLogo reverse />
          <p className="text-xs leading-relaxed">
            OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana.
            OrcaPedia{" "}
            <strong className="font-semibold text-white">
              tidak menghimpun dana masyarakat
            </strong>
            , bukan APERD atau Manajer Investasi, dan bukan penjual efek.
            Registrasi, KYC, pembukaan rekening, dan transaksi dilakukan di
            APERD. Perbandingan ini bersifat informasional dan bukan rekomendasi
            investasi. Kinerja masa lalu tidak menjamin kinerja masa depan.
          </p>
        </div>
      </footer>

      <HandoffSummaryModal
        productName={
          effectiveData?.productContext.productName ?? "Produk Reksa Dana"
        }
        provider={modalProvider}
        checking={checkingEligibility}
        onClose={() => setModalProvider(null)}
        onConfirm={(p) => void handleConfirmProceed(p)}
      />

      {toast ? (
        <div
          aria-live="polite"
          className="fixed bottom-4 left-1/2 z-[70] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-xl bg-[#0F172A] px-4 py-3 text-center text-sm text-white shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
