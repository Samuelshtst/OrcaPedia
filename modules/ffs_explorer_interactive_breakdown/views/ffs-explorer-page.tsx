"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FileSearch, FlaskConical, Lock } from "lucide-react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import { getComponentExplanation } from "../data/component-explanations";
import {
  buildDemoExplorerContext,
  DEMO_SNAPSHOTS_BY_PRODUCT,
  FFS_EXPLORER_SCENARIO_OPTIONS,
  toDemoSnapshotSummaries,
} from "../data/demo-scenarios";
import { FFS_EXPLORER_PRODUCT_REFS } from "../data/product-catalog-ref";
import type {
  FfsExplorerComponentKey,
  FfsExplorerContextResponseDTO,
  FfsExplorerScenarioId,
  FfsExplorerTabId,
  FfsResolvedDocumentDTO,
  FfsSnapshotDetailDTO,
  FfsSnapshotSummaryDTO,
} from "../types/ffs-explorer";
import { ComponentInspectorBody } from "../components/component-inspector";
import { ExplorerAlert, ExplorerBadge } from "../components/explorer-badges";
import {
  OutOfScopeModal,
  SourceDocumentModal,
} from "../components/explorer-modals";
import { FFS_EXPLORER_TABS, SnapshotTabs } from "../components/snapshot-tabs";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "OP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function makeShortName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return name || "Pengguna";
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

