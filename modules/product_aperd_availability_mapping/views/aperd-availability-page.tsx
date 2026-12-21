"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CloudOff,
  Hourglass,
  Info,
} from "lucide-react";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { DemoBanner } from "@/shared/components/demo-banner";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import { useAuthSession } from "@/shared/lib/use-auth-status";
import { SiteHeader } from "@/shared/components/site-header";
import { useAuthStatus } from "@/shared/lib/use-auth-status";
import {
  buildPrototypeAdminDetails,
  PROTOTYPE_PRODUCT_FIXTURES,
  PROTOTYPE_TODAY_LABEL,
} from "../lib/mock-scenarios";
import type {
  AperdAvailabilityStatus,
  ProductAperdAvailabilityItemDTO,
  ProductAperdAvailabilityListResponseDTO,
} from "../types/aperd-availability";
import { AperdAvailabilityCard } from "../components/aperd-card";
import { AdminMappingConsole } from "../components/admin-mapping-console";
import { HandoffConsentModal } from "../components/handoff-consent-modal";
import { AvailabilityStatusBadge, STATUS_META } from "../components/status-badge";

const STATUS_KEYS: AperdAvailabilityStatus[] = [
  "AVAILABLE",
  "NOT_AVAILABLE",
  "PENDING_VERIFICATION",
  "OUTDATED_NEEDS_UPDATE",
];

