"use client";

import { AlertTriangle, Info, RefreshCw, SearchX } from "lucide-react";
import type { ActiveRuleSetSummaryDTO } from "../types/risk-filter";
import { COMPLIANCE_DISCLAIMER_TEXT } from "../lib/explanation-registry";

export function CriteriaSummary({
  ruleSet,
  onOpenMethodology,
}: {
  ruleSet: ActiveRuleSetSummaryDTO;
  onOpenMethodology: () => void;
}) {
  return (
    <div className="rounded-2xl border border-[#0D9488]/30 bg-[#0D9488]/5 p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-heading font-bold text-[#0F172A] tabular-nums">
          Kriteria aktif · {ruleSet.ruleSetCode} v{ruleSet.versionNumber}{" "}
          <span className="font-normal text-[#475569]">(edukatif)</span>
        </p>
        <button
          type="button"
          onClick={onOpenMethodology}
          className="inline-flex min-h-[38px] items-center gap-1 text-xs font-semibold text-[#0F766E] underline underline-offset-2 hover:text-[#0D9488]"
        >
          <Info className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          <span>Pelajari metodologi</span>
        </button>
      </div>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-[#334155]">
        {ruleSet.publicCriteriaSummary.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
      <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#0F766E]">
        <Info className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>Ini filter edukatif, bukan rekomendasi investasi.</span>
      </p>
    </div>
  );
}

export function FallbackBanner({
  message,
  onRetry,
  onOpenMethodology,
}: {
  message: string;
  onRetry?: () => void;
  onOpenMethodology: () => void;
}) {
  return (
    <div className="rounded-2xl border border-[#F59E0B] bg-[#F59E0B]/10 p-4 text-sm">
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]"
          strokeWidth={2}
          aria-hidden="true"
        />
        <div className="flex-1">
          <p className="font-heading font-bold text-[#92400E]">
            Penyaringan personal sedang nonaktif
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#78350F]">{message}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#D97706]/40 bg-white px-3.5 text-xs font-semibold text-[#92400E] hover:bg-[#FFFBEB]"
              >
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Coba muat ulang</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenMethodology}
              className="inline-flex min-h-[42px] items-center gap-1.5 px-2 text-xs font-semibold text-[#92400E] underline underline-offset-2"
            >
              <span>Baca metodologi</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function FilterSkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2" aria-busy="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-56 animate-pulse rounded-2xl border border-[#E2E8F0] bg-[#E2E8F0]/60"
        />
      ))}
    </div>
  );
}

export function FilterEmptyState({
  personalActive,
  onReset,
  onDisablePersonal,
}: {
  personalActive: boolean;
  onReset: () => void;
  onDisablePersonal: () => void;
}) {
  return (
    <div className="dots mt-4 rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center">
      <SearchX
        className="mx-auto h-9 w-9 text-[#F59E0B]"
        strokeWidth={2}
        aria-hidden="true"
      />
      <h3 className="font-heading mt-3 text-base font-bold text-[#0F172A]">
        Belum ada produk dalam kriteria ini.
      </h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-[#475569]">
        Matikan filter personal atau ubah kategori dan kata kunci pencarian Anda.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        {personalActive && (
          <button
            type="button"
            onClick={onDisablePersonal}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0F766E]"
          >
            Tampilkan semua
          </button>
        )}
        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
        >
          Reset filter
        </button>
      </div>
    </div>
  );
}

export function FilterErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="mt-4 rounded-2xl border border-[#F59E0B]/60 bg-white p-8 text-center">
      <AlertTriangle
        className="mx-auto h-9 w-9 text-[#D97706]"
        strokeWidth={2}
        aria-hidden="true"
      />
      <h3 className="font-heading mt-3 text-base font-bold text-[#0F172A]">
        Data penyaringan belum dapat dimuat
      </h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-[#475569]">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 text-sm font-semibold text-white hover:bg-[#1E293B]"
      >
        <RefreshCw className="h-4 w-4" strokeWidth={2} />
        <span>Coba lagi</span>
      </button>
    </div>
  );
}

export function ComplianceNotice() {
  return (
    <div className="mt-8 flex items-start gap-3 rounded-2xl border border-[#F59E0B]/50 bg-white p-4 text-xs leading-relaxed text-[#475569]">
      <AlertTriangle
        className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]"
        strokeWidth={2}
        aria-hidden="true"
      />
      <p>
        <strong className="text-[#0F172A]">Hasil bersifat edukatif.</strong>{" "}
        {COMPLIANCE_DISCLAIMER_TEXT}
      </p>
    </div>
  );
}

export function ComplianceFooter() {
  return (
    <footer className="mt-10 bg-[#0F172A] text-[#CBD5E1]">
      <div className="mx-auto max-w-6xl px-4 py-8 text-xs leading-relaxed">
        <p className="font-heading font-semibold text-white">OrcaPedia</p>
        <p className="mt-2">
          OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana.
          OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek.
          Kinerja masa lalu tidak menjamin kinerja masa depan.
        </p>
      </div>
    </footer>
  );
}
