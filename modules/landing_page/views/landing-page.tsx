"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  Mail,
  Menu,
  Scale,
  ShieldCheck,
  X,
} from "lucide-react";
import { BrandLogo } from "../components/brand-logo";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import { useAuthStatus } from "@/shared/lib/use-auth-status";

const navLinks = [
  ["Belajar", "/education"],
  ["Cek Kesiapan", "#kesiapan"],
  ["Bandingkan APERD", "#bandingkan"],
  ["Langganan", "/paket"],
  ["Untuk Institusi", "#institusi"],
] as const;

type LandingProductRow = {
  id: string;
  name: string;
  categoryCode: "RDPU" | "RDPT" | "RD_CAMPURAN" | "RD_SAHAM";
  type: "RDPU" | "RDPT" | "Campuran" | "Saham";
  risk: string;
  expense: number | null;
  minimum: number | null;
  updated: string;
  aperds: Array<{ name: string; status: "available" | "pending" | "none" }>;
};

const CATEGORY_META: Record<
  LandingProductRow["categoryCode"],
  { type: LandingProductRow["type"]; risk: string }
> = {
  RDPU: { type: "RDPU", risk: "Rendah" },
  RDPT: { type: "RDPT", risk: "Sedang" },
  RD_CAMPURAN: { type: "Campuran", risk: "Sedang-Tinggi" },
  RD_SAHAM: { type: "Saham", risk: "Tinggi" },
};

const FALLBACK_PRODUCTS: LandingProductRow[] = [
  {
    id: "",
    name: "Sim Pasar Uang Harian",
    categoryCode: "RDPU",
    type: "RDPU",
    risk: "Rendah",
    expense: 0.45,
    minimum: 10000,
    updated: "30 Nov 2026",
    aperds: [
      { name: "APERD Contoh A", status: "available" },
      { name: "APERD Contoh B", status: "available" },
      { name: "APERD Contoh C", status: "available" },
    ],
  },
  {
    id: "",
    name: "Sim Pendapatan Tetap Negara",
    categoryCode: "RDPT",
    type: "RDPT",
    risk: "Sedang",
    expense: 1.15,
    minimum: 10000,
    updated: "30 Nov 2026",
    aperds: [
      { name: "APERD Contoh A", status: "available" },
      { name: "APERD Contoh B", status: "available" },
      { name: "APERD Contoh C", status: "pending" },
    ],
  },
  {
    id: "",
    name: "Sim Campuran Seimbang",
    categoryCode: "RD_CAMPURAN",
    type: "Campuran",
    risk: "Sedang-Tinggi",
    expense: 1.75,
    minimum: 100000,
    updated: "30 Nov 2026",
    aperds: [
      { name: "APERD Contoh A", status: "available" },
      { name: "APERD Contoh B", status: "pending" },
    ],
  },
  {
    id: "",
    name: "Sim Saham Utama",
    categoryCode: "RD_SAHAM",
    type: "Saham",
    risk: "Tinggi",
    expense: 2.05,
    minimum: 100000,
    updated: "30 Nov 2026",
    aperds: [
      { name: "APERD Contoh A", status: "available" },
      { name: "APERD Contoh C", status: "available" },
    ],
  },
];

const statusStyles = {
  available: "bg-[#0D9488]/10 text-[#0D9488]",
  pending: "bg-[#F59E0B]/15 text-[#92400E]",
  none: "bg-[#E2E8F0] text-[#475569]",
};

