"use client";

import { ArrowUpRight, RefreshCw } from "lucide-react";
import type { ComparisonProviderRowDTO } from "../types/comparison";
import {
  ComparisonStatusBadge,
  FeeFieldCell,
  MoneyFieldCell,
  PaymentMethodsCell,
  SourceMetadataCell,
} from "./comparison-badges";

export function ComparisonCards({
  providers,
  showSourceDetail,
  onSelectProceed,
  onRetryPartial,
}: {
  providers: ComparisonProviderRowDTO[];
  showSourceDetail: boolean;
  onSelectProceed: (provider: ComparisonProviderRowDTO) => void;
  onRetryPartial: () => void;
}) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {providers.map((p) => {
        const initial = p.shortName.charAt(0).toUpperCase();
        return (
          <article
            key={p.aperdId}
            className={`flex flex-col rounded-2xl border bg-white p-5 ${
              p.effectiveStatus === "AVAILABLE"
                ? "border-[#0D9488]/40"
                : p.effectiveStatus === "SERVICE_UNAVAILABLE"
                  ? "border-dashed border-[#94A3B8] bg-[#F8FAFC]"
                  : "border-[#E2E8F0]"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#0F172A] font-heading text-sm font-bold text-white">
                  {initial}
                </span>
                <div>
                  <h3 className="font-heading text-base font-bold text-[#0F172A]">
                    {p.displayName}
                  </h3>
                  <p className="text-xs text-[#64748B]">{p.aperdCode}</p>
                </div>
              </div>
              <ComparisonStatusBadge status={p.effectiveStatus} compact />
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-[#475569]">
              {p.statusReason}
            </p>

            <dl className="mt-4 space-y-3 border-t border-[#E2E8F0] pt-4 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-[#475569]">Min. pembelian awal</dt>
                <dd className="text-right">
                  <MoneyFieldCell field={p.terms.minimumInitial} />
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-[#475569]">Min. pembelian berikutnya</dt>
                <dd className="text-right">
                  <MoneyFieldCell field={p.terms.minimumSubsequent} />
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-[#475569]">Biaya pembelian</dt>
                <dd className="text-right">
                  <FeeFieldCell field={p.terms.feeSubscription} />
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-[#475569]">Biaya penjualan kembali</dt>
                <dd className="text-right">
                  <FeeFieldCell field={p.terms.feeRedemption} />
                </dd>
              </div>
              <div>
                <dt className="mb-1.5 text-[#475569]">
                  Metode pembayaran di APERD
                </dt>
                <dd>
                  <PaymentMethodsCell field={p.terms.paymentMethods} />
                </dd>
              </div>
              <div className="border-t border-[#E2E8F0] pt-3">
                <dt className="mb-1 text-xs font-medium text-[#475569]">
                  Sumber &amp; waktu (min. pembelian)
                </dt>
                <dd>
                  <SourceMetadataCell
                    meta={p.sourceMetadata.minimumPurchase}
                    expanded={showSourceDetail}
                  />
                </dd>
              </div>
              <div>
                <dt className="mb-1 text-xs font-medium text-[#475569]">
                  Sumber &amp; waktu (biaya)
                </dt>
                <dd>
                  <SourceMetadataCell
                    meta={p.sourceMetadata.fees}
                    expanded={showSourceDetail}
                  />
                </dd>
              </div>
            </dl>

            <div className="mt-auto pt-4">
              {p.effectiveStatus === "SERVICE_UNAVAILABLE" ? (
                <button
                  type="button"
                  onClick={onRetryPartial}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F1F5F9]"
                >
                  <RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>Muat ulang</span>
                </button>
              ) : p.handoffContext.eligible ? (
                <button
                  type="button"
                  onClick={() => onSelectProceed(p)}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0F766E]"
                >
                  <span>Lanjut ke {p.shortName}</span>
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  className="inline-flex min-h-[48px] w-full cursor-not-allowed items-center justify-center rounded-xl bg-[#E2E8F0] px-4 text-sm font-semibold text-[#64748B]"
                >
                  Belum dapat dilanjutkan
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
