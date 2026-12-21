"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  FlaskConical,
  KeyRound,
  Landmark,
  LockKeyhole,
  LogIn,
  QrCode,
  Repeat2,
  ShieldCheck,
  ShoppingBag,
  TriangleAlert,
  Wallet,
  Wrench,
} from "lucide-react";
import { SiteHeader } from "@/shared/components/site-header";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { DemoBanner } from "@/shared/components/demo-banner";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import { formatRupiah } from "@/shared/lib/format";
import type {
  PaymentAttemptDTO,
  PaymentContextResponse,
  PaymentMethodOptionDTO,
  SimulationScenario,
} from "../types/payment-processing";
import { OrderStatusBadgePB19 } from "../components/payment-status-badge";
import { InstructionPanel } from "../components/instruction-panel";
import { ResultAndReceiptPanel } from "../components/result-and-receipt-panel";
import { AttemptHistoryList } from "../components/attempt-history-list";
import { SimulatorDrawer } from "../components/simulator-drawer";

type ActiveTab = "pay" | "history";

interface AlertItem {
  id: string;
  tone: "amber" | "teal";
  title: string;
  message: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "OP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function makeIdempotencyKey(orderId: string, methodId: string): string {
  return `pb19-${orderId.slice(0, 8)}-${methodId.slice(0, 8)}-${Date.now()}`;
}

function MethodIcon({ type }: { type: PaymentMethodOptionDTO["methodType"] }) {
  if (type === "QRIS") return <QrCode className="h-5 w-5" strokeWidth={2} />;
  if (type === "VIRTUAL_ACCOUNT")
    return <Landmark className="h-5 w-5" strokeWidth={2} />;
  return <Wallet className="h-5 w-5" strokeWidth={2} />;
}

