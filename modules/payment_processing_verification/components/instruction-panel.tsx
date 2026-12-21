"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Hourglass,
  RefreshCw,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { formatRupiah } from "@/shared/lib/format";
import type { PaymentAttemptDTO } from "../types/payment-processing";
import { PaymentStatusBadge } from "./payment-status-badge";

/**
 * Pola QR simulasi deterministik 21x21 untuk visual instruksi QRIS DEMO.
 */
const QR_CELLS: { x: number; y: number }[] = (() => {
  const cells: { x: number; y: number }[] = [];
  let r = 19;
  for (let y = 0; y < 21; y++) {
    for (let x = 0; x < 21; x++) {
      const finder =
        (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
      let on = false;
      if (finder) {
        const a = x < 7 ? x : x - 14;
        const b = y < 7 ? y : y - 14;
        on =
          a === 0 ||
          a === 6 ||
          b === 0 ||
          b === 6 ||
          (a > 1 && a < 5 && b > 1 && b < 5);
      } else {
        r = (r * 1103515245 + 12345) & 0x7fffffff;
        on = (r >> 8) % 3 === 0;
      }
      if (on) cells.push({ x, y });
    }
  }
  return cells;
})();

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function InstructionPanel({
  attempt,
  isDemoMode,
  isVerifying,
  inquiryCooldown,
  isInquiring,
  onInquiry,
  onSimulateRedirectReturn,
  onCopySuccess,
}: {
  attempt: PaymentAttemptDTO;
  isDemoMode: boolean;
  isVerifying: boolean;
  inquiryCooldown: number;
  isInquiring: boolean;
  onInquiry: () => void;
  onSimulateRedirectReturn: () => void;
  onCopySuccess: (label: string) => void;
}) {
  const [remainingSec, setRemainingSec] = useState<number>(() => {
    if (!attempt.expiresAt) return 1800;
    return Math.max(
      0,
      Math.floor((new Date(attempt.expiresAt).getTime() - Date.now()) / 1000)
    );
  });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!attempt.expiresAt) return;
    const update = () => {
      const diff = Math.floor(
        (new Date(attempt.expiresAt!).getTime() - Date.now()) / 1000
      );
      setRemainingSec(Math.max(0, diff));
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [attempt.expiresAt]);

  const instr = attempt.currentInstruction;
  const countdownZero = remainingSec <= 0;

  async function handleCopy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onCopySuccess(label);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onCopySuccess("Salin manual dari layar");
    }
  }

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
      {/* C6 Stage Bar */}
      <ol
        className="mb-5 flex items-center gap-2 text-xs font-medium text-[#475569]"
        aria-label="Tahap pembayaran"
      >
        <li className="flex items-center gap-1.5 text-[#0D9488] font-semibold">
          <span className="grid h-5 w-5 place-items-center rounded-full bg-teal-50 text-[11px] ring-1 ring-teal-200">
            1
          </span>
          Instruksi dibuat
        </li>
        <li className="h-px flex-1 bg-[#E2E8F0]" />
        <li className="flex items-center gap-1.5 text-[#0F172A] font-semibold">
          <span className="grid h-5 w-5 place-items-center rounded-full bg-[#0F172A] text-[11px] text-white">
            2
          </span>
          Menunggu &amp; verifikasi
        </li>
        <li className="h-px flex-1 bg-[#E2E8F0]" />
        <li className="flex items-center gap-1.5 text-[#475569]">
          <span className="grid h-5 w-5 place-items-center rounded-full border border-[#E2E8F0] text-[11px]">
            3
          </span>
          Selesai
        </li>
      </ol>

      {/* C11 Verifying Strip */}
      {isVerifying && (
        <div
          role="status"
          className="mb-4 flex items-center gap-2.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-medium text-[#0D9488]"
        >
          <RefreshCw className="h-4 w-4 animate-spin shrink-0" strokeWidth={2} />
          <span>Memverifikasi pembayaran secara server-side (6 pemeriksaan)…</span>
        </div>
      )}

      {/* Header Status + Countdown */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <PaymentStatusBadge
              status={attempt.paymentStatus}
              latePayment={attempt.latePayment}
              reviewReasonCode={attempt.reviewReasonCode}
            />
            {isDemoMode && (
              <span className="rounded-full bg-[#0F172A] px-2.5 py-0.5 text-[11px] font-semibold text-[#F59E0B]">
                DEMO
              </span>
            )}
          </div>
          <p className="text-xs text-[#475569] tabular-nums">
            Ref. <span className="font-semibold text-[#0F172A]">{attempt.paymentAttemptNumber}</span> ·{" "}
            {attempt.paymentMethodNameSnapshot}
          </p>
        </div>

        <div className="text-right">
          <p className="text-[11px] font-medium uppercase tracking-wide text-[#475569]">
            Bayar dalam
          </p>
          <p
            className={`font-heading text-2xl font-bold tabular-nums ${
              countdownZero ? "text-amber-700" : "text-[#0F172A]"
            }`}
          >
            {formatCountdown(remainingSec)}
          </p>
        </div>
      </div>

      {/* BR-21: Di 00:00 tidak otomatis Kedaluwarsa */}
      {countdownZero && (
        <div
          role="status"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900"
        >
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" strokeWidth={2} />
          <p>
            <strong>Menunggu konfirmasi kedaluwarsa dari penyedia.</strong> Kami
            tidak menandai kedaluwarsa sebelum penyedia memastikan belum ada
            pembayaran masuk.
          </p>
        </div>
      )}

      {/* C9 Instruction Content */}
      <div className="mt-5 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-4 sm:p-5">
        {instr?.instructionType === "VIRTUAL_ACCOUNT" ? (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium text-[#475569]">
                {instr.displayLabel ?? "Nomor Virtual Account"}
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3">
                <span className="font-heading text-xl sm:text-2xl font-bold tracking-wider text-[#0F172A] tabular-nums">
                  {instr.instructionValue ?? instr.displayReference ?? "—"}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      (instr.instructionValue ?? "").replace(/\s+/g, ""),
                      "Nomor Virtual Account disalin."
                    )
                  }
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#0D9488] bg-white px-4 text-sm font-semibold text-[#0D9488] transition hover:bg-teal-50"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" strokeWidth={2} />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" strokeWidth={2} />
                      Salin Nomor VA
                    </>
                  )}
                </button>
              </div>
            </div>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm text-[#475569]">
              <li>Buka aplikasi mobile banking atau ATM bank pilihan Anda.</li>
              <li>Pilih menu Transfer ke Virtual Account dan tempel nomor di atas.</li>
              <li>
                Pastikan nominal sesuai{" "}
                <strong className="text-[#0F172A] tabular-nums">
                  {formatRupiah(attempt.amount)}
                </strong>{" "}
                atas nama layanan edukasi OrcaPedia.
              </li>
            </ol>
          </div>
        ) : instr?.instructionType === "REDIRECT_URL" ? (
          <div className="space-y-4">
            <p className="text-sm font-semibold text-[#0F172A]">
              {instr.displayLabel ?? `Lanjutkan di aplikasi ${attempt.paymentMethodNameSnapshot}`}
            </p>
            <p className="text-sm text-[#475569]">
              Anda akan diarahkan ke halaman resmi penyedia untuk menyelesaikan
              pembayaran sebesar{" "}
              <strong className="text-[#0F172A] tabular-nums">
                {formatRupiah(attempt.amount)}
              </strong>
              . Anda tidak perlu memasukkan PIN atau OTP di OrcaPedia.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onSimulateRedirectReturn}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-teal-700"
              >
                <ExternalLink className="h-4 w-4" strokeWidth={2} />
                {isDemoMode
                  ? `Buka ${attempt.paymentMethodNameSnapshot} (Simulasi)`
                  : `Bayar dengan ${attempt.paymentMethodNameSnapshot}`}
              </button>
            </div>
            <p className="flex items-center gap-1.5 text-xs text-[#475569]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#0D9488]" strokeWidth={2} />
              Kembali dari halaman penyedia bukan bukti bayar; sistem tetap menunggu verifikasi server-side.
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
            <div className="relative flex h-44 w-44 shrink-0 items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white p-3">
              <div className="sonar-ripple pointer-events-none" aria-hidden="true" />
              <svg
                viewBox="0 0 21 21"
                className="relative z-10 h-36 w-36"
                role="img"
                aria-label={`Kode QRIS pembayaran untuk ${attempt.paymentAttemptNumber}`}
              >
                <rect width="21" height="21" fill="#FFFFFF" />
                {QR_CELLS.map((cell, idx) => (
                  <rect
                    key={idx}
                    x={cell.x}
                    y={cell.y}
                    width={1}
                    height={1}
                    fill="#0F172A"
                  />
                ))}
              </svg>
            </div>
            <div className="space-y-2.5 text-sm text-[#475569]">
              <p className="font-semibold text-[#0F172A]">
                Pindai QR dengan aplikasi bank atau e-wallet Anda
              </p>
              <ol className="list-decimal space-y-1.5 pl-5">
                <li>Buka aplikasi perbankan atau dompet digital yang mendukung QRIS.</li>
                <li>Pilih menu <strong>Scan QR</strong> lalu arahkan kamera ke kode di samping.</li>
                <li>
                  Periksa nominal tepat{" "}
                  <strong className="text-[#0F172A] tabular-nums">
                    {formatRupiah(attempt.amount)}
                  </strong>{" "}
                  untuk layanan edukasi OrcaPedia.
                </li>
              </ol>
              {isDemoMode && (
                <p className="text-xs text-amber-800">
                  Kode QR ini khusus simulasi DEMO — gunakan tombol{" "}
                  <strong>Simulator Penyedia</strong> untuk mengirim webhook uji.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* C10 Perbarui Status + Reassurance */}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onInquiry}
          disabled={isInquiring || inquiryCooldown > 0}
          className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
            isDemoMode
              ? "border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50"
              : "bg-[#0D9488] text-white hover:bg-[#0F766E]"
          }`}
        >
          <RefreshCw
            className={`h-4 w-4 ${isInquiring ? "animate-spin" : ""}`}
            strokeWidth={2}
          />
          <span className="tabular-nums">
            {isInquiring
              ? isDemoMode
                ? "Memeriksa status…"
                : "Memverifikasi pembayaran…"
              : inquiryCooldown > 0
                ? `Perbarui Status (${inquiryCooldown} dtk)`
                : isDemoMode
                  ? "Perbarui Status"
                  : "Saya Sudah Bayar · Cek Status"}
          </span>
        </button>

        <p className="flex items-start gap-2 text-xs text-[#475569]">
          <Hourglass className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0D9488]" strokeWidth={2} />
          <span>
            Status diperbarui otomatis setelah penyedia mengonfirmasi. Menutup
            halaman tidak membatalkan pembayaran.
          </span>
        </p>
      </div>
    </div>
  );
}
