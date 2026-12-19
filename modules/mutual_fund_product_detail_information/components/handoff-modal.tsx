"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ExternalLink, FileCheck2, X } from "lucide-react";
import type {
  DetailAperdItemDTO,
  ResolvedProductDocumentDTO,
} from "../types/product-detail";
import { formatDetailDate } from "./detail-badges";

export function AperdHandoffModal({
  productName,
  aperd,
  onClose,
  onConfirm,
}: {
  productName: string;
  aperd: DetailAperdItemDTO | null;
  onClose: () => void;
  onConfirm: (aperd: DetailAperdItemDTO) => void;
}) {
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    setAccepted(false);
  }, [aperd]);

  useEffect(() => {
    if (!aperd) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [aperd, onClose]);

  if (!aperd) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="handoff-modal-title"
        className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <h3
            id="handoff-modal-title"
            className="font-heading text-lg font-bold text-[#0F172A]"
          >
            Lanjut ke {aperd.aperdName}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-[#475569] hover:bg-[#F1F5F9]"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <dl className="mt-3 space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-[#475569]">Produk</dt>
            <dd className="text-right font-semibold text-[#0F172A]">
              {productName}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[#475569]">APERD tujuan</dt>
            <dd className="text-right font-semibold text-[#0F172A]">
              {aperd.aperdName}
            </dd>
          </div>
          {aperd.minimumPurchaseLabel ? (
            <div className="flex justify-between gap-3">
              <dt className="text-[#475569]">Minimum pembelian</dt>
              <dd className="text-right font-medium text-[#0F172A] tabular-nums">
                {aperd.minimumPurchaseLabel}
              </dd>
            </div>
          ) : null}
        </dl>

        <p className="mt-3 text-sm leading-relaxed text-[#475569]">
          Anda akan menuju <strong>{aperd.aperdName}</strong>. Pembukaan
          rekening (KYC) dan pembelian reksa dana terjadi sepenuhnya di sistem
          APERD, bukan di OrcaPedia. OrcaPedia tidak menerima atau menyimpan
          dana Anda.
        </p>

        <label className="mt-3 flex min-h-[48px] cursor-pointer items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3 text-sm text-[#0F172A]">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[#0D9488]"
          />
          <span>Saya paham dan setuju melanjutkan ke APERD.</span>
        </label>

        <div className="mt-4 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={!accepted}
            onClick={() => onConfirm(aperd)}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0F766E] disabled:cursor-not-allowed disabled:bg-[#CBD5E1] disabled:text-[#475569]"
          >
            Lanjutkan
          </button>
        </div>
      </div>
    </div>
  );
}

export function DocumentPreviewModal({
  open,
  loading,
  error,
  resolved,
  onClose,
}: {
  open: boolean;
  loading: boolean;
  error: string | null;
  resolved: ResolvedProductDocumentDTO | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="doc-modal-title"
        className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <h3
            id="doc-modal-title"
            className="font-heading text-lg font-bold text-[#0F172A]"
          >
            Resolver Dokumen FFS
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-[#475569] hover:bg-[#F1F5F9]"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        {loading ? (
          <div className="space-y-3 py-4">
            <div className="h-5 w-3/4 animate-pulse rounded bg-[#E2E8F0]" />
            <div className="h-16 animate-pulse rounded-xl bg-[#F1F5F9]" />
          </div>
        ) : error ? (
          <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/60 bg-[#F59E0B]/10 p-3.5 text-sm text-[#0F172A]">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>{error}</span>
          </div>
        ) : resolved ? (
          <div className="mt-3 space-y-3 text-sm">
            <div className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <FileCheck2
                className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="font-semibold text-[#0F172A]">{resolved.title}</p>
                <p className="mt-0.5 text-xs text-[#475569]">
                  Sumber: {resolved.sourceName} · Berlaku s.d.{" "}
                  <span className="tabular-nums">
                    {formatDetailDate(resolved.expiresAt)}
                  </span>{" "}
                  ({Math.round(resolved.ttlSeconds / 60)} menit)
                </p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[#475569]">
              {resolved.notice}
            </p>
            <a
              href={resolved.resolvedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0F766E]"
            >
              Buka Dokumen Sumber
              <ExternalLink
                className="h-4 w-4"
                strokeWidth={2}
                aria-hidden="true"
              />
            </a>
          </div>
        ) : null}

        <button
          type="button"
          onClick={onClose}
          className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
        >
          Tutup
        </button>
      </div>
    </div>
  );
}
