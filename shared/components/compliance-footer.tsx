"use client";

import type { ReactNode } from "react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import type { LayoutMaxWidth } from "./site-header";

const MAX_W_CLASS: Record<LayoutMaxWidth, string> = {
  "6xl": "max-w-6xl",
  "7xl": "max-w-7xl",
  "1400": "max-w-[1400px]",
};

type ComplianceFooterProps = {
  maxWidth?: LayoutMaxWidth;
  extraNote?: ReactNode;
  bottomClearanceClass?: string;
  className?: string;
};

export function ComplianceFooter({
  maxWidth = "6xl",
  extraNote,
  bottomClearanceClass = "",
  className = "mt-12",
}: ComplianceFooterProps) {
  return (
    <footer className={`${className} bg-[#0F172A] text-[#CBD5E1]`.trim()}>
      <div
        className={`mx-auto flex ${MAX_W_CLASS[maxWidth]} flex-col gap-5 px-4 py-8 sm:flex-row sm:items-start sm:justify-between ${bottomClearanceClass}`.trim()}
      >
        <div className="shrink-0">
          <BrandLogo reverse />
          <p className="mt-2 text-xs text-[#80CBC4]">
            Paham Reksa Dana Sebelum Melangkah.
          </p>
        </div>
        <div className="max-w-2xl space-y-2 text-xs leading-relaxed text-[#CBD5E1]">
          <p>
            OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana.
            OrcaPedia tidak menghimpun dana masyarakat, bukan Manajer Investasi
            maupun APERD, dan bukan penjual efek. Registrasi, KYC, pembukaan
            rekening, serta transaksi investasi dilakukan sepenuhnya di APERD
            berizin OJK. Kinerja masa lalu tidak menjamin kinerja masa depan.
          </p>
          {extraNote ? <div>{extraNote}</div> : null}
        </div>
      </div>
    </footer>
  );
}
