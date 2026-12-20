"use client";

import { Gauge } from "lucide-react";
import type {
  FfsLabAccessEvaluationDTO,
  FfsLabSessionDTO,
  FfsLabUsageLedgerEntryDTO,
} from "../types/ffs-lab-access";
import { SessionStatusBadge } from "./session-status-badge";

function formatShortDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

interface QuotaAndHistorySidebarProps {
  evaluation: FfsLabAccessEvaluationDTO;
  sessions: FfsLabSessionDTO[];
  usageLedger: FfsLabUsageLedgerEntryDTO[];
}

export function QuotaAndHistorySidebar({
  evaluation,
  sessions,
  usageLedger,
}: QuotaAndHistorySidebarProps) {
  const showQuotaMeter =
    evaluation.gateState === "ALLOWED_LIMITED" ||
    evaluation.gateState === "QUOTA_ZERO" ||
    (evaluation.gateState === "EXPIRED" && evaluation.packageCode === "PLUS");

  const limit = evaluation.limitValue ?? 3;
  const used = evaluation.sessionsUsed;
  const remaining =
    evaluation.gateState === "EXPIRED" ? null : Math.max(0, limit - used);

  return (
    <div className="space-y-4">
      {/* Kartu Kuota Sesi */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <h2 className="font-heading flex items-center gap-2 text-base font-semibold text-[#0F172A]">
          <Gauge strokeWidth={2} className="h-5 w-5 text-[#0D9488]" />
          Kuota sesi
        </h2>

        {showQuotaMeter ? (
          <>
            <div
              role="img"
              aria-label={`Terpakai ${used} dari ${limit} sesi`}
              className="mt-3 flex gap-1.5"
            >
              {Array.from({ length: limit }).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-3 flex-1 rounded-full ${
                    idx < used ? "bg-[#0F172A]" : "bg-[#0D9488]/25"
                  }`}
                />
              ))}
            </div>
            <div className="tabular-nums mt-2.5 flex justify-between text-sm text-[#0F172A]">
              <span>
                Terpakai <b>{used}/{limit}</b>
              </span>
              <span>
                Sisa <b>{remaining === null ? "—" : remaining}</b>
              </span>
            </div>
            <p className="mt-2 text-xs text-[#475569]">
              {evaluation.gateState === "EXPIRED"
                ? `Periode berakhir ${formatShortDate(evaluation.periodEndsAt)}.`
                : `Periode ${formatShortDate(evaluation.periodStartsAt)} – ${formatShortDate(evaluation.periodEndsAt)} · reset ${formatShortDate(evaluation.periodEndsAt)}. Tanpa rollover.`}
            </p>
          </>
        ) : evaluation.gateState === "ALLOWED_FULL" ? (
          <p className="mt-2 text-sm text-[#475569]">
            Akses penuh selama langganan aktif; tanpa batas 3 sesi. Fair-use dan
            keamanan tetap berlaku.
          </p>
        ) : (
          <p className="mt-2 text-sm text-[#475569]">
            Kuota sesi tersedia untuk paket Plus (3 sesi/periode). Paket Premium
            memperoleh akses penuh tanpa batas paket.
          </p>
        )}
      </div>

      {/* Accordion "Apa itu 1 sesi?" — terbuka default sesuai BR-25 */}
      <details
        open
        className="rounded-2xl border border-[#E2E8F0] bg-white px-5 py-2"
      >
        <summary className="font-heading flex min-h-12 cursor-pointer items-center text-base font-semibold text-[#0F172A]">
          Apa itu 1 sesi?
        </summary>
        <ul className="mb-3 mt-1 list-disc space-y-2 pl-5 text-sm text-[#475569]">
          <li>
            1 sesi = 1 workspace untuk 1 produk FFS yang berhasil siap.
          </li>
          <li>
            Kuota dipotong setelah workspace siap. Gagal memuat = tanpa
            potongan.
          </li>
          <li>
            Sesi berakhir saat ditutup atau 30 menit tanpa aktivitas.
          </li>
          <li>Menutup sesi tidak mengembalikan kuota.</li>
        </ul>
      </details>

      {/* Riwayat sesi + Ledger kuota (append-only) */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <h2 className="font-heading text-base font-semibold text-[#0F172A]">
          Riwayat sesi
        </h2>
        <ul className="mt-3 divide-y divide-[#E2E8F0]">
          {sessions.length > 0 ? (
            sessions.map((s) => (
              <li key={s.id} className="py-2.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="tabular-nums font-semibold text-[#0F172A]">
                    {s.sessionNumber}
                  </span>
                  <SessionStatusBadge status={s.sessionStatus} />
                </div>
                <p className="tabular-nums mt-1 text-xs text-[#475569]">
                  {s.productCategory} · {formatShortDate(s.startRequestedAt)} ·{" "}
                  {s.debited ? "Kuota −1" : "Tanpa potongan"}
                  {s.endReasonCode ? (
                    <>
                      {" "}
                      · <code className="text-[11px]">{s.endReasonCode}</code>
                    </>
                  ) : null}
                </p>
              </li>
            ))
          ) : (
            <li className="py-2 text-sm text-[#475569]">Belum ada sesi.</li>
          )}
        </ul>

        {showQuotaMeter && (
          <details className="mt-3 text-xs">
            <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-[#0D9488]">
              Ledger kuota (append-only)
            </summary>
            {usageLedger.length > 0 ? (
              <div className="mt-1 divide-y divide-[#E2E8F0]">
                {usageLedger.map((entry) => (
                  <div
                    key={entry.id}
                    className="tabular-nums flex items-center justify-between py-1.5 text-[#475569]"
                  >
                    <span>{entry.entryType}</span>
                    <span>
                      {entry.sessionNumber} ·{" "}
                      {entry.quantityDelta > 0
                        ? `+${entry.quantityDelta}`
                        : entry.quantityDelta}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-1.5 text-[#475569]">Kosong</p>
            )}
          </details>
        )}
      </div>
    </div>
  );
}
