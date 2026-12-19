"use client";

import {
  BadgeCheck,
  CircleSlash,
  ClockAlert,
  Hourglass,
  WifiOff,
} from "lucide-react";
import type {
  ComparisonFeeFieldDTO,
  ComparisonMoneyFieldDTO,
  ComparisonPaymentMethodsFieldDTO,
  ComparisonProviderStatus,
  ComparisonSourceMetadataDTO,
} from "../types/comparison";

export const PROVIDER_STATUS_META: Record<
  ComparisonProviderStatus,
  {
    label: string;
    shortLabel: string;
    className: string;
    Icon: typeof BadgeCheck;
  }
> = {
  AVAILABLE: {
    label: "Tersedia · Terverifikasi",
    shortLabel: "Tersedia",
    className: "bg-[#0D9488]/10 text-[#0D9488] border border-transparent",
    Icon: BadgeCheck,
  },
  NOT_AVAILABLE: {
    label: "Tidak tersedia",
    shortLabel: "Tidak tersedia",
    className: "bg-[#E2E8F0] text-[#475569] border border-transparent",
    Icon: CircleSlash,
  },
  PENDING_VERIFICATION: {
    label: "Menunggu Verifikasi",
    shortLabel: "Menunggu Verifikasi",
    className: "bg-[#FEF3C7] text-[#92400E] border border-transparent",
    Icon: Hourglass,
  },
  OUTDATED_NEEDS_UPDATE: {
    label: "Kedaluwarsa — perlu pembaruan",
    shortLabel: "Kedaluwarsa",
    className:
      "bg-[#FEF3C7] text-[#92400E] border border-dashed border-[#F59E0B]",
    Icon: ClockAlert,
  },
  SERVICE_UNAVAILABLE: {
    label: "Data gagal dimuat",
    shortLabel: "Gagal dimuat",
    className: "bg-[#E2E8F0] text-[#475569] border border-dashed border-[#94A3B8]",
    Icon: WifiOff,
  },
};

export function ComparisonStatusBadge({
  status,
  compact = false,
}: {
  status: ComparisonProviderStatus;
  compact?: boolean;
}) {
  const meta = PROVIDER_STATUS_META[status];
  const Icon = meta.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${meta.className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
}

export function formatShortDateId(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatIdrValue(
  amount: number,
  currencyCode: string | null | undefined
): string {
  const prefix =
    !currencyCode || currencyCode === "IDR" ? "Rp" : `${currencyCode} `;
  return `${prefix}${amount.toLocaleString("id-ID", {
    maximumFractionDigits: 0,
  })}`;
}

export function MoneyFieldCell({ field }: { field: ComparisonMoneyFieldDTO }) {
  if (field.state === "AVAILABLE_VALUE" && field.amount !== null) {
    return (
      <div>
        <span className="font-semibold text-[#0F172A] tabular-nums">
          {formatIdrValue(field.amount, field.currencyCode)}
        </span>
      </div>
    );
  }
  if (field.state === "EXPLICIT_ZERO") {
    return (
      <div>
        <span className="font-semibold text-[#0F172A] tabular-nums">
          {formatIdrValue(0, field.currencyCode)}
        </span>
        <span className="mt-0.5 block text-[11px] text-[#64748B]">
          Dinyatakan eksplisit Rp0
        </span>
      </div>
    );
  }
  if (field.state === "OUTDATED" && field.amount !== null) {
    return (
      <div>
        <span className="text-[#92400E] line-through tabular-nums">
          {formatIdrValue(field.amount, field.currencyCode)}
        </span>
        <span className="mt-0.5 block text-[11px] font-medium text-[#92400E]">
          Kedaluwarsa — bukan data terkini
        </span>
      </div>
    );
  }
  if (field.state === "NOT_PROVIDED") {
    return (
      <span
        className="inline-flex rounded-md border border-dashed border-[#94A3B8] px-2 py-0.5 text-xs font-medium text-[#475569]"
        title="Sumber tidak mencantumkan nilai ini. Bukan Rp0."
      >
        Belum disediakan
      </span>
    );
  }
  if (field.state === "NOT_APPLICABLE") {
    return <span className="text-xs text-[#64748B]">Tidak berlaku</span>;
  }
  if (field.state === "PENDING_VERIFICATION") {
    return (
      <span className="text-xs font-medium text-[#92400E]">
        Menunggu Verifikasi
      </span>
    );
  }
  if (field.state === "CONFLICT_REVIEW") {
    return (
      <span className="text-xs font-medium text-[#92400E]">
        Data bertentangan (ditinjau)
      </span>
    );
  }
  return <span className="text-xs text-[#64748B]">Data gagal dimuat</span>;
}

function formatFeeNumber(fee: ComparisonFeeFieldDTO): string {
  if (fee.value === null) return "—";
  if (fee.unit === "PERCENT") {
    return `${fee.value.toLocaleString("id-ID", {
      maximumFractionDigits: 4,
    })}%`;
  }
  return formatIdrValue(fee.value, fee.currencyCode);
}

export function FeeFieldCell({ field }: { field: ComparisonFeeFieldDTO }) {
  if (field.state === "AVAILABLE_VALUE" || field.state === "EXPLICIT_ZERO") {
    return (
      <div>
        <span className="font-semibold text-[#0F172A] tabular-nums">
          {formatFeeNumber(field)}
        </span>
        {field.basis ? (
          <span className="mt-0.5 block text-[11px] text-[#475569]">
            {field.basis}
          </span>
        ) : null}
        {field.state === "EXPLICIT_ZERO" ? (
          <span className="mt-0.5 block text-[11px] text-[#0D9488]">
            Dinyatakan eksplisit nol oleh sumber
          </span>
        ) : null}
      </div>
    );
  }
  if (field.state === "OUTDATED" && field.value !== null) {
    return (
      <div>
        <span className="text-[#92400E] line-through tabular-nums">
          {formatFeeNumber(field)}
        </span>
        <span className="mt-0.5 block text-[11px] font-medium text-[#92400E]">
          Kedaluwarsa — bukan data terkini
        </span>
      </div>
    );
  }
  if (field.state === "NOT_PROVIDED") {
    return (
      <span
        className="inline-flex rounded-md border border-dashed border-[#94A3B8] px-2 py-0.5 text-xs font-medium text-[#475569]"
        title="Sumber tidak mencantumkan nilai ini. Bukan Rp0."
      >
        Belum disediakan
      </span>
    );
  }
  if (field.state === "NOT_APPLICABLE") {
    return <span className="text-xs text-[#64748B]">Tidak berlaku</span>;
  }
  if (field.state === "PENDING_VERIFICATION") {
    return (
      <span className="text-xs font-medium text-[#92400E]">
        Menunggu Verifikasi
      </span>
    );
  }
  if (field.state === "CONFLICT_REVIEW") {
    return (
      <span className="text-xs font-medium text-[#92400E]">
        Data bertentangan (ditinjau)
      </span>
    );
  }
  return <span className="text-xs text-[#64748B]">Data gagal dimuat</span>;
}

export function PaymentMethodsCell({
  field,
}: {
  field: ComparisonPaymentMethodsFieldDTO;
}) {
  if (field.state === "AVAILABLE_VALUE" && field.methods.length > 0) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {field.methods.map((m) => (
          <span
            key={m.code}
            className="rounded-md bg-[#F1F5F9] px-2 py-0.5 text-xs font-medium text-[#0F172A]"
          >
            {m.label}
          </span>
        ))}
      </div>
    );
  }
  if (field.state === "OUTDATED" && field.methods.length > 0) {
    return (
      <div>
        <div className="flex flex-wrap gap-1.5 opacity-75">
          {field.methods.map((m) => (
            <span
              key={m.code}
              className="rounded-md bg-[#FEF3C7] px-2 py-0.5 text-xs text-[#92400E] line-through"
            >
              {m.label}
            </span>
          ))}
        </div>
        <span className="mt-1 block text-[11px] font-medium text-[#92400E]">
          Kedaluwarsa
        </span>
      </div>
    );
  }
  if (field.state === "NOT_PROVIDED") {
    return (
      <span className="inline-flex rounded-md border border-dashed border-[#94A3B8] px-2 py-0.5 text-xs font-medium text-[#475569]">
        Belum disediakan
      </span>
    );
  }
  if (field.state === "NOT_APPLICABLE") {
    return <span className="text-xs text-[#64748B]">Tidak berlaku</span>;
  }
  if (field.state === "PENDING_VERIFICATION") {
    return (
      <span className="text-xs font-medium text-[#92400E]">
        Menunggu Verifikasi
      </span>
    );
  }
  return <span className="text-xs text-[#64748B]">Data gagal dimuat</span>;
}

