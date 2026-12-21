"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  CircleCheck,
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
  ["Belajar", "#belajar"],
  ["Cek Kesiapan", "#kesiapan"],
  ["Bandingkan APERD", "#bandingkan"],
  ["Langganan", "/paket"],
  ["Untuk Institusi", "#institusi"],
] as const;

const products = [
  {
    name: "Dana Pasar Uang Nusantara",
    type: "RDPU",
    risk: "Rendah",
    expense: 0.25,
    minimum: 10000,
    updated: "30 Nov 2026",
    aperds: [
      ["Bibit", "available"],
      ["Bareksa", "available"],
      ["BIONS", "available"],
      ["Ayovest", "pending"],
    ],
  },
  {
    name: "Pendapatan Tetap Garuda",
    type: "RDPT",
    risk: "Rendah-Sedang",
    expense: 1.1,
    minimum: 10000,
    updated: "30 Nov 2026",
    aperds: [
      ["Bibit", "available"],
      ["Bareksa", "available"],
      ["BIONS", "pending"],
      ["Ayovest", "none"],
    ],
  },
  {
    name: "Campuran Seimbang Cakrawala",
    type: "Campuran",
    risk: "Sedang",
    expense: 1.85,
    minimum: 100000,
    updated: "28 Nov 2026",
    aperds: [
      ["Bibit", "available"],
      ["Bareksa", "pending"],
      ["BIONS", "none"],
      ["Ayovest", "none"],
    ],
  },
  {
    name: "Saham Indeks Samudra",
    type: "Saham",
    risk: "Tinggi",
    expense: 1.6,
    minimum: 100000,
    updated: "29 Nov 2026",
    aperds: [
      ["Bibit", "available"],
      ["Bareksa", "available"],
      ["BIONS", "available"],
      ["Ayovest", "none"],
    ],
  },
] as const;

const statusStyles = {
  available: "bg-[#0D9488]/10 text-[#0D9488]",
  pending: "bg-[#F59E0B]/15 text-[#92400E]",
  none: "bg-[#E2E8F0] text-[#475569]",
};