export function PaymentProcessingPage() {
  const isPrototype = isPrototypeMode();
  const searchParams = useSearchParams();
  const requestedOrderId = searchParams.get("orderId");

  const [loading, setLoading] = useState(true);
  const [unauthenticated, setUnauthenticated] = useState(false);
  const [context, setContext] = useState<PaymentContextResponse | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    requestedOrderId
  );

  const [activeTab, setActiveTab] = useState<ActiveTab>("pay");
  const [selectedMethodId, setSelectedMethodId] = useState<string | null>(null);
  const [forceMethodSelect, setForceMethodSelect] = useState(false);

  const [isInitiating, setIsInitiating] = useState(false);
  const [initStep, setInitStep] = useState<0 | 1 | 2 | 3>(0);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isInquiring, setIsInquiring] = useState(false);
  const [inquiryCooldown, setInquiryCooldown] = useState(0);
  const [isSimulating, setIsSimulating] = useState(false);
  const [isCreatingDemoOrder, setIsCreatingDemoOrder] = useState(false);
  const [simulatorOpen, setSimulatorOpen] = useState(false);

  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  const pushAlert = useCallback(
    (tone: "amber" | "teal", title: string, message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setAlerts((prev) => [{ id, tone, title, message }, ...prev].slice(0, 3));
    },
    []
  );

  const fetchContext = useCallback(
    async (orderIdOverride?: string | null) => {
      try {
        const oid =
          orderIdOverride !== undefined ? orderIdOverride : selectedOrderId;
        const url = oid
          ? `/api/payments?orderId=${encodeURIComponent(oid)}`
          : "/api/payments";
        const res = await fetch(url, { cache: "no-store" });
        if (res.status === 401) {
          setUnauthenticated(true);
          setContext(null);
          setLoading(false);
          return;
        }
        const data = (await res.json()) as PaymentContextResponse;
        if (data.ok) {
          setUnauthenticated(false);
          setContext(data);
          if (data.order) {
            setSelectedOrderId(data.order.id);
          }
          // Pilih metode default pertama yang eligible
          const firstEligible = data.methods.find((m) => m.eligible);
          setSelectedMethodId((prev) => {
            if (prev && data.methods.some((m) => m.id === prev && m.eligible)) {
              return prev;
            }
            return firstEligible?.id ?? null;
          });
        }
      } catch {
        pushAlert(
          "amber",
          "Gagal memuat data pembayaran",
          "Periksa koneksi Anda lalu coba muat ulang halaman."
        );
      } finally {
        setLoading(false);
      }
    },
    [selectedOrderId, pushAlert]
  );

  useEffect(() => {
    fetchContext(requestedOrderId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedOrderId]);

  useEffect(() => {
    if (inquiryCooldown <= 0) return;
    const t = setInterval(() => {
      setInquiryCooldown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [inquiryCooldown]);

  const latestAttempt: PaymentAttemptDTO | null = useMemo(() => {
    if (!context || context.attempts.length === 0) return null;
    return context.attempts[0];
  }, [context]);

  // Tentukan stage UI saat ini: S1 Pilih Metode, S2 Menyiapkan, S3 Instruksi, S4 Hasil
  const currentStage: "choose" | "initiating" | "pending" | "result" =
    useMemo(() => {
      if (isInitiating) return "initiating";
      if (!latestAttempt || forceMethodSelect) return "choose";
      if (
        latestAttempt.paymentStatus === "PENDING" ||
        latestAttempt.paymentStatus === "INITIATING"
      ) {
        return "pending";
      }
      return "result";
    }, [isInitiating, latestAttempt, forceMethodSelect]);

  const selectedMethod = useMemo(() => {
    if (!context || !selectedMethodId) return null;
    return context.methods.find((m) => m.id === selectedMethodId) ?? null;
  }, [context, selectedMethodId]);

  // Buat pesanan simulasi melalui endpoint PB-17 (PB-19 tidak membuat order sendiri)
  async function handleCreateQuickDemoOrder() {
    setIsCreatingDemoOrder(true);
    try {
      const pkgRes = await fetch("/api/packages", { cache: "no-store" });
      const pkgData = await pkgRes.json();
      const basicPkg = Array.isArray(pkgData.packages)
        ? pkgData.packages.find(
            (p: { packageCode: string }) => p.packageCode === "BASIC"
          )
        : null;
      const packageVersionId = basicPkg?.version?.packageVersionId;
      if (!packageVersionId) {
        showToast("Paket Basic tidak ditemukan. Silakan buat order di Checkout.");
        return;
      }

      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderType: "SUBSCRIPTION",
          subscriptionAction: "NEW",
          packageVersionId,
          idempotencyKey: `pb17-quick-${Date.now()}`,
          termsVersion: "S&K-ORCA-v1.3",
        }),
      });
      const orderData = await orderRes.json();
      if (orderData.ok && orderData.order?.id) {
        showToast(`Pesanan ${orderData.order.orderNumber} dibuat oleh PB-17.`);
        setForceMethodSelect(false);
        await fetchContext(orderData.order.id);
      } else {
        showToast(orderData.message ?? "Gagal membuat pesanan simulasi.");
      }
    } catch {
      showToast("Terjadi gangguan saat menghubungi layanan pesanan PB-17.");
    } finally {
      setIsCreatingDemoOrder(false);
    }
  }

  async function handleInitiate() {
    if (!context?.order || !selectedMethod || isInitiating) return;
    if (!selectedMethod.eligible) {
      showToast(`${selectedMethod.displayName} sedang tidak tersedia. Pilih metode lain.`);
      return;
    }

    setAlerts([]);
    setIsInitiating(true);
    setInitStep(1);

    try {
      await new Promise((r) => setTimeout(r, 250));
      setInitStep(2);
      await new Promise((r) => setTimeout(r, 250));
      setInitStep(3);

      const res = await fetch("/api/payments/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: context.order.id,
          paymentMethodId: selectedMethod.id,
          idempotencyKey: makeIdempotencyKey(context.order.id, selectedMethod.id),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        pushAlert(
          "amber",
          "Belum dapat membuat instruksi",
          data.message ?? "Gagal memulai percobaan pembayaran."
        );
        return;
      }

      setForceMethodSelect(false);
      showToast(`Instruksi ${selectedMethod.displayName} berhasil dibuat.`);
      await fetchContext(context.order.id);
    } catch {
      pushAlert(
        "amber",
        "Gangguan jaringan",
        "Tidak dapat menghubungi server pembayaran. Status terakhir Anda aman."
      );
    } finally {
      setIsInitiating(false);
      setInitStep(0);
    }
  }

  async function handleInquiry() {
    if (!latestAttempt || isInquiring || inquiryCooldown > 0) return;
    setIsInquiring(true);
    try {
      const res = await fetch("/api/payments/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId: latestAttempt.id }),
      });
      const data = await res.json();
      if (res.status === 429) {
        setInquiryCooldown(data.retryAfterSeconds ?? 8);
        showToast(data.message ?? "Tunggu beberapa detik sebelum memeriksa ulang.");
        return;
      }
      if (data.ok) {
        setInquiryCooldown(data.cooldownSeconds ?? 8);
        showToast(data.message ?? "Belum ada konfirmasi dari penyedia.");
        await fetchContext(context?.order?.id);
      } else {
        pushAlert(
          "amber",
          "Gagal memeriksa status",
          data.message ?? "Coba beberapa saat lagi."
        );
      }
    } catch {
      pushAlert(
        "amber",
        "Penyedia tidak merespons",
        "Status terakhir Anda dipertahankan. Jangan membayar dua kali."
      );
    } finally {
      setIsInquiring(false);
    }
  }

  async function handleSimulate(scenario: SimulationScenario) {
    if (!latestAttempt || isSimulating) return;
    setIsSimulating(true);
    setIsVerifying(true);
    try {
      const res = await fetch("/api/payments/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId: latestAttempt.id, scenario }),
      });
      const data = await res.json();

      if (scenario === "PROVIDER_OUTAGE" || res.status === 503) {
        pushAlert(
          "amber",
          "Gangguan penyedia pembayaran",
          data.message ??
            "Penyedia pembayaran sedang mengalami gangguan. Status terakhir Anda dipertahankan. Jangan bayar dua kali."
        );
        return;
      }

      if (scenario === "REDIRECT_RETURN_UNCONFIRMED" || data.redirectUnconfirmed) {
        pushAlert(
          "amber",
          "Kami belum menerima konfirmasi",
          data.message ??
            "Kembali dari halaman penyedia belum berarti pembayaran berhasil. Akses baru aktif setelah verifikasi server selesai."
        );
        return;
      }

      if (data.processingStatus === "REJECTED_SIGNATURE") {
        showToast("Event ditolak (signature tidak valid). Dicatat di log verifikasi.");
      } else if (data.processingStatus === "DUPLICATE") {
        showToast("Event duplikat diabaikan secara idempoten (tidak ada perubahan ganda).");
      } else if (data.processingStatus === "STALE") {
        showToast("Event lama/out-of-order diabaikan (status SUCCESS tetap terlindungi).");
      } else if (data.processingStatus === "REJECTED_MISMATCH") {
        pushAlert(
          "amber",
          "Perlu pemeriksaan (ketidakcocokan data)",
          data.message ??
            "Nominal atau referensi event tidak cocok dengan pesanan. Pembayaran tidak ditandai berhasil."
        );
      } else if (data.isLatePayment || data.requiresReview) {
        pushAlert(
          "amber",
          "Pembayaran terlambat — sedang diperiksa",
          "Pembayaran Anda diterima setelah batas waktu pesanan berakhir. Aktivasi otomatis ditahan untuk rekonsiliasi."
        );
      } else {
        showToast(
          isPrototype
            ? (data.message ?? "Webhook simulasi berhasil diproses.")
            : "Pembayaran berhasil terverifikasi."
        );
      }

      await fetchContext(context?.order?.id);
    } catch {
      pushAlert(
        "amber",
        isPrototype ? "Simulasi gagal dikirim" : "Verifikasi belum berhasil",
        isPrototype
          ? "Terjadi gangguan jaringan saat menjalankan simulasi."
          : "Terjadi gangguan jaringan saat memverifikasi pembayaran. Silakan coba lagi."
      );
    } finally {
      setIsSimulating(false);
      setIsVerifying(false);
    }
  }

  async function handleLiveLikeConfirmPayment() {
    if (!latestAttempt || isSimulating || isInquiring) return;
    setIsInquiring(true);
    setIsVerifying(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await handleSimulate("SUCCESS");
    } finally {
      setIsInquiring(false);
    }
  }

  const isSuccessStep =
    latestAttempt?.paymentStatus === "SUCCESS" && !latestAttempt.latePayment;

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
      {/* C1 Demo Banner */}
      {(!context || context.isDemoMode) && (
        <DemoBanner
          label="MODE DEMO / SIMULASI"
          description="Tidak ada dana nyata yang berpindah dan transaksi ini tidak memberi akses produksi."
        />
      )}

      {/* C2 Header + Stepper + User Chip */}
      <SiteHeader
        navItems={[
          { label: "Checkout", href: "/checkout" },
          { label: "Pembayaran", href: "/pembayaran", active: true },
          { label: "Langganan", href: "/akun/langganan" },
        ]}
        centerSlot={
          <ol
            className="hidden items-center gap-2 text-xs lg:flex"
            aria-label="Alur pembayaran"
          >
            <li className="flex items-center gap-1.5 font-medium text-[#0D9488]">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-[#0D9488]/10 text-[#0D9488] ring-1 ring-[#0D9488]/30">
                <Check className="h-3.5 w-3.5" strokeWidth={2} />
              </span>
              Pesanan
            </li>
            <li className="h-px w-8 bg-[#E2E8F0]" />
            <li
              className={`flex items-center gap-1.5 ${
                isSuccessStep
                  ? "font-medium text-[#0D9488]"
                  : "font-semibold text-[#0F172A]"
              }`}
            >
              <span
                className={`grid h-6 w-6 place-items-center rounded-full text-xs tabular-nums ${
                  isSuccessStep
                    ? "bg-[#0D9488]/10 text-[#0D9488] ring-1 ring-[#0D9488]/30"
                    : "bg-[#0F172A] text-white"
                }`}
              >
                {isSuccessStep ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : "2"}
              </span>
              Pembayaran
            </li>
            <li className="h-px w-8 bg-[#E2E8F0]" />
            <li
              className={`flex items-center gap-1.5 ${
                isSuccessStep
                  ? "font-semibold text-[#0F172A]"
                  : "text-[#475569]"
              }`}
            >
              <span
                className={`grid h-6 w-6 place-items-center rounded-full text-xs tabular-nums ${
                  isSuccessStep
                    ? "bg-[#0D9488] text-white"
                    : "border border-[#E2E8F0] text-[#475569]"
                }`}
              >
                3
              </span>
              Selesai
            </li>
          </ol>
        }
        rightSlot={
          context?.user ? (
            <div className="flex items-center gap-2 text-sm">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#0F172A] text-xs font-semibold text-white">
                {getInitials(context.user.fullName)}
              </span>
              <div className="hidden leading-tight sm:block">
                <p className="text-[13px] font-semibold text-[#0F172A]">
                  {context.user.fullName}
                </p>
                <p className="text-[11px] text-[#475569]">
                  {context.user.tierLabel} · Masuk
                </p>
              </div>
            </div>
          ) : (
            <Link
              href="/masuk"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
            >
              <LogIn className="h-4 w-4" strokeWidth={2} />
              Masuk
            </Link>
          )
        }
      />

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6">
        {loading ? (
          <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
            <div className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-6">
              <div className="h-7 w-48 animate-pulse rounded-lg bg-slate-200" />
              <div className="h-4 w-80 animate-pulse rounded-lg bg-slate-100" />
              <div className="grid gap-3 pt-4 sm:grid-cols-2">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-20 animate-pulse rounded-xl bg-slate-100"
                  />
                ))}
              </div>
            </div>
            <div className="h-64 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
          </div>
        ) : unauthenticated ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-teal-50 text-[#0D9488]">
              <LockKeyhole className="h-6 w-6" strokeWidth={2} />
            </div>
            <h1 className="mt-4 font-heading text-2xl font-bold text-[#0F172A]">
              Masuk untuk Melanjutkan Pembayaran
            </h1>
            <p className="mt-2 text-sm text-[#475569]">
              Halaman pembayaran dan instruksi transaksi hanya dapat diakses oleh
              pemilik pesanan yang telah terautentikasi.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/masuk"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0D9488] px-6 text-sm font-semibold text-white hover:bg-teal-700"
              >
                <LogIn className="h-4 w-4" strokeWidth={2} />
                Masuk
              </Link>
              <Link
                href="/daftar"
                className="inline-flex min-h-[48px] items-center rounded-xl border border-[#E2E8F0] bg-white px-6 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                Daftar Gratis
              </Link>
            </div>
          </div>
        ) : !context?.order ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-[#F59E0B]">
              <ShoppingBag className="h-6 w-6" strokeWidth={2} />
            </div>
            <h1 className="mt-4 font-heading text-2xl font-bold text-[#0F172A]">
              Belum Ada Pesanan Aktif untuk Dibayar
            </h1>
            <p className="mt-2 text-sm text-[#475569]">
              {isPrototype
                ? "Pembuatan pesanan dilakukan melalui layanan Checkout (PB-17). Pilih paket langganan terlebih dahulu atau buat pesanan simulasi cepat di bawah ini."
                : "Pilih paket langganan terlebih dahulu untuk melanjutkan ke halaman pembayaran."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {isPrototype ? (
                <button
                  type="button"
                  disabled={isCreatingDemoOrder}
                  onClick={handleCreateQuickDemoOrder}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                >
                  <FlaskConical className="h-4 w-4" strokeWidth={2} />
                  {isCreatingDemoOrder
                    ? "Membuat pesanan…"
                    : "Buat Pesanan Simulasi Paket Basic · Rp5.000"}
                </button>
              ) : (
                <Link
                  href="/paket"
                  className="inline-flex min-h-[48px] items-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-teal-700"
                >
                  Pilih Paket Belajar
                </Link>
              )}
              <Link
                href="/checkout"
                className="inline-flex min-h-[48px] items-center rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                {isPrototype ? "Buka Checkout PB-17" : "Lihat Pesanan"}
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
            {/* Left Main Column */}
            <section aria-labelledby="pb19-heading" className="min-w-0">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1
                    id="pb19-heading"
                    className="font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl"
                  >
                    Pembayaran
                  </h1>
                  <p className="mt-1 text-sm text-[#475569] sm:text-[15px]">
                    Bayar layanan edukasi OrcaPedia dengan aman. Anda tidak perlu
                    memasukkan PIN atau OTP di sini.
                  </p>
                </div>

                {context.availableOrders.length > 1 && (
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="order-switcher"
                      className="text-xs font-medium text-[#475569]"
                    >
                      Pesanan:
                    </label>
                    <select
                      id="order-switcher"
                      value={context.order.id}
                      onChange={(e) => {
                        setForceMethodSelect(false);
                        setAlerts([]);
                        fetchContext(e.target.value);
                      }}
                      className="min-h-[48px] rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0F172A] tabular-nums"
                    >
                      {context.availableOrders.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.orderNumber} · {formatRupiah(o.totalAmount)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Tabs Pembayaran / Riwayat */}
              <div
                role="tablist"
                aria-label="Navigasi pembayaran"
                className="mb-4 inline-flex rounded-xl border border-[#E2E8F0] bg-white p-1 text-sm font-semibold"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "pay"}
                  onClick={() => setActiveTab("pay")}
                  className={`min-h-[48px] rounded-lg px-4 transition ${
                    activeTab === "pay"
                      ? "bg-[#0F172A] text-white"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  Pembayaran
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "history"}
                  onClick={() => setActiveTab("history")}
                  className={`min-h-[48px] rounded-lg px-4 transition ${
                    activeTab === "history"
                      ? "bg-[#0F172A] text-white"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  Riwayat{" "}
                  <span
                    className={`ml-1 rounded-full px-2 py-0.5 text-xs tabular-nums ${
                      activeTab === "history"
                        ? "bg-white/20 text-white"
                        : "bg-[#E2E8F0] text-[#0F172A]"
                    }`}
                  >
                    {context.attempts.length}
                  </span>
                </button>
              </div>

              {/* C12 Alert Banners */}
              {alerts.length > 0 && (
                <div className="mb-4 space-y-2.5" aria-live="polite">
                  {alerts.map((al) => (
                    <div
                      key={al.id}
                      role="alert"
                      className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-sm ${
                        al.tone === "amber"
                          ? "border-amber-200 bg-amber-50 text-amber-950"
                          : "border-teal-200 bg-teal-50 text-teal-950"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <TriangleAlert
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            al.tone === "amber"
                              ? "text-[#F59E0B]"
                              : "text-[#0D9488]"
                          }`}
                          strokeWidth={2}
                        />
                        <div>
                          <p className="font-semibold">{al.title}</p>
                          <p className="mt-0.5 text-xs leading-relaxed opacity-90">
                            {al.message}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setAlerts((prev) => prev.filter((x) => x.id !== al.id))
                        }
                        className="inline-flex min-h-12 shrink-0 items-center px-2 text-xs font-semibold underline opacity-85 hover:opacity-100"
                      >
                        Tutup
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Tab Content */}
              {activeTab === "history" ? (
                <AttemptHistoryList
                  attempts={context.attempts}
                  onGoToPay={() => setActiveTab("pay")}
                />
              ) : currentStage === "initiating" ? (
                /* S2 Menyiapkan — Checklist 3 langkah + Skeleton */
                <div
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-6"
                  aria-live="polite"
                >
                  <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                    Menyiapkan Instruksi Pembayaran…
                  </h2>
                  <p className="mt-1 text-sm text-[#475569]">
                    Mohon tunggu sebentar. Sistem memvalidasi pesanan dan kanal
                    penyedia secara server-side agar tidak terjadi percobaan ganda.
                  </p>
                  <ol className="mt-4 space-y-2.5 text-sm">
                    {[
                      "Validasi pesanan, kepemilikan, dan nominal",
                      "Revalidasi kelayakan metode & kanal penyedia",
                      "Menerbitkan instruksi pembayaran terenkripsi per percobaan",
                    ].map((label, idx) => {
                      const done = initStep > idx + 1;
                      const active = initStep === idx + 1;
                      return (
                        <li
                          key={label}
                          className={`flex items-center gap-2.5 ${
                            done
                              ? "font-medium text-[#0D9488]"
                              : active
                                ? "font-semibold text-[#0F172A]"
                                : "text-[#475569]"
                          }`}
                        >
                          <CheckCircle2
                            className={`h-4 w-4 shrink-0 ${
                              done
                                ? "text-[#0D9488]"
                                : active
                                  ? "animate-pulse text-[#F59E0B]"
                                  : "text-slate-300"
                            }`}
                            strokeWidth={2}
                          />
                          <span>{label}</span>
                        </li>
                      );
                    })}
                  </ol>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
                    <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
                  </div>
                </div>
              ) : currentStage === "pending" && latestAttempt ? (
                /* S3 Instruksi & Menunggu */
                <InstructionPanel
                  attempt={latestAttempt}
                  isDemoMode={isPrototype && context.isDemoMode}
                  isVerifying={isVerifying}
                  inquiryCooldown={inquiryCooldown}
                  isInquiring={isInquiring}
                  onInquiry={
                    isPrototype ? handleInquiry : handleLiveLikeConfirmPayment
                  }
                  onSimulateRedirectReturn={
                    isPrototype
                      ? () => handleSimulate("REDIRECT_RETURN_UNCONFIRMED")
                      : handleLiveLikeConfirmPayment
                  }
                  onCopySuccess={(label) => showToast(label)}
                />
              ) : currentStage === "result" && latestAttempt ? (
                /* S4 Hasil & Receipt */
                <ResultAndReceiptPanel
                  attempt={latestAttempt}
                  orderStatus={context.order.orderStatus}
                  isDemoMode={isPrototype && context.isDemoMode}
                  onRetryNewMethod={() => {
                    setForceMethodSelect(true);
                    setAlerts([]);
                  }}
                />
              ) : (
                /* S1 Pilih Metode Pembayaran */
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                        Pilih Metode Pembayaran
                      </h2>
                      <p className="text-xs text-[#475569]">
                        Hanya metode pembayaran yang aktif dan terverifikasi yang dapat dipilih.
                      </p>
                    </div>
                  </div>

                  {context.methods.length === 0 ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                      Belum ada metode pembayaran yang aktif untuk lingkungan ini.
                    </div>
                  ) : (
                    <div
                      role="radiogroup"
                      aria-label="Daftar metode pembayaran"
                      className="grid gap-3 sm:grid-cols-2"
                    >
                      {context.methods.map((m) => {
                        const isSelected = selectedMethodId === m.id && m.eligible;
                        const isMaintenance =
                          m.ineligibleReason === "MAINTENANCE" ||
                          m.lifecycleStatus === "MAINTENANCE";

                        return (
                          <button
                            key={m.id}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            aria-disabled={!m.eligible}
                            onClick={() => {
                              if (!m.eligible) {
                                showToast(
                                  isMaintenance
                                    ? `${m.displayName} sedang pemeliharaan. Pilih metode lain.`
                                    : `${m.displayName} belum tersedia saat ini.`
                                );
                                return;
                              }
                              setSelectedMethodId(m.id);
                            }}
                            className={`flex min-h-[64px] items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                              !m.eligible
                                ? "cursor-not-allowed border-[#E2E8F0] bg-slate-50/70 opacity-65"
                                : isSelected
                                  ? "border-[#0D9488] bg-teal-50/50 ring-1 ring-[#0D9488]"
                                  : "border-[#E2E8F0] bg-white hover:border-slate-300 hover:bg-slate-50/50"
                            }`}
                          >
                            <span
                              className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                                isSelected
                                  ? "bg-[#0D9488] text-white"
                                  : "bg-slate-100 text-[#0F172A]"
                              }`}
                            >
                              <MethodIcon type={m.methodType} />
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-sm text-[#0F172A]">
                                  {m.displayName}
                                </span>
                                <span
                                  className={`h-4 w-4 shrink-0 rounded-full border-2 ${
                                    isSelected
                                      ? "border-[#0D9488] bg-[#0D9488] shadow-[inset_0_0_0_2.5px_#fff]"
                                      : "border-slate-300"
                                  }`}
                                />
                              </div>

                              {isMaintenance ? (
                                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                                  <Wrench className="h-3 w-3" strokeWidth={2} />
                                  Sedang pemeliharaan
                                </span>
                              ) : (
                                <p className="mt-0.5 line-clamp-1 text-xs text-[#475569]">
                                  {m.feeDisclosure ?? "Biaya layanan Rp0"}
                                </p>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Desktop Inline CTA */}
                  <div className="mt-6 hidden lg:block">
                    <button
                      type="button"
                      disabled={!selectedMethod || isInitiating}
                      onClick={handleInitiate}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-6 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <LockKeyhole className="h-4 w-4" strokeWidth={2} />
                      <span className="tabular-nums">
                        Buat Instruksi Pembayaran ·{" "}
                        {formatRupiah(context.order.totalAmount)}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* Right Sidebar: C16 Order Summary + C17 Trust Cards */}
            <aside className="space-y-4 lg:sticky lg:top-24">
              <div className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-5">
                <div
                  className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full border border-[#0D9488]/10"
                  aria-hidden="true"
                />
                <h2 className="mb-3 font-heading text-lg font-semibold text-[#0F172A]">
                  Ringkasan Pesanan
                </h2>
                <dl className="space-y-2.5 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#475569]">No. Pesanan</dt>
                    <dd className="font-medium text-[#0F172A] tabular-nums">
                      {context.order.orderNumber}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#475569]">Item</dt>
                    <dd className="text-right font-medium text-[#0F172A]">
                      {context.order.itemName}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#475569]">Perpanjangan</dt>
                    <dd className="text-right font-medium text-[#0D9488]">
                      {context.order.renewalLabel}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#475569]">Status pesanan</dt>
                    <dd>
                      <OrderStatusBadgePB19 status={context.order.orderStatus} />
                    </dd>
                  </div>
                </dl>

                <div className="my-4 border-t border-[#E2E8F0]" />

                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-[#475569]">Total</span>
                  <span className="font-heading text-2xl font-bold text-[#0F172A] tabular-nums">
                    {formatRupiah(context.order.totalAmount)}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-[#475569]">
                  Nominal dihitung otomatis dari pesanan Anda.
                </p>
              </div>

              {/* C17 Trust Cards */}
              <div className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-5 text-[13px] text-[#475569]">
                <p className="flex items-start gap-2.5">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
                    strokeWidth={2}
                  />
                  <span>
                    <strong className="text-[#0F172A]">
                      Hanya untuk layanan OrcaPedia.
                    </strong>{" "}
                    Bukan pembelian reksa dana; kami tidak menghimpun dana
                    investasi.
                  </span>
                </p>
                <p className="flex items-start gap-2.5">
                  <Repeat2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
                    strokeWidth={2}
                  />
                  <span>
                    <strong className="text-[#0F172A]">Tanpa auto-debit.</strong>{" "}
                    Perpanjangan manual, selalu atas persetujuan Anda.
                  </span>
                </p>
                <p className="flex items-start gap-2.5">
                  <KeyRound
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
                    strokeWidth={2}
                  />
                  <span>
                    Jangan bagikan PIN, OTP, atau CVV kepada siapa pun, termasuk
                    yang mengaku dari OrcaPedia.
                  </span>
                </p>
              </div>
            </aside>
          </div>
        )}
      </main>

      {/* Mobile Sticky CTA (S1) */}
      {context?.order && activeTab === "pay" && currentStage === "choose" && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E2E8F0] bg-white/95 p-3 backdrop-blur lg:hidden">
          <button
            type="button"
            disabled={!selectedMethod || isInitiating}
            onClick={handleInitiate}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50"
          >
            <LockKeyhole className="h-4 w-4" strokeWidth={2} />
            <span className="tabular-nums">
              Bayar dengan {selectedMethod?.displayName ?? "Metode"} ·{" "}
              {formatRupiah(context.order.totalAmount)}
            </span>
          </button>
        </div>
      )}

      {/* C18 Simulator FAB (hanya mode prototype) */}
      {isPrototype && context?.isDemoMode && context.order && (
        <button
          type="button"
          onClick={() => setSimulatorOpen(true)}
          className="fixed bottom-20 right-4 z-40 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#0F172A] px-4 text-xs font-semibold text-white shadow-lg ring-2 ring-[#F59E0B]/70 transition hover:bg-slate-800 lg:bottom-6 lg:right-6"
        >
          <FlaskConical className="h-4 w-4 text-[#F59E0B]" strokeWidth={2} />
          Simulator Penyedia
        </button>
      )}

      {/* C18 Simulator Drawer */}
      {isPrototype && (
        <SimulatorDrawer
          open={simulatorOpen}
          onClose={() => setSimulatorOpen(false)}
          activeAttempt={latestAttempt}
          isSimulating={isSimulating}
          events={context?.recentEvents ?? []}
          onSimulate={handleSimulate}
        />
      )}

      {/* C19 Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#0F172A] px-4 py-3 text-xs font-medium text-white shadow-xl lg:bottom-8"
        >
          {toast}
        </div>
      )}

      {/* C20 Footer Kepatuhan */}
      <ComplianceFooter
        className="mt-14"
        bottomClearanceClass="pb-28 lg:pb-8"
      />
    </div>
  );
}