function formatDateId(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatMmSs(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function FfsExplorerPage() {
  const searchParams = useSearchParams();
  const initialProductParam =
    searchParams.get("productId") ?? "prod-sim-rdpt-samudra";

  const [scenario, setScenario] = useState<FfsExplorerScenarioId>("LIVE_DB");
  const [loading, setLoading] = useState(true);
  const [snapshotLoading, setSnapshotLoading] = useState(false);
  const [networkError, setNetworkError] = useState(false);
  const [unauthenticated, setUnauthenticated] = useState(false);

  const [contextData, setContextData] =
    useState<FfsExplorerContextResponseDTO | null>(null);
  const [selectedProductId, setSelectedProductId] =
    useState<string>(initialProductParam);
  const [snapshots, setSnapshots] = useState<FfsSnapshotSummaryDTO[]>([]);
  const [selectedSnapshotId, setSelectedSnapshotId] = useState<string>("");
  const [snapshotDetail, setSnapshotDetail] =
    useState<FfsSnapshotDetailDTO | null>(null);

  const [activeTab, setActiveTab] = useState<FfsExplorerTabId>("overview");
  const [selectedKey, setSelectedKey] =
    useState<FfsExplorerComponentKey>("NAV_PER_UNIT");
  const [showAllHoldings, setShowAllHoldings] = useState(false);
  const [highlightedAllocIdx, setHighlightedAllocIdx] = useState<number | null>(
    null
  );
  const [idleRemaining, setIdleRemaining] = useState<number>(1800);

  // Mobile bottom-sheet inspector state
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  // Source document modal state
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docModalLoading, setDocModalLoading] = useState(false);
  const [docResolved, setDocResolved] = useState<FfsResolvedDocumentDTO | null>(
    null
  );
  const [docError, setDocError] = useState<string | null>(null);

  // Out-of-scope (PB-23) modal state
  const [outOfScopeFeature, setOutOfScopeFeature] = useState<string | null>(
    null
  );

  // Toast
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2800);
  }, []);

  const isPreviewMode = scenario !== "LIVE_DB";

  // Load LIVE_DB context from server
  const fetchLiveContext = useCallback(
    async (prodId?: string, snapId?: string) => {
      setLoading(true);
      setNetworkError(false);
      try {
        const qs = new URLSearchParams();
        if (prodId) qs.set("productId", prodId);
        if (snapId) qs.set("snapshotId", snapId);
        const res = await fetch(`/api/ffs-explorer?${qs.toString()}`, {
          cache: "no-store",
        });
        if (res.status === 401) {
          setUnauthenticated(true);
          setContextData(null);
          setSnapshots([]);
          setSnapshotDetail(null);
        } else if (!res.ok) {
          setNetworkError(true);
        } else {
          const data = (await res.json()) as FfsExplorerContextResponseDTO;
          setUnauthenticated(false);
          setNetworkError(false);
          setContextData(data);
          setSelectedProductId(data.selectedProductId);
          setSnapshots(data.snapshots);
          setSelectedSnapshotId(data.initialSnapshotDetail?.snapshot.id ?? "");
          setSnapshotDetail(data.initialSnapshotDetail);
          if (data.session?.idleRemainingSeconds != null) {
            setIdleRemaining(data.session.idleRemainingSeconds);
          }
        }
      } catch {
        setNetworkError(true);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchLiveContext(initialProductParam);
  }, [fetchLiveContext, initialProductParam]);

  // Countdown idle timer
  const hasActiveSession = Boolean(contextData?.session) && scenario !== "sess";

  useEffect(() => {
    if (!hasActiveSession) return;
    const timer = setInterval(() => {
      setIdleRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (isPreviewMode) {
            setScenario("sess");
          } else {
            void fetchLiveContext(selectedProductId);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [hasActiveSession, isPreviewMode, fetchLiveContext, selectedProductId]);

  const handleScenarioChange = (next: FfsExplorerScenarioId) => {
    setScenario(next);
    setActiveTab("overview");
    setSelectedKey("NAV_PER_UNIT");
    setShowAllHoldings(false);
    setHighlightedAllocIdx(null);
    setMobileInspectorOpen(false);
    setDocModalOpen(false);
    setOutOfScopeFeature(null);

    if (next === "LIVE_DB") {
      setNetworkError(false);
      void fetchLiveContext(selectedProductId);
      return;
    }

    setLoading(true);
    setUnauthenticated(false);
    setNetworkError(next === "err");
    setTimeout(() => {
      const built = buildDemoExplorerContext(next, "prod-sim-rdpt-samudra");
      setContextData(built);
      setSelectedProductId(built.selectedProductId);
      setSnapshots(built.snapshots);
      setSelectedSnapshotId(built.initialSnapshotDetail?.snapshot.id ?? "");
      setSnapshotDetail(built.initialSnapshotDetail);
      setIdleRemaining(1800);
      setLoading(false);
    }, 320);
  };

  const handleProductChange = async (nextProductId: string) => {
    setSelectedProductId(nextProductId);
    setActiveTab("overview");
    setSelectedKey("NAV_PER_UNIT");
    setShowAllHoldings(false);
    setHighlightedAllocIdx(null);
    setNetworkError(false);

    if (isPreviewMode) {
      setSnapshotLoading(true);
      setTimeout(() => {
        const list = toDemoSnapshotSummaries(nextProductId);
        const firstDetail = DEMO_SNAPSHOTS_BY_PRODUCT[nextProductId]?.[0] ?? null;
        setSnapshots(list);
        setSelectedSnapshotId(firstDetail?.snapshot.id ?? "");
        setSnapshotDetail(firstDetail);
        setIdleRemaining(1800);
        setSnapshotLoading(false);
      }, 260);
      return;
    }

    setSnapshotLoading(true);
    try {
      const res = await fetch(
        `/api/ffs-explorer?productId=${encodeURIComponent(nextProductId)}`,
        { cache: "no-store" }
      );
      if (!res.ok) {
        setNetworkError(true);
      } else {
        const data = (await res.json()) as FfsExplorerContextResponseDTO;
        setContextData(data);
        setSnapshots(data.snapshots);
        setSelectedSnapshotId(data.initialSnapshotDetail?.snapshot.id ?? "");
        setSnapshotDetail(data.initialSnapshotDetail);
        if (data.session?.idleRemainingSeconds != null) {
          setIdleRemaining(data.session.idleRemainingSeconds);
        }
      }
    } catch {
      setNetworkError(true);
    } finally {
      setSnapshotLoading(false);
    }
  };

  const handleSnapshotChange = async (nextSnapshotId: string) => {
    setSelectedSnapshotId(nextSnapshotId);
    setShowAllHoldings(false);
    setHighlightedAllocIdx(null);
    setNetworkError(false);

    if (isPreviewMode) {
      setSnapshotLoading(true);
      setTimeout(() => {
        const found =
          DEMO_SNAPSHOTS_BY_PRODUCT[selectedProductId]?.find(
            (d) => d.snapshot.id === nextSnapshotId
          ) ?? null;
        setSnapshotDetail(found);
        setIdleRemaining(1800);
        setSnapshotLoading(false);
      }, 220);
      return;
    }

    setSnapshotLoading(true);
    try {
      const res = await fetch(
        `/api/ffs-explorer/snapshots/${encodeURIComponent(nextSnapshotId)}?productId=${encodeURIComponent(selectedProductId)}`,
        { cache: "no-store" }
      );
      if (res.status === 403 || res.status === 410) {
        // Sesi berakhir atau tidak valid → reload konteks
        await fetchLiveContext(selectedProductId);
      } else if (!res.ok) {
        setNetworkError(true);
      } else {
        const data = (await res.json()) as {
          ok: true;
          session?: { idleRemainingSeconds: number } | null;
          detail: FfsSnapshotDetailDTO;
        };
        setSnapshotDetail(data.detail);
        if (data.session?.idleRemainingSeconds != null) {
          setIdleRemaining(data.session.idleRemainingSeconds);
        }
      }
    } catch {
      setNetworkError(true);
    } finally {
      setSnapshotLoading(false);
    }
  };

  const handleSelectTab = (tab: FfsExplorerTabId) => {
    setActiveTab(tab);
    const matched = FFS_EXPLORER_TABS.find((t) => t.id === tab);
    if (matched) setSelectedKey(matched.defaultKey);
    setHighlightedAllocIdx(null);
  };

  const handleSelectComponent = (key: FfsExplorerComponentKey) => {
    setSelectedKey(key);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileInspectorOpen(true);
    }
  };

  const handleOpenSourceDocument = async () => {
    if (!snapshotDetail) return;
    setDocModalOpen(true);
    setDocModalLoading(true);
    setDocError(null);
    setDocResolved(null);

    if (isPreviewMode) {
      setTimeout(() => {
        if (!snapshotDetail.sourceDocument.hasSafeSource) {
          setDocError(
            "Berkas sumber sedang tidak dapat diakses. Data pada snapshot ini tetap valid dan tidak berubah. Metadata sumber tetap tersedia di tab Sumber."
          );
          setDocResolved(null);
        } else {
          setDocResolved({
            ok: true,
            documentId: snapshotDetail.sourceDocument.id,
            documentTitle: snapshotDetail.sourceDocument.documentTitle,
            sourceName: snapshotDetail.sourceDocument.sourceName,
            sourceType: snapshotDetail.sourceDocument.sourceType,
            dataAsOf: snapshotDetail.snapshot.dataAsOf,
            environment: snapshotDetail.snapshot.environment,
            isDemoPreview: true,
            resolvedUrl: null,
            mimeType: "application/pdf",
            note: "PRATINJAU SIMULASI — BUKAN DOKUMEN ASLI.",
          });
        }
        setDocModalLoading(false);
      }, 200);
      return;
    }

    try {
      const res = await fetch(
        `/api/ffs-explorer/documents/${encodeURIComponent(snapshotDetail.sourceDocument.id)}/resolve`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setDocError(
          data.message ??
            "Berkas sumber sedang tidak dapat diakses. Data pada snapshot ini tetap valid dan metadata sumber tetap tersedia di tab Sumber."
        );
        setDocResolved(null);
      } else {
        setDocResolved(data as FfsResolvedDocumentDTO);
      }
    } catch {
      setDocError("Gagal menghubungi server untuk membuka dokumen sumber.");
    } finally {
      setDocModalLoading(false);
    }
  };

  const handleRetryNetwork = () => {
    if (isPreviewMode) {
      setScenario("ok");
      handleScenarioChange("ok");
      return;
    }
    void fetchLiveContext(selectedProductId, selectedSnapshotId || undefined);
  };

  const products = contextData?.products ?? FFS_EXPLORER_PRODUCT_REFS;
  const activeExplanation = useMemo(
    () =>
      getComponentExplanation(selectedKey, {
        forceUnapproved: scenario === "noexp",
      }),
    [selectedKey, scenario]
  );

  const renderMainContent = () => {
    if (loading) {
      return (
        <div className="animate-pulse space-y-4" aria-busy="true">
          <div className="h-8 w-1/3 rounded bg-[#E2E8F0]" />
          <div className="h-20 rounded-2xl bg-[#E2E8F0]" />
          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <div className="h-72 rounded-2xl bg-[#E2E8F0]" />
            <div className="h-72 rounded-2xl bg-[#E2E8F0]" />
          </div>
        </div>
      );
    }

    // Tidak login (di mode LIVE_DB)
    if (!isPreviewMode && unauthenticated) {
      return (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center sm:p-8">
          <Lock
            strokeWidth={2}
            className="mx-auto h-10 w-10 text-[#0D9488]"
          />
          <h1 className="font-heading mt-3 text-xl font-bold text-[#0F172A]">
            Masuk untuk membuka FFS Explorer
          </h1>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#475569]">
            FFS Explorer hanya dapat diakses oleh pengguna terdaftar dengan sesi
            Orca FFS Lab (PB-21) yang aktif.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link
              href="/masuk?next=/ffs-lab/explorer"
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-teal-700"
            >
              Masuk
            </Link>
            <button
              type="button"
              onClick={() => handleScenarioChange("ok")}
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
            >
              Lihat Pratinjau DEMO
            </button>
          </div>
        </div>
      );
    }

    // Sesi FFS Lab berakhir / tidak aktif (AC-01/33)
    if (!hasActiveSession) {
      return (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center sm:p-8">
          <Lock
            strokeWidth={2}
            className="mx-auto h-10 w-10 text-[#0D9488]"
          />
          <h1 className="font-heading mt-3 text-xl font-bold text-[#0F172A]">
            Sesi FFS Lab berakhir
          </h1>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#475569]">
            Demi keamanan, data FFS hanya tampil saat sesi FFS Lab aktif. Buka
            kembali melalui FFS Lab untuk melanjutkan.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link
              href="/ffs-lab"
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-teal-700"
            >
              Buka FFS Lab
            </Link>
            {isPreviewMode ? (
              <button
                type="button"
                onClick={() => handleScenarioChange("ok")}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
              >
                Kembali ke Skenario Normal
              </button>
            ) : null}
          </div>
        </div>
      );
    }

    const isProductOff = scenario === "off";
    const isOutdated = snapshotDetail?.snapshot.freshnessStatus === "OUTDATED";
    const missingList = snapshotDetail?.missingComponents ?? [];
    const showInspectorSidebar =
      !snapshotLoading && !isProductOff && !networkError && Boolean(snapshotDetail);

    return (
      <>
        {/* Header judul + indikator sesi aktif */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-[#0F172A] sm:text-3xl">
              FFS Explorer
            </h1>
            <p className="mt-1 text-sm text-[#475569]">
              Jelajahi isi Fund Fact Sheet per komponen. Fakta dari dokumen,
              bukan rekomendasi.
            </p>
          </div>
          <p className="tabular-nums rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#475569]">
            Sesi{" "}
            <strong className="text-[#0F172A]">
              {contextData?.session?.sessionNumber}
            </strong>{" "}
            aktif · tidak aktif dalam{" "}
            <strong className="text-[#0F172A]">
              {formatMmSs(idleRemaining)}
            </strong>
          </p>
        </div>

        {/* Toolbar Produk & Snapshot */}
        <div className="mt-5 grid gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:grid-cols-2">
          <label className="text-xs font-semibold text-[#475569]">
            <span>Produk</span>
            <select
              value={selectedProductId}
              onChange={(e) => void handleProductChange(e.target.value)}
              className="mt-1 min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {p.category}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-semibold text-[#475569]">
            <span>Snapshot FFS</span>
            <select
              value={selectedSnapshotId}
              disabled={snapshots.length === 0 || isProductOff}
              onChange={(e) => void handleSnapshotChange(e.target.value)}
              className="tabular-nums mt-1 min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] disabled:bg-[#F9FAFB] disabled:text-[#475569]"
            >
              {snapshots.length === 0 || isProductOff ? (
                <option value="">Belum tersedia</option>
              ) : (
                snapshots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {formatDateId(s.dataAsOf)} · v{s.snapshotVersion} ·{" "}
                    {s.qualityStatus === "COMPLETE" ? "Lengkap" : "Parsial"}
                  </option>
                ))
              )}
            </select>
          </label>
        </div>

        {/* Layout 2 kolom: Konten utama + Inspektur kanan */}
        <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_340px]">
          <section
            aria-live="polite"
            aria-busy={snapshotLoading}
            className="min-w-0 space-y-3"
          >
            {snapshotLoading ? (
              <div className="animate-pulse space-y-3">
                <div className="h-16 rounded-2xl bg-[#E2E8F0]" />
                <div className="h-12 rounded-xl bg-[#E2E8F0]" />
                <div className="h-56 rounded-2xl bg-[#E2E8F0]" />
              </div>
            ) : isProductOff ? (
              <ExplorerAlert
                tone="amber"
                icon="ban"
                title="Produk tidak tersedia"
                body="Produk ini tidak aktif di katalog, jadi data FFS tidak ditampilkan dan tidak diganti dengan produk lain."
              />
            ) : networkError ? (
              <ExplorerAlert
                tone="amber"
                icon="wifi"
                title="Data belum dapat dimuat"
                body="Terjadi gangguan jaringan. Pilihan produk Anda tetap tersimpan. Kode rujukan: COR-7F3A (simulasi)."
                action={
                  <button
                    type="button"
                    onClick={handleRetryNetwork}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-teal-700"
                  >
                    Coba lagi
                  </button>
                }
              />
            ) : !snapshotDetail ? (
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center">
                <FileSearch
                  strokeWidth={2}
                  className="mx-auto h-10 w-10 text-[#0D9488]"
                />
                <h2 className="font-heading mt-3 text-lg font-bold text-[#0F172A]">
                  Belum ada FFS yang dipublikasikan
                </h2>
                <p className="mx-auto mt-1 max-w-sm text-sm text-[#475569]">
                  Data untuk produk ini sedang disiapkan. Kami tidak menampilkan
                  angka perkiraan.
                </p>
              </div>
            ) : (
              <>
                {/* Strip metadata snapshot */}
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {snapshotDetail.snapshot.isDemo ? (
                      <ExplorerBadge label="SIMULASI" tone="amber" />
                    ) : null}
                    <ExplorerBadge
                      label={`Data per ${formatDateId(snapshotDetail.snapshot.dataAsOf)}`}
                      tone="slate"
                    />
                    {snapshotDetail.snapshot.reportingPeriodLabel ? (
                      <ExplorerBadge
                        label={snapshotDetail.snapshot.reportingPeriodLabel}
                        tone="slate"
                      />
                    ) : null}
                    <ExplorerBadge
                      label={`v${snapshotDetail.snapshot.snapshotVersion}`}
                      tone="slate"
                    />
                    <ExplorerBadge
                      label={
                        snapshotDetail.snapshot.qualityStatus === "COMPLETE"
                          ? "Data lengkap"
                          : "Data parsial"
                      }
                      tone={
                        snapshotDetail.snapshot.qualityStatus === "COMPLETE"
                          ? "teal"
                          : "amber"
                      }
                    />
                    {isOutdated ? (
                      <ExplorerBadge
                        label={`OUTDATED · ${snapshotDetail.snapshot.ageDays} hari`}
                        tone="amber"
                      />
                    ) : (
                      <ExplorerBadge label="Masih segar" tone="teal" />
                    )}
                  </div>
                  <p className="tabular-nums mt-2 text-xs text-[#475569]">
                    Sumber: {snapshotDetail.sourceDocument.documentTitle} · batas
                    kesegaran {snapshotDetail.snapshot.freshnessThresholdDays}{" "}
                    hari {snapshotDetail.snapshot.isDemo ? "(simulasi)" : ""}
                  </p>
                </div>

                {/* Alert OUTDATED */}
                {isOutdated ? (
                  <ExplorerAlert
                    tone="amber"
                    icon="clock"
                    title="Data ini sudah lewat batas kesegaran"
                    body={`Tanggal asli data: ${formatDateId(snapshotDetail.snapshot.dataAsOf)}. Jangan dianggap sebagai data terkini; cek dokumen sumber untuk versi terbaru.`}
                  />
                ) : null}

                {/* Alert Parsial */}
                {missingList.length > 0 ? (
                  <ExplorerAlert
                    tone="amber"
                    icon="puzzle"
                    title="Data parsial"
                    body={`Bagian yang tidak tercantum di dokumen ini: ${missingList.join(", ")}. Komponen lain tetap ditampilkan apa adanya.`}
                  />
                ) : null}

                {/* Informasi jumlah snapshot non-published tersembunyi */}
                {snapshotDetail.hiddenNonPublishedCount > 0 ? (
                  <p className="text-xs text-[#475569]">
                    {snapshotDetail.hiddenNonPublishedCount} snapshot lain belum
                    dipublikasikan dan tidak ditampilkan.
                  </p>
                ) : null}

                {/* 5 Tab Komponen */}
                <SnapshotTabs
                  detail={snapshotDetail}
                  activeTab={activeTab}
                  selectedKey={selectedKey}
                  showAllHoldings={showAllHoldings}
                  highlightedAllocIdx={highlightedAllocIdx}
                  onSelectTab={handleSelectTab}
                  onSelectComponent={handleSelectComponent}
                  onToggleAllHoldings={() => setShowAllHoldings((v) => !v)}
                  onToggleHighlightAlloc={(idx) =>
                    setHighlightedAllocIdx((cur) => (cur === idx ? null : idx))
                  }
                  onOpenSourceDocument={() => void handleOpenSourceDocument()}
                />
              </>
            )}
          </section>

          {/* Sidebar kanan: Inspektur penjelasan (desktop) + Di luar Explorer + Simulator DEMO */}
          <aside className="space-y-4">
            {showInspectorSidebar && snapshotDetail ? (
              <div className="hidden lg:sticky lg:top-24 lg:block">
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                  <ComponentInspectorBody
                    componentKey={selectedKey}
                    detail={snapshotDetail}
                    forceUnapproved={scenario === "noexp"}
                  />
                </div>
              </div>
            ) : null}

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <h2 className="font-heading text-sm font-semibold text-[#0F172A]">
                Di luar FFS Explorer
              </h2>
              <p className="mt-1 text-xs text-[#475569]">
                Fitur analisis ada di modul terpisah agar metodologinya
                transparan.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setOutOfScopeFeature("Perbandingan produk")}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
                >
                  Bandingkan produk
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setOutOfScopeFeature("Analisis risiko & performa")
                  }
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
                >
                  Analisis risiko
                </button>
              </div>
            </div>

            {(contextData?.isDemoMode ?? true) ? (
              <div className="rounded-2xl border border-dashed border-[#F59E0B] bg-[#F59E0B]/5 p-4">
                <p className="flex items-center gap-2 text-xs font-bold text-[#92400E]">
                  <FlaskConical strokeWidth={2} className="h-4 w-4" />
                  SIMULATOR (hanya DEMO)
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleScenarioChange("sess")}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
                  >
                    Akhiri sesi
                  </button>
                  <button
                    type="button"
                    onClick={() => handleScenarioChange("err")}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
                  >
                    Simulasi gangguan jaringan
                  </button>
                </div>
              </div>
            ) : null}
          </aside>
        </div>
      </>
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A] antialiased">
      {/* Header Navigasi */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <BrandLogo />

          <nav
            className="hidden gap-1 text-sm font-semibold md:flex"
            aria-label="Navigasi utama"
          >
            <Link
              href="/education"
              className="grid h-10 place-items-center rounded-lg px-3 text-[#475569] transition hover:bg-slate-100 hover:text-[#0F172A]"
            >
              Belajar
            </Link>
            <Link
              href="/paket"
              className="grid h-10 place-items-center rounded-lg px-3 text-[#475569] transition hover:bg-slate-100 hover:text-[#0F172A]"
            >
              Paket
            </Link>
            <Link
              href="/ffs-lab"
              aria-current="page"
              className="grid h-10 place-items-center rounded-lg bg-[#0F172A] px-3 text-white"
            >
              FFS Lab
            </Link>
          </nav>

          <div className="flex items-center gap-2 text-sm">
            {contextData?.user ? (
              <>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#0F172A] text-xs font-bold text-white">
                  {getInitials(contextData.user.fullName)}
                </span>
                <span className="hidden font-semibold text-[#0F172A] sm:inline">
                  {makeShortName(contextData.user.fullName)}
                </span>
                <ExplorerBadge
                  label={contextData.user.packageName}
                  tone="teal"
                />
              </>
            ) : (
              <Link
                href="/masuk?next=/ffs-lab/explorer"
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
              >
                Masuk
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Banner DEMO / SIMULASI + pemilih skenario */}
      {(contextData?.isDemoMode ?? true) ? (
        <div className="border-b border-[#F59E0B]/40 bg-[#F59E0B]/10">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
            <p className="flex items-start gap-2">
              <FlaskConical
                strokeWidth={2}
                className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]"
              />
              <span>
                <b className="text-[#92400E]">DEMO / SIMULASI</b> — seluruh
                produk, angka, dan dokumen fiktif; bukan data aktual.
              </span>
            </p>
            <label className="flex items-center gap-2 text-xs text-[#475569]">
              <span>Skenario</span>
              <select
                value={scenario}
                onChange={(e) =>
                  handleScenarioChange(e.target.value as FfsExplorerScenarioId)
                }
                className="min-h-[48px] rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#0F172A]"
              >
                {FFS_EXPLORER_SCENARIO_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      ) : null}

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {renderMainContent()}
      </main>

      {/* Mobile Bottom Sheet Inspektur */}
      {mobileInspectorOpen && snapshotDetail ? (
        <div
          className="fixed inset-0 z-50 grid place-items-end bg-[#0F172A]/60 lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileInspectorOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="inspector-title"
            className="max-h-[85vh] w-full overflow-auto rounded-t-2xl bg-white p-6 shadow-2xl"
          >
            <ComponentInspectorBody
              componentKey={selectedKey}
              detail={snapshotDetail}
              forceUnapproved={scenario === "noexp"}
              onCloseMobile={() => setMobileInspectorOpen(false)}
            />
          </div>
        </div>
      ) : null}

      {/* Modal Dokumen Sumber */}
      <SourceDocumentModal
        open={docModalOpen}
        loading={docModalLoading}
        resolved={docResolved}
        errorMessage={docError}
        pageNumber={activeExplanation.defaultPageNumber}
        componentLabel={activeExplanation.label}
        onClose={() => setDocModalOpen(false)}
        onOpenNewTabToast={() =>
          showToast("Simulasi: membuka dokumen sumber di tab baru")
        }
      />

      {/* Modal Di Luar Explorer (PB-23) */}
      <OutOfScopeModal
        featureName={outOfScopeFeature}
        onClose={() => setOutOfScopeFeature(null)}
        onGoToAnalysis={() => {
          setOutOfScopeFeature(null);
          window.location.href = `/ffs-lab/analysis?productId=${encodeURIComponent(selectedProductId)}`;
        }}
      />

      {/* Toast */}
      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 z-[60] -translate-x-1/2 px-4"
        >
          <div className="rounded-xl bg-[#0F172A] px-4 py-2.5 text-sm text-white shadow-lg">
            {toast}
          </div>
        </div>
      ) : null}

      {/* Footer Kepatuhan Navy */}
      <footer className="mt-8 bg-[#0F172A] text-slate-300">
        <div className="mx-auto grid max-w-6xl items-start gap-6 px-4 py-8 md:grid-cols-[auto_1fr]">
          <BrandLogo reverse />
          <div className="space-y-2 text-xs leading-relaxed">
            <p>
              OrcaPedia adalah platform edukasi dan agregasi informasi reksa
              dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual
              efek.
            </p>
            <p>
              FFS Explorer menampilkan fakta dari dokumen sumber untuk tujuan
              edukasi, bukan rekomendasi beli/jual/tahan. Kinerja masa lalu
              tidak menjamin kinerja masa depan.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
