"use client";

import type { ReactNode } from "react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import { isLiveLikeDemoMode } from "@/shared/lib/app-mode";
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
  const showDemoFootnote = isLiveLikeDemoMode();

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
          {showDemoFootnote ? (
            <p className="border-t border-white/10 pt-2 text-[11px] leading-relaxed text-[#94A3B8]">
              Catatan: Platform OrcaPedia saat ini berada dalam tahap pengembangan
              dan mode demo interaktif. Data produk, transaksi layanan, dan rujukan
              APERD ditampilkan untuk keperluan demonstrasi.
            </p>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
