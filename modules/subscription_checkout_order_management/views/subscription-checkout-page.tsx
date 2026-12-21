"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  LogIn,
  PartyPopper,
  Plus,
  QrCode,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  Timer,
  TriangleAlert,
  Wallet,
  Wrench,
} from "lucide-react";
import { SiteHeader } from "@/shared/components/site-header";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { LegalDocumentModal } from "@/shared/components/legal-document-modal";
import type { LegalDocKey } from "@/shared/lib/legal-documents";
import { DemoBanner } from "@/shared/components/demo-banner";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import {
  CHECKOUT_SCENARIOS,
  formatRupiah,
  formatShortDate,
  formatTimeOnly,
  PB17_TERMS_VERSION,
  resolveHandoffScenario,
} from "../data/subscription-checkout";
import type {
  CheckoutOfferScenario,
  CheckoutScenarioKey,
  OrderActorType,
  OrderReasonCode,
  OrderRecord,
  OrderStatus,
  PaymentAttemptStatus,
  SubscriptionAction,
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
import type {
  PaymentAttemptDTO,
  PaymentMethodOptionDTO,
} from "@/modules/payment_processing_verification/types/payment-processing";

type PackageCode = "FREE" | "BASIC" | "PLUS" | "PREMIUM";

interface DbPackageInfo {
  packageCode: PackageCode;
  packageName: string;
  packageDescription: string;
  packageVersionId: string;
  versionNumber: number;
  priceAmount: number;
  termsSummary: string;
  benefits: Array<{ benefitCode: string; displayLabel: string }>;
}

interface DbOrderDTO {
  id: string;
  orderNumber: string;
  invoiceNumber: string;
  orderType: "SUBSCRIPTION" | "CONTENT_PURCHASE";
  orderStatus: OrderStatus;
  subscriptionAction: SubscriptionAction | null;
  checkoutMode: "SIMULATED" | "LIVE";
  subtotalAmount: number;
  discountAmount: number;
  feeAmount: number;
  taxAmount: number;
  totalAmount: number;
  currencyCode: string;
  termsVersion: string;
  expiresAt: string;
  createdAt: string;
  completedAt: string | null;
  item: {
    id: string;
    itemType: "SUBSCRIPTION_PACKAGE" | "LEVEL_3_LEARNING_UNIT";
    packageCodeSnapshot: string | null;
    itemNameSnapshot: string;
    itemVersionSnapshot: string | null;
    accessScopeSnapshot: string;
    unitPriceAmount: number;
    lineTotalAmount: number;
  } | null;
  statusHistory: Array<{
    id: string;
    fromStatus: OrderStatus | null;
    toStatus: OrderStatus;
    reasonCode: string;
    actorType: string;
    note: string | null;
    createdAt: string;
  }>;
}

const PLAN_RANK: Record<PackageCode, number> = {
  FREE: 0,
  BASIC: 1,
  PLUS: 2,
  PREMIUM: 3,
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "OP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function mapAttemptStatus(status?: PaymentAttemptDTO["paymentStatus"] | null): PaymentAttemptStatus {
  if (!status) return "NONE";
  if (status === "SUCCESS") return "Success";
  if (status === "FAILED") return "Failed";
  if (status === "EXPIRED") return "Expired";
  if (status === "CANCELED") return "Canceled";
  return "Pending";
}

function mapDbOrderToRecord(
  o: DbOrderDTO,
  userId: string,
  attempt?: PaymentAttemptDTO | null,
): OrderRecord {
  const isSub = o.orderType === "SUBSCRIPTION";
  const paymentStatus: PaymentAttemptStatus = attempt
    ? mapAttemptStatus(attempt.paymentStatus)
    : o.orderStatus === "COMPLETED" ||
        o.orderStatus === "PAYMENT_CONFIRMED" ||
        o.orderStatus === "FULFILLMENT_PENDING"
      ? "Success"
      : o.orderStatus === "CANCELLED"
        ? "Canceled"
        : o.orderStatus === "EXPIRED"
          ? "Expired"
          : o.orderStatus === "AWAITING_PAYMENT"
            ? "Pending"
            : "NONE";

  return {
    header: {
      id: o.id,
      orderNumber: o.orderNumber,
      userId,
      orderType: o.orderType,
      orderStatus: o.orderStatus,
      subscriptionAction: o.subscriptionAction,
      subtotalAmount: o.subtotalAmount,
      discountAmount: o.discountAmount,
      feeAmount: o.feeAmount,
      taxAmount: o.taxAmount,
      totalAmount: o.totalAmount,
      currencyCode: "IDR",
      idempotencyKey: o.id,
      invoiceNumber: o.invoiceNumber,
      invoiceIssuedAt: o.createdAt,
      invoiceDueAt: o.expiresAt,
      checkoutMode: o.checkoutMode,
      termsVersion: o.termsVersion,
      termsAcceptedAt: o.createdAt,
      expiresAt: o.expiresAt,
      completedAt: o.completedAt,
      cancelledAt: null,
      expiredAt: null,
      createdAt: o.createdAt,
      updatedAt: o.completedAt ?? o.createdAt,
    },
    item: {
      id: o.item?.id ?? `${o.id}-item`,
      orderId: o.id,
      itemType:
        o.item?.itemType ??
        (isSub ? "SUBSCRIPTION_PACKAGE" : "LEVEL_3_LEARNING_UNIT"),
      packageVersionId: null,
      purchaseOfferVersionId: null,
      learningUnitId: null,
      packageCodeSnapshot: o.item?.packageCodeSnapshot ?? null,
      itemNameSnapshot:
        o.item?.itemNameSnapshot ??
        (isSub ? "Paket Langganan OrcaPedia" : "Materi Level 3 Satuan"),
      itemDescriptionSnapshot: isSub
        ? `Langganan · ${o.subscriptionAction ?? "NEW"} · 1 bulan kalender`
        : "Konten Level 3 · Pembelian satuan",
      itemVersionSnapshot: o.item?.itemVersionSnapshot ?? "v1",
      benefitSnapshot: null,
      accessScopeSnapshot: isSub
        ? "SUBSCRIPTION_PERIOD"
        : "LEARNING_UNIT_LIFETIME_PURCHASE",
      quantity: 1,
      unitPriceAmount: o.item?.unitPriceAmount ?? o.totalAmount,
      lineDiscountAmount: 0,
      lineTotalAmount: o.item?.lineTotalAmount ?? o.totalAmount,
      currencyCode: "IDR",
      termsSnapshot: {
        schemaVersion: "1.0",
        termsVersion: o.termsVersion,
        accessType: isSub
          ? "Langganan Bulanan Manual"
          : "Pembelian Satuan Learning Unit Level 3",
        billingInterval: isSub ? "MONTHLY" : "ONE_TIME",
        manualRenewalOnly: true,
        educationOnlyDisclaimer:
          "Pembayaran ini hanya untuk layanan edukasi OrcaPedia, bukan pembelian unit penyertaan reksa dana.",
      },
      createdAt: o.createdAt,
    },
    history: o.statusHistory.map((h) => ({
      id: h.id,
      orderId: o.id,
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      reasonCode: h.reasonCode as OrderReasonCode,
      actorType: h.actorType as OrderActorType,
      actorReference: null,
      sourceEventId: null,
      correlationId: null,
      note: h.note,
      createdAt: h.createdAt,
    })),
    paymentSummary: {
      paymentStatus,
      paymentMethodId: attempt?.paymentMethodId ?? null,
      paymentMethodLabel: attempt?.paymentMethodNameSnapshot ?? null,
      paymentReference:
        attempt?.providerPaymentReference ??
        attempt?.paymentAttemptNumber ??
        null,
      attemptCount: attempt ? 1 : 0,
      instructionCode: attempt?.currentInstruction?.instructionValue ?? null,
      instructionExpiresAt: attempt?.expiresAt ?? null,
      paidAt: attempt?.paidAt ?? o.completedAt,
    },
  };
}

function buildOfferFromDbPackage(
  pkg: DbPackageInfo,
  currentPlanCode: PackageCode,
  currentPlanName: string,
  isPaidActive: boolean,
  forcedAction?: SubscriptionAction,
): CheckoutOfferScenario {
  const action: SubscriptionAction =
    forcedAction ??
    (!isPaidActive || currentPlanCode === "FREE"
      ? "NEW"
      : currentPlanCode === pkg.packageCode
        ? "RENEWAL"
        : PLAN_RANK[pkg.packageCode] > PLAN_RANK[currentPlanCode]
          ? "UPGRADE"
          : "NEW");

  const scenarioKey: CheckoutScenarioKey =
    action === "RENEWAL" ? "renewal" : action === "UPGRADE" ? "upgrade" : "new";

  const badgeLabel =
    action === "RENEWAL"
      ? "Perpanjang Manual"
      : action === "UPGRADE"
        ? "Upgrade Segera"
        : "Langganan Baru";

  const benefitLabels = pkg.benefits
    .map((b) => b.displayLabel)
    .filter((l) => l && !l.toLowerCase().includes("tidak termasuk"))
    .slice(0, 6);

  return {
    key: scenarioKey,
    orderType: "SUBSCRIPTION",
    subscriptionAction: action,
    itemType: "SUBSCRIPTION_PACKAGE",
    badgeLabel,
    name: `Paket ${pkg.packageName}`,
    subtitle: pkg.packageDescription,
    priceAmount: pkg.priceAmount,
    periodLabel: "1 bulan kalender",
    currentUserPlan: currentPlanName,
    versionLabel: `PKG-${pkg.packageCode} v${pkg.versionNumber}`,
    packageVersionId: pkg.packageVersionId,
    packageCode: pkg.packageCode,
    purchaseOfferVersionId: null,
    learningUnitId: null,
    benefits:
      benefitLabels.length > 0
        ? benefitLabels
        : CHECKOUT_SCENARIOS[scenarioKey].benefits,
    contextNote:
      action === "RENEWAL"
        ? `Perpanjangan manual paket ${pkg.packageName} untuk 1 bulan kalender berikutnya. Sisa masa aktif Anda tidak hilang dan tidak ada auto-debit.`
        : action === "UPGRADE"
          ? `Upgrade langsung ke Paket ${pkg.packageName} setelah pembayaran terverifikasi. Tanpa prorata otomatis dan tanpa auto-debit.`
          : "Masa aktif 1 bulan kalender sejak pembayaran terverifikasi dan aktivasi dikonfirmasi. Perpanjangan dilakukan manual — tidak ada auto-debit.",
    accessScope: "SUBSCRIPTION_PERIOD",
  };
}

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
  const searchParams = useSearchParams();
  const isPrototype = isPrototypeMode();

  const [authUser, setAuthUser] = useState<{
    id: string;
    fullName: string;
  } | null>(null);
  const [unauthenticated, setUnauthenticated] = useState(false);
  const [currentPlan, setCurrentPlan] = useState<{
    code: PackageCode;
    name: string;
    isPaidActive: boolean;
  }>({ code: "FREE", name: "Free", isPaidActive: false });
  const [dbPackages, setDbPackages] = useState<DbPackageInfo[]>([]);

  const [activeTab, setActiveTab] = useState<ActiveTab>("checkout");
  const [scenarioKey, setScenarioKey] = useState<CheckoutScenarioKey>("new");
  const [offer, setOffer] = useState<CheckoutOfferScenario>(
    CHECKOUT_SCENARIOS.new,
  );
  const [step, setStep] = useState<StepNumber>(1);
  const [subView, setSubView] = useState<PaymentSubView>("choose");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocKey | null>(null);
  const [priceChangedNotice, setPriceChangedNotice] = useState(false);
  const [sessionValid, setSessionValid] = useState(true);
  const [selectedMethodId, setSelectedMethodId] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    makeIdempotencyKey("new"),
  );
  const [activeOrder, setActiveOrder] = useState<OrderRecord | null>(null);
  const [activeAttempt, setActiveAttempt] = useState<PaymentAttemptDTO | null>(null);
  const [dbMethods, setDbMethods] = useState<PaymentMethodOptionDTO[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [isSkeletonLoading, setIsSkeletonLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState(30 * 60);
  const [copiedVa, setCopiedVa] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);

  // Modals & drawer
  const [drawerOrderId, setDrawerOrderId] = useState<string | null>(null);
  const [invoiceModal, setInvoiceModal] = useState<{
    order: OrderRecord;
    isReceipt: boolean;
  } | null>(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);

  const procTimerRef = useRef<number | null>(null);

  const refreshOrdersFromDb = useCallback(
    async (userId: string): Promise<OrderRecord[]> => {
      try {
        const res = await fetch("/api/orders", { cache: "no-store" });
        if (!res.ok) return [];
        const data = (await res.json()) as { ok?: boolean; orders?: DbOrderDTO[] };
        if (data.ok && Array.isArray(data.orders)) {
          const mapped = data.orders.map((o) => mapDbOrderToRecord(o, userId));
          setOrders(mapped);
          return mapped;
        }
      } catch {
        // biarkan list terakhir
      }
      return [];
    },
    [],
  );

  const refreshPaymentContext = useCallback(async (orderId: string) => {
    try {
      const res = await fetch(
        `/api/payments?orderId=${encodeURIComponent(orderId)}`,
        { cache: "no-store" },
      );
      if (!res.ok) return null;
      const data = (await res.json()) as {
        ok?: boolean;
        methods?: PaymentMethodOptionDTO[];
        attempts?: PaymentAttemptDTO[];
      };
      if (data.ok) {
        setDbMethods(data.methods ?? []);
        const firstEligible = (data.methods ?? []).find((m) => m.eligible);
        setSelectedMethodId((prev) =>
          prev && (data.methods ?? []).some((m) => m.id === prev && m.eligible)
            ? prev
            : (firstEligible?.id ?? null),
        );
        const latest = data.attempts?.[0] ?? null;
        if (latest) setActiveAttempt(latest);
        return { methods: data.methods ?? [], latestAttempt: latest };
      }
    } catch {
      // ignore
    }
    return null;
  }, []);

  const refreshSubscription = useCallback(async () => {
    try {
      const res = await fetch("/api/subscriptions", { cache: "no-store" });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        ok?: boolean;
        subscription?: {
          packageCode?: PackageCode;
          packageName?: string;
          subscriptionKind?: string;
          effectiveStatus?: string;
        };
      };
      if (data.ok && data.subscription) {
        const isPaidActive =
          data.subscription.subscriptionKind === "PAID" &&
          (data.subscription.effectiveStatus === "ACTIVE" ||
            data.subscription.effectiveStatus === "EXPIRING_SOON");
        const plan = {
          code: (isPaidActive ? data.subscription.packageCode : "FREE") ?? "FREE",
          name: isPaidActive ? (data.subscription.packageName ?? "Free") : "Free",
          isPaidActive,
        };
        setCurrentPlan(plan);
        return plan;
      }
    } catch {
      // ignore
    }
    return null;
  }, []);

  // Muat sesi, katalog paket DB, langganan aktif DB, dan riwayat order DB saat mount
  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      try {
        const [sessionRes, pkgRes, subRes, ordersRes] = await Promise.all([
          fetch("/api/auth/session", { cache: "no-store" }),
          fetch("/api/packages", { cache: "no-store" }),
          fetch("/api/subscriptions", { cache: "no-store" }),
          fetch("/api/orders", { cache: "no-store" }),
        ]);

        if (cancelled) return;

        let userInfo: { id: string; fullName: string } | null = null;
        if (sessionRes.ok) {
          const sData = (await sessionRes.json()) as {
            authenticated?: boolean;
            user?: { id: string; fullName: string };
          };
          if (sData.authenticated && sData.user) {
            userInfo = sData.user;
            setAuthUser(sData.user);
            setUnauthenticated(false);
          } else {
            setUnauthenticated(true);
          }
        } else if (sessionRes.status === 401) {
          setUnauthenticated(true);
        }

        let pkgs: DbPackageInfo[] = [];
        if (pkgRes.ok) {
          const pData = (await pkgRes.json()) as {
            ok?: boolean;
            packages?: Array<{
              packageCode: PackageCode;
              packageName: string;
              packageDescription: string;
              version?: {
                packageVersionId: string;
                versionNumber: number;
                priceAmount: number;
                termsSummary: string;
                benefits?: Array<{ benefitCode: string; displayLabel: string }>;
              };
            }>;
          };
          if (pData.ok && Array.isArray(pData.packages)) {
            pkgs = pData.packages
              .filter((p) => p.version?.packageVersionId)
              .map((p) => ({
                packageCode: p.packageCode,
                packageName: p.packageName,
                packageDescription: p.packageDescription,
                packageVersionId: p.version!.packageVersionId,
                versionNumber: p.version!.versionNumber,
                priceAmount: p.version!.priceAmount,
                termsSummary: p.version!.termsSummary,
                benefits: p.version!.benefits ?? [],
              }));
            setDbPackages(pkgs);
          }
        }

        let plan = { code: "FREE" as PackageCode, name: "Free", isPaidActive: false };
        if (subRes.ok) {
          const subData = (await subRes.json()) as {
            ok?: boolean;
            subscription?: {
              packageCode?: PackageCode;
              packageName?: string;
              subscriptionKind?: string;
              effectiveStatus?: string;
            };
          };
          if (subData.ok && subData.subscription) {
            const isPaidActive =
              subData.subscription.subscriptionKind === "PAID" &&
              (subData.subscription.effectiveStatus === "ACTIVE" ||
                subData.subscription.effectiveStatus === "EXPIRING_SOON");
            plan = {
              code: (isPaidActive ? subData.subscription.packageCode : "FREE") ?? "FREE",
              name: isPaidActive ? (subData.subscription.packageName ?? "Free") : "Free",
              isPaidActive,
            };
            setCurrentPlan(plan);
          }
        }

        if (ordersRes.ok && userInfo) {
          const oData = (await ordersRes.json()) as { ok?: boolean; orders?: DbOrderDTO[] };
          if (oData.ok && Array.isArray(oData.orders)) {
            setOrders(oData.orders.map((o) => mapDbOrderToRecord(o, userInfo!.id)));
          }
        }

        // Resolve offer: URL query > sessionStorage handoff > default PLUS
        const qPkg = searchParams.get("package")?.toUpperCase() as PackageCode | undefined;
        const qVerId = searchParams.get("packageVersionId");
        const qAction = searchParams.get("action")?.toUpperCase() as SubscriptionAction | undefined;
        const validAction =
          qAction === "NEW" || qAction === "RENEWAL" || qAction === "UPGRADE"
            ? qAction
            : undefined;
        const handoff = resolveHandoffScenario();

        const targetCode: PackageCode | null =
          qPkg && (qPkg === "BASIC" || qPkg === "PLUS" || qPkg === "PREMIUM")
            ? qPkg
            : handoff?.packageCode === "BASIC" ||
                handoff?.packageCode === "PLUS" ||
                handoff?.packageCode === "PREMIUM"
              ? (handoff.packageCode as PackageCode)
              : null;

        if (handoff?.orderType === "CONTENT_PURCHASE" && !qPkg) {
          setScenarioKey("content");
          setOffer({ ...handoff, currentUserPlan: plan.name });
          setIdempotencyKey(makeIdempotencyKey("content"));
        } else {
          const matchedPkg =
            (qVerId ? pkgs.find((p) => p.packageVersionId === qVerId) : undefined) ??
            (targetCode ? pkgs.find((p) => p.packageCode === targetCode) : undefined) ??
            pkgs.find((p) => p.packageCode === "PLUS") ??
            pkgs.find((p) => p.packageCode !== "FREE");

          if (matchedPkg) {
            const built = buildOfferFromDbPackage(
              matchedPkg,
              plan.code,
              plan.name,
              plan.isPaidActive,
              validAction,
            );
            setScenarioKey(built.key);
            setOffer(built);
            setIdempotencyKey(makeIdempotencyKey(built.key));
          } else if (handoff) {
            setScenarioKey(handoff.key);
            setOffer({ ...handoff, currentUserPlan: plan.name });
            setIdempotencyKey(makeIdempotencyKey(handoff.key));
          }
        }
      } catch {
        setInlineError("Gagal memuat data checkout dari server. Periksa koneksi Anda.");
      } finally {
        if (!cancelled) setIsSkeletonLoading(false);
      }
    };

    void init();
    return () => {
      cancelled = true;
    };
  }, [searchParams]);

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
      return exists
        ? prev.map((o) => (o.header.id === updated.header.id ? updated : o))
        : [updated, ...prev];
    });
  };

  const resetCheckout = (nextKey: CheckoutScenarioKey = scenarioKey) => {
    if (procTimerRef.current) {
      window.clearTimeout(procTimerRef.current);
      procTimerRef.current = null;
    }
    setScenarioKey(nextKey);
    const targetCode: PackageCode =
      nextKey === "renewal" ? "BASIC" : "PLUS";
    const matchedDb = dbPackages.find((p) => p.packageCode === targetCode);
    if (nextKey !== "content" && matchedDb) {
      setOffer(
        buildOfferFromDbPackage(
          matchedDb,
          currentPlan.code,
          currentPlan.name,
          currentPlan.isPaidActive,
          nextKey === "renewal" ? "RENEWAL" : nextKey === "upgrade" ? "UPGRADE" : "NEW",
        ),
      );
    } else {
      setOffer({ ...CHECKOUT_SCENARIOS[nextKey], currentUserPlan: currentPlan.name });
    }
    setStep(1);
    setSubView("choose");
    setTermsAccepted(false);
    setPriceChangedNotice(false);
    setSelectedMethodId(null);
    setActiveOrder(null);
    setActiveAttempt(null);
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

  const handleConfirmCreateOrder = async () => {
    if (!termsAccepted || isSubmitting) return;
    if (!sessionValid || unauthenticated || !authUser) {
      setSessionValid(false);
      return;
    }
    setInlineError(null);
    setIsSubmitting(true);

    try {
      let resolvedPackageVersionId = offer.packageVersionId;
      if (offer.orderType === "SUBSCRIPTION" && offer.packageCode) {
        const dbMatch = dbPackages.find(
          (p) => p.packageCode === offer.packageCode,
        );
        if (dbMatch) {
          resolvedPackageVersionId = dbMatch.packageVersionId;
        }
      }

      const payload =
        offer.orderType === "SUBSCRIPTION"
          ? {
              orderType: "SUBSCRIPTION" as const,
              subscriptionAction: offer.subscriptionAction ?? "NEW",
              packageVersionId: resolvedPackageVersionId,
              idempotencyKey,
              termsVersion: PB17_TERMS_VERSION,
            }
          : {
              orderType: "CONTENT_PURCHASE" as const,
              purchaseOfferVersionId: offer.purchaseOfferVersionId,
              idempotencyKey,
              termsVersion: PB17_TERMS_VERSION,
            };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        setSessionValid(false);
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        order?: { id: string; orderNumber: string };
      };
      if (!res.ok || !data.ok || !data.order?.id) {
        setInlineError(data.message ?? "Order belum dapat dibuat saat ini.");
        return;
      }

      const refreshed = await refreshOrdersFromDb(authUser.id);
      const found = refreshed.find((o) => o.header.id === data.order!.id) ?? null;
      if (found) {
        setActiveOrder(found);
      }
      await refreshPaymentContext(data.order.id);
      setStep(2);
      setSubView("choose");
    } catch {
      setInlineError("Terjadi gangguan jaringan saat membuat pesanan.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePayWithSelectedMethod = async () => {
    if (!activeOrder || !selectedMethodId || !authUser || isSubmitting) return;
    setInlineError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/payments/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: activeOrder.header.id,
          paymentMethodId: selectedMethodId,
          idempotencyKey: makeIdempotencyKey("pay"),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        attempt?: PaymentAttemptDTO;
      };
      if (!res.ok || !data.ok || !data.attempt) {
        setInlineError(data.message ?? "Gagal membuat instruksi pembayaran.");
        return;
      }

      setActiveAttempt(data.attempt);
      const refreshed = await refreshOrdersFromDb(authUser.id);
      const dbOrder = refreshed.find((o) => o.header.id === activeOrder.header.id);
      if (dbOrder) {
        const updated = {
          ...dbOrder,
          paymentSummary: {
            paymentStatus: mapAttemptStatus(data.attempt.paymentStatus),
            paymentMethodId: data.attempt.paymentMethodId,
            paymentMethodLabel: data.attempt.paymentMethodNameSnapshot,
            paymentReference:
              data.attempt.providerPaymentReference ??
              data.attempt.paymentAttemptNumber,
            attemptCount: 1,
            instructionCode: data.attempt.currentInstruction?.instructionValue ?? null,
            instructionExpiresAt: data.attempt.expiresAt,
            paidAt: data.attempt.paidAt,
          },
        };
        setActiveOrder(updated);
        upsertOrder(updated);
      }

      if (data.attempt.expiresAt) {
        const diffSec = Math.floor(
          (new Date(data.attempt.expiresAt).getTime() - Date.now()) / 1000,
        );
        setCountdownSeconds(Math.max(0, diffSec));
      } else {
        setCountdownSeconds(30 * 60);
      }
      setCopiedVa(false);
      setSubView("instr");
    } catch {
      setInlineError("Terjadi gangguan jaringan saat menyiapkan pembayaran.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSimulatePaymentResult = async (
    outcome: "success_fast" | "success_delayed" | "failed" | "expired" | "mismatch",
  ) => {
    if (!activeOrder || !activeAttempt || !authUser || isSubmitting) return;
    setInlineError(null);
    setIsSubmitting(true);

    try {
      const scenarioMap = {
        success_fast: "SUCCESS",
        success_delayed: "SUCCESS",
        failed: "FAILED",
        expired: "EXPIRED",
        mismatch: "AMOUNT_MISMATCH",
      } as const;

      if (outcome === "success_fast") {
        setSubView("proc");
      }

      const res = await fetch("/api/payments/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId: activeAttempt.id,
          scenario: scenarioMap[outcome],
          ...(outcome === "success_delayed" ? { skipAutoFulfill: true } : {}),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        orderStatus?: OrderStatus;
        attempt?: PaymentAttemptDTO;
        fulfilled?: boolean;
      };

      if (data.attempt) {
        setActiveAttempt(data.attempt);
      }

      // Jika fallback server belum auto-complete, jalankan aktivasi eksplisit
      if (
        outcome === "success_fast" &&
        res.ok &&
        data.ok &&
        (data.orderStatus === "PAYMENT_CONFIRMED" ||
          data.orderStatus === "FULFILLMENT_PENDING")
      ) {
        if (activeOrder.header.orderType === "SUBSCRIPTION") {
          await fetch("/api/subscriptions/fulfill", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: activeOrder.header.id,
              approvedUpgradePolicy: true,
            }),
          });
        } else {
          await fetch("/api/my-library", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: activeOrder.header.id,
              verifiedPaymentEventId: `evt-fallback-${activeAttempt.id}`,
              paymentReference:
                data.attempt?.providerPaymentReference ??
                activeAttempt.paymentAttemptNumber,
            }),
          });
        }
      }

      const [refreshedOrders] = await Promise.all([
        refreshOrdersFromDb(authUser.id),
        refreshSubscription(),
      ]);
      const updatedDbOrder = refreshedOrders.find(
        (o) => o.header.id === activeOrder.header.id,
      );
      if (updatedDbOrder) {
        const merged: OrderRecord = {
          ...updatedDbOrder,
          paymentSummary: {
            ...updatedDbOrder.paymentSummary,
            paymentStatus: mapAttemptStatus(data.attempt?.paymentStatus),
            paymentMethodId: data.attempt?.paymentMethodId ?? updatedDbOrder.paymentSummary.paymentMethodId,
            paymentMethodLabel:
              data.attempt?.paymentMethodNameSnapshot ??
              updatedDbOrder.paymentSummary.paymentMethodLabel,
            paymentReference:
              data.attempt?.providerPaymentReference ??
              data.attempt?.paymentAttemptNumber ??
              updatedDbOrder.paymentSummary.paymentReference,
            paidAt: data.attempt?.paidAt ?? updatedDbOrder.paymentSummary.paidAt,
          },
        };
        setActiveOrder(merged);
        upsertOrder(merged);
      }

      if (!res.ok) {
        setInlineError(data.message ?? "Gagal memverifikasi pembayaran.");
        setSubView("instr");
        return;
      }

      if (outcome === "success_fast") setStep(3);
      if (outcome === "success_delayed") setSubView("slow");
      if (outcome === "failed") setSubView("failed");
      if (outcome === "expired") setSubView("exp");
      if (outcome === "mismatch") setSubView("review");
    } catch {
      setInlineError("Terjadi gangguan jaringan saat memproses verifikasi.");
      setSubView("instr");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRecheckFulfillment = async () => {
    if (!activeOrder || !authUser || isSubmitting) return;
    setInlineError(null);
    setSubView("proc");
    setIsSubmitting(true);

    try {
      if (activeOrder.header.orderType === "SUBSCRIPTION") {
        const res = await fetch("/api/subscriptions/fulfill", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: activeOrder.header.id,
            approvedUpgradePolicy: true,
          }),
        });
        const data = (await res.json()) as { ok?: boolean; message?: string };
        if (!res.ok || !data.ok) {
          setInlineError(data.message ?? "Aktivasi langganan masih diproses.");
          setSubView("slow");
          return;
        }
      } else {
        const res = await fetch("/api/my-library", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: activeOrder.header.id,
            verifiedPaymentEventId: `evt-recheck-${activeAttempt?.id ?? activeOrder.header.id}`,
            paymentReference:
              activeAttempt?.providerPaymentReference ??
              activeAttempt?.paymentAttemptNumber ??
              activeOrder.header.orderNumber,
          }),
        });
        const data = (await res.json()) as { ok?: boolean; message?: string };
        if (!res.ok || !data.ok) {
          setInlineError(data.message ?? "Aktivasi konten masih diproses.");
          setSubView("slow");
          return;
        }
      }

      const [refreshedOrders] = await Promise.all([
        refreshOrdersFromDb(authUser.id),
        refreshSubscription(),
      ]);
      const updated = refreshedOrders.find(
        (o) => o.header.id === activeOrder.header.id,
      );
      if (updated) {
        setActiveOrder(updated);
        upsertOrder(updated);
      }
      setStep(3);
    } catch {
      setInlineError("Aktivasi belum dapat dikonfirmasi. Coba lagi.");
      setSubView("slow");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmCancelOrder = async () => {
    setCancelModalOpen(false);
    if (!activeOrder || !authUser) return;
    setInlineError(null);

    try {
      const res = await fetch("/api/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: activeOrder.header.id,
          toStatus: "CANCELLED",
          reasonCode: "USER_CANCELLED",
          actorType: "USER",
          note: "Dibatalkan oleh pengguna sebelum pembayaran.",
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        setInlineError(data.message ?? "Order tidak dapat dibatalkan.");
        return;
      }
      const refreshed = await refreshOrdersFromDb(authUser.id);
      const updated = refreshed.find((o) => o.header.id === activeOrder.header.id);
      if (updated) setActiveOrder(updated);
      setSubView("cancelled");
    } catch {
      setInlineError("Gagal membatalkan order. Coba lagi.");
    }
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
    const found = dbMethods.find((m) => m.id === selectedMethodId);
    if (!found) return null;
    const category: "QRIS" | "VIRTUAL_ACCOUNT" | "EWALLET" =
      found.methodType === "QRIS"
        ? "QRIS"
        : found.methodType === "VIRTUAL_ACCOUNT"
          ? "VIRTUAL_ACCOUNT"
          : "EWALLET";
    return {
      id: found.id,
      name: found.displayName,
      description: found.description ?? "",
      category,
      active: found.eligible,
    };
  }, [dbMethods, selectedMethodId]);

  const stepLabels = ["Ringkasan Order", "Pembayaran", "Selesai"];

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
      {/* Banner DEMO / SIMULASI permanen (WF-17 §4, AC-43) */}
      <DemoBanner
        label="MODE DEMO / SIMULASI"
        description="Tidak ada dana nyata yang diproses dan tidak ada akses yang benar-benar diaktifkan."
      />

      <SiteHeader
        ariaLabel="Navigasi checkout dan riwayat order"
        navItems={[
          {
            label: "Checkout",
            onClick: () => setActiveTab("checkout"),
            active: activeTab === "checkout",
          },
          {
            label: "Riwayat Order",
            onClick: () => setActiveTab("history"),
            active: activeTab === "history",
            badge: (
              <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-[#0F172A]/10 px-1.5 py-0.5 text-xs font-bold tabular-nums text-[#0F172A]">
                {orders.length}
              </span>
            ),
          },
          { label: "Katalog Paket", href: "/paket" },
          { label: "Dashboard", href: "/dashboard" },
        ]}
        rightSlot={
          authUser ? (
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center rounded-full bg-[#F0FDFA] px-2.5 py-1 text-xs font-semibold text-[#0D9488]">
                {currentPlan.name}
              </span>
              <span className="hidden items-center gap-2 text-sm font-medium text-[#0F172A] sm:flex">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[#0F172A] text-xs font-bold text-white">
                  {getInitials(authUser.fullName)}
                </span>
                <span>{authUser.fullName}</span>
              </span>
            </div>
          ) : (
            <Link
              href="/masuk?next=/checkout"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
            >
              <LogIn className="h-4 w-4" strokeWidth={2} />
              Masuk
            </Link>
          )
        }
      />

      {/* Konten utama */}
      <main
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-16"
        aria-live="polite"
      >
        {!isSkeletonLoading && unauthenticated ? (
          <section className="mx-auto max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-teal-50 text-[#0D9488]">
              <LockKeyhole className="h-6 w-6" strokeWidth={2} />
            </div>
            <h1 className="mt-4 font-heading text-2xl font-bold text-[#0F172A]">
              Masuk untuk Melanjutkan Checkout
            </h1>
            <p className="mt-2 text-sm text-[#475569]">
              Pesanan dan riwayat transaksi tersimpan pada akun Anda. Silakan
              masuk terlebih dahulu.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/masuk?next=/checkout"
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
          </section>
        ) : activeTab === "checkout" ? (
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

            {/* Panel Simulasi (khusus mode prototype) */}
            {isPrototypeMode() && (
            <details className="mb-5 rounded-2xl border border-dashed border-[#CBD5E1] bg-white px-4 py-2">
              <summary className="flex min-h-12 cursor-pointer items-center gap-2 text-sm font-semibold text-[#0F172A]">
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
            )}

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
                              <h1 className="mt-1 font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl">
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
                                  ? "/ 1 bulan kalender"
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
                          <div className="flex min-h-12 items-start gap-3">
                            <input
                              id="checkout-terms-accepted"
                              name="termsAccepted"
                              type="checkbox"
                              checked={termsAccepted}
                              onChange={(event) =>
                                setTermsAccepted(event.target.checked)
                              }
                              className="mt-1 h-5 w-5 shrink-0 accent-[#0D9488]"
                            />
                            <span className="text-sm leading-relaxed text-[#0F172A]">
                              <label
                                htmlFor="checkout-terms-accepted"
                                className="cursor-pointer"
                              >
                                Saya telah meninjau ringkasan order dan menyetujui{" "}
                              </label>
                              <button
                                type="button"
                                onClick={() => setLegalDoc("terms")}
                                className="font-semibold text-[#0D9488] underline hover:text-[#0F766E]"
                              >
                                Syarat &amp; Ketentuan ({PB17_TERMS_VERSION})
                              </button>
                              . Saya memahami pembayaran ini untuk layanan
                              edukasi OrcaPedia, bukan pembelian reksa dana.
                            </span>
                          </div>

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
                              disabled={!termsAccepted || isSubmitting}
                              onClick={handleConfirmCreateOrder}
                              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75] disabled:cursor-not-allowed disabled:bg-[#CBD5E1]"
                            >
                              <LockKeyhole className="h-4 w-4" strokeWidth={2} />
                              {isSubmitting
                                ? "Membuat Order…"
                                : "Konfirmasi & Buat Order"}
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
                                    katalog metode pembayaran yang dapat dipilih.
                                  </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-3">
                                  <Link
                                    href={`/pembayaran?orderId=${encodeURIComponent(activeOrder.header.id)}`}
                                    className="inline-flex min-h-12 items-center rounded-xl border border-[#0D9488] px-3 text-xs font-semibold text-[#0D9488] hover:bg-teal-50"
                                  >
                                    Buka Pembayaran →
                                  </Link>
                                  <Link
                                    href="/metode-pembayaran"
                                    className="inline-flex min-h-12 items-center text-xs font-semibold text-[#0D9488] hover:underline"
                                  >
                                    Buka Metode Bayar →
                                  </Link>
                                </div>
                              </div>

                              <div className="mt-4">
                                {dbMethods.length === 0 ? (
                                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                                    Belum ada metode pembayaran aktif untuk lingkungan ini.
                                  </div>
                                ) : (
                                  <div
                                    role="radiogroup"
                                    aria-label="Daftar metode pembayaran"
                                    className="grid gap-3 sm:grid-cols-2"
                                  >
                                    {dbMethods.map((m) => {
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
                                            if (!m.eligible) return;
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
                                            {m.methodType === "QRIS" ? (
                                              <QrCode className="h-5 w-5" strokeWidth={2} />
                                            ) : m.methodType === "VIRTUAL_ACCOUNT" ? (
                                              <Landmark className="h-5 w-5" strokeWidth={2} />
                                            ) : (
                                              <Wallet className="h-5 w-5" strokeWidth={2} />
                                            )}
                                          </span>
                                          <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between gap-2">
                                              <span className="text-sm font-semibold text-[#0F172A]">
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
                                  disabled={!selectedMethodId || isSubmitting}
                                  onClick={handlePayWithSelectedMethod}
                                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75] disabled:cursor-not-allowed disabled:bg-[#CBD5E1]"
                                >
                                  <span className="tabular-nums">
                                    {isSubmitting
                                      ? "Memproses…"
                                      : `Bayar ${formatRupiah(activeOrder.header.totalAmount)}`}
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
                                    aria-label="Kode QRIS pembayaran"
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
                                    Nomor Virtual Account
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
                                  terverifikasi. Menutup halaman ini tidak membatalkan order.
                                </p>
                              </div>
                            </div>

                            {/* Panel simulasi hasil verifikasi (hanya mode prototype) */}
                            {isPrototypeMode() ? (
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
                            ) : (
                              <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSimulatePaymentResult("success_fast")
                                  }
                                  className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-[#0F766E] sm:w-auto"
                                >
                                  Saya Sudah Bayar · Cek Status
                                </button>
                              </div>
                            )}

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
                              Pesanan baru ditandai Selesai setelah konfirmasi
                              aktivasi layanan{" "}
                              {activeOrder.header.orderType === "SUBSCRIPTION"
                                ? "langganan"
                                : "konten satuan"}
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
                        <details className="rounded-2xl border border-[#E2E8F0] bg-white px-4 py-2">
                          <summary className="flex min-h-12 cursor-pointer items-center text-sm font-semibold tabular-nums text-[#0F172A]">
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
                            Anda telah dikonfirmasi.
                          </p>

                          <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row sm:flex-wrap">
                            {activeOrder.header.orderType === "SUBSCRIPTION" &&
                            (activeOrder.item.packageCodeSnapshot === "PLUS" ||
                              activeOrder.item.packageCodeSnapshot === "PREMIUM") ? (
                              <Link
                                href="/ffs-lab"
                                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
                              >
                                <FlaskConical
                                  className="h-4 w-4"
                                  strokeWidth={2}
                                />
                                Buka Orca FFS Lab
                              </Link>
                            ) : (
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
                            )}
                            <Link
                              href="/dashboard"
                              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                            >
                              Ke Dashboard
                            </Link>
                            {activeOrder.header.orderType === "SUBSCRIPTION" && (
                              <Link
                                href="/akun/langganan"
                                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                              >
                                Lihat Langganan
                              </Link>
                            )}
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

                        <details className="rounded-2xl border border-[#E2E8F0] bg-white px-4 py-2">
                          <summary className="flex min-h-12 cursor-pointer items-center text-sm font-semibold tabular-nums text-[#0F172A]">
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
              Status pembayaran bersumber dari penyedia pembayaran dan
              ditampilkan terpisah dari status order.
            </p>
          </div>
        )}
      </main>

      {/* Footer kepatuhan */}
      <ComplianceFooter
        className="mt-auto"
        extraNote={
          <p>
            Pembayaran di halaman ini hanya untuk layanan edukasi OrcaPedia —
            bukan pembelian unit penyertaan reksa dana. Invoice dan receipt
            bukan faktur pajak.
          </p>
        }
      />

      <LegalDocumentModal
        open={legalDoc !== null}
        initialDoc={legalDoc ?? "terms"}
        onClose={() => setLegalDoc(null)}
      />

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
