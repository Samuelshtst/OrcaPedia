"use client";

import { useState } from "react";
import { Coins, Sparkles } from "lucide-react";
import { formatDateWib } from "../lib/calendar-month";
import type { PlusCreditSummaryDTO } from "../types/subscription-lifecycle";

const ENTRY_LABELS: Record<string, string> = {
  GRANT: "Pemberian kredit periode Plus",
  REDEEM: "Penukaran materi Level 3",
  EXPIRE: "Kredit tersisa kedaluwarsa",
  ADJUSTMENT: "Penyesuaian berwenang",
  REVERSAL: "Pembalikan kredit",
};

/**
 * CreditLedgerCard WF-20 §4:
 * Menampilkan saldo x / 3 kredit, daftar ledger append-only (Grant +3, Redeem -1, Expire -n),
 * tanpa rollover, dan tombol tukar disabled saat saldo 0 (AC-30).
 */
export function CreditLedgerCard({
  creditSummary,
  redeemableUnits,
  isRedeeming,
  onRedeem,
  isDemoSimulatedScenario,
}: {
  creditSummary: PlusCreditSummaryDTO;
  redeemableUnits: Array<{ id: string; unitCode: string; title: string; slug: string }>;
  isRedeeming: boolean;
  onRedeem: (learningUnitId: string) => void;
  isDemoSimulatedScenario: boolean;
}) {
  const [selectedUnitId, setSelectedUnitId] = useState<string>(
    redeemableUnits[0]?.id ?? ""
  );
  const [pickerOpen, setPickerOpen] = useState(false);

  const canRedeem =
    creditSummary.eligible &&
    creditSummary.remainingBalance > 0 &&
    !isRedeeming &&
    !isDemoSimulatedScenario;

  return (
    <section
      aria-label="Kredit materi Level 3 paket Plus"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
            Kredit Level 3 (Plus)
          </p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#0F172A] tabular-nums">
            {creditSummary.remainingBalance}{" "}
            <span className="text-base font-medium text-[#475569]">
              / {creditSummary.grantedTotal} kredit
            </span>
          </p>
        </div>
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-[#0D9488]">
          <Coins className="h-5 w-5" strokeWidth={2} />
        </div>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-[#475569]">
        {creditSummary.remainingBalance === 0
          ? "Kredit periode ini sudah terpakai. Kredit baru tersedia di periode berikutnya."
          : "3 kredit per periode. Kredit yang tidak dipakai kedaluwarsa saat periode berakhir."}
      </p>

      {creditSummary.expiresAt && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-1 rounded-lg bg-[#F9FAFB] px-3 py-2 text-xs text-[#475569]">
          <span className="tabular-nums">
            Kedaluwarsa {formatDateWib(creditSummary.expiresAt)}
          </span>
          <span className="font-semibold text-[#0F172A]">Tidak rollover</span>
        </div>
      )}

      {/* Tombol Tukar Kredit (disabled bila saldo 0) */}
      <div className="mt-4">
        {!pickerOpen ? (
          <button
            type="button"
            disabled={!canRedeem}
            onClick={() => setPickerOpen(true)}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            <Sparkles className="h-4 w-4" strokeWidth={2} />
            {creditSummary.remainingBalance === 0
              ? "Kredit Habis"
              : isDemoSimulatedScenario
                ? "Tukar Kredit (Mode Pratinjau)"
                : "Tukar 1 Kredit Level 3"}
          </button>
        ) : (
          <div className="space-y-3 rounded-xl border border-teal-200 bg-teal-50/40 p-3">
            <label className="block text-xs font-semibold text-[#0F172A]">
              Pilih materi Level 3 yang ingin dibuka:
              <select
                value={selectedUnitId}
                onChange={(e) => setSelectedUnitId(e.target.value)}
                className="mt-1.5 min-h-[48px] w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs text-[#0F172A]"
              >
                {redeemableUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.title}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!selectedUnitId || isRedeeming}
                onClick={() => {
                  onRedeem(selectedUnitId);
                  setPickerOpen(false);
                }}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-[#0D9488] px-3 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
              >
                {isRedeeming ? "Menukar..." : "Konfirmasi Tukar"}
              </button>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#475569] hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Append-only Ledger Entries */}
      {creditSummary.entries.length > 0 && (
        <div className="mt-4 border-t border-[#E2E8F0] pt-3">
          <p className="text-xs font-semibold text-[#0F172A]">
            Mutasi Kredit Periode Ini
          </p>
          <ul className="mt-2 space-y-2">
            {creditSummary.entries.map((entry) => {
              const isPositive = entry.quantityDelta > 0;
              return (
                <li
                  key={entry.id}
                  className="flex items-start justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-medium text-[#0F172A]">
                      {ENTRY_LABELS[entry.entryType] ?? entry.entryType}
                    </p>
                    <p className="text-[11px] text-[#475569] tabular-nums">
                      {formatDateWib(entry.createdAt)}
                      {entry.sourceReference ? ` · ${entry.sourceReference}` : ""}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 font-semibold tabular-nums ${
                      isPositive
                        ? "bg-teal-50 text-[#0D9488]"
                        : entry.entryType === "EXPIRE"
                          ? "bg-slate-100 text-[#475569]"
                          : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {isPositive ? `+${entry.quantityDelta}` : entry.quantityDelta}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
