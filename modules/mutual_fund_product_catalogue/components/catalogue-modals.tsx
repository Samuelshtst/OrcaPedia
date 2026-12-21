"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Building2, FileCheck2, X } from "lucide-react";
import type {
  CatalogueProductDTO,
  ProductReferenceDTO,
} from "../types/catalogue";
import { formatCatalogueDate } from "./catalogue-badges";

interface DetailHandoffModalProps {
  open: boolean;
  loading: boolean;
  unavailableReason: string | null;
  reference: ProductReferenceDTO | null;
  fallbackProduct: CatalogueProductDTO | null;
  onClose: () => void;
  onProceedToDetail: (productId: string) => void;
}

export function DetailHandoffModal({
  open,
  loading,
  unavailableReason,
  reference,
  fallbackProduct,
  onClose,
  onProceedToDetail,
}: DetailHandoffModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const primarySource = reference?.sources[0] ?? fallbackProduct?.sourceSummary;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/55 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-handoff-title"
        className="w-full max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl"
      >
        {loading ? (
          <div className="space-y-3 py-4">
            <div className="h-6 w-2/3 animate-pulse rounded bg-[#E2E8F0]" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-[#F1F5F9]" />
            <div className="h-28 animate-pulse rounded-xl bg-[#F8FAFC]" />
            <p className="text-xs text-[#475569]">
              Memvalidasi ulang status publikasi produk dan provenance sumber...
            </p>
          </div>
        ) : unavailableReason ? (
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle
                  className="h-6 w-6 shrink-0 text-[#F59E0B]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <h3
                  id="detail-handoff-title"
                  className="font-heading text-lg font-bold text-[#0F172A]"
                >
                  Produk tidak lagi ditampilkan
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup dialog"
                className="grid h-12 w-12 place-items-center rounded-xl text-[#475569] hover:bg-[#F1F5F9]"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              {unavailableReason}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-[#1E293B]"
            >
              Kembali ke katalog
            </button>
          </div>
        ) : reference ? (
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#0D9488]">
                  Ringkasan Detail Produk
                </p>
                <h3
                  id="detail-handoff-title"
                  className="font-heading mt-1 text-lg font-bold text-[#0F172A]"
                >
                  {reference.productName}
                </h3>
                <p className="text-sm text-[#475569]">
                  {reference.investmentManager.displayName}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup dialog"
                className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-[#475569] hover:bg-[#F1F5F9]"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>

            <dl className="mt-4 space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-[#475569]">Product ID kanonis</dt>
                <dd className="font-mono text-xs font-medium text-[#0F172A]">
                  {reference.id}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-[#475569]">Kategori</dt>
                <dd className="font-medium text-[#0F172A]">
                  {reference.categoryLabel}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-[#475569]">Mode data</dt>
                <dd className="font-medium text-[#0F172A]">
                  {reference.dataMode === "DEMO"
                    ? "Data Kurasi"
                    : "LIVE (Terverifikasi)"}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-t border-[#E2E8F0] pt-2">
                <dt className="text-[#475569]">Sumber rujukan</dt>
                <dd className="font-medium text-[#0F172A]">
                  {primarySource?.sourceName ?? "Belum tercatat"}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-[#475569]">Tanggal data (as-of)</dt>
                <dd className="tabular-nums text-[#0F172A]">
                  {formatCatalogueDate(primarySource?.dataAsOf)}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-[#475569]">Diambil sistem (retrieved)</dt>
                <dd className="tabular-nums text-[#0F172A]">
                  {formatCatalogueDate(primarySource?.retrievedAt)}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-[#475569]">Diverifikasi (verified)</dt>
                <dd className="tabular-nums text-[#0F172A]">
                  {formatCatalogueDate(primarySource?.verifiedAt)}
                </dd>
              </div>
            </dl>

            <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-[#475569]">
              <FileCheck2
                className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>
                Informasi NAB, AUM, biaya, kinerja historis, dan dokumen Fund
                Fact Sheet (FFS) ditampilkan di halaman detail produk
                lengkap dengan tanggal dan sumber masing-masing. Kinerja masa
                lalu tidak menjamin kinerja masa depan.
              </span>
            </p>

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => onProceedToDetail(reference.id)}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0F766E]"
              >
                Lanjutkan ke Detail
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

interface AperdAvailabilityModalProps {
  product: CatalogueProductDTO | null;
  onClose: () => void;
}

export function AperdAvailabilityModal({
  product,
  onClose,
}: AperdAvailabilityModalProps) {
  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/55 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="aperd-modal-title"
        className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <Building2
              className="h-5 w-5 shrink-0 text-[#0D9488]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <h3
              id="aperd-modal-title"
              className="font-heading text-lg font-bold text-[#0F172A]"
            >
              Ketersediaan di APERD
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-[#475569] hover:bg-[#F1F5F9]"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#0F172A]">
          Ada di katalog tidak berarti tersedia di semua APERD. Status
          ketersediaan <strong>{product.productName}</strong> diverifikasi
          secara terpisah per APERD pada fitur pemetaan ketersediaan.
        </p>

        <p className="mt-2 rounded-xl bg-[#F8FAFC] p-3 text-xs leading-relaxed text-[#475569]">
          OrcaPedia tidak menjual unit penyertaan reksa dana dan tidak menerima
          dana investasi. Proses registrasi, KYC, dan transaksi dilakukan
          sepenuhnya di APERD berizin OJK pilihan Anda.
        </p>

        <div className="mt-5 flex flex-col gap-2">
          <Link
            href={`/katalog/${encodeURIComponent(product.id)}/aperd`}
            onClick={onClose}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0F766E]"
          >
            Lihat ketersediaan APERD
          </Link>
          <Link
            href={`/katalog/${encodeURIComponent(product.id)}/bandingkan`}
            onClick={onClose}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            Bandingkan APERD
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl px-4 text-sm font-semibold text-[#475569] hover:bg-[#F1F5F9]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