export function LandingPage() {
  const isPrototype = isPrototypeMode();
  const isAuthenticated = useAuthStatus();
  const [protoLoggedIn, setLoggedIn] = useState(false);
  const loggedIn = isPrototype ? protoLoggedIn : isAuthenticated;
  const [menuOpen, setMenuOpen] = useState(false);
  const [quota, setQuota] = useState(2);
  const [seconds, setSeconds] = useState(4 * 3600 + 58 * 60 + 12);
  const [answers, setAnswers] = useState<(number | null)[]>([null, null, null]);
  const [tab, setTab] = useState("Semua");
  const [sort, setSort] = useState("expense");
  const [b2bSuccess, setB2bSuccess] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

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

  const filteredProducts = products
    .filter((product) => tab === "Semua" || product.type === tab)
    .sort((a, b) => {
      if (sort === "minimum") return a.minimum - b.minimum;
      return a.expense - b.expense;
    });

  const readinessComplete = answers.every((answer) => answer !== null);
  const readinessReady = readinessComplete && answers.every((answer) => answer === 0);

  const openB2B = () => {
    setB2bSuccess(false);
    dialogRef.current?.showModal();
  };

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
                <a href="/foundation" className="hidden min-h-12 items-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white sm:inline-flex">
                  Lanjutkan Level 1
                </a>
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[#0F172A] text-sm font-semibold text-white" title="Akun Anda">
                  R
                </span>
              </>
            ) : (
              <>
                <a href="/masuk" className="hidden min-h-12 items-center px-3 text-sm font-medium sm:inline-flex">
                  Masuk
                </a>
                <a href="/daftar" className="inline-flex min-h-12 items-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white">
                  Daftar Gratis
                </a>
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
              <a href="/dashboard" onClick={() => setMenuOpen(false)} className="min-h-12 content-center rounded-lg px-3 font-semibold text-[#0D9488] hover:bg-[#F9FAFB] sm:hidden">
                Ke Dashboard
              </a>
            ) : (
              <a href="/masuk" onClick={() => setMenuOpen(false)} className="min-h-12 content-center rounded-lg px-3 font-semibold text-[#0F172A] hover:bg-[#F9FAFB] sm:hidden">
                Masuk
              </a>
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
                Belajar dari nol, cek kesiapan finansialmu, lalu bandingkan produk dari berbagai APERD berizin OJK.
                Mulai dari memahami <span className="tip" tabIndex={0} data-tip="NAB (Nilai Aktiva Bersih): harga satu unit reksa dana, dihitung setiap hari bursa.">NAB</span>{" "}
                sampai membaca Fund Fact Sheet. Tanpa jargon, tanpa janji untung pasti.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                {loggedIn ? (
                  <>
                    <a href="#belajar" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 font-semibold text-white">Lanjutkan Belajar Level 1</a>
                    <a href="#bandingkan" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 font-semibold">Bandingkan APERD</a>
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
                        <a href="/paket" className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#0D9488] px-4 font-semibold text-white">
                          Upgrade Basic, Rp5.000/bln
                        </a>
                        <button type="button" onClick={() => { setQuota(2); setSeconds(17892); }} className="mt-2 min-h-12 text-xs underline">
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
                    <a href="#bandingkan" className="mt-4 inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 font-semibold text-white">Lihat perbandingan produk</a>
                  </div>
                ) : (
                  <div className="border-l-4 border-[#F59E0B] pl-4">
                    <p className="font-heading text-lg font-semibold">Belum Siap Berinvestasi</p>
                    <p className="mt-2 text-sm leading-relaxed text-[#475569]">Tidak apa-apa. Fondasi dulu: bangun dana darurat sebelum memilih produk.</p>
                    <a href="#belajar" className="mt-4 inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 font-semibold text-white">Mulai modul Dana Darurat</a>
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
                <option value="expense">Expense Ratio terendah</option>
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
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="text-xs text-[#475569]">
                <tr>
                  <th className="p-4">Produk</th>
                  <th className="p-4">Expense Ratio</th>
                  <th className="p-4">Min. Beli</th>
                  <th className="p-4">Ketersediaan APERD</th>
                  <th className="p-4">Diperbarui</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => (
                  <tr key={product.name} className="border-t border-[#E2E8F0] align-top">
                    <td className="p-4">
                      <div className="font-semibold">{product.name}</div>
                      <div className="mt-1 text-xs text-[#475569]">{product.type} · Risiko {product.risk}</div>
                    </td>
                    <td className="num p-4">{product.expense.toFixed(2).replace(".", ",")}%</td>
                    <td className="num p-4">Rp{product.minimum.toLocaleString("id-ID")}</td>
                    <td className="p-4">
                      <div className="flex flex-wrap gap-1.5">
                        {product.aperds.map(([name, status]) => (
                          <span key={name} className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[status as keyof typeof statusStyles]}`}>
                            {name}: {status === "available" ? "Tersedia" : status === "pending" ? "Pending Verifikasi" : "Tidak tersedia"}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="num p-4 text-xs text-[#475569]">{product.updated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-[#475569]">Sumber: Ringkasan Fund Fact Sheet Manajer Investasi · Informasi ketersediaan diperbarui berkala.</p>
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
            <a
              href="/paket"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#0D9488] bg-white px-5 text-sm font-semibold text-[#0D9488] hover:bg-[#0D9488]/5"
            >
              Lihat perbandingan paket lengkap
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </a>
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
            </div>
            <button type="button" onClick={openB2B} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 font-semibold text-white">
              Ajukan Kemitraan Edukasi
            </button>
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

      <dialog ref={dialogRef} className="m-auto w-[92vw] max-w-md rounded-2xl p-0">
        {!b2bSuccess ? (
          <form
            className="grid gap-3 p-6"
            onSubmit={(event) => {
              event.preventDefault();
              setB2bSuccess(true);
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold">Ajukan kemitraan edukasi</h3>
              <button type="button" onClick={() => dialogRef.current?.close()} className="grid h-12 w-12 place-items-center" aria-label="Tutup">
                <X className="h-5 w-5" />
              </button>
            </div>
            <label htmlFor="b2b-institution-name" className="text-sm">Nama institusi
              <input id="b2b-institution-name" name="institutionName" autoComplete="organization" required className="mt-1 min-h-12 w-full rounded-xl border border-[#E2E8F0] px-3" />
            </label>
            <label htmlFor="b2b-pic-email" className="text-sm">Email PIC
              <input id="b2b-pic-email" name="picEmail" type="email" autoComplete="email" required className="mt-1 min-h-12 w-full rounded-xl border border-[#E2E8F0] px-3" />
            </label>
            <label htmlFor="b2b-participant-count" className="text-sm">Perkiraan jumlah peserta
              <input id="b2b-participant-count" name="participantCount" type="number" min={10} required className="num mt-1 min-h-12 w-full rounded-xl border border-[#E2E8F0] px-3" />
            </label>
            <button type="submit" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 font-semibold text-white">Kirim pengajuan</button>
            <p className="text-xs text-[#475569]">Tim kami hanya menghubungi terkait program edukasi.</p>
          </form>
        ) : (
          <div className="p-8 text-center">
            <CircleCheck className="mx-auto h-10 w-10 text-[#0D9488]" />
            <p className="mt-3 font-semibold">Pengajuan kemitraan berhasil terkirim</p>
            <button type="button" onClick={() => dialogRef.current?.close()} className="mt-4 inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] px-5 font-semibold">Tutup</button>
          </div>
        )}
      </dialog>
    </div>
  );
}
