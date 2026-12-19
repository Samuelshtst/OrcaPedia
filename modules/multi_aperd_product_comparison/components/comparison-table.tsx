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

export function ComparisonTable({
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
    <div className="overflow-x-auto rounded-2xl border border-[#E2E8F0] bg-white">
      <table className="w-full min-w-[680px] border-separate border-spacing-0 text-left text-sm">
        <thead>
          <tr className="bg-[#F8FAFC]">
            <th
              scope="col"
              className="sticky left-0 z-10 w-[210px] min-w-[180px] border-b border-r border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 font-heading text-xs font-bold uppercase tracking-wide text-[#475569]"
            >
              Kriteria
            </th>
            {providers.map((p) => {
              const initial = p.shortName.charAt(0).toUpperCase();
              return (
                <th
                  key={p.aperdId}
                  scope="col"
                  className={`min-w-[200px] border-b border-[#E2E8F0] px-4 py-3.5 align-top ${
                    p.effectiveStatus === "SERVICE_UNAVAILABLE"
                      ? "bg-[#F8FAFC]"
                      : "bg-white"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#0F172A] font-heading text-sm font-bold text-white">
                      {initial}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-heading text-sm font-bold text-[#0F172A]">
                        {p.shortName}
                      </div>
                      <div className="text-[11px] font-normal text-[#64748B]">
                        {p.aperdCode}
                      </div>
                    </div>
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {/* 1. Status ketersediaan */}
          <tr>
            <th
              scope="row"
              className="sticky left-0 z-10 border-b border-r border-[#E2E8F0] bg-white px-4 py-3.5 font-medium text-[#475569]"
            >
              Status ketersediaan
            </th>
            {providers.map((p) => (
              <td
                key={p.aperdId}
                className="border-b border-[#E2E8F0] px-4 py-3.5 align-top"
              >
                <ComparisonStatusBadge status={p.effectiveStatus} />
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#64748B]">
                  {p.statusReason}
                </p>
              </td>
            ))}
          </tr>

          {/* 2. Minimum pembelian awal */}
          <tr>
            <th
              scope="row"
              className="sticky left-0 z-10 border-b border-r border-[#E2E8F0] bg-white px-4 py-3.5 font-medium text-[#475569]"
            >
              Min. pembelian awal
            </th>
            {providers.map((p) => (
              <td
                key={p.aperdId}
                className="border-b border-[#E2E8F0] px-4 py-3.5 align-top"
              >
                <MoneyFieldCell field={p.terms.minimumInitial} />
              </td>
            ))}
          </tr>

          {/* 3. Minimum pembelian berikutnya */}
          <tr>
            <th
              scope="row"
              className="sticky left-0 z-10 border-b border-r border-[#E2E8F0] bg-white px-4 py-3.5 font-medium text-[#475569]"
            >
              Min. pembelian berikutnya
            </th>
            {providers.map((p) => (
              <td
                key={p.aperdId}
                className="border-b border-[#E2E8F0] px-4 py-3.5 align-top"
              >
                <MoneyFieldCell field={p.terms.minimumSubsequent} />
              </td>
            ))}
          </tr>

          {/* 4. Biaya pembelian */}
          <tr>
            <th
              scope="row"
              className="sticky left-0 z-10 border-b border-r border-[#E2E8F0] bg-white px-4 py-3.5 font-medium text-[#475569]"
            >
              Biaya pembelian
            </th>
            {providers.map((p) => (
              <td
                key={p.aperdId}
                className="border-b border-[#E2E8F0] px-4 py-3.5 align-top"
              >
                <FeeFieldCell field={p.terms.feeSubscription} />
              </td>
            ))}
          </tr>

          {/* 5. Biaya penjualan kembali */}
          <tr>
            <th
              scope="row"
              className="sticky left-0 z-10 border-b border-r border-[#E2E8F0] bg-white px-4 py-3.5 font-medium text-[#475569]"
            >
              Biaya penjualan kembali
            </th>
            {providers.map((p) => (
              <td
                key={p.aperdId}
                className="border-b border-[#E2E8F0] px-4 py-3.5 align-top"
              >
                <FeeFieldCell field={p.terms.feeRedemption} />
              </td>
            ))}
          </tr>

          {/* 6. Metode pembayaran di APERD */}
          <tr>
            <th
              scope="row"
              className="sticky left-0 z-10 border-b border-r border-[#E2E8F0] bg-white px-4 py-3.5 font-medium text-[#475569]"
            >
              <span>Metode pembayaran di APERD</span>
              <span className="mt-0.5 block text-[11px] font-normal text-[#64748B]">
                Bukan pembayaran langganan OrcaPedia
              </span>
            </th>
            {providers.map((p) => (
              <td
                key={p.aperdId}
                className="border-b border-[#E2E8F0] px-4 py-3.5 align-top"
              >
                <PaymentMethodsCell field={p.terms.paymentMethods} />
              </td>
            ))}
          </tr>

          {/* 7. Sumber & waktu (min. pembelian) */}
          <tr>
            <th
              scope="row"
              className="sticky left-0 z-10 border-b border-r border-[#E2E8F0] bg-white px-4 py-3.5 font-medium text-[#475569]"
            >
              Sumber &amp; waktu (min. pembelian)
            </th>
            {providers.map((p) => (
              <td
                key={p.aperdId}
                className="border-b border-[#E2E8F0] px-4 py-3.5 align-top"
              >
                <SourceMetadataCell
                  meta={p.sourceMetadata.minimumPurchase}
                  expanded={showSourceDetail}
                />
              </td>
            ))}
          </tr>

          {/* 8. Sumber & waktu (biaya) */}
          <tr>
            <th
              scope="row"
              className="sticky left-0 z-10 border-b border-r border-[#E2E8F0] bg-white px-4 py-3.5 font-medium text-[#475569]"
            >
              Sumber &amp; waktu (biaya)
            </th>
            {providers.map((p) => (
              <td
                key={p.aperdId}
                className="border-b border-[#E2E8F0] px-4 py-3.5 align-top"
              >
                <SourceMetadataCell
                  meta={p.sourceMetadata.fees}
                  expanded={showSourceDetail}
                />
              </td>
            ))}
          </tr>

          {/* 9. Langkah berikutnya */}
          <tr>
            <th
              scope="row"
              className="sticky left-0 z-10 border-r border-[#E2E8F0] bg-white px-4 py-4 font-medium text-[#475569]"
            >
              Langkah berikutnya
            </th>
            {providers.map((p) => (
              <td key={p.aperdId} className="px-4 py-4 align-top">
                {p.effectiveStatus === "SERVICE_UNAVAILABLE" ? (
                  <button
                    type="button"
                    onClick={onRetryPartial}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F1F5F9]"
                  >
                    <RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    <span>Muat ulang</span>
                  </button>
                ) : p.handoffContext.eligible ? (
                  <button
                    type="button"
                    onClick={() => onSelectProceed(p)}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#0D9488] px-3 text-sm font-semibold text-white transition hover:bg-[#0F766E]"
                  >
                    <span className="truncate">Lanjut ke {p.shortName}</span>
                    <ArrowUpRight
                      className="h-4 w-4 shrink-0"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </button>
                ) : (
                  <div>
                    <button
                      type="button"
                      disabled
                      className="inline-flex min-h-[48px] w-full cursor-not-allowed items-center justify-center rounded-xl bg-[#E2E8F0] px-3 text-xs font-semibold text-[#64748B]"
                    >
                      Belum dapat dilanjutkan
                    </button>
                    <p className="mt-1.5 text-[11px] leading-snug text-[#64748B]">
                      {p.statusReason}
                    </p>
                  </div>
                )}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
