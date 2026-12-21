"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, FlaskConical, RotateCcw } from "lucide-react";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import type {
  PurchaseSystemCondition,
  UserPackageScenario,
} from "../types/premium-content-purchase";

type PrototypeScenarioBarProps = {
  scenario: UserPackageScenario;
  condition: PurchaseSystemCondition;
  onScenarioChange: (next: UserPackageScenario) => void;
  onConditionChange: (next: PurchaseSystemCondition) => void;
  onResetDemo: () => void;
};

const packageOptions: { value: UserPackageScenario; label: string }[] = [
  { value: "visitor", label: "Visitor" },
  { value: "FREE", label: "Free" },
  { value: "BASIC_ACTIVE", label: "Basic aktif" },
  { value: "BASIC_EXPIRED", label: "Basic berakhir" },
  { value: "PLUS_WITH_CREDITS", label: "Plus (kredit ada)" },
  { value: "PLUS_NO_CREDITS", label: "Plus (kredit habis)" },
  { value: "PREMIUM_ACTIVE", label: "Premium aktif" },
];

const conditionOptions: { value: PurchaseSystemCondition; label: string }[] = [
  { value: "normal", label: "Normal (Rp5.000)" },
  { value: "price_changed", label: "Harga berubah (v2 Rp6.000)" },
  { value: "payment_pending", label: "Pending bayar" },
  { value: "offer_paused", label: "Offer dijeda" },
  { value: "unit_withheld", label: "Materi ditahan" },
  { value: "service_unavailable", label: "Layanan gagal (fail-closed)" },
];

export function PrototypeScenarioBar({
  scenario,
  condition,
  onScenarioChange,
  onConditionChange,
  onResetDemo,
}: PrototypeScenarioBarProps) {
  const [expanded, setExpanded] = useState(false);

  if (!isPrototypeMode()) {
    return null;
  }

  return (
    <section
      aria-label="Panel skenario simulasi PB-16"
      className="mb-5 rounded-2xl border border-[#E2E8F0] bg-white p-3 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#475569]">
          <FlaskConical className="h-4 w-4 text-[#F59E0B]" strokeWidth={2} />
          <span>Panel Simulasi PB-16 (hanya demo)</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-[#E2E8F0] px-3 text-xs font-semibold text-[#475569] hover:bg-[#F9FAFB]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
            Reset demo
          </button>
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex min-h-12 items-center gap-1.5 rounded-xl bg-[#F9FAFB] px-3 text-xs font-semibold text-[#0F172A] hover:bg-[#E2E8F0]/60"
          >
            {expanded ? "Tutup skenario" : "Ubah skenario"}
            {expanded ? (
              <ChevronUp className="h-4 w-4" strokeWidth={2} />
            ) : (
              <ChevronDown className="h-4 w-4" strokeWidth={2} />
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-3 space-y-3 border-t border-[#E2E8F0] pt-3">
          <div>
            <p className="mb-1.5 text-xs font-semibold text-[#475569]">Paket pengguna:</p>
            <div className="flex flex-wrap gap-1.5">
              {packageOptions.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={scenario === item.value}
                  onClick={() => onScenarioChange(item.value)}
                  className={`min-h-12 rounded-xl border px-3 text-xs font-semibold transition ${
                    scenario === item.value
                      ? "border-[#0F172A] bg-[#0F172A] text-white"
                      : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0D9488]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-[#475569]">Kondisi sistem:</p>
            <div className="flex flex-wrap gap-1.5">
              {conditionOptions.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={condition === item.value}
                  onClick={() => onConditionChange(item.value)}
                  className={`min-h-12 rounded-xl border px-3 text-xs font-semibold transition ${
                    condition === item.value
                      ? "border-[#0D9488] bg-[#0D9488] text-white"
                      : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0D9488]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
