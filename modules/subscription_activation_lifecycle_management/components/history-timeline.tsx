"use client";

import { ChevronDown, History } from "lucide-react";
import { formatDateTimeWib } from "../lib/calendar-month";
import type { SubscriptionHistoryItemDTO } from "../types/subscription-lifecycle";

const EVENT_LABELS: Record<string, string> = {
  FREE_ASSIGNED: "Paket Free ditetapkan",
  ACTIVATED: "Langganan berbayar diaktifkan",
  RENEWED: "Langganan diperpanjang manual",
  UPGRADED: "Paket ditingkatkan",
  EXPIRED: "Masa aktif berakhir (Kedaluwarsa)",
  SUSPENDED: "Langganan ditangguhkan",
  REINSTATED: "Langganan dipulihkan",
  CANCELLED: "Langganan dibatalkan",
  TERMINATED: "Penetapan paket diakhiri",
  CORRECTED: "Koreksi administratif",
};

const SOURCE_LABELS: Record<string, string> = {
  PB02_EVENT: "Aktivasi Akun",
  PB17_COMMAND: "Pemenuhan Pesanan",
  LIFECYCLE_WORKER: "Sistem Masa Berlaku",
  ADMIN: "Administrator Berwenang",
  RECONCILIATION: "Rekonsiliasi Sistem",
};

/**
 * HistoryTimeline WF-20 §4:
 * Event append-only urut terbaru, bisa diaudit.
 */
export function HistoryTimeline({
  items,
}: {
  items: SubscriptionHistoryItemDTO[];
}) {
  return (
    <section
      aria-label="Riwayat status langganan"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6"
    >
      <details open className="group">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <History className="h-5 w-5 text-[#0D9488]" strokeWidth={2} />
            <div>
              <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                Riwayat Status Langganan
              </h2>
              <p className="text-xs text-[#475569]">
                Catatan riwayat permanen yang tidak dapat diubah untuk jejak audit.
              </p>
            </div>
          </div>
          <ChevronDown
            className="h-5 w-5 shrink-0 text-[#475569] transition-transform group-open:rotate-180 sm:hidden"
            strokeWidth={2}
          />
        </summary>

        {items.length === 0 ? (
          <p className="mt-4 text-sm text-[#475569]">
            Belum ada catatan perubahan status langganan.
          </p>
        ) : (
          <ol className="mt-5 space-y-4 border-l-2 border-[#E2E8F0] pl-4">
            {items.map((item) => (
              <li key={item.id} className="relative">
                <span
                  className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#0D9488]"
                  aria-hidden="true"
                />
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-[#0F172A]">
                    {EVENT_LABELS[item.eventType] ?? item.eventType}
                  </p>
                  <time className="text-xs text-[#475569] tabular-nums">
                    {formatDateTimeWib(item.createdAt)}
                  </time>
                </div>
                <p className="mt-0.5 text-xs text-[#475569]">
                  Sumber: {SOURCE_LABELS[item.sourceType] ?? item.sourceType} ·{" "}
                  {({
                      ORDER_FULFILLMENT: "Aktivasi Pesanan",
                      ACCOUNT_ACTIVATED_DEFAULT_FREE: "Paket Free Aktif Awal",
                      SUBSCRIPTION_EXPIRED: "Masa Aktif Berakhir",
                      PLAN_UPGRADED: "Upgrade Paket",
                      ADMIN_ADJUSTMENT: "Penyesuaian Admin",
                      MANUAL_RENEWAL: "Perpanjangan Manual",
                    } as Record<string, string>)[item.reasonCode] ?? item.reasonCode}
                </p>
                {item.note && (
                  <p className="mt-1 text-xs text-slate-600">{item.note}</p>
                )}
              </li>
            ))}
          </ol>
        )}
      </details>
    </section>
  );
}
