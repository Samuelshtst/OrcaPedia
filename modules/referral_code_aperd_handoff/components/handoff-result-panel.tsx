"use client";

import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  RefreshCw,
  XCircle,
} from "lucide-react";
import {
  TRACKING_CAPABILITY_LABELS,
  type HandoffRedirectResultDTO,
  type HandoffSessionDTO,
} from "../types/handoff";

export function HandoffResultPanel({
  session,
  redirectResult,
  backHref,
  onStartNewSession,
}: {
  session: HandoffSessionDTO;
  redirectResult: HandoffRedirectResultDTO | null;
  backHref: string;
  onStartNewSession: () => void;
}) {
  if (session.sessionStatus === "REDIRECT_ISSUED" || redirectResult) {
    const tracking =
      redirectResult?.trackingCapability ?? session.trackingCapability;
    return (
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F0FDFA] text-[#0D9488]">
            <CheckCircle2 className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-heading text-xl font-bold text-[#0F172A]">
              Tautan ke {session.aperd.shortName} telah diterbitkan
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Tautan rujukan Anda ke {session.aperd.shortName} telah disiapkan.
              Anda dapat melanjutkan proses registrasi, KYC, dan transaksi secara
              langsung melalui layanan resmi mitra APERD.
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm">
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-[#0F172A]">Tautan diterbitkan</p>
              <p className="text-xs text-[#64748B] tabular-nums">
                Token sekali pakai sudah digunakan. Ref. {session.publicReference}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 border-t border-[#E2E8F0] pt-3">
            <ExternalLink
              className="mt-0.5 h-4 w-4 shrink-0 text-[#475569]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p className="text-[#334155]">
              Registrasi, KYC, dan transaksi terjadi di APERD; tidak terlihat
              oleh OrcaPedia.
            </p>
          </div>

          <div className="flex items-start gap-2.5 border-t border-[#E2E8F0] pt-3">
            <Clock
              className="mt-0.5 h-4 w-4 shrink-0 text-[#92400E]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-[#0F172A]">Pelacakan konversi</p>
              <span className="mt-1 inline-flex rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-semibold text-[#92400E]">
                {TRACKING_CAPABILITY_LABELS[tracking]}
              </span>
            </div>
          </div>
        </div>

        {redirectResult && (
          <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-white p-4 text-xs">
            <p className="font-semibold text-[#0F172A]">
              {redirectResult.isDemoSimulated
                ? "Pratinjau Tautan Rujukan Simulasi (Mode Demo)"
                : "Tautan Resmi Mitra APERD"}
            </p>
            <p className="mt-1 break-all font-mono text-[#475569]">
              {redirectResult.redirectUrl}
            </p>
            {redirectResult.isDemoSimulated ? (
              <p className="mt-1.5 text-[#64748B]">
                Mode demo tidak membuka situs pihak ketiga nyata. Pada mode live, tombol lanjut akan membuka halaman resmi {session.aperd.shortName} di tab baru.
              </p>
            ) : (
              <a
                href={redirectResult.redirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex min-h-12 items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 text-xs font-semibold text-white hover:bg-[#0F766E]"
              >
                <span>Buka {session.aperd.shortName} di tab baru</span>
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              </a>
            )}
          </div>
        )}

        {redirectResult?.fallbackUrl && (
          <p className="mt-4 rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs text-[#475569]">
            Jika aplikasi {session.aperd.shortName} belum terpasang, tautan
            cadangan HTTPS resmi tersedia melalui mekanisme fallback mitra.
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onStartNewSession}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F1F5F9]"
          >
            <RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>Mulai sesi baru</span>
          </button>
          <Link
            href={backHref}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0F172A] px-5 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
          >
            Kembali ke perbandingan
          </Link>
        </div>
      </section>
    );
  }

  if (session.sessionStatus === "EXPIRED") {
    return (
      <section className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-[#92400E]" strokeWidth={2} aria-hidden="true" />
          <div>
            <h2 className="font-heading text-xl font-bold text-[#92400E]">
              Sesi telah kedaluwarsa
            </h2>
            <p className="mt-1.5 text-sm text-[#92400E]">
              Demi keamanan, tautan hanya berlaku singkat. Tidak ada data yang
              dikirim.
            </p>
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onStartNewSession}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-[#0F766E]"
          >
            <RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>Mulai sesi baru</span>
          </button>
          <Link
            href={backHref}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F1F5F9]"
          >
            Kembali
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
      <div className="flex items-start gap-3">
        <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-[#475569]" strokeWidth={2} aria-hidden="true" />
        <div>
          <h2 className="font-heading text-xl font-bold text-[#0F172A]">
            Perpindahan dibatalkan
          </h2>
          <p className="mt-1.5 text-sm text-[#475569]">
            Tidak ada data yang dikirim dan Anda tetap berada di OrcaPedia.
          </p>
        </div>
      </div>
      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
        <Link
          href={backHref}
          className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0F172A] px-5 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
        >
          Kembali ke perbandingan
        </Link>
        <button
          type="button"
          onClick={onStartNewSession}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F1F5F9]"
        >
          <RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          <span>Mulai sesi baru</span>
        </button>
      </div>
    </section>
  );
}
