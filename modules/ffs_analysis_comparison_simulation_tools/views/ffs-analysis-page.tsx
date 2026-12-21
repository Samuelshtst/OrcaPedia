"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Calculator,
  Columns3,
  FlaskConical,
  History,
  Lock,
  Radar,
  Radio,
  ShieldAlert,
} from "lucide-react";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { DemoBanner } from "@/shared/components/demo-banner";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import { SiteHeader } from "@/shared/components/site-header";
import type {
  AnalysisToolTabKey,
  DcaSimulationResultDTO,
  FfsAnalysisContextResponseDTO,
  FfsComparisonRunResultDTO,
  HistoricalTrackingRunResultDTO,
  MethodologyDetailDTO,
  PerformanceRiskRunResultDTO,
  SonarScenarioResultDTO,
} from "../types/ffs-analysis";
import { MethodologyInspector } from "../components/methodology-inspector";
import { ToolPerformanceRisk } from "../components/tool-performance-risk";
import {
  ToolComparison,
  ToolHistoricalTracking,
} from "../components/tool-comparison-tracking";
import { ToolDcaSimulator } from "../components/tool-dca-simulator";
import {
  RunHistoryPanel,
  ToolMarketPulse,
  ToolSonarGuard,
} from "../components/tool-sonar-pulse";

const TOOL_NAV_ITEMS: Array<{
  key: AnalysisToolTabKey;
  label: string;
  icon: typeof Activity;
}> = [
  { key: "perf", label: "Kinerja & Risiko", icon: Activity },
  { key: "cmp", label: "Perbandingan FFS", icon: Columns3 },
  { key: "trk", label: "Pelacakan FFS", icon: History },
  { key: "dca", label: "DCA Simulator", icon: Calculator },
  { key: "sng", label: "Sonar Guard", icon: Radar },
  { key: "pls", label: "Pulse & Radar", icon: Radio },
];

