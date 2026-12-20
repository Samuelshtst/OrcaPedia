"use client";

import {
  CheckCircle2,
  FlaskConical,
  ShieldAlert,
  X,
  XCircle,
} from "lucide-react";
import { formatDateTimeId } from "@/shared/lib/format";
import type {
  PaymentAttemptDTO,
  PaymentProviderEventLogDTO,
  SimulationScenario,
} from "../types/payment-processing";

const VALID_WEBHOOK_ACTIONS: Array<{
  scenario: SimulationScenario;
  label: string;
  desc: string;
}> = [
  {
    scenario: "SUCCESS",
    label: "Webhook Valid: Berhasil (SETTLED)",
    desc: "Seluruh 6 cek lolos → SUCCESS & kirim sinyal PB-17.",
  },
  {
    scenario: "FAILED",
    label: "Webhook Valid: Belum Berhasil (FAILED)",
    desc: "Penyedia menolak pembayaran; akses tetap terkunci.",
  },
  {
    scenario: "EXPIRED",
    label: "Webhook Valid: Kedaluwarsa (EXPIRED)",
    desc: "Konfirmasi resmi penyedia bahwa instruksi berakhir.",
  },
  {
    scenario: "CANCELED",
    label: "Webhook Valid: Dibatalkan (CANCELED)",
    desc: "Pembatalan terverifikasi oleh penyedia.",
  },
];

const EDGE_CASE_ACTIONS: Array<{
  scenario: SimulationScenario;
  label: string;
  desc: string;
}> = [
  {
    scenario: "INVALID_SIGNATURE",
    label: "Signature Tidak Valid (AC-16)",
    desc: "Webhook ditolak tanpa mengubah status pengguna.",
  },
  {
    scenario: "DUPLICATE_SUCCESS",
    label: "Event Duplikat (AC-17 Idempotency)",
    desc: "Event ID sama dikirim ulang → diabaikan sebagai DUPLICATE.",
  },
  {
    scenario: "OUT_OF_ORDER_PENDING",
    label: "Out-of-Order Pending (AC-28)",
    desc: "Event PENDING lama datang setelah SUCCESS → tidak downgrade.",
  },
  {
    scenario: "AMOUNT_MISMATCH",
    label: "Nominal Tidak Cocok (AC-21)",
    desc: "Selisih nominal terdeteksi → ditahan untuk pemeriksaan.",
  },
  {
    scenario: "LATE_PAYMENT",
    label: "Late Payment (AC-30)",
    desc: "SUCCESS tiba saat pesanan sudah EXPIRED → Sedang diperiksa.",
  },
  {
    scenario: "PROVIDER_OUTAGE",
    label: "Gangguan Penyedia (AC-10/35)",
    desc: "Timeout/503; status terakhir dipertahankan, tidak jadi Gagal.",
  },
  {
    scenario: "REDIRECT_RETURN_UNCONFIRMED",
    label: "Kembali dari Redirect ≠ Bukti (AC-24)",
    desc: "Menampilkan peringatan belum ada konfirmasi server-side.",
  },
];

function CheckPill({ label, value }: { label: string; value: boolean | null }) {
  if (value === null) {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-[#475569]">
        {label}: —
      </span>
    );
  }
  return value ? (
    <span className="inline-flex items-center gap-1 rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#0D9488]">
      <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
      {label}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
      <XCircle className="h-3 w-3" strokeWidth={2} />
      {label}
    </span>
  );
}

export function SimulatorDrawer({
  open,
  onClose,
  activeAttempt,
  isSimulating,
  events,
  onSimulate,
}: {
  open: boolean;
  onClose: () => void;
  activeAttempt: PaymentAttemptDTO | null;
  isSimulating: boolean;
  events: PaymentProviderEventLogDTO[];
  onSimulate: (scenario: SimulationScenario) => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Simulator Penyedia Pembayaran DEMO"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#0F172A] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <FlaskConical className="h-5 w-5 text-[#F59E0B]" strokeWidth={2} />
            <div>
              <h2 className="font-heading text-base font-bold">
                Simulator Penyedia (DEMO)
              </h2>
              <p className="text-[11px] text-slate-300">
                Alat uji webhook &amp; edge case — tidak tersedia di produksi.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup simulator"
            className="grid h-12 w-12 place-items-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {!activeAttempt ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              Buat instruksi pembayaran terlebih dahulu agar Simulator dapat
              mengirim webhook uji ke percobaan aktif.
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3.5 text-xs">
                <p className="text-[#475569]">Target Percobaan Aktif</p>
                <p className="mt-0.5 font-heading text-sm font-bold text-[#0F172A] tabular-nums">
                  {activeAttempt.paymentAttemptNumber} · {activeAttempt.paymentStatus}
                </p>
                <p className="mt-0.5 text-[11px] text-[#475569] tabular-nums">
                  Merchant Ref: {activeAttempt.merchantReference}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                  Webhook Valid (Server-Side Signature)
                </p>
                <div className="grid gap-2">
                  {VALID_WEBHOOK_ACTIONS.map((item) => (
                    <button
                      key={item.scenario}
                      type="button"
                      disabled={isSimulating}
                      onClick={() => onSimulate(item.scenario)}
                      className="min-h-[48px] rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-left transition hover:border-[#0D9488] hover:bg-teal-50/40 disabled:opacity-50"
                    >
                      <p className="text-xs font-semibold text-[#0F172A]">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-[#475569]">{item.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-800">
                  <ShieldAlert className="h-3.5 w-3.5" strokeWidth={2} />
                  Skenario Edge Case &amp; Keamanan
                </p>
                <div className="grid gap-2">
                  {EDGE_CASE_ACTIONS.map((item) => (
                    <button
                      key={item.scenario}
                      type="button"
                      disabled={isSimulating}
                      onClick={() => onSimulate(item.scenario)}
                      className="min-h-[48px] rounded-xl border border-amber-200/80 bg-amber-50/30 px-3.5 py-2.5 text-left transition hover:border-[#F59E0B] hover:bg-amber-50 disabled:opacity-50"
                    >
                      <p className="text-xs font-semibold text-[#0F172A]">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-[#475569]">{item.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Sanitized Verification Event Log */}
          <div className="space-y-2 border-t border-[#E2E8F0] pt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Log Verifikasi 6 Cek (Sanitized — Tanpa Raw Payload)
            </p>
            {events.length === 0 ? (
              <p className="text-xs text-[#475569]">
                Belum ada event penyedia yang diterima untuk pesanan ini.
              </p>
            ) : (
              <div className="space-y-2.5">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F172A]">
                        {ev.processingStatus}
                      </span>
                      <span className="text-[10px] text-[#475569] tabular-nums">
                        {formatDateTimeId(ev.receivedAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#475569]">
                      {ev.eventType}
                      {ev.processingErrorCode ? ` · ${ev.processingErrorCode}` : ""}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      <CheckPill label="Signature" value={ev.checks.signatureValid} />
                      <CheckPill label="Merchant" value={ev.checks.merchantValid} />
                      <CheckPill label="Env" value={ev.checks.environmentValid} />
                      <CheckPill label="Order Ref" value={ev.checks.orderReferenceValid} />
                      <CheckPill label="Nominal" value={ev.checks.amountValid} />
                      <CheckPill label="Mata Uang" value={ev.checks.currencyValid} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
