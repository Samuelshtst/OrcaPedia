"use client";

import { BadgeCheck, BookOpen, ReceiptText, ShieldCheck } from "lucide-react";
import { formatRupiah } from "../data/subscription-checkout";
import type {
  CheckoutOfferScenario,
  OrderRecord,
} from "../types/subscription-checkout";

interface OrderSummarySidebarProps {
  offer: CheckoutOfferScenario;
  activeOrder: OrderRecord | null;
}

export function OrderSummarySidebar({
  offer,
  activeOrder,
}: OrderSummarySidebarProps) {
  const displayName = activeOrder
    ? activeOrder.item.itemNameSnapshot
    : offer.name;
  const displaySubtotal = activeOrder
    ? activeOrder.header.subtotalAmount
    : offer.priceAmount;
  const displayDiscount = activeOrder ? activeOrder.header.discountAmount : 0;
  const displayFee = activeOrder ? activeOrder.header.feeAmount : 0;
  const displayTax = activeOrder ? activeOrder.header.taxAmount : 0;
  const displayTotal = activeOrder
    ? activeOrder.header.totalAmount
    : offer.priceAmount;
  const displayVersion = activeOrder
    ? activeOrder.item.itemVersionSnapshot
    : offer.versionLabel;
  const isSubscription = activeOrder
    ? activeOrder.header.orderType === "SUBSCRIPTION"
    : offer.orderType === "SUBSCRIPTION";

  return (
    <aside
      aria-label="Ringkasan order"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-5 lg:sticky lg:top-24"
    >
      <h2 className="mb-3 flex items-center gap-2 font-heading text-base font-bold text-[#0F172A]">
        <ReceiptText className="h-5 w-5 text-[#0D9488]" strokeWidth={2} />
        Ringkasan Order
      </h2>

      <div className="mb-4 flex gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#F0FDFA] text-[#0D9488]">
          {isSubscription ? (
            <BadgeCheck className="h-5 w-5" strokeWidth={2} />
          ) : (
            <BookOpen className="h-5 w-5" strokeWidth={2} />
          )}
        </div>
        <div className="min-w-0">
          <p className="font-semibold leading-snug text-[#0F172A]">
            {displayName}
          </p>
          <p className="mt-0.5 text-xs text-[#475569]">
            {isSubscription ? "Langganan" : "Konten satuan"} ·{" "}
            {offer.periodLabel} · Qty 1
          </p>
        </div>
      </div>

      <dl className="space-y-2 text-sm tabular-nums">
        <div className="flex justify-between gap-2">
          <dt className="text-[#475569]">Subtotal (1 item)</dt>
          <dd className="font-medium text-[#0F172A]">
            {formatRupiah(displaySubtotal)}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-[#475569]">Diskon</dt>
          <dd className="font-medium text-[#0F172A]">
            {formatRupiah(displayDiscount)}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-[#475569]">Biaya layanan</dt>
          <dd className="font-medium text-[#0F172A]">
            {formatRupiah(displayFee)}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-[#475569]">Pajak</dt>
          <dd className="font-medium text-[#0F172A]">
            {formatRupiah(displayTax)}
          </dd>
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-[#E2E8F0] pt-3">
          <dt className="font-semibold text-[#0F172A]">Total tagihan</dt>
          <dd className="font-heading text-2xl font-bold text-[#0F172A]">
            {formatRupiah(displayTotal)}
          </dd>
        </div>
      </dl>

      {activeOrder ? (
        <div className="mt-4 space-y-1 border-t border-[#E2E8F0] pt-4 text-xs text-[#475569]">
          <p>
            No. Order{" "}
            <strong className="tabular-nums text-[#0F172A]">
              {activeOrder.header.orderNumber}
            </strong>
          </p>
          <p>
            Invoice{" "}
            <strong className="tabular-nums text-[#0F172A]">
              {activeOrder.header.invoiceNumber}
            </strong>
          </p>
          <p>
            Harga &amp; syarat terkunci (snapshot) sesuai versi{" "}
            <span className="tabular-nums font-medium text-[#0F172A]">
              {displayVersion ?? "v1"}
            </span>
            .
          </p>
        </div>
      ) : (
        <p className="mt-4 text-xs leading-relaxed text-[#475569]">
          Harga dihitung ulang server dari katalog resmi PB-15/PB-16. Mata uang
          IDR.
        </p>
      )}

      <div className="mt-4 flex gap-2 rounded-xl bg-[#F0FDFA] p-3 text-xs leading-relaxed text-[#0D9488]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
        <span>
          OrcaPedia tidak menyimpan data kartu, PIN, atau kata sandi bank Anda.
        </span>
      </div>
    </aside>
  );
}
