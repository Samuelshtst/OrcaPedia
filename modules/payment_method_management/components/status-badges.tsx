"use client";

import { ShieldCheck } from "lucide-react";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import type { PaymentMethodLifecycleStatus } from "../types/payment-method";
import { formatRupiah } from "../data/payment-method-catalog";

export function StatusBadge({
  status,
}: {
  status: PaymentMethodLifecycleStatus;
}) {
  const styles: Record<PaymentMethodLifecycleStatus, string> = {
    ACTIVE: "bg-[#0D9488]/10 text-[#0D9488] border-[#0D9488]/25",
    MAINTENANCE: "bg-[#FFFBEB] text-[#B45309] border-[#F59E0B]/40",
    PENDING_APPROVAL: "bg-[#FFFBEB] text-[#B45309] border-[#F59E0B]/40",
    PLANNED: "bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]",
    INACTIVE: "bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]",
    RETIRED: "bg-[#F1F5F9] text-[#64748B] border-[#CBD5E1]",
  };

  const labels: Record<PaymentMethodLifecycleStatus, string> = {
    ACTIVE: "ACTIVE",
    MAINTENANCE: "MAINTENANCE",
    PENDING_APPROVAL: "PENDING APPROVAL",
    PLANNED: "PLANNED",
    INACTIVE: "INACTIVE",
    RETIRED: "RETIRED",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}

export function DemoBadge({ compact = false }: { compact?: boolean }) {
  if (!isPrototypeMode()) {
    return null;
  }
  return (
    <span
      className={`inline-flex items-center rounded bg-[#F59E0B] font-heading font-bold text-[#0F172A] ${
        compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-xs"
      }`}
    >
      {compact ? "DEMO" : "DEMO / SIMULASI"}
    </span>
  );
}

export function ManualRenewalBadge() {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-[#0D9488]/25 bg-[#F0FDFA] px-3 py-2.5 text-xs font-medium text-[#0D9488]">
      <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={2} />
      <span>Perpanjangan Manual — Tanpa Auto-Debit</span>
    </div>
  );
}

export function FeeDisclosure({
  userFeeAmount,
}: {
  userFeeAmount: number;
}) {
  if (userFeeAmount <= 0) {
    return (
      <span className="block text-sm font-medium text-[#0D9488]">
        Tanpa biaya tambahan
      </span>
    );
  }
  return (
    <span className="block text-sm font-medium tabular-nums text-[#0F172A]">
      +{formatRupiah(userFeeAmount)} biaya layanan, dibebankan kepada Anda
    </span>
  );
}
