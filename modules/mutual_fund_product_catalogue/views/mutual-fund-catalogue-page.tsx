"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MutualFundCategoryCode } from "@prisma/client";
import {
  Compass,
  Globe,
  Info,
  Search,
  UserCheck,
  X,
} from "lucide-react";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { DemoBanner } from "@/shared/components/demo-banner";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import { SiteHeader } from "@/shared/components/site-header";
import {
  CATEGORY_LABELS,
  type CatalogueFilterOptionsDTO,
  type CatalogueListResponseDTO,
  type CatalogueProductDTO,
  type CatalogueSortCode,
  type ProductReferenceDTO,
} from "../types/catalogue";
import { ProductCard } from "../components/product-card";
import {
  CatalogueEmptyState,
  CatalogueErrorState,
  SkeletonGrid,
} from "../components/catalogue-states";
import {
  AperdAvailabilityModal,
  DetailHandoffModal,
} from "../components/catalogue-modals";

type CategoryTabValue = "ALL" | MutualFundCategoryCode;

interface AuthUserSummary {
  fullName: string;
  role: string;
}

const PAGE_SIZE = 6;

export function MutualFundCataloguePage() {
  const router = useRouter();
  // Auth state (katalog tetap publik read-only untuk Visitor & Registered User)
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);

  // Query state
  const [category, setCategory] = useState<CategoryTabValue>("ALL");
  const [managerId, setManagerId] = useState<string>("");
  const [keywordInput, setKeywordInput] = useState<string>("");
  const [debouncedKeyword, setDebouncedKeyword] = useState<string>("");
  const [sort, setSort] = useState<CatalogueSortCode>("name_asc");

  // Data state
  const [filtersData, setFiltersData] =
    useState<CatalogueFilterOptionsDTO | null>(null);
  const [items, setItems] = useState<CatalogueProductDTO[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [sortNote, setSortNote] = useState<string>(
    "Diurutkan alfabetis berdasarkan nama produk. Ini bukan peringkat kualitas, dan tidak dipengaruhi komisi atau sponsor."
  );
  const [dataMode, setDataMode] = useState<"DEMO" | "LIVE">("DEMO");

  // UI state
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Kontrol simulasi prototipe (untuk uji skenario WF-24/MO-24)
  const [simError, setSimError] = useState<boolean>(false);
  const [simEmptySaham, setSimEmptySaham] = useState<boolean>(false);
  const [simPullOnOpen, setSimPullOnOpen] = useState<boolean>(false);
  const [pulledIds, setPulledIds] = useState<string[]>([]);

  // Modals
  const [detailModalOpen, setDetailModalOpen] = useState<boolean>(false);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [detailUnavailable, setDetailUnavailable] = useState<string | null>(
    null
  );
  const [detailReference, setDetailReference] =
    useState<ProductReferenceDTO | null>(null);
  const [detailFallback, setDetailFallback] =
    useState<CatalogueProductDTO | null>(null);
  const [aperdProduct, setAperdProduct] = useState<CatalogueProductDTO | null>(
    null
  );

  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const filtersTotalRef = useRef<number | null>(null);
  const retriedFiltersRef = useRef<boolean>(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 3800);
  }, []);

  // Pulihkan filter katalog dari URL query saat kembali dari Detail Produk (PB-25 AC-07)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const cat = sp.get("category");
    if (
      cat === "RDPU" ||
      cat === "RDPT" ||
      cat === "RD_CAMPURAN" ||
      cat === "RD_SAHAM"
    ) {
      setCategory(cat);
    }
    const mi = sp.get("investmentManagerId");
    if (mi) setManagerId(mi);
    const kw = sp.get("keyword");
    if (kw) {
      setKeywordInput(kw);
      setDebouncedKeyword(kw);
    }
    const st = sp.get("sort");
    if (st === "name_asc" || st === "name_desc" || st === "updated_desc") {
      setSort(st);
    }
  }, []);

  // Cek status sesi pengguna (non-blocking)
  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active) return;
        if (json?.authenticated && json?.user) {
          setAuthUser({
            fullName: json.user.fullName,
            role: json.user.role,
          });
        } else {
          setAuthUser(null);
        }
      })
      .catch(() => {
        if (active) setAuthUser(null);
      });
    return () => {
      active = false;
    };
  }, []);

  // Debounce pencarian (300ms)
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedKeyword(keywordInput.replace(/\s+/g, " ").trim());
    }, 300);
    return () => clearTimeout(t);
  }, [keywordInput]);

  // Ambil opsi filter kategori & MI eligible
  const fetchFilters = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (category !== "ALL") qs.set("category", category);
      const res = await fetch(
        `/api/catalogue/filters${qs.toString() ? `?${qs.toString()}` : ""}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const json = (await res.json()) as { data?: CatalogueFilterOptionsDTO };
      if (json.data) {
        setFiltersData(json.data);
        filtersTotalRef.current = json.data.totalEligibleCount;
        setDataMode(json.data.dataMode);
      }
    } catch {
      // Abaikan kegagalan filter ringan; list utama menangani error state
    }
  }, [category]);

  useEffect(() => {
    fetchFilters();
  }, [fetchFilters]);

  // Ambil daftar produk katalog (halaman pertama)
  const fetchCatalogue = useCallback(
    async (cursor?: string) => {
      const isLoadMore = Boolean(cursor);
      if (isLoadMore) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setErrorMessage(null);
      }

      if (simError) {
        setLoading(false);
        setLoadingMore(false);
        setErrorMessage(
          "Simulasi gangguan layanan aktif. Ini bukan berarti produknya kosong. Coba lagi sebentar."
        );
        return;
      }

      try {
        const qs = new URLSearchParams();
        if (category !== "ALL") qs.set("category", category);
        if (managerId) qs.set("investmentManagerId", managerId);
        if (debouncedKeyword) qs.set("keyword", debouncedKeyword);
        qs.set("sort", sort);
        qs.set("limit", String(PAGE_SIZE));
        if (cursor) qs.set("cursor", cursor);

        const res = await fetch(`/api/catalogue?${qs.toString()}`, {
          cache: "no-store",
        });
        const json = (await res.json()) as {
          data?: CatalogueListResponseDTO;
          error?: { message?: string };
        };

        if (!res.ok || !json.data) {
          throw new Error(
            json.error?.message || "Katalog belum dapat dimuat saat ini."
          );
        }

        if (
          json.data.totalCount > 0 &&
          filtersTotalRef.current === 0 &&
          !retriedFiltersRef.current
        ) {
          retriedFiltersRef.current = true;
          void fetchFilters();
        }

        let fetchedItems = json.data.items;
        let fetchedTotal = json.data.totalCount;

        if (simEmptySaham) {
          fetchedItems = fetchedItems.filter((p) => p.categoryCode !== "RD_SAHAM");
          if (category === "RD_SAHAM") {
            fetchedTotal = 0;
          }
        }
        if (pulledIds.length > 0) {
          fetchedItems = fetchedItems.filter((p) => !pulledIds.includes(p.id));
        }

        if (isLoadMore) {
          setItems((prev) => {
            const seen = new Set(prev.map((x) => x.id));
            const uniqueNew = fetchedItems.filter((x) => !seen.has(x.id));
            return [...prev, ...uniqueNew];
          });
        } else {
          setItems(fetchedItems);
        }

        setTotalCount(
          simEmptySaham && category === "RD_SAHAM"
            ? 0
            : Math.max(0, fetchedTotal - pulledIds.length)
        );
        setNextCursor(json.data.nextCursor);
        setHasMore(
          simEmptySaham && category === "RD_SAHAM" ? false : json.data.hasMore
        );
        setSortNote(json.data.sortMethodologyNote);
        setDataMode(json.data.dataMode);
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Katalog belum dapat dimuat saat ini."
        );
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [
      category,
      managerId,
      debouncedKeyword,
      sort,
      simError,
      simEmptySaham,
      pulledIds,
      fetchFilters,
    ]
  );

  useEffect(() => {
    fetchCatalogue();
  }, [fetchCatalogue]);

  // Reset filter
  const handleResetFilters = () => {
    setCategory("ALL");
    setManagerId("");
    setKeywordInput("");
    setDebouncedKeyword("");
    setSimError(false);
    setSimEmptySaham(false);
  };

  // Buka modal Detail Handoff (validasi ulang ke /api/catalogue/[id] — EF-14)
  const handleOpenDetail = async (product: CatalogueProductDTO) => {
    setDetailFallback(product);
    setDetailReference(null);
    setDetailUnavailable(null);
    setDetailModalOpen(true);

    if (simPullOnOpen) {
      setSimPullOnOpen(false);
      setPulledIds((prev) => [...prev, product.id]);
      setDetailLoading(false);
      setDetailUnavailable(
        "Produk ini sudah tidak ditampilkan di katalog (simulasi ditarik saat dibuka). Kembali ke katalog untuk melihat produk lainnya."
      );
      return;
    }

    setDetailLoading(true);
    try {
      const res = await fetch(`/api/catalogue/${encodeURIComponent(product.id)}`);
      const json = (await res.json()) as {
        data?: ProductReferenceDTO;
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setDetailUnavailable(
          json.error?.message ||
            "Produk ini sudah tidak ditampilkan di katalog. Kembali ke katalog untuk melihat yang lain."
        );
        return;
      }
      setDetailReference(json.data);
    } catch {
      setDetailUnavailable(
        "Gagal memvalidasi ulang produk saat ini. Silakan coba lagi sebentar."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleProceedToDetail = (productId: string) => {
    setDetailModalOpen(false);
    const backParams = new URLSearchParams();
    if (category !== "ALL") backParams.set("category", category);
    if (managerId) backParams.set("investmentManagerId", managerId);
    if (debouncedKeyword) backParams.set("keyword", debouncedKeyword);
    if (sort !== "name_asc") backParams.set("sort", sort);
    const backStr = backParams.toString();
    const target = backStr
      ? `/katalog/${encodeURIComponent(productId)}?back=${encodeURIComponent(backStr)}`
      : `/katalog/${encodeURIComponent(productId)}`;
    router.push(target);
  };

  // Hitung tab kategori + count
  const categoryTabs: Array<{
    key: CategoryTabValue;
    label: string;
    count: number;
  }> = [
    {
      key: "ALL",
      label: "Semua",
      count: filtersData
        ? Math.max(
            0,
            filtersData.totalEligibleCount -
              (simEmptySaham
                ? filtersData.categories.find((c) => c.code === "RD_SAHAM")
                    ?.count ?? 0
                : 0) -
              pulledIds.length
          )
        : totalCount,
    },
    ...(filtersData?.categories ?? []).map((c) => ({
      key: c.code as CategoryTabValue,
      label: c.shortLabel,
      count: simEmptySaham && c.code === "RD_SAHAM" ? 0 : c.count,
    })),
  ];

  // Active filter chips
  const selectedManagerName =
    filtersData?.managers.find((m) => m.id === managerId)?.displayName ?? "";
  const activeChips: Array<{ key: "cat" | "mi" | "q"; label: string }> = [];
  if (category !== "ALL") {
    activeChips.push({ key: "cat", label: CATEGORY_LABELS[category] });
  }
  if (managerId && selectedManagerName) {
    activeChips.push({ key: "mi", label: selectedManagerName });
  }
  if (debouncedKeyword) {
    activeChips.push({ key: "q", label: `“${debouncedKeyword}”` });
  }

  const isCategoryOnlyEmpty =
    category !== "ALL" && !debouncedKeyword && !managerId;

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
      {/* Strip Kontrol Simulasi Prototipe (khusus DEMO) */}
      {dataMode === "DEMO" && (
        <DemoBanner
          label="MODE DEMO / KONTROL SIMULASI"
          description="Uji skenario gangguan layanan, kategori kosong, dan validasi produk."
        >
          <button
            type="button"
            onClick={() => setSimError((v) => !v)}
            className="inline-flex min-h-12 items-center rounded-xl border border-[#F59E0B]/50 bg-white px-3 text-xs font-semibold text-[#92400E] transition hover:bg-[#FFFBEB]"
          >
            {simError
              ? "Pulihkan layanan katalog"
              : "Simulasikan gangguan layanan"}
          </button>
          <button
            type="button"
            onClick={() => {
              setSimEmptySaham((v) => !v);
              setCategory("RD_SAHAM");
              setManagerId("");
              setKeywordInput("");
              setDebouncedKeyword("");
            }}
            className="inline-flex min-h-12 items-center rounded-xl border border-[#F59E0B]/50 bg-white px-3 text-xs font-semibold text-[#92400E] transition hover:bg-[#FFFBEB]"
          >
            {simEmptySaham
              ? "Tampilkan kembali RD Saham"
              : "Kosongkan kategori RD Saham"}
          </button>
          <button
            type="button"
            onClick={() => {
              setSimPullOnOpen(true);
              showToast(
                'Simulasi aktif: klik "Lihat Detail" pada salah satu produk untuk menguji EF-14.'
              );
            }}
            className="inline-flex min-h-12 items-center rounded-xl border border-[#F59E0B]/50 bg-white px-3 text-xs font-semibold text-[#92400E] transition hover:bg-[#FFFBEB]"
          >
            Tarik produk saat dibuka
          </button>
        </DemoBanner>
      )}

      {/* Header */}
      <SiteHeader
        navItems={[
          { label: "Katalog", href: "/katalog", active: true },
          { label: "Filter Risiko", href: "/katalog/filter-risiko" },
          { label: "Belajar", href: "/education" },
          { label: "FFS Lab", href: "/ffs-lab" },
          { label: "Paket", href: "/paket" },
        ]}
        rightSlot={
          authUser ? (
            <Link
              href="/akun"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-2.5 text-sm font-medium text-[#0F172A] transition hover:bg-[#F9FAFB]"
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#0D9488] text-xs font-bold text-white">
                {authUser.fullName.charAt(0).toUpperCase()}
              </span>
              <span className="hidden sm:inline">{authUser.fullName}</span>
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/masuk"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F9FAFB]"
              >
                Masuk
              </Link>
              <Link
                href="/daftar"
                className="hidden min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0F766E] sm:inline-flex"
              >
                Daftar Gratis
              </Link>
            </div>
          )
        }
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {/* Hero */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 md:p-8">
          <h1 className="font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl">
            Katalog Reksa Dana
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#475569] md:text-base">
            Kenali produknya dulu, baru putuskan langkah Anda. OrcaPedia hanya
            menyajikan informasi — kami tidak menjual reksa dana.
          </p>

          {isPrototypeMode() && dataMode === "DEMO" && (
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-[#F59E0B]/50 bg-[#F59E0B]/10 p-3.5 text-sm">
              <span className="font-heading shrink-0 rounded bg-[#F59E0B] px-2 py-0.5 text-xs font-bold text-[#0F172A]">
                DEMO / SIMULASI
              </span>
              <span className="text-[#0F172A]">
                Data contoh kurasi untuk fase awal; nama produk dan Manajer
                Investasi bersifat fiktif, bukan produk nyata, dan bukan
                rekomendasi investasi.
              </span>
            </div>
          )}

          <div className="mt-3 flex items-center gap-2 text-sm text-[#475569]">
            {authUser ? (
              <>
                <UserCheck
                  className="h-4 w-4 shrink-0 text-[#0D9488]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>
                  Halo, <strong>{authUser.fullName}</strong>. Katalog tampil
                  netral dan sama untuk semua pengguna; filter profil risiko
                  edukatif tersedia di bagian bawah.
                </span>
              </>
            ) : (
              <>
                <Globe
                  className="h-4 w-4 shrink-0 text-[#0D9488]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>
                  Katalog ini terbuka untuk semua pengunjung.{" "}
                  <Link
                    href="/masuk"
                    className="inline-flex min-h-12 items-center font-semibold text-[#0D9488] underline underline-offset-2"
                  >
                    Masuk
                  </Link>{" "}
                  untuk menyaring sesuai profil risiko Anda.
                </span>
              </>
            )}
          </div>
        </section>

        {/* Tab Kategori */}
        <nav
          role="tablist"
          aria-label="Kategori produk reksa dana"
          className="mt-6 flex gap-2 overflow-x-auto pb-1"
        >
          {categoryTabs.map((tab, idx) => {
            const selected = category === tab.key;
            return (
              <button
                key={tab.key}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setCategory(tab.key);
                  setManagerId("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight") {
                    e.preventDefault();
                    tabRefs.current[(idx + 1) % categoryTabs.length]?.focus();
                  } else if (e.key === "ArrowLeft") {
                    e.preventDefault();
                    tabRefs.current[
                      (idx + categoryTabs.length - 1) % categoryTabs.length
                    ]?.focus();
                  }
                }}
                className={`inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium transition ${
                  selected
                    ? "border-[#0F172A] bg-[#0F172A] text-white"
                    : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
                }`}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums opacity-75">{tab.count}</span>
              </button>
            );
          })}
        </nav>

        {/* Toolbar Pencarian, Filter MI, & Sort */}
        <section className="mt-4 rounded-2xl border border-[#E2E8F0] bg-white p-4">
          <div className="grid gap-3 md:grid-cols-[1fr_240px_220px]">
            <label className="relative block">
              <span className="sr-only">
                Cari nama produk atau Manajer Investasi
              </span>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <input
                id="catalogue-keyword"
                name="keyword"
                type="text"
                value={keywordInput}
                maxLength={80}
                onChange={(e) => setKeywordInput(e.target.value)}
                placeholder="Cari nama produk atau Manajer Investasi"
                className="min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white pl-10 pr-12 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0D9488] focus:outline-none"
              />
              {keywordInput && (
                <button
                  type="button"
                  onClick={() => {
                    setKeywordInput("");
                    setDebouncedKeyword("");
                  }}
                  aria-label="Hapus pencarian"
                  className="absolute right-0 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-xl text-[#475569] hover:bg-[#F1F5F9]"
                >
                  <X className="h-4 w-4" strokeWidth={2} />
                </button>
              )}
            </label>

            <select
              id="catalogue-manager"
              name="investmentManagerId"
              aria-label="Filter Manajer Investasi"
              value={managerId}
              onChange={(e) => setManagerId(e.target.value)}
              className="min-h-[48px] rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0D9488] focus:outline-none"
            >
              <option value="">Semua Manajer Investasi</option>
              {(filtersData?.managers ?? []).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName} ({m.productCount})
                </option>
              ))}
            </select>

            <select
              id="catalogue-sort"
              name="sort"
              aria-label="Urutkan produk"
              value={sort}
              onChange={(e) => setSort(e.target.value as CatalogueSortCode)}
              className="min-h-[48px] rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0D9488] focus:outline-none"
            >
              <option value="name_asc">Urutkan: Nama A–Z</option>
              <option value="name_desc">Urutkan: Nama Z–A</option>
              <option value="updated_desc">Urutkan: Terbaru diperbarui</option>
            </select>
          </div>

          {/* Active Chips & Jumlah Hasil */}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => {
                  if (chip.key === "cat") setCategory("ALL");
                  if (chip.key === "mi") setManagerId("");
                  if (chip.key === "q") {
                    setKeywordInput("");
                    setDebouncedKeyword("");
                  }
                }}
                className="inline-flex min-h-12 items-center gap-1.5 rounded-full bg-[#0D9488]/10 px-4 text-xs font-semibold text-[#0F766E] hover:bg-[#0D9488]/20"
              >
                <span>{chip.label}</span>
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            ))}

            {activeChips.length > 0 && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex min-h-12 items-center px-3 text-xs font-medium text-[#475569] underline underline-offset-2 hover:text-[#0F172A]"
              >
                Reset
              </button>
            )}

            <span className="ml-auto text-xs font-medium text-[#475569] tabular-nums">
              {loading ? "" : `${items.length} dari ${totalCount} produk`}
            </span>
          </div>

          <p className="mt-2 flex items-start gap-1.5 text-xs text-[#475569]">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>{sortNote}</span>
          </p>
        </section>

        {/* Daftar Produk / Loading / Empty / Error */}
        <section aria-live="polite">
          <h2 className="sr-only">Daftar Produk Reksa Dana</h2>
          {loading ? (
            <SkeletonGrid count={6} />
          ) : errorMessage ? (
            <CatalogueErrorState
              message={errorMessage}
              onRetry={() => {
                setSimError(false);
                fetchCatalogue();
              }}
            />
          ) : items.length === 0 ? (
            <CatalogueEmptyState
              isCategoryOnlyEmpty={isCategoryOnlyEmpty}
              onReset={handleResetFilters}
            />
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onOpenDetail={handleOpenDetail}
                  onOpenAperd={(p) =>
                    router.push(`/katalog/${encodeURIComponent(p.id)}/aperd`)
                  }
                />
              ))}
            </div>
          )}
        </section>

        {/* Load More */}
        {!loading && !errorMessage && hasMore && nextCursor && (
          <div className="mt-6 text-center">
            <button
              type="button"
              disabled={loadingMore}
              onClick={() => fetchCatalogue(nextCursor)}
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-6 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC] disabled:opacity-60"
            >
              {loadingMore ? "Memuat produk..." : "Muat lebih banyak"}
            </button>
          </div>
        )}

        {/* Slot Sponsor Terpisah & Handoff PB-26 */}
        <aside className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-5 text-sm">
            <span className="inline-block rounded bg-[#0F172A] px-2.5 py-0.5 text-[11px] font-bold text-white">
              Konten Sponsor
            </span>
            <p className="font-heading mt-2.5 font-semibold text-[#0F172A]">
              Webinar literasi: membaca Fund Fact Sheet (contoh)
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#475569]">
              Konten sponsor selalu diberi label, ditampilkan terpisah dari
              hasil katalog organik, dan tidak memengaruhi urutan produk.
            </p>
          </div>

          <div className="flex items-start gap-3.5 rounded-2xl bg-[#0F172A] p-5 text-sm text-white">
            <Compass
              className="mt-0.5 h-6 w-6 shrink-0 text-[#80CBC4]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <div>
              <p className="font-heading font-semibold">
                Saring sesuai profil risiko (bersifat edukatif)
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                Fitur penyaringan berbasis profil risiko membantu Anda
                meninjau karakteristik produk secara edukatif. Katalog ini tidak
                menilai kecocokan produk secara personal.
              </p>
              <Link
                href="/katalog/filter-risiko"
                className="mt-3 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0F766E]"
              >
                Buka filter profil risiko
              </Link>
            </div>
          </div>
        </aside>
      </main>

      {/* Footer Kepatuhan */}
      <ComplianceFooter
        extraNote={
          <p>
            Keberadaan produk di katalog tidak berarti produk tersedia di semua
            APERD.
          </p>
        }
      />

      {/* Modals */}
      <DetailHandoffModal
        open={detailModalOpen}
        loading={detailLoading}
        unavailableReason={detailUnavailable}
        reference={detailReference}
        fallbackProduct={detailFallback}
        onClose={() => setDetailModalOpen(false)}
        onProceedToDetail={handleProceedToDetail}
      />

      <AperdAvailabilityModal
        product={aperdProduct}
        onClose={() => setAperdProduct(null)}
      />

      {/* Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 top-20 z-50 max-w-sm rounded-xl bg-[#0F172A] px-4 py-3 text-sm text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
