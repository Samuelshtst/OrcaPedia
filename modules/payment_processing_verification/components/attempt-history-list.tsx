"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, CreditCard, History } from "lucide-react";
import { formatDateTimeId, formatRupiah } from "@/shared/lib/format";
import type { PaymentAttemptDTO } from "../types/payment-processing";
import { PaymentStatusBadge } from "./payment-status-badge";

export function AttemptHistoryList({
  attempts,
  onGoToPay,
}: {
  attempts: PaymentAttemptDTO[];
  onGoToPay: () => void;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(
    attempts[0]?.id ?? null
  );

  if (attempts.length === 0) {
    return (
      <div className="dots rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-[#475569]">
          <History className="h-6 w-6" strokeWidth={2} />
        </div>
        <h2 className="mt-3 font-heading text-lg font-bold text-[#0F172A]">
          Belum Ada Riwayat Percobaan Pembayaran
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-[#475569]">
          Setiap percobaan pembayaran — termasuk yang belum berhasil, kedaluwarsa,
          atau dibatalkan — akan tercatat permanen di sini agar mudah ditelusuri.
        </p>
        <button
          type="button"
          onClick={onGoToPay}
          className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-teal-700"
        >
          <CreditCard className="h-4 w-4" strokeWidth={2} />
          Mulai Pembayaran
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {attempts.map((att) => {
        const isOpen = expandedId === att.id;
        return (
          <div
            key={att.id}
            className="rounded-2xl border border-[#E2E8F0] bg-white transition"
          >
            <button
              type="button"
              onClick={() => setExpandedId(isOpen ? null : att.id)}
              aria-expanded={isOpen}
              className="flex min-h-[48px] w-full flex-wrap items-center justify-between gap-3 p-4 text-left sm:p-5"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-heading text-sm font-bold text-[#0F172A] tabular-nums">
                    {att.paymentAttemptNumber}
                  </span>
                  <PaymentStatusBadge
                    status={att.paymentStatus}
                    latePayment={att.latePayment}
                    reviewReasonCode={att.reviewReasonCode}
                  />
                  {att.environment === "DEMO" && (
                    <span className="rounded-full bg-[#0F172A] px-2 py-0.5 text-[10px] font-semibold text-[#F59E0B]">
                      DEMO
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#475569] tabular-nums">
                  {att.paymentMethodNameSnapshot} ·{" "}
                  {formatDateTimeId(att.initiatedAt)}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="font-heading text-base font-bold text-[#0F172A] tabular-nums">
                  {formatRupiah(att.amount)}
                </span>
                {isOpen ? (
                  <ChevronUp className="h-4 w-4 text-[#475569]" strokeWidth={2} />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#475569]" strokeWidth={2} />
                )}
              </div>
            </button>

            {isOpen && (
              <div className="border-t border-[#E2E8F0] bg-[#F9FAFB] px-4 py-4 sm:px-5">
                <dl className="mb-4 grid gap-2 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-[#475569]">Ref. Merchant</dt>
                    <dd className="font-semibold text-[#0F172A] tabular-nums">
                      {att.merchantReference}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#475569]">Ref. Penyedia</dt>
                    <dd className="font-semibold text-[#0F172A] tabular-nums">
                      {att.providerPaymentReference ?? "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#475569]">Verifikasi</dt>
                    <dd className="font-semibold text-[#0D9488]">
                      {({
                        NOT_VERIFIED: "Belum Terverifikasi",
                        SIGNATURE_VERIFIED: "Tanda Tangan Terverifikasi",
                        PROVIDER_CONFIRMED: "Terkonfirmasi Penyedia",
                        REVIEW_CONFIRMED: "Terkonfirmasi Peninjau",
                      } as Record<string, string>)[att.verificationLevel] ?? att.verificationLevel}
                    </dd>
                  </div>
                </dl>

                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#475569]">
                  Linimasa Status (Riwayat Permanen)
                </p>
                <ol className="space-y-2 border-l-2 border-[#E2E8F0] pl-3.5 text-xs">
                  {att.statusHistory.map((h) => (
                    <li key={h.id} className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#0F172A]">
                          {h.fromStatus ? `${h.fromStatus} → ${h.toStatus}` : h.toStatus}
                        </span>
                        <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-medium text-[#475569]">
                          {h.sourceType}
                        </span>
                        <span className="text-[11px] text-[#475569] tabular-nums">
                          {formatDateTimeId(h.createdAt)}
                        </span>
                      </div>
                      {h.reasonDetail && (
                        <p className="text-[#475569]">{h.reasonDetail}</p>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
