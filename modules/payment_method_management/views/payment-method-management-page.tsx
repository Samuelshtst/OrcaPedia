"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Lock, RotateCcw } from "lucide-react";
import { SiteHeader } from "@/shared/components/site-header";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { LegalDocumentModal } from "@/shared/components/legal-document-modal";
import type { LegalDocKey } from "@/shared/lib/legal-documents";
import { DemoBanner } from "@/shared/components/demo-banner";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import { useAuthSession } from "@/shared/lib/use-auth-status";
import type {
  AdminRole,
  OrderEligibilityContext,
  PaymentMethodStore,
  PrototypeScenario,
  RevalidationResult,
} from "../types/payment-method";
import {
  createSeedStore,
  DEMO_ORDER_CONTEXTS,
  evaluateCatalogForOrder,
  formatRupiah,
  loadPaymentMethodStore,
  revalidateMethodForPaymentInitiation,
  savePaymentMethodStore,
  simulateDeactivateMethod,
} from "../data/payment-method-catalog";
import { ManualRenewalBadge } from "../components/status-badges";
import { UserPaymentSelector } from "../components/user-payment-selector";
import { RevalidationDialog } from "../components/payment-method-modals";
import { AdminConsolePanel } from "../components/admin-console-panel";

type ActiveTab = "user" | "admin";

interface ToastItem {
  id: string;
  message: string;
  isWarning?: boolean;
}

