"use client";

import { Search, X } from "lucide-react";
import type { MethodologyDetailDTO } from "../types/ffs-analysis";

interface MethodologyInspectorProps {
  detail: MethodologyDetailDTO | null;
  mobileOpen: boolean;
  onClose: () => void;
}

function InspectorBody({
  detail,
  onClose,
}: {
  detail: MethodologyDetailDTO | null;
  onClose?: () => void;
}) {
  if (!detail) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex items-center gap-2 text-[#0F172A]">
          <Search strokeWidth={2} className="h-4 w-4 text-[#0D9488]" />
          <h2 className="font-heading text-sm font-bold">
            Inspektur Metodologi
          </h2>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#475569]">
          Pilih kartu metrik atau jalankan simulasi untuk melihat asal angka:
          input, tanggal data, sumber, versi formula, dan fingerprint run.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-[#0F172A]">
          <Search strokeWidth={2} className="h-4 w-4 shrink-0 text-[#0D9488]" />
          <h2 className="font-heading text-sm font-bold">
            Inspektur Metodologi
          </h2>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup inspektur"
            className="grid min-h-[48px] min-w-[48px] -mr-2 -mt-2 place-items-center rounded-xl text-[#475569] hover:bg-slate-50 hover:text-[#0F172A]"
          >
            <X strokeWidth={2} className="h-4 w-4" />
          </button>
        )}
      </div>

      <p className="font-heading mt-3 text-base font-bold text-[#0F172A]">
        {detail.title}
      </p>

      <dl className="mt-3 divide-y divide-[#E2E8F0] text-xs">
        {detail.rows.map((row) => (
          <div
            key={row.label}
            className="flex items-start justify-between gap-3 py-2"
          >
            <dt className="text-[#475569]">{row.label}</dt>
            <dd className="tabular-nums text-right font-medium text-[#0F172A]">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#475569]">
          Rumus & Ketentuan ({detail.formulaVersion})
        </p>
        <p className="mt-1 text-xs leading-relaxed text-[#0F172A]">
          {detail.formulaDescription}
        </p>
      </div>
    </div>
  );
}

export function MethodologyInspector({
  detail,
  mobileOpen,
  onClose,
}: MethodologyInspectorProps) {
  return (
    <>
      {/* Desktop right pane */}
      <aside
        aria-label="Inspektur metodologi"
        className="hidden lg:sticky lg:top-24 lg:block"
      >
        <InspectorBody detail={detail} />
      </aside>

      {/* Mobile bottom sheet */}
      {mobileOpen && detail && (
        <div
          className="fixed inset-0 z-50 grid place-items-end bg-[#0F172A]/60 lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Inspektur metodologi"
            className="max-h-[85vh] w-full overflow-auto rounded-t-2xl bg-white p-1 shadow-2xl"
          >
            <InspectorBody detail={detail} onClose={onClose} />
          </div>
        </div>
      )}
    </>
  );
}
