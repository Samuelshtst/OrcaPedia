"use client";

import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Crown,
  LockKeyhole,
  RefreshCw,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import type {
  PurchaseSystemCondition,
  UserPackageScenario,
} from "@/modules/premium_content_purchase/types/premium-content-purchase";

interface CatalogAccessBannerProps {
  scenario: UserPackageScenario;
  condition: PurchaseSystemCondition;
  plusCreditsRemaining: number;
  activeLibraryCount: number;
  onRetryCondition: () => void;
}

/**
 * Panel Hak Akses Dinamis (7 varian WF-13) untuk katalog Level 3.
 */
export function CatalogAccessBanner({
  scenario,
  condition,
  plusCreditsRemaining,
  activeLibraryCount,
  onRetryCondition,
}: CatalogAccessBannerProps) {
  if (condition === "service_unavailable") {
    return (
      <section
        role="alert"
        className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-5"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]" strokeWidth={2} />
          <div>
            <p className="font-heading text-base font-bold text-[#0F172A]">
              Pemeriksaan hak akses sementara tidak tersedia (Fail-Closed)
            </p>
            <p className="mt-1 text-sm text-[#475569]">
              Demi keamanan entitlement, akses penuh Level 3 ditahan sementara. Anda tetap dapat meninjau daftar katalog dan preview.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRetryCondition}
          className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white"
        >
          <RefreshCw className="h-4 w-4" strokeWidth={2} />
          Coba muat ulang
        </button>
      </section>
    );
  }

  if (scenario === "visitor") {
    return (
      <section className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex items-start gap-3">
          <UserRound className="mt-0.5 h-5 w-5 shrink-0 text-[#0F172A]" strokeWidth={2} />
          <div>
            <p className="font-heading text-base font-bold text-[#0F172A]">
              Pengunjung · Mode Preview Level 3
            </p>
            <p className="mt-1 text-sm text-[#475569]">
              Masuk akun untuk memeriksa paket aktif, kredit Plus, atau koleksi My Library Anda.
            </p>
          </div>
        </div>
        <Link
          href="/masuk"
          className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
        >
          Masuk akun
        </Link>
      </section>
    );
  }

  if (scenario === "FREE") {
    return (
      <section className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex items-start gap-3">
          <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0 text-[#854D0E]" strokeWidth={2} />
          <div>
            <p className="font-heading text-base font-bold text-[#0F172A]">
              Paket Free · Akses Preview Level 3
            </p>
            <p className="mt-1 text-sm text-[#475569]">
              Tingkatkan ke paket Basic (beli satuan Rp5.000/unit), Plus (3 kredit/bulan), atau Premium (full access) untuk membuka seluruh isi unit.
            </p>
          </div>
        </div>
        <Link
          href="/paket"
          className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
        >
          Lihat paket belajar
        </Link>
      </section>
    );
  }

  if (scenario === "BASIC_EXPIRED") {
    return (
      <section className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]" strokeWidth={2} />
          <div>
            <p className="font-heading text-base font-bold text-[#0F172A]">
              Langganan Basic telah berakhir
            </p>
            <p className="mt-1 text-sm text-[#475569]">
              {activeLibraryCount} materi satuan yang sudah Anda beli tetap aman dan dapat dibuka di My Library. Perpanjang Basic untuk membeli materi satuan baru.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/my-library"
            className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#0F172A] bg-white px-4 text-sm font-semibold text-[#0F172A]"
          >
            Buka My Library
          </Link>
          <Link
            href="/paket"
            className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white"
          >
            Perpanjang paket
          </Link>
        </div>
      </section>
    );
  }

  if (scenario === "BASIC_ACTIVE") {
    return (
      <section className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#0D9488]/30 bg-white p-5">
        <div className="flex items-start gap-3">
          <ShoppingBag className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" strokeWidth={2} />
          <div>
            <p className="font-heading text-base font-bold text-[#0F172A]">
              Paket Basic Aktif · Pembelian Satuan Tersedia
            </p>
            <p className="mt-1 text-sm text-[#475569]">
              Anda memiliki <strong className="tabular-nums">{activeLibraryCount}</strong> unit aktif di My Library. Unit lain dapat dibeli satuan Rp5.000/unit (sekali bayar).
            </p>
          </div>
        </div>
        <Link
          href="/my-library"
          className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#0D9488] px-4 text-sm font-semibold text-[#0D9488] hover:bg-[#0D9488] hover:text-white"
        >
          Lihat My Library ({activeLibraryCount})
        </Link>
      </section>
    );
  }

  if (scenario === "PLUS_WITH_CREDITS" || scenario === "PLUS_NO_CREDITS") {
    const remaining = scenario === "PLUS_NO_CREDITS" ? 0 : plusCreditsRemaining;
    return (
      <section className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#0D9488]/30 bg-white p-5">
        <div className="flex items-start gap-3">
          <Coins className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" strokeWidth={2} />
          <div>
            <p className="font-heading text-base font-bold text-[#0F172A]">
              Paket Plus Aktif · Meter Kredit Level 3
            </p>
            <p className="mt-1 text-sm text-[#475569]">
              Sisa kredit periode ini:{" "}
              <strong className="tabular-nums text-[#0F172A]">
                {remaining} dari 3 kredit
              </strong>{" "}
              (tidak rollover ke periode berikutnya).
            </p>
            <div className="mt-2 flex gap-1.5" aria-label={`Sisa ${remaining} dari 3 kredit`}>
              {[0, 1, 2].map((slot) => (
                <span
                  key={slot}
                  className={`h-2.5 w-12 rounded-full ${
                    slot < remaining ? "bg-[#0D9488]" : "bg-[#E2E8F0]"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
        {remaining === 0 && (
          <Link
            href="/paket"
            className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white"
          >
            Upgrade ke Premium
          </Link>
        )}
      </section>
    );
  }

  // PREMIUM_ACTIVE
  return (
    <section className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#0D9488]/40 bg-[#0D9488]/5 p-5">
      <div className="flex items-start gap-3">
        <Crown className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" strokeWidth={2} />
        <div>
          <p className="font-heading text-base font-bold text-[#0F172A]">
            Paket Premium Aktif · Akses Penuh Seluruh Level 3
          </p>
          <p className="mt-1 text-sm text-[#475569]">
            Seluruh artikel, video, dan kuis Level 3 terbuka tanpa tagihan satuan tambahan selama masa aktif langganan.
          </p>
        </div>
      </div>
      <span className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#0D9488] px-3.5 text-xs font-semibold text-white">
        <CheckCircle2 className="h-4 w-4" strokeWidth={2} />
        Full Access
      </span>
    </section>
  );
}
