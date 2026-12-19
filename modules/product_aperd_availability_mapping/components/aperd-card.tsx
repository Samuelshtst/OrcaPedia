"use client";

import { ArrowRight, ChevronDown } from "lucide-react";
import {
  APERD_PAYMENT_METHOD_LABELS,
  type ProductAperdAvailabilityItemDTO,
} from "../types/aperd-availability";
import {
  AvailabilityStatusBadge,
  formatAperdDate,
  formatTermsMoney,
} from "./status-badge";

export function AperdAvailabilityCard({
  item,
  onSelectHandoff,
}: {
  item: ProductAperdAvailabilityItemDTO;
  onSelectHandoff: (item: ProductAperdAvailabilityItemDTO) => void;
}) {
  const s = item.effectiveStatus;
  const terms = item.terms;

  const feeText = (() => {
    if (!terms) return "Tidak disediakan sumber";
    if (terms.feeTermsStatus === "NOT_APPLICABLE") return "Tidak berlaku";
    if (terms.feeTermsStatus === "CONFLICT_REVIEW")
      return "Sedang ditinjau (konflik sumber)";
    if (terms.feeTermsStatus === "PENDING_VERIFICATION")
      return "Menunggu verifikasi";
    if (
      terms.feeTermsStatus !== "PROVIDED" ||
      !terms.feeComponents ||
      terms.feeComponents.length === 0
    ) {
      return "Tidak disediakan sumber";
    }
    const subFee =
      terms.feeComponents.find((f) => f.feeType === "SUBSCRIPTION") ??
      terms.feeComponents[0];
    if (subFee.unit === "PERCENT") {
      return `${subFee.value.toLocaleString("id-ID")}%`;
    }
    const prefix =
      !subFee.currencyCode || subFee.currencyCode === "IDR"
        ? "Rp"
        : `${subFee.currencyCode} `;
    return `${prefix}${subFee.value.toLocaleString("id-ID", {
      maximumFractionDigits: 0,
    })}`;
  })();

  const paymentMethodsText = (() => {
    if (!terms) return "Tidak disediakan sumber";
    if (terms.paymentMethodsStatus === "NOT_APPLICABLE") return "Tidak berlaku";
    if (terms.paymentMethodsStatus === "CONFLICT_REVIEW")
      return "Sedang ditinjau";
    if (
      terms.paymentMethodsStatus !== "PROVIDED" ||
      !terms.aperdPaymentMethods ||
      terms.aperdPaymentMethods.length === 0
    ) {
      return "Tidak disediakan sumber";
    }
    return terms.aperdPaymentMethods
      .map((code) => APERD_PAYMENT_METHOD_LABELS[code] ?? code)
      .join(", ");
  })();

  return (
    <article
      className={`flex flex-col rounded-2xl border bg-white p-5 transition ${
        s === "AVAILABLE" ? "border-[#0D9488]/40" : "border-[#E2E8F0]"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-heading text-lg font-semibold leading-snug text-[#0F172A]">
          {item.aperd.displayName}
        </h3>
        <AvailabilityStatusBadge status={s} />
      </div>

      {s === "AVAILABLE" ? (
        <>
          <dl className="mt-3.5 space-y-1.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-[#475569]">Min. beli awal</dt>
              <dd className="text-right font-medium text-[#0F172A] tabular-nums">
                {terms
                  ? formatTermsMoney(
                      terms.initialMinimumAmount,
                      terms.minimumTermsStatus,
                      terms.currencyCode
                    )
                  : "Tidak disediakan sumber"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#475569]">Min. beli berikutnya</dt>
              <dd className="text-right font-medium text-[#0F172A] tabular-nums">
                {terms
                  ? formatTermsMoney(
                      terms.subsequentMinimumAmount,
                      terms.subsequentMinimumAmount === null &&
                        terms.minimumTermsStatus === "PROVIDED"
                        ? "NOT_PROVIDED"
                        : terms.minimumTermsStatus,
                      terms.currencyCode
                    )
                  : "Tidak disediakan sumber"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#475569]">Biaya pembelian</dt>
              <dd className="text-right font-medium text-[#0F172A] tabular-nums">
                {feeText}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#475569]">Pembayaran di APERD</dt>
              <dd className="text-right font-medium text-[#0F172A]">
                {paymentMethodsText}
              </dd>
            </div>
          </dl>
          <p className="mt-2.5 text-[11px] leading-relaxed text-[#64748B]">
            Ketentuan berlaku untuk APERD ini saja dan dapat berbeda di APERD
            lain. Nilai Rp0 hanya ditampilkan bila sumber menyatakannya secara
            eksplisit.
          </p>
        </>
      ) : s === "NOT_AVAILABLE" ? (
        <p className="mt-3 text-sm leading-relaxed text-[#334155]">
          Terverifikasi: produk ini{" "}
          <strong className="font-semibold text-[#0F172A]">
            tidak tersedia
          </strong>{" "}
          di APERD ini.
        </p>
      ) : s === "PENDING_VERIFICATION" ? (
        <p className="mt-3 text-sm leading-relaxed text-[#334155]">
          <strong className="font-semibold text-[#0F172A]">
            Menunggu verifikasi.
          </strong>{" "}
          Belum ada bukti memadai, jadi belum bisa dipastikan. Tidak ditampilkan
          sebagai tersedia.
        </p>
      ) : (
        <p className="mt-3 text-sm leading-relaxed text-[#334155]">
          <strong className="font-semibold text-[#0F172A]">
            Perlu pembaruan.
          </strong>{" "}
          Status sebelumnya sudah melewati masa berlaku (
          <span className="tabular-nums">
            {formatAperdDate(item.validUntil)}
          </span>
          ) atau sumbernya tidak lagi aktif, sehingga tidak ditampilkan sebagai
          terkini.
        </p>
      )}

      {(item.lastVerifiedAt || item.source) && (
        <details className="group mt-3 text-xs text-[#475569]">
          <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-2 font-medium text-[#0F172A]">
            <span>Sumber &amp; tanggal</span>
            <ChevronDown
              className="h-4 w-4 text-[#64748B] transition group-open:rotate-180"
              strokeWidth={2}
              aria-hidden="true"
            />
          </summary>
          <ul className="space-y-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 pb-3 tabular-nums">
            <li>
              <span className="text-[#64748B]">Sumber: </span>
              <span className="font-medium text-[#0F172A]">
                {item.source?.sourceName ?? "Tidak disediakan sumber"}
              </span>
            </li>
            <li>
              <span className="text-[#64748B]">Data as-of: </span>
              <span>{formatAperdDate(item.dataAsOf)}</span>
            </li>
            <li>
              <span className="text-[#64748B]">Diambil: </span>
              <span>{formatAperdDate(item.retrievedAt)}</span>
            </li>
            <li>
              <span className="text-[#64748B]">Diverifikasi: </span>
              <span>{formatAperdDate(item.lastVerifiedAt)}</span>
            </li>
            <li>
              <span className="text-[#64748B]">Berlaku s.d.: </span>
              <span>{formatAperdDate(item.validUntil)}</span>
            </li>
          </ul>
        </details>
      )}

      {s === "AVAILABLE" && item.eligibility.eligibleForHandoffCheck ? (
        <div className="mt-auto pt-3">
          <button
            type="button"
            onClick={() => onSelectHandoff(item)}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0F766E]"
          >
            <span>Lanjut ke {item.aperd.shortName}</span>
            <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </article>
  );
}
