"use client";

import Link from "next/link";
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  RotateCcw,
  SearchCheck,
  TriangleAlert,
} from "lucide-react";
import { formatDateTimeId, formatRupiah } from "@/shared/lib/format";
import type { PaymentAttemptDTO } from "../types/payment-processing";
import { PaymentStatusBadge } from "./payment-status-badge";

export function ResultAndReceiptPanel({
  attempt,
  orderStatus,
  isDemoMode,
  onRetryNewMethod,
}: {
  attempt: PaymentAttemptDTO;
  orderStatus?: string;
  isDemoMode: boolean;
  onRetryNewMethod: () => void;
}) {
  const isFulfilled = orderStatus === "COMPLETED";
  const isReview =
    attempt.paymentStatus === "REVIEW_REQUIRED" ||
    (attempt.paymentStatus === "SUCCESS" && attempt.latePayment);

  if (attempt.paymentStatus === "SUCCESS" && !isReview) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-teal-200 bg-white p-6">
          <div className="flex items-start gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-teal-50 text-[#0D9488]">
              <CheckCircle2 className="h-7 w-7" strokeWidth={2} />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading text-xl font-bold text-[#0F172A]">
                  Pembayaran Terverifikasi
                </h2>
                <PaymentStatusBadge status="SUCCESS" />
                {isDemoMode && (
                  <span className="rounded-full bg-[#0F172A] px-2.5 py-0.5 text-[11px] font-semibold text-[#F59E0B]">
                    DEMO
                  </span>
                )}
              </div>
              <p className="text-sm text-[#475569]">
                {isFulfilled
                  ? attempt.orderType === "SUBSCRIPTION"
                    ? "Pembayaran Anda telah terverifikasi dan paket langganan Anda sudah aktif."
                    : "Pembayaran Anda telah terverifikasi dan materi sudah tersedia di My Library."
                  : "Pembayaran Anda telah terverifikasi. Pesanan sedang diproses untuk mengaktifkan layanan Anda."}
              </p>
            </div>
          </div>

          {/* C13 Receipt Card */}
          <div className="mt-5 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Bukti Verifikasi Pembayaran
            </p>
            <dl className="grid gap-2.5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#475569]">No. Referensi Pembayaran</dt>
                <dd className="font-semibold text-[#0F172A] tabular-nums">
                  {attempt.paymentAttemptNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#475569]">Ref. Penyedia</dt>
                <dd className="font-semibold text-[#0F172A] tabular-nums">
                  {attempt.providerPaymentReference ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#475569]">Metode Pembayaran</dt>
                <dd className="font-medium text-[#0F172A]">
                  {attempt.paymentMethodNameSnapshot}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#475569]">Waktu Terverifikasi</dt>
                <dd className="font-medium text-[#0F172A] tabular-nums">
                  {attempt.verifiedAt ? formatDateTimeId(attempt.verifiedAt) : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#475569]">Nominal</dt>
                <dd className="font-heading text-base font-bold text-[#0F172A] tabular-nums">
                  {formatRupiah(attempt.amount)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#475569]">Tingkat Verifikasi</dt>
                <dd className="font-medium text-[#0D9488]">
                  {({
                    NOT_VERIFIED: "Belum Terverifikasi",
                    SIGNATURE_VERIFIED: "Tanda Tangan Terverifikasi",
                    PROVIDER_CONFIRMED: "Terkonfirmasi Penyedia",
                    REVIEW_CONFIRMED: "Terkonfirmasi Peninjau",
                  } as Record<string, string>)[attempt.verificationLevel] ?? attempt.verificationLevel}
                </dd>
              </div>
            </dl>
            <p className="mt-3 border-t border-[#E2E8F0] pt-2.5 text-[11px] text-[#475569]">
              Faktur dan rincian item dikelola pada pesanan {attempt.orderNumberSnapshot}.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            {isFulfilled && attempt.orderType === "SUBSCRIPTION" ? (
              <>
                <Link
                  href="/ffs-lab"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-teal-700"
                >
                  Buka FFS Lab
                  <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </Link>
                <Link
                  href="/akun/langganan"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
                >
                  Kelola Langganan
                </Link>
              </>
            ) : attempt.orderType === "SUBSCRIPTION" ? (
              <Link
                href="/akun/langganan"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-teal-700"
              >
                Kelola & Aktifkan Langganan
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </Link>
            ) : null}
            <Link
              href={
                isFulfilled && attempt.orderType === "CONTENT_PURCHASE"
                  ? "/my-library"
                  : "/checkout"
              }
              className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-5 text-sm font-semibold transition ${
                attempt.orderType === "SUBSCRIPTION"
                  ? "border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50"
                  : "bg-[#0D9488] text-white hover:bg-teal-700"
              }`}
            >
              {isFulfilled && attempt.orderType === "CONTENT_PURCHASE"
                ? "Buka My Library"
                : "Lihat Status Pesanan"}
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
            >
              Ke Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isReview) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-white p-6">
        <div className="flex items-start gap-4">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber-50 text-[#F59E0B]">
            <SearchCheck className="h-7 w-7" strokeWidth={2} />
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-heading text-xl font-bold text-[#0F172A]">
                Pembayaran Anda Sedang Diperiksa
              </h2>
              <PaymentStatusBadge
                status={attempt.paymentStatus}
                latePayment={attempt.latePayment}
                reviewReasonCode={attempt.reviewReasonCode}
              />
            </div>
            <p className="text-sm text-[#475569]">
              Dana tidak hilang — tim kami sedang menindaklanjuti{" "}
              {attempt.latePayment
                ? "pembayaran yang diterima setelah batas waktu pesanan berakhir"
                : "ketidakcocokan data verifikasi"}
              . Aktivasi otomatis ditahan sementara sampai pemeriksaan selesai.
              Simpan nomor referensi berikut.
            </p>
          </div>
        </div>

        <dl className="mt-5 grid gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-amber-900/70">Ref. Percobaan</dt>
            <dd className="font-semibold text-[#0F172A] tabular-nums">
              {attempt.paymentAttemptNumber}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-amber-900/70">Ref. Penyedia</dt>
            <dd className="font-semibold text-[#0F172A] tabular-nums">
              {attempt.providerPaymentReference ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-amber-900/70">Alasan Pemeriksaan</dt>
            <dd className="font-medium text-amber-900">
              {attempt.reviewReasonCode ?? "LATE_PAYMENT_REVIEW"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-amber-900/70">Nominal</dt>
            <dd className="font-semibold text-[#0F172A] tabular-nums">
              {formatRupiah(attempt.amount)}
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/checkout"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
          >
            Kembali ke Riwayat Pesanan
          </Link>
        </div>
      </div>
    );
  }

  // FAILED, EXPIRED, atau CANCELED (Amber / Slate — tanpa warna merah)
  const variant =
    attempt.paymentStatus === "FAILED"
      ? {
          icon: TriangleAlert,
          iconBg: "bg-amber-50 text-[#F59E0B]",
          title: "Pembayaran Belum Berhasil",
          desc: "Belum ada akses yang diaktifkan. Jika saldo Anda sempat terpotong, hubungi bantuan dengan nomor referensi ini.",
        }
      : attempt.paymentStatus === "EXPIRED"
        ? {
            icon: Clock,
            iconBg: "bg-slate-100 text-[#475569]",
            title: "Waktu Pembayaran Habis",
            desc: "Instruksi pembayaran ini telah kedaluwarsa dan tidak boleh dipakai lagi. Silakan buat percobaan baru.",
          }
        : {
            icon: Ban,
            iconBg: "bg-slate-100 text-[#475569]",
            title: "Pembayaran Dibatalkan",
            desc: "Tidak ada pembayaran yang dicatat dan belum ada akses yang diaktifkan.",
          };

  const Icon = variant.icon;

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
      <div className="flex items-start gap-4">
        <div
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${variant.iconBg}`}
        >
          <Icon className="h-6 w-6" strokeWidth={2} />
        </div>
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-xl font-bold text-[#0F172A]">
              {variant.title}
            </h2>
            <PaymentStatusBadge status={attempt.paymentStatus} />
          </div>
          <p className="text-sm text-[#475569]">{variant.desc}</p>
          <p className="text-xs text-[#475569] tabular-nums">
            Ref. Percobaan:{" "}
            <strong className="text-[#0F172A]">{attempt.paymentAttemptNumber}</strong>{" "}
            · Percobaan sebelumnya tetap tersimpan di tab Riwayat.
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onRetryNewMethod}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-teal-700"
        >
          <RotateCcw className="h-4 w-4" strokeWidth={2} />
          Coba Lagi dengan Metode Lain
        </button>
      </div>
    </div>
  );
}
