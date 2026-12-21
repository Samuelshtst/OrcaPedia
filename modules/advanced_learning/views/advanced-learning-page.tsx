"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CircleAlert,
  CirclePlay,
  Clock3,
  FlaskConical,
  Library,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SiteHeader } from "@/shared/components/site-header";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { DemoBanner } from "@/shared/components/demo-banner";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import { useAuthSession } from "@/shared/lib/use-auth-status";
import {
  advancedLearningTopics,
  advancedLearningUnits,
} from "@/modules/advanced_learning/data/advanced-learning";
import type { AdvancedLearningTopic } from "@/modules/advanced_learning/types/advanced-learning";
import { AccessPanel } from "@/modules/premium_content_purchase/components/access-panel";
import { CatalogAccessBanner } from "@/modules/advanced_learning/components/catalog-access-banner";
import { PreviewVideoPlayer } from "@/modules/advanced_learning/components/preview-video-player";
import {
  PurchaseDialogs,
  type PurchaseDialogState,
} from "@/modules/premium_content_purchase/components/purchase-dialogs";
import { PrototypeScenarioBar } from "@/modules/premium_content_purchase/components/prototype-scenario-bar";
import {
  DEMO_USER_ID,
  formatRupiah,
  fulfillVerifiedPaymentEvent,
  getActiveOfferForUnit,
  getPackageLabel,
  initialSimulatedPurchases,
  loadPendingOrdersFromStorage,
  loadPlusCreditsFromStorage,
  loadPlusUnlockedUnitsFromStorage,
  loadPurchasesFromStorage,
  loadScenarioFromStorage,
  savePendingOrdersToStorage,
  savePlusCreditsToStorage,
  savePlusUnlockedUnitsToStorage,
  savePurchasesToStorage,
  saveScenarioToStorage,
} from "@/modules/premium_content_purchase/data/premium-content-purchase";
import type {
  CreatePurchaseIntentPayload,
  PendingContentOrder,
  PurchaseSystemCondition,
  ReadPurchaseOfferResponse,
  UserLearningUnitPurchase,
  UserPackageScenario,
  VerifiedPaymentEvent,
} from "@/modules/premium_content_purchase/types/premium-content-purchase";

type AdvancedLearningPageProps = {
  unitSlug?: string;
};

type AccessFilter = "all" | "open" | "locked";

function getTopicLabel(topic: AdvancedLearningTopic) {
  return (
    advancedLearningTopics.find((item) => item.code === topic)?.label ??
    "Materi lanjutan"
  );
}

