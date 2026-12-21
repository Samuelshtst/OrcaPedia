"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import type { FfsResolvedDocumentDTO } from "../types/ffs-explorer";

function formatDateId(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function SourceDocumentModal({
  open,
  loading,
  resolved,
  errorMessage,
  pageNumber,
  componentLabel,
  onClose,
  onOpenNewTabToast,
}: {
  open: boolean;
  loading: boolean;
  resolved: FfsResolvedDocumentDTO | null;
  errorMessage: string | null;
  pageNumber: number;
  componentLabel: string;
  onClose: () => void;
  onOpenNewTabToast: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-end bg-[#0F172A]/60 sm:place-items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="source-doc-modal-title"
        className="max-h-[90vh] w-full overflow-auto rounded-t-2xl bg-white p-6 shadow-2xl sm:max-w-md sm:rounded-2xl"
      >
        {loading ? (
          <div className="animate-pulse space-y-3">
            <div className="h-6 w-1/2 rounded bg-[#E2E8F0]" />
            <div className="h-28 rounded-xl bg-[#E2E8F0]" />
          </div>
        ) : errorMessage || !resolved ? (
          <div>
            <h2
              id="source-doc-modal-title"
              className="font-heading text-lg font-bold text-[#0F172A]"
            >
              Dokumen tidak dapat dibuka
            </h2>
            <p className="mt-2 text-sm text-[#475569]">
              {errorMessage ??
                "Berkas sumber sedang tidak dapat diakses. Data pada snapshot ini tetap valid dan tidak berubah. Metadata sumber tetap tersedia di tab Sumber."}
            </p>
            <div className="mt-4">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0F172A] px-5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Mengerti
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between gap-3">
              <h2
                id="source-doc-modal-title"
                className="font-heading text-lg font-bold text-[#0F172A]"
              >
                Dokumen sumber
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                className="grid min-h-[48px] min-w-[48px] place-items-center rounded-xl text-[#475569] transition hover:bg-[#F9FAFB] hover:text-[#0F172A]"
              >
                <X strokeWidth={2} className="h-5 w-5" />
              </button>
            </div>

            {resolved.isDemoPreview ? (
              <p className="mt-3 rounded-lg bg-[#F59E0B]/15 py-1.5 text-center text-xs font-bold tracking-widest text-[#92400E]">
                PRATINJAU DOKUMEN FUND FACT SHEET
              </p>
            ) : null}

            <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-4">
              <p className="text-sm font-semibold text-[#0F172A]">
                {resolved.documentTitle}
              </p>
              <p className="tabular-nums mt-0.5 text-xs text-[#475569]">
                Data per {formatDateId(resolved.dataAsOf)}
              </p>
              <div className="mt-3 space-y-2" aria-hidden="true">
                {[90, 70, 80, 55, 85].map((w) => (
                  <div
                    key={w}
                    className="h-2.5 rounded bg-[#E2E8F0]"
                    style={{ width: `${w}%` }}
                  />
                ))}
              </div>
              <p className="tabular-nums mt-3 text-xs text-[#475569]">
                Halaman {pageNumber}: {componentLabel}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {resolved.resolvedUrl ? (
                <a
                  href={resolved.resolvedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-teal-700"
                >
                  Buka di tab baru
                </a>
              ) : (
                <p className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs leading-relaxed text-[#475569]">
                  Mode demo menampilkan pratinjau ringkasan dokumen di sini.
                  Seluruh metrik yang diekstrak dapat dilihat langsung pada
                  panel Explorer.
                </p>
              )}
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function OutOfScopeModal({
  featureName,
  onClose,
  onGoToAnalysis,
}: {
  featureName: string | null;
  onClose: () => void;
  onGoToAnalysis: () => void;
}) {
  useEffect(() => {
    if (!featureName) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [featureName, onClose]);

  if (!featureName) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-end bg-[#0F172A]/60 sm:place-items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="out-scope-modal-title"
        className="w-full rounded-t-2xl bg-white p-6 shadow-2xl sm:max-w-md sm:rounded-2xl"
      >
        <h2
          id="out-scope-modal-title"
          className="font-heading text-lg font-bold text-[#0F172A]"
        >
          {featureName} ada di Analisis FFS
        </h2>
        <p className="mt-2 text-sm text-[#475569]">
          FFS Explorer hanya menampilkan fakta dari dokumen. Perbandingan,
          risiko, dan performa dihitung di menu Analisis & Simulasi FFS dengan
          metodologi yang transparan. OrcaPedia tidak memberi rekomendasi beli,
          jual, atau tahan.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onGoToAnalysis}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-teal-700"
          >
            Buka Analisis FFS
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
