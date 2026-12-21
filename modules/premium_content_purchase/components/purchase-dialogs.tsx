"use client";

import Link from "next/link";
import { useEffect } from "react";
import {
  ArrowRight,
  Check,
  CircleAlert,
  Clock3,
  Info,
  Layers,
  Library,
  ShieldCheck,
  X,
} from "lucide-react";
import type { AdvancedLearningUnit } from "@/modules/advanced_learning/types/advanced-learning";
import { formatRupiah } from "../data/premium-content-purchase";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import type {
  CreatePurchaseIntentPayload,
  ReadPurchaseOfferResponse,
  UserLearningUnitPurchase,
} from "../types/premium-content-purchase";

export type PurchaseDialogState =
  | null
  | { kind: "confirm"; offer: ReadPurchaseOfferResponse }
  | {
      kind: "price-changed";
      previousPrice: number;
      newOffer: ReadPurchaseOfferResponse;
    }
  | {
      kind: "checkout-handoff";
      intent: CreatePurchaseIntentPayload;
      offer: ReadPurchaseOfferResponse;
      orderId: string;
      orderItemId: string;
    }
  | { kind: "verifying"; orderId: string }
  | {
      kind: "success";
      purchase: UserLearningUnitPurchase;
      idempotentReplay: boolean;
      replayNotice?: string;
    }
  | {
      kind: "failed";
      reasonLabel: string;
      offer: ReadPurchaseOfferResponse;
    }
  | {
      kind: "plus-credit-confirm";
      creditsRemaining: number;
    };

type PurchaseDialogsProps = {
  dialog: PurchaseDialogState;
  unit: AdvancedLearningUnit;
  onClose: () => void;
  onProceedToCheckout: (offer: ReadPurchaseOfferResponse) => void;
  onSimulateVerifySuccess: (
    orderId: string,
    orderItemId: string,
    offer: ReadPurchaseOfferResponse,
  ) => void;
  onSimulatePending: (
    orderId: string,
    orderItemId: string,
    offer: ReadPurchaseOfferResponse,
  ) => void;
  onSimulateFailure: (reasonLabel: string, offer: ReadPurchaseOfferResponse) => void;
  onReplayDuplicateEvent: (purchase: UserLearningUnitPurchase) => void;
  onConfirmPlusCredit: () => void;
};

