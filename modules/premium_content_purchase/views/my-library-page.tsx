"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  CircleAlert,
  FlaskConical,
  HelpCircle,
  LayoutDashboard,
  Library,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import {
  formatIndonesianDate,
  formatRupiah,
  getPackageLabel,
  initialSimulatedPurchases,
  loadPurchasesFromStorage,
  loadScenarioFromStorage,
} from "../data/premium-content-purchase";
import type {
  LibraryFilter,
  UserLearningUnitPurchase,
  UserPackageScenario,
} from "../types/premium-content-purchase";

type LibraryViewMode =
  | "normal"
  | "subscription_expired"
  | "empty"
  | "error"
  | "loading";

export function MyLibraryPage() {
  const [purchases, setPurchases] = useState<UserLearningUnitPurchase[]>(
    initialSimulatedPurchases,
  );
  const [scenario, setScenario] = useState<UserPackageScenario>("BASIC_ACTIVE");
  const [filter, setFilter] = useState<LibraryFilter>("all");
  const [viewMode, setViewMode] = useState<LibraryViewMode>("normal");
  const [supportNoticeId, setSupportNoticeId] = useState<string | null>(null);

  useEffect(() => {
    setPurchases(loadPurchasesFromStorage());
    const storedScenario = loadScenarioFromStorage();
    setScenario(storedScenario);
    if (storedScenario === "BASIC_EXPIRED") {
      setViewMode("subscription_expired");
    }
  }, []);

  const visibleSource = useMemo(
    () => (viewMode === "empty" ? [] : purchases),
    [purchases, viewMode],
  );

  const activeCount = useMemo(
    () =>
      visibleSource.filter((item) => item.entitlementStatus === "ACTIVE").length,
    [visibleSource],
  );

  const historyCount = useMemo(
    () =>
      visibleSource.filter((item) => item.entitlementStatus !== "ACTIVE").length,
    [visibleSource],
  );

  const filteredItems = useMemo(() => {
    if (filter === "active") {
      return visibleSource.filter((item) => item.entitlementStatus === "ACTIVE");
    }
    if (filter === "history") {
      return visibleSource.filter((item) => item.entitlementStatus !== "ACTIVE");
    }
    return visibleSource;
  }, [filter, visibleSource]);

  const isSubscriptionExpiredBanner =
    viewMode === "subscription_expired" || scenario === "BASIC_EXPIRED";

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] pb-20 text-[#0F172A] md:pb-0">
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" aria-label="OrcaPedia, ke beranda" className="shrink-0">
            <BrandLogo />
          </Link>
          <nav
            className="hidden items-center gap-1 md:flex"
            aria-label="Navigasi utama"
          >
            <Link
              href="/dashboard"
              className="inline-flex min-h-12 items-center rounded-xl px-3 text-sm font-semibold text-[#475569] hover:bg-[#F9FAFB]"
            >
              Dashboard
            </Link>
            <Link
              href="/belajar/level-3"
              className="inline-flex min-h-12 items-center rounded-xl px-3 text-sm font-semibold text-[#475569] hover:bg-[#F9FAFB]"
            >
              Belajar
            </Link>
            <Link
              href="/my-library"
              aria-current="page"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0D9488]/10 px-3 text-sm font-semibold text-[#0D9488]"
            >
              <span>My Library</span>
              <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-[#0D9488] px-1.5 py-0.5 text-xs font-bold tabular-nums text-white">
                {activeCount}
              </span>
            </Link>
            <Link
              href="/paket"
              className="inline-flex min-h-12 items-center rounded-xl px-3 text-sm font-semibold text-[#475569] hover:bg-[#F9FAFB]"
            >
              Paket
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <span className="inline-flex min-h-10 items-center rounded-full border border-[#E2E8F0] bg-[#F9FAFB] px-3 text-xs font-semibold text-[#0F172A]">
              {getPackageLabel(
                isSubscriptionExpiredBanner ? "BASIC_EXPIRED" : scenario,
              )}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#0D9488]">
              PB-16 · Kepemilikan Satuan
            </p>
            <h1 className="mt-1 font-heading text-3xl font-bold md:text-4xl">
              My Library
            </h1>
            <p className="mt-2 max-w-2xl text-[15px] leading-7 text-[#475569]">
              Materi Level 3 yang Anda beli satuan. Akses Premium dan kredit Plus tidak tampil di sini.
            </p>
          </div>
          <span className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#475569]">
            <FlaskConical className="h-4 w-4 text-[#F59E0B]" strokeWidth={2} />
            Data simulasi
          </span>
        </div>

        {/* Prototype State Switcher for My Library (WF-16 F1 / §6.3) */}
        <section
          aria-label="Simulasi kondisi My Library"
          className="mt-5 rounded-2xl border border-[#E2E8F0] bg-white p-3 sm:p-4"
        >
          <p className="mb-2 text-xs font-semibold text-[#475569]">
            Simulasi kondisi tampilan (demo):
          </p>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["normal", "Normal"],
                ["subscription_expired", "Langganan berakhir"],
                ["empty", "Kosong"],
                ["error", "Gagal muat"],
                ["loading", "Memuat (skeleton)"],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                aria-pressed={viewMode === mode}
                onClick={() => setViewMode(mode)}
                className={`min-h-12 rounded-xl border px-3 text-xs font-semibold transition ${
                  viewMode === mode
                    ? "border-[#0F172A] bg-[#0F172A] text-white"
                    : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0D9488]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        {/* Subscription Expired Banner (AC-32 / AF-10 — Teal, reassuring) */}
        {isSubscriptionExpiredBanner && viewMode !== "error" && (
          <div
            role="status"
            className="mt-5 flex items-start gap-3 rounded-2xl border border-[#0D9488]/30 bg-[#0D9488]/10 p-4 text-sm leading-6 text-[#0F172A]"
          >
            <Check
              className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]"
              strokeWidth={2}
            />
            <div>
              <p className="font-semibold">
                Langganan Anda telah berakhir, kepemilikan satuan tetap aman.
              </p>
              <p className="mt-0.5 text-[#475569]">
                Materi Level 3 yang Anda beli satuan dengan status Aktif tetap dapat dibuka dari My Library kapan saja.
              </p>
            </div>
          </div>
        )}

        {/* Filter Tabs (WF-16 D1) */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex min-h-12 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white"
            role="group"
            aria-label="Filter My Library"
          >
            {(
              [
                ["all", "Semua", visibleSource.length],
                ["active", "Aktif", activeCount],
                ["history", "Riwayat", historyCount],
              ] as const
            ).map(([value, label, count]) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
                className={`inline-flex min-h-12 items-center gap-1.5 px-4 text-sm font-semibold transition ${
                  filter === value
                    ? "bg-[#0D9488] text-white"
                    : "text-[#475569] hover:bg-[#F9FAFB]"
                }`}
              >
                <span>{label}</span>
                <span className="tabular-nums text-xs opacity-90">
                  ({count})
                </span>
              </button>
            ))}
          </div>
          <Link
            href="/belajar/level-3"
            className="inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-[#0D9488] hover:underline"
          >
            Jelajahi katalog Level 3
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </Link>
        </div>

        {/* Loading Skeleton (WF-16 D3) */}
        {viewMode === "loading" && (
          <div
            aria-busy="true"
            aria-label="Memuat My Library"
            className="mt-5 grid gap-4 md:grid-cols-2"
          >
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-5"
              >
                <div className="h-6 w-28 animate-pulse rounded-full bg-[#E2E8F0]" />
                <div className="mt-3 h-6 w-3/4 animate-pulse rounded-lg bg-[#E2E8F0]" />
                <div className="mt-2 h-4 w-1/2 animate-pulse rounded-lg bg-[#E2E8F0]" />
                <div className="mt-5 h-12 w-full animate-pulse rounded-xl bg-[#E2E8F0]" />
              </div>
            ))}
          </div>
        )}

        {/* Error State (WF-16 D3 / EF-11) */}
        {viewMode === "error" && (
          <section
            role="alert"
            className="mt-5 rounded-2xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-6"
          >
            <div className="flex items-start gap-3">
              <CircleAlert
                className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]"
                strokeWidth={2}
              />
              <div>
                <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                  Gagal memuat My Library
                </h2>
                <p className="mt-1 text-sm leading-6 text-[#475569]">
                  Kami belum dapat menampilkan daftar kepemilikan Anda saat ini. Catatan pembelian Anda tetap tersimpan aman dan tidak terhapus.
                </p>
                <button
                  type="button"
                  onClick={() => setViewMode("normal")}
                  className="mt-4 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-[#1E293B]"
                >
                  <RefreshCw className="h-4 w-4" strokeWidth={2} />
                  Coba lagi
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Empty State (WF-16 D3 / AF-13) */}
        {viewMode !== "loading" &&
          viewMode !== "error" &&
          filteredItems.length === 0 && (
            <section className="mt-5 rounded-2xl border border-dashed border-[#E2E8F0] bg-white p-8 text-center">
              <Library
                className="mx-auto h-9 w-9 text-[#475569]"
                strokeWidth={2}
              />
              <h2 className="mt-3 font-heading text-xl font-bold text-[#0F172A]">
                {visibleSource.length === 0
                  ? "Belum ada materi yang Anda beli"
                  : "Tidak ada item pada filter ini"}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#475569]">
                {visibleSource.length === 0
                  ? "Belum ada materi yang Anda beli. Materi Level 3 yang dibeli satuan akan muncul di sini."
                  : "Coba ubah filter ke Semua untuk melihat seluruh riwayat kepemilikan satuan Anda."}
              </p>
              <Link
                href="/belajar/level-3"
                className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
              >
                Jelajahi katalog Level 3
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </Link>
            </section>
          )}

        {/* Ownership Cards Grid (WF-16 D2) */}
        {viewMode !== "loading" &&
          viewMode !== "error" &&
          filteredItems.length > 0 && (
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {filteredItems.map((item) => {
                const isActive = item.entitlementStatus === "ACTIVE";
                const isWithheld =
                  isActive && item.contentAvailability === "WITHHELD";
                const isSuspended = item.entitlementStatus === "SUSPENDED";
                const isRevoked = item.entitlementStatus === "REVOKED";

                return (
                  <article
                    key={item.id}
                    className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {isActive && !isWithheld && (
                        <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[#0D9488]/10 px-3 text-xs font-semibold text-[#0D9488]">
                          <span className="h-2 w-2 rounded-full bg-[#0D9488]" />
                          Aktif
                        </span>
                      )}
                      {isWithheld && (
                        <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[#F59E0B]/15 px-3 text-xs font-semibold text-[#92400E]">
                          <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
                          Akses ditahan
                        </span>
                      )}
                      {isSuspended && (
                        <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[#F59E0B]/15 px-3 text-xs font-semibold text-[#92400E]">
                          <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
                          Ditangguhkan
                        </span>
                      )}
                      {isRevoked && (
                        <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[#E2E8F0] px-3 text-xs font-semibold text-[#475569]">
                          <span className="h-2 w-2 rounded-full bg-[#475569]" />
                          Dicabut
                        </span>
                      )}
                      <span className="text-xs text-[#475569]">
                        Dibeli {formatIndonesianDate(item.purchasedAt)}
                      </span>
                    </div>

                    <p className="mt-3 text-xs font-semibold text-[#0D9488]">
                      Level 3 · {item.unitCode}
                    </p>
                    <h2 className="mt-1 font-heading text-lg font-bold leading-snug text-[#0F172A]">
                      {item.unitTitle}
                    </h2>

                    <p className="mt-2 tabular-nums text-xs text-[#475569]">
                      {formatRupiah(item.priceAmountSnapshot)} · Ref{" "}
                      {item.sourceOrderId} · Penawaran v{item.offerVersionNumber}
                    </p>

                    {isActive && !isWithheld && (
                      <p className="mt-1 text-xs font-medium text-[#0F172A]">
                        Membuka Versi {item.unitVersionNumber} (terbaru)
                      </p>
                    )}

                    {isWithheld && (
                      <p className="mt-2 rounded-xl border border-[#F59E0B]/30 bg-[#FFFBEB] p-3 text-xs leading-5 text-[#92400E]">
                        Materi sementara tidak tersedia. Kepemilikan Anda tetap aman.
                      </p>
                    )}

                    {isSuspended && (
                      <p className="mt-2 rounded-xl border border-[#F59E0B]/30 bg-[#FFFBEB] p-3 text-xs leading-5 text-[#92400E]">
                        Akses ditangguhkan sementara. Riwayat pembelian Anda tetap tersimpan.
                        {item.statusReasonNote ? ` ${item.statusReasonNote}` : ""}
                      </p>
                    )}

                    {isRevoked && (
                      <p className="mt-2 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3 text-xs leading-5 text-[#475569]">
                        Akses telah dicabut ({item.statusReasonCode ?? "REVERSAL"}).{" "}
                        {item.statusReasonNote ??
                          "Riwayat transaksi tetap tersimpan untuk transparansi."}
                      </p>
                    )}

                    <div className="mt-auto pt-4">
                      {isActive && !isWithheld && (
                        <Link
                          href={`/belajar/level-3/${item.unitSlug}`}
                          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0B7F75]"
                        >
                          Lanjutkan belajar
                          <ArrowRight className="h-4 w-4" strokeWidth={2} />
                        </Link>
                      )}

                      {isWithheld && (
                        <div className="space-y-2">
                          <button
                            type="button"
                            onClick={() =>
                              setSupportNoticeId(
                                supportNoticeId === item.id ? null : item.id,
                              )
                            }
                            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#0F172A] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                          >
                            <HelpCircle className="h-4 w-4" strokeWidth={2} />
                            Hubungi dukungan
                          </button>
                          {supportNoticeId === item.id && (
                            <p
                              role="status"
                              className="rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3 text-xs leading-5 text-[#475569]"
                            >
                              Kirim referensi order{" "}
                              <strong className="tabular-nums text-[#0F172A]">
                                {item.sourceOrderId}
                              </strong>{" "}
                              ke layanan dukungan OrcaPedia (simulasi) untuk informasi pemulihan akses atau kebijakan penanganan.
                            </p>
                          )}
                        </div>
                      )}

                      {isSuspended && (
                        <button
                          type="button"
                          disabled
                          className="inline-flex min-h-12 w-full cursor-not-allowed items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] px-4 text-sm font-semibold text-[#94A3B8]"
                        >
                          Akses ditangguhkan
                        </button>
                      )}

                      {isRevoked && (
                        <button
                          type="button"
                          disabled
                          className="inline-flex min-h-12 w-full cursor-not-allowed items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] px-4 text-sm font-semibold text-[#94A3B8]"
                        >
                          Akses dicabut
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

        {/* Compliance Note */}
        <div
          role="note"
          className="mt-8 flex items-start gap-2.5 rounded-2xl border border-[#E2E8F0] bg-white p-4 text-xs leading-5 text-[#475569]"
        >
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
            strokeWidth={2}
          />
          <p>
            My Library hanya menampilkan kepemilikan satuan dari pembelian yang telah terverifikasi server (PB-16). Akses berbasis langganan Premium maupun kredit Plus tidak dicatat sebagai kepemilikan permanen.
          </p>
        </div>
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs leading-5 text-[#475569] sm:flex-row sm:items-center sm:justify-between">
          <p className="font-semibold text-[#0F172A]">OrcaPedia</p>
          <p>
            OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek.
          </p>
        </div>
      </footer>

      {/* Mobile Bottom Navigation (WF-16 §4) */}
      <nav
        aria-label="Navigasi bawah mobile"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E2E8F0] bg-white md:hidden"
      >
        <div className="grid grid-cols-3">
          <Link
            href="/dashboard"
            className="flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-semibold text-[#475569]"
          >
            <LayoutDashboard className="h-4 w-4" strokeWidth={2} />
            <span>Dashboard</span>
          </Link>
          <Link
            href="/belajar/level-3"
            className="flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-semibold text-[#475569]"
          >
            <BookOpen className="h-4 w-4" strokeWidth={2} />
            <span>Belajar</span>
          </Link>
          <Link
            href="/my-library"
            aria-current="page"
            className="flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-semibold text-[#0D9488]"
          >
            <Library className="h-4 w-4" strokeWidth={2} />
            <span>My Library ({activeCount})</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
