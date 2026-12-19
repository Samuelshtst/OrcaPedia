"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { MutualFundCategoryCode } from "@prisma/client";
import {
  ArrowLeft,
  ChevronDown,
  FlaskConical,
  Globe,
  Info,
  Search,
  UserCheck,
  X,
} from "lucide-react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import {
  CATEGORY_SHORT_LABELS,
  type FilterExplanationDTO,
  type RiskFilterResponseDTO,
  type RiskFilterSortCode,
  type RiskWarningDetailDTO,
} from "../types/risk-filter";
import {
  buildPrototypeRiskFilterResponse,
  type PrototypeAccessMode,
  type PrototypeHorizonKey,
  type PrototypeReadinessMode,
} from "../lib/mock-scenarios";
import { buildFilterExplanation } from "../lib/explanation-registry";
import { ProfileContextPanel } from "../components/profile-context-panel";
import { FilteredProductCard } from "../components/filter-cards";
import {
  MethodologyModal,
  WarningModal,
} from "../components/warning-modal";
import {
  ComplianceFooter,
  ComplianceNotice,
  CriteriaSummary,
  FallbackBanner,
  FilterEmptyState,
  FilterErrorState,
  FilterSkeletonGrid,
} from "../components/filter-states";

const CATEGORY_OPTIONS: Array<{ value: "" | MutualFundCategoryCode; label: string }> = [
  { value: "", label: "Semua kategori" },
  { value: "RDPU", label: CATEGORY_SHORT_LABELS.RDPU },
  { value: "RDPT", label: CATEGORY_SHORT_LABELS.RDPT },
  { value: "RD_CAMPURAN", label: CATEGORY_SHORT_LABELS.RD_CAMPURAN },
  { value: "RD_SAHAM", label: CATEGORY_SHORT_LABELS.RD_SAHAM },
];

