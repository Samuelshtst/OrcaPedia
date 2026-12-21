"use client";

import { Mail, MessageSquare, Sparkles, X } from "lucide-react";

type OtpInboxToastProps = {
  open: boolean;
  channel: "EMAIL" | "SMS";
  recipient: string;
  code: string;
  onAutoFill: () => void;
  onDismiss: () => void;
};

export function OtpInboxToast({
  open,
  channel,
  recipient,
  code,
  onAutoFill,
  onDismiss,
}: OtpInboxToastProps) {
  if (!open) return null;

  const Icon = channel === "SMS" ? MessageSquare : Mail;
  const channelLabel = channel === "SMS" ? "SMS Masuk" : "Email Masuk";

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 top-20 z-50 w-[min(360px,calc(100vw-2rem))] rounded-2xl border border-[#0D9488]/30 bg-white p-4 shadow-xl shadow-[#0F172A]/10"
    >
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#0D9488]/10 text-[#0D9488]">
          <Icon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-heading text-xs font-bold uppercase tracking-wide text-[#0D9488]">
                {channelLabel}
              </p>
              <p className="truncate text-sm font-semibold text-[#0F172A]">
                Pesan Baru · OrcaPedia
              </p>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Tutup notifikasi kode verifikasi"
              className="-mr-2 -mt-2 grid h-12 w-12 shrink-0 place-items-center rounded-xl text-[#475569] transition hover:bg-[#F9FAFB] hover:text-[#0F172A]"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>

          <p className="mt-1 text-xs leading-relaxed text-[#475569]">
            {recipient ? (
              <>
                Dikirim ke <span className="font-medium text-[#0F172A]">{recipient}</span>.{" "}
              </>
            ) : null}
            Kode verifikasi Anda adalah{" "}
            <strong className="font-heading text-sm font-bold tracking-wider text-[#0F172A] tabular-nums">
              {code}
            </strong>
            . Berlaku 5 menit. Jangan bagikan kepada siapa pun.
          </p>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={onAutoFill}
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-xs font-semibold text-white transition hover:bg-[#0F766E]"
            >
              <Sparkles className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              Isi Otomatis
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
