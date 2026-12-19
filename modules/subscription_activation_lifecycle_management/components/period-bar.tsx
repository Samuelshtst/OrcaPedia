"use client";

import { formatDateTimeWib, formatDateWib } from "../lib/calendar-month";
import type { SubscriptionPeriodDTO } from "../types/subscription-lifecycle";

/**
 * PeriodBar WF-20 §4:
 * Menampilkan penanda awal ● (termasuk) dan akhir ○ (tidak termasuk)
 * sesuai aturan start-inclusive / end-exclusive (starts_at <= now < ends_at).
 */
export function PeriodBar({
  period,
  isExpiringSoon,
  isExpired,
}: {
  period: SubscriptionPeriodDTO;
  isExpiringSoon?: boolean;
  isExpired?: boolean;
}) {
  const pct = Math.min(100, Math.max(0, isExpired ? 100 : period.progressPercent));
  const barColor = isExpired
    ? "bg-slate-400"
    : isExpiringSoon
      ? "bg-[#F59E0B]"
      : "bg-[#0D9488]";

  return (
    <div className="space-y-2.5 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[#0F172A]">
          Periode #{period.periodSequence} · 1 Bulan Kalender
        </span>
        <span
          className={`font-semibold tabular-nums ${
            isExpired
              ? "text-[#475569]"
              : isExpiringSoon
                ? "text-amber-700"
                : "text-[#0D9488]"
          }`}
        >
          {isExpired
            ? "Masa aktif telah berakhir"
            : `Sisa ${period.daysRemaining} hari`}
        </span>
      </div>

      {/* Visual bar dengan penanda ● (inklusif) dan ○ (eksklusif) */}
      <div className="relative flex items-center py-1">
        <span
          className={`z-10 h-3.5 w-3.5 shrink-0 rounded-full ${barColor}`}
          title="Mulai berlaku (termasuk)"
          aria-hidden="true"
        />
        <div className="relative mx-1 h-2 flex-1 overflow-hidden rounded-full bg-[#E2E8F0]">
          <div
            className={`h-full rounded-full transition-all ${barColor}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span
          className={`z-10 h-3.5 w-3.5 shrink-0 rounded-full border-2 bg-white ${
            isExpired
              ? "border-slate-400"
              : isExpiringSoon
                ? "border-[#F59E0B]"
                : "border-[#0D9488]"
          }`}
          title="Batas berakhir (tidak termasuk)"
          aria-hidden="true"
        />
      </div>

      <div className="flex flex-col justify-between gap-1 text-xs text-[#475569] sm:flex-row sm:items-center">
        <span className="tabular-nums">
          <strong className="font-semibold text-[#0F172A]">Mulai</strong>{" "}
          {formatDateWib(period.startsAt)}{" "}
          <span className="text-[11px] text-slate-500">(termasuk)</span>
        </span>
        <span className="tabular-nums sm:text-right">
          <strong className="font-semibold text-[#0F172A]">Berakhir</strong>{" "}
          {formatDateTimeWib(period.endsAt)}{" "}
          <span className="text-[11px] text-slate-500">(tidak termasuk)</span>
        </span>
      </div>
    </div>
  );
}
