"use client";

import { useEffect } from "react";
import {
  CircleAlert,
  FileText,
  Printer,
  Receipt,
  ShieldAlert,
  X,
} from "lucide-react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import {
  formatDateTime,
  formatRupiah,
  formatShortDate,
} from "../data/subscription-checkout";
import type { OrderRecord } from "../types/subscription-checkout";
import { OrderStatusBadge, PaymentStatusBadge } from "./order-status-badge";

interface OrderDetailDrawerProps {
  order: OrderRecord | null;
  onClose: () => void;
  onOpenInvoice: (order: OrderRecord, isReceipt: boolean) => void;
  onCreateNewOrder: () => void;
}

export function OrderDetailDrawer({
  order,
  onClose,
  onOpenInvoice,
  onCreateNewOrder,
}: OrderDetailDrawerProps) {
  useEffect(() => {
    if (!order) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  const canOpenReceipt =
    order.header.orderStatus === "COMPLETED" &&
    order.paymentSummary.paymentStatus === "Success";

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/50"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Detail order ${order.header.orderNumber}`}
        className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#475569]">Detail Order</p>
            <h2 className="font-heading text-lg font-bold tabular-nums text-[#0F172A]">
              {order.header.orderNumber}
            </h2>
            <p className="text-xs tabular-nums text-[#475569]">
              Invoice: {order.header.invoiceNumber}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail order"
            className="grid min-h-12 min-w-12 place-items-center rounded-xl text-[#475569] hover:bg-[#F9FAFB]"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.header.orderStatus} />
          <PaymentStatusBadge
            status={order.paymentSummary.paymentStatus}
            prefix="Bayar"
          />
          <span className="inline-flex items-center rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-semibold text-[#92400E]">
            {order.header.checkoutMode === "SIMULATED" ? "Simulasi" : "Live"}
          </span>
        </div>

        {order.displayNote && (
          <div className="mb-4 flex gap-2.5 rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-3 text-sm leading-relaxed text-[#92400E]">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
            <p>{order.displayNote}</p>
          </div>
        )}

        <div className="mb-5 rounded-2xl border border-[#E2E8F0] bg-[#F9FAFB] p-4 text-sm">
          <p className="font-semibold text-[#0F172A]">
            {order.item.itemNameSnapshot}
          </p>
          <p className="mt-0.5 text-xs text-[#475569]">
            {order.item.itemDescriptionSnapshot ?? order.item.accessScopeSnapshot} ·
            Qty {order.item.quantity} · {order.header.currencyCode}
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            Snapshot versi:{" "}
            <span className="font-medium text-[#0F172A]">
              {order.item.itemVersionSnapshot ?? "v1"}
            </span>{" "}
            · S&amp;K: {order.header.termsVersion}
          </p>
          <dl className="mt-3 space-y-1.5 border-t border-[#E2E8F0] pt-3 text-xs tabular-nums">
            <div className="flex justify-between">
              <dt className="text-[#475569]">Subtotal</dt>
              <dd>{formatRupiah(order.header.subtotalAmount)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#475569]">Diskon / Biaya / Pajak</dt>
              <dd>{formatRupiah(0)}</dd>
            </div>
            <div className="flex justify-between pt-1 text-sm font-bold text-[#0F172A]">
              <dt>Total (snapshot)</dt>
              <dd>{formatRupiah(order.header.totalAmount)}</dd>
            </div>
          </dl>
        </div>

        <h3 className="mb-2 font-heading text-sm font-bold text-[#0F172A]">
          Riwayat Status Order ({order.history.length})
        </h3>
        <ol className="mb-5 ml-2 space-y-3 border-l-2 border-[#E2E8F0] pl-4">
          {order.history.map((entry) => (
            <li key={entry.id} className="relative text-xs">
              <span className="absolute -left-[22px] top-1 h-2.5 w-2.5 rounded-full bg-[#0D9488]" />
              <div className="flex flex-wrap items-center gap-2">
                <OrderStatusBadge status={entry.toStatus} />
                <span className="tabular-nums text-[#475569]">
                  {formatDateTime(entry.createdAt)}
                </span>
              </div>
              {entry.note && (
                <p className="mt-1 leading-relaxed text-[#475569]">{entry.note}</p>
              )}
              <p className="mt-0.5 text-[11px] text-[#475569]/80">
                Aktor: {entry.actorType} · Kode: {entry.reasonCode}
              </p>
            </li>
          ))}
        </ol>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onOpenInvoice(order, false)}
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
          >
            <FileText className="h-4 w-4" strokeWidth={2} />
            Invoice
          </button>
          <button
            type="button"
            disabled={!canOpenReceipt}
            onClick={() => onOpenInvoice(order, true)}
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Receipt className="h-4 w-4" strokeWidth={2} />
            Receipt
          </button>
        </div>

        {(order.header.orderStatus === "EXPIRED" ||
          order.header.orderStatus === "CANCELLED") && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onCreateNewOrder();
            }}
            className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0B7F75]"
          >
            Buat Order Baru
          </button>
        )}

        {order.header.orderStatus === "COMPLETED" && (
          <p className="mt-3 text-xs leading-relaxed text-[#475569]">
            Order yang telah selesai tidak dapat dibatalkan dari halaman ini.
            Butuh bantuan? Hubungi Pusat Bantuan OrcaPedia.
          </p>
        )}
      </div>
    </div>
  );
}

interface InvoiceModalProps {
  order: OrderRecord | null;
  isReceipt: boolean;
  onClose: () => void;
}

