"use client";

import { useState } from "react";
import {
  ChevronDown,
  CloudOff,
  Hourglass,
  Info,
  Landmark,
  QrCode,
  TriangleAlert,
  Wallet,
  Wrench,
} from "lucide-react";
import type {
  EvaluatedPaymentMethod,
  PaymentMethodType,
} from "../types/payment-method";
import { formatMethodTypeLabel } from "../data/payment-method-catalog";
import { DemoBadge, FeeDisclosure } from "./status-badges";
import { PlannedChannelsModal } from "./payment-method-modals";

function MethodTypeIcon({ type }: { type: PaymentMethodType }) {
  switch (type) {
    case "QRIS":
      return <QrCode className="h-5 w-5" strokeWidth={2} />;
    case "VIRTUAL_ACCOUNT":
      return <Landmark className="h-5 w-5" strokeWidth={2} />;
    case "E_WALLET":
    case "SIMULATED":
      return <Wallet className="h-5 w-5" strokeWidth={2} />;
  }
}

export function SkeletonList() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat daftar metode pembayaran"
      className="space-y-3"
    >
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="h-24 animate-pulse rounded-xl border border-[#E2E8F0] bg-[#E2E8F0]/70"
        />
      ))}
    </div>
  );
}

export function ScopeDisclaimer() {
  return (
    <div className="flex gap-3 rounded-xl border border-[#F59E0B]/50 bg-white p-4 text-sm text-[#0F172A]">
      <TriangleAlert
        className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]"
        strokeWidth={2}
      />
      <p className="leading-relaxed">
        <strong className="font-semibold">Hanya untuk layanan OrcaPedia.</strong>{" "}
        Pembayaran ini bukan pembelian unit reksa dana. Investasi dilakukan di
        APERD pilihan Anda.
      </p>
    </div>
  );
}

