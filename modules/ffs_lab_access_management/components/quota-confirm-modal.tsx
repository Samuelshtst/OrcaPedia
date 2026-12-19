"use client";

import { useEffect, useRef } from "react";
import { Check } from "lucide-react";

interface QuotaConfirmModalProps {
  open: boolean;
  limitValue: number;
  sessionsRemaining: number;
  productName: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function QuotaConfirmModal({
  open,
  limitValue,
  sessionsRemaining,
  productName,
  onCancel,
  onConfirm,
}: QuotaConfirmModalProps) {
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    cancelBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-end bg-[#0F172A]/60 sm:place-items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quota-confirm-title"
        className="max-h-[90vh] w-full overflow-auto rounded-t-2xl bg-white p-6 shadow-2xl sm:max-w-md sm:rounded-2xl"
      >
        <h2
          id="quota-confirm-title"
          className="font-heading text-lg font-bold text-[#0F172A]"
        >
          Mulai workspace baru?
        </h2>
        <p className="tabular-nums mt-2 text-sm text-[#0F172A]">
          Workspace untuk <b>{productName}</b> ini menggunakan{" "}
          <b>1 dari {limitValue} sesi</b> FFS Lab periode ini (sisa saat ini:{" "}
          {sessionsRemaining}).
        </p>
        <ul className="mt-3 space-y-2 text-sm text-[#475569]">
          {[
            "Kuota dipotong hanya setelah workspace siap",
            "Gagal memuat FFS = tanpa potongan",
            "Sesi berakhir saat ditutup atau 30 menit tanpa aktivitas",
          ].map((item) => (
            <li key={item} className="flex gap-2">
              <Check
                strokeWidth={2}
                className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex gap-2.5">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            className="min-h-[48px] flex-1 rounded-xl border border-[#E2E8F0] bg-white text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[48px] flex-1 rounded-xl bg-[#0D9488] text-sm font-semibold text-white transition hover:bg-[#0F766E]"
          >
            Lanjutkan
          </button>
        </div>
      </div>
    </div>
  );
}