export function RiskBasedFilterPage() {
  // Mode nyata DB vs Kontrol Prototipe MO-26 (terisolasi dari DB)
  const [usePrototype, setUsePrototype] = useState(false);

  // Filter faktual bersama
  const [personalEnabled, setPersonalEnabled] = useState(true);
  const [category, setCategory] = useState<"" | MutualFundCategoryCode>("");
  const [managerId, setManagerId] = useState("");
  const [keywordInput, setKeywordInput] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  const [sort, setSort] = useState<RiskFilterSortCode>("name_asc");

  // State kontrol prototipe DEMO / SIMULASI (MO-26)
  const [protoAccess, setProtoAccess] = useState<PrototypeAccessMode>("MODERATE");
  const [protoHorizon, setProtoHorizon] = useState<PrototypeHorizonKey>("Y3_5");
  const [protoReadiness, setProtoReadiness] = useState<PrototypeReadinessMode>("READY");
  const [protoRulesetUnavailable, setProtoRulesetUnavailable] = useState(false);

  // Data state (mode DB real)
  const [apiData, setApiData] = useState<RiskFilterResponseDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [authLabel, setAuthLabel] = useState<string | null>(null);

  // Modals & toast
  const [warningModal, setWarningModal] = useState<{
    open: boolean;
    productName: string | null;
    detail: RiskWarningDetailDTO | null;
  }>({ open: false, productName: null, detail: null });

  const [methodologyModal, setMethodologyModal] = useState<{
    open: boolean;
    explanation: FilterExplanationDTO | null;
  }>({ open: false, explanation: null });

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  // Debounce keyword
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedKeyword(keywordInput.replace(/\s+/g, " ").trim());
    }, 250);
    return () => clearTimeout(t);
  }, [keywordInput]);

  // Cek sesi header (non-blocking)
  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!active) return;
        if (j?.authenticated && j?.user?.fullName) {
          setAuthLabel(j.user.fullName);
        } else {
          setAuthLabel(null);
        }
      })
      .catch(() => {
        if (active) setAuthLabel(null);
      });
    return () => {
      active = false;
    };
  }, []);

  // Fetch server-side DB evaluation
  const fetchRealFilter = useCallback(async () => {
    if (usePrototype) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const qs = new URLSearchParams();
      qs.set("personal", String(personalEnabled));
      if (category) qs.set("category", category);
      if (managerId) qs.set("investmentManagerId", managerId);
      if (debouncedKeyword) qs.set("keyword", debouncedKeyword);
      qs.set("sort", sort);

      const res = await fetch(`/api/risk-filter?${qs.toString()}`, {
        credentials: "same-origin",
      });
      const json = (await res.json()) as {
        data?: RiskFilterResponseDTO;
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        throw new Error(
          json.error?.message || "Penyaringan belum dapat dimuat saat ini."
        );
      }
      setApiData(json.data);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Terjadi gangguan saat memuat penyaringan."
      );
    } finally {
      setLoading(false);
    }
  }, [usePrototype, personalEnabled, category, managerId, debouncedKeyword, sort]);

  useEffect(() => {
    if (!usePrototype) {
      fetchRealFilter();
    }
  }, [usePrototype, fetchRealFilter]);

  const prototypeData = useMemo(() => {
    if (!usePrototype) return null;
    return buildPrototypeRiskFilterResponse({
      access: protoAccess,
      horizon: protoHorizon,
      readiness: protoReadiness,
      rulesetUnavailable: protoRulesetUnavailable,
      personalEnabled,
      category,
      managerId,
      keyword: debouncedKeyword,
      sort,
    });
  }, [
    usePrototype,
    protoAccess,
    protoHorizon,
    protoReadiness,
    protoRulesetUnavailable,
    personalEnabled,
    category,
    managerId,
    debouncedKeyword,
    sort,
  ]);

  const data = usePrototype ? prototypeData : apiData;
  const isPersonalApplied = data?.personalFilterStatus === "APPLIED";
  const isRulesetBlocked =
    data?.personalFilterStatus === "RULESET_UNAVAILABLE" ||
    data?.personalFilterStatus === "RULESET_CONFLICT" ||
    data?.personalFilterStatus === "NO_MATCHING_RULE";

  const handleResetFilters = () => {
    setCategory("");
    setManagerId("");
    setKeywordInput("");
    setDebouncedKeyword("");
    setSort("name_asc");
  };

  const handleOpenMethodology = async () => {
    if (usePrototype) {
      setMethodologyModal({
        open: true,
        explanation: buildFilterExplanation({
          explanationCode:
            data?.activeRuleSet?.matchedRule?.publicExplanationCode ??
            "BASELINE_FILTER_INFO",
          ruleSetVersion: data?.activeRuleSet
            ? `${data.activeRuleSet.ruleSetCode} v${data.activeRuleSet.versionNumber}`
            : null,
        }),
      });
      return;
    }

    try {
      const qs = new URLSearchParams();
      qs.set(
        "code",
        data?.activeRuleSet?.matchedRule?.publicExplanationCode ??
          "BASELINE_FILTER_INFO"
      );
      if (data?.activeRuleSet) {
        qs.set("ruleSetCode", data.activeRuleSet.ruleSetCode);
        qs.set("versionNumber", String(data.activeRuleSet.versionNumber));
      }
      const res = await fetch(`/api/risk-filter/explanation?${qs.toString()}`);
      const json = (await res.json()) as { data?: FilterExplanationDTO };
      if (res.ok && json.data) {
        setMethodologyModal({ open: true, explanation: json.data });
      }
    } catch {
      setMethodologyModal({
        open: true,
        explanation: buildFilterExplanation({
          explanationCode: "BASELINE_FILTER_INFO",
          ruleSetVersion: null,
        }),
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#0F172A]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" className="flex items-center">
            <BrandLogo className="h-9 w-auto" />
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-6 text-sm font-medium text-[#475569] md:flex"
          >
            <Link
              href="/katalog"
              className="border-b-2 border-[#0D9488] py-5 text-[#0D9488]"
            >
              Katalog
            </Link>
            <Link href="/education" className="py-5 hover:text-[#0F172A]">
              Belajar
            </Link>
            <Link href="/paket" className="py-5 hover:text-[#0F172A]">
              Harga
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            {authLabel ? (
              <Link
                href="/dashboard"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
              >
                <UserCheck className="h-4 w-4 text-[#0D9488]" strokeWidth={2} />
                <span className="max-w-[120px] truncate">{authLabel}</span>
              </Link>
            ) : (
              <Link
                href="/masuk"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0F766E]"
              >
                Masuk
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Bar Mode Data & Kontrol Prototipe (MO-26) */}
      <div className="border-b border-[#F59E0B]/40 bg-[#F59E0B]/10 text-xs">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
          <div className="flex items-center gap-2 font-semibold text-[#92400E]">
            {usePrototype ? (
              <FlaskConical className="h-4 w-4 shrink-0" strokeWidth={2} />
            ) : (
              <Globe className="h-4 w-4 shrink-0" strokeWidth={2} />
            )}
            <span>
              {usePrototype
                ? "Kontrol prototipe (DEMO / SIMULASI — terisolasi dari DB):"
                : "Mode Runtime Database (PB-26):"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setUsePrototype((prev) => !prev);
              setPersonalEnabled(true);
            }}
            className="inline-flex min-h-[36px] items-center rounded-lg border border-[#D97706]/40 bg-white px-3 font-semibold text-[#92400E] hover:bg-[#FFFBEB]"
          >
            {usePrototype
              ? "Kembali ke Data Database"
              : "Coba Simulasi Prototipe (MO-26)"}
          </button>

          {usePrototype && (
            <>
              <label className="flex items-center gap-1.5 text-[#78350F]">
                <span>Akses/profil</span>
                <select
                  value={protoAccess}
                  onChange={(e) => {
                    setProtoAccess(e.target.value as PrototypeAccessMode);
                    setPersonalEnabled(true);
                  }}
                  className="min-h-[36px] rounded-lg border border-[#CBD5E1] bg-white px-2 text-[#0F172A]"
                >
                  <option value="visitor">Visitor</option>
                  <option value="no_profile">Registered — tanpa profil</option>
                  <option value="CONSERVATIVE">Registered — Konservatif</option>
                  <option value="MODERATE">Registered — Moderat</option>
                  <option value="AGGRESSIVE">Registered — Agresif</option>
                </select>
              </label>

              <label className="flex items-center gap-1.5 text-[#78350F]">
                <span>Horizon</span>
                <select
                  value={protoHorizon}
                  onChange={(e) =>
                    setProtoHorizon(e.target.value as PrototypeHorizonKey)
                  }
                  className="min-h-[36px] rounded-lg border border-[#CBD5E1] bg-white px-2 text-[#0F172A]"
                >
                  <option value="LT_1Y">&lt; 1 tahun</option>
                  <option value="Y1_3">1–3 tahun</option>
                  <option value="Y3_5">3–5 tahun</option>
                  <option value="GT_5Y">&gt; 5 tahun</option>
                </select>
              </label>

              <label className="flex items-center gap-1.5 text-[#78350F]">
                <span>Kesiapan</span>
                <select
                  value={protoReadiness}
                  onChange={(e) =>
                    setProtoReadiness(e.target.value as PrototypeReadinessMode)
                  }
                  className="min-h-[36px] rounded-lg border border-[#CBD5E1] bg-white px-2 text-[#0F172A]"
                >
                  <option value="READY">Siap</option>
                  <option value="NOT_READY">Belum Siap Berinvestasi</option>
                </select>
              </label>

              <button
                type="button"
                onClick={() => setProtoRulesetUnavailable((prev) => !prev)}
                className="min-h-[36px] font-semibold text-[#92400E] underline underline-offset-2"
              >
                {protoRulesetUnavailable
                  ? "Aktifkan ruleset simulasi"
                  : "Simulasikan ruleset belum siap"}
              </button>
            </>
          )}
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <Link
          href="/katalog"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#475569] hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} />
          <span>Kembali ke Katalog Umum</span>
        </Link>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl">
            Saring Katalog Sesuai Profil Risiko
          </h1>
          <span className="font-heading rounded-md bg-[#F59E0B]/20 px-2.5 py-1 text-xs font-bold text-[#92400E]">
            {usePrototype || data?.dataMode === "DEMO"
              ? "DEMO / SIMULASI"
              : "TERVERIFIKASI"}
          </span>
        </div>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#475569] md:text-base">
          Persempit pilihan berdasarkan profil risiko, tujuan, dan jangka waktu
          Anda. Ini alat belajar pra-transaksi, bukan rekomendasi investasi.
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
          {/* Panel Konteks Personal (kiri / atas mobile) */}
          <aside>
            <div className="space-y-4 lg:sticky lg:top-24">
              {data ? (
                <ProfileContextPanel
                  context={data.personalContext}
                  personalEnabled={personalEnabled}
                  onTogglePersonal={setPersonalEnabled}
                  isRulesetBlocked={isRulesetBlocked}
                  isPrototype={usePrototype}
                />
              ) : (
                <div className="h-56 animate-pulse rounded-2xl border border-[#E2E8F0] bg-[#E2E8F0]/60" />
              )}
            </div>
          </aside>

          {/* Area Kriteria, Filter Faktual, dan Hasil */}
          <section>
            {/* Ringkasan Kriteria atau Fallback Banner */}
            {data && isPersonalApplied && data.activeRuleSet && (
              <CriteriaSummary
                ruleSet={data.activeRuleSet}
                onOpenMethodology={handleOpenMethodology}
              />
            )}

            {data && data.fallbackMessage && (
              <FallbackBanner
                message={data.fallbackMessage}
                onRetry={
                  usePrototype
                    ? () => setProtoRulesetUnavailable(false)
                    : fetchRealFilter
                }
                onOpenMethodology={handleOpenMethodology}
              />
            )}

            {/* Filter Faktual (selalu tersedia untuk Visitor maupun Registered) */}
            <div className="mt-4 rounded-2xl border border-[#E2E8F0] bg-white p-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_180px_190px_170px]">
                <label className="relative block sm:col-span-2 lg:col-span-1">
                  <span className="sr-only">Cari nama produk atau MI</span>
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    maxLength={80}
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    placeholder="Cari produk atau MI"
                    className="min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-white pl-10 pr-10 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0D9488] focus:outline-none"
                  />
                  {keywordInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setKeywordInput("");
                        setDebouncedKeyword("");
                      }}
                      aria-label="Hapus pencarian"
                      className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-[#475569] hover:bg-[#F1F5F9]"
                    >
                      <X className="h-4 w-4" strokeWidth={2} />
                    </button>
                  )}
                </label>

                <select
                  aria-label="Kategori produk"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as "" | MutualFundCategoryCode)
                  }
                  className="min-h-[48px] rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0D9488] focus:outline-none"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Manajer Investasi"
                  value={managerId}
                  onChange={(e) => setManagerId(e.target.value)}
                  className="min-h-[48px] rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0D9488] focus:outline-none"
                >
                  <option value="">Semua Manajer Investasi</option>
                  {(data?.availableManagers ?? []).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.displayName} ({m.productCount})
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Urutkan produk"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as RiskFilterSortCode)}
                  className="min-h-[48px] rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0D9488] focus:outline-none"
                >
                  <option value="name_asc">Nama A–Z</option>
                  <option value="name_desc">Nama Z–A</option>
                  <option value="updated_desc">Terbaru diperbarui</option>
                </select>
              </div>

              {data && (
                <p className="mt-2.5 flex items-start gap-1.5 text-xs text-[#475569]">
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>{data.sortNote}</span>
                </p>
              )}
            </div>

            {/* Ringkasan jumlah hasil */}
            {!loading && data && !errorMessage && (
              <p className="mt-3 text-sm font-medium text-[#475569] tabular-nums">
                {data.includedItems.length} produk
                {isPersonalApplied ? " dalam kriteria saat ini" : ""}
                {data.excludedItems.length > 0
                  ? ` · ${data.excludedItems.length} di luar kriteria`
                  : ""}
              </p>
            )}

            {/* Daftar Hasil / Loading / Error / Empty */}
            <div aria-live="polite">
              {!usePrototype && loading ? (
                <FilterSkeletonGrid count={4} />
              ) : !usePrototype && errorMessage ? (
                <FilterErrorState
                  message={errorMessage}
                  onRetry={fetchRealFilter}
                />
              ) : !data || data.includedItems.length === 0 ? (
                <FilterEmptyState
                  personalActive={Boolean(isPersonalApplied)}
                  onReset={handleResetFilters}
                  onDisablePersonal={() => setPersonalEnabled(false)}
                />
              ) : (
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  {data.includedItems.map((item) => (
                    <FilteredProductCard
                      key={item.id}
                      item={item}
                      showEvaluation={Boolean(isPersonalApplied)}
                      isPrototype={usePrototype}
                      onOpenWarning={(detail, name) =>
                        setWarningModal({ open: true, productName: name, detail })
                      }
                      onPrototypeDetail={(name) =>
                        showToast(
                          `Simulasi: membuka Detail Produk "${name}" (PB-25) — tidak diblokir oleh peringatan.`
                        )
                      }
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Accordion transparan: Produk di luar kriteria saat ini */}
            {data && data.excludedItems.length > 0 && (
              <details className="group mt-5 rounded-2xl border border-[#E2E8F0] bg-white p-4">
                <summary className="flex min-h-[40px] cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-[#0F172A]">
                  <span className="tabular-nums">
                    Di luar kriteria saat ini ({data.excludedItems.length}) —
                    ditampilkan agar Anda tahu apa yang tersaring
                  </span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-[#475569] transition group-open:rotate-180"
                    strokeWidth={2}
                  />
                </summary>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {data.excludedItems.map((item) => (
                    <FilteredProductCard
                      key={item.id}
                      item={item}
                      showEvaluation={Boolean(isPersonalApplied)}
                      isPrototype={usePrototype}
                      onOpenWarning={(detail, name) =>
                        setWarningModal({ open: true, productName: name, detail })
                      }
                      onPrototypeDetail={(name) =>
                        showToast(
                          `Simulasi: membuka Detail Produk "${name}" (PB-25) — tidak diblokir oleh peringatan.`
                        )
                      }
                    />
                  ))}
                </div>
              </details>
            )}
          </section>
        </div>

        <ComplianceNotice />
      </main>

      <ComplianceFooter />

      <WarningModal
        open={warningModal.open}
        productName={warningModal.productName}
        detail={warningModal.detail}
        onClose={() =>
          setWarningModal({ open: false, productName: null, detail: null })
        }
      />

      <MethodologyModal
        open={methodologyModal.open}
        explanation={methodologyModal.explanation}
        onClose={() => setMethodologyModal({ open: false, explanation: null })}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 top-20 z-50 max-w-sm rounded-xl bg-[#0F172A] px-4 py-3 text-sm text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
