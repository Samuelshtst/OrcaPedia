"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ClockAlert,
  Copy,
  FileText,
  FlaskConical,
  GraduationCap,
  HandCoins,
  Hourglass,
  Info,
  Landmark,
  LockKeyhole,
  PartyPopper,
  Plus,
  QrCode,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  Timer,
  TriangleAlert,
  Wallet,
} from "lucide-react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import {
  acknowledgeSimulatedFulfillment,
  applySimulatedPaymentOutcome,
  cancelSimulatedOrder,
  CHECKOUT_SCENARIOS,
  createSimulatedOrder,
  formatRupiah,
  formatShortDate,
  formatTimeOnly,
  initiateSimulatedPayment,
  loadOrdersFromStorage,
  PAYMENT_METHOD_CATALOG,
  PB17_TERMS_VERSION,
  resolveHandoffScenario,
  saveOrdersToStorage,
  SEED_ORDER_RECORDS,
} from "../data/subscription-checkout";
import type {
  CheckoutOfferScenario,
  CheckoutScenarioKey,
  OrderRecord,
} from "../types/subscription-checkout";
import {
  CancelOrderModal,
  InvoiceReceiptModal,
  OrderDetailDrawer,
  SessionExpiredModal,
} from "../components/checkout-modals";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "../components/order-status-badge";
import { OrderSummarySidebar } from "../components/order-summary-sidebar";
import { UserPaymentSelector } from "@/modules/payment_method_management/components/user-payment-selector";
import {
  createSeedStore as createPb18SeedStore,
  evaluateCatalogForOrder,
  loadPaymentMethodStore,
  revalidateMethodForPaymentInitiation,
} from "@/modules/payment_method_management/data/payment-method-catalog";
import type { PaymentMethodStore } from "@/modules/payment_method_management/types/payment-method";

type ActiveTab = "checkout" | "history";
type StepNumber = 1 | 2 | 3;
type PaymentSubView =
  | "choose"
  | "failed"
  | "instr"
  | "proc"
  | "slow"
  | "exp"
  | "review"
  | "cancelled";

/**
 * Pola QR simulasi deterministik (SVG 21x21) untuk tampilan instruksi QRIS demo.
 */
