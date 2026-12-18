"use client";

import type {
  OrderStatus,
  PaymentAttemptStatus,
} from "../types/subscription-checkout";

const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; className: string }
> = {
  CREATED: {
    label: "Dibuat",
    className: "bg-slate-100 text-[#475569]",
  },
  AWAITING_PAYMENT: {
    label: "Menunggu Pembayaran",
    className: "bg-[#FEF3C7] text-[#92400E]",
  },
  PAYMENT_CONFIRMED: {
    label: "Pembayaran Terkonfirmasi",
    className: "bg-[#F0FDFA] text-[#0D9488] border border-[#0D9488]/25",
  },
  FULFILLMENT_PENDING: {
    label: "Aktivasi Diproses",
    className: "bg-[#FEF3C7] text-[#92400E]",
  },
  COMPLETED: {
    label: "Selesai",
    className: "bg-[#0D9488] text-white",
  },
  CANCELLED: {
    label: "Dibatalkan",
    className: "bg-slate-200 text-[#475569]",
  },
  EXPIRED: {
    label: "Kedaluwarsa",
    className: "bg-slate-200 text-[#475569]",
  },
  REVIEW_REQUIRED: {
    label: "Perlu Ditinjau",
    className: "bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/40",
  },
};

const PAYMENT_STATUS_META: Record<
  PaymentAttemptStatus,
  { label: string; className: string }
> = {
  NONE: {
    label: "—",
    className: "bg-slate-100 text-[#475569]",
  },
  Pending: {
    label: "Pending",
    className: "bg-[#FEF3C7] text-[#92400E]",
  },
  Success: {
    label: "Success",
    className: "bg-[#F0FDFA] text-[#0D9488] border border-[#0D9488]/25",
  },
  Failed: {
    label: "Failed",
    className: "bg-[#FEF3C7] text-[#92400E]",
  },
  Expired: {
    label: "Expired",
    className: "bg-slate-200 text-[#475569]",
  },
  Canceled: {
    label: "Canceled",
    className: "bg-slate-200 text-[#475569]",
  },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}

export function PaymentStatusBadge({
  status,
  prefix,
}: {
  status: PaymentAttemptStatus;
  prefix?: string;
}) {
  const meta = PAYMENT_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.className}`}
    >
      {prefix ? `${prefix}: ${meta.label}` : meta.label}
    </span>
  );
}

export function getOrderStatusLabel(status: OrderStatus): string {
  return ORDER_STATUS_META[status].label;
}
