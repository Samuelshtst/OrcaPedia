"use client";

import { useEffect } from "react";
import { Check, Loader2, X } from "lucide-react";
import type { ComparisonProviderRowDTO } from "../types/comparison";
import { formatIdrValue, formatShortDateId } from "./comparison-badges";

export function HandoffSummaryModal({
  productName,
  provider,
  checking,
  onClose,
  onConfirm,
}: {
  productName: string;
  provider: ComparisonProviderRowDTO | null;
  checking: boolean;
  onClose: () => void;
  onConfirm: (provider: ComparisonProviderRowDTO) => void;
}) {
  useEffect(() => {
    if (!provider) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [provider, onClose]);

  if (!provider) return null;

  const minInitText =
    provider.terms.minimumInitial.state === "AVAILABLE_VALUE" &&
    provider.terms.minimumInitial.amount !== null
      ? formatIdrValue(
          provider.terms.minimumInitial.amount,
          provider.terms.minimumInitial.currencyCode
        )
      : provider.terms.minimumInitial.state === "EXPLICIT_ZERO"
        ? formatIdrValue(0, provider.terms.minimumInitial.currencyCode)
        : "Belum disediakan";

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-end bg-[#0F172A]/60 p-0 sm:place-items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pb28-handoff-modal-title"
        className="w-full max-w-md rounded-t-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2
            id="pb28-handoff-modal-title"
            className="font-heading text-lg font-bold text-[#0F172A]"
          >
            Sebelum lanjut ke {provider.shortName}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl text-[#475569] hover:bg-[#F1F5F9]"
          >
            <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 space-y-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm">
          <p>
            <span className="text-[#475569]">Produk: </span>
            <strong className="font-semibold text-[#0F172A]">
              {productName}
            </strong>
          </p>
          <p>
            <span className="text-[#475569]">APERD tujuan: </span>
            <strong className="font-semibold text-[#0F172A]">
              {provider.displayName}
            </strong>
          </p>
          <p className="tabular-nums">
            <span className="text-[#475569]">Minimum awal: </span>
            <strong className="font-semibold text-[#0F172A]">
              {minInitText}
            </strong>{" "}
            <span className="text-xs text-[#64748B]">
              · data per{" "}
              {formatShortDateId(provider.sourceMetadata.minimumPurchase.dataAsOf)}
            </span>
          </p>
        </div>

        <ul className="mt-4 space-y-2.5 text-sm text-[#475569]">
          <li className="flex gap-2">
            <Check
              className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>
              Registrasi, KYC, pembukaan rekening, dan transaksi berlangsung di
              sistem {provider.shortName}.
            </span>
          </li>
          <li className="flex gap-2">
            <Check
              className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>OrcaPedia tidak menerima dana investasi Anda.</span>
          </li>
          <li className="flex gap-2">
            <Check
              className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>
              Informasi bisa berubah; cek ulang ketentuan resmi di aplikasi
              APERD.
            </span>
          </li>
        </ul>

        <p className="mt-3 text-xs text-[#64748B]">
          Persetujuan penerusan data dan tautan rujukan resmi diproses pada
          langkah berikutnya (PB-29).
        </p>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={checking}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F1F5F9]"
          >
            Kembali
          </button>
          <button
            type="button"
            onClick={() => onConfirm(provider)}
            disabled={checking}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-[#0F766E] disabled:opacity-70"
          >
            {checking ? (
              <>
                <Loader2
                  className="h-4 w-4 animate-spin"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>Memeriksa kelayakan...</span>
              </>
            ) : (
              <span>Lanjutkan</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
