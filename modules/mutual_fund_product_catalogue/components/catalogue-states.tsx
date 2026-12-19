"use client";

import { CloudOff, Hourglass, SearchX } from "lucide-react";

export function SkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div
      className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      aria-label="Memuat daftar produk reksa dana"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-56 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white p-5"
        >
          <div className="flex gap-2">
            <div className="h-5 w-24 rounded bg-[#E2E8F0]" />
            <div className="h-5 w-28 rounded bg-[#F1F5F9]" />
          </div>
          <div className="mt-4 h-6 w-3/4 rounded bg-[#E2E8F0]" />
          <div className="mt-2 h-4 w-2/3 rounded bg-[#F1F5F9]" />
          <div className="mt-5 h-4 w-5/6 rounded bg-[#F1F5F9]" />
          <div className="mt-6 flex items-center justify-between">
            <div className="h-12 w-28 rounded-xl bg-[#E2E8F0]" />
            <div className="h-5 w-28 rounded bg-[#F1F5F9]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CatalogueEmptyState({
  isCategoryOnlyEmpty,
  onReset,
}: {
  isCategoryOnlyEmpty: boolean;
  onReset: () => void;
}) {
  return (
    <div className="dots mt-4 rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center">
      {isCategoryOnlyEmpty ? (
        <Hourglass
          className="mx-auto h-9 w-9 text-[#F59E0B]"
          strokeWidth={2}
          aria-hidden="true"
        />
      ) : (
        <SearchX
          className="mx-auto h-9 w-9 text-[#F59E0B]"
          strokeWidth={2}
          aria-hidden="true"
        />
      )}
      <h3 className="font-heading mt-3 text-lg font-bold text-[#0F172A]">
        {isCategoryOnlyEmpty
          ? "Belum ada produk terbit di kategori ini."
          : "Belum ada produk yang cocok."}
      </h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-[#475569]">
        {isCategoryOnlyEmpty
          ? "Produk akan tampil setelah sumber datanya terverifikasi dan memenuhi ketentuan publikasi katalog."
          : "Coba kata kunci lain atau hapus sebagian filter yang sedang aktif."}
      </p>
      <button
        type="button"
        onClick={onReset}
        className="mt-5 inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC]"
      >
        Reset filter
      </button>
    </div>
  );
}

export function CatalogueErrorState({
  message,
  onRetry,
}: {
  message?: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="mt-4 rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center"
    >
      <CloudOff
        className="mx-auto h-9 w-9 text-[#475569]"
        strokeWidth={2}
        aria-hidden="true"
      />
      <h3 className="font-heading mt-3 text-lg font-bold text-[#0F172A]">
        Katalog belum dapat dimuat.
      </h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-[#475569]">
        {message || "Ini bukan berarti produknya kosong. Silakan coba lagi sebentar."}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0F172A] px-5 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
      >
        Coba lagi
      </button>
    </div>
  );
}
