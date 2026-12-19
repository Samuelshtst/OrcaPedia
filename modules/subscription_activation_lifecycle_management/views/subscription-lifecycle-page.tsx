"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarClock,
  FlaskConical,
  Info,
  LogIn,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import { formatRupiah } from "@/shared/lib/format";
import { formatDateWib } from "../lib/calendar-month";
import type {
  DemoLifecycleScenarioId,
  SubscriptionLifecycleContextResponse,
} from "../types/subscription-lifecycle";
import {
  applyDemoScenarioPreview,
  DEMO_SCENARIO_OPTIONS,
} from "../data/demo-scenarios";
import {
  RenewalModeBadge,
  SubscriptionStatusBadge,
  type SubscriptionVisualStatus,
} from "../components/status-badge";
import { PeriodBar } from "../components/period-bar";
import { ActivationStepper } from "../components/activation-stepper";
import { BenefitMatrix } from "../components/benefit-matrix";
import { CreditLedgerCard } from "../components/credit-ledger-card";
import { HistoryTimeline } from "../components/history-timeline";
import { RenewModal } from "../components/renew-modal";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "OP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function SubscriptionLifecyclePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hasUrlSuccessParam = searchParams.get("success") === "true";

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [unauthenticated, setUnauthenticated] = useState(false);
  const [rawContext, setRawContext] =
    useState<SubscriptionLifecycleContextResponse | null>(null);

  const [scenario, setScenario] = useState<DemoLifecycleScenarioId>("LIVE_DB");
  const [renewOpen, setRenewOpen] = useState(false);
  const [isFulfilling, setIsFulfilling] = useState(false);
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [isCreatingRenewOrder, setIsCreatingRenewOrder] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4000);
  }, []);

  const fetchContext = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/subscriptions", { cache: "no-store" });
      if (res.status === 401) {
        setUnauthenticated(true);
        setRawContext(null);
        setLoading(false);
        return;
      }
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setLoadError(
          data?.message ?? "Status langganan belum bisa dimuat. Silakan coba lagi."
        );
        setRawContext(null);
      } else {
        setUnauthenticated(false);
        setRawContext(data as SubscriptionLifecycleContextResponse);
      }
    } catch {
      setLoadError("Status langganan belum bisa dimuat. Periksa koneksi Anda lalu coba lagi.");
      setRawContext(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchContext();
  }, [fetchContext]);

  const context = useMemo(() => {
    if (!rawContext) return null;
    if (!rawContext.isDemoMode || scenario === "LIVE_DB") return rawContext;
    return applyDemoScenarioPreview(rawContext, scenario);
  }, [rawContext, scenario]);

  const isSimulatedError = scenario === "LOAD_ERROR";
  const isDemoPreviewOverride = Boolean(
    rawContext?.isDemoMode && scenario !== "LIVE_DB"
  );

  const handleFulfillPendingOrder = async () => {
    if (!context?.pendingActivationOrder) return;
    if (isDemoPreviewOverride) {
      showToast(
        "Mode pratinjau skenario tidak mengubah data server. Pilih 'Data Akun Saat Ini' untuk menjalankan aktivasi nyata."
      );
      return;
    }

    setIsFulfilling(true);
    try {
      const res = await fetch("/api/subscriptions/fulfill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: context.pendingActivationOrder.orderId,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        showToast(data.message ?? "Paket langganan berhasil diaktifkan.");
        await fetchContext();
      } else {
        showToast(
          data?.message ?? "Aktivasi belum dapat diselesaikan. Periksa status pesanan."
        );
        await fetchContext();
      }
    } catch {
      showToast("Terjadi gangguan saat memproses aktivasi.");
    } finally {
      setIsFulfilling(false);
    }
  };

  const handleRedeemCredit = async (learningUnitId: string) => {
    if (!context?.creditSummary.periodId) return;
    setIsRedeeming(true);
    try {
      const res = await fetch("/api/subscriptions/credits/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscriptionPeriodId: context.creditSummary.periodId,
          learningUnitId,
          quantity: 1,
          idempotencyKey: `redeem-${context.creditSummary.periodId}-${learningUnitId}-${Date.now()}`,
        }),
      });
      const data = await res.json();
      showToast(
        data?.message ??
          (res.ok ? "Kredit berhasil ditukar." : "Penukaran kredit gagal.")
      );
      if (res.ok) {
        await fetchContext();
      }
    } catch {
      showToast("Gagal menukar kredit. Coba beberapa saat lagi.");
    } finally {
      setIsRedeeming(false);
    }
  };

  const handleProceedRenew = async () => {
    if (!context?.subscription.renewalPreview) return;
    if (isDemoPreviewOverride) {
      setRenewOpen(false);
      router.push("/checkout");
      return;
    }
    setIsCreatingRenewOrder(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderType: "SUBSCRIPTION",
          subscriptionAction: "RENEWAL",
          packageVersionId: context.subscription.renewalPreview.packageVersionId,
          idempotencyKey: `renew-${context.subscription.id.slice(0, 8)}-${Date.now()}`,
        }),
      });
      const data = await res.json();
      setRenewOpen(false);
      if (res.ok && data?.order?.id) {
        router.push(`/pembayaran?orderId=${encodeURIComponent(data.order.id)}`);
      } else {
        showToast(data?.message ?? "Gagal membuat pesanan perpanjangan.");
      }
    } catch {
      showToast("Gagal menghubungi server checkout.");
    } finally {
      setIsCreatingRenewOrder(false);
    }
  };

  const visualStatus: SubscriptionVisualStatus = useMemo(() => {
    if (!context) return "EXPIRED";
    if (
      context.pendingActivationOrder &&
      context.pendingActivationOrder.orderStatus !== "REVIEW_REQUIRED"
    ) {
      return "PROCESSING";
    }
    return context.subscription.effectiveStatus;
  }, [context]);

  const isPaidActive = Boolean(
    context &&
      context.subscription.subscriptionKind === "PAID" &&
      (context.subscription.effectiveStatus === "ACTIVE" ||
        context.subscription.effectiveStatus === "EXPIRING_SOON")
  );

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#0F172A]">
      {/* Header */}
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <BrandLogo />
          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-6 text-sm font-medium text-[#475569] md:flex"
          >
            <Link href="/education" className="hover:text-[#0F172A]">
              Belajar
            </Link>
            <Link href="/paket" className="hover:text-[#0F172A]">
              Paket
            </Link>
            <Link href="/checkout" className="hover:text-[#0F172A]">
              Pesanan
            </Link>
            <Link
              href="/akun/langganan"
              className="border-b-2 border-[#0D9488] pb-1 font-semibold text-[#0F172A]"
            >
              Langganan
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 text-sm">
            {context && !isSimulatedError && (
              <span className="hidden rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-[#0D9488] sm:inline-flex">
                {context.subscription.packageName}
              </span>
            )}
            <Link
              href="/akun"
              aria-label="Pengaturan Akun"
              className="grid h-10 w-10 place-items-center rounded-full bg-[#0F172A] font-heading text-xs font-semibold text-white"
            >
              {context ? getInitials(context.user.fullName) : "OP"}
            </Link>
          </div>
        </div>
      </header>

      {/* EnvBanner (AC-11: Label DEMO/SIMULASI permanen + pemilih skenario khusus demo) */}
      {(!rawContext || rawContext.isDemoMode) && (
        <div className="border-b border-[#E2E8F0] bg-slate-100">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-2.5 text-sm sm:flex-row sm:items-center">
            <span className="inline-flex items-center gap-2 text-[#475569]">
              <FlaskConical
                className="h-4 w-4 shrink-0 text-[#0F172A]"
                strokeWidth={2}
              />
              <span>
                <strong className="font-semibold text-[#0F172A]">
                  Mode demo · data simulasi
                </strong>{" "}
                — bukan langganan live.
              </span>
            </span>

            {rawContext?.isDemoMode && (
              <label className="flex items-center gap-2 text-xs text-[#475569] sm:ml-auto">
                <span className="shrink-0 font-medium">Skenario</span>
                <select
                  aria-label="Pilih skenario pratinjau langganan"
                  value={scenario}
                  onChange={(e) =>
                    setScenario(e.target.value as DemoLifecycleScenarioId)
                  }
                  className="min-h-[48px] rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] sm:min-h-[38px]"
                >
                  {DEMO_SCENARIO_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-40 max-w-sm rounded-xl bg-[#0F172A] px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#0D9488]">
              Akun · Langganan Saya
            </p>
            <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
              Langganan saya
            </h1>
            <p className="mt-1 text-sm text-[#475569]">
              Kelola paket, masa aktif, dan riwayatnya di satu tempat.
            </p>
          </div>
          <Link
            href="/akun"
            className="inline-flex min-h-[48px] items-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            Kembali ke Akun
          </Link>
        </div>

        {/* Peringatan jika ada parameter ?success=true di URL */}
        {hasUrlSuccessParam && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-sm text-teal-950">
            <Info
              className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]"
              strokeWidth={2}
            />
            <p>
              Parameter URL tidak mengaktifkan paket secara otomatis. Status
              langganan di bawah ini selalu dibaca langsung dari verifikasi
              server OrcaPedia (PB-20).
            </p>
          </div>
        )}

        {/* Guard Belum Masuk */}
        {unauthenticated && !loading && (
          <section className="mx-auto max-w-xl rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-teal-50 text-[#0D9488]">
              <LogIn className="h-7 w-7" strokeWidth={2} />
            </div>
            <h2 className="mt-4 font-heading text-xl font-bold text-[#0F172A]">
              Masuk untuk Melihat Langganan Anda
            </h2>
            <p className="mt-2 text-sm text-[#475569]">
              Status paket, masa berlaku, kredit Level 3, dan riwayat aktivasi
              hanya dapat diakses oleh pemilik akun yang sudah masuk.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/masuk"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0D9488] px-6 text-sm font-semibold text-white hover:bg-teal-700"
              >
                Masuk
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </Link>
              <Link
                href="/paket"
                className="inline-flex min-h-[48px] items-center rounded-xl border border-[#E2E8F0] bg-white px-6 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                Lihat Paket
              </Link>
            </div>
          </section>
        )}

        {/* Skeleton Loading */}
        {loading && (
          <div className="grid gap-6 lg:grid-cols-12" aria-busy="true">
            <div className="space-y-6 lg:col-span-8">
              <div className="h-56 animate-pulse rounded-2xl bg-slate-200" />
              <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
            </div>
            <div className="space-y-6 lg:col-span-4">
              <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
              <div className="h-36 animate-pulse rounded-2xl bg-slate-200" />
            </div>
          </div>
        )}

        {/* Fail-Closed Error State (WF-20 §5: benefit berbayar tidak ditampilkan aktif) */}
        {!loading && !unauthenticated && (loadError || isSimulatedError) && (
          <section
            role="alert"
            className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6"
          >
            <div className="flex items-start gap-3">
              <ShieldAlert
                className="mt-0.5 h-6 w-6 shrink-0 text-amber-700"
                strokeWidth={2}
              />
              <div>
                <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                  Status belum bisa dimuat
                </h2>
                <p className="mt-1 text-sm text-[#475569]">
                  {loadError ??
                    "Simulasi gagal muat: demi keamanan hak akses (fail-closed), benefit berbayar tidak ditampilkan aktif hingga verifikasi server berhasil."}
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (isSimulatedError) setScenario("LIVE_DB");
                      void fetchContext();
                    }}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0F172A] px-5 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    <RefreshCw className="h-4 w-4" strokeWidth={2} />
                    Coba Lagi
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Konten Utama */}
        {!loading && !unauthenticated && context && !isSimulatedError && (
          <div className="space-y-6">
            {/* A. Alert Status Kondisional */}
            {context.subscription.effectiveStatus === "EXPIRING_SOON" &&
              context.subscription.activePeriod && (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
                >
                  <AlertTriangle
                    className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
                    strokeWidth={2}
                  />
                  <p>
                    <strong className="font-semibold">
                      Berakhir dalam{" "}
                      {context.subscription.activePeriod.daysRemaining} hari.
                    </strong>{" "}
                    Perpanjang manual agar akses belajar Anda tidak terputus.
                    Tidak ada tagihan otomatis.
                  </p>
                </div>
              )}

            {context.subscription.effectiveStatus === "EXPIRED" && (
              <div
                role="status"
                className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
              >
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
                  strokeWidth={2}
                />
                <p>
                  <strong className="font-semibold">
                    Langganan berakhir. Tidak ada tagihan otomatis.
                  </strong>{" "}
                  Benefit paket berbayar dinonaktifkan. Materi Level 1 gratis
                  dan konten satuan yang sudah Anda beli tetap dapat diakses.
                </p>
              </div>
            )}

            {context.subscription.effectiveStatus === "SUSPENDED" && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
              >
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
                  strokeWidth={2}
                />
                <p>
                  <strong className="font-semibold">
                    Langganan ditangguhkan.
                  </strong>{" "}
                  Akses berbayar dihentikan sementara dan masa berlaku tidak
                  bertambah otomatis. Silakan hubungi tim dukungan OrcaPedia
                  dengan nomor langganan{" "}
                  <span className="font-mono font-semibold">
                    {context.subscription.subscriptionNumber}
                  </span>
                  .
                </p>
              </div>
            )}

            {context.subscription.effectiveStatus === "UNDER_REVIEW" &&
              context.pendingActivationOrder && (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
                >
                  <AlertTriangle
                    className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
                    strokeWidth={2}
                  />
                  <p>
                    <strong className="font-semibold">
                      Aktivasi memerlukan tinjauan tim operasional.
                    </strong>{" "}
                    Referensi pesanan:{" "}
                    <span className="font-mono font-semibold">
                      {context.pendingActivationOrder.orderNumber}
                    </span>
                    . Sistem tidak menghitung prorata secara otomatis sebelum
                    kebijakan disahkan.
                  </p>
                </div>
              )}

            {context.subscription.subscriptionKind === "FREE" &&
              !context.pendingActivationOrder && (
                <div className="flex items-start gap-3 rounded-2xl border border-teal-200 bg-teal-50/60 p-4 text-sm text-teal-950">
                  <Info
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]"
                    strokeWidth={2}
                  />
                  <p>
                    Paket Free tidak berbayar dan tidak kedaluwarsa. Kuota
                    gratis Level 2 (3 unit per 5 jam) dikelola terpisah di modul
                    belajar Intermediate.
                  </p>
                </div>
              )}

            {/* Grid 12 Kolom Desktop (Kiri 8 / Kanan 4) */}
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Kolom Kiri (8 kolom) */}
              <div className="space-y-6 lg:col-span-8">
                {/* C. Stepper Aktivasi (hanya saat ada order dibayar tapi fulfillment belum selesai) */}
                {context.pendingActivationOrder && (
                  <ActivationStepper
                    order={context.pendingActivationOrder}
                    isFulfilling={isFulfilling}
                    onTriggerFulfill={handleFulfillPendingOrder}
                  />
                )}

                {/* B. Kartu Status Paket */}
                <section
                  aria-label="Status paket saat ini"
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="font-heading text-2xl font-bold text-[#0F172A]">
                          Paket {context.subscription.packageName}
                        </h2>
                        <SubscriptionStatusBadge status={visualStatus} />
                      </div>
                      <p className="mt-1 text-xs text-[#475569] tabular-nums">
                        No. Langganan:{" "}
                        <span className="font-mono font-medium text-[#0F172A]">
                          {context.subscription.subscriptionNumber}
                        </span>{" "}
                        · Versi v{context.subscription.versionNumber}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="font-heading text-xl font-bold text-[#0F172A] tabular-nums">
                        {context.subscription.priceAmount === 0
                          ? "Gratis"
                          : `${formatRupiah(context.subscription.priceAmount)}`}
                      </p>
                      <p className="text-xs text-[#475569]">
                        {context.subscription.subscriptionKind === "FREE"
                          ? "Tanpa kedaluwarsa"
                          : "per 1 bulan kalender"}
                      </p>
                    </div>
                  </div>

                  {/* PeriodBar untuk paket berbayar */}
                  {context.subscription.subscriptionKind === "PAID" &&
                    (context.subscription.activePeriod ||
                      context.subscription.periods[0]) && (
                      <div className="mt-5">
                        <PeriodBar
                          period={
                            context.subscription.activePeriod ??
                            context.subscription.periods[0]
                          }
                          isExpiringSoon={
                            context.subscription.effectiveStatus ===
                            "EXPIRING_SOON"
                          }
                          isExpired={
                            context.subscription.effectiveStatus === "EXPIRED"
                          }
                        />
                      </div>
                    )}

                  {/* Info periode terjadwal (perpanjangan awal sebelum expiry) */}
                  {context.subscription.scheduledPeriod && (
                    <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50/50 p-3.5 text-xs text-teal-950">
                      <CalendarClock
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
                        strokeWidth={2}
                      />
                      <p className="tabular-nums">
                        <strong className="font-semibold">
                          Perpanjangan terjadwal (Periode #
                          {context.subscription.scheduledPeriod.periodSequence}
                          ):
                        </strong>{" "}
                        mulai{" "}
                        {formatDateWib(
                          context.subscription.scheduledPeriod.startsAt
                        )}{" "}
                        sampai{" "}
                        {formatDateWib(
                          context.subscription.scheduledPeriod.endsAt
                        )}
                        . Sisa masa aktif Anda tidak hilang.
                      </p>
                    </div>
                  )}

                  {/* Mode Perpanjangan & CTA */}
                  <div className="mt-5 flex flex-col justify-between gap-4 border-t border-[#E2E8F0] pt-5 sm:flex-row sm:items-center">
                    <RenewalModeBadge />

                    <div className="flex flex-wrap gap-3">
                      {context.subscription.subscriptionKind === "FREE" && (
                        <Link
                          href="/paket"
                          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-teal-700"
                        >
                          Lihat paket berbayar
                          <ArrowRight className="h-4 w-4" strokeWidth={2} />
                        </Link>
                      )}

                      {context.subscription.subscriptionKind === "PAID" &&
                        context.subscription.effectiveStatus !== "SUSPENDED" &&
                        context.subscription.effectiveStatus !==
                          "UNDER_REVIEW" &&
                        context.subscription.renewalPreview && (
                          <button
                            type="button"
                            onClick={() => setRenewOpen(true)}
                            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-teal-700"
                          >
                            Perpanjang sekarang
                            <ArrowRight className="h-4 w-4" strokeWidth={2} />
                          </button>
                        )}

                      <a
                        href="#benefit-paket"
                        className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
                      >
                        Lihat benefit
                      </a>
                    </div>
                  </div>
                </section>

                {/* D. Benefit Paket (Sumber: PB-15) */}
                <BenefitMatrix
                  catalog={context.packageCatalog}
                  activePackageCode={context.subscription.packageCode}
                  isPaidActive={isPaidActive}
                />

                {/* F. Riwayat Status (Append-only Timeline) */}
                <HistoryTimeline items={context.history} />
              </div>

              {/* Kolom Kanan (4 kolom) */}
              <div className="space-y-6 lg:col-span-4">
                {/* E. Kredit Level 3 (Khusus Plus) */}
                {context.subscription.packageCode === "PLUS" && (
                  <CreditLedgerCard
                    creditSummary={context.creditSummary}
                    redeemableUnits={context.redeemableLevel3Units}
                    isRedeeming={isRedeeming}
                    onRedeem={handleRedeemCredit}
                    isDemoSimulatedScenario={isDemoPreviewOverride}
                  />
                )}

                {/* G. Konten yang Dibeli (My Library PB-16 — terpisah dari expiry) */}
                <section
                  aria-label="Konten satuan yang dibeli"
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                        Konten yang Dibeli
                      </p>
                      <p className="mt-1 font-heading text-xl font-bold text-[#0F172A] tabular-nums">
                        {context.purchasedContent.totalActiveCount} materi
                      </p>
                    </div>
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-[#0F172A]">
                      <BookOpen className="h-5 w-5" strokeWidth={2} />
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                    Materi yang Anda beli satuan tetap milik Anda di My Library
                    (PB-16), meski langganan berakhir.
                  </p>

                  {context.purchasedContent.items.length > 0 && (
                    <ul className="mt-3 space-y-1.5 border-t border-[#E2E8F0] pt-3 text-xs text-[#0F172A]">
                      {context.purchasedContent.items.map((item) => (
                        <li key={item.id} className="truncate font-medium">
                          · {item.title}
                        </li>
                      ))}
                    </ul>
                  )}

                  <Link
                    href="/my-library"
                    className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] px-4 text-sm font-semibold text-[#0F172A] hover:bg-slate-100"
                  >
                    Buka My Library
                    <ArrowRight className="h-4 w-4" strokeWidth={2} />
                  </Link>
                </section>

                {/* Ringkasan Aturan Transparansi */}
                <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 text-xs leading-relaxed text-[#475569]">
                  <h3 className="font-heading text-sm font-bold text-[#0F172A]">
                    Ketentuan Transparansi Langganan
                  </h3>
                  <ul className="mt-2.5 space-y-2">
                    <li>
                      · Masa berlaku dihitung 1 bulan kalender (bukan 30 hari
                      tetap), inklusif saat mulai dan eksklusif saat berakhir.
                    </li>
                    <li>
                      · Perpanjangan dilakukan secara manual; OrcaPedia tidak
                      mengaktifkan auto-debit tanpa persetujuan eksplisit.
                    </li>
                    <li>
                      · Akses berbayar hanya aktif setelah pembayaran
                      terverifikasi server-side (PB-19) dan dipenuhi sistem
                      pesanan (PB-17).
                    </li>
                  </ul>
                </section>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modal Perpanjangan Manual */}
      <RenewModal
        open={renewOpen}
        onClose={() => setRenewOpen(false)}
        onProceedToCheckout={handleProceedRenew}
        preview={context?.subscription.renewalPreview ?? null}
        isCreatingOrder={isCreatingRenewOrder}
      />

      {/* Footer Kepatuhan OJK (WF-20 §6) */}
      <footer className="mt-12 bg-[#0F172A] text-slate-300">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <BrandLogo reverse />
            <p className="max-w-3xl text-xs leading-relaxed text-slate-300">
              OrcaPedia adalah platform edukasi dan agregasi informasi reksa
              dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual
              efek. Kinerja masa lalu tidak menjamin kinerja masa depan.
              {(!rawContext || rawContext.isDemoMode) &&
                " Data pada halaman ini adalah simulasi."}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
