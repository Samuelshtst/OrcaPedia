"use client";

import type { ReactNode } from "react";
import {
  AlertTriangle,
  Ban,
  Clock,
  Info,
  Puzzle,
  WifiOff,
} from "lucide-react";

type Tone = "amber" | "teal" | "slate";

const BADGE_CLASS: Record<Tone, string> = {
  amber: "bg-[#F59E0B]/15 text-[#92400E]",
  teal: "bg-[#0D9488]/10 text-[#115E59]",
  slate: "bg-slate-100 text-[#475569]",
};

export function ExplorerBadge({
  label,
  tone = "slate",
}: {
  label: string;
  tone?: Tone;
}) {
  return (
    <span
      className={`tabular-nums inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${BADGE_CLASS[tone]}`}
    >
      {label}
    </span>
  );
}

type AlertIconKind = "clock" | "puzzle" | "triangle" | "info" | "ban" | "wifi";

function renderAlertIcon(icon: AlertIconKind, tone: "amber" | "teal") {
  const cls = `mt-0.5 h-5 w-5 shrink-0 ${
    tone === "amber" ? "text-[#B45309]" : "text-[#0D9488]"
  }`;
  switch (icon) {
    case "clock":
      return <Clock strokeWidth={2} className={cls} />;
    case "puzzle":
      return <Puzzle strokeWidth={2} className={cls} />;
    case "triangle":
      return <AlertTriangle strokeWidth={2} className={cls} />;
    case "ban":
      return <Ban strokeWidth={2} className={cls} />;
    case "wifi":
      return <WifiOff strokeWidth={2} className={cls} />;
    default:
      return <Info strokeWidth={2} className={cls} />;
  }
}

export function ExplorerAlert({
  tone,
  icon,
  title,
  body,
  action,
}: {
  tone: "amber" | "teal";
  icon: AlertIconKind;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div
      role={tone === "amber" ? "alert" : "status"}
      className={`flex gap-3 rounded-2xl border p-4 ${
        tone === "amber"
          ? "border-[#F59E0B]/40 bg-[#F59E0B]/10"
          : "border-[#0D9488]/30 bg-[#0D9488]/5"
      }`}
    >
      {renderAlertIcon(icon, tone)}
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold text-[#0F172A]">{title}</p>
        <p className="mt-0.5 text-[#475569]">{body}</p>
        {action ? <div className="mt-3">{action}</div> : null}
      </div>
    </div>
  );
}
