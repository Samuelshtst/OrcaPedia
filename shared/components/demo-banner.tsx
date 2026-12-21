"use client";

import type { ReactNode } from "react";
import { FlaskConical } from "lucide-react";
import { isLiveLikeDemoMode } from "@/shared/lib/app-mode";
import type { LayoutMaxWidth } from "./site-header";

const MAX_W_CLASS: Record<LayoutMaxWidth, string> = {
  "6xl": "max-w-6xl",
  "7xl": "max-w-7xl",
  "1400": "max-w-[1400px]",
};

type DemoBannerProps = {
  label?: string;
  description?: ReactNode;
  maxWidth?: LayoutMaxWidth;
  children?: ReactNode;
};

export function DemoBanner({
  label = "MODE DEMO / SIMULASI",
  description,
  maxWidth = "6xl",
  children,
}: DemoBannerProps) {
  if (isLiveLikeDemoMode()) {
    return null;
  }

  return (
    <div
      role="status"
      className="border-b border-[#F59E0B]/40 bg-[#FEF3C7] text-xs text-[#92400E]"
    >
      <div
        className={`mx-auto flex ${MAX_W_CLASS[maxWidth]} flex-wrap items-center justify-between gap-2 px-4 py-2`}
      >
        <div className="flex items-start gap-2">
          <FlaskConical
            className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p className="leading-relaxed">
            <strong className="font-bold text-[#92400E]">{label}</strong>
            {description ? <> — {description}</> : null}
          </p>
        </div>
        {children ? (
          <div className="flex flex-wrap items-center gap-2">{children}</div>
        ) : null}
      </div>
    </div>
  );
}