export function PurchaseDialogs({
  dialog,
  unit,
  onClose,
  onProceedToCheckout,
  onSimulateVerifySuccess,
  onSimulatePending,
  onSimulateFailure,
  onReplayDuplicateEvent,
  onConfirmPlusCredit,
}: PurchaseDialogsProps) {
  useEffect(() => {
    if (!dialog) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && dialog.kind !== "verifying") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dialog, onClose]);

  if (!dialog) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/60 p-0 sm:items-center sm:p-4"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && dialog.kind !== "verifying") {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pb16-dialog-title"
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-[#E2E8F0] bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6"
      >
        {/* 1. Confirm Purchase Dialog (WF-16 C6) */}
        {dialog.kind === "confirm" && (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#0D9488]">
                  Konfirmasi pembelian
                </p>
                <h2
                  id="pb16-dialog-title"
                  className="mt-1 font-heading text-xl font-bold text-[#0F172A]"
                >
                  {unit.title}
                </h2>
                <p className="mt-0.5 text-xs text-[#475569]">Level 3 · {unit.code}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup dialog"
                className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl text-[#475569] hover:bg-[#F9FAFB]"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>

            <dl className="mt-4 divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] px-4 text-sm">
              <div className="flex justify-between gap-3 py-3">
                <dt className="text-[#475569]">Isi</dt>
                <dd className="text-right font-semibold text-[#0F172A]">
                  1 learning unit ({unit.hasVideo ? "artikel + video" : "artikel"})
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-3">
                <dt className="text-[#475569]">Jenis</dt>
                <dd className="text-right font-semibold text-[#0F172A]">
                  Pembelian satuan, sekali bayar
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-3">
                <dt className="text-[#475569]">Penawaran</dt>
                <dd className="text-right font-semibold text-[#0F172A]">
                  v{dialog.offer.offerVersionNumber}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-3">
                <dt className="font-semibold text-[#0F172A]">Total</dt>
                <dd className="font-heading text-lg font-bold tabular-nums text-[#0D9488]">
                  {formatRupiah(dialog.offer.priceAmount ?? 5000)} IDR
                </dd>
              </div>
            </dl>

            <ul className="mt-4 space-y-2 text-xs leading-5 text-[#475569]">
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" strokeWidth={2} />
                <span>Akses penuh unit ini, termasuk versi terbaru unit yang sama.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" strokeWidth={2} />
                <span>Tetap di My Library walau langganan berakhir. Tanpa perpanjangan otomatis.</span>
              </li>
            </ul>

            <div
              role="note"
              className="mt-4 flex gap-2 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3 text-xs leading-5 text-[#475569]"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" strokeWidth={2} />
              <p>
                Ini pembayaran layanan edukasi OrcaPedia. Bukan pembelian unit penyertaan reksa dana. OrcaPedia tidak menerima dana investasi.
              </p>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold text-[#475569] hover:bg-[#F9FAFB]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => onProceedToCheckout(dialog.offer)}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
              >
                Lanjut ke checkout
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
          </>
        )}

        {/* 2. Price Changed Notice (WF-16 C7 / AF-07) */}
        {dialog.kind === "price-changed" && (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <CircleAlert className="mt-1 h-5 w-5 shrink-0 text-[#92400E]" strokeWidth={2} />
                <div>
                  <h2
                    id="pb16-dialog-title"
                    className="font-heading text-xl font-bold text-[#0F172A]"
                  >
                    Harga penawaran diperbarui
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-[#475569]">
                    Harga penawaran berubah dari{" "}
                    <span className="tabular-nums font-semibold line-through">
                      {formatRupiah(dialog.previousPrice)}
                    </span>{" "}
                    menjadi{" "}
                    <span className="tabular-nums font-semibold text-[#0F172A]">
                      {formatRupiah(dialog.newOffer.priceAmount ?? 6000)}
                    </span>{" "}
                    (v{dialog.newOffer.offerVersionNumber}). Kami tidak menagih harga lama. Periksa lagi sebelum lanjut.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup dialog"
                className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl text-[#475569] hover:bg-[#F9FAFB]"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#475569]">Harga baru (v{dialog.newOffer.offerVersionNumber})</span>
                <span className="font-heading text-lg font-bold tabular-nums text-[#0F172A]">
                  {formatRupiah(dialog.newOffer.priceAmount ?? 6000)} IDR
                </span>
              </div>
              <p className="mt-1 text-xs text-[#92400E]">
                Versi penawaran lama tidak lagi berlaku. Konfirmasi ulang diperlukan sebelum melanjutkan ke halaman checkout.
              </p>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold text-[#475569] hover:bg-[#F9FAFB]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => onProceedToCheckout(dialog.newOffer)}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
              >
                Setuju & lanjut ke checkout
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
          </>
        )}

        {/* 3. Checkout Handoff Stub (WF-16 C8 — PB-17 / PB-18 / PB-19 boundary) */}
        {dialog.kind === "checkout-handoff" && (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#0D9488]">
                  Lanjutkan ke Checkout
                </p>
                <h2
                  id="pb16-dialog-title"
                  className="mt-1 font-heading text-xl font-bold text-[#0F172A]"
                >
                  Menunggu verifikasi pembayaran
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup dialog"
                className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl text-[#475569] hover:bg-[#F9FAFB]"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>

            <p className="mt-2 text-sm leading-6 text-[#475569]">
              Pembayaran diproses di langkah checkout. Akses penuh aktif setelah pembayaran terverifikasi server (bukan dari klaim browser).
            </p>

            <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3 text-xs text-[#475569]">
              <p className="font-semibold text-[#0F172A]">Ringkasan Pembelian Satuan</p>
              <dl className="mt-2 space-y-1">
                <div className="flex justify-between gap-2">
                  <dt>Order ref</dt>
                  <dd className="tabular-nums font-semibold text-[#0F172A]">{dialog.orderId}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>Offer version</dt>
                  <dd className="tabular-nums font-semibold text-[#0F172A]">
                    {dialog.intent.purchaseOfferVersionId}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>Nominal server</dt>
                  <dd className="tabular-nums font-semibold text-[#0F172A]">
                    {formatRupiah(dialog.offer.priceAmount ?? 5000)} IDR
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>Idempotency key</dt>
                  <dd className="truncate font-mono text-[11px] text-[#0F172A]">
                    {dialog.intent.idempotencyKey}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-4 space-y-2">
              {isPrototypeMode() ? (
                <>
                  <p className="text-xs font-semibold text-[#0F172A]">
                    Konfirmasi hasil pembayaran:
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      onSimulateVerifySuccess(
                        dialog.orderId,
                        dialog.orderItemId,
                        dialog.offer,
                      )
                    }
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0B7F75]"
                  >
                    <ShieldCheck className="h-4 w-4" strokeWidth={2} />
                    Simulasi Pembayaran Terverifikasi Sukses
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSimulatePending(dialog.orderId, dialog.orderItemId, dialog.offer)
                    }
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#F59E0B] bg-[#FFFBEB] px-4 text-sm font-semibold text-[#92400E] hover:bg-[#FEF3C7]"
                  >
                    <Clock3 className="h-4 w-4" strokeWidth={2} />
                    Simulasi Status Pending
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSimulateFailure("Gagal / Kedaluwarsa / Dibatalkan", dialog.offer)
                    }
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#475569] hover:bg-[#F9FAFB]"
                  >
                    Simulasi Gagal / Kedaluwarsa / Batal
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    onSimulateVerifySuccess(
                      dialog.orderId,
                      dialog.orderItemId,
                      dialog.offer,
                    )
                  }
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0F766E]"
                >
                  <ShieldCheck className="h-4 w-4" strokeWidth={2} />
                  Saya Sudah Bayar · Konfirmasi Pembayaran
                </button>
              )}
              <Link
                href="/checkout"
                onClick={() => {
                  try {
                    window.sessionStorage.setItem(
                      "orcapedia-demo-content-handoff",
                      JSON.stringify({
                        learningUnitId: unit.id,
                        purchaseOfferVersionId:
                          dialog.intent.purchaseOfferVersionId,
                        unitTitle: unit.title,
                        priceAmount: dialog.offer.priceAmount ?? 5000,
                      }),
                    );
                  } catch {
                    // ignore storage error
                  }
                }}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#0D9488] bg-[#F0FDFA] px-4 text-sm font-semibold text-[#0D9488] hover:bg-[#CCFBF1]"
              >
                Lanjutkan di Halaman Checkout
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </Link>
            </div>
          </>
        )}

        {/* 4. Verify Skeleton (WF-16 C9 — skeleton, not empty spinner) */}
        {dialog.kind === "verifying" && (
          <div aria-busy="true" aria-live="polite" className="py-2">
            <h2
              id="pb16-dialog-title"
              className="font-heading text-lg font-bold text-[#0F172A]"
            >
              Memverifikasi pembayaran…
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Mencocokkan referensi order {dialog.orderId}, nominal, mata uang, dan status verifikasi pembayaran.
            </p>
            <div className="mt-5 space-y-3" aria-hidden="true">
              <div className="h-4 w-3/4 animate-pulse rounded-lg bg-[#E2E8F0]" />
              <div className="h-12 w-full animate-pulse rounded-xl bg-[#E2E8F0]" />
              <div className="h-4 w-1/2 animate-pulse rounded-lg bg-[#E2E8F0]" />
            </div>
          </div>
        )}

        {/* 5. Verified Success (WF-16 AC-27 + AF-14 Idempotency test) */}
        {dialog.kind === "success" && (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#0D9488]/10 text-[#0D9488]">
                <Check className="h-6 w-6" strokeWidth={2} />
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup dialog"
                className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl text-[#475569] hover:bg-[#F9FAFB]"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>
            <h2
              id="pb16-dialog-title"
              className="mt-3 font-heading text-xl font-bold text-[#0F172A]"
            >
              Pembelian berhasil
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-[#475569]">
              Pembelian berhasil. Unit ini sudah ada di My Library dan akses penuh Anda telah aktif.
            </p>

            <dl className="mt-4 space-y-1.5 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3 text-xs text-[#475569]">
              <div className="flex justify-between gap-2">
                <dt>Referensi order</dt>
                <dd className="tabular-nums font-semibold text-[#0F172A]">
                  {dialog.purchase.sourceOrderId}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Status kepemilikan</dt>
                <dd className="font-semibold text-[#0D9488]">Aktif (My Library)</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Total terverifikasi</dt>
                <dd className="tabular-nums font-semibold text-[#0F172A]">
                  {formatRupiah(dialog.purchase.priceAmountSnapshot)} IDR
                </dd>
              </div>
            </dl>

            {dialog.replayNotice && (
              <div
                role="status"
                className="mt-3 rounded-xl border border-[#0D9488]/30 bg-[#0D9488]/5 p-3 text-xs leading-5 text-[#0F172A]"
              >
                {dialog.replayNotice}
              </div>
            )}

            <div className="mt-5 flex flex-col gap-2">
              <Link
                href="/my-library"
                onClick={onClose}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0B7F75]"
              >
                <Library className="h-4 w-4" strokeWidth={2} />
                Buka My Library
              </Link>
              {isPrototypeMode() && (
                <button
                  type="button"
                  onClick={() => onReplayDuplicateEvent(dialog.purchase)}
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-[#E2E8F0] px-4 text-xs font-semibold text-[#475569] hover:bg-[#F9FAFB]"
                >
                  Uji duplicate payment event (idempotency AF-14)
                </button>
              )}
            </div>
          </>
        )}

        {/* 6. Failed / Expired / Canceled (WF-16 AC-25 / EF-02) */}
        {dialog.kind === "failed" && (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <CircleAlert className="mt-1 h-5 w-5 shrink-0 text-[#92400E]" strokeWidth={2} />
                <div>
                  <h2
                    id="pb16-dialog-title"
                    className="font-heading text-xl font-bold text-[#0F172A]"
                  >
                    Pembayaran tidak berhasil
                  </h2>
                  <p className="mt-1 text-xs font-semibold text-[#92400E]">
                    Status simulasi: {dialog.reasonLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup dialog"
                className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl text-[#475569] hover:bg-[#F9FAFB]"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>
            <p className="mt-3 text-sm leading-6 text-[#475569]">
              Pembayaran tidak berhasil. Akses penuh tidak diaktifkan. Anda dapat mencoba lagi.
            </p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold text-[#475569] hover:bg-[#F9FAFB]"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => onProceedToCheckout(dialog.offer)}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
              >
                Coba lagi
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
          </>
        )}

        {/* 7. Plus Credit Confirm (WF-16 C10 / AF-04) */}
        {dialog.kind === "plus-credit-confirm" && (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Layers className="mt-1 h-5 w-5 shrink-0 text-[#0D9488]" strokeWidth={2} />
                <div>
                  <h2
                    id="pb16-dialog-title"
                    className="font-heading text-xl font-bold text-[#0F172A]"
                  >
                    Pakai 1 dari 3 kredit Level 3?
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-[#475569]">
                    Sisa kredit setelah ini:{" "}
                    <span className="tabular-nums font-semibold text-[#0F172A]">
                      {Math.max(0, dialog.creditsRemaining - 1)}
                    </span>
                    .
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup dialog"
                className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl text-[#475569] hover:bg-[#F9FAFB]"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3 text-xs leading-5 text-[#475569]">
              Redeem kredit ditangani oleh layanan langganan Anda. Akses ini bersifat{" "}
              <strong className="text-[#0F172A]">subscription-derived</strong>, bukan pembelian satuan permanen dan tidak muncul di My Library.
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold text-[#475569] hover:bg-[#F9FAFB]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={onConfirmPlusCredit}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
              >
                Ya, gunakan 1 kredit
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