const QR_CELLS: { x: number; y: number }[] = (() => {
  const cells: { x: number; y: number }[] = [];
  let r = 7;
  for (let y = 0; y < 21; y++) {
    for (let x = 0; x < 21; x++) {
      const finder =
        (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
      let on = false;
      if (finder) {
        const a = x < 7 ? x : x - 14;
        const b = y < 7 ? y : y - 14;
        on =
          a === 0 ||
          a === 6 ||
          b === 0 ||
          b === 6 ||
          (a > 1 && a < 5 && b > 1 && b < 5);
      } else {
        r = (r * 1103515245 + 12345) & 0x7fffffff;
        on = (r >> 8) % 3 === 0;
      }
      if (on) cells.push({ x, y });
    }
  }
  return cells;
})();

function makeIdempotencyKey(prefix: string): string {
  return `idem-${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function SubscriptionCheckoutPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("checkout");
  const [scenarioKey, setScenarioKey] = useState<CheckoutScenarioKey>("new");
  const [offer, setOffer] = useState<CheckoutOfferScenario>(
    CHECKOUT_SCENARIOS.new,
  );
  const [step, setStep] = useState<StepNumber>(1);
  const [subView, setSubView] = useState<PaymentSubView>("choose");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [priceChangedNotice, setPriceChangedNotice] = useState(false);
  const [sessionValid, setSessionValid] = useState(true);
  const [selectedMethodId, setSelectedMethodId] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    makeIdempotencyKey("new"),
  );
  const [activeOrder, setActiveOrder] = useState<OrderRecord | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>(SEED_ORDER_RECORDS);
  const [isSkeletonLoading, setIsSkeletonLoading] = useState(true);
  const [countdownSeconds, setCountdownSeconds] = useState(30 * 60);
  const [copiedVa, setCopiedVa] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [pb18Store, setPb18Store] = useState<PaymentMethodStore>(() =>
    createPb18SeedStore("demo"),
  );

  // Modals & drawer
  const [drawerOrderId, setDrawerOrderId] = useState<string | null>(null);
  const [invoiceModal, setInvoiceModal] = useState<{
    order: OrderRecord;
    isReceipt: boolean;
  } | null>(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);

  const procTimerRef = useRef<number | null>(null);

  // Muat riwayat tersimpan & cek handoff dari PB-15/PB-16 saat mount
  useEffect(() => {
    const stored = loadOrdersFromStorage();
    setOrders(stored);
    setPb18Store(loadPaymentMethodStore("demo"));

    const handoff = resolveHandoffScenario();
    if (handoff) {
      setScenarioKey(handoff.key);
      setOffer(handoff);
      setIdempotencyKey(makeIdempotencyKey(handoff.key));
    }

    const timer = window.setTimeout(() => {
      setIsSkeletonLoading(false);
    }, 350);

    return () => window.clearTimeout(timer);
  }, []);

  // Cleanup timer pemrosesan saat unmount
  useEffect(() => {
    return () => {
      if (procTimerRef.current) {
        window.clearTimeout(procTimerRef.current);
      }
    };
  }, []);

  // Countdown pembayaran pada panel instruksi
  useEffect(() => {
    if (step !== 2 || subView !== "instr") return;
    const interval = window.setInterval(() => {
      setCountdownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [step, subView]);

  const upsertOrder = (updated: OrderRecord) => {
    setOrders((prev) => {
      const exists = prev.some((o) => o.header.id === updated.header.id);
      const next = exists
        ? prev.map((o) => (o.header.id === updated.header.id ? updated : o))
        : [updated, ...prev];
      saveOrdersToStorage(next);
      return next;
    });
  };

  const resetCheckout = (nextKey: CheckoutScenarioKey = scenarioKey) => {
    if (procTimerRef.current) {
      window.clearTimeout(procTimerRef.current);
      procTimerRef.current = null;
    }
    setScenarioKey(nextKey);
    setOffer(CHECKOUT_SCENARIOS[nextKey]);
    setStep(1);
    setSubView("choose");
    setTermsAccepted(false);
    setPriceChangedNotice(false);
    setSelectedMethodId(null);
    setActiveOrder(null);
    setInlineError(null);
    setCopiedVa(false);
    setCountdownSeconds(30 * 60);
    setIdempotencyKey(makeIdempotencyKey(nextKey));
    setActiveTab("checkout");
  };

  const handleSelectScenario = (nextKey: CheckoutScenarioKey) => {
    resetCheckout(nextKey);
  };

  const handleSimulatePriceChange = () => {
    const revisedPrice = offer.priceAmount + 1000;
    const nextVersion = `${offer.versionLabel} (revisi)`;
    setOffer({
      ...offer,
      priceAmount: revisedPrice,
      versionLabel: nextVersion,
    });
    setStep(1);
    setSubView("choose");
    setActiveOrder(null);
    setTermsAccepted(false);
    setPriceChangedNotice(true);
    setInlineError(null);
    setIdempotencyKey(makeIdempotencyKey(`${scenarioKey}-rev`));
  };

  const handleConfirmCreateOrder = () => {
    setInlineError(null);
    const result = createSimulatedOrder({
      existingOrders: orders,
      offer,
      idempotencyKey,
      termsAccepted,
      sessionValid,
    });

    if (!result.ok || !result.data) {
      setInlineError(
        result.errorMessage ?? "Order belum dapat dibuat saat ini.",
      );
      return;
    }

    const { order } = result.data;
    setActiveOrder(order);
    upsertOrder(order);
    setStep(2);
    setSubView("choose");
  };

  const pb18OrderContext = useMemo(() => {
    if (!activeOrder) return null;
    return {
      id: activeOrder.header.id,
      orderName: activeOrder.item.itemNameSnapshot,
      orderType: activeOrder.header.orderType,
      amount: activeOrder.header.subtotalAmount,
      currencyCode: "IDR" as const,
      environment:
        pb18Store.scenario === "demo"
          ? ("DEMO" as const)
          : ("PRODUCTION" as const),
    };
  }, [activeOrder, pb18Store.scenario]);

  const pb18Evaluated = useMemo(() => {
    if (!pb18OrderContext) {
      return { eligible: [], unavailable: [], hidden: [] };
    }
    return evaluateCatalogForOrder(pb18Store, pb18OrderContext);
  }, [pb18Store, pb18OrderContext]);

  const handlePayWithSelectedMethod = () => {
    if (!activeOrder || !selectedMethodId || !pb18OrderContext) return;
    setInlineError(null);

    const pb18Method = pb18Store.methods.find((m) => m.id === selectedMethodId);
    if (pb18Method) {
      const reval = revalidateMethodForPaymentInitiation(
        pb18Store,
        pb18Method.id,
        pb18OrderContext,
      );
      if (!reval.ok) {
        setInlineError(
          reval.errorMessage ??
            "Metode pembayaran tidak lagi tersedia di PB-18. Silakan pilih kanal lain.",
        );
        setSelectedMethodId(null);
        return;
      }

      const mappedCategory: "QRIS" | "VIRTUAL_ACCOUNT" | "EWALLET" =
        pb18Method.methodType === "QRIS"
          ? "QRIS"
          : pb18Method.methodType === "VIRTUAL_ACCOUNT"
            ? "VIRTUAL_ACCOUNT"
            : "EWALLET";

      const result = initiateSimulatedPayment(activeOrder, pb18Method.id, {
        id: pb18Method.id,
        name: pb18Method.displayName,
        category: mappedCategory,
        feeAmount: pb18Method.userFeeAmount,
      });
      if (!result.ok || !result.data) {
        setInlineError(
          result.errorMessage ?? "Gagal membuat instruksi pembayaran.",
        );
        return;
      }

      setActiveOrder(result.data);
      upsertOrder(result.data);
      setCountdownSeconds(30 * 60);
      setCopiedVa(false);
      setSubView("instr");
      return;
    }

    const result = initiateSimulatedPayment(activeOrder, selectedMethodId);
    if (!result.ok || !result.data) {
      setInlineError(
        result.errorMessage ?? "Gagal membuat instruksi pembayaran.",
      );
      return;
    }

    setActiveOrder(result.data);
    upsertOrder(result.data);
    setCountdownSeconds(30 * 60);
    setCopiedVa(false);
    setSubView("instr");
  };

  const handleSimulatePaymentResult = (
    outcome: "success_fast" | "success_delayed" | "failed" | "expired" | "mismatch",
  ) => {
    if (!activeOrder) return;
    setInlineError(null);

    if (outcome === "success_fast") {
      setSubView("proc");
      procTimerRef.current = window.setTimeout(() => {
        const res = applySimulatedPaymentOutcome(activeOrder, "success_fast");
        if (res.ok && res.data) {
          setActiveOrder(res.data);
          upsertOrder(res.data);
          setStep(3);
        } else {
          setInlineError(
            res.errorMessage ?? "Gagal memverifikasi aktivasi order.",
          );
          setSubView("instr");
        }
      }, 900);
      return;
    }

    const res = applySimulatedPaymentOutcome(activeOrder, outcome);
    if (!res.ok || !res.data) {
      setInlineError(res.errorMessage ?? "Gagal memperbarui status order.");
      return;
    }

    setActiveOrder(res.data);
    upsertOrder(res.data);

    if (outcome === "success_delayed") setSubView("slow");
    if (outcome === "failed") setSubView("failed");
    if (outcome === "expired") setSubView("exp");
    if (outcome === "mismatch") setSubView("review");
  };

  const handleRecheckFulfillment = () => {
    if (!activeOrder) return;
    setSubView("proc");
    procTimerRef.current = window.setTimeout(() => {
      const res = acknowledgeSimulatedFulfillment(activeOrder);
      if (res.ok && res.data) {
        setActiveOrder(res.data);
        upsertOrder(res.data);
        setStep(3);
      } else {
        setInlineError(res.errorMessage ?? "Aktivasi masih diproses.");
        setSubView("slow");
      }
    }, 700);
  };

  const handleConfirmCancelOrder = () => {
    setCancelModalOpen(false);
    if (!activeOrder) return;

    const res = cancelSimulatedOrder(activeOrder);
    if (!res.ok || !res.data) {
      setInlineError(res.errorMessage ?? "Order tidak dapat dibatalkan.");
      return;
    }

    setActiveOrder(res.data);
    upsertOrder(res.data);
    setSubView("cancelled");
  };

  const handleCopyVa = () => {
    const code = activeOrder?.paymentSummary.instructionCode;
    if (!code) return;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code.replace(/\s+/g, "")).catch(() => {});
    }
    setCopiedVa(true);
    window.setTimeout(() => setCopiedVa(false), 2000);
  };

  const drawerOrder = useMemo(
    () => orders.find((o) => o.header.id === drawerOrderId) ?? null,
    [orders, drawerOrderId],
  );

  const selectedMethod = useMemo(() => {
    const fromPb18 = pb18Store.methods.find((m) => m.id === selectedMethodId);
    if (fromPb18) {
      const category: "QRIS" | "VIRTUAL_ACCOUNT" | "EWALLET" =
        fromPb18.methodType === "QRIS"
          ? "QRIS"
          : fromPb18.methodType === "VIRTUAL_ACCOUNT"
            ? "VIRTUAL_ACCOUNT"
            : "EWALLET";
      return {
        id: fromPb18.id,
        name: fromPb18.displayName,
        description: fromPb18.description ?? "",
        category,
        active: fromPb18.lifecycleStatus === "ACTIVE",
      };
    }
    return PAYMENT_METHOD_CATALOG.find((m) => m.id === selectedMethodId) ?? null;
  }, [pb18Store.methods, selectedMethodId]);

  const stepLabels = ["Ringkasan Order", "Pembayaran", "Selesai"];

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
      {/* Banner DEMO / SIMULASI permanen (WF-17 §4, AC-43) */}
      <div
        role="status"
        className="flex items-center justify-center gap-2 bg-[#FEF3C7] px-3 py-2 text-center text-xs font-semibold text-[#92400E]"
      >
        <FlaskConical className="h-4 w-4 shrink-0" strokeWidth={2} />
        <span>
          MODE DEMO / SIMULASI — tidak ada dana nyata yang diproses dan tidak
          ada akses yang benar-benar diaktifkan.
        </span>
      </div>

      {/* Header navigasi */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center gap-3 px-4 py-2">
          <BrandLogo className="py-1" />

          <nav
            aria-label="Navigasi checkout dan riwayat order"
            className="flex items-center gap-1"
          >
            <button
              type="button"
              onClick={() => setActiveTab("checkout")}
              aria-current={activeTab === "checkout" ? "page" : undefined}
              className={`inline-flex min-h-12 items-center rounded-xl px-3.5 text-sm font-semibold transition ${
                activeTab === "checkout"
                  ? "bg-[#F0FDFA] text-[#0D9488]"
                  : "text-[#475569] hover:bg-[#F9FAFB]"
              }`}
            >
              Checkout
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              aria-current={activeTab === "history" ? "page" : undefined}
              className={`inline-flex min-h-12 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition ${
                activeTab === "history"
                  ? "bg-[#F0FDFA] text-[#0D9488]"
                  : "text-[#475569] hover:bg-[#F9FAFB]"
              }`}
            >
              <span>Riwayat Order</span>
              <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-[#0F172A]/10 px-1.5 py-0.5 text-xs font-bold tabular-nums text-[#0F172A]">
                {orders.length}
              </span>
            </button>
            <Link
              href="/paket"
              className="hidden min-h-12 items-center rounded-xl px-3 text-sm font-semibold text-[#475569] hover:bg-[#F9FAFB] md:inline-flex"
            >
              Katalog Paket
            </Link>
            <Link
              href="/dashboard"
              className="hidden min-h-12 items-center rounded-xl px-3 text-sm font-semibold text-[#475569] hover:bg-[#F9FAFB] md:inline-flex"
            >
              Dashboard
            </Link>
          </nav>

          <div className="ml-auto flex items-center gap-2.5">
            <span className="inline-flex items-center rounded-full bg-[#F0FDFA] px-2.5 py-1 text-xs font-semibold text-[#0D9488]">
              {offer.currentUserPlan}
            </span>
            <span className="hidden items-center gap-2 text-sm font-medium text-[#0F172A] sm:flex">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#0F172A] text-xs font-bold text-white">
                NK
              </span>
              <span>Nadia K.</span>
            </span>
          </div>
        </div>
      </header>

      {/* Konten utama */}
      <main
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-16"
        aria-live="polite"
      >
        {activeTab === "checkout" ? (
          <div>
            {/* Stepper 3 langkah */}
            <ol
              className="mb-6 flex items-center gap-2"
              aria-label="Langkah checkout"
            >
              {stepLabels.map((label, idx) => {
                const n = (idx + 1) as StepNumber;
                const isActive = step === n;
                const isDone = step > n;
                return (
                  <li
                    key={label}
                    aria-current={isActive ? "step" : undefined}
                    className={`flex items-center gap-2 ${
                      idx < 2 ? "flex-1" : ""
                    }`}
                  >
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${
                        isDone
                          ? "bg-[#0D9488] text-white"
                          : isActive
                            ? "bg-[#0F172A] text-white"
                            : "bg-[#E2E8F0] text-[#475569]"
                      }`}
                    >
                      {isDone ? (
                        <Check className="h-4 w-4" strokeWidth={2} />
                      ) : (
                        n
                      )}
                    </span>
                    <span
                      className={`text-sm font-semibold ${
                        isActive ? "text-[#0F172A]" : "text-[#475569]"
                      } ${isActive ? "" : "hidden sm:inline"}`}
                    >
                      {label}
                    </span>
                    {idx < 2 && (
                      <span className="h-px flex-1 bg-[#E2E8F0]" />
                    )}
                  </li>
                );
              })}
            </ol>

            {/* Panel Simulasi (khusus demo) */}
            <details className="mb-5 rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-4">
              <summary className="flex min-h-8 cursor-pointer items-center gap-2 text-sm font-semibold text-[#0F172A]">
                <SlidersHorizontal
                  className="h-4 w-4 text-[#0D9488]"
                  strokeWidth={2}
                />
                Panel Simulasi (khusus demo PB-17)
              </summary>
              <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[#475569]">
                    Skenario checkout
                  </span>
                  <select
                    value={scenarioKey}
                    onChange={(event) =>
                      handleSelectScenario(
                        event.target.value as CheckoutScenarioKey,
                      )
                    }
                    className="min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
                  >
                    {(
                      Object.entries(CHECKOUT_SCENARIOS) as [
                        CheckoutScenarioKey,
                        CheckoutOfferScenario,
                      ][]
                    ).map(([key, item]) => (
                      <option key={key} value={key}>
                        {item.badgeLabel} — {item.name} (
                        {formatRupiah(item.priceAmount)})
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex flex-wrap items-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSessionValid(false)}
                    className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                  >
                    Simulasikan sesi berakhir
                  </button>
                  <button
                    type="button"
                    onClick={handleSimulatePriceChange}
                    className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                  >
                    Simulasikan harga berubah
                  </button>
                  <button
                    type="button"
                    onClick={() => resetCheckout(scenarioKey)}
                    className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                  >
                    Ulangi dari awal
                  </button>
                </div>
              </div>
            </details>

            {inlineError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-4 text-sm text-[#92400E]"
              >
                <TriangleAlert
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]"
                  strokeWidth={2}
                />
                <p>{inlineError}</p>
              </div>
            )}

            {/* Grid 2 kolom desktop; di mobile Ringkasan Order di atas konten (order-first lg:order-last) */}
            <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
              {/* Sidebar Ringkasan Order */}
              <div className="order-first lg:order-last">
                <OrderSummarySidebar offer={offer} activeOrder={activeOrder} />
              </div>

              {/* Konten langkah aktif */}
              <div className="order-last space-y-4 lg:order-first">
                {isSkeletonLoading ? (
                  <div
                    aria-label="Memuat ringkasan order"
                    className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-6"
                  >
                    <div className="h-4 w-32 animate-pulse rounded-lg bg-[#E2E8F0]" />
                    <div className="h-8 w-64 animate-pulse rounded-lg bg-[#E2E8F0]" />
                    <div className="h-4 w-full animate-pulse rounded-lg bg-[#E2E8F0]" />
                    <div className="grid gap-3 pt-2 sm:grid-cols-2">
                      <div className="h-10 animate-pulse rounded-lg bg-[#E2E8F0]" />
                      <div className="h-10 animate-pulse rounded-lg bg-[#E2E8F0]" />
                    </div>
                  </div>
                ) : (
                  <>
                    {/* LANGKAH 1: RINGKASAN ORDER */}
                    {step === 1 && (
                      <div className="space-y-4">
                        {priceChangedNotice && (
                          <div
                            role="status"
                            className="flex gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-4 text-sm text-[#92400E]"
                          >
                            <RefreshCw
                              className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]"
                              strokeWidth={2}
                            />
                            <div>
                              <p className="font-semibold">
                                Harga telah diperbarui
                              </p>
                              <p className="mt-0.5 leading-relaxed">
                                Harga {offer.name} diperbarui menjadi{" "}
                                <strong className="tabular-nums">
                                  {formatRupiah(offer.priceAmount)}
                                </strong>{" "}
                                ({offer.versionLabel}). Silakan tinjau ulang dan
                                centang persetujuan sebelum melanjutkan.
                              </p>
                            </div>
                          </div>
                        )}

                        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wide text-[#0D9488]">
                                {offer.badgeLabel}
                              </p>
                              <h1 className="mt-1 font-heading text-2xl font-bold leading-tight text-[#0F172A] sm:text-[28px]">
                                {offer.name}
                              </h1>
                              <p className="mt-1 text-sm leading-relaxed text-[#475569]">
                                {offer.subtitle}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="font-heading text-2xl font-bold tabular-nums text-[#0F172A]">
                                {formatRupiah(offer.priceAmount)}
                              </p>
                              <p className="text-xs text-[#475569]">
                                {offer.orderType === "SUBSCRIPTION"
                                  ? "/ 30 hari"
                                  : "sekali bayar"}
                              </p>
                            </div>
                          </div>

                          <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                            {offer.benefits.map((benefit) => (
                              <li
                                key={benefit}
                                className="flex items-start gap-2 text-sm text-[#0F172A]"
                              >
                                <CheckCircle2
                                  className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]"
                                  strokeWidth={2}
                                />
                                <span>{benefit}</span>
                              </li>
                            ))}
                          </ul>
                        </section>

                        {/* Notice kontekstual (Upgrade amber / Manual renewal teal / Content teal) */}
                        {offer.subscriptionAction === "UPGRADE" ? (
                          <div className="flex gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-4 text-sm">
                            <Info
                              className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]"
                              strokeWidth={2}
                            />
                            <div className="text-[#92400E]">
                              <p className="font-semibold">
                                Baca sebelum upgrade
                              </p>
                              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                                <li>
                                  {offer.name} aktif setelah pembayaran
                                  terverifikasi dan aktivasi dikonfirmasi.
                                </li>
                                <li>
                                  Masa paket sebelumnya berakhir saat paket baru
                                  aktif.
                                </li>
                                <li>
                                  Tidak ada prorata otomatis — sisa hari paket
                                  lama tidak dikonversi.
                                </li>
                              </ul>
                            </div>
                          </div>
                        ) : offer.orderType === "SUBSCRIPTION" ? (
                          <div className="flex gap-3 rounded-xl border border-[#0D9488]/30 bg-[#F0FDFA] p-4 text-sm">
                            <HandCoins
                              className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]"
                              strokeWidth={2}
                            />
                            <div>
                              <p className="font-semibold text-[#0D9488]">
                                Perpanjangan Manual — Tidak Ada Auto-Debit
                                Otomatis
                              </p>
                              <p className="mt-0.5 leading-relaxed text-[#475569]">
                                {offer.contextNote}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="flex gap-3 rounded-xl border border-[#0D9488]/30 bg-[#F0FDFA] p-4 text-sm">
                            <BookOpenCheck
                              className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]"
                              strokeWidth={2}
                            />
                            <p className="leading-relaxed text-[#475569]">
                              {offer.contextNote}
                            </p>
                          </div>
                        )}

                        {/* Persetujuan S&K & CTA Buat Order */}
                        <section className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
                          <label className="flex min-h-12 cursor-pointer items-start gap-3">
                            <input
                              type="checkbox"
                              checked={termsAccepted}
                              onChange={(event) =>
                                setTermsAccepted(event.target.checked)
                              }
                              className="mt-1 h-5 w-5 shrink-0 accent-[#0D9488]"
                            />
                            <span className="text-sm leading-relaxed text-[#0F172A]">
                              Saya telah meninjau ringkasan order dan menyetujui{" "}
                              <strong className="font-semibold text-[#0D9488]">
                                Syarat &amp; Ketentuan ({PB17_TERMS_VERSION})
                              </strong>
                              . Saya memahami pembayaran ini untuk layanan
                              edukasi OrcaPedia, bukan pembelian reksa dana.
                            </span>
                          </label>

                          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
                            <button
                              type="button"
                              onClick={() => setActiveTab("history")}
                              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              disabled={!termsAccepted}
                              onClick={handleConfirmCreateOrder}
                              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75] disabled:cursor-not-allowed disabled:bg-[#CBD5E1]"
                            >
                              <LockKeyhole className="h-4 w-4" strokeWidth={2} />
                              Konfirmasi &amp; Buat Order
                            </button>
                          </div>

                          <p className="text-xs text-[#475569]">
                            Order baru dibuat setelah Anda menekan konfirmasi.
                            Mengirim ulang tidak membuat order ganda
                            (idempoten).
                          </p>
                        </section>
                      </div>
                    )}

                    {/* LANGKAH 2: PEMBAYARAN */}
                    {step === 2 && activeOrder && (
                      <div className="space-y-4">
                        {/* Header status ganda Order (PB-17) vs Pembayaran (PB-19) */}
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-5">
                          <div>
                            <p className="text-xs text-[#475569]">
                              No. Order · Invoice
                            </p>
                            <p className="font-semibold tabular-nums text-[#0F172A]">
                              {activeOrder.header.orderNumber} ·{" "}
                              {activeOrder.header.invoiceNumber}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs text-[#475569]">Order</span>
                            <OrderStatusBadge
                              status={activeOrder.header.orderStatus}
                            />
                            <span className="text-xs text-[#475569]">
                              Pembayaran
                            </span>
                            <PaymentStatusBadge
                              status={activeOrder.paymentSummary.paymentStatus}
                            />
                          </div>
                        </div>

                        {/* Sub-view pilih metode / gagal bayar */}
                        {(subView === "choose" || subView === "failed") && (
                          <>
                            {subView === "failed" && (
                              <div
                                role="status"
                                className="flex gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-4 text-sm text-[#92400E]"
                              >
                                <TriangleAlert
                                  className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]"
                                  strokeWidth={2}
                                />
                                <div>
                                  <p className="font-semibold">
                                    Pembayaran belum berhasil
                                  </p>
                                  <p className="mt-0.5 leading-relaxed">
                                    Order Anda masih berlaku. Coba metode yang
                                    sama atau pilih metode lain — tidak akan
                                    membuat order baru.
                                  </p>
                                </div>
                              </div>
                            )}

                            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                  <h1 className="font-heading text-xl font-bold text-[#0F172A]">
                                    Pilih metode pembayaran
                                  </h1>
                                  <p className="mt-1 text-sm text-[#475569]">
                                    Hanya metode yang lolos filter kelayakan
                                    katalog PB-18 yang dapat dipilih.
                                  </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-3">
                                  <Link
                                    href="/pembayaran"
                                    className="inline-flex min-h-12 items-center rounded-xl border border-[#0D9488] px-3 text-xs font-semibold text-[#0D9488] hover:bg-teal-50"
                                  >
                                    Buka Pembayaran PB-19 →
                                  </Link>
                                  <Link
                                    href="/metode-pembayaran"
                                    className="inline-flex min-h-12 items-center text-xs font-semibold text-[#0D9488] hover:underline"
                                  >
                                    Buka Konsol PB-18 →
                                  </Link>
                                </div>
                              </div>

                              <div className="mt-4">
                                <UserPaymentSelector
                                  eligible={pb18Evaluated.eligible}
                                  unavailable={pb18Evaluated.unavailable}
                                  selectedMethodId={selectedMethodId}
                                  onSelectMethod={(id) =>
                                    setSelectedMethodId(id)
                                  }
                                  compact
                                />
                              </div>

                              <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-between">
                                <button
                                  type="button"
                                  onClick={() => setCancelModalOpen(true)}
                                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                                >
                                  Batalkan Order
                                </button>
                                <button
                                  type="button"
                                  disabled={!selectedMethodId}
                                  onClick={handlePayWithSelectedMethod}
                                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75] disabled:cursor-not-allowed disabled:bg-[#CBD5E1]"
                                >
                                  <span className="tabular-nums">
                                    Bayar{" "}
                                    {formatRupiah(activeOrder.header.totalAmount)}
                                  </span>
                                  <ArrowRight
                                    className="h-4 w-4"
                                    strokeWidth={2}
                                  />
                                </button>
                              </div>
                            </section>
                          </>
                        )}

                        {/* Sub-view instruksi pembayaran */}
                        {subView === "instr" && selectedMethod && (
                          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h1 className="font-heading text-xl font-bold text-[#0F172A]">
                                Selesaikan pembayaran
                              </h1>
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
                                <Timer className="h-3.5 w-3.5" strokeWidth={2} />
                                Sisa waktu{" "}
                                <strong className="tabular-nums">
                                  {formatCountdown(countdownSeconds)}
                                </strong>
                              </span>
                            </div>

                            <div className="mt-4 grid items-center gap-5 sm:grid-cols-[auto_1fr]">
                              {selectedMethod.category === "QRIS" ? (
                                <div className="mx-auto grid h-44 w-44 place-items-center rounded-xl border border-[#E2E8F0] bg-white p-3">
                                  <svg
                                    viewBox="0 0 21 21"
                                    className="h-36 w-36"
                                    shapeRendering="crispEdges"
                                    aria-label="Kode QRIS simulasi"
                                  >
                                    {QR_CELLS.map((cell, index) => (
                                      <rect
                                        key={index}
                                        x={cell.x}
                                        y={cell.y}
                                        width="1"
                                        height="1"
                                        fill="#0F172A"
                                      />
                                    ))}
                                  </svg>
                                </div>
                              ) : (
                                <div className="rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-4">
                                  <p className="text-xs text-[#475569]">
                                    Nomor Virtual Account (simulasi)
                                  </p>
                                  <p className="mt-1 font-heading text-xl font-bold tracking-wide tabular-nums text-[#0F172A] sm:text-2xl">
                                    {activeOrder.paymentSummary.instructionCode}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={handleCopyVa}
                                    className="mt-2 inline-flex min-h-12 items-center gap-1.5 text-sm font-semibold text-[#0D9488] hover:underline"
                                  >
                                    <Copy className="h-4 w-4" strokeWidth={2} />
                                    {copiedVa
                                      ? "Nomor VA tersalin"
                                      : "Salin nomor"}
                                  </button>
                                </div>
                              )}

                              <div className="space-y-2 text-sm">
                                <p>
                                  <span className="text-[#475569]">Metode:</span>{" "}
                                  <strong className="text-[#0F172A]">
                                    {selectedMethod.name}
                                  </strong>
                                </p>
                                <p>
                                  <span className="text-[#475569]">
                                    Nominal tepat:
                                  </span>{" "}
                                  <strong className="tabular-nums text-[#0F172A]">
                                    {formatRupiah(activeOrder.header.totalAmount)}
                                  </strong>
                                </p>
                                <p>
                                  <span className="text-[#475569]">
                                    Referensi percobaan:
                                  </span>{" "}
                                  <span className="tabular-nums font-medium text-[#0F172A]">
                                    {activeOrder.paymentSummary.paymentReference}{" "}
                                    (#{activeOrder.paymentSummary.attemptCount})
                                  </span>
                                </p>
                                <p className="leading-relaxed text-[#475569]">
                                  Status berubah otomatis setelah pembayaran
                                  diverifikasi server (PB-19). Menutup halaman
                                  ini tidak membatalkan order.
                                </p>
                              </div>
                            </div>

                            {/* Panel simulasi hasil verifikasi PB-19 */}
                            <div className="mt-5 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F9FAFB] p-4">
                              <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                                <FlaskConical
                                  className="h-4 w-4 text-[#0D9488]"
                                  strokeWidth={2}
                                />
                                SIMULASIKAN HASIL VERIFIKASI PB-19 (hanya demo)
                              </p>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSimulatePaymentResult("success_fast")
                                  }
                                  className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0B7F75]"
                                >
                                  Sukses
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSimulatePaymentResult(
                                      "success_delayed",
                                    )
                                  }
                                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                                >
                                  Sukses, aktivasi tertunda
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSimulatePaymentResult("failed")
                                  }
                                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                                >
                                  Gagal
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSimulatePaymentResult("expired")
                                  }
                                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                                >
                                  Kedaluwarsa
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSimulatePaymentResult("mismatch")
                                  }
                                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#F59E0B]/50 bg-[#FFFBEB] px-4 text-sm font-semibold text-[#92400E] hover:bg-[#FEF3C7]"
                                >
                                  Mismatch (Review)
                                </button>
                              </div>
                            </div>

                            <div className="mt-4 flex flex-wrap justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => setSubView("choose")}
                                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                              >
                                Ganti metode
                              </button>
                              <button
                                type="button"
                                onClick={() => setCancelModalOpen(true)}
                                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                              >
                                Batalkan Order
                              </button>
                            </div>
                          </section>
                        )}

                        {/* Sub-view memproses konfirmasi aktivasi */}
                        {subView === "proc" && (
                          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
                            <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-[#E2E8F0] border-t-[#0D9488]" />
                            <h1 className="font-heading text-xl font-bold text-[#0F172A]">
                              Pembayaran diterima — mengaktifkan akses…
                            </h1>
                            <p className="mt-1 text-sm text-[#475569]">
                              Order baru ditandai Selesai setelah konfirmasi
                              aktivasi dari{" "}
                              {activeOrder.header.orderType === "SUBSCRIPTION"
                                ? "PB-20"
                                : "PB-16"}
                              .
                            </p>
                          </section>
                        )}

                        {/* Sub-view aktivasi tertunda (FULFILLMENT_PENDING) */}
                        {subView === "slow" && (
                          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
                            <div className="flex gap-3">
                              <Hourglass
                                className="mt-0.5 h-6 w-6 shrink-0 text-[#F59E0B]"
                                strokeWidth={2}
                              />
                              <div>
                                <h1 className="font-heading text-xl font-bold text-[#0F172A]">
                                  Pembayaran berhasil, aktivasi sedang diproses
                                </h1>
                                <p className="mt-1 text-sm leading-relaxed text-[#475569]">
                                  Dana Anda aman dan tercatat. Aktivasi biasanya
                                  selesai dalam beberapa menit; Anda tidak perlu
                                  membayar lagi.
                                </p>
                                <div className="mt-4 flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={handleRecheckFulfillment}
                                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
                                  >
                                    <RefreshCw
                                      className="h-4 w-4"
                                      strokeWidth={2}
                                    />
                                    Cek status aktivasi
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setActiveTab("history")}
                                    className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                                  >
                                    Lihat Riwayat Order
                                  </button>
                                </div>
                              </div>
                            </div>
                          </section>
                        )}

                        {/* Sub-view kedaluwarsa */}
                        {subView === "exp" && (
                          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
                            <div className="flex gap-3">
                              <ClockAlert
                                className="mt-0.5 h-6 w-6 shrink-0 text-[#F59E0B]"
                                strokeWidth={2}
                              />
                              <div>
                                <h1 className="font-heading text-xl font-bold text-[#0F172A]">
                                  Order sudah kedaluwarsa
                                </h1>
                                <p className="mt-1 text-sm leading-relaxed text-[#475569]">
                                  Batas pembayaran terlewati. Jika Anda sudah
                                  membayar, jangan bayar ulang — pembayaran akan
                                  kami tinjau. Selain itu, buat order baru untuk
                                  melanjutkan.
                                </p>
                                <div className="mt-4 flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={() => resetCheckout(scenarioKey)}
                                    className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
                                  >
                                    Buat Order Baru
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setActiveTab("history")}
                                    className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                                  >
                                    Lihat Riwayat
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSimulatePaymentResult("mismatch")
                                    }
                                    className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#F59E0B]/50 bg-[#FFFBEB] px-4 text-sm font-semibold text-[#92400E] hover:bg-[#FEF3C7]"
                                  >
                                    Simulasikan Late Payment
                                  </button>
                                </div>
                              </div>
                            </div>
                          </section>
                        )}

                        {/* Sub-view perlu ditinjau (REVIEW_REQUIRED) */}
                        {subView === "review" && (
                          <section className="rounded-2xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-6">
                            <div className="flex gap-3">
                              <ShieldAlert
                                className="mt-0.5 h-6 w-6 shrink-0 text-[#F59E0B]"
                                strokeWidth={2}
                              />
                              <div>
                                <h1 className="font-heading text-xl font-bold text-[#92400E]">
                                  Order perlu ditinjau (Rekonsiliasi)
                                </h1>
                                <p className="mt-1 text-sm leading-relaxed text-[#92400E]">
                                  {activeOrder.displayNote ??
                                    "Terdeteksi ketidaksesuaian nominal atau pembayaran masuk setelah batas waktu. Demi keamanan, akses tidak diaktifkan otomatis hingga rekonsiliasi selesai."}
                                </p>
                                <div className="mt-4 flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDrawerOrderId(activeOrder.header.id)
                                    }
                                    className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0F172A] px-5 text-sm font-semibold text-white hover:bg-[#1E293B]"
                                  >
                                    Lihat Detail &amp; Riwayat
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => resetCheckout(scenarioKey)}
                                    className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                                  >
                                    Buat Order Baru
                                  </button>
                                </div>
                              </div>
                            </div>
                          </section>
                        )}

                        {/* Sub-view dibatalkan */}
                        {subView === "cancelled" && (
                          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
                            <h1 className="font-heading text-xl font-bold text-[#0F172A]">
                              Order dibatalkan
                            </h1>
                            <p className="mt-1 text-sm leading-relaxed text-[#475569]">
                              Tidak ada tagihan yang berlaku dan tidak ada akses
                              yang diaktifkan.
                            </p>
                            <div className="mt-4 flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => resetCheckout(scenarioKey)}
                                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
                              >
                                Mulai Checkout Baru
                              </button>
                              <button
                                type="button"
                                onClick={() => setActiveTab("history")}
                                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                              >
                                Lihat Riwayat Order
                              </button>
                            </div>
                          </section>
                        )}

                        {/* Timeline append-only order_status_history */}
                        <details className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                          <summary className="min-h-8 cursor-pointer text-sm font-semibold text-[#0F172A]">
                            Riwayat status order ({activeOrder.history.length})
                          </summary>
                          <ol className="ml-2 mt-3 space-y-2.5 border-l-2 border-[#E2E8F0] pl-4 text-sm">
                            {activeOrder.history.map((entry) => (
                              <li key={entry.id} className="relative">
                                <span className="absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#0D9488]" />
                                <div className="flex flex-wrap items-center gap-2">
                                  <OrderStatusBadge status={entry.toStatus} />
                                  <span className="text-xs tabular-nums text-[#475569]">
                                    {formatTimeOnly(entry.createdAt)}
                                  </span>
                                </div>
                                {entry.note && (
                                  <p className="mt-1 text-xs text-[#475569]">
                                    {entry.note}
                                  </p>
                                )}
                              </li>
                            ))}
                          </ol>
                        </details>
                      </div>
                    )}

                    {/* LANGKAH 3: SELESAI (COMPLETED) */}
                    {step === 3 && activeOrder && (
                      <div className="space-y-4">
                        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center sm:p-8">
                          <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-[#F0FDFA] text-[#0D9488]">
                            <PartyPopper className="h-8 w-8" strokeWidth={2} />
                          </div>
                          <h1 className="font-heading text-2xl font-bold text-[#0F172A]">
                            {activeOrder.header.orderType === "SUBSCRIPTION"
                              ? `${activeOrder.item.itemNameSnapshot} sudah aktif`
                              : "Konten sudah ada di My Library"}
                          </h1>
                          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#475569]">
                            Terima kasih. Pembayaran terverifikasi dan akses
                            Anda telah dikonfirmasi.{" "}
                            <strong className="text-[#0F172A]">
                              (Simulasi — akses tidak benar-benar diaktifkan.)
                            </strong>
                          </p>

                          <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
                            <Link
                              href={
                                activeOrder.header.orderType === "SUBSCRIPTION"
                                  ? "/belajar/level-2"
                                  : "/my-library"
                              }
                              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
                            >
                              <GraduationCap
                                className="h-4 w-4"
                                strokeWidth={2}
                              />
                              {activeOrder.header.orderType === "SUBSCRIPTION"
                                ? "Mulai Belajar Level 2"
                                : "Buka di My Library"}
                            </Link>
                            <button
                              type="button"
                              onClick={() =>
                                setInvoiceModal({
                                  order: activeOrder,
                                  isReceipt: true,
                                })
                              }
                              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                            >
                              <FileText className="h-4 w-4" strokeWidth={2} />
                              Lihat Receipt
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveTab("history")}
                              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                            >
                              Riwayat Order
                            </button>
                          </div>
                        </section>

                        <details className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                          <summary className="min-h-8 cursor-pointer text-sm font-semibold text-[#0F172A]">
                            Riwayat status order ({activeOrder.history.length})
                          </summary>
                          <ol className="ml-2 mt-3 space-y-2.5 border-l-2 border-[#E2E8F0] pl-4 text-sm">
                            {activeOrder.history.map((entry) => (
                              <li key={entry.id} className="relative">
                                <span className="absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#0D9488]" />
                                <div className="flex flex-wrap items-center gap-2">
                                  <OrderStatusBadge status={entry.toStatus} />
                                  <span className="text-xs tabular-nums text-[#475569]">
                                    {formatTimeOnly(entry.createdAt)}
                                  </span>
                                </div>
                                {entry.note && (
                                  <p className="mt-1 text-xs text-[#475569]">
                                    {entry.note}
                                  </p>
                                )}
                              </li>
                            ))}
                          </ol>
                        </details>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* TAB RIWAYAT ORDER */
          <div>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="font-heading text-2xl font-bold text-[#0F172A]">
                  Riwayat Order
                </h1>
                <p className="mt-1 text-sm text-[#475569]">
                  Harga &amp; syarat mengikuti snapshot saat order dibuat.
                </p>
              </div>
              <button
                type="button"
                onClick={() => resetCheckout(scenarioKey)}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
              >
                <Plus className="h-4 w-4" strokeWidth={2} />
                Checkout Baru
              </button>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
              <div className="hidden grid-cols-[1.35fr_2fr_1fr_1.3fr_1.1fr] gap-3 border-b border-[#E2E8F0] bg-[#F9FAFB] px-5 py-3 text-xs font-semibold text-[#475569] md:grid">
                <span>No. Order</span>
                <span>Item</span>
                <span className="text-right">Total</span>
                <span>Status Order</span>
                <span>Pembayaran</span>
              </div>

              {orders.map((record) => (
                <button
                  key={record.header.id}
                  type="button"
                  onClick={() => setDrawerOrderId(record.header.id)}
                  className="grid min-h-16 w-full grid-cols-1 items-center gap-x-3 gap-y-1.5 border-b border-[#E2E8F0] px-5 py-4 text-left transition last:border-b-0 hover:bg-[#F9FAFB] md:grid-cols-[1.35fr_2fr_1fr_1.3fr_1.1fr]"
                >
                  <span className="text-sm font-semibold tabular-nums text-[#0F172A]">
                    {record.header.orderNumber}
                    <span className="block text-xs font-normal text-[#475569]">
                      {formatShortDate(record.header.createdAt)}
                    </span>
                  </span>
                  <span className="text-sm font-medium text-[#0F172A]">
                    {record.item.itemNameSnapshot}
                    <span className="block text-xs font-normal text-[#475569]">
                      {record.item.itemDescriptionSnapshot}
                    </span>
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-[#0F172A] md:text-right">
                    {formatRupiah(record.header.totalAmount)}
                  </span>
                  <span>
                    <OrderStatusBadge status={record.header.orderStatus} />
                  </span>
                  <span>
                    <PaymentStatusBadge
                      status={record.paymentSummary.paymentStatus}
                    />
                  </span>
                </button>
              ))}
            </div>

            <p className="mt-3 text-xs text-[#475569]">
              Status pembayaran bersumber dari penyedia pembayaran (PB-19) dan
              ditampilkan terpisah dari status order (PB-17).
            </p>
          </div>
        )}
      </main>

      {/* Footer kepatuhan */}
      <footer className="mt-auto bg-[#0F172A] text-slate-300">
        <div className="mx-auto grid max-w-6xl items-start gap-6 px-4 py-8 md:grid-cols-[auto_1fr]">
          <BrandLogo reverse />
          <p className="text-xs leading-relaxed">
            OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana.
            OrcaPedia{" "}
            <strong className="text-white">
              tidak menghimpun dana masyarakat
            </strong>
            , bukan APERD/Manajer Investasi, dan bukan penjual efek. Pembayaran
            di halaman ini hanya untuk layanan edukasi OrcaPedia — bukan
            pembelian unit penyertaan reksa dana. Kinerja masa lalu tidak
            menjamin kinerja masa depan. Invoice dan receipt bukan faktur pajak.
          </p>
        </div>
      </footer>

      {/* Drawer & Modals */}
      <OrderDetailDrawer
        order={drawerOrder}
        onClose={() => setDrawerOrderId(null)}
        onOpenInvoice={(order, isReceipt) =>
          setInvoiceModal({ order, isReceipt })
        }
        onCreateNewOrder={() => resetCheckout(scenarioKey)}
      />

      <InvoiceReceiptModal
        order={invoiceModal?.order ?? null}
        isReceipt={invoiceModal?.isReceipt ?? false}
        onClose={() => setInvoiceModal(null)}
      />

      <CancelOrderModal
        open={cancelModalOpen}
        onCancelClose={() => setCancelModalOpen(false)}
        onConfirmCancel={handleConfirmCancelOrder}
      />

      <SessionExpiredModal
        open={!sessionValid}
        onRelogin={() => setSessionValid(true)}
      />
    </div>
  );
}