export function AperdAvailabilityPage({
  productId,
  backHref,
}: {
  productId: string;
  backHref?: string;
}) {
  const router = useRouter();
  const isPrototype = isPrototypeMode();
  const { authenticated: isAuthenticated, isStaff } = useAuthSession();
  const [activeTab, setActiveTab] = useState<"user" | "admin">("user");
  const [prototypeMode, setPrototypeMode] = useState(false);
  const [protoProductIdx, setProtoProductIdx] = useState(0);
  const [protoAccess, setProtoAccess] = useState<"v" | "r">("v");
  const [protoRole, setProtoRole] = useState<"op" | "rev" | "none">("op");

  const [statusFilter, setStatusFilter] = useState<"" | AperdAvailabilityStatus>("");
  const [sortOrder, setSortOrder] = useState<"az" | "za">("az");
  const [simulatedError, setSimulatedError] = useState(false);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [data, setData] =
    useState<ProductAperdAvailabilityListResponseDTO | null>(null);

  const [handoffItem, setHandoffItem] =
    useState<ProductAperdAvailabilityItemDTO | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const initialProtoDetails = useMemo(() => buildPrototypeAdminDetails(), []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 4000);
  }, []);

  const fetchRuntimeAvailability = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs = new URLSearchParams();
      if (statusFilter) qs.set("status", statusFilter);
      qs.set("sort", sortOrder);
      const res = await fetch(
        `/api/aperd-availability/${encodeURIComponent(productId)}?${qs.toString()}`,
        { cache: "no-store" }
      );
      const json = (await res.json()) as {
        data?: ProductAperdAvailabilityListResponseDTO;
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setData(null);
        setErrorMsg(
          json.error?.message ??
            "Ketersediaan belum dapat dimuat. Kami tidak menampilkan data lama sebagai terkini."
        );
        return;
      }
      setData(json.data);
    } catch {
      setData(null);
      setErrorMsg(
        "Ketersediaan belum dapat dimuat. Kami tidak menampilkan data lama sebagai terkini."
      );
    } finally {
      setLoading(false);
    }
  }, [productId, statusFilter, sortOrder]);

  useEffect(() => {
    if (activeTab !== "user") return;
    if (prototypeMode) {
      setLoading(true);
      const timer = setTimeout(() => {
        setLoading(false);
      }, 250);
      return () => clearTimeout(timer);
    }
    void fetchRuntimeAvailability();
  }, [activeTab, prototypeMode, protoProductIdx, statusFilter, sortOrder, fetchRuntimeAvailability]);

  const effectiveViewData: ProductAperdAvailabilityListResponseDTO | null =
    useMemo(() => {
      if (!prototypeMode) return data;
      const base =
        PROTOTYPE_PRODUCT_FIXTURES[protoProductIdx]?.response ??
        PROTOTYPE_PRODUCT_FIXTURES[0].response;
      const filtered = base.items
        .filter((it) => (!statusFilter ? true : it.effectiveStatus === statusFilter))
        .sort((a, b) => {
          const cmp = a.aperd.displayName.localeCompare(
            b.aperd.displayName,
            "id-ID"
          );
          return sortOrder === "az" ? cmp : -cmp;
        });
      return { ...base, sortOrder, items: filtered };
    }, [prototypeMode, data, protoProductIdx, statusFilter, sortOrder]);

  const isLoggedInView = prototypeMode ? protoAccess === "r" : isAuthenticated;

  const handleConfirmHandoff = async (item: ProductAperdAvailabilityItemDTO) => {
    setHandoffItem(null);
    if (prototypeMode) {
      showToast(`Simulasi: dialihkan ke ${item.aperd.shortName}.`);
      return;
    }
    try {
      const res = await fetch(
        `/api/aperd-availability/${encodeURIComponent(productId)}/${encodeURIComponent(item.aperd.id)}/eligibility`,
        { cache: "no-store" }
      );
      const json = (await res.json()) as {
        data?: { eligible: boolean; aperdName: string };
      };
      if (!res.ok || !json.data?.eligible) {
        showToast("Status ketersediaan berubah; pengalihan dibatalkan.");
        void fetchRuntimeAvailability();
        return;
      }
      router.push(
        `/katalog/${encodeURIComponent(productId)}/lanjut?aperdId=${encodeURIComponent(item.aperd.id)}&entry=PRODUCT_DETAIL`
      );
    } catch {
      showToast("Gagal memeriksa kelayakan handoff saat ini.");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
      {/* Bar Kontrol Prototipe (default: Runtime Database) */}
      <DemoBanner
        label={`MODE DEMO / SIMULASI · ${PROTOTYPE_TODAY_LABEL}`}
        description={
          isLoggedInView
            ? "Mode pratinjau pengguna terdaftar."
            : "Mode pratinjau pengunjung publik."
        }
      >
        <label htmlFor="aperd-proto-toggle" className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-[#F59E0B]/50 bg-white px-3 text-xs font-semibold text-[#92400E]">
          <input
            id="aperd-proto-toggle"
            name="prototypeMode"
            type="checkbox"
            checked={prototypeMode}
            onChange={(e) => {
              setPrototypeMode(e.target.checked);
              setSimulatedError(false);
              setStatusFilter("");
            }}
            className="h-4 w-4 accent-[#0D9488]"
          />
          <span>Kontrol prototipe</span>
        </label>

        {prototypeMode && activeTab === "user" ? (
          <>
            <label htmlFor="aperd-proto-product" className="flex items-center gap-1.5 text-[#0F172A]">
              <span>Produk</span>
              <select
                id="aperd-proto-product"
                name="protoProductIdx"
                value={protoProductIdx}
                onChange={(e) => {
                  setProtoProductIdx(Number(e.target.value));
                  setStatusFilter("");
                  setSimulatedError(false);
                }}
                className="min-h-12 rounded-xl border border-[#F59E0B]/50 bg-white px-2.5 text-xs"
              >
                {PROTOTYPE_PRODUCT_FIXTURES.map((fx, i) => (
                  <option key={fx.id} value={i}>
                    {fx.label}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="aperd-proto-access" className="flex items-center gap-1.5 text-[#0F172A]">
              <span>Akses</span>
              <select
                id="aperd-proto-access"
                name="protoAccess"
                value={protoAccess}
                onChange={(e) => setProtoAccess(e.target.value as "v" | "r")}
                className="min-h-12 rounded-xl border border-[#F59E0B]/50 bg-white px-2.5 text-xs"
              >
                <option value="v">Pengunjung</option>
                <option value="r">Pengguna Terdaftar</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => setSimulatedError(true)}
              className="inline-flex min-h-12 items-center rounded-xl border border-[#F59E0B]/50 bg-white px-3 text-xs font-semibold text-[#92400E] transition hover:bg-[#FFFBEB]"
            >
              Simulasikan gagal muat
            </button>
          </>
        ) : null}

        {prototypeMode && activeTab === "admin" ? (
          <label htmlFor="aperd-proto-role" className="flex items-center gap-1.5 text-[#0F172A]">
            <span>Peran</span>
            <select
              id="aperd-proto-role"
              name="protoRole"
              value={protoRole}
              onChange={(e) =>
                setProtoRole(e.target.value as "op" | "rev" | "none")
              }
              className="min-h-12 rounded-xl border border-[#F59E0B]/50 bg-white px-2.5 text-xs"
            >
              <option value="op">Data Operator</option>
              <option value="rev">Reviewer</option>
              <option value="none">Tanpa izin</option>
            </select>
          </label>
        ) : null}
      </DemoBanner>

      <SiteHeader
        mobileBreakpoint="lg"
        navItems={[
          { label: "Katalog", href: "/katalog" },
          {
            label: "Detail Produk",
            href: backHref || `/katalog/${encodeURIComponent(productId)}`,
          },
          {
            label: "Ketersediaan APERD",
            href: `/katalog/${encodeURIComponent(productId)}/aperd`,
            active: true,
          },
          {
            label: "Bandingkan",
            href: `/katalog/${encodeURIComponent(productId)}/bandingkan`,
          },
        ]}
        rightSlot={
          isPrototype || isStaff ? (
            <div
              role="group"
              aria-label="Mode tampilan ketersediaan APERD"
              className="flex items-center gap-1.5 text-xs font-semibold sm:text-sm"
            >
              <button
                type="button"
                onClick={() => setActiveTab("user")}
                className={`min-h-12 rounded-xl px-3 transition ${
                  activeTab === "user"
                    ? "bg-[#0F172A] text-white"
                    : "border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F9FAFB]"
                }`}
              >
                Pengguna
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("admin")}
                className={`min-h-12 rounded-xl px-3 transition ${
                  activeTab === "admin"
                    ? "bg-[#0F172A] text-white"
                    : "border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F9FAFB]"
                }`}
              >
                Admin Console
              </button>
            </div>
          ) : undefined
        }
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {activeTab === "admin" ? (
          <AdminMappingConsole
            prototypeMode={prototypeMode}
            prototypeRole={protoRole}
            initialProtoDetails={initialProtoDetails}
            onToast={showToast}
          />
        ) : (
          <>
            <Link
              href={backHref || `/katalog/${encodeURIComponent(productId)}`}
              className="inline-flex min-h-[48px] items-center gap-1.5 text-sm font-medium text-[#0D9488] hover:text-[#0F766E]"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Kembali ke detail produk</span>
            </Link>

            {effectiveViewData ? (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <strong className="font-heading text-lg text-[#0F172A]">
                  {effectiveViewData.product.productName}
                </strong>
                <span className="rounded bg-[#0F172A]/5 px-2 py-0.5 text-[11px] font-semibold text-[#0F172A]">
                  {effectiveViewData.product.categoryLabel}
                </span>
                {effectiveViewData.isDemo ? (
                  <span className="rounded bg-[#F59E0B] px-2 py-0.5 text-[11px] font-semibold text-[#0F172A]">
                    DEMO
                  </span>
                ) : null}
                <span className="text-[#475569]">
                  {effectiveViewData.product.investmentManagerName}
                </span>
              </div>
            ) : null}

            <h1 className="mt-4 font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl">
              Ketersediaan di APERD
            </h1>
            <p className="mt-1.5 flex items-start gap-2 text-sm text-[#475569]">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-[#0F172A]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>
                Ada di katalog tidak berarti tersedia di semua APERD. Cek dulu
                sebelum melangkah.
              </span>
            </p>

            {isPrototype && (
              <div className="mt-3 flex items-start gap-3 rounded-xl border border-[#F59E0B]/50 bg-[#F59E0B]/10 p-3 text-sm">
                <span className="shrink-0 rounded bg-[#F59E0B] px-2 py-1 font-heading text-[11px] font-bold text-[#0F172A]">
                  DEMO / SIMULASI
                </span>
                <span className="text-[#0F172A]">
                  APERD, ketentuan, dan tanggal di halaman ini bersifat simulasi
                  untuk pratinjau alur sebelum kerja sama mitra aktif.
                </span>
              </div>
            )}

            {/* Ringkasan status */}
            {effectiveViewData ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {STATUS_KEYS.map((st) => (
                  <span
                    key={st}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
                  >
                    <AvailabilityStatusBadge status={st} />
                    <strong className="ml-0.5 tabular-nums text-[#0F172A]">
                      {effectiveViewData.counts[st]}
                    </strong>
                  </span>
                ))}
              </div>
            ) : null}

            {/* Filter status & urutan netral */}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <div
                role="group"
                aria-label="Filter status ketersediaan APERD"
                className="flex flex-wrap gap-2"
              >
                <button
                  type="button"
                  aria-pressed={statusFilter === ""}
                  onClick={() => setStatusFilter("")}
                  className={`min-h-[48px] rounded-full border px-4 text-sm font-medium transition ${
                    statusFilter === ""
                      ? "border-[#0F172A] bg-[#0F172A] text-white"
                      : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
                  }`}
                >
                  Semua
                </button>
                {STATUS_KEYS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    aria-pressed={statusFilter === st}
                    onClick={() => setStatusFilter(st)}
                    className={`min-h-[48px] rounded-full border px-4 text-sm font-medium transition ${
                      statusFilter === st
                        ? "border-[#0F172A] bg-[#0F172A] text-white"
                        : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    {STATUS_META[st].label}
                  </button>
                ))}
              </div>

              <label className="ml-auto flex items-center gap-2 text-sm text-[#475569]">
                <span>Urutan</span>
                <select
                  id="aperd-availability-sort"
                  name="sortOrder"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as "az" | "za")}
                  className="min-h-[48px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A]"
                >
                  <option value="az">Nama APERD A–Z</option>
                  <option value="za">Nama APERD Z–A</option>
                </select>
              </label>
            </div>
            <p className="mt-1.5 text-xs text-[#64748B]">
              Diurutkan berdasarkan nama APERD. Tidak dipengaruhi komisi atau
              sponsor.
            </p>

            {/* Grid kartu */}
            <div aria-live="polite" className="mt-4 grid gap-4 md:grid-cols-2">
              {loading ? (
                <>
                  <div className="h-64 animate-pulse rounded-2xl bg-[#E2E8F0]" />
                  <div className="h-64 animate-pulse rounded-2xl bg-[#E2E8F0]" />
                </>
              ) : simulatedError || errorMsg ? (
                <div className="rounded-2xl border border-[#F59E0B]/60 bg-white p-8 text-center md:col-span-2">
                  <CloudOff
                    className="mx-auto h-8 w-8 text-[#F59E0B]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <h2 className="mt-2 font-heading text-lg font-bold text-[#0F172A]">
                    Ketersediaan belum dapat dimuat.
                  </h2>
                  <p className="mt-1 text-sm text-[#475569]">
                    {errorMsg ||
                      "Kami tidak menampilkan data lama sebagai terkini. Coba lagi sebentar."}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSimulatedError(false);
                      if (!prototypeMode) void fetchRuntimeAvailability();
                    }}
                    className="mt-4 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0F172A] px-5 text-sm font-semibold text-white hover:bg-[#1E293B]"
                  >
                    Coba lagi
                  </button>
                </div>
              ) : !effectiveViewData || effectiveViewData.counts.total === 0 ? (
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center md:col-span-2">
                  <Hourglass
                    className="mx-auto h-8 w-8 text-[#F59E0B]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <h2 className="mt-2 font-heading text-lg font-bold text-[#0F172A]">
                    Belum ada APERD terverifikasi untuk produk ini.
                  </h2>
                  <p className="mt-1 text-sm text-[#475569]">
                    Kami tidak menampilkan tombol lanjut sampai ada bukti
                    ketersediaan.
                  </p>
                </div>
              ) : effectiveViewData.items.length === 0 ? (
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#475569] md:col-span-2">
                  Tidak ada APERD dengan status ini.{" "}
                  <button
                    type="button"
                    onClick={() => setStatusFilter("")}
                    className="inline-flex min-h-12 items-center px-2 font-semibold text-[#0D9488] underline"
                  >
                    Tampilkan semua
                  </button>
                </div>
              ) : (
                <>
                  {effectiveViewData.items.map((item) => (
                    <AperdAvailabilityCard
                      key={item.mappingId}
                      item={item}
                      onSelectHandoff={setHandoffItem}
                    />
                  ))}
                  {effectiveViewData.counts.total > 0 ? (
                    <Link
                      href={`/katalog/${encodeURIComponent(productId)}/bandingkan`}
                      className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC] md:col-span-2"
                    >
                      Bandingkan APERD
                    </Link>
                  ) : null}
                </>
              )}
            </div>

            <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#F59E0B]/50 bg-white p-4 text-sm">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <p className="leading-relaxed text-[#334155]">
                <strong className="font-semibold text-[#0F172A]">
                  KYC, pembukaan rekening, dan pembelian dilakukan di APERD,
                  bukan di OrcaPedia.
                </strong>{" "}
                Informasi ketersediaan bersifat edukatif dan dapat berubah.
                Bukan nasihat investasi.
              </p>
            </div>
          </>
        )}
      </main>

      <ComplianceFooter />

      <HandoffConsentModal
        productName={effectiveViewData?.product.productName ?? "Produk Reksa Dana"}
        item={handoffItem}
        onClose={() => setHandoffItem(null)}
        onConfirm={(it) => void handleConfirmHandoff(it)}
      />

      {toast ? (
        <div
          aria-live="polite"
          className="fixed right-4 top-20 z-50 max-w-xs rounded-xl bg-[#0F172A] px-4 py-3 text-sm text-white shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
