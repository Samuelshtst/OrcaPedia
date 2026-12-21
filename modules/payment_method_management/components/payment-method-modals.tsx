"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Info, X } from "lucide-react";
import {
  formatRupiah,
  PLANNED_CHANNELS_PRD,
} from "../data/payment-method-catalog";
import type {
  PaymentMethod,
  RevalidationResult,
} from "../types/payment-method";

export function PlannedChannelsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pb18-planned-title"
        className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <Info className="h-5 w-5 text-[#0D9488]" strokeWidth={2} />
            <h3
              id="pb18-planned-title"
              className="font-heading text-lg font-bold text-[#0F172A]"
            >
              Rencana Kanal Pembayaran
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog rencana kanal"
            className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl text-[#475569] hover:bg-[#F1F5F9]"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <p className="mt-2 text-sm leading-relaxed text-[#475569]">
          Kanal berikut masih dalam rencana dan{" "}
          <strong className="font-semibold text-[#0F172A]">
            belum tersedia
          </strong>{" "}
          sebagai pilihan sampai integrasi provider, UAT, dan persetujuan live
          selesai.
        </p>

        <ul className="mt-4 divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] px-3 text-sm">
          {PLANNED_CHANNELS_PRD.map((channel) => (
            <li
              key={channel.code}
              className="flex items-center justify-between py-2.5"
            >
              <span className="font-medium text-[#0F172A]">{channel.name}</span>
              <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs text-[#475569]">
                Belum tersedia
              </span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-[#1E293B]"
        >
          Mengerti
        </button>
      </div>
    </div>
  );
}

export function RevalidationDialog({
  open,
  loading,
  method,
  result,
  onClose,
}: {
  open: boolean;
  loading: boolean;
  method: PaymentMethod | null;
  result: RevalidationResult | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open || loading) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, loading, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4"
      onClick={(event) => {
        if (!loading && event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pb18-reval-title"
        className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl"
      >
        {loading ? (
          <div className="py-5 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#E2E8F0] border-t-[#0D9488]" />
            <h3
              id="pb18-reval-title"
              className="mt-4 font-heading text-base font-bold text-[#0F172A]"
            >
              Memeriksa ulang metode pembayaran…
            </h3>
            <p className="mt-1 text-sm text-[#475569]">
              Layanan pembayaran memvalidasi ketersediaan dan konfigurasi terkini sebelum
              menerbitkan instruksi.
            </p>
          </div>
        ) : (
          result &&
          result.ok &&
          method && (
            <div>
              <h3
                id="pb18-reval-title"
                className="flex items-center gap-2 font-heading text-lg font-bold text-[#0F172A]"
              >
                <CheckCircle2
                  className="h-5 w-5 text-[#0D9488]"
                  strokeWidth={2}
                />
                Instruksi pembayaran siap
              </h3>
              <p className="mt-1 text-xs text-[#475569]">
                Diterbitkan oleh layanan pembayaran. Sistem katalog hanya
                menyediakan daftar dan kelayakan metode.
              </p>

              <div className="mt-4 space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-4 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-[#475569]">Metode</span>
                  <strong className="font-semibold text-[#0F172A]">
                    {method.displayName}
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#475569]">Biaya metode</span>
                  <strong className="font-semibold tabular-nums text-[#0F172A]">
                    {formatRupiah(result.feeAmount ?? 0)}
                  </strong>
                </div>
                <div className="flex justify-between gap-2 border-t border-[#E2E8F0] pt-2">
                  <span className="text-[#475569]">Total bayar</span>
                  <strong className="font-heading font-bold tabular-nums text-[#0F172A]">
                    {formatRupiah(result.totalAmount ?? 0)}
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#475569]">Referensi</span>
                  <code className="rounded bg-white px-1.5 py-0.5 text-xs font-semibold tabular-nums text-[#0F172A]">
                    {result.referenceCode}
                  </code>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#475569]">Masa berlaku</span>
                  <span className="font-medium text-[#0F172A]">
                    ± {result.expiryLabel}
                  </span>
                </div>
              </div>

              <div className="mt-3 rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-3 text-xs leading-relaxed text-[#92400E]">
                Akses berbayar akan aktif setelah pembayaran Anda terverifikasi.
              </div>

              <button
                type="button"
                onClick={onClose}
                className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-[#1E293B]"
              >
                Tutup
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );
}

export function ReasonModal({
  open,
  title,
  description,
  showEffectiveFrom = false,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description?: string;
  showEffectiveFrom?: boolean;
  onCancel: () => void;
  onConfirm: (reason: string, effectiveFrom: string | null) => void;
}) {
  const [reason, setReason] = useState("");
  const [effectiveFrom, setEffectiveFrom] = useState("");

  useEffect(() => {
    if (open) {
      setReason("");
      setEffectiveFrom("");
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  const canSubmit = reason.trim().length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pb18-reason-title"
        className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl"
      >
        <h3
          id="pb18-reason-title"
          className="font-heading text-lg font-bold text-[#0F172A]"
        >
          {title}
        </h3>
        {description && (
          <p className="mt-1 text-sm text-[#475569]">{description}</p>
        )}

        <label htmlFor="pm-modal-reason" className="mt-4 block text-sm font-medium text-[#0F172A]">
          Alasan perubahan (wajib, tercatat di audit)
          <textarea
            id="pm-modal-reason"
            name="reason"
            rows={3}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Contoh: Hasil UAT provider lolos dan bukti aktivasi telah diverifikasi."
            className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] px-3 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0D9488] focus:outline-none"
          />
        </label>

        {showEffectiveFrom && (
          <label htmlFor="pm-modal-effective-from" className="mt-3 block text-sm font-medium text-[#0F172A]">
            Waktu efektif (opsional)
            <input
              id="pm-modal-effective-from"
              name="effectiveFrom"
              type="datetime-local"
              value={effectiveFrom}
              onChange={(event) => setEffectiveFrom(event.target.value)}
              className="mt-1.5 min-h-12 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#0D9488] focus:outline-none"
            />
          </label>
        )}

        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() =>
              onConfirm(
                reason.trim(),
                effectiveFrom ? new Date(effectiveFrom).toISOString() : null,
              )
            }
            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0B7F75] disabled:cursor-not-allowed disabled:bg-[#CBD5E1]"
          >
            Konfirmasi
          </button>
        </div>
      </div>
    </div>
  );
}
