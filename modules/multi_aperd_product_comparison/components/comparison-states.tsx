"use client";

import Link from "next/link";
import { ArrowLeft, Info, PackageSearch, ServerOff } from "lucide-react";
import type { ComparisonUnmappedProviderDTO } from "../types/comparison";
import { ComparisonStatusBadge } from "./comparison-badges";

export function ComparisonSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Memuat perbandingan APERD">
      <div className="h-24 animate-pulse rounded-2xl bg-[#E2E8F0]" />
      <div className="h-16 animate-pulse rounded-2xl bg-[#E2E8F0]" />
      <div className="h-96 animate-pulse rounded-2xl bg-[#E2E8F0]" />
    </div>
  );
}

export function ComparisonErrorState({
  message,
  onRetry,
}: {
  message?: string | null;
  onRetry: () => void;
}) {
  return (
    <div className="rounded-2xl border border-[#F59E0B]/60 bg-white p-8 text-center">
      <ServerOff
        className="mx-auto h-10 w-10 text-[#F59E0B]"
        strokeWidth={2}
        aria-hidden="true"
      />
      <h2 className="mt-3 font-heading text-xl font-bold text-[#0F172A]">
        Data perbandingan belum dapat dimuat
      </h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#475569]">
        {message ||
          "Kami tidak menampilkan data lama sebagai data terkini. Silakan coba muat ulang beberapa saat lagi."}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0F172A] px-6 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
      >
        Coba lagi
      </button>
    </div>
  );
}

export function ComparisonProductNotFoundState({
  backHref,
}: {
  backHref: string;
}) {
  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center">
      <PackageSearch
        className="mx-auto h-10 w-10 text-[#475569]"
        strokeWidth={2}
        aria-hidden="true"
      />
      <h2 className="mt-3 font-heading text-xl font-bold text-[#0F172A]">
        Produk tidak tersedia
      </h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#475569]">
        Produk reksa dana ini tidak ditemukan atau tidak lagi dipublikasikan di
        katalog publik.
      </p>
      <Link
        href={backHref}
        className="mt-5 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        <span>Kembali ke Katalog Produk</span>
      </Link>
    </div>
  );
}

export function ComparisonLegendAndUnmapped({
  unmappedProviders,
}: {
  unmappedProviders: ComparisonUnmappedProviderDTO[];
}) {
  return (
    <section className="mt-6 grid gap-4 md:grid-cols-2">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
        <h3 className="font-heading text-sm font-bold text-[#0F172A]">
          Legenda status data
        </h3>
        <div className="mt-3 flex flex-wrap gap-2">
          <ComparisonStatusBadge status="AVAILABLE" compact />
          <ComparisonStatusBadge status="PENDING_VERIFICATION" compact />
          <ComparisonStatusBadge status="OUTDATED_NEEDS_UPDATE" compact />
          <ComparisonStatusBadge status="NOT_AVAILABLE" compact />
          <ComparisonStatusBadge status="SERVICE_UNAVAILABLE" compact />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[#64748B]">
          Ketersediaan dan kelengkapan ketentuan adalah dua hal terpisah. Nilai
          kosong ditulis{" "}
          <strong className="font-semibold text-[#475569]">
            Belum disediakan
          </strong>{" "}
          — bukan Rp0.
        </p>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
        <h3 className="flex items-center gap-2 font-heading text-sm font-bold text-[#0F172A]">
          <Info
            className="h-4 w-4 text-[#0D9488]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>Belum ada data pemetaan</span>
        </h3>
        {unmappedProviders.length === 0 ? (
          <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
            Seluruh APERD aktif pada daftar master sudah memiliki entri pemetaan
            untuk produk ini.
          </p>
        ) : (
          <>
            <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
              Belum ada data pemetaan untuk APERD berikut. Ini bukan berarti
              produk tidak tersedia.
            </p>
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {unmappedProviders.map((u) => (
                <li
                  key={u.aperdId}
                  className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#475569]"
                >
                  {u.displayName}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