export function SourceMetadataCell({
  meta,
  expanded,
}: {
  meta: ComparisonSourceMetadataDTO;
  expanded: boolean;
}) {
  const chipClass =
    meta.freshnessStatus === "FRESH"
      ? "bg-[#0D9488]/10 text-[#0D9488]"
      : meta.freshnessStatus === "SERVICE_UNAVAILABLE"
        ? "bg-[#E2E8F0] text-[#475569]"
        : "bg-[#FEF3C7] text-[#92400E]";

  return (
    <div className="space-y-1 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${chipClass}`}
        >
          {meta.freshnessStatus === "SERVICE_UNAVAILABLE"
            ? "Gagal dimuat"
            : meta.freshnessLabel}
        </span>
        <span className="text-[#475569] tabular-nums">
          Data per {formatShortDateId(meta.dataAsOf)}
        </span>
      </div>
      {expanded ? (
        <dl className="mt-1.5 space-y-0.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[11px] text-[#475569] tabular-nums">
          <div>
            <dt className="inline text-[#64748B]">Sumber: </dt>
            <dd className="inline font-medium text-[#0F172A]">
              {meta.sourceName ?? "Belum disediakan"}
            </dd>
          </div>
          {meta.sourceReference ? (
            <div>
              <dt className="inline text-[#64748B]">Ref: </dt>
              <dd className="inline">{meta.sourceReference}</dd>
            </div>
          ) : null}
          <div>
            <dt className="inline text-[#64748B]">Diambil: </dt>
            <dd className="inline">{formatShortDateId(meta.retrievedAt)}</dd>
          </div>
          <div>
            <dt className="inline text-[#64748B]">Diverifikasi: </dt>
            <dd className="inline">{formatShortDateId(meta.verifiedAt)}</dd>
          </div>
          <div>
            <dt className="inline text-[#64748B]">Berlaku s.d.: </dt>
            <dd className="inline">{formatShortDateId(meta.validUntil)}</dd>
          </div>
        </dl>
      ) : null}
    </div>
  );
}
