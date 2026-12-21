"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { ProductAperdAvailabilityItemDTO } from "../types/aperd-availability";
import { formatAperdDate } from "./status-badge";

export function HandoffConsentModal({
  productName,
  item,
  onClose,
  onConfirm,
}: {
  productName: string;
  item: ProductAperdAvailabilityItemDTO | null;
  onClose: () => void;
  onConfirm: (item: ProductAperdAvailabilityItemDTO) => void;
}) {
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    setAccepted(false);
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pb27-handoff-title"
        className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <h3
            id="pb27-handoff-title"
            className="font-heading text-lg font-bold text-[#0F172A]"
          >
            Lanjut ke {item.aperd.shortName}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-[#475569] hover:bg-[#F1F5F9]"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <dl className="mt-3 space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-[#475569]">Produk</dt>
            <dd className="text-right font-semibold text-[#0F172A]">
              {productName}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[#475569]">APERD</dt>
            <dd className="text-right font-semibold text-[#0F172A]">
              {item.aperd.displayName}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[#475569]">Diverifikasi</dt>
            <dd className="text-right font-medium text-[#0F172A] tabular-nums">
              {formatAperdDate(item.lastVerifiedAt)}
            </dd>
          </div>
        </dl>

        <p className="mt-3 text-sm leading-relaxed text-[#475569]">
          Anda akan menuju{" "}
          <strong className="font-semibold text-[#0F172A]">
            {item.aperd.shortName}
          </strong>
          . Pembukaan rekening (KYC) dan pembelian reksa dana terjadi sepenuhnya
          di sistem APERD. OrcaPedia tidak menerima atau menyimpan dana Anda.
        </p>

        <label htmlFor="aperd-handoff-consent" className="mt-3 flex min-h-[48px] cursor-pointer items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3 text-sm text-[#0F172A]">
          <input
            id="aperd-handoff-consent"
            name="accepted"
            type="checkbox"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[#0D9488]"
          />
          <span>Saya paham dan setuju melanjutkan ke APERD.</span>
        </label>

        <div className="mt-4 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={!accepted}
            onClick={() => onConfirm(item)}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0F766E] disabled:cursor-not-allowed disabled:bg-[#CBD5E1] disabled:text-[#475569]"
          >
            Lanjutkan
          </button>
        </div>
      </div>
    </div>
  );
}
