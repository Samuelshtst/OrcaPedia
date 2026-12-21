"use client";

import type { FfsLabSessionStatus } from "@prisma/client";
import { AlertTriangle, CheckCircle2, Clock, Lock } from "lucide-react";

const BADGE_STYLES = {
  amber: "bg-[#F59E0B]/15 text-[#92400E]",
  teal: "bg-[#0D9488]/10 text-[#115E59]",
  slate: "bg-slate-100 text-[#475569]",
} as const;

const SESSION_STATUS_META: Record<
  FfsLabSessionStatus,
  { label: string; tone: keyof typeof BADGE_STYLES }
> = {
  INITIALIZING: { label: "Menyiapkan", tone: "amber" },
  ACTIVE: { label: "Aktif", tone: "teal" },
  COMPLETED: { label: "Selesai", tone: "slate" },
  EXPIRED: { label: "Tidak aktif 30 mnt", tone: "slate" },
  FAILED: { label: "Gagal dimuat", tone: "amber" },
  REVOKED: { label: "Akses dicabut", tone: "amber" },
};

export function SessionStatusBadge({
  status,
}: {
  status: FfsLabSessionStatus;
}) {
  const meta = SESSION_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${BADGE_STYLES[meta.tone]}`}
    >
      {meta.label}
    </span>
  );
}

export function PackageChipBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-full bg-[#0D9488]/10 px-2.5 py-0.5 text-xs font-semibold text-[#115E59] whitespace-nowrap">
      {label}
    </span>
  );
}

const OUTCOME_MESSAGES: Record<
  string,
  {
    tone: "teal" | "amber";
    icon: "check" | "clock" | "alert" | "lock";
    title: string;
    body: string;
  }
> = {
  USER_CLOSED: {
    tone: "teal",
    icon: "check",
    title: "Sesi selesai",
    body: "Workspace ditutup. Kuota yang sudah terpakai tidak dikembalikan; sesi tercatat di riwayat.",
  },
  IDLE_TIMEOUT: {
    tone: "amber",
    icon: "clock",
    title: "Sesi berakhir: 30 menit tanpa aktivitas",
    body: "Mulai workspace baru untuk melanjutkan. Sesi baru menggunakan hitungan kuota baru.",
  },
  LOAD_FAILED: {
    tone: "amber",
    icon: "alert",
    title: "Workspace gagal disiapkan",
    body: "Kuota Anda tidak terpotong. Silakan coba lagi.",
  },
  QUOTA_EXHAUSTED: {
    tone: "amber",
    icon: "alert",
    title: "Kuota habis saat workspace siap",
    body: "Tidak ada potongan karena kuota sudah terpakai sesi lain.",
  },
  SUBSCRIPTION_EXPIRED: {
    tone: "amber",
    icon: "lock",
    title: "Akses dicabut: langganan berakhir",
    body: "Operasi workspace ditolak. Tidak ada masa tenggang pada FFS Lab.",
  },
  PLAN_UPGRADED: {
    tone: "teal",
    icon: "check",
    title: "Paket langganan diperbarui",
    body: "Paket Anda telah diperbarui. Silakan buka workspace baru untuk menikmati akses terbaru.",
  },
};

export function SessionOutcomeAlert({ reasonCode }: { reasonCode: string }) {
  const msg = OUTCOME_MESSAGES[reasonCode];
  if (!msg) return null;

  const isAmber = msg.tone === "amber";
  const Icon =
    msg.icon === "check"
      ? CheckCircle2
      : msg.icon === "clock"
        ? Clock
        : msg.icon === "lock"
          ? Lock
          : AlertTriangle;

  return (
    <div
      role={isAmber ? "alert" : "status"}
      className={`flex gap-3 rounded-2xl border p-4 ${
        isAmber
          ? "border-[#F59E0B]/40 bg-[#F59E0B]/10"
          : "border-[#0D9488]/30 bg-[#0D9488]/5"
      }`}
    >
      <Icon
        strokeWidth={2}
        className={`mt-0.5 h-5 w-5 shrink-0 ${
          isAmber ? "text-[#B45309]" : "text-[#0D9488]"
        }`}
      />
      <div className="text-sm">
        <p className="font-semibold text-[#0F172A]">{msg.title}</p>
        <p className="mt-0.5 text-[#475569]">{msg.body}</p>
      </div>
    </div>
  );
}