export function PaymentMethodManagementPage() {
  const isPrototype = isPrototypeMode();
  const { isStaff } = useAuthSession();
  const [activeTab, setActiveTab] = useState<ActiveTab>("user");
  const [store, setStore] = useState<PaymentMethodStore>(() =>
    createSeedStore("demo"),
  );
  const [orderIndex, setOrderIndex] = useState(0);
  const [selectedMethodId, setSelectedMethodId] = useState<string | null>(null);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocKey | null>(null);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [serviceError, setServiceError] = useState(false);
  const [userAlert, setUserAlert] = useState<string | null>(null);
  const [adminRole, setAdminRole] = useState<AdminRole>("ops");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [liveSubscriptionLabel, setLiveSubscriptionLabel] = useState<string | null>(null);
  const [livePendingOrder, setLivePendingOrder] = useState<{
    id: string;
    orderNumber: string;
    itemName: string;
    totalAmount: number;
    orderType: "SUBSCRIPTION" | "CONTENT_PURCHASE";
  } | null>(null);
  const [liveChannels, setLiveChannels] = useState<
    Array<{
      id: string;
      methodCode: string;
      displayName: string;
      methodType: string;
      institutionCode: string | null;
      description: string | null;
      userFeeAmount: number;
      feeDisclosure: string | null;
      lifecycleStatus: string;
      eligible: boolean;
    }> | null
  >(null);

  // Dialog revalidasi PB-19
  const [revalOpen, setRevalOpen] = useState(false);
  const [revalLoading, setRevalLoading] = useState(false);
  const [revalResult, setRevalResult] = useState<RevalidationResult | null>(
    null,
  );
  const revalTimerRef = useRef<number | null>(null);
  const loadTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isPrototype) {
      const loaded = loadPaymentMethodStore("demo");
      setStore(loaded);
      loadTimerRef.current = window.setTimeout(() => {
        setIsLoadingList(false);
      }, 350);
    } else {
      let cancelled = false;
      const syncLiveData = async () => {
        try {
          const [pmRes, ordRes, subRes] = await Promise.all([
            fetch("/api/payment-methods?includeAll=true", { cache: "no-store" }),
            fetch("/api/orders", { cache: "no-store" }),
            fetch("/api/subscriptions", { cache: "no-store" }),
          ]);
          if (cancelled) return;
          if (pmRes.ok) {
            const pmData = (await pmRes.json()) as {
              ok?: boolean;
              methods?: Array<{
                id: string;
                methodCode: string;
                displayName: string;
                methodType: string;
                institutionCode: string | null;
                description: string | null;
                userFeeAmount: number;
                feeDisclosure: string | null;
                lifecycleStatus: string;
                eligible: boolean;
              }>;
            };
            if (pmData.ok && Array.isArray(pmData.methods)) {
              setLiveChannels(pmData.methods);
            }
          }
          if (ordRes.ok) {
            const ordData = (await ordRes.json()) as {
              ok?: boolean;
              orders?: Array<{
                id: string;
                orderNumber: string;
                orderStatus: string;
                orderType: "SUBSCRIPTION" | "CONTENT_PURCHASE";
                totalAmount: number;
                item?: { itemNameSnapshot?: string } | null;
                itemName?: string;
              }>;
            };
            const list = ordData.orders ?? [];
            const params = new URLSearchParams(window.location.search);
            const requestedId = params.get("orderId");
            const matched =
              (requestedId ? list.find((o) => o.id === requestedId) : undefined) ??
              list.find((o) =>
                ["CREATED", "AWAITING_PAYMENT", "REVIEW_REQUIRED"].includes(o.orderStatus),
              ) ??
              null;
            if (matched) {
              setLivePendingOrder({
                id: matched.id,
                orderNumber: matched.orderNumber,
                itemName:
                  matched.itemName ??
                  matched.item?.itemNameSnapshot ??
                  (matched.orderType === "SUBSCRIPTION"
                    ? "Paket Langganan OrcaPedia"
                    : "Materi Level 3 Satuan"),
                totalAmount: Number(matched.totalAmount),
                orderType: matched.orderType,
              });
            } else {
              setLivePendingOrder(null);
            }
          }
          if (subRes.ok) {
            const subData = (await subRes.json()) as {
              ok?: boolean;
              subscription?: { packageName?: string; effectivePackageCode?: string } | null;
              snapshot?: { packageName?: string } | null;
            };
            const pkgName =
              subData.subscription?.packageName ?? subData.snapshot?.packageName ?? null;
            if (pkgName) {
              setLiveSubscriptionLabel(pkgName);
            }
          }
        } catch {
          // Gunakan katalog default bebas biaya layanan jika jaringan sementara terganggu
        } finally {
          if (!cancelled) setIsLoadingList(false);
        }
      };
      void syncLiveData();
      return () => {
        cancelled = true;
      };
    }

    return () => {
      if (loadTimerRef.current) window.clearTimeout(loadTimerRef.current);
      if (revalTimerRef.current) window.clearTimeout(revalTimerRef.current);
    };
  }, [isPrototype]);

  const pushToast = (message: string, isWarning?: boolean) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, isWarning }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  };

  const triggerSkeletonLoad = () => {
    if (loadTimerRef.current) window.clearTimeout(loadTimerRef.current);
    setIsLoadingList(true);
    loadTimerRef.current = window.setTimeout(() => {
      setIsLoadingList(false);
    }, 450);
  };

  const updateStore = (nextStore: PaymentMethodStore) => {
    setStore(nextStore);
    savePaymentMethodStore(nextStore);
  };

  const handleScenarioChange = (nextScenario: PrototypeScenario) => {
    const seeded = createSeedStore(nextScenario);
    updateStore(seeded);
    setSelectedMethodId(null);
    setUserAlert(null);
    setServiceError(false);
    if (activeTab === "user") {
      triggerSkeletonLoad();
    }
  };

  const orderContext: OrderEligibilityContext = useMemo(() => {
    const base = DEMO_ORDER_CONTEXTS[orderIndex] ?? DEMO_ORDER_CONTEXTS[0];
    return {
      ...base,
      environment: store.scenario === "demo" ? "DEMO" : "PRODUCTION",
    };
  }, [orderIndex, store.scenario]);

  const evaluatedCatalog = useMemo(() => {
    return evaluateCatalogForOrder(store, orderContext);
  }, [store, orderContext]);

  // Kosongkan pilihan jika metode terpilih tidak lagi eligible saat ganti order/skenario
  // (kecuali saat sedang mensimulasikan skenario TOCTOU sebelum tombol "Lanjut Bayar" ditekan)
  useEffect(() => {
    if (
      selectedMethodId &&
      pendingToctouIdRef.current !== selectedMethodId &&
      !evaluatedCatalog.eligible.some((x) => x.method.id === selectedMethodId)
    ) {
      setSelectedMethodId(null);
    }
  }, [evaluatedCatalog.eligible, selectedMethodId]);

  const selectedMethod = useMemo(() => {
    return (
      store.methods.find((m) => m.id === selectedMethodId) ?? null
    );
  }, [store.methods, selectedMethodId]);

  const feeAmount = selectedMethod?.userFeeAmount ?? 0;
  const totalAmount = orderContext.amount + feeAmount;
  const canProceedPay = Boolean(selectedMethod && termsAccepted);

  const handleSimulateDeactivateSelected = () => {
    if (!selectedMethod) {
      pushToast("Pilih satu metode pembayaran terlebih dahulu.", true);
      return;
    }
    const nextStore = simulateDeactivateMethod(store, selectedMethod.id);
    // Sengaja biarkan selectedMethodId tetap terisi di UI sampai klik "Lanjut Bayar"
    // untuk mensimulasikan skenario TOCTOU (AF-07) — kita simpan tanpa langsung memicu reset:
    setStore(nextStore);
    savePaymentMethodStore(nextStore);
    pushToast(
      `Simulasi: ${selectedMethod.displayName} baru saja dinonaktifkan oleh admin. Klik "Lanjut Bayar" untuk melihat revalidasi PB-19.`,
      true,
    );
  };

  // Untuk mensimulasikan TOCTOU secara autentik, kita tahan methodId yang dipilih di ref terpisah
  const pendingToctouIdRef = useRef<string | null>(null);

  const handleSimulateDeactivateForToctou = () => {
    if (!selectedMethod) {
      pushToast("Pilih satu metode pembayaran terlebih dahulu.", true);
      return;
    }
    pendingToctouIdRef.current = selectedMethod.id;
    handleSimulateDeactivateSelected();
  };

  const handleProceedPayment = () => {
    const targetId = pendingToctouIdRef.current ?? selectedMethodId;
    if (!targetId) return;

    setRevalOpen(true);
    setRevalLoading(true);
    setRevalResult(null);

    if (revalTimerRef.current) window.clearTimeout(revalTimerRef.current);
    revalTimerRef.current = window.setTimeout(() => {
      const result = revalidateMethodForPaymentInitiation(
        store,
        targetId,
        orderContext,
      );
      pendingToctouIdRef.current = null;
      setRevalLoading(false);

      if (!result.ok) {
        setRevalOpen(false);
        setSelectedMethodId(null);
        setUserAlert(
          result.errorMessage ??
            "Metode ini baru saja tidak tersedia. Silakan pilih metode lain — pesanan Anda tetap aman.",
        );
        triggerSkeletonLoad();
        return;
      }

      setRevalResult(result);
    }, 950);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
      <DemoBanner
        label="MODE DEMO / SIMULASI"
        description="Katalog kanal pembayaran dan aturan kelayakan fail-closed untuk pengujian PB-18."
      />
      <SiteHeader
        navItems={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Belajar", href: "/education" },
          { label: "Paket", href: "/paket" },
          { label: "Checkout", href: "/checkout" },
          { label: "Metode Bayar", href: "/metode-pembayaran", active: true },
        ]}
        showDefaultAuthCta={!isPrototype && !isStaff}
        rightSlot={
          isPrototype || isStaff ? (
            <div
              role="tablist"
              aria-label="Mode tampilan metode pembayaran"
              className="flex items-center gap-1 text-xs sm:text-sm font-medium"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "user"}
                onClick={() => {
                  setActiveTab("user");
                  triggerSkeletonLoad();
                }}
                className={`min-h-12 rounded-xl px-3 transition ${
                  activeTab === "user"
                    ? "bg-[#0F172A] text-white"
                    : "text-[#475569] hover:bg-[#F1F5F9]"
                }`}
              >
                Pengguna
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "admin"}
                onClick={() => setActiveTab("admin")}
                className={`min-h-12 rounded-xl px-3 transition ${
                  activeTab === "admin"
                    ? "bg-[#0F172A] text-white"
                    : "text-[#475569] hover:bg-[#F1F5F9]"
                }`}
              >
                Admin
              </button>
            </div>
          ) : undefined
        }
      />

      {/* Prototype Control Bar */}
      {isPrototype && (
      <div className="border-b border-[#F59E0B]/40 bg-[#FFFBEB] text-xs text-[#0F172A]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
          <strong className="font-semibold text-[#B45309]">
            Kontrol prototipe:
          </strong>

          <label htmlFor="pm-proto-scenario" className="flex items-center gap-1.5">
            <span className="text-[#475569]">Skenario</span>
            <select
              id="pm-proto-scenario"
              name="scenario"
              value={store.scenario}
              onChange={(event) =>
                handleScenarioChange(event.target.value as PrototypeScenario)
              }
              className="min-h-12 rounded-xl border border-[#CBD5E1] bg-white px-2.5 text-xs font-medium text-[#0F172A]"
            >
              <option value="demo">Phase 1 — Demo / Simulated</option>
              <option value="live">
                Phase 2 — Live (aktivasi bertahap, simulasi)
              </option>
            </select>
          </label>

          {activeTab === "user" ? (
            <>
              <label htmlFor="pm-proto-order" className="flex items-center gap-1.5">
                <span className="text-[#475569]">Order</span>
                <select
                  id="pm-proto-order"
                  name="orderIndex"
                  value={orderIndex}
                  onChange={(event) => {
                    setOrderIndex(Number(event.target.value));
                    setSelectedMethodId(null);
                    setUserAlert(null);
                    triggerSkeletonLoad();
                  }}
                  className="min-h-12 rounded-xl border border-[#CBD5E1] bg-white px-2.5 text-xs font-medium text-[#0F172A]"
                >
                  {DEMO_ORDER_CONTEXTS.map((ord, idx) => (
                    <option key={ord.id} value={idx}>
                      {ord.orderName.split(":")[0]} — {formatRupiah(ord.amount)}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSimulateDeactivateForToctou}
                  className="inline-flex min-h-12 items-center rounded-xl border border-[#F59E0B]/50 bg-white px-3 font-semibold text-[#92400E] hover:text-[#0F172A]"
                >
                  Nonaktifkan metode terpilih
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setServiceError(true);
                    triggerSkeletonLoad();
                  }}
                  className="inline-flex min-h-12 items-center rounded-xl border border-[#F59E0B]/50 bg-white px-3 font-semibold text-[#92400E] hover:text-[#0F172A]"
                >
                  Simulasikan gangguan layanan
                </button>
              </div>
            </>
          ) : (
            <label htmlFor="pm-proto-admin-role" className="flex items-center gap-1.5">
              <span className="text-[#475569]">Peran RBAC</span>
              <select
                id="pm-proto-admin-role"
                name="adminRole"
                value={adminRole}
                onChange={(event) =>
                  setAdminRole(event.target.value as AdminRole)
                }
                className="min-h-12 rounded-xl border border-[#CBD5E1] bg-white px-2.5 text-xs font-medium text-[#0F172A]"
              >
                <option value="ops">Payment Ops Admin</option>
                <option value="reviewer">Compliance Reviewer</option>
                <option value="none">Tanpa izin</option>
              </select>
            </label>
          )}

          <button
            type="button"
            onClick={() => handleScenarioChange(store.scenario)}
            className="ml-auto inline-flex min-h-12 items-center gap-1 rounded-xl px-3 font-medium text-[#475569] hover:bg-white hover:text-[#0F172A]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
            Reset simulasi
          </button>
        </div>
      </div>
      )}

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {activeTab === "user" ? (
          <>
            {/* Stepper PB-17 → PB-18 → PB-19 */}
            <ol className="mb-6 flex items-center gap-2 text-sm text-[#475569]">
              <li className="opacity-65">① Paket</li>
              <li aria-hidden="true">—</li>
              <li className="font-semibold text-[#0D9488]">② Pembayaran</li>
              <li aria-hidden="true">—</li>
              <li className="opacity-65">③ Instruksi</li>
            </ol>

            <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
              <section>
                <h1 className="font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl">
                  Pilih Cara Bayar
                </h1>
                <p className="mb-5 mt-1.5 text-sm leading-relaxed text-[#475569]">
                  Bayar layanan OrcaPedia dengan kanal yang tersedia saat ini.
                  Urutan daftar bukan rekomendasi kanal.
                </p>

                <UserPaymentSelector
                  eligible={evaluatedCatalog.eligible}
                  unavailable={evaluatedCatalog.unavailable}
                  selectedMethodId={selectedMethodId}
                  onSelectMethod={(id) => {
                    pendingToctouIdRef.current = null;
                    setSelectedMethodId(id);
                    setUserAlert(null);
                  }}
                  loading={isLoadingList}
                  serviceError={serviceError}
                  onRetry={() => {
                    setServiceError(false);
                    triggerSkeletonLoad();
                  }}
                  alertMessage={userAlert}
                  showDemoBanner={store.scenario === "demo"}
                />
              </section>

              {/* Ringkasan Order / Informasi Kanal */}
              <aside className="self-start lg:sticky lg:top-24">
                {!isPrototype && !livePendingOrder ? (
                  <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                    <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                      Informasi Kanal Pembayaran
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                      Tidak ada pesanan yang sedang menunggu pembayaran saat ini.
                    </p>
                    {liveSubscriptionLabel ? (
                      <div className="mt-3 rounded-xl border border-[#80CBC4]/60 bg-[#0D9488]/10 px-3.5 py-2.5 text-sm font-semibold text-[#0F766E]">
                        Paket Aktif: {liveSubscriptionLabel}
                      </div>
                    ) : null}
                    <div className="mt-4 space-y-2 text-xs text-[#475569]">
                      <div className="flex justify-between gap-2">
                        <span>Biaya layanan (mode simulasi)</span>
                        <span className="font-semibold tabular-nums text-[#0F172A]">Rp0</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span>Kanal tersedia</span>
                        <span className="font-semibold tabular-nums text-[#0F172A]">
                          {liveChannels
                            ? `${liveChannels.filter((c) => c.eligible).length} aktif`
                            : `${evaluatedCatalog.eligible.length} aktif`}
                        </span>
                      </div>
                    </div>
                    <div className="mt-4">
                      <ManualRenewalBadge />
                    </div>
                    <div className="mt-5 grid gap-2">
                      <Link
                        href="/paket"
                        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0B7F75]"
                      >
                        <span>Lihat Paket Belajar</span>
                        <ArrowRight className="h-4 w-4" strokeWidth={2} />
                      </Link>
                      <Link
                        href="/checkout"
                        className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                      >
                        Riwayat Pesanan
                      </Link>
                    </div>
                  </div>
                ) : (
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                  <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                    Ringkasan Order
                  </h2>

                  <div className="mt-3 space-y-2.5 text-sm">
                    <div className="font-medium text-[#0F172A]">
                      {!isPrototype && livePendingOrder
                        ? livePendingOrder.itemName
                        : orderContext.orderName}
                    </div>
                    {!isPrototype && livePendingOrder ? (
                      <div className="text-xs tabular-nums text-[#64748B]">
                        No. Pesanan: {livePendingOrder.orderNumber}
                      </div>
                    ) : null}
                    <div className="flex justify-between gap-2">
                      <span className="text-[#475569]">Subtotal</span>
                      <span className="font-medium tabular-nums text-[#0F172A]">
                        {formatRupiah(
                          !isPrototype && livePendingOrder
                            ? livePendingOrder.totalAmount
                            : orderContext.amount,
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#475569]">
                        Biaya metode{" "}
                        {selectedMethod ? `(${selectedMethod.displayName})` : ""}
                      </span>
                      <span className="font-medium tabular-nums text-[#0F172A]">
                        {selectedMethod ? formatRupiah(feeAmount) : "Rp0"}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 border-t border-[#E2E8F0] pt-3 text-base">
                      <strong className="font-bold text-[#0F172A]">Total</strong>
                      <strong className="font-heading font-bold tabular-nums text-[#0F172A]">
                        {formatRupiah(
                          !isPrototype && livePendingOrder
                            ? livePendingOrder.totalAmount + feeAmount
                            : totalAmount,
                        )}
                      </strong>
                    </div>
                  </div>

                  <div className="mt-4">
                    <ManualRenewalBadge />
                  </div>

                  {!isPrototype && livePendingOrder ? (
                    <Link
                      href={`/pembayaran?orderId=${encodeURIComponent(livePendingOrder.id)}`}
                      className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0B7F75]"
                    >
                      <span>Lanjut ke Instruksi Pembayaran</span>
                      <ArrowRight className="h-4 w-4" strokeWidth={2} />
                    </Link>
                  ) : (
                    <>
                      <div className="mt-4 flex min-h-12 items-start gap-2.5 text-sm text-[#0F172A]">
                        <input
                          id="pm-terms-accepted"
                          name="termsAccepted"
                          type="checkbox"
                          checked={termsAccepted}
                          onChange={(event) =>
                            setTermsAccepted(event.target.checked)
                          }
                          className="mt-1 h-4 w-4 shrink-0 accent-[#0D9488]"
                        />
                        <span>
                          <label htmlFor="pm-terms-accepted" className="cursor-pointer">
                            Saya setuju dengan{" "}
                          </label>
                          <button
                            type="button"
                            onClick={() => setLegalDoc("terms")}
                            className="font-semibold text-[#0D9488] underline hover:text-[#0F766E]"
                          >
                            Syarat &amp; Ketentuan
                          </button>{" "}
                          OrcaPedia.
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={!canProceedPay}
                        onClick={handleProceedPayment}
                        className="mt-3 hidden min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0B7F75] disabled:cursor-not-allowed disabled:bg-[#CBD5E1] md:inline-flex"
                      >
                        <span className="tabular-nums">
                          {selectedMethod
                            ? `Lanjut Bayar · Total ${formatRupiah(totalAmount)}`
                            : "Lanjut Bayar"}
                        </span>
                        <ArrowRight className="h-4 w-4" strokeWidth={2} />
                      </button>
                    </>
                  )}

                  <p className="mt-3.5 flex items-start gap-2 text-xs leading-relaxed text-[#475569]">
                    <Lock
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#475569]"
                      strokeWidth={2}
                    />
                    <span>
                      OrcaPedia tidak pernah meminta PIN, password, OTP, atau
                      CVV.
                    </span>
                  </p>
                </div>
                )}

                <div className="mt-3 text-center text-xs text-[#475569]">
                  Ingin melihat alur order &amp; riwayat lengkap?{" "}
                  <Link
                    href="/checkout"
                    className="font-semibold text-[#0D9488] hover:underline"
                  >
                    Buka Checkout
                  </Link>
                </div>
              </aside>
            </div>

            {/* Sticky Mobile Bottom Bar */}
            <div className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between border-t border-[#E2E8F0] bg-white px-4 py-3 shadow-lg md:hidden">
              <div>
                <div className="text-xs text-[#475569]">Total</div>
                <div className="font-heading text-base font-bold tabular-nums text-[#0F172A]">
                  {formatRupiah(totalAmount)}
                </div>
              </div>
              <button
                type="button"
                disabled={!canProceedPay}
                onClick={handleProceedPayment}
                className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-[#0D9488] px-6 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#CBD5E1]"
              >
                <span>Lanjut Bayar</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
          </>
        ) : (
          <AdminConsolePanel
            store={store}
            role={adminRole}
            onStoreChange={updateStore}
            onToast={pushToast}
          />
        )}
      </main>

      {/* Footer Disclaimer */}
      <ComplianceFooter
        bottomClearanceClass={activeTab === "user" ? "pb-24 md:pb-8" : ""}
        extraNote={
          <p>
            Seluruh data dan status aktivasi metode pembayaran pada halaman ini
            adalah simulasi.
          </p>
        }
      />

      <LegalDocumentModal
        open={legalDoc !== null}
        initialDoc={legalDoc ?? "terms"}
        onClose={() => setLegalDoc(null)}
      />

      {/* Revalidation Dialog (PB-19 TOCTOU) */}
      <RevalidationDialog
        open={revalOpen}
        loading={revalLoading}
        method={selectedMethod}
        result={revalResult}
        onClose={() => {
          setRevalOpen(false);
          setRevalResult(null);
        }}
      />

      {/* Toast Region */}
      <div
        aria-live="polite"
        className="fixed right-4 top-20 z-50 flex flex-col gap-2"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`max-w-xs rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${
              toast.isWarning
                ? "border border-[#F59E0B] bg-[#F59E0B] text-[#0F172A]"
                : "bg-[#0F172A] text-white"
            }`}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </div>
  );
}
