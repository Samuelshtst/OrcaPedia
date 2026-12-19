"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight, SearchX, UserCheck } from "lucide-react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import type {
  DetailAperdItemDTO,
  DetailDocumentItemDTO,
  DetailPerformancePeriodKey,
  ProductDetailResponseDTO,
  ResolvedProductDocumentDTO,
} from "../types/product-detail";
import {
  PROTOTYPE_SCENARIO_OPTIONS,
  buildPrototypeScenario,
  type PrototypeScenarioId,
} from "../lib/mock-scenarios";
import {
  CategoryBadge,
  DataModeBadge,
  DataStatusBanner,
  formatDetailDate,
} from "../components/detail-badges";
import {
  AllocationBar,
  DetailSkeleton,
  DocumentList,
  HoldingsList,
  MetricTile,
  PartialErrorCard,
  PerformancePanel,
  ProvenanceTable,
} from "../components/detail-sections";
import {
  AperdAvailabilityCard,
  FfsLabCtaCard,
  StickyMobileCta,
} from "../components/aperd-sidebar";
import {
  AperdHandoffModal,
  DocumentPreviewModal,
} from "../components/handoff-modal";

const SECTION_TABS = [
  { id: "ringkasan", label: "Ringkasan" },
  { id: "ffs", label: "FFS" },
  { id: "kinerja", label: "Kinerja" },
  { id: "dokumen", label: "Dokumen" },
  { id: "aperd", label: "APERD" },
  { id: "sumber", label: "Sumber" },
] as const;

type SectionId = (typeof SECTION_TABS)[number]["id"];

interface AuthUserSummary {
  fullName: string;
  role: string;
}

