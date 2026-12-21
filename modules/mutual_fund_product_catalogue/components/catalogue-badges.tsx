"use client";

import type {
  CatalogueDataMode,
  MutualFundCategoryCode,
} from "@prisma/client";
import { CATEGORY_SHORT_LABELS } from "../types/catalogue";
import { isPrototypeMode } from "@/shared/lib/app-mode";

export function formatCatalogueDate(iso: string | null | undefined): string {
  if (!iso) return "Belum tercatat";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Belum tercatat";
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function CategoryBadge({ code }: { code: MutualFundCategoryCode }) {
  return (
    <span className="inline-flex items-center rounded-md bg-[#0F172A]/5 px-2.5 py-1 text-[11px] font-semibold text-[#0F172A]">
      {CATEGORY_SHORT_LABELS[code]}
    </span>
  );
}

export function DataModeBadge({ mode }: { mode: CatalogueDataMode }) {
  if (mode === "DEMO") {
    if (!isPrototypeMode()) return null;
    return (
      <span className="inline-flex items-center rounded-md bg-[#F59E0B]/20 px-2.5 py-1 text-[11px] font-semibold text-[#92400E]">
        DEMO / SIMULASI
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md bg-[#0D9488]/15 px-2.5 py-1 text-[11px] font-semibold text-[#0F766E]">
      Terverifikasi
    </span>
  );
}
