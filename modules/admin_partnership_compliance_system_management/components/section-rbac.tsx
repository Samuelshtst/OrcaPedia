"use client";

import { Check, Minus, Plus, Shield } from "lucide-react";
import type {
  AdminRoleCode,
  AdminRoleSummaryDTO,
  AdminUserRoleAssignmentDTO,
} from "../types/admin";
import { hasPermission } from "../lib/rbac";
import { DataSourcePill, StatusChip } from "./admin-badges";

const MATRIX_GROUPS = [
  { label: "Dashboard (DASHBOARD_*)", read: "DASHBOARD_READ", write: null, approve: null },
  { label: "Akses & Role (RBAC_*)", read: "RBAC_READ", write: "RBAC_WRITE", approve: null },
  { label: "Operasional (OPERATIONAL_*)", read: "OPERATIONAL_READ", write: null, approve: null },
  { label: "Konten (CONTENT_*)", read: "CONTENT_READ", write: null, approve: "CONTENT_PUBLISH" },
  { label: "Kebijakan (POLICY_*)", read: "POLICY_READ", write: "POLICY_WRITE", approve: "POLICY_APPROVE" },
  { label: "Audit Log (AUDIT_*)", read: "AUDIT_READ", write: null, approve: null },
  { label: "Konfigurasi (SYSTEM_CONFIG_*)", read: "SYSTEM_CONFIG_READ", write: "SYSTEM_CONFIG_WRITE", approve: null },
  { label: "Kemitraan B2B (B2B_*)", read: "B2B_READ", write: "B2B_WRITE", approve: null },
  { label: "Compliance Gate (GATE_*)", read: "GATE_READ", write: null, approve: "GATE_APPROVE" },
];

export function SectionRbac({
  roleCode,
  dataSource,
  roles,
  assignments,
  onOpenGrant,
  onRevoke,
}: {
  roleCode: AdminRoleCode;
  dataSource: "DATABASE" | "DEMO_FALLBACK";
  roles: AdminRoleSummaryDTO[];
  assignments: AdminUserRoleAssignmentDTO[];
  onOpenGrant: () => void;
  onRevoke: (assignmentId: string) => void;
}) {
  const canWrite = hasPermission(roleCode, "RBAC_WRITE");
  const activeRole = roles.find((r) => r.roleCode === roleCode) ?? roles[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl">
            Akses & Role (RBAC)
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Otorisasi dievaluasi di server untuk setiap aksi. Menyembunyikan tombol bukan kontrol keamanan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DataSourcePill source={dataSource} />
          {canWrite ? (
            <button
              type="button"
              onClick={onOpenGrant}
              className="min-h-[48px] inline-flex items-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0b7f75]"
            >
              <Plus className="h-4 w-4" strokeWidth={2} />
              Beri / cabut role
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600">
              Hanya baca
            </span>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 flex items-start gap-3">
        <Shield className="h-5 w-5 text-teal-800 shrink-0 mt-0.5" strokeWidth={2} />
        <p className="text-xs sm:text-sm text-teal-900">
          <strong>Default deny & least privilege.</strong> Akun pengguna, kata sandi, OTP, dan token tidak pernah ditampilkan.
          Eskalasi hak akses sendiri ditolak dan dicatat sebagai peristiwa keamanan.
        </p>
      </div>

      {/* Tabel Penugasan */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <h2 className="font-heading text-base font-bold text-[#0F172A]">
          Penugasan Role Petugas
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-slate-500">
                <th className="py-2.5 pr-3">Petugas</th>
                <th className="py-2.5 pr-3">Role</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5 pr-3">Alasan</th>
                <th className="py-2.5 pr-3">Diberi oleh</th>
                <th className="py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {assignments.map((a) => (
                <tr key={a.id}>
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-[#0F172A]">{a.userName}</p>
                    <p className="text-xs text-slate-500">{a.maskedContact}</p>
                  </td>
                  <td className="py-3 pr-3">
                    <span className="text-xs font-semibold text-[#0F172A]">{a.roleName}</span>
                  </td>
                  <td className="py-3 pr-3">
                    <StatusChip status={a.assignmentStatus} />
                  </td>
                  <td className="py-3 pr-3 text-xs text-[#475569] max-w-[220px]">
                    {a.assignmentStatus === "REVOKED" && a.revokeReason
                      ? `Dicabut: ${a.revokeReason}`
                      : a.grantReason}
                  </td>
                  <td className="py-3 pr-3 text-xs text-[#475569]">{a.grantedByName}</td>
                  <td className="py-3 text-right">
                    {canWrite && a.assignmentStatus === "ACTIVE" ? (
                      <button
                        type="button"
                        onClick={() => onRevoke(a.id)}
                        className="min-h-[48px] rounded-xl border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                      >
                        Cabut
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Matriks Permission */}
      {activeRole && (
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <h2 className="font-heading text-base font-bold text-[#0F172A]">
            Matriks Permission — {activeRole.roleName}
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-3">Sumber Daya</th>
                  <th className="py-2.5 text-center">Baca</th>
                  <th className="py-2.5 text-center">Tulis</th>
                  <th className="py-2.5 text-center">Publikasi / Setujui</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {MATRIX_GROUPS.map((g) => (
                  <tr key={g.label}>
                    <td className="py-3 pr-3 text-xs font-semibold text-[#0F172A]">{g.label}</td>
                    <td className="py-3 text-center">
                      <PermMark allowed={Boolean(g.read && activeRole.permissions.includes(g.read))} />
                    </td>
                    <td className="py-3 text-center">
                      <PermMark allowed={Boolean(g.write && activeRole.permissions.includes(g.write))} />
                    </td>
                    <td className="py-3 text-center">
                      <PermMark allowed={Boolean(g.approve && activeRole.permissions.includes(g.approve))} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

function PermMark({ allowed }: { allowed: boolean }) {
  return allowed ? (
    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-teal-100 text-teal-800">
      <Check className="h-3.5 w-3.5" strokeWidth={2} />
    </span>
  ) : (
    <span className="inline-flex h-6 w-6 items-center justify-center text-slate-300">
      <Minus className="h-3.5 w-3.5" strokeWidth={2} />
    </span>
  );
}
