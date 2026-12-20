"use client";

import { AlertTriangle, CheckCircle2, ShieldCheck } from "lucide-react";
import type { AdminRoleCode, ComplianceGateDTO } from "../types/admin";
import { hasPermission } from "../lib/rbac";
import { StatusChip } from "./admin-badges";

export function SectionGate({
  roleCode,
  gates,
  onAttemptActivate,
}: {
  roleCode: AdminRoleCode;
  gates: ComplianceGateDTO[];
  onAttemptActivate: (gateCode: string) => void;
}) {
  const canApprove = hasPermission(roleCode, "GATE_APPROVE");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl">Compliance Gate</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Fitur komersial hanya aktif jika seluruh prasyarat terpenuhi. Mengubah konfigurasi admin
          bukan bukti izin atau persetujuan legal.
        </p>
      </div>

      <div className="space-y-4">
        {gates.map((g) => (
          <section key={g.gateCode} className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-[#0D9488]" strokeWidth={2} />
                  <h2 className="font-heading text-base font-bold text-[#0F172A]">{g.title}</h2>
                </div>
                <p className="mt-0.5 text-xs text-[#475569]">
                  Cakupan: {g.scope} · Kunci: <code>{g.gateCode}</code>
                </p>
              </div>
              <StatusChip status={g.active ? "ACTIVE" : "PENDING"} />
            </div>

            <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-slate-50/50">
              {g.prerequisites.map((p) => (
                <div key={p.code} className="p-3.5 flex items-start gap-3">
                  {p.satisfied ? (
                    <CheckCircle2 className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" strokeWidth={2} />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" strokeWidth={2} />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0F172A]">{p.label}</p>
                    <p className="mt-0.5 text-xs text-[#475569]">{p.note}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-[#475569]">
                {canApprove
                  ? "Anda dapat menguji validasi prasyarat aktivasi gate."
                  : "Aktivasi hanya tersedia untuk peran Compliance Officer."}
              </p>
              <button
                type="button"
                disabled={!canApprove}
                onClick={() => onAttemptActivate(g.gateCode)}
                className="min-h-[48px] rounded-xl bg-[#0D9488] px-4 text-xs font-semibold text-white hover:bg-[#0b7f75] disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed"
              >
                Aktifkan Gate
              </button>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