export function ProductDetailPage({ productId }: { productId: string }) {
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [returnQuery, setReturnQuery] = useState<string>("");

  // Sumber data: "db" (endpoint real PB-25) atau mode kontrol prototipe MO-25
  const [sourceMode, setSourceMode] = useState<"db" | PrototypeScenarioId>("db");
  const [dbDetail, setDbDetail] = useState<ProductDetailResponseDTO | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [notFoundMessage, setNotFoundMessage] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<string | null>(null);

  // Simulasi prototipe (partial failure & not found)
  const [simFailPerf, setSimFailPerf] = useState<boolean>(false);
  const [simFailAperd, setSimFailAperd] = useState<boolean>(false);
  const [simNotFound, setSimNotFound] = useState<boolean>(false);

  // Interactive UI state
  const [activeSection, setActiveSection] = useState<SectionId>("ringkasan");
  const [selectedPeriod, setSelectedPeriod] =
    useState<DetailPerformancePeriodKey>("1T");
  const [handoffAperd, setHandoffAperd] = useState<DetailAperdItemDTO | null>(
    null
  );
  const [docModalOpen, setDocModalOpen] = useState<boolean>(false);
  const [docLoading, setDocLoading] = useState<boolean>(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [resolvedDoc, setResolvedDoc] =
    useState<ResolvedProductDocumentDTO | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4000);
  }, []);

  // Baca filter returnTo dari query URL agar "Kembali ke katalog" mempertahankan filter (AC-07)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const back = sp.get("back");
    if (back && back.startsWith("?")) {
      setReturnQuery(back);
    } else if (back) {
      setReturnQuery(`?${back}`);
    }
  }, []);

  // Cek sesi login (non-blocking; detail tetap publik read-only untuk Visitor)
  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active) return;
        if (json?.authenticated && json?.user) {
          setAuthUser({
            fullName: json.user.fullName,
            role: json.user.role,
          });
        } else {
          setAuthUser(null);
        }
      })
      .catch(() => {
        if (active) setAuthUser(null);
      });
    return () => {
      active = false;
    };
  }, []);

  // Ambil data detail dari API PB-25
  const fetchDbDetail = useCallback(async () => {
    setLoading(true);
    setNotFoundMessage(null);
    setFatalError(null);
    try {
      const res = await fetch(
        `/api/product-detail/${encodeURIComponent(productId)}`
      );
      const json = (await res.json().catch(() => ({}))) as {
        data?: ProductDetailResponseDTO;
        error?: { code?: string; message?: string };
      };
      if (res.status === 404 || res.status === 410 || res.status === 400) {
        setDbDetail(null);
        setNotFoundMessage(
          json.error?.message ||
            "Produk ini tidak tersedia atau sudah tidak ditampilkan. Kami tidak menampilkan produk lain yang mirip."
        );
        return;
      }
      if (!res.ok || !json.data) {
        throw new Error(
          json.error?.message || "Detail produk belum dapat dimuat saat ini."
        );
      }
      setDbDetail(json.data);
    } catch (err) {
      setDbDetail(null);
      setFatalError(
        err instanceof Error
          ? err.message
          : "Detail produk belum dapat dimuat saat ini."
      );
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    if (sourceMode === "db") {
      fetchDbDetail();
    } else {
      setLoading(false);
      setNotFoundMessage(null);
      setFatalError(null);
    }
  }, [sourceMode, fetchDbDetail]);

  // Compose active detail payload (dengan dukungan simulasi partial error MO-25)
  const detail = useMemo<ProductDetailResponseDTO | null>(() => {
    const base =
      sourceMode === "db" ? dbDetail : buildPrototypeScenario(sourceMode);
    if (!base) return null;

    if (!simFailPerf && !simFailAperd) return base;

    return {
      ...base,
      partial: true,
      performance: simFailPerf
        ? {
            ...base.performance,
            sectionStatus: "ERROR",
            freshnessStatus: "ERROR",
            errorMessage:
              "Layanan kinerja historis (PB-23) sedang tidak dapat dihubungi.",
          }
        : base.performance,
      aperdAvailability: simFailAperd
        ? {
            ...base.aperdAvailability,
            sectionStatus: "ERROR",
            errorMessage:
              "Layanan ketersediaan APERD (PB-27) sedang tidak dapat dihubungi.",
          }
        : base.aperdAvailability,
      sourceMetadata: base.sourceMetadata.map((row) => {
        if (simFailPerf && row.groupKey === "performance") {
          return {
            ...row,
            freshnessStatus: "ERROR",
            statusLabel: "Gagal dimuat",
          };
        }
        if (simFailAperd && row.groupKey === "aperd") {
          return {
            ...row,
            freshnessStatus: "ERROR",
            statusLabel: "Gagal dimuat",
          };
        }
        return row;
      }),
    };
  }, [sourceMode, dbDetail, simFailPerf, simFailAperd]);

  // Pilih periode default yang tersedia saat data berganti
  useEffect(() => {
    if (!detail || detail.performance.sectionStatus !== "OK") return;
    const currentOk = detail.performance.periods.some(
      (p) =>
        p.periodKey === selectedPeriod && p.calculationStatus === "CALCULATED"
    );
    if (!currentOk) {
      const firstOk = detail.performance.periods.find(
        (p) => p.calculationStatus === "CALCULATED"
      );
      if (firstOk) setSelectedPeriod(firstOk.periodKey);
    }
  }, [detail, selectedPeriod]);

  // Scroll-spy untuk sticky section tabs
  useEffect(() => {
    if (!detail) return;
    const onScroll = () => {
      const threshold = 160;
      let current: SectionId = "ringkasan";
      for (const tab of SECTION_TABS) {
        const el = document.getElementById(tab.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= threshold) {
            current = tab.id;
          }
        }
      }
      setActiveSection(current);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [detail]);

  const handleOpenDocument = async (doc: DetailDocumentItemDTO) => {
    setDocModalOpen(true);
    setDocError(null);
    setResolvedDoc(null);

    if (sourceMode !== "db") {
      setDocLoading(false);
      setResolvedDoc({
        documentId: doc.id,
        productId: detail?.productIdentity.id ?? productId,
        title: doc.title,
        sourceName: doc.sourceName,
        resolvedUrl: "https://simulasi.orcapedia.id/ffs/dokumen-simulasi.pdf",
        mimeType: "application/pdf",
        expiresAt: new Date(Date.now() + 300_000).toISOString(),
        ttlSeconds: 300,
        notice:
          "Mode simulasi: pada lingkungan produksi, dokumen dibuka melalui tautan aman berumur pendek dari PB-22.",
      });
      return;
    }

    setDocLoading(true);
    try {
      const res = await fetch(
        `/api/product-detail/${encodeURIComponent(
          productId
        )}/documents/${encodeURIComponent(doc.id)}/resolve`
      );
      const json = (await res.json().catch(() => ({}))) as {
        data?: ResolvedProductDocumentDTO;
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setDocError(
          json.error?.message ||
            "Dokumen belum dapat dibuka saat ini. Silakan coba lagi sebentar."
        );
        return;
      }
      setResolvedDoc(json.data);
    } catch {
      setDocError("Gagal menghubungi resolver dokumen FFS saat ini.");
    } finally {
      setDocLoading(false);
    }
  };

  const handleConfirmHandoff = (aperd: DetailAperdItemDTO) => {
    setHandoffAperd(null);
    showToast(
      `Simulasi handoff: Anda diarahkan ke ${aperd.aperdName} melalui mekanisme referral resmi (PB-29).`
    );
  };

  const handleCompareAperd = () => {
    showToast(
      "Alur Perbandingan Multi-APERD akan diteruskan ke modul PB-28 setelah pemetaan APERD aktif."
    );
  };

  const backToCatalogueHref = `/katalog${returnQuery}`;
  const isAuthenticated = Boolean(authUser);
  const firstVerifiedAperd =
    detail?.aperdAvailability.sectionStatus === "OK"
      ? detail.aperdAvailability.items.find(
          (a) => a.status === "AVAILABLE" && a.handoffEligible
        ) ?? null
      : null;

  const hasConflict = Boolean(
    detail &&
      (detail.detailMetadata.bankCustodian.status === "CONFLICT" ||
        detail.detailMetadata.productRiskLabel.status === "CONFLICT")
  );

  return (
    <div className="min-h-screen bg-[#F9FAFB] pb-24 text-[#0F172A] lg:pb-0">
      {/* Header Navigasi */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <BrandLogo />

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-6 text-sm font-medium text-[#475569] md:flex"
          >
            <Link
              href="/katalog"
              className="border-b-2 border-[#0D9488] py-5 font-semibold text-[#0D9488]"
            >
              Katalog
            </Link>
            <Link href="/education" className="hover:text-[#0F172A]">
              Belajar
            </Link>
            <Link href="/paket" className="hover:text-[#0F172A]">
              Harga
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {authUser ? (
              <Link
                href="/dashboard"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
              >
                <UserCheck
                  className="h-4 w-4 text-[#0D9488]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span className="max-w-[120px] truncate">{authUser.fullName}</span>
              </Link>
            ) : (
              <Link
                href="/masuk"
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
              >
                Masuk
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Bar Kontrol Prototipe (Simulasi MO-25 / WF-25) */}
      <div className="border-b border-[#F59E0B]/40 bg-[#F59E0B]/10 text-xs">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 sm:px-6">
          <span className="font-semibold text-[#B45309]">
            Kontrol prototipe (DEMO / SIMULASI):
          </span>
          <label className="flex items-center gap-1.5 text-[#0F172A]">
            <span>Sumber</span>
            <select
              value={sourceMode}
              onChange={(e) => {
                const v = e.target.value as "db" | PrototypeScenarioId;
                setSourceMode(v);
                setSimFailPerf(false);
                setSimFailAperd(false);
                setSimNotFound(false);
              }}
              className="min-h-[36px] rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs text-[#0F172A]"
            >
              <option value="db">Data Produk Asli (DB)</option>
              {PROTOTYPE_SCENARIO_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  Simulasi: {opt.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => setSimFailPerf((prev) => !prev)}
            className="min-h-[36px] underline underline-offset-2 hover:text-[#0F172A]"
          >
            {simFailPerf ? "Pulihkan Kinerja (PB-23)" : "Gagalkan muat Kinerja (PB-23)"}
          </button>
          <button
            type="button"
            onClick={() => setSimFailAperd((prev) => !prev)}
            className="min-h-[36px] underline underline-offset-2 hover:text-[#0F172A]"
          >
            {simFailAperd ? "Pulihkan APERD (PB-27)" : "Gagalkan muat APERD (PB-27)"}
          </button>
          <button
            type="button"
            onClick={() => setSimNotFound((prev) => !prev)}
            className="min-h-[36px] underline underline-offset-2 hover:text-[#0F172A]"
          >
            {simNotFound ? "Batalkan not-found" : "Produk tidak ditemukan"}
          </button>
        </div>
      </div>

      {/* Konten Utama */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* Breadcrumb & BackLink */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-sm text-[#475569]"
        >
          <Link
            href={backToCatalogueHref}
            className="inline-flex min-h-[48px] items-center gap-1.5 font-medium text-[#0D9488] hover:text-[#0F766E]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            Kembali ke katalog
          </Link>
          {detail && !simNotFound ? (
            <>
              <ChevronRight
                className="h-4 w-4 text-[#94A3B8]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>{detail.productIdentity.categoryLabel}</span>
            </>
          ) : null}
        </nav>

        {loading ? (
          <DetailSkeleton />
        ) : simNotFound || notFoundMessage ? (
          <div className="mt-4 rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center">
            <SearchX
              className="mx-auto h-11 w-11 text-[#F59E0B]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <h1 className="font-heading mt-3 text-2xl font-bold text-[#0F172A]">
              Produk tidak ditemukan
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#475569]">
              {notFoundMessage ||
                "Produk ini tidak tersedia atau sudah tidak ditampilkan. Kami tidak menampilkan produk lain yang mirip."}
            </p>
            <Link
              href={backToCatalogueHref}
              className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0F172A] px-6 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
            >
              Kembali ke katalog
            </Link>
          </div>
        ) : fatalError ? (
          <div className="mt-4">
            <PartialErrorCard
              title="Detail produk"
              message={fatalError}
              onRetry={fetchDbDetail}
            />
          </div>
        ) : detail ? (
          <>
            {/* Header Identitas Produk (PB-24) */}
            <section
              id="ringkasan"
              className="mt-2 scroll-mt-32 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center gap-2">
                <CategoryBadge label={detail.productIdentity.categoryLabel} />
                <DataModeBadge mode={detail.productIdentity.dataMode} />
                {detail.isPrototypeSimulation ? (
                  <span className="inline-flex items-center rounded-md border border-[#F59E0B] bg-[#F59E0B]/10 px-2.5 py-1 text-xs font-semibold text-[#92400E]">
                    Preview Prototipe MO-25
                  </span>
                ) : null}
                <span className="ml-auto font-mono text-xs text-[#64748B]">
                  ID {detail.productIdentity.id}
                </span>
              </div>

              <h1 className="font-heading mt-3 text-2xl font-bold leading-tight text-[#0F172A] sm:text-3xl">
                {detail.productIdentity.productName}
              </h1>
              <p className="mt-1 text-sm text-[#475569]">
                Manajer Investasi:{" "}
                <span className="font-medium text-[#0F172A]">
                  {detail.productIdentity.investmentManager.displayName}
                </span>
              </p>

              <DataStatusBanner
                ffsFreshness={detail.ffsSummary.freshnessStatus}
                ffsDataAsOf={detail.ffsSummary.dataAsOf}
                partial={detail.partial}
                hasConflict={hasConflict}
              />
            </section>

            {/* Sticky Section Tabs */}
            <nav
              aria-label="Bagian detail produk"
              className="sticky top-16 z-20 mt-5 -mx-4 flex gap-1 overflow-x-auto border-b border-[#E2E8F0] bg-[#F9FAFB]/95 px-4 backdrop-blur sm:mx-0 sm:px-0"
            >
              {SECTION_TABS.map((tab) => {
                const active = activeSection === tab.id;
                return (
                  <a
                    key={tab.id}
                    href={`#${tab.id}`}
                    onClick={() => setActiveSection(tab.id)}
                    className={`inline-flex min-h-[48px] shrink-0 items-center border-b-2 px-4 text-sm font-semibold whitespace-nowrap transition ${
                      active
                        ? "border-[#0D9488] text-[#0D9488]"
                        : "border-transparent text-[#475569] hover:text-[#0F172A]"
                    }`}
                  >
                    {tab.label}
                  </a>
                );
              })}
            </nav>

            {/* Grid 2 Kolom Desktop */}
            <div className="mt-6 grid gap-6 lg:grid-cols-3">
              {/* Kolom Utama */}
              <div className="space-y-8 lg:col-span-2">
                {/* 1. Ringkasan FFS & Komposisi (PB-22 + PB-25 Fallback) */}
                <section id="ffs" className="scroll-mt-32 space-y-4">
                  <div>
                    <h2 className="font-heading text-xl font-bold text-[#0F172A]">
                      Ringkasan Fund Fact Sheet
                    </h2>
                    <p className="mt-0.5 text-xs text-[#475569] tabular-nums">
                      {detail.ffsSummary.dataAsOf
                        ? `Snapshot per ${formatDetailDate(
                            detail.ffsSummary.dataAsOf
                          )} · Sumber: ${
                            detail.ffsSummary.sourceName ?? "PB-22"
                          }`
                        : "Snapshot FFS terverifikasi belum tersedia untuk produk ini."}
                    </p>
                  </div>

                  {detail.ffsSummary.sectionStatus === "ERROR" ? (
                    <PartialErrorCard
                      title="Ringkasan FFS"
                      message={detail.ffsSummary.errorMessage}
                      onRetry={fetchDbDetail}
                    />
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <MetricTile
                          label="NAB / unit"
                          tip="Nilai aktiva bersih per unit — harga satu unit reksa dana pada tanggal tertentu."
                          value={
                            detail.ffsSummary.metrics.navPerUnit?.displayValue ??
                            null
                          }
                          asOf={detail.ffsSummary.metrics.navPerUnit?.dataAsOf}
                        />
                        <MetricTile
                          label="AUM"
                          tip="Total dana yang dikelola produk reksa dana ini."
                          value={
                            detail.ffsSummary.metrics.aum?.displayValue ?? null
                          }
                          asOf={detail.ffsSummary.metrics.aum?.dataAsOf}
                        />
                        <MetricTile
                          label="Expense Ratio"
                          tip="Biaya pengelolaan tahunan sebagai persentase dari total dana kelolaan."
                          value={
                            detail.ffsSummary.metrics.expenseRatio
                              ?.displayValue ?? null
                          }
                          subText={
                            detail.ffsSummary.metrics.expenseRatio?.periodLabel
                          }
                          asOf={
                            detail.ffsSummary.metrics.expenseRatio?.dataAsOf
                          }
                        />
                        <MetricTile
                          label="Benchmark"
                          tip="Tolok ukur pembanding kinerja produk yang dinyatakan pada sumber."
                          value={
                            detail.ffsSummary.metrics.benchmark?.displayValue ??
                            null
                          }
                          asOf={detail.ffsSummary.metrics.benchmark?.dataAsOf}
                        />
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <MetricTile
                          label="Bank Kustodian"
                          tip="Bank yang menyimpan dan mengadministrasikan aset reksa dana, terpisah dari Manajer Investasi."
                          value={detail.detailMetadata.bankCustodian.value}
                          conflictText={
                            detail.detailMetadata.bankCustodian.status ===
                              "CONFLICT" ||
                            detail.detailMetadata.bankCustodian.status ===
                              "REVOKED"
                              ? detail.detailMetadata.bankCustodian
                                  .conflictMessage
                              : null
                          }
                          subText={
                            detail.detailMetadata.bankCustodian.provenance
                              ? `Sumber: ${detail.detailMetadata.bankCustodian.provenance.sourceLabel}`
                              : null
                          }
                        />
                        <MetricTile
                          label="Label risiko produk*"
                          tip="Klasifikasi risiko produk dari dokumen sumber resmi, bukan penilaian profil risiko pribadi Anda."
                          value={detail.detailMetadata.productRiskLabel.value}
                          conflictText={
                            detail.detailMetadata.productRiskLabel.status ===
                              "CONFLICT" ||
                            detail.detailMetadata.productRiskLabel.status ===
                              "REVOKED"
                              ? detail.detailMetadata.productRiskLabel
                                  .conflictMessage
                              : null
                          }
                          subText={
                            detail.detailMetadata.productRiskLabel.scheme
                              ? `*${detail.detailMetadata.productRiskLabel.scheme} — bukan skor profil Anda.`
                              : "*Klasifikasi sumber, bukan penilaian profil risiko Anda."
                          }
                        />
                      </div>

                      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                        <h3 className="font-heading text-base font-semibold text-[#0F172A]">
                          Komposisi Aset
                        </h3>
                        <AllocationBar
                          allocations={detail.ffsSummary.allocations}
                          weightSum={detail.ffsSummary.allocationWeightSum}
                          warning={detail.ffsSummary.allocationWarning}
                        />
                      </div>

                      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                        <h3 className="font-heading text-base font-semibold text-[#0F172A]">
                          Top Holdings
                        </h3>
                        <HoldingsList holdings={detail.ffsSummary.topHoldings} />
                      </div>
                    </>
                  )}
                </section>

                {/* 2. Kinerja Historis (PB-23) */}
                <section id="kinerja" className="scroll-mt-32 space-y-3">
                  <div>
                    <h2 className="font-heading text-xl font-bold text-[#0F172A]">
                      Kinerja historis{" "}
                      <span className="text-sm font-normal text-[#475569]">
                        (return NAB)
                      </span>
                    </h2>
                    {detail.performance.latestAvailableDate ? (
                      <p className="mt-0.5 text-xs text-[#475569] tabular-nums">
                        Data observasi NAB terverifikasi s.d.{" "}
                        {formatDetailDate(
                          detail.performance.latestAvailableDate
                        )}
                      </p>
                    ) : null}
                  </div>
                  <PerformancePanel
                    performance={detail.performance}
                    selectedPeriod={selectedPeriod}
                    onSelectPeriod={setSelectedPeriod}
                    onRetry={() => {
                      setSimFailPerf(false);
                      if (sourceMode === "db") fetchDbDetail();
                    }}
                  />
                </section>

                {/* 3. Dokumen FFS (PB-22) */}
                <section id="dokumen" className="scroll-mt-32 space-y-3">
                  <h2 className="font-heading text-xl font-bold text-[#0F172A]">
                    Dokumen Fund Fact Sheet
                  </h2>
                  <DocumentList
                    documents={detail.documents}
                    onOpenDocument={handleOpenDocument}
                  />
                </section>

                {/* 4. Sumber Data & Provenance */}
                <section id="sumber" className="scroll-mt-32 space-y-2">
                  <h2 className="font-heading text-xl font-bold text-[#0F172A]">
                    Sumber data
                  </h2>
                  <p className="text-xs text-[#475569]">
                    Tanggal data (as-of), waktu pengambilan sistem, dan waktu
                    verifikasi adalah tiga hal berbeda dan disajikan terpisah
                    untuk setiap kelompok data.
                  </p>
                  <ProvenanceTable rows={detail.sourceMetadata} />
                </section>
              </div>

              {/* Sidebar Kanan Sticky */}
              <aside className="space-y-4">
                <div className="space-y-4 lg:sticky lg:top-32">
                  <AperdAvailabilityCard
                    productId={detail.productIdentity.id}
                    availability={detail.aperdAvailability}
                    isAuthenticated={isAuthenticated}
                    onRetry={() => {
                      setSimFailAperd(false);
                      if (sourceMode === "db") fetchDbDetail();
                    }}
                    onSelectHandoff={(item) => setHandoffAperd(item)}
                    onCompareAperd={handleCompareAperd}
                  />
                  <FfsLabCtaCard isAuthenticated={isAuthenticated} />
                </div>
              </aside>
            </div>
          </>
        ) : null}
      </main>

      {/* Footer Kepatuhan */}
      <footer className="mt-12 border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8 text-xs leading-relaxed text-[#475569] sm:px-6">
          <p>
            <strong>Kinerja masa lalu tidak menjamin kinerja masa depan.</strong>{" "}
            OrcaPedia adalah platform edukasi dan agregasi informasi reksa
            dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual
            efek (APERD). Informasi di halaman ini bersifat edukatif dan bukan
            nasihat investasi.
          </p>
          {detail?.productIdentity.dataMode === "DEMO" ? (
            <p className="mt-1.5 text-[#92400E]">
              <strong>Pemberitahuan DEMO:</strong> Data bertanda DEMO /
              SIMULASI hanya digunakan untuk pengujian dan demonstrasi produk.
            </p>
          ) : null}
        </div>
      </footer>

      {/* Sticky Bottom Bar Mobile */}
      {!simNotFound && detail ? (
        <StickyMobileCta
          verifiedAperd={firstVerifiedAperd}
          onSelectHandoff={(item) => setHandoffAperd(item)}
        />
      ) : null}

      {/* Modal Persetujuan Handoff APERD (BR-46 / BR-47) */}
      <AperdHandoffModal
        productName={detail?.productIdentity.productName ?? ""}
        aperd={handoffAperd}
        onClose={() => setHandoffAperd(null)}
        onConfirm={handleConfirmHandoff}
      />

      {/* Modal Resolver Dokumen FFS */}
      <DocumentPreviewModal
        open={docModalOpen}
        loading={docLoading}
        error={docError}
        resolved={resolvedDoc}
        onClose={() => setDocModalOpen(false)}
      />

      {/* Toast Notification */}
      {toast ? (
        <div
          aria-live="polite"
          className="fixed top-20 right-4 z-50 max-w-sm rounded-xl bg-[#0F172A] px-4 py-3 text-sm text-white shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