function computePresetDates(
  preset: "3B" | "6B" | "1T" | "2T" | "3T",
  asOf = "2026-11-30"
): { start: string; end: string } {
  const end = new Date(`${asOf}T00:00:00Z`);
  const monthsMap = { "3B": 3, "6B": 6, "1T": 12, "2T": 24, "3T": 36 };
  const start = new Date(
    Date.UTC(
      end.getUTCFullYear(),
      end.getUTCMonth() - monthsMap[preset],
      end.getUTCDate()
    )
  );
  // Pastikan preset tahunan selalu dimulai pada hari kerja <= tanggal target agar selisih >= 365 hari bursa
  if (preset === "1T" || preset === "2T" || preset === "3T") {
    const day = start.getUTCDay();
    if (day === 0) start.setUTCDate(start.getUTCDate() - 2);
    else if (day === 6) start.setUTCDate(start.getUTCDate() - 1);
  }
  return { start: start.toISOString().slice(0, 10), end: asOf };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "OP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function FfsAnalysisPage() {
  const searchParams = useSearchParams();
  const initialProductParam = searchParams.get("productId");

  const [ctx, setCtx] = useState<FfsAnalysisContextResponseDTO | null>(null);
  const [loadingCtx, setLoadingCtx] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [ctxError, setCtxError] = useState<string | null>(null);

  const [activeTool, setActiveTool] = useState<AnalysisToolTabKey>("perf");
  const [inspectorDetail, setInspectorDetail] =
    useState<MethodologyDetailDTO | null>(null);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // T1: Performance & Risk state
  const [perfProductId, setPerfProductId] = useState("prod-sim-rdpt-samudra");
  const [perfPreset, setPerfPreset] = useState("1T");
  const [perfStart, setPerfStart] = useState("2025-11-28");
  const [perfEnd, setPerfEnd] = useState("2026-11-30");
  const [perfPartialGap, setPerfPartialGap] = useState(false);
  const [perfLoading, setPerfLoading] = useState(false);
  const [perfError, setPerfError] = useState<string | null>(null);
  const [perfResult, setPerfResult] =
    useState<PerformanceRiskRunResultDTO | null>(null);

  // T2: Comparison state
  const [cmpIds, setCmpIds] = useState<string[]>([
    "PRD-0004-SIM",
    "PRD-0007-SIM",
    "PRD-0010-SIM",
  ]);
  const [cmpSort, setCmpSort] = useState<"name" | "expense_ratio" | "aum">(
    "name"
  );
  const [cmpLoading, setCmpLoading] = useState(false);
  const [cmpError, setCmpError] = useState<string | null>(null);
  const [cmpResult, setCmpResult] = useState<FfsComparisonRunResultDTO | null>(
    null
  );

  // T3: Historical Tracking state
  const [trkProductId, setTrkProductId] = useState("prod-sim-rdpt-samudra");
  const [trkBaseId, setTrkBaseId] = useState("");
  const [trkTargetId, setTrkTargetId] = useState("");
  const [trkDefChange, setTrkDefChange] = useState(false);
  const [trkLoading, setTrkLoading] = useState(false);
  const [trkError, setTrkError] = useState<string | null>(null);
  const [trkResult, setTrkResult] =
    useState<HistoricalTrackingRunResultDTO | null>(null);

  // T4: DCA Simulator state
  const [dcaProductId, setDcaProductId] = useState("prod-sim-saham-dwipa");
  const [dcaAmount, setDcaAmount] = useState(500_000);
  const [dcaFreq, setDcaFreq] = useState<"MONTHLY" | "WEEKLY">("MONTHLY");
  const [dcaStart, setDcaStart] = useState("2024-01-02");
  const [dcaEnd, setDcaEnd] = useState("2026-11-30");
  const [dcaLoading, setDcaLoading] = useState(false);
  const [dcaError, setDcaError] = useState<string | null>(null);
  const [dcaResult, setDcaResult] = useState<DcaSimulationResultDTO | null>(
    null
  );

  // T5: Sonar Guard state
  const [sngProductId, setSngProductId] = useState("PRD-0007-SIM");
  const [sngShock, setSngShock] = useState(-20);
  const [sngHorizon, setSngHorizon] = useState(12);
  const [sngYieldOn, setSngYieldOn] = useState(false);
  const [sngYieldBps, setSngYieldBps] = useState(100);
  const [sngLoading, setSngLoading] = useState(false);
  const [sngError, setSngError] = useState<string | null>(null);
  const [sngResult, setSngResult] = useState<SonarScenarioResultDTO | null>(
    null
  );

  // T6: Market Pulse & Radar state
  const [plsTab, setPlsTab] = useState<"brief" | "radar" | "horizon">("brief");
  const [plsWithdrawn, setPlsWithdrawn] = useState(false);
  const [hzChoice, setHzChoice] = useState<
    "" | "UNDER_1Y" | "1_TO_3Y" | "3_TO_5Y" | "OVER_5Y"
  >("");
  const [hzChecks, setHzChecks] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 2800);
  }, []);

  const loadContext = useCallback(async () => {
    setLoadingCtx(true);
    setCtxError(null);
    try {
      const res = await fetch("/api/ffs-analysis", { cache: "no-store" });
      if (res.status === 401) {
        setAuthRequired(true);
        setCtx(null);
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setCtxError(data.message ?? "Gagal memuat workspace Analisis FFS.");
        return;
      }
      setAuthRequired(false);
      setCtx(data);

      const prods = data.products as FfsAnalysisContextResponseDTO["products"];
      if (prods.length > 0) {
        const preferred =
          initialProductParam && prods.some((p) => p.id === initialProductParam)
            ? initialProductParam
            : prods.some((p) => p.id === "prod-sim-rdpt-samudra")
              ? "prod-sim-rdpt-samudra"
              : prods[0].id;
        setPerfProductId(preferred);
        setTrkProductId(preferred);
        const trkProd = prods.find((p) => p.id === preferred);
        if (trkProd && trkProd.publishedSnapshots.length >= 2) {
          setTrkBaseId(trkProd.publishedSnapshots[0].snapshotId);
          setTrkTargetId(
            trkProd.publishedSnapshots[trkProd.publishedSnapshots.length - 1]
              .snapshotId
          );
        }

        // Sinkronkan produk default untuk Perbandingan, DCA, & Sonar Guard
        const withSnaps = prods.filter((p) => p.publishedSnapshots.length > 0);
        const withNav = prods.filter((p) => p.hasNavSeries);

        setCmpIds((prev) => {
          const valid = prev.filter((id) => prods.some((p) => p.id === id));
          if (valid.length >= 2) return valid;
          const pool = withSnaps.length >= 2 ? withSnaps : prods;
          return pool.slice(0, 3).map((p) => p.id);
        });

        setDcaProductId((prev) => {
          if (
            initialProductParam &&
            withNav.some((p) => p.id === initialProductParam)
          ) {
            return initialProductParam;
          }
          if (withNav.some((p) => p.id === prev)) return prev;
          return withNav[0]?.id ?? prods[0].id;
        });

        setSngProductId((prev) => {
          if (
            initialProductParam &&
            withSnaps.some((p) => p.id === initialProductParam)
          ) {
            return initialProductParam;
          }
          if (withSnaps.some((p) => p.id === prev)) return prev;
          const mixed = withSnaps.find((p) =>
            p.category.toLowerCase().includes("campuran")
          );
          return mixed?.id ?? withSnaps[0]?.id ?? prods[0].id;
        });
      }
    } catch {
      setCtxError("Tidak dapat terhubung ke layanan Analisis FFS.");
    } finally {
      setLoadingCtx(false);
    }
  }, [initialProductParam]);

  useEffect(() => {
    loadContext();
  }, [loadContext]);

  const refreshRunsOnly = useCallback(async () => {
    try {
      const res = await fetch("/api/ffs-analysis", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.ok) setCtx(data);
      }
    } catch {
      // ignore silent refresh failure
    }
  }, []);

  const handleInspect = useCallback((detail: MethodologyDetailDTO) => {
    setInspectorDetail(detail);
    setMobileInspectorOpen(true);
  }, []);

  const handleSwitchTool = useCallback((nextTool: AnalysisToolTabKey) => {
    setActiveTool(nextTool);
    setInspectorDetail(null);
    setMobileInspectorOpen(false);
  }, []);

  const runPerformance = async () => {
    setPerfLoading(true);
    setPerfError(null);
    try {
      const res = await fetch("/api/ffs-analysis/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toolCode: "PERFORMANCE_ANALYZER",
          productId: perfProductId,
          periodStart: perfStart,
          periodEnd: perfEnd,
          simulatePartialGap: perfPartialGap,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setPerfError(data.message ?? "Gagal menjalankan analisis kinerja.");
        return;
      }
      setPerfResult(data.result);
      if (data.result.metrics?.[0]?.methodology) {
        setInspectorDetail(data.result.metrics[0].methodology);
      }
      showToast("Analisis Kinerja & Risiko berhasil disimpan ke Riwayat Run.");
      refreshRunsOnly();
    } catch {
      setPerfError("Terjadi gangguan jaringan saat menghitung analisis.");
    } finally {
      setPerfLoading(false);
    }
  };

  const runComparison = async () => {
    setCmpLoading(true);
    setCmpError(null);
    try {
      const res = await fetch("/api/ffs-analysis/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toolCode: "FFS_COMPARISON",
          productIds: cmpIds,
          sortBy: cmpSort,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setCmpError(data.message ?? "Gagal menjalankan perbandingan FFS.");
        return;
      }
      setCmpResult(data.result);
      showToast("Perbandingan FFS berhasil disimpan ke Riwayat Run.");
      refreshRunsOnly();
    } catch {
      setCmpError("Terjadi gangguan jaringan saat membandingkan produk.");
    } finally {
      setCmpLoading(false);
    }
  };

  const runTracking = async () => {
    setTrkLoading(true);
    setTrkError(null);
    try {
      const res = await fetch("/api/ffs-analysis/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toolCode: "HISTORICAL_FFS_TRACKING",
          productId: trkProductId,
          baseSnapshotId: trkBaseId,
          targetSnapshotId: trkTargetId,
          simulateDefinitionChange: trkDefChange,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setTrkError(data.message ?? "Gagal melacak perubahan snapshot FFS.");
        return;
      }
      setTrkResult(data.result);
      showToast("Pelacakan FFS berhasil disimpan ke Riwayat Run.");
      refreshRunsOnly();
    } catch {
      setTrkError("Terjadi gangguan jaringan saat melacak snapshot.");
    } finally {
      setTrkLoading(false);
    }
  };

  const runDca = async (useDemoIllustrative = false) => {
    setDcaLoading(true);
    setDcaError(null);
    try {
      const res = await fetch("/api/ffs-analysis/dca", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: dcaProductId,
          contributionAmount: dcaAmount,
          currencyCode: "IDR",
          frequencyCode: dcaFreq,
          startDate: dcaStart,
          endDate: dcaEnd,
          useDemoIllustrativeDataset: useDemoIllustrative,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setDcaError(data.message ?? "Gagal menjalankan simulasi DCA.");
        return;
      }
      setDcaResult(data.result);
      if (data.result.methodology) {
        setInspectorDetail(data.result.methodology);
      }
      if (data.result.simulationStatus !== "NOT_CALCULABLE") {
        showToast("Simulasi DCA berhasil disimpan ke Riwayat Run.");
        refreshRunsOnly();
      }
    } catch {
      setDcaError("Terjadi gangguan jaringan saat menjalankan DCA.");
    } finally {
      setDcaLoading(false);
    }
  };

  const runSonar = async () => {
    setSngLoading(true);
    setSngError(null);
    try {
      const res = await fetch("/api/ffs-analysis/sonar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: sngProductId,
          scenarioType: sngYieldOn ? "ADVANCED_SIMULATION" : "BEHAVIORAL_GUARD",
          equityShockPct: sngShock,
          horizonMonths: sngHorizon,
          includeYieldShock: sngYieldOn,
          ...(sngYieldOn ? { yieldShockBps: sngYieldBps } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setSngError(data.message ?? "Gagal menjalankan skenario Sonar.");
        return;
      }
      setSngResult(data.result);
      if (data.result.methodology) {
        setInspectorDetail(data.result.methodology);
      }
      showToast("Skenario Sonar berhasil disimpan ke Riwayat Run.");
      refreshRunsOnly();
    } catch {
      setSngError("Terjadi gangguan jaringan saat menjalankan skenario.");
    } finally {
      setSngLoading(false);
    }
  };

  const handleTrkProductChange = (newProdId: string) => {
    setTrkProductId(newProdId);
    setTrkResult(null);
    setTrkError(null);
    const prod = ctx?.products.find((p) => p.id === newProdId);
    if (prod && prod.publishedSnapshots.length >= 2) {
      setTrkBaseId(prod.publishedSnapshots[0].snapshotId);
      setTrkTargetId(
        prod.publishedSnapshots[prod.publishedSnapshots.length - 1].snapshotId
      );
    } else {
      setTrkBaseId("");
      setTrkTargetId("");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] font-sans text-[#0F172A]">
      {/* Banner DEMO wajib selama environment !== LIVE */}
      {(!ctx || ctx.isDemoMode) && (
        <DemoBanner
          maxWidth="1400"
          description={
            <>
              Seluruh produk, NAB, FFS, dan konten pada halaman ini adalah data
              simulasi, bukan produk atau kinerja nyata. Lingkungan:{" "}
              <strong>{ctx?.environment === "DEMO" || !ctx?.environment ? "Demo" : ctx.environment}</strong>.
            </>
          }
        />
      )}

      {/* Header */}
      <SiteHeader
        maxWidth="1400"
        mobileBreakpoint="lg"
        navItems={[
          { label: "FFS Lab", href: "/ffs-lab" },
          { label: "FFS Explorer", href: "/ffs-lab/explorer" },
          { label: "Analisis & Simulasi", href: "/ffs-lab/analysis", active: true },
          { label: "Katalog", href: "/katalog" },
          { label: "Belajar", href: "/education" },
        ]}
        rightSlot={
          <div className="flex items-center gap-2.5 text-sm">
            {ctx?.entitlement.session && (
              <Link
                href="/ffs-lab"
                className="hidden min-h-12 items-center gap-2 rounded-xl border border-[#80CBC4]/60 bg-[#0D9488]/10 px-3.5 text-xs font-semibold text-[#0F766E] transition hover:bg-[#0D9488]/15 md:inline-flex"
              >
                <span className="h-2 w-2 rounded-full bg-[#0D9488]" />
                <span className="tabular-nums">
                  Sesi {ctx.entitlement.session.sessionNumber}
                  {ctx.entitlement.session.quotaLimit !== null &&
                  ctx.entitlement.session.quotaRemaining !== null
                    ? ` · sisa ${ctx.entitlement.session.quotaRemaining} dari ${ctx.entitlement.session.quotaLimit}`
                    : " · Akses Penuh"}
                </span>
              </Link>
            )}
            {ctx && (
              <Link
                href="/akun"
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 transition hover:bg-[#F9FAFB]"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[#0F172A] text-xs font-semibold text-white">
                  {getInitials(ctx.user.fullName)}
                </span>
                <div className="hidden leading-tight sm:block">
                  <p className="text-[13px] font-semibold text-[#0F172A]">
                    {ctx.user.fullName}
                  </p>
                  <p className="text-[11px] text-[#475569]">
                    Paket {ctx.entitlement.packageName}
                  </p>
                </div>
              </Link>
            )}
          </div>
        }
        mobileExtraSlot={
          ctx?.entitlement.session ? (
            <Link
              href="/ffs-lab"
              className="inline-flex min-h-12 w-full items-center gap-2 rounded-xl border border-[#80CBC4]/60 bg-[#0D9488]/10 px-3.5 text-xs font-semibold text-[#0F766E]"
            >
              <span className="h-2 w-2 rounded-full bg-[#0D9488]" />
              <span className="tabular-nums">
                Sesi {ctx.entitlement.session.sessionNumber}
                {ctx.entitlement.session.quotaLimit !== null &&
                ctx.entitlement.session.quotaRemaining !== null
                  ? ` · sisa ${ctx.entitlement.session.quotaRemaining} dari ${ctx.entitlement.session.quotaLimit}`
                  : " · Akses Penuh"}
              </span>
            </Link>
          ) : null
        }
      />

      {/* Main Content */}
      <div className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6">
        {loadingCtx ? (
          <div className="animate-pulse space-y-4 py-8">
            <div className="h-8 w-64 rounded-xl bg-[#E2E8F0]" />
            <div className="h-64 rounded-2xl bg-[#E2E8F0]" />
          </div>
        ) : authRequired ? (
          <section className="mx-auto max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center">
            <Lock
              strokeWidth={2}
              className="mx-auto h-10 w-10 text-[#0D9488]"
            />
            <h1 className="font-heading mt-3 text-xl font-bold text-[#0F172A]">
              Masuk untuk mengakses Analisis FFS
            </h1>
            <p className="mt-2 text-sm text-[#475569]">
              Alat analisis, perbandingan, dan simulasi Orca FFS Lab memerlukan
              akun terdaftar dan sesi aktif.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link
                href="/masuk"
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-6 text-sm font-semibold text-white transition hover:bg-teal-700"
              >
                Masuk
              </Link>
              <Link
                href="/daftar"
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0F172A]"
              >
                Daftar Gratis
              </Link>
            </div>
          </section>
        ) : ctxError ? (
          <section className="mx-auto max-w-lg rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
            <div className="flex items-start gap-3">
              <ShieldAlert strokeWidth={2} className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <h1 className="font-heading text-lg font-bold">
                  Layanan belum dapat dimuat
                </h1>
                <p className="mt-1 text-sm">{ctxError}</p>
                <button
                  type="button"
                  onClick={loadContext}
                  className="mt-4 inline-flex min-h-[48px] items-center rounded-xl bg-[#0F172A] px-5 text-sm font-semibold text-white"
                >
                  Coba Lagi
                </button>
              </div>
            </div>
          </section>
        ) : ctx && !ctx.entitlement.allowed ? (
          <section className="mx-auto max-w-xl rounded-2xl border border-[#E2E8F0] bg-white p-6">
            <div className="flex items-start gap-3">
              <Lock
                strokeWidth={2}
                className="mt-0.5 h-6 w-6 shrink-0 text-[#F59E0B]"
              />
              <div>
                <h1 className="font-heading text-xl font-bold text-[#0F172A]">
                  Akses Orca FFS Lab diperlukan
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                  {ctx.entitlement.message}
                </p>
                <p className="mt-2 text-xs text-[#475569]">
                  Paket aktif saat ini:{" "}
                  <strong className="text-[#0F172A]">
                    {ctx.entitlement.packageName}
                  </strong>{" "}
                  · Kode status:{" "}
                  <span className="tabular-nums font-medium">
                    {ctx.entitlement.reasonCode}
                  </span>
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link
                    href="/ffs-lab"
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-teal-700"
                  >
                    Kelola Sesi Orca FFS Lab
                  </Link>
                  <Link
                    href="/paket"
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0F172A]"
                  >
                    Lihat Paket Plus & Premium
                  </Link>
                </div>
              </div>
            </div>
          </section>
        ) : ctx ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#80CBC4]/60 bg-[#0D9488]/10 px-3 py-1 text-xs font-semibold text-[#0F766E]">
                  <FlaskConical strokeWidth={2} className="h-3.5 w-3.5" />
                  Orca FFS Lab · Ruang Kerja Analisis
                </span>
                <h1 className="mt-2 font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl">
                  Analisis & Simulasi FFS
                </h1>
                <p className="mt-1 text-sm text-[#475569]">
                  Evaluasi kinerja-risiko, perbandingan produk, pelacakan snapshot, simulasi DCA, dan skenario Sonar secara terukur.
                </p>
              </div>
              <p className="text-xs text-[#475569] tabular-nums">
                Data per <strong className="text-[#0F172A]">{ctx.dataAsOf}</strong>
              </p>
            </div>

            <div className="items-start lg:grid lg:grid-cols-[224px_minmax(0,1fr)_320px] lg:gap-5">
            {/* Rail alat kiri (desktop vertikal / mobile scroll horizontal) */}
            <nav
              aria-label="Alat Analisis FFS Lab"
              className="mb-4 flex gap-2 overflow-x-auto pb-1 lg:sticky lg:top-24 lg:mb-0 lg:flex-col lg:overflow-visible"
            >
              {TOOL_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTool === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => handleSwitchTool(item.key)}
                    className={`flex min-h-[48px] shrink-0 items-center gap-2.5 rounded-xl border px-3.5 text-sm font-semibold transition ${
                      active
                        ? "border-[#0F172A] bg-[#0F172A] text-white"
                        : "border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50"
                    }`}
                  >
                    <Icon strokeWidth={2} className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <div className="hidden border-t border-[#E2E8F0] my-1 lg:block" />

              <button
                type="button"
                aria-current={activeTool === "runs" ? "page" : undefined}
                onClick={() => handleSwitchTool("runs")}
                className={`flex min-h-[48px] shrink-0 items-center justify-between gap-2.5 rounded-xl border px-3.5 text-sm font-semibold transition ${
                  activeTool === "runs"
                    ? "border-[#0F172A] bg-[#0F172A] text-white"
                    : "border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50"
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <History strokeWidth={2} className="h-4 w-4 shrink-0" />
                  <span>Riwayat Run</span>
                </span>
                <span className="tabular-nums rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] text-[#0F172A]">
                  {ctx.runs.length}
                </span>
              </button>
            </nav>

            {/* Panel kerja utama */}
            <main className="min-w-0" aria-live="polite">
              {activeTool === "perf" && (
                <ToolPerformanceRisk
                  products={ctx.products}
                  productId={perfProductId}
                  periodPreset={perfPreset}
                  periodStart={perfStart}
                  periodEnd={perfEnd}
                  simulatePartialGap={perfPartialGap}
                  isDemoMode={isPrototypeMode() && ctx.isDemoMode}
                  loading={perfLoading}
                  error={perfError}
                  result={perfResult}
                  onChangeProduct={(id) => {
                    setPerfProductId(id);
                    setPerfResult(null);
                  }}
                  onSelectPreset={(preset) => {
                    const { start, end } = computePresetDates(
                      preset,
                      ctx.dataAsOf
                    );
                    setPerfPreset(preset);
                    setPerfStart(start);
                    setPerfEnd(end);
                  }}
                  onChangeStart={(val) => {
                    setPerfStart(val);
                    setPerfPreset("");
                  }}
                  onChangeEnd={(val) => {
                    setPerfEnd(val);
                    setPerfPreset("");
                  }}
                  onTogglePartialGap={setPerfPartialGap}
                  onRun={runPerformance}
                  onInspect={handleInspect}
                />
              )}

              {activeTool === "cmp" && (
                <ToolComparison
                  products={ctx.products}
                  selectedIds={cmpIds}
                  sortBy={cmpSort}
                  loading={cmpLoading}
                  error={cmpError}
                  result={cmpResult}
                  onToggleProduct={(id) => {
                    setCmpIds((prev) => {
                      if (prev.includes(id)) return prev.filter((x) => x !== id);
                      if (prev.length >= 3) {
                        showToast("Maksimal 3 produk per perbandingan.");
                        return prev;
                      }
                      return [...prev, id];
                    });
                  }}
                  onChangeSort={setCmpSort}
                  onRun={runComparison}
                />
              )}

              {activeTool === "trk" && (
                <ToolHistoricalTracking
                  products={ctx.products}
                  productId={trkProductId}
                  baseSnapshotId={trkBaseId}
                  targetSnapshotId={trkTargetId}
                  simulateDefinitionChange={trkDefChange}
                  isDemoMode={isPrototypeMode() && ctx.isDemoMode}
                  loading={trkLoading}
                  error={trkError}
                  result={trkResult}
                  onChangeProduct={handleTrkProductChange}
                  onChangeBase={setTrkBaseId}
                  onChangeTarget={setTrkTargetId}
                  onToggleDefChange={setTrkDefChange}
                  onRun={runTracking}
                />
              )}

              {activeTool === "dca" && (
                <ToolDcaSimulator
                  products={ctx.products}
                  productId={dcaProductId}
                  contributionAmount={dcaAmount}
                  frequencyCode={dcaFreq}
                  startDate={dcaStart}
                  endDate={dcaEnd}
                  loading={dcaLoading}
                  error={dcaError}
                  result={dcaResult}
                  onChangeProduct={(id) => {
                    setDcaProductId(id);
                    setDcaResult(null);
                    setDcaError(null);
                  }}
                  onChangeAmount={(v) => {
                    setDcaAmount(v);
                    setDcaResult(null);
                  }}
                  onChangeFrequency={(f) => {
                    setDcaFreq(f);
                    setDcaResult(null);
                  }}
                  onChangeStart={(v) => {
                    setDcaStart(v);
                    setDcaResult(null);
                  }}
                  onChangeEnd={(v) => {
                    setDcaEnd(v);
                    setDcaResult(null);
                  }}
                  onRun={runDca}
                  onUseEarliestDate={(d) => {
                    setDcaStart(d);
                    setDcaResult(null);
                  }}
                  onInspect={handleInspect}
                />
              )}

              {activeTool === "sng" && (
                <ToolSonarGuard
                  products={ctx.products}
                  productId={sngProductId}
                  equityShockPct={sngShock}
                  horizonMonths={sngHorizon}
                  includeYieldShock={sngYieldOn}
                  yieldShockBps={sngYieldBps}
                  advancedSimulationAllowed={
                    ctx.entitlement.advancedSimulationAllowed
                  }
                  loading={sngLoading}
                  error={sngError}
                  result={sngResult}
                  onChangeProduct={(id) => {
                    setSngProductId(id);
                    setSngResult(null);
                  }}
                  onChangeShock={(v) => {
                    setSngShock(v);
                    setSngResult(null);
                  }}
                  onChangeHorizon={(v) => {
                    setSngHorizon(v);
                    setSngResult(null);
                  }}
                  onToggleYieldShock={(v) => {
                    setSngYieldOn(v);
                    setSngResult(null);
                  }}
                  onChangeYieldBps={(v) => {
                    setSngYieldBps(v);
                    setSngResult(null);
                  }}
                  onRun={runSonar}
                  onInspect={handleInspect}
                />
              )}

              {activeTool === "pls" && (
                <ToolMarketPulse
                  subTab={plsTab}
                  marketPulse={ctx.sonarInsights.marketPulse}
                  monthlyRadar={ctx.sonarInsights.monthlyRadar}
                  simulateWithdrawn={plsWithdrawn}
                  isDemoMode={isPrototypeMode() && ctx.isDemoMode}
                  horizonChoice={hzChoice}
                  horizonChecks={hzChecks}
                  onChangeSubTab={setPlsTab}
                  onToggleWithdrawn={setPlsWithdrawn}
                  onChangeHorizonChoice={setHzChoice}
                  onToggleHorizonCheck={(idx) =>
                    setHzChecks((prev) => {
                      const next = [...prev] as [boolean, boolean, boolean];
                      next[idx] = !next[idx];
                      return next;
                    })
                  }
                  onJumpToPerf={() => handleSwitchTool("perf")}
                  onJumpToTracking={(pid) => {
                    handleTrkProductChange(pid);
                    handleSwitchTool("trk");
                  }}
                />
              )}

              {activeTool === "runs" && <RunHistoryPanel runs={ctx.runs} />}
            </main>

            {/* Inspektur metodologi (kanan desktop + bottom sheet mobile) */}
            <MethodologyInspector
              detail={inspectorDetail}
              mobileOpen={mobileInspectorOpen}
              onClose={() => setMobileInspectorOpen(false)}
            />
            </div>
          </div>
        ) : null}
      </div>

      {/* Toast notifikasi */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#0F172A] px-4 py-3 text-sm font-medium text-white shadow-xl"
        >
          {toastMsg}
        </div>
      )}

      {/* Footer kepatuhan brand */}
      <ComplianceFooter maxWidth="1400" />
    </div>
  );
}