export function InvoiceReceiptModal({
  order,
  isReceipt,
  onClose,
}: InvoiceModalProps) {
  useEffect(() => {
    if (!order) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[#0F172A]/60 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isReceipt ? "Receipt Pembayaran" : "Invoice Order"}
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-bold text-[#0F172A]">
            {isReceipt ? "Receipt Pembayaran" : "Invoice / Tagihan"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal dokumen"
            className="grid min-h-12 min-w-12 place-items-center rounded-xl text-[#475569] hover:bg-[#F9FAFB]"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <div
          id="pb17-printable-document"
          className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-5 text-sm"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
            <BrandLogo asLink={false} />
            {isPrototypeMode() && (
              <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-semibold text-[#92400E]">
                MODE DEMO / SIMULASI
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <p className="text-[#475569]">
                {isReceipt ? "Nomor Receipt / Order" : "Nomor Invoice"}
              </p>
              <p className="font-semibold tabular-nums text-[#0F172A]">
                {isReceipt
                  ? order.header.orderNumber
                  : order.header.invoiceNumber}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[#475569]">Tanggal Terbit</p>
              <p className="font-semibold tabular-nums text-[#0F172A]">
                {formatShortDate(order.header.invoiceIssuedAt)}
              </p>
            </div>
            <div>
              <p className="text-[#475569]">No. Order</p>
              <p className="font-medium tabular-nums text-[#0F172A]">
                {order.header.orderNumber}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[#475569]">
                {isReceipt ? "Metode Pembayaran" : "Batas Pembayaran"}
              </p>
              <p className="font-medium tabular-nums text-[#0F172A]">
                {isReceipt
                  ? order.paymentSummary.paymentMethodLabel ?? "Metode Pembayaran"
                  : formatDateTime(order.header.invoiceDueAt)}
              </p>
            </div>
          </div>

          <div className="border-y border-[#E2E8F0] py-3">
            <p className="font-semibold text-[#0F172A]">
              {order.item.itemNameSnapshot}
            </p>
            <p className="mt-0.5 text-xs text-[#475569]">
              {order.item.itemDescriptionSnapshot} · Versi{" "}
              {order.item.itemVersionSnapshot ?? "v1"}
            </p>
            <dl className="mt-3 space-y-1 text-xs tabular-nums">
              <div className="flex justify-between">
                <dt className="text-[#475569]">Subtotal (Qty 1)</dt>
                <dd>{formatRupiah(order.header.subtotalAmount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Diskon</dt>
                <dd>{formatRupiah(order.header.discountAmount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Biaya layanan</dt>
                <dd>{formatRupiah(order.header.feeAmount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Pajak</dt>
                <dd>{formatRupiah(order.header.taxAmount)}</dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 text-base font-bold text-[#0F172A]">
                <dt>Total ({order.header.currencyCode})</dt>
                <dd>{formatRupiah(order.header.totalAmount)}</dd>
              </div>
            </dl>
          </div>

          <div className="space-y-1 text-xs text-[#475569]">
            <p>
              Status Order: <strong>{order.header.orderStatus}</strong> · Status
              Pembayaran:{" "}
              <strong>{order.paymentSummary.paymentStatus}</strong>
            </p>
            {isReceipt && order.paymentSummary.paymentReference && (
              <p>
                Referensi Pembayaran:{" "}
                <span className="tabular-nums font-medium text-[#0F172A]">
                  {order.paymentSummary.paymentReference}
                </span>
              </p>
            )}
            <p className="pt-1 font-medium text-[#0F172A]">
              Dokumen ini bukan faktur pajak.
            </p>
            <p>
              Pembayaran ini hanya untuk layanan edukasi OrcaPedia, bukan
              pembelian unit penyertaan reksa dana.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
          >
            <Printer className="h-4 w-4" strokeWidth={2} />
            Cetak / Simpan PDF
          </button>
        </div>
      </div>
    </div>
  );
}

interface CancelOrderModalProps {
  open: boolean;
  onCancelClose: () => void;
  onConfirmCancel: () => void;
}

export function CancelOrderModal({
  open,
  onCancelClose,
  onConfirmCancel,
}: CancelOrderModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancelClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onCancelClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[#0F172A]/60 p-4"
      onClick={onCancelClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pb17-cancel-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2
          id="pb17-cancel-title"
          className="font-heading text-lg font-bold text-[#0F172A]"
        >
          Batalkan order ini?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#475569]">
          Order dibatalkan dan tidak ada tagihan yang berlaku. Jika Anda sudah
          membayar, jangan batalkan — hubungi bantuan OrcaPedia.
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancelClose}
            className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
          >
            Kembali
          </button>
          <button
            type="button"
            onClick={onConfirmCancel}
            className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
          >
            Ya, Batalkan
          </button>
        </div>
      </div>
    </div>
  );
}

interface SessionExpiredModalProps {
  open: boolean;
  onRelogin: () => void;
}

export function SessionExpiredModal({
  open,
  onRelogin,
}: SessionExpiredModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#0F172A]/60 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pb17-session-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <ShieldAlert
            className="mt-0.5 h-6 w-6 shrink-0 text-[#F59E0B]"
            strokeWidth={2}
          />
          <div>
            <h2
              id="pb17-session-title"
              className="font-heading text-lg font-bold text-[#0F172A]"
            >
              Sesi Anda berakhir
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
              Demi keamanan, silakan masuk kembali. Order belum dibuat dan
              pilihan Anda tersimpan.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRelogin}
          className="mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
        >
          Masuk kembali
        </button>
      </div>
    </div>
  );
}
