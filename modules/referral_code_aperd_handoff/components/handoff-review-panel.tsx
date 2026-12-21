"use client";

import {
  AlertTriangle,
  ArrowRight,
  Copy,
  ExternalLink,
  Info,
  Loader2,
  ShieldCheck,
  Smartphone,
  Ticket,
} from "lucide-react";
import type { HandoffSessionDTO } from "../types/handoff";

export function HandoffReviewPanel({
  session,
  savingDecision,
  onCopyCode,
  onConsentDecision,
  onProceedToReady,
  onCancel,
}: {
  session: HandoffSessionDTO;
  savingDecision: boolean;
  onCopyCode: (code: string) => void;
  onConsentDecision: (decision: "ACCEPT" | "DECLINE" | "REVOKE") => void;
  onProceedToReady: () => void;
  onCancel: () => void;
}) {
  const { aperd, referralMechanism, disclosure } = session;
  const needsDecision =
    disclosure.consentRequired &&
    (disclosure.authorizationStatus === "PENDING" ||
      disclosure.authorizationStatus === "REVOKED");

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
      <h2 className="font-heading text-xl font-bold text-[#0F172A] sm:text-2xl">
        Tinjau sebelum pindah ke {aperd.shortName}
      </h2>
      <p className="mt-1.5 text-sm text-[#475569]">
        Anda akan meninggalkan OrcaPedia. Tidak ada pengalihan otomatis.
      </p>

      {/* 3 poin yang terjadi setelah ini */}
      <div className="mt-5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <h3 className="font-heading text-sm font-semibold text-[#0F172A]">
          Yang terjadi setelah ini
        </h3>
        <ol className="mt-3 space-y-2.5 text-sm text-[#334155]">
          <li className="flex gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-xs font-bold text-white tabular-nums">
              1
            </span>
            <span>
              {session.environment === "LIVE"
                ? "Situs atau aplikasi APERD terbuka di tab baru."
                : "Ringkasan tautan rujukan simulasi ditampilkan di halaman ini (tanpa mengalihkan ke situs eksternal nyata)."}
            </span>
          </li>
          <li className="flex gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-xs font-bold text-white tabular-nums">
              2
            </span>
            <span>
              Registrasi, KYC/SID, pembukaan rekening, pembayaran, dan transaksi
              dilakukan di APERD, bukan di OrcaPedia.
            </span>
          </li>
          <li className="flex gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-xs font-bold text-white tabular-nums">
              3
            </span>
            <span>
              OrcaPedia tidak menerima dana investasi Anda dan tidak
              mengeksekusi transaksi apa pun.
            </span>
          </li>
        </ol>
      </div>

      {/* Blok Mekanisme Referral (4 varian) */}
      <div className="mt-5 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex items-center gap-2">
          {referralMechanism.mechanismType === "DEEP_LINK" ? (
            <Smartphone className="h-4 w-4 text-[#0D9488]" strokeWidth={2} aria-hidden="true" />
          ) : referralMechanism.hasReferral ? (
            <Ticket className="h-4 w-4 text-[#0D9488]" strokeWidth={2} aria-hidden="true" />
          ) : (
            <ExternalLink className="h-4 w-4 text-[#475569]" strokeWidth={2} aria-hidden="true" />
          )}
          <h3 className="font-heading text-sm font-semibold text-[#0F172A]">
            {referralMechanism.mechanismLabel}
          </h3>
        </div>

        {!referralMechanism.hasReferral ? (
          <p className="mt-2 text-sm text-[#475569]">
            APERD ini tidak menyediakan kode atau tautan referral. Anda dapat
            membuka situs resminya langsung, tanpa pelacakan referral.
          </p>
        ) : (
          <div className="mt-2 space-y-3 text-sm text-[#475569]">
            {referralMechanism.partnerReferralCode && (
              <div>
                <p>Mitra memberikan kode referral untuk dipakai saat mendaftar.</p>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    readOnly
                    value={referralMechanism.partnerReferralCode}
                    aria-label="Kode referral mitra"
                    className="min-h-[48px] flex-1 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 font-mono text-sm font-semibold tracking-wide text-[#0F172A]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onCopyCode(referralMechanism.partnerReferralCode!)
                    }
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F1F5F9]"
                  >
                    <Copy className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    <span>Salin</span>
                  </button>
                </div>
                {referralMechanism.isDemoCode && (
                  <p className="mt-1.5 text-xs text-[#64748B]">
                    Contoh simulasi. Kode asli hanya berasal dari mitra, tidak
                    dibuat oleh OrcaPedia.
                  </p>
                )}
              </div>
            )}

            {referralMechanism.mechanismType === "DEEP_LINK" && (
              <p className="rounded-lg bg-[#F8FAFC] p-3 text-xs text-[#475569]">
                Tautan akan mencoba membuka aplikasi {aperd.shortName}. Jika
                aplikasi belum terpasang, tautan cadangan HTTPS resmi akan
                digunakan sebagai alternatif.
              </p>
            )}

            {referralMechanism.mechanismType === "PARTNER_URL" &&
              !referralMechanism.partnerReferralCode && (
                <p>
                  Anda akan diarahkan ke tautan resmi yang disediakan mitra
                  berdasarkan konfigurasi yang telah disetujui.
                </p>
              )}

            {referralMechanism.mechanismType === "TRACKED_REDIRECT" &&
              !referralMechanism.partnerReferralCode && (
                <p>
                  Tautan ini menggunakan referensi rujukan yang disetujui mitra
                  tanpa menyertakan data pribadi Anda.
                </p>
              )}
          </div>
        )}
      </div>

      {/* Blok Data Anda (3 varian) */}
      <div className="mt-5">
        {disclosure.mode === "NO_PERSONAL_DATA" ? (
          <div className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] p-4">
            <div className="flex items-start gap-2.5">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <div className="text-sm">
                <p className="font-semibold text-[#0F766E]">
                  Tidak ada data pribadi yang dikirim
                </p>
                <p className="mt-1 text-[#115E59]">
                  Hanya referensi produk dan APERD.
                </p>
                <p className="mt-1.5 text-xs text-[#475569]">
                  Tidak pernah dikirim: {disclosure.neverForwardedSummary}
                </p>
              </div>
            </div>
          </div>
        ) : disclosure.mode === "APPROVED_LEGAL_BASIS" ? (
          <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#0D9488]" strokeWidth={2} aria-hidden="true" />
              <h3 className="font-heading text-sm font-semibold text-[#0F172A]">
                Informasi pemrosesan data
              </h3>
            </div>
            <dl className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-[#64748B]">Penerima</dt>
                <dd className="font-semibold text-[#0F172A]">
                  {disclosure.recipientShortName}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Tujuan</dt>
                <dd className="font-semibold text-[#0F172A]">
                  {disclosure.purposeLabel}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Dasar pemrosesan</dt>
                <dd className="font-semibold text-[#0F172A]">
                  {disclosure.legalBasisLabel}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Data / Versi</dt>
                <dd className="font-semibold text-[#0F172A] tabular-nums">
                  {disclosure.dataCategoryLabels.join(", ") || "Hanya referensi"} ·{" "}
                  {disclosure.noticeVersion}
                </dd>
              </div>
            </dl>
            <p className="mt-2.5 text-xs text-[#64748B]">
              Tidak pernah dikirim: {disclosure.neverForwardedSummary}
            </p>
          </div>
        ) : (
          <div
            className={`rounded-xl border-2 p-4 ${
              needsDecision
                ? "border-[#0F172A] bg-white"
                : "border-[#99F6E4] bg-[#F0FDFA]"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-heading text-sm font-bold text-[#0F172A]">
                Bagikan data ke {aperd.shortName}? (Pilihan Anda)
              </h3>
              <span className="shrink-0 rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-semibold text-[#475569] tabular-nums">
                {disclosure.noticeVersion}
              </span>
            </div>

            <dl className="mt-3 grid grid-cols-1 gap-2 rounded-lg bg-[#F8FAFC] p-3 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-[#64748B]">Penerima</dt>
                <dd className="font-semibold text-[#0F172A]">
                  {disclosure.recipientShortName}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Tujuan</dt>
                <dd className="font-semibold text-[#0F172A]">
                  {disclosure.purposeLabel}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[#64748B]">Data yang dibagikan jika Anda setuju</dt>
                <dd className="font-semibold text-[#0F172A]">
                  {disclosure.dataCategoryLabels.join(" dan ")}
                </dd>
              </div>
            </dl>

            <p className="mt-2 text-xs text-[#64748B]">
              Tidak pernah dikirim: {disclosure.neverForwardedSummary}
            </p>

            {disclosure.authorizationStatus === "ACCEPTED" ? (
              <div className="mt-3 flex flex-col gap-2 rounded-lg bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-semibold text-[#0F766E]">
                  Izin dicatat untuk {aperd.shortName} saja.
                </p>
                <button
                  type="button"
                  disabled={savingDecision}
                  onClick={() => onConsentDecision("REVOKE")}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F1F5F9]"
                >
                  Cabut izin
                </button>
              </div>
            ) : disclosure.authorizationStatus === "DECLINED" ? (
              <div className="mt-3 flex flex-col gap-2 rounded-lg bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-semibold text-[#334155]">
                  Data pribadi tidak akan dikirim. Anda tetap dapat melanjutkan.
                </p>
                <button
                  type="button"
                  disabled={savingDecision}
                  onClick={() => onConsentDecision("REVOKE")}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F1F5F9]"
                >
                  Ubah pilihan
                </button>
              </div>
            ) : (
              <div className="mt-4">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={savingDecision}
                    onClick={() => onConsentDecision("ACCEPT")}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#0F172A] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F1F5F9] disabled:opacity-60"
                  >
                    Izinkan kirim {disclosure.dataCategoryLabels.join(" & ").toLowerCase()}
                  </button>
                  <button
                    type="button"
                    disabled={savingDecision}
                    onClick={() => onConsentDecision("DECLINE")}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F1F5F9] disabled:opacity-60"
                  >
                    Tidak, lanjut tanpa data pribadi
                  </button>
                </div>
                <p className="mt-2.5 text-xs text-[#64748B]">
                  Tidak ada pilihan yang tercentang otomatis. Menolak tidak
                  menghalangi Anda melanjutkan.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Catatan Amber */}
      <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-xs text-[#92400E]">
        <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <p>
          Klik keluar dari OrcaPedia bukan bukti Anda sudah mendaftar atau
          bertransaksi. Hubungan referral tidak memengaruhi urutan atau data
          pada halaman perbandingan.
        </p>
      </div>

      {/* Actions */}
      <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onCancel}
          disabled={savingDecision}
          className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F1F5F9]"
        >
          Batalkan
        </button>
        <button
          type="button"
          onClick={onProceedToReady}
          disabled={needsDecision || savingDecision}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-6 text-sm font-semibold text-white transition hover:bg-[#0F766E] disabled:cursor-not-allowed disabled:bg-[#E2E8F0] disabled:text-[#64748B]"
        >
          {savingDecision ? (
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
          ) : (
            <>
              <span>Lanjut ke tahap akhir</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </>
          )}
        </button>
      </div>
      {needsDecision && (
        <p className="mt-2 flex items-center justify-end gap-1.5 text-xs font-medium text-[#92400E]">
          <AlertTriangle className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          <span>Pilih keputusan data Anda terlebih dahulu untuk melanjutkan.</span>
        </p>
      )}
    </section>
  );
}
