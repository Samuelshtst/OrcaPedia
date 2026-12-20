"use client";

import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import type {
  AdminDashboardDTO,
  AdminMenuKey,
  AdminRoleCode,
  AuditLogItemDTO,
} from "../types/admin";
import { hasPermission, ROLE_LABELS, type AdminPermissionCode } from "../lib/rbac";
import { DataSourcePill, StatusChip } from "./admin-badges";

export function SectionDashboard({
  data,
  roleCode,
  onNavigate,
  onInspectAudit,
}: {
  data: AdminDashboardDTO;
  roleCode: AdminRoleCode;
  onNavigate: (menu: AdminMenuKey) => void;
  onInspectAudit: (entry: AuditLogItemDTO) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl">
            Dasbor Operasional
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Ringkasan untuk peran <strong className="text-[#0F172A]">{ROLE_LABELS[roleCode]}</strong>.
            Aksi tulis selalu diteruskan ke modul pemilik data.
          </p>
        </div>
        <DataSourcePill source={data.dataSource} />
      </div>

      {/* KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard label="Petugas Aktif" value={String(data.kpis.staffCount)} />
        <KpiCard label="Antrean Tinjauan" value={String(data.kpis.pendingReviews)} />
        <KpiCard label="Aksi Ditolak" value={String(data.kpis.deniedActions)} />
        <KpiCard
          label="Layanan Normal"
          value={`${data.kpis.healthyServices} / ${data.kpis.totalServices}`}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6">
        {/* Antrean tinjauan */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <h2 className="font-heading text-base font-bold text-[#0F172A]">
            Antrean Tinjauan
          </h2>
          <div className="mt-4 divide-y divide-[#E2E8F0]">
            {data.reviewQueue.map((item) => {
              const allowed = hasPermission(
                roleCode,
                item.requiredPermission as AdminPermissionCode
              );
              return (
                <div
                  key={item.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-[#0F172A] truncate">
                        {item.title}
                      </p>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums">
                        {item.count}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#475569]">{item.description}</p>
                  </div>
                  {allowed ? (
                    item.externalHref ? (
                      <Link
                        href={item.externalHref}
                        className="min-h-[48px] inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                      >
                        Modul
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onNavigate(item.targetMenu)}
                        className="min-h-[48px] inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 text-xs font-semibold text-white hover:bg-[#0b7f75]"
                      >
                        Buka
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                      </button>
                    )
                  ) : (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                      Di luar peran Anda
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Status layanan */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-base font-bold text-[#0F172A]">
              Status Layanan
            </h2>
            <span className="inline-flex items-center gap-1 text-xs text-[#475569] tabular-nums">
              <Clock className="h-3.5 w-3.5" strokeWidth={2} />
              Diperiksa{" "}
              {new Date(data.checkedAt).toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
          <div className="mt-4 divide-y divide-[#E2E8F0]">
            {data.serviceHealth.map((svc) => (
              <div
                key={svc.serviceCode}
                className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F172A]">
                    {svc.serviceName}{" "}
                    <span className="text-xs font-normal text-slate-500">({svc.moduleRef})</span>
                  </p>
                  <p className="mt-0.5 text-xs text-[#475569]">{svc.detail}</p>
                </div>
                <StatusChip status={svc.status} />
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Aktivitas terbaru */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-heading text-base font-bold text-[#0F172A]">
            Aktivitas Terbaru (Audit Trail)
          </h2>
          {hasPermission(roleCode, "AUDIT_READ") && (
            <button
              type="button"
              onClick={() => onNavigate("audit")}
              className="inline-flex min-h-12 items-center px-3 text-xs font-semibold text-[#0D9488] hover:underline"
            >
              Lihat semua
            </button>
          )}
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-slate-500">
                <th className="py-2.5 pr-3">Waktu</th>
                <th className="py-2.5 pr-3">Aktor</th>
                <th className="py-2.5 pr-3">Aksi</th>
                <th className="py-2.5 pr-3">Hasil</th>
                <th className="py-2.5">Ref</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {data.recentActivities.map((act) => (
                <tr
                  key={act.id}
                  onClick={() => onInspectAudit(act)}
                  className="cursor-pointer hover:bg-slate-50"
                >
                  <td className="py-3 pr-3 text-xs text-[#475569] tabular-nums whitespace-nowrap">
                    {new Date(act.createdAt).toLocaleString("id-ID", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="py-3 pr-3 text-xs font-medium text-[#0F172A]">{act.actorName}</td>
                  <td className="py-3 pr-3">
                    <code className="text-xs font-semibold text-[#0F172A]">{act.eventType}</code>
                  </td>
                  <td className="py-3 pr-3">
                    <StatusChip status={act.result} />
                  </td>
                  <td className="py-3 text-xs font-medium text-[#475569] tabular-nums">
                    {act.correlationId ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function KpiCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
      <p className="text-xs font-semibold text-[#475569]">{label}</p>
      <p className="mt-1.5 font-heading text-2xl sm:text-3xl font-extrabold text-[#0F172A] tabular-nums">
        {value}
      </p>
    </div>
  );
}