export function UserPaymentSelector({
  eligible,
  unavailable,
  selectedMethodId,
  onSelectMethod,
  loading = false,
  serviceError = false,
  onRetry,
  alertMessage,
  showDemoBanner = false,
  compact = false,
}: {
  eligible: EvaluatedPaymentMethod[];
  unavailable: EvaluatedPaymentMethod[];
  selectedMethodId: string | null;
  onSelectMethod: (methodId: string) => void;
  loading?: boolean;
  serviceError?: boolean;
  onRetry?: () => void;
  alertMessage?: string | null;
  showDemoBanner?: boolean;
  compact?: boolean;
}) {
  const [plannedModalOpen, setPlannedModalOpen] = useState(false);

  const handleRadioKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>,
    index: number,
  ) => {
    if (eligible.length === 0) return;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      const next = eligible[(index + 1) % eligible.length];
      onSelectMethod(next.method.id);
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      const prev = eligible[(index - 1 + eligible.length) % eligible.length];
      onSelectMethod(prev.method.id);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelectMethod(eligible[index].method.id);
    }
  };

  return (
    <div className="space-y-4">
      {showDemoBanner && (
        <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[#F59E0B]/50 bg-[#FFFBEB] p-3.5 text-sm text-[#0F172A]">
          <DemoBadge />
          <span>
            Tidak ada dana yang ditransfer dan tidak ada instruksi pembayaran
            sungguhan.
          </span>
        </div>
      )}

      {alertMessage && (
        <div
          role="alert"
          className="flex gap-3 rounded-xl border border-[#F59E0B] bg-[#FFFBEB] p-3.5 text-sm text-[#92400E]"
        >
          <TriangleAlert
            className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]"
            strokeWidth={2}
          />
          <div>
            <span>{alertMessage}</span>{" "}
            <code className="rounded bg-white/80 px-1.5 py-0.5 text-xs font-semibold">
              PAYMENT_METHOD_INACTIVE
            </code>
          </div>
        </div>
      )}

      {loading ? (
        <SkeletonList />
      ) : serviceError ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 text-center">
          <CloudOff
            className="mx-auto h-8 w-8 text-[#475569]"
            strokeWidth={2}
          />
          <p className="mt-2 font-heading text-base font-bold text-[#0F172A]">
            Daftar metode belum dapat dimuat.
          </p>
          <p className="mt-1 text-sm text-[#475569]">
            Pesanan Anda tetap tersimpan. Sistem tidak menggunakan daftar lama
            (fail-closed).{" "}
            <code className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-xs">
              PAYMENT_METHOD_UNAVAILABLE
            </code>
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0F172A] px-5 text-sm font-semibold text-white hover:bg-[#1E293B]"
            >
              Coba lagi
            </button>
          )}
        </div>
      ) : eligible.length === 0 ? (
        <div className="dots rounded-xl border border-[#E2E8F0] bg-white p-8 text-center">
          <Hourglass
            className="mx-auto h-8 w-8 text-[#F59E0B]"
            strokeWidth={2}
          />
          <h3 className="mt-2 font-heading text-base font-bold text-[#0F172A]">
            Metode pembayaran belum tersedia sementara.
          </h3>
          <p className="mt-1 text-sm text-[#475569]">
            Pesanan Anda tetap tersimpan; coba lagi beberapa saat.
          </p>
        </div>
      ) : (
        <div
          role="radiogroup"
          aria-label="Metode pembayaran"
          className="space-y-3"
        >
          {eligible.map(({ method }, index) => {
            const isSelected = selectedMethodId === method.id;
            const isDemo = method.checkoutMode === "SIMULATED";

            return (
              <div
                key={method.id}
                role="radio"
                aria-checked={isSelected}
                tabIndex={isSelected || (selectedMethodId === null && index === 0) ? 0 : -1}
                onClick={() => onSelectMethod(method.id)}
                onKeyDown={(event) => handleRadioKeyDown(event, index)}
                className={`flex min-h-16 cursor-pointer items-start gap-3.5 rounded-xl border bg-white p-4 transition ${
                  isSelected
                    ? "border-2 border-[#0D9488] shadow-[0_0_0_2px_rgba(13,148,136,0.16)]"
                    : "border-[#E2E8F0] hover:border-[#0D9488]/60"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`mt-2.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                    isSelected ? "border-[#0D9488]" : "border-[#94A3B8]"
                  }`}
                >
                  {isSelected && (
                    <span className="h-2.5 w-2.5 rounded-full bg-[#0D9488]" />
                  )}
                </span>

                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#0F172A] text-white">
                  <MethodTypeIcon type={method.methodType} />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading text-base font-bold text-[#0F172A]">
                      {method.displayName}
                    </span>
                    <span className="rounded border border-[#E2E8F0] px-1.5 py-0.5 text-xs text-[#475569]">
                      {formatMethodTypeLabel(method.methodType)}
                    </span>
                    {isDemo && <DemoBadge compact />}
                  </div>

                  <div className="mt-1">
                    <FeeDisclosure userFeeAmount={method.userFeeAmount} />
                  </div>

                  <p className="mt-0.5 text-xs text-[#475569]">
                    Instruksi berlaku ± {method.instructionExpiryLabel}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Kanal sementara tidak tersedia (collapsible, alasan umum tanpa detail provider) */}
      {!loading && !serviceError && unavailable.length > 0 && (
        <details className="group rounded-xl border border-[#E2E8F0] bg-white p-4">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm font-semibold text-[#0F172A]">
            <span>
              Kanal sementara tidak tersedia ({unavailable.length})
            </span>
            <ChevronDown
              className="h-4 w-4 text-[#475569] transition group-open:rotate-180"
              strokeWidth={2}
            />
          </summary>
          <ul className="mt-2 space-y-2 border-t border-[#E2E8F0] pt-3 text-sm text-[#475569]">
            {unavailable.map(({ method, publicReason }) => (
              <li key={method.id} className="flex items-start gap-2.5">
                <Wrench
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
                  strokeWidth={2}
                />
                <span>
                  <strong className="font-semibold text-[#0F172A]">
                    {method.displayName}
                  </strong>{" "}
                  — {publicReason}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setPlannedModalOpen(true)}
          className="inline-flex min-h-12 items-center gap-1.5 text-sm font-semibold text-[#0D9488] hover:underline"
        >
          <Info className="h-4 w-4" strokeWidth={2} />
          Lihat rencana kanal pembayaran
        </button>
      </div>

      {!compact && <ScopeDisclaimer />}

      <PlannedChannelsModal
        open={plannedModalOpen}
        onClose={() => setPlannedModalOpen(false)}
      />
    </div>
  );
}