function formatShortDate(raw: string | null | undefined): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function LandingPage() {
  const isPrototype = isPrototypeMode();
  const isAuthenticated = useAuthStatus();
  const [protoLoggedIn, setLoggedIn] = useState(false);
  const loggedIn = isPrototype ? protoLoggedIn : isAuthenticated;
  const [menuOpen, setMenuOpen] = useState(false);
  const [quota, setQuota] = useState(3);
  const [seconds, setSeconds] = useState(4 * 3600 + 58 * 60 + 12);
  const [answers, setAnswers] = useState<(number | null)[]>([null, null, null]);
  const [tab, setTab] = useState("Semua");
  const [sort, setSort] = useState("name");
  const [products, setProducts] = useState<LandingProductRow[]>(FALLBACK_PRODUCTS);
  const [loadingProducts, setLoadingProducts] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const loadCataloguePreview = async () => {
      try {
        const res = await fetch("/api/catalogue?limit=12", { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as {
          data?: {
            items?: Array<{
              id: string;
              productName: string;
              categoryCode: LandingProductRow["categoryCode"];
              riskLabel?: string | null;
              updatedAt?: string | null;
              sourceSummary?: { dataAsOf?: string | null } | null;
            }>;
          };
        };
        const items = Array.isArray(json.data?.items) ? json.data.items : [];
        if (items.length === 0) return;

        const order: LandingProductRow["categoryCode"][] = [
          "RDPU",
          "RDPT",
          "RD_CAMPURAN",
          "RD_SAHAM",
        ];
        const picked = order
          .map((cat) => items.find((item) => item.categoryCode === cat))
          .filter((item): item is NonNullable<typeof item> => Boolean(item));
        const finalSelection = picked.length > 0 ? picked : items.slice(0, 4);

        const rows = await Promise.all(
          finalSelection.map(async (item): Promise<LandingProductRow> => {
            const meta = CATEGORY_META[item.categoryCode] ?? {
              type: "RDPU" as const,
              risk: "Sedang",
            };
            let aperds: LandingProductRow["aperds"] = [];
            let minBuy: number | null = null;
            try {
              const avRes = await fetch(
                `/api/aperd-availability/${encodeURIComponent(item.id)}`,
                { cache: "no-store" },
              );
              if (avRes.ok) {
                const avJson = (await avRes.json()) as {
                  data?: {
                    items?: Array<{
                      aperd?: { shortName?: string; displayName?: string };
                      effectiveStatus?: string;
                      terms?: { minimumInitialPurchaseAmount?: number | null } | null;
                    }>;
                  };
                };
                const mappings = avJson.data?.items ?? [];
                aperds = mappings.slice(0, 3).map((m) => ({
                  name: m.aperd?.shortName ?? m.aperd?.displayName ?? "APERD",
                  status:
                    m.effectiveStatus === "AVAILABLE"
                      ? "available"
                      : m.effectiveStatus === "PENDING_VERIFICATION" ||
                          m.effectiveStatus === "OUTDATED_NEEDS_UPDATE"
                        ? "pending"
                        : "none",
                }));
                const numericMins = mappings
                  .map((m) => m.terms?.minimumInitialPurchaseAmount)
                  .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
                if (numericMins.length > 0) {
                  minBuy = Math.min(...numericMins);
                }
              }
            } catch {
              aperds = [];
            }

            return {
              id: item.id,
              name: item.productName,
              categoryCode: item.categoryCode,
              type: meta.type,
              risk: item.riskLabel ?? meta.risk,
              expense: null,
              minimum: minBuy,
              updated: formatShortDate(
                item.sourceSummary?.dataAsOf ?? item.updatedAt,
              ),
              aperds,
            };
          }),
        );

        if (!cancelled && rows.length > 0) {
          setProducts(rows);
        }
      } catch {
        // Fallback aman tetap ditampilkan bila jaringan sementara gagal
      } finally {
        if (!cancelled) setLoadingProducts(false);
      }
    };
    void loadCataloguePreview();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (quota > 0) return;
    const timer = window.setInterval(() => {
      setSeconds((value) => (value > 0 ? value - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [quota]);

  const formatCountdown = (value: number) =>
    [Math.floor(value / 3600), Math.floor((value % 3600) / 60), value % 60]
      .map((number) => String(number).padStart(2, "0"))
      .join(":");

  const filteredProducts = [...products]
    .filter((product) => tab === "Semua" || product.type === tab)
    .sort((a, b) => {
      if (sort === "minimum") {
        return (a.minimum ?? Number.MAX_SAFE_INTEGER) - (b.minimum ?? Number.MAX_SAFE_INTEGER);
      }
      return a.name.localeCompare(b.name, "id");
    });

  const readinessComplete = answers.every((answer) => answer !== null);
  const readinessReady = readinessComplete && answers.every((answer) => answer === 0);

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#0F172A]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3"
      >
        Lewati ke konten
      </a>

      <div className="bg-[#0F172A] px-4 py-2 text-center text-xs text-white">
        OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia
        tidak menghimpun dana masyarakat dan bukan penjual efek.
      </div>

      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
          <BrandLogo />
          <nav aria-label="Navigasi utama" className="hidden items-center gap-6 text-sm font-medium text-[#475569] lg:flex">
            {navLinks.map(([label, href]) => (
              <a key={href} href={href} className="min-h-12 content-center hover:text-[#0D9488]">
                {label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {loggedIn ? (
              <>
                <Link href="/dashboard" className="hidden min-h-12 items-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB] sm:inline-flex">
                  Dashboard
                </Link>
                <Link href="/foundation" className="hidden min-h-12 items-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white sm:inline-flex">
                  Lanjutkan Level 1
                </Link>
              </>
            ) : (
              <>
                <Link href="/masuk" className="hidden min-h-12 items-center px-3 text-sm font-medium sm:inline-flex">
                  Masuk
                </Link>
                <Link href="/daftar" className="inline-flex min-h-12 items-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white">
                  Daftar Gratis
                </Link>
              </>
            )}
          </div>
          <button
            type="button"
            className="grid h-12 w-12 place-items-center rounded-xl border border-[#E2E8F0] bg-white lg:hidden"
            aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {menuOpen && (
          <nav className="grid gap-1 border-t border-[#E2E8F0] bg-white px-4 py-4 text-sm font-medium lg:hidden" aria-label="Navigasi seluler">
            {navLinks.map(([label, href]) => (
              <a key={href} href={href} onClick={() => setMenuOpen(false)} className="min-h-12 content-center rounded-lg px-3 hover:bg-[#F9FAFB]">
                {label}
              </a>
            ))}
            {loggedIn ? (
              <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="min-h-12 content-center rounded-lg px-3 font-semibold text-[#0D9488] hover:bg-[#F9FAFB] sm:hidden">
                Ke Dashboard
              </Link>
            ) : (
              <Link href="/masuk" onClick={() => setMenuOpen(false)} className="min-h-12 content-center rounded-lg px-3 font-semibold text-[#0F172A] hover:bg-[#F9FAFB] sm:hidden">
                Masuk
              </Link>
            )}
          </nav>
        )}
      </header>

      <main id="main">
        <section className="relative overflow-hidden">
          <div className="dots pointer-events-none absolute inset-0 opacity-40" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-20">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#475569]">
                <ShieldCheck className="h-4 w-4 text-[#0D9488]" />
                Edukasi &amp; agregasi informasi, bukan penjual efek
              </span>
              <h1 className="font-heading mt-4 text-[28px] font-bold leading-tight md:text-4xl">
                Paham Reksa Dana Sebelum Melangkah.
              </h1>
              <p className="mt-4 max-w-lg leading-relaxed text-[#475569]">
                Belajar dari nol, cek kesiapan finansial Anda, lalu bandingkan produk dari berbagai APERD berizin OJK.
                Mulai dari memahami <span className="tip" tabIndex={0} data-tip="NAB (Nilai Aktiva Bersih): harga satu unit reksa dana, dihitung setiap hari bursa.">NAB</span>{" "}
                sampai membaca Fund Fact Sheet. Tanpa jargon, tanpa janji untung pasti.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                {loggedIn ? (
                  <>
                    <a href="#belajar" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 font-semibold text-white">Lanjutkan Belajar Level 1</a>
                    <Link href="/katalog" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 font-semibold">Lihat Katalog Produk</Link>
                  </>
                ) : (
                  <>
                    <a href="#kesiapan" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 font-semibold text-white">Cek Kesiapan Finansial</a>
                    <a href="#belajar" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 font-semibold">Mulai Belajar Level 1</a>
                  </>
                )}
              </div>
              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#475569]">
                {["Tanpa unggah KTP", "Tanpa potong saldo", "Tidak menghimpun dana"].map((item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-[#0D9488]" />{item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative mx-auto grid h-72 w-72 place-items-center md:h-96 md:w-96" aria-label="Ilustrasi sonar dan progres belajar">
              {[0, 1.3, 2.6].map((delay) => (
                <span key={delay} className="sonar-ripple" style={{ animationDelay: `${delay}s` }} />
              ))}
              <div className="absolute inset-8 rounded-full border border-[#E2E8F0] bg-white" />
              <div className="relative z-10 w-52 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                <p className="text-xs font-medium text-[#475569]">Jalur belajar</p>
                <p className="font-heading mt-1 font-bold">{loggedIn ? "Progres Level 1" : "Mulai dari Level 1"}</p>
                <div className="mt-4 h-2 rounded-full bg-[#E2E8F0]">
                  <div className="h-2 w-1/3 rounded-full bg-[#0D9488]" />
                </div>
                <p className="mt-2 text-xs text-[#475569]">{loggedIn ? "1 dari 3 modul" : "1 dari 3 fondasi"}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-10">
          <div className="grid gap-4 md:grid-cols-3">
            {[
              [BookOpen, "Edukatif", "Satu konsep per kartu, dengan istilah sulit dijelaskan langsung di tempat."],
              [Scale, "Netral", "Perbandingan lintas APERD dengan kriteria objektif. Konten sponsor selalu diberi label."],
              [ShieldCheck, "Transparan soal risiko", "Tidak pernah menjanjikan untung pasti. Sumber dan tanggal data selalu ditampilkan."],
            ].map(([Icon, title, copy]) => (
              <article key={String(title)} className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
                {Icon && typeof Icon !== "string" ? <Icon className="h-6 w-6 text-[#0D9488]" /> : null}
                <h2 className="font-heading mt-3 text-lg font-semibold">{String(title)}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">{String(copy)}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="belajar" className="mx-auto max-w-6xl px-4 py-12">
          <div className="mb-6">
            <p className="text-sm font-semibold text-[#0D9488]">Jalur belajar bertahap</p>
            <h2 className="font-heading mt-1 text-xl font-bold md:text-2xl">Belajar sesuai tingkat pemahaman Anda</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              ["Level 1 · Foundation", "Gratis tanpa batas", "Cara kerja reksa dana, peran MI, APERD, dan Bank Kustodian.", false],
              ["Level 2 · Intermediate", "Gratis 3 materi / 5 jam", "Membaca Fund Fact Sheet: Top Holdings, Expense Ratio, Benchmark.", true],
              ["Level 3 · Advanced", "Beli satuan atau Plus/Premium", "Analisis drawdown dan konsistensi kinerja, dengan alat Orca FFS Lab.", false],
            ].map(([title, subtitle, copy, hasQuota]) => (
              <article key={String(title)} className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white p-6">
                <h3 className="font-heading text-lg font-semibold">{String(title)}</h3>
                <p className="mt-1 text-sm font-medium text-[#0D9488]">{String(subtitle)}</p>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#475569]">{String(copy)}</p>
                {hasQuota && (
                  <div className="mt-4">
                    {quota > 0 ? (
                      <>
                        <div className="flex justify-between text-xs">
                          <span>Sisa Kuota Gratis</span>
                          <b className="num">{quota}/3 Materi</b>
                        </div>
                        <div className="mt-1.5 h-2 rounded-full bg-[#E2E8F0]">
                          <div className="h-2 rounded-full bg-[#0D9488]" style={{ width: `${(quota / 3) * 100}%` }} />
                        </div>
                        <button type="button" onClick={() => setQuota((value) => value - 1)} className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold">
                          Coba buka 1 materi
                        </button>
                      </>
                    ) : (
                      <div className="rounded-xl border border-[#F59E0B]/50 bg-[#F59E0B]/10 p-3 text-sm">
                        <b>Kuota gratis habis (0/3).</b> Reset dalam <b className="num">{formatCountdown(seconds)}</b>. Level 1 tetap terbuka.
                        <Link href="/paket" className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#0D9488] px-4 font-semibold text-white">
                          Upgrade Basic, Rp5.000/bln
                        </Link>
                        <button type="button" onClick={() => { setQuota(3); setSeconds(17892); }} className="mt-2 min-h-12 text-xs underline">
                          Atur ulang pratinjau
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>

        <section id="kesiapan" className="mx-auto max-w-6xl px-4 py-12">
          <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 md:p-8">
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <p className="text-sm font-semibold text-[#0D9488]">Cek kesiapan finansial</p>
                <h2 className="font-heading mt-1 text-xl font-bold md:text-2xl">Tiga pertanyaan singkat</h2>
                <div className="mt-5 grid gap-3">
                  {[
                    "Saya punya dana darurat minimal 3 bulan pengeluaran",
                    "Saya tidak punya cicilan konsumtif berbunga tinggi",
                    "Dana yang akan diinvestasikan tidak dibutuhkan dalam 1 tahun",
                  ].map((question, index) => (
                    <div key={question} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] p-4">
                      <p className="max-w-[28ch] text-sm font-medium sm:max-w-none">{question}</p>
                      <div className="flex gap-2">
                        {["Ya", "Belum"].map((label, value) => (
                          <button
                            key={label}
                            type="button"
                            aria-pressed={answers[index] === value}
                            onClick={() => setAnswers((current) => current.map((answer, i) => (i === index ? value : answer)))}
                            className={`min-h-12 rounded-xl border px-4 text-sm font-medium ${answers[index] === value ? "border-[#0F172A] bg-[#0F172A] text-white" : "border-[#E2E8F0] bg-white"}`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid content-center rounded-2xl bg-[#F9FAFB] p-5">
                {!readinessComplete ? (
                  <p className="text-sm text-[#475569]">Jawab 3 pertanyaan untuk melihat gambaran awal kesiapan Anda.</p>
                ) : readinessReady ? (
                  <div className="border-l-4 border-[#0D9488] pl-4">
                    <p className="font-heading text-lg font-semibold">Siap mulai belajar memilih produk</p>
                    <p className="mt-2 text-sm leading-relaxed text-[#475569]">Kondisi dasar Anda terlihat baik. Lanjutkan ke Level 2, lalu bandingkan produk sesuai profil risiko Anda.</p>
                    <Link href="/katalog" className="mt-4 inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 font-semibold text-white">Lihat perbandingan produk</Link>
                  </div>
                ) : (
                  <div className="border-l-4 border-[#F59E0B] pl-4">
                    <p className="font-heading text-lg font-semibold">Belum Siap Berinvestasi</p>
                    <p className="mt-2 text-sm leading-relaxed text-[#475569]">Tidak apa-apa. Fondasi dulu: bangun dana darurat sebelum memilih produk.</p>
                    <Link href="/foundation" className="mt-4 inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 font-semibold text-white">Mulai modul Dana Darurat</Link>
                  </div>
                )}
                {readinessComplete && <p className="mt-4 text-xs text-[#475569]">Hasil bersifat edukatif, bukan nasihat investasi.</p>}
              </div>
            </div>
          </div>
        </section>

        <section id="bandingkan" className="mx-auto max-w-6xl px-4 py-12">
          <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-semibold text-[#0D9488]">Bandingkan produk</p>
              <h2 className="font-heading mt-1 text-xl font-bold md:text-2xl">Perbandingan produk lintas APERD</h2>
            </div>
            <label htmlFor="landing-product-sort" className="text-sm text-[#475569]">
              Urutkan
              <select
                id="landing-product-sort"
                name="productSort"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="mt-1 block min-h-12 rounded-xl border border-[#E2E8F0] bg-white px-3"
              >
                <option value="name">Nama produk (A–Z)</option>
                <option value="minimum">Minimum pembelian terendah</option>
              </select>
            </label>
          </div>
          <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter kategori produk">
            {["Semua", "RDPU", "RDPT", "Campuran", "Saham"].map((category) => (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={tab === category}
                onClick={() => setTab(category)}
                className={`min-h-12 shrink-0 rounded-xl border px-4 text-sm font-medium ${tab === category ? "border-[#0F172A] bg-[#0F172A] text-white" : "border-[#E2E8F0] bg-white"}`}
              >
                {category}
              </button>
            ))}
          </div>
          <div className="overflow-x-auto rounded-2xl border border-[#E2E8F0] bg-white">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="text-xs text-[#475569]">
                <tr>
                  <th className="p-4">Produk</th>
                  <th className="p-4">Min. Beli</th>
                  <th className="p-4">Ketersediaan APERD</th>
                  <th className="p-4">Diperbarui</th>
                  <th className="p-4">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {loadingProducts && products === FALLBACK_PRODUCTS ? (
                  <tr className="border-t border-[#E2E8F0]">
                    <td colSpan={5} className="p-4 text-xs text-[#64748B]">
                      Memuat ringkasan produk dari katalog...
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => (
                    <tr key={product.id || product.name} className="border-t border-[#E2E8F0] align-top">
                      <td className="p-4">
                        <div className="font-semibold">{product.name}</div>
                        <div className="mt-1 text-xs text-[#475569]">{product.type} · Risiko {product.risk}</div>
                      </td>
                      <td className="num p-4">
                        {product.minimum !== null
                          ? `Rp${product.minimum.toLocaleString("id-ID")}`
                          : "Belum disediakan"}
                      </td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-1.5">
                          {product.aperds.length > 0 ? (
                            product.aperds.map((aperd) => (
                              <span key={aperd.name} className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[aperd.status]}`}>
                                {aperd.name}: {aperd.status === "available" ? "Tersedia" : aperd.status === "pending" ? "Pending Verifikasi" : "Tidak tersedia"}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-[#64748B]">Lihat detail ketersediaan</span>
                          )}
                        </div>
                      </td>
                      <td className="num p-4 text-xs text-[#475569]">{product.updated}</td>
                      <td className="p-4">
                        <Link
                          href={product.id ? `/katalog/${encodeURIComponent(product.id)}` : "/katalog"}
                          className="inline-flex min-h-12 items-center text-xs font-semibold text-[#0D9488] hover:underline"
                        >
                          Detail →
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
            <p>Sumber: Data katalog &amp; pemetaan APERD OrcaPedia · Informasi ketersediaan diperbarui berkala.</p>
            <Link
              href="/katalog"
              className="inline-flex min-h-[48px] items-center font-semibold text-[#0D9488] hover:underline"
            >
              Lihat seluruh katalog →
            </Link>
          </div>
        </section>

        <section id="langganan" className="mx-auto max-w-6xl px-4 py-12">
          <div className="mb-6 text-center">
            <p className="text-sm font-semibold text-[#0D9488]">Langganan</p>
            <h2 className="font-heading mt-1 text-xl font-bold md:text-2xl">Pilih tingkat pembelajaran Anda</h2>
            <p className="mt-2 text-sm font-medium text-[#475569]">Perpanjangan Manual — Tidak Ada Auto-Debit Otomatis</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              ["Free", "Rp0", "", ["Level 1 tanpa batas", "Level 2: 3 materi / 5 jam", "Cek kesiapan & katalog"], false],
              ["Basic", "Rp5.000", "/bln", ["Level 2 tanpa batas", "Kuis & progres belajar"], false],
              ["Plus", "Rp15.000", "/bln", ["Semua manfaat Basic", "Orca FFS Lab: 3 sesi / bulan"], true],
              ["Premium", "Rp30.000", "/bln", ["Semua manfaat Plus", "Sonar & Level 3 lanjutan"], false],
            ].map(([name, price, unit, features, highlighted]) => (
              <article key={String(name)} className={`rounded-2xl border bg-white p-6 ${highlighted ? "border-[#0D9488] ring-1 ring-[#0D9488]" : "border-[#E2E8F0]"}`}>
                <h3 className="font-heading text-lg font-semibold">{String(name)}</h3>
                <p className="mt-2">
                  <span className="font-heading num text-2xl font-bold">{String(price)}</span>
                  <span className="text-sm text-[#475569]">{String(unit)}</span>
                </p>
                <ul className="mt-4 grid gap-2 text-sm text-[#475569]">
                  {(features as string[]).map((feature) => (
                    <li key={feature} className="flex gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <div className="mt-6 text-center">
            <Link
              href="/paket"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#0D9488] bg-white px-5 text-sm font-semibold text-[#0D9488] hover:bg-[#0D9488]/5"
            >
              Lihat perbandingan paket lengkap
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </Link>
          </div>
        </section>

        <section id="institusi" className="mx-auto max-w-6xl px-4 py-12">
          <div className="grid items-center gap-8 rounded-3xl bg-[#0F172A] px-6 py-10 text-white md:grid-cols-[1fr_auto] md:px-10">
            <div>
              <p className="text-sm font-semibold text-[#80CBC4]">Untuk institusi</p>
              <h2 className="font-heading mt-2 text-2xl font-bold">Program literasi reksa dana yang netral dan terukur</h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#E2E8F0]">
                Workshop, webinar, dan lisensi kurikulum untuk organisasi—tanpa payroll, pemotongan gaji, atau penjualan produk tertentu.
              </p>
              <p className="mt-2 text-xs text-[#94A3B8]">
                Hubungi langsung:{" "}
                <a
                  href="mailto:samuelsitompul107@gmail.com?subject=Pengajuan%20Kemitraan%20Edukasi%20B2B%20OrcaPedia"
                  className="font-semibold text-[#80CBC4] underline underline-offset-4 hover:text-white"
                >
                  samuelsitompul107@gmail.com
                </a>
              </p>
            </div>
            <a
              href="mailto:samuelsitompul107@gmail.com?subject=Pengajuan%20Kemitraan%20Edukasi%20B2B%20OrcaPedia"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 font-semibold text-white transition hover:bg-[#0F766E]"
            >
              <Mail className="h-4 w-4" strokeWidth={2} />
              Ajukan Kemitraan Edukasi
            </a>
          </div>
        </section>
      </main>

      <ComplianceFooter
        className="mt-0"
        extraNote={
          <p>Reksa dana bukan produk bank dan tidak dijamin LPS.</p>
        }
      />

      {isPrototype && (
        <div className="fixed bottom-4 left-4 z-40 flex rounded-2xl border border-[#E2E8F0] bg-white p-1 text-xs shadow-sm" role="group" aria-label="Demo state">
          <button type="button" onClick={() => setLoggedIn(false)} className={`min-h-12 rounded-xl px-4 font-semibold ${!loggedIn ? "bg-[#0F172A] text-white" : "text-[#475569]"}`}>Tamu</button>
          <button type="button" onClick={() => setLoggedIn(true)} className={`min-h-12 rounded-xl px-4 font-semibold ${loggedIn ? "bg-[#0F172A] text-white" : "text-[#475569]"}`}>Login</button>
        </div>
      )}
    </div>
  );
}
