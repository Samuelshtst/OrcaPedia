"use client";

import { useEffect } from "react";
import { ArrowRight, CalendarCheck, ShieldCheck, X } from "lucide-react";
import { formatRupiah } from "@/shared/lib/format";
import { formatDateTimeWib, formatDateWib } from "../lib/calendar-month";

/**
 * RenewModal WF-20 §4:
 * Ringkas paket, harga snapshot, periode baru (kalender bulan, bukan 30 hari tetap),
 * catatan "sisa masa aktif tidak hilang", dan CTA ke checkout PB-17.
 */
export function RenewModal({
  open,
  onClose,
  onProceedToCheckout,
  preview,
  isCreatingOrder,
}: {
  open: boolean;
  onClose: () => void;
  onProceedToCheckout: () => void;
  preview: {
    packageVersionId: string;
    packageName: string;
    priceAmount: number;
    nextStartsAt: string;
    nextEndsAt: string;
    preservesRemainingDays: boolean;
  } | null;
  isCreatingOrder: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || !preview) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="renew-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="renew-modal-title"
              className="font-heading text-xl font-bold text-[#0F172A]"
            >
              Perpanjang Paket {preview.packageName}
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Perpanjangan manual 1 bulan kalender tanpa auto-debit.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal perpanjangan"
            className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-[#475569] hover:bg-slate-100"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <div className="mt-5 space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-[#475569]">Paket</span>
            <span className="font-semibold text-[#0F172A]">
              {preview.packageName} (1 Bulan Kalender)
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#475569]">Harga Snapshot</span>
            <span className="font-heading text-base font-bold text-[#0F172A] tabular-nums">
              {formatRupiah(preview.priceAmount)}
            </span>
          </div>
          <div className="border-t border-[#E2E8F0] pt-3 text-xs text-[#475569]">
            <div className="flex items-start gap-2">
              <CalendarCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
                strokeWidth={2}
              />
              <div className="space-y-1 tabular-nums">
                <p>
                  <strong className="text-[#0F172A]">Estimasi mulai:</strong>{" "}
                  {formatDateWib(preview.nextStartsAt)} (termasuk)
                </p>
                <p>
                  <strong className="text-[#0F172A]">Estimasi berakhir:</strong>{" "}
                  {formatDateTimeWib(preview.nextEndsAt)} (tidak termasuk)
                </p>
              </div>
            </div>
          </div>
        </div>

        {preview.preservesRemainingDays && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs text-teal-900">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
              strokeWidth={2}
            />
            <p>
              Perpanjang sebelum berakhir: periode baru dimulai setelah periode
              ini selesai, sisa hari Anda tidak hilang.
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#475569] hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={isCreatingOrder}
            onClick={onProceedToCheckout}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
          >
            {isCreatingOrder
              ? "Menyiapkan pesanan..."
              : "Lanjutkan ke Checkout"}
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      </div>
    </div>
  );
}