export function AdvancedLearningPage({ unitSlug }: AdvancedLearningPageProps) {
  const isPrototype = isPrototypeMode();
  const { isStaff } = useAuthSession();
  const [topicFilter, setTopicFilter] = useState<"all" | AdvancedLearningTopic>(
    "all",
  );
  const [accessFilter, setAccessFilter] = useState<AccessFilter>("all");

  // PB-16 state (hanya pakai fixture demo di mode prototype)
  const [scenario, setScenario] = useState<UserPackageScenario>(
    isPrototype ? "BASIC_ACTIVE" : "FREE",
  );
  const [condition, setCondition] = useState<PurchaseSystemCondition>("normal");
  const [purchases, setPurchases] = useState<UserLearningUnitPurchase[]>(
    isPrototype ? initialSimulatedPurchases : [],
  );
  const [pendingOrders, setPendingOrders] = useState<PendingContentOrder[]>([]);
  const [plusCreditsRemaining, setPlusCreditsRemaining] = useState<number>(
    isPrototype ? 2 : 0,
  );
  const [plusUnlockedUnits, setPlusUnlockedUnits] = useState<string[]>([]);
  const [progressBySlug, setProgressBySlug] = useState<
    Record<string, { status: string; progressPercent: number }>
  >({});
  const [dialog, setDialog] = useState<PurchaseDialogState>(null);
  const [statusNotice, setStatusNotice] = useState<string>("");
  const articleSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (isPrototype) {
      setPurchases(loadPurchasesFromStorage());
      setPendingOrders(loadPendingOrdersFromStorage());
      setPlusCreditsRemaining(loadPlusCreditsFromStorage());
      setPlusUnlockedUnits(loadPlusUnlockedUnitsFromStorage());
    }

    const refreshLevel3Progress = async () => {
      try {
        const res = await fetch("/api/level-3/units", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const l3Data = (await res.json()) as {
          ok?: boolean;
          progressBySlug?: Record<string, { status: string; progressPercent: number }>;
        };
        if (!cancelled && l3Data?.ok) {
          setProgressBySlug(l3Data.progressBySlug ?? {});
        }
      } catch {
        // Biarkan progres terakhir bila gangguan jaringan sementara
      }
    };

    const syncFromDb = async () => {
      try {
        const [sessionRes, l3Res, libRes] = await Promise.all([
          fetch("/api/auth/session", { cache: "no-store" }),
          fetch("/api/level-3/units", { cache: "no-store" }),
          fetch("/api/my-library", { cache: "no-store" }),
        ]);

        if (cancelled) return;

        if (sessionRes.ok) {
          const sData = (await sessionRes.json()) as { authenticated?: boolean };
          if (!sData?.authenticated) {
            setProgressBySlug({});
            setScenario("visitor");
            return;
          }
        }

        if (l3Res.ok) {
          const l3Data = (await l3Res.json()) as {
            ok?: boolean;
            progressBySlug?: Record<string, { status: string; progressPercent: number }>;
            subscription?: {
              packageCode?: string;
              isPaidActive?: boolean;
              effectiveStatus?: string;
              plusCreditsRemaining?: number | null;
              redeemedUnitCodes?: string[];
            } | null;
          };
          if (!cancelled && l3Data?.ok) {
            setProgressBySlug(l3Data.progressBySlug ?? {});
            if (l3Data.subscription) {
              const sub = l3Data.subscription;
              let mapped: UserPackageScenario = "FREE";
              if (sub.effectiveStatus === "EXPIRED") {
                mapped = "BASIC_EXPIRED";
              } else if (sub.isPaidActive && sub.packageCode === "PREMIUM") {
                mapped = "PREMIUM_ACTIVE";
              } else if (sub.isPaidActive && sub.packageCode === "PLUS") {
                const credits = sub.plusCreditsRemaining ?? 0;
                mapped = credits > 0 ? "PLUS_WITH_CREDITS" : "PLUS_NO_CREDITS";
                setPlusCreditsRemaining(credits);
              } else if (sub.isPaidActive && sub.packageCode === "BASIC") {
                mapped = "BASIC_ACTIVE";
              }
              setScenario(mapped);
              if (Array.isArray(sub.redeemedUnitCodes) && sub.redeemedUnitCodes.length > 0) {
                setPlusUnlockedUnits(sub.redeemedUnitCodes);
              }
            }
          }
        }

        if (libRes.ok) {
          const libData = (await libRes.json()) as {
            ok?: boolean;
            items?: Array<{
              id: string;
              learningUnitId: string;
              unitCode: string;
              slug: string;
              title: string;
              entitlementStatus: "ACTIVE" | "SUSPENDED" | "REVOKED";
              purchasedAt: string;
              priceAmount: number;
              orderNumber: string;
              paymentReference: string;
            }>;
          };
          if (!cancelled && libData?.ok && Array.isArray(libData.items)) {
            const mappedPurchases: UserLearningUnitPurchase[] = libData.items.map((item) => ({
              id: item.id,
              userId: DEMO_USER_ID,
              learningUnitId: item.slug || item.learningUnitId,
              purchaseOfferVersionId: item.id,
              sourceOrderId: item.orderNumber,
              sourceOrderItemId: `${item.orderNumber}-ITEM-1`,
              verifiedPaymentEventId: item.id,
              paymentReference: item.paymentReference,
              entitlementStatus: item.entitlementStatus,
              purchasedAt: item.purchasedAt,
              suspendedAt: null,
              revokedAt: null,
              statusReasonCode: null,
              statusReasonNote: null,
              createdAt: item.purchasedAt,
              updatedAt: item.purchasedAt,
              unitSlug: item.slug,
              unitTitle: item.title,
              unitCode: item.unitCode,
              unitVersionNumber: 1,
              priceAmountSnapshot: item.priceAmount,
              offerVersionNumber: 1,
              contentAvailability: "AVAILABLE",
            }));
            setPurchases(mappedPurchases);
          }
        }
      } catch {
        if (!cancelled) {
          setScenario(loadScenarioFromStorage());
        }
      }
    };

    void syncFromDb();

    const onFocus = () => {
      void refreshLevel3Progress();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void refreshLevel3Progress();
      }
    };

    if (!isPrototype) {
      window.addEventListener("focus", onFocus);
      document.addEventListener("visibilitychange", onVisibilityChange);
    }

    return () => {
      cancelled = true;
      if (!isPrototype) {
        window.removeEventListener("focus", onFocus);
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
    };
  }, [isPrototype]);

  const selectedUnit = unitSlug
    ? advancedLearningUnits.find((unit) => unit.slug === unitSlug)
    : undefined;

  const completedLevel3Count = useMemo(
    () =>
      advancedLearningUnits.filter(
        (unit) => progressBySlug[unit.slug]?.status === "COMPLETED",
      ).length,
    [progressBySlug],
  );

  const activeLibraryCount = useMemo(
    () => purchases.filter((item) => item.entitlementStatus === "ACTIVE").length,
    [purchases],
  );

  const isUnitOpenForUser = (unitId: string) => {
    if (condition === "service_unavailable" || condition === "unit_withheld") {
      return false;
    }
    const owned = purchases.find(
      (item) =>
        item.learningUnitId === unitId &&
        item.entitlementStatus === "ACTIVE" &&
        item.contentAvailability === "AVAILABLE",
    );
    if (scenario !== "visitor" && owned) return true;
    if (scenario === "PREMIUM_ACTIVE") return true;
    if (
      (scenario === "PLUS_WITH_CREDITS" || scenario === "PLUS_NO_CREDITS") &&
      plusUnlockedUnits.includes(unitId)
    ) {
      return true;
    }
    return false;
  };

  const filteredUnits = useMemo(
    () =>
      advancedLearningUnits.filter((unit) => {
        const matchesTopic =
          topicFilter === "all" || unit.topic === topicFilter;
        const open = isUnitOpenForUser(unit.id);
        const matchesAccess =
          accessFilter === "all" ||
          (accessFilter === "open" ? open : !open);
        return matchesTopic && matchesAccess;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [accessFilter, topicFilter, purchases, scenario, condition, plusUnlockedUnits],
  );

  const handleScenarioChange = (next: UserPackageScenario) => {
    setScenario(next);
    saveScenarioToStorage(next);
    setStatusNotice("");
  };

  const handleResetDemo = () => {
    setPurchases(initialSimulatedPurchases);
    savePurchasesToStorage(initialSimulatedPurchases);
    setPendingOrders([]);
    savePendingOrdersToStorage([]);
    setPlusCreditsRemaining(2);
    savePlusCreditsToStorage(2);
    setPlusUnlockedUnits([]);
    savePlusUnlockedUnitsToStorage([]);
    setScenario("BASIC_ACTIVE");
    saveScenarioToStorage("BASIC_ACTIVE");
    setCondition("normal");
    setDialog(null);
    setStatusNotice("Data telah dikembalikan ke kondisi awal.");
  };

  const header = (
    <>
      <DemoBanner
        label="DATA SIMULASI"
        description="Preview terbatas, kepemilikan satuan PB-16, dan status paket berjalan di lingkungan simulasi."
      >
        <Link
          href="/belajar/level-3/preview-config"
          className="inline-flex min-h-12 items-center rounded-xl border border-[#F59E0B]/50 bg-white px-3 text-xs font-semibold text-[#92400E] hover:bg-[#FFFBEB]"
        >
          Konfigurasi Preview (Staf)
        </Link>
      </DemoBanner>
      <SiteHeader
        ariaLabel="Navigasi belajar"
        navItems={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Pusat Edukasi", href: "/education" },
          { label: "Level 1", href: "/foundation" },
          { label: "Level 2", href: "/belajar/level-2" },
          { label: "Level 3", href: "/belajar/level-3", active: true },
          ...(isStaff
            ? [{ label: "Konfigurasi Preview", href: "/belajar/level-3/preview-config" }]
            : []),
          {
            label: "My Library",
            href: "/my-library",
            icon: Library,
            badge: (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#0D9488]/15 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-[#0D9488]">
                {activeLibraryCount}
              </span>
            ),
          },
        ]}
        rightSlot={
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full border border-[#E2E8F0] bg-[#F9FAFB] px-3 py-1.5 text-xs font-semibold text-[#0F172A] sm:inline-flex">
              {getPackageLabel(scenario)}
            </span>
            {scenario === "visitor" ? (
              <Link
                href="/masuk"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0F766E]"
              >
                Masuk
              </Link>
            ) : null}
          </div>
        }
      />
    </>
  );

  if (unitSlug) {
    if (!selectedUnit) {
      return (
        <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
          {header}
          <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-16">
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
              <h1 className="font-heading text-[28px] font-bold leading-tight md:text-4xl">
                Materi tidak ditemukan
              </h1>
              <p className="mt-2 text-sm text-[#475569]">
                Unit yang Anda cari tidak tersedia pada katalog demo Level 3.
              </p>
              <Link
                href="/belajar/level-3"
                className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white"
              >
                Kembali ke katalog <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </Link>
            </section>
          </main>
          <ComplianceFooter />
        </div>
      );
    }

    const activePurchase =
      purchases.find(
        (item) =>
          item.learningUnitId === selectedUnit.id &&
          item.entitlementStatus === "ACTIVE",
      ) ?? null;

    const unitPendingOrder =
      pendingOrders.find((order) => order.learningUnitId === selectedUnit.id) ??
      null;

    const offer = getActiveOfferForUnit(selectedUnit.id, condition);
    const isUnlockedByPlus = plusUnlockedUnits.includes(selectedUnit.id);
    const hasFullAccess = isUnitOpenForUser(selectedUnit.id);
    const selectedUnitProg =
      scenario !== "visitor" ? progressBySlug[selectedUnit.slug] : undefined;
    const selectedUnitCompleted = selectedUnitProg?.status === "COMPLETED";
    const selectedUnitInProgress =
      Boolean(selectedUnitProg) && !selectedUnitCompleted;
    const showMobileStickyBuyBar =
      scenario === "BASIC_ACTIVE" &&
      !activePurchase &&
      !unitPendingOrder &&
      condition !== "payment_pending" &&
      condition !== "offer_paused" &&
      condition !== "unit_withheld" &&
      condition !== "service_unavailable" &&
      offer.purchaseAvailable &&
      offer.priceAmount !== null;

    const handleStartPurchase = () => {
      if (condition === "price_changed") {
        setDialog({
          kind: "price-changed",
          previousPrice: 5000,
          newOffer: offer,
        });
        return;
      }
      setDialog({ kind: "confirm", offer });
    };

    const handleProceedToCheckout = (confirmedOffer: ReadPurchaseOfferResponse) => {
      if (!confirmedOffer.offerVersionId) return;
      const existingPending = pendingOrders.find(
        (o) => o.learningUnitId === selectedUnit.id,
      );
      const orderId =
        existingPending?.orderId ??
        `SIM-ORD-${String(Math.floor(1000 + Math.random() * 9000))}`;
      const orderItemId =
        existingPending?.orderItemId ?? `${orderId}-ITEM-1`;
      const intent: CreatePurchaseIntentPayload = {
        userId: DEMO_USER_ID,
        itemType: "LEVEL_3_LEARNING_UNIT",
        learningUnitId: selectedUnit.id,
        purchaseOfferVersionId: confirmedOffer.offerVersionId,
        idempotencyKey: `idem-${selectedUnit.id}-${orderId}`,
      };
      setDialog({
        kind: "checkout-handoff",
        intent,
        offer: confirmedOffer,
        orderId,
        orderItemId,
      });
    };

    const handleCheckPendingStatus = () => {
      const orderId = unitPendingOrder?.orderId ?? "SIM-ORD-PENDING-01";
      const orderItemId =
        unitPendingOrder?.orderItemId ?? `${orderId}-ITEM-1`;
      const effectiveOffer = getActiveOfferForUnit(selectedUnit.id, "normal");
      const intent: CreatePurchaseIntentPayload = {
        userId: DEMO_USER_ID,
        itemType: "LEVEL_3_LEARNING_UNIT",
        learningUnitId: selectedUnit.id,
        purchaseOfferVersionId:
          unitPendingOrder?.purchaseOfferVersionId ??
          effectiveOffer.offerVersionId ??
          `offer-ver-${selectedUnit.id}-v1`,
        idempotencyKey: `idem-${selectedUnit.id}-${orderId}`,
      };
      setDialog({
        kind: "checkout-handoff",
        intent,
        offer: effectiveOffer,
        orderId,
        orderItemId,
      });
    };

    const handleSimulateVerifySuccess = (
      orderId: string,
      orderItemId: string,
      verifiedOffer: ReadPurchaseOfferResponse,
    ) => {
      setDialog({ kind: "verifying", orderId });
      window.setTimeout(() => {
        const event: VerifiedPaymentEvent = {
          eventId: `SIM-EVT-${orderId}`,
          eventType: "CONTENT_PURCHASE_PAYMENT_SUCCEEDED",
          orderId,
          orderItemId,
          userId: DEMO_USER_ID,
          learningUnitId: selectedUnit.id,
          purchaseOfferVersionId:
            verifiedOffer.offerVersionId ?? `offer-ver-${selectedUnit.id}-v1`,
          verifiedAmount: verifiedOffer.priceAmount ?? 5000,
          currency: "IDR",
          paymentReference: `SIM-PAY-QRIS-${orderId}`,
          verifiedAt: new Date().toISOString(),
        };
        const result = fulfillVerifiedPaymentEvent(event, purchases);
        if (!result.ok) {
          setDialog({
            kind: "failed",
            reasonLabel: result.message,
            offer: verifiedOffer,
          });
          return;
        }
        if (!result.idempotentReplay) {
          const updatedPurchases = [result.purchase, ...purchases];
          setPurchases(updatedPurchases);
          savePurchasesToStorage(updatedPurchases);
        }
        const remainingPending = pendingOrders.filter(
          (item) => item.learningUnitId !== selectedUnit.id,
        );
        setPendingOrders(remainingPending);
        savePendingOrdersToStorage(remainingPending);
        if (condition === "payment_pending" || condition === "price_changed") {
          setCondition("normal");
        }
        setStatusNotice(
          "Pembelian terverifikasi. Akses penuh unit telah aktif dan tersimpan di My Library.",
        );
        setDialog({
          kind: "success",
          purchase: result.purchase,
          idempotentReplay: result.idempotentReplay,
        });
      }, 600);
    };

    const handleReplayDuplicateEvent = (purchase: UserLearningUnitPurchase) => {
      const duplicateEvent: VerifiedPaymentEvent = {
        eventId: purchase.verifiedPaymentEventId,
        eventType: "CONTENT_PURCHASE_PAYMENT_SUCCEEDED",
        orderId: purchase.sourceOrderId,
        orderItemId: purchase.sourceOrderItemId,
        userId: purchase.userId,
        learningUnitId: purchase.learningUnitId,
        purchaseOfferVersionId: purchase.purchaseOfferVersionId,
        verifiedAmount: purchase.priceAmountSnapshot,
        currency: "IDR",
        paymentReference: purchase.paymentReference,
        verifiedAt: purchase.purchasedAt,
      };
      const replay = fulfillVerifiedPaymentEvent(duplicateEvent, purchases);
      if (replay.ok) {
        setDialog({
          kind: "success",
          purchase: replay.purchase,
          idempotentReplay: true,
          replayNotice:
            "Idempotency terverifikasi (AF-14): Event duplikat mengembalikan entitlement yang sama tanpa membuat kepemilikan ganda.",
        });
      }
    };

    const handleSimulatePending = (
      orderId: string,
      orderItemId: string,
      pendingOffer: ReadPurchaseOfferResponse,
    ) => {
      const nextOrder: PendingContentOrder = {
        orderId,
        orderItemId,
        learningUnitId: selectedUnit.id,
        purchaseOfferVersionId:
          pendingOffer.offerVersionId ?? `offer-ver-${selectedUnit.id}-v1`,
        priceAmount: pendingOffer.priceAmount ?? 5000,
        currency: "IDR",
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      };
      const updated = [
        nextOrder,
        ...pendingOrders.filter((o) => o.learningUnitId !== selectedUnit.id),
      ];
      setPendingOrders(updated);
      savePendingOrdersToStorage(updated);
      setDialog(null);
      setStatusNotice(
        "Order berstatus Pending. Akses penuh belum aktif hingga pembayaran terverifikasi server.",
      );
    };

    const handleSimulateFailure = (
      reasonLabel: string,
      failedOffer: ReadPurchaseOfferResponse,
    ) => {
      const remaining = pendingOrders.filter(
        (o) => o.learningUnitId !== selectedUnit.id,
      );
      setPendingOrders(remaining);
      savePendingOrdersToStorage(remaining);
      if (condition === "payment_pending") setCondition("normal");
      setDialog({ kind: "failed", reasonLabel, offer: failedOffer });
    };

    const handleConfirmPlusCredit = () => {
      const nextCredits = Math.max(0, plusCreditsRemaining - 1);
      setPlusCreditsRemaining(nextCredits);
      savePlusCreditsToStorage(nextCredits);
      if (!plusUnlockedUnits.includes(selectedUnit.id)) {
        const nextUnlocked = [...plusUnlockedUnits, selectedUnit.id];
        setPlusUnlockedUnits(nextUnlocked);
        savePlusUnlockedUnitsToStorage(nextUnlocked);
      }
      setDialog(null);
      setStatusNotice(
        `1 kredit Plus berhasil digunakan. Sisa kredit periode ini: ${nextCredits} dari 3.`,
      );
    };

    const handleOpenUnlockedContent = () => {
      articleSectionRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    return (
      <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
        {header}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-14 pt-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <Link
              href="/belajar/level-3"
              className="inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-[#475569] hover:text-[#0D9488]"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2} />
              Belajar › Level 3 › {selectedUnit.title}
            </Link>
          </div>

          <PrototypeScenarioBar
            scenario={scenario}
            condition={condition}
            onScenarioChange={handleScenarioChange}
            onConditionChange={setCondition}
            onResetDemo={handleResetDemo}
          />

          {/* Top Status Banners (WF-16 B1) */}
          {statusNotice && (
            <div
              role="status"
              className="mb-5 flex items-start gap-3 rounded-2xl border border-[#0D9488]/30 bg-[#0D9488]/10 p-4 text-sm leading-6 text-[#0F172A]"
            >
              <Check
                className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]"
                strokeWidth={2}
              />
              <p>{statusNotice}</p>
            </div>
          )}

          {(unitPendingOrder || condition === "payment_pending") &&
            !activePurchase &&
            scenario === "BASIC_ACTIVE" && (
              <div
                role="status"
                className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-4 text-sm text-[#92400E]"
              >
                <div className="flex items-start gap-2.5">
                  <Clock3
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]"
                    strokeWidth={2}
                  />
                  <p>
                    Menunggu konfirmasi pembayaran. Akses penuh belum aktif hingga pembayaran terverifikasi.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCheckPendingStatus}
                  className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0F172A] px-4 text-xs font-semibold text-white hover:bg-[#1E293B]"
                >
                  Cek status
                </button>
              </div>
            )}

          {condition === "price_changed" &&
            scenario === "BASIC_ACTIVE" &&
            !activePurchase && (
              <div
                role="status"
                className="mb-5 flex items-start gap-2.5 rounded-2xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-4 text-sm text-[#92400E]"
              >
                <CircleAlert
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]"
                  strokeWidth={2}
                />
                <p>
                  Simulasi AF-07 aktif: penawaran v1 (Rp5.000) telah digantikan v2 (Rp6.000). Tekan <strong>Beli satuan</strong> untuk melihat pemberitahuan perubahan harga.
                </p>
              </div>
            )}

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <article className="min-w-0 rounded-2xl border border-[#E2E8F0] bg-white p-5 md:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#0F172A] px-3 text-xs font-semibold text-white">
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
                  Level 3
                </span>
                <span className="inline-flex min-h-9 items-center rounded-full border border-[#E2E8F0] bg-[#F9FAFB] px-3 text-xs font-semibold text-[#475569]">
                  Versi 2
                </span>
                <span className="inline-flex min-h-9 items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F9FAFB] px-3 text-xs font-semibold tabular-nums text-[#475569]">
                  <Clock3 className="h-3.5 w-3.5" strokeWidth={2} />±
                  {selectedUnit.durationMinutes} menit
                </span>
                <span className="inline-flex min-h-9 items-center rounded-full border border-[#E2E8F0] bg-[#F9FAFB] px-3 text-xs font-semibold text-[#475569]">
                  {getTopicLabel(selectedUnit.topic)}
                </span>
                {hasFullAccess ? (
                  <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#0D9488]/10 px-3 text-xs font-semibold text-[#0D9488]">
                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                    Akses penuh aktif
                  </span>
                ) : (
                  <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#F59E0B]/10 px-3 text-xs font-semibold text-[#854D0E]">
                    <LockKeyhole className="h-3.5 w-3.5" strokeWidth={2} />
                    Preview saja
                  </span>
                )}
                {selectedUnitCompleted ? (
                  <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#0D9488]/10 px-3 text-xs font-semibold text-[#0D9488]">
                    <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    Selesai · 100%
                  </span>
                ) : selectedUnitInProgress ? (
                  <span className="inline-flex min-h-9 items-center rounded-full bg-[#F1F5F9] px-3 text-xs font-semibold tabular-nums text-[#475569]">
                    Progres · {Math.round(selectedUnitProg!.progressPercent)}%
                  </span>
                ) : null}
              </div>

              <p className="mt-5 text-sm font-semibold text-[#0D9488]">
                {selectedUnit.code} · Level 3 Advanced
              </p>
              <h1 className="mt-2 font-heading text-3xl font-bold leading-tight md:text-4xl">
                {selectedUnit.title}
              </h1>
              <p className="mt-3 max-w-2xl text-[15px] leading-7 text-[#475569]">
                {selectedUnit.summary}
              </p>

              {/* Unit Content List (WF-16 C3: 1 unit = article + video) */}
              <section
                className="mt-6 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-5"
                aria-labelledby="unit-contents-title"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2
                    id="unit-contents-title"
                    className="font-heading text-base font-bold text-[#0F172A]"
                  >
                    Isi unit pembelajaran (artikel &amp; video terpadu)
                  </h2>
                  <span className="text-xs font-semibold text-[#0D9488]">
                    {selectedUnit.hasVideo
                      ? "1 unit = artikel + video"
                      : "1 unit = artikel lengkap"}
                  </span>
                </div>
                <ul className="mt-3 divide-y divide-[#E2E8F0] text-sm">
                  <li className="flex items-center justify-between gap-3 py-2.5">
                    <span className="flex items-center gap-2 font-medium text-[#0F172A]">
                      <BookOpen
                        className="h-4 w-4 text-[#0D9488]"
                        strokeWidth={2}
                      />
                      Artikel: {selectedUnit.title}
                    </span>
                    <span className="tabular-nums text-xs text-[#475569]">
                      ±{Math.max(4, Math.round(selectedUnit.durationMinutes * 0.5))} menit
                    </span>
                  </li>
                  {selectedUnit.hasVideo && (
                    <li className="flex items-center justify-between gap-3 py-2.5">
                      <span className="flex items-center gap-2 font-medium text-[#0F172A]">
                        <CirclePlay
                          className="h-4 w-4 text-[#0D9488]"
                          strokeWidth={2}
                        />
                        Video pembahasan & studi contoh
                      </span>
                      <span className="tabular-nums text-xs text-[#475569]">
                        ±{Math.max(4, Math.floor(selectedUnit.durationMinutes * 0.5))} menit
                      </span>
                    </li>
                  )}
                </ul>
              </section>

              <section
                className="mt-6 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-5"
                aria-labelledby="objectives-title"
              >
                <h2
                  id="objectives-title"
                  className="font-heading text-lg font-bold"
                >
                  Setelah unit ini, Anda dapat
                </h2>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-[#475569]">
                  {selectedUnit.objectives.map((objective) => (
                    <li key={objective} className="flex gap-2">
                      <Check
                        className="mt-1 h-4 w-4 shrink-0 text-[#0D9488]"
                        strokeWidth={2}
                      />
                      <span>{objective}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {selectedUnit.hasArticle && (
                <section
                  ref={articleSectionRef}
                  className="mt-7"
                  aria-labelledby="article-title"
                >
                  <h2
                    id="article-title"
                    className="flex items-center gap-2 font-heading text-xl font-bold"
                  >
                    <BookOpen
                      className="h-5 w-5 text-[#0D9488]"
                      strokeWidth={2}
                    />
                    Artikel
                    {!hasFullAccess && selectedUnit.previewEnabled && (
                      <span className="font-sans text-xs font-medium text-[#475569]">
                        (preview {selectedUnit.articlePreviewPercent}%)
                      </span>
                    )}
                    {hasFullAccess && (
                      <span className="font-sans text-xs font-semibold text-[#0D9488]">
                        (akses penuh)
                      </span>
                    )}
                  </h2>

                  {hasFullAccess ? (
                    <div className="mt-3 max-w-[72ch] space-y-3 text-[15px] leading-7 text-[#334155]">
                      <p>
                        {selectedUnit.articlePreview ??
                          "Materi lengkap unit ini telah terbuka berdasarkan entitlement terverifikasi Anda."}
                      </p>
                      <p>
                        Pada pembahasan lanjutan ini, evaluasi selalu dimulai dari konteks mandat produk, horizon tujuan, dan perbandingan dengan benchmark yang sepadan. Angka historis digunakan sebagai bahan pembelajaran cara membaca risiko, bukan sebagai jaminan imbal hasil masa depan.
                      </p>
                      <p className="rounded-xl border border-[#0D9488]/25 bg-[#0D9488]/5 p-4 text-sm text-[#0F172A]">
                        Progres membaca dan kuis unit ini tersimpan pada riwayat belajar Anda.
                      </p>
                    </div>
                  ) : (
                    <>
                      {selectedUnit.previewEnabled &&
                      selectedUnit.articlePreview ? (
                        <div className="mt-3 max-w-[72ch] text-[15px] leading-7 text-[#334155]">
                          <p>{selectedUnit.articlePreview}</p>
                          <p className="mt-2 text-[#94A3B8]" aria-hidden="true">
                            …
                          </p>
                        </div>
                      ) : (
                        <p className="mt-3 rounded-xl border border-dashed border-[#E2E8F0] p-4 text-sm text-[#475569]">
                          Preview tidak tersedia untuk unit ini.
                        </p>
                      )}
                      <div
                        role="note"
                        className="mt-5 flex gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm leading-6 text-[#475569]"
                      >
                        <LockKeyhole
                          className="mt-0.5 h-5 w-5 shrink-0 text-[#854D0E]"
                          strokeWidth={2}
                        />
                        <p>
                          Anda sedang membaca preview. Isi lengkap dan kuis memerlukan hak akses yang terverifikasi. Preview tidak memakai kredit atau mencatat progres belajar.
                        </p>
                      </div>
                    </>
                  )}
                </section>
              )}

              {selectedUnit.hasVideo && (
                <section className="mt-7" aria-labelledby="video-title">
                  <h2
                    id="video-title"
                    className="flex items-center gap-2 font-heading text-xl font-bold"
                  >
                    <CirclePlay
                      className="h-5 w-5 text-[#0D9488]"
                      strokeWidth={2}
                    />
                    Video
                    {!hasFullAccess &&
                      selectedUnit.previewEnabled &&
                      selectedUnit.videoPreviewSeconds !== null && (
                        <span className="font-sans text-xs font-medium text-[#475569]">
                          (preview {selectedUnit.videoPreviewSeconds} detik)
                        </span>
                      )}
                  </h2>
                  <PreviewVideoPlayer
                    title={selectedUnit.title}
                    hasFullAccess={hasFullAccess}
                    previewEnabled={selectedUnit.previewEnabled}
                    previewLimitSeconds={selectedUnit.videoPreviewSeconds}
                    totalDurationSeconds={Math.max(240, selectedUnit.durationMinutes * 35)}
                    onUnlockRequest={
                      scenario === "BASIC_ACTIVE" ? handleStartPurchase : undefined
                    }
                  />
                </section>
              )}

              <section
                className="mt-7 rounded-xl border border-[#E2E8F0] bg-white p-4"
                aria-labelledby="quiz-title"
              >
                <div className="flex items-start gap-3">
                  {hasFullAccess ? (
                    <Check
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]"
                      strokeWidth={2}
                    />
                  ) : (
                    <LockKeyhole
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#475569]"
                      strokeWidth={2}
                    />
                  )}
                  <div>
                    <h2 id="quiz-title" className="font-heading font-bold">
                      {selectedUnitCompleted
                        ? "Kuis unit · Selesai"
                        : hasFullAccess
                          ? "Kuis unit tersedia"
                          : "Kuis unit terkunci"}
                    </h2>
                    <p className="mt-1 text-sm leading-6 text-[#475569]">
                      {hasFullAccess
                        ? "Uji pemahaman Anda pada materi ini dan simpan progres belajar ke riwayat akun Anda."
                        : "Kuis dan kunci jawaban tersedia setelah akses penuh dikonfirmasi melalui layanan pembelajaran."}
                    </p>
                    {hasFullAccess && (
                      <Link
                        href={`/belajar/progres/${selectedUnit.slug}`}
                        className="mt-3 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0B7F75]"
                      >
                        {selectedUnitCompleted
                          ? "Lihat progres & hasil kuis"
                          : "Kerjakan kuis & catat progres"}
                        <ArrowRight className="h-4 w-4" strokeWidth={2} />
                      </Link>
                    )}
                  </div>
                </div>
              </section>
            </article>

            <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
              <AccessPanel
                unit={selectedUnit}
                scenario={scenario}
                condition={condition}
                offer={offer}
                activePurchase={activePurchase}
                pendingOrder={unitPendingOrder}
                plusCreditsRemaining={plusCreditsRemaining}
                isUnlockedByPlus={isUnlockedByPlus}
                onStartPurchase={handleStartPurchase}
                onCheckPendingStatus={handleCheckPendingStatus}
                onOpenCreditConfirm={() =>
                  setDialog({
                    kind: "plus-credit-confirm",
                    creditsRemaining: plusCreditsRemaining,
                  })
                }
                onOpenUnlockedContent={handleOpenUnlockedContent}
                onRetryVerification={() => {
                  setCondition("normal");
                  setStatusNotice("Pemeriksaan akses berhasil dimuat ulang.");
                }}
              />

              <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                <h2 className="font-heading text-lg font-bold">
                  Tentang unit ini
                </h2>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#475569]">Kode unit</dt>
                    <dd className="tabular-nums font-semibold">
                      {selectedUnit.code}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#475569]">Topik</dt>
                    <dd className="text-right font-semibold">
                      {getTopicLabel(selectedUnit.topic)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#475569]">Estimasi</dt>
                    <dd className="tabular-nums font-semibold">
                      ±{selectedUnit.durationMinutes} menit
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#475569]">Artikel</dt>
                    <dd className="font-semibold">
                      {selectedUnit.previewEnabled
                        ? `${selectedUnit.articlePreviewPercent}% preview`
                        : "Preview nonaktif"}
                    </dd>
                  </div>
                  {selectedUnit.hasVideo && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#475569]">Video</dt>
                      <dd className="tabular-nums text-right font-semibold">
                        {selectedUnit.previewEnabled &&
                        selectedUnit.videoPreviewSeconds !== null
                          ? `${selectedUnit.videoPreviewSeconds} detik preview`
                          : "Preview tidak tersedia"}
                      </dd>
                    </div>
                  )}
                </dl>
              </section>

              <div
                role="note"
                className="flex gap-2 rounded-xl border border-[#E2E8F0] bg-white p-4 text-xs leading-5 text-[#475569]"
              >
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
                  strokeWidth={2}
                />
                <p>
                  Materi bersifat edukatif, bukan rekomendasi beli/jual atau nasihat investasi personal. Kinerja masa lalu tidak menjamin kinerja masa depan.
                </p>
              </div>
            </aside>
          </div>
        </main>

        <ComplianceFooter
          bottomClearanceClass={showMobileStickyBuyBar ? "pb-24 md:pb-8" : ""}
        />

        {/* Mobile Sticky Price Bar (WF-16 §4) */}
        {showMobileStickyBuyBar && (
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E2E8F0] bg-white px-4 py-3 shadow-lg md:hidden">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold text-[#475569]">
                  Beli satuan · sekali bayar
                </p>
                <p className="font-heading text-lg font-bold tabular-nums text-[#0F172A]">
                  {formatRupiah(
                    condition === "price_changed"
                      ? 5000
                      : (offer.priceAmount ?? 5000),
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={handleStartPurchase}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
              >
                Beli satuan
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
          </div>
        )}

        <PurchaseDialogs
          dialog={dialog}
          unit={selectedUnit}
          onClose={() => setDialog(null)}
          onProceedToCheckout={handleProceedToCheckout}
          onSimulateVerifySuccess={handleSimulateVerifySuccess}
          onSimulatePending={handleSimulatePending}
          onSimulateFailure={handleSimulateFailure}
          onReplayDuplicateEvent={handleReplayDuplicateEvent}
          onConfirmPlusCredit={handleConfirmPlusCredit}
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
      {header}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-14 pt-6">
        <p className="text-sm text-[#475569]">
          Belajar / <span className="font-medium text-[#0F172A]">Level 3</span>
        </p>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#854D0E]">
              Level 3 · Advanced · Berbayar
            </p>
            <h1 className="mt-1 font-heading text-[28px] font-bold leading-tight md:text-4xl">
              Analisis reksa dana tingkat lanjut
            </h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-7 text-[#475569]">
              Untuk Anda yang ingin memahami risiko, komposisi, dan kinerja lebih dalam. Setiap unit memiliki informasi preview dan jalur akses yang transparan.
            </p>
            <p className="mt-2 text-sm text-[#475569]">
              Satu unit = satu pembelian atau satu kredit, termasuk artikel dan video di dalamnya.
            </p>
            {!isPrototype && scenario !== "visitor" && (
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#0D9488]/10 px-3 py-1 text-xs font-semibold tabular-nums text-[#0D9488]">
                <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                Progres Level 3 Anda: {completedLevel3Count} dari {advancedLearningUnits.length} unit selesai
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/my-library"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#0D9488] bg-white px-4 text-sm font-semibold tabular-nums text-[#0D9488] hover:bg-[#0D9488] hover:text-white"
            >
              <Library className="h-4 w-4" strokeWidth={2} />
              My Library ({activeLibraryCount})
            </Link>
            {isPrototype && (
              <span className="inline-flex min-h-12 items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#475569]">
                <FlaskConical
                  className="h-4 w-4 text-[#F59E0B]"
                  strokeWidth={2}
                />
                Data simulasi
              </span>
            )}
          </div>
        </div>

        <div className="mt-5">
          <PrototypeScenarioBar
            scenario={scenario}
            condition={condition}
            onScenarioChange={handleScenarioChange}
            onConditionChange={setCondition}
            onResetDemo={handleResetDemo}
          />
        </div>

        <CatalogAccessBanner
          scenario={scenario}
          condition={condition}
          plusCreditsRemaining={plusCreditsRemaining}
          activeLibraryCount={activeLibraryCount}
          onRetryCondition={() => setCondition("normal")}
        />

        <div className="mt-6 flex flex-col gap-4">
          <div
            className="flex gap-2 overflow-x-auto pb-1"
            role="group"
            aria-label="Filter topik"
          >
            <button
              type="button"
              aria-pressed={topicFilter === "all"}
              onClick={() => setTopicFilter("all")}
              className={`min-h-12 shrink-0 rounded-full border px-4 text-sm font-semibold ${
                topicFilter === "all"
                  ? "border-[#0F172A] bg-[#0F172A] text-white"
                  : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0D9488]"
              }`}
            >
              Semua topik
            </button>
            {advancedLearningTopics.map((topic) => (
              <button
                key={topic.code}
                type="button"
                aria-pressed={topicFilter === topic.code}
                onClick={() => setTopicFilter(topic.code)}
                className={`min-h-12 shrink-0 rounded-full border px-4 text-sm font-semibold ${
                  topicFilter === topic.code
                    ? "border-[#0F172A] bg-[#0F172A] text-white"
                    : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0D9488]"
                }`}
              >
                {topic.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="inline-flex min-h-12 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white"
              role="group"
              aria-label="Filter akses"
            >
              {(
                [
                  ["all", "Semua"],
                  ["open", "Terbuka untuk saya"],
                  ["locked", "Terkunci"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={accessFilter === value}
                  onClick={() => setAccessFilter(value)}
                  className={`min-h-12 px-3 text-sm font-semibold ${
                    accessFilter === value
                      ? "bg-[#0D9488] text-white"
                      : "text-[#475569] hover:bg-[#F9FAFB]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="ml-auto text-sm text-[#475569]">
              <span className="tabular-nums font-semibold">
                {filteredUnits.length}
              </span>{" "}
              unit
            </span>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredUnits.map((unit) => {
            const ownedPurchase = purchases.find(
              (item) =>
                item.learningUnitId === unit.id &&
                item.entitlementStatus === "ACTIVE",
            );
            const unitOpen = isUnitOpenForUser(unit.id);
            const unitProg =
              scenario !== "visitor" ? progressBySlug[unit.slug] : undefined;
            const isCompleted = unitProg?.status === "COMPLETED";
            const isInProgress = Boolean(unitProg) && !isCompleted;

            return (
              <article
                key={unit.id}
                className="flex min-h-[300px] flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5 transition hover:border-[#80CBC4]"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex min-h-8 items-center rounded-full bg-[#0F172A] px-2.5 text-xs font-semibold text-white">
                    Advanced
                  </span>
                  <span className="inline-flex min-h-8 items-center rounded-full bg-[#F9FAFB] px-2.5 text-xs font-semibold text-[#475569]">
                    {getTopicLabel(unit.topic)}
                  </span>
                </div>

                {ownedPurchase && scenario !== "visitor" ? (
                  <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-[#0D9488]">
                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                    {ownedPurchase.contentAvailability === "WITHHELD"
                      ? "Dimiliki · Akses ditahan"
                      : "Dimiliki · My Library"}
                  </div>
                ) : unitOpen ? (
                  <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-[#0D9488]">
                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                    Terbuka melalui paket aktif
                  </div>
                ) : (
                  <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-[#854D0E]">
                    <LockKeyhole className="h-3.5 w-3.5" strokeWidth={2} />
                    <span className="tabular-nums">
                      Berbayar · satuan Rp5.000 (Basic)
                    </span>
                  </div>
                )}

                <h2 className="mt-2 font-heading text-lg font-bold leading-snug">
                  {unit.title}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-6 text-[#475569]">
                  {unit.summary}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <Clock3 className="h-3.5 w-3.5" strokeWidth={2} />±
                      {unit.durationMinutes} menit
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5" strokeWidth={2} />
                      {unit.hasVideo ? "Artikel + video" : "Artikel"}
                    </span>
                  </div>
                  {isCompleted ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#0D9488]/10 px-2.5 py-0.5 text-xs font-semibold text-[#0D9488]">
                      <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                      Selesai
                    </span>
                  ) : isInProgress ? (
                    <span className="inline-flex shrink-0 items-center rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#475569]">
                      Progres · {Math.round(unitProg!.progressPercent)}%
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 text-xs leading-5 text-[#475569]">
                  {unit.previewEnabled
                    ? `Preview ${unit.articlePreviewPercent}% artikel${
                        unit.hasVideo && unit.videoPreviewSeconds !== null
                          ? ` · ${unit.videoPreviewSeconds} detik video`
                          : ""
                      }`
                    : "Preview tidak tersedia"}
                </p>
                <Link
                  href={`/belajar/level-3/${unit.slug}`}
                  className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#0D9488] px-4 text-sm font-semibold text-[#0D9488] transition hover:bg-[#0D9488] hover:text-white"
                >
                  {!unitOpen
                    ? "Lihat unit"
                    : isCompleted
                      ? "Buka lagi"
                      : isInProgress
                        ? "Lanjutkan belajar"
                        : "Buka unit"}
                  <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </Link>
              </article>
            );
          })}
          {filteredUnits.length === 0 && (
            <div className="col-span-full rounded-2xl border border-dashed border-[#E2E8F0] bg-white p-8 text-center">
              <LockKeyhole
                className="mx-auto h-8 w-8 text-[#475569]"
                strokeWidth={2}
              />
              <h2 className="mt-3 font-heading font-bold">
                Belum ada unit pada filter ini
              </h2>
              <p className="mt-2 text-sm text-[#475569]">
                Ubah filter topik atau akses untuk melihat unit Level 3 lainnya.
              </p>
            </div>
          )}
        </div>

        <p className="mt-7 max-w-4xl text-xs leading-5 text-[#475569]">
          Materi ini bersifat edukatif, bukan rekomendasi beli/jual atau nasihat investasi personal. Kinerja masa lalu tidak menjamin kinerja masa depan.
        </p>
      </main>
      <ComplianceFooter />
    </div>
  );
}
