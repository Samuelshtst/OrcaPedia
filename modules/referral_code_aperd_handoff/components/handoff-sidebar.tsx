"use client";

import { CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import type { HandoffSessionDTO } from "../types/handoff";
import {
  formatCountdown,
  formatIdrCurrency,
  formatShortDateId,
  HandoffSessionStatusChip,
} from "./handoff-badges";

export function HandoffSidebar({
  session,
  msRemaining,
}: {
  session: HandoffSessionDTO;
  msRemaining: number;
}) {
  const initialLetter = session.aperd.shortName.trim().charAt(0).toUpperCase() || "A";
  const isAvailable = session.aperd.availabilityStatus === "AVAILABLE";
  const minText =
    session.aperd.initialMinimumAmount !== null
      ? formatIdrCurrency(
          session.aperd.initialMinimumAmount,
          session.aperd.currencyCode
        )
      : "Belum disediakan";
  const dataLabel =
    session.disclosure.authorizationStatus === "ACCEPTED"
      ? session.disclosure.dataCategoryLabels.join(" & ") || "Data disetujui"
      : session.disclosure.mode === "APPROVED_LEGAL_BASIS"
        ? "Referensi produk (dasar kebijakan)"
        : "Tidak ada data pribadi";

  return (
    <aside
      aria-label="Ringkasan Perpindahan"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm lg:sticky lg:top-20"
    >
      <h2 className="font-heading text-base font-bold text-[#0F172A]">
        Ringkasan Perpindahan
      </h2>

      <div className="mt-4 space-y-3.5 text-sm">
        <div>
          <p className="text-xs font-medium text-[#64748B]">Produk</p>
          <p className="mt-0.5 text-xs font-semibold text-[#0D9488]">
            {session.product.categoryLabel}
          </p>
          <p className="font-semibold text-[#0F172A]">
            {session.product.productName}
          </p>
        </div>

        <div className="border-t border-[#F1F5F9] pt-3">
          <p className="text-xs font-medium text-[#64748B]">APERD tujuan</p>
          <div className="mt-1.5 flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] font-heading text-sm font-bold text-white">
              {initialLetter}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold text-[#0F172A]">
                {session.aperd.shortName}
              </p>
              <p
                className={`mt-0.5 flex items-center gap-1 text-xs font-medium ${
                  isAvailable ? "text-[#0F766E]" : "text-[#92400E]"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                <span>
                  {isAvailable
                    ? "Tersedia · Terverifikasi"
                    : "Belum terverifikasi"}
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-[#F1F5F9] pt-3">
          <div>
            <p className="text-xs font-medium text-[#64748B]">Min. awal</p>
            <p className="mt-0.5 font-semibold tabular-nums text-[#0F172A]">
              {minText}
            </p>
            {session.aperd.dataAsOf && (
              <p className="text-[11px] text-[#64748B] tabular-nums">
                per {formatShortDateId(session.aperd.dataAsOf)}
              </p>
            )}
          </div>
          <div>
            <p className="text-xs font-medium text-[#64748B]">Cara</p>
            <p className="mt-0.5 font-semibold text-[#0F172A]">
              {session.referralMechanism.hasReferral
                ? session.referralMechanism.mechanismType === "PARTNER_CODE"
                  ? "Kode referral"
                  : session.referralMechanism.mechanismType === "DEEP_LINK"
                    ? "Deep link"
                    : "Tautan resmi"
                : "Tanpa referral"}
            </p>
          </div>
        </div>

        <div className="border-t border-[#F1F5F9] pt-3">
          <p className="text-xs font-medium text-[#64748B]">Data Anda</p>
          <p className="mt-0.5 flex items-center gap-1.5 font-medium text-[#0F172A]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#0D9488]" strokeWidth={2} aria-hidden="true" />
            <span>{dataLabel}</span>
          </p>
        </div>

        <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#64748B]">Status sesi</span>
            <HandoffSessionStatusChip status={session.sessionStatus} />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#64748B]">Berlaku</span>
            <span
              className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${
                msRemaining < 120_000 ? "text-[#92400E]" : "text-[#0F172A]"
              }`}
            >
              <Clock className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              {session.sessionStatus === "EXPIRED"
                ? "00:00"
                : formatCountdown(msRemaining)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#64748B]">Ref. sesi</span>
            <span className="font-mono text-[11px] font-medium text-[#475569] tabular-nums">
              {session.publicReference}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#64748B]">Ref. korelasi</span>
            <span className="max-w-[140px] truncate font-mono text-[11px] text-[#64748B] tabular-nums">
              {session.correlationId}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
