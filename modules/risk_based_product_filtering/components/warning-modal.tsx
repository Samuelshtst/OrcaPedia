"use client";

import { useEffect } from "react";
import { Info, X } from "lucide-react";
import type {
  FilterExplanationDTO,
  RiskWarningDetailDTO,
} from "../types/risk-filter";

interface WarningModalProps {
  open: boolean;
  productName: string | null;
  detail: RiskWarningDetailDTO | null;
  onClose: () => void;
}

export function WarningModal({
  open,
  productName,
  detail,
  onClose,
}: WarningModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !detail) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="warning-modal-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <Info
              className="h-5 w-5 shrink-0 text-[#0D9488]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <h3
              id="warning-modal-title"
              className="font-heading text-lg font-bold text-[#0F172A]"
            >
              Mengapa peringatan ini?
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-[#475569] hover:bg-[#F1F5F9]"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#0F172A]">
          Label risiko dari sumber untuk{" "}
          <strong>{productName ?? "produk ini"}</strong> adalah{" "}
          <strong>&ldquo;{detail.sourceLabelText}&rdquo;</strong> (skema{" "}
          {detail.sourceSchemeCode === "ORCA_RISK_SCHEME_V1"
        ? "Skema Risiko OrcaPedia"
        : detail.sourceSchemeCode}
      ), dipetakan ke tingkat{" "}
          <strong className="tabular-nums">
            {detail.mappedRank} dari {detail.maxRankScale}
          </strong>
          . Batas pembanding untuk profil{" "}
          <strong>{detail.profileCategoryLabel}</strong> adalah tingkat{" "}
          <strong className="tabular-nums">{detail.profileThresholdRank}</strong>{" "}
          (ruleset{" "}
          <span className="tabular-nums">
            {detail.ruleSetCode === "PRODUCT_FILTER_DEMO_V1"
        ? "Aturan Filter Profil Risiko"
        : detail.ruleSetCode}{" "}
      v{detail.ruleSetVersion}
          </span>
          ).
        </p>

        <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs leading-relaxed text-[#475569]">
          {detail.explanationNote}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
        >
          Mengerti
        </button>
      </div>
    </div>
  );
}

interface MethodologyModalProps {
  open: boolean;
  explanation: FilterExplanationDTO | null;
  onClose: () => void;
}

export function MethodologyModal({
  open,
  explanation,
  onClose,
}: MethodologyModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !explanation) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="methodology-modal-title"
        className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              id="methodology-modal-title"
              className="font-heading text-lg font-bold text-[#0F172A]"
            >
              {explanation.title}
            </h3>
            {explanation.ruleSetVersion && (
              <p className="mt-0.5 text-xs font-medium text-[#475569] tabular-nums">
                Versi ruleset: {explanation.ruleSetVersion}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-[#475569] hover:bg-[#F1F5F9]"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#334155]">
          {explanation.methodologySummary}
        </p>

        <div className="mt-4">
          <h4 className="font-heading text-sm font-bold text-[#0F172A]">
            Dasar penyaringan
          </h4>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-[#475569]">
            {explanation.criteriaNotes.map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
        </div>

        <div className="mt-4">
          <h4 className="font-heading text-sm font-bold text-[#0F172A]">
            Batasan penting
          </h4>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-[#475569]">
            {explanation.limitations.map((lim, idx) => (
              <li key={idx}>{lim}</li>
            ))}
          </ul>
        </div>

        <div className="mt-4 rounded-xl border border-[#F59E0B]/50 bg-[#F59E0B]/10 p-3 text-xs leading-relaxed text-[#78350F]">
          {explanation.disclaimer}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
        >
          Tutup
        </button>
      </div>
    </div>
  );
}
