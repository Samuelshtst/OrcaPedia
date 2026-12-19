"use client";

import { FileCheck2 } from "lucide-react";
import type { CatalogueProductDTO } from "../types/catalogue";
import {
  CategoryBadge,
  DataModeBadge,
  formatCatalogueDate,
} from "./catalogue-badges";

interface ProductCardProps {
  product: CatalogueProductDTO;
  onOpenDetail: (product: CatalogueProductDTO) => void;
  onOpenAperd: (product: CatalogueProductDTO) => void;
}

export function ProductCard({
  product,
  onOpenDetail,
  onOpenAperd,
}: ProductCardProps) {
  const sourceDate = formatCatalogueDate(
    product.sourceSummary.dataAsOf ?? product.updatedAt
  );
  const sourceLabel =
    product.dataMode === "DEMO"
      ? `${product.sourceSummary.sourceName} (simulasi)`
      : product.sourceSummary.sourceName;

  return (
    <article className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5 transition hover:border-[#CBD5E1] hover:shadow-md">
      <div className="flex flex-wrap items-center gap-2">
        <CategoryBadge code={product.categoryCode} />
        <DataModeBadge mode={product.dataMode} />
      </div>

      <h3 className="font-heading mt-3 text-lg font-semibold leading-snug text-[#0F172A]">
        {product.productName}
      </h3>

      <p className="mt-1 text-sm text-[#475569]">
        {product.investmentManager.displayName}
      </p>

      <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-[#475569]">
        <FileCheck2
          className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span>
          Sumber: {sourceLabel} · Diperbarui{" "}
          <span className="tabular-nums">{sourceDate}</span>
        </span>
      </p>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-5">
        <button
          type="button"
          onClick={() => onOpenDetail(product)}
          className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0F766E]"
        >
          Lihat Detail
        </button>
        <button
          type="button"
          onClick={() => onOpenAperd(product)}
          className="inline-flex min-h-[48px] items-center justify-center px-2 text-sm font-medium text-[#0D9488] underline underline-offset-4 hover:text-[#0F766E]"
        >
          Cek ketersediaan APERD
        </button>
      </div>
    </article>
  );
}
