"use client";

import { Lock, Search } from "lucide-react";
import type { AuditLogItemDTO } from "../types/admin";
import { DataSourcePill, StatusChip } from "./admin-badges";

const RESULT_FILTERS = [
  { key: "ALL", label: "Semua" },
  { key: "SUCCESS", label: "Berhasil" },
  { key: "FAILED", label: "Gagal" },
  { key: "DENIED", label: "Ditolak" },
];

export function SectionAudit({
  dataSource,
  logs,
  searchQuery,
  resultFilter,
  onSearchChange,
  onFilterChange,
  onSelectEntry,
}: {
  dataSource: "DATABASE" | "DEMO_FALLBACK";
  logs: AuditLogItemDTO[];
  searchQuery: string;
  resultFilter: string;
  onSearchChange: (q: string) => void;
  onFilterChange: (r: string) => void;
  onSelectEntry: (entry: AuditLogItemDTO) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl">Audit Log</h1>
          <p className="mt-1 text-sm text-[#475569]">
            Append-only. Tidak ada tombol ubah atau hapus; koreksi dicatat sebagai event baru.
            Data sensitif tidak pernah dicatat.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <DataSourcePill source={dataSource} />
          <span className="inline-flex items-center gap-1 rounded-full bg-[#0F172A] px-3 py-1 text-xs font-semibold text-white">
            <Lock className="h-3.5 w-3.5" strokeWidth={2} />
            Append-only
          </span>
        </div>
      </div>

      {/* Pencarian & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            strokeWidth={2}
          />
          <input
            id="admin-audit-search"
            name="auditSearch"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari aksi, aktor, sumber daya, atau correlation ID..."
            className="w-full min-h-[48px] rounded-xl border border-[#CBD5E1] bg-white pl-10 pr-4 text-sm text-[#0F172A]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {RESULT_FILTERS.map((f) => {
            const pressed = resultFilter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={pressed}
                onClick={() => onFilterChange(f.key)}
                className={`min-h-[48px] rounded-xl px-4 text-xs font-semibold border transition-colors ${
                  pressed
                    ? "bg-[#0F172A] text-white border-[#0F172A]"
                    : "bg-white text-[#0F172A] border-[#CBD5E1] hover:bg-slate-50"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tabel */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
        {logs.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#475569]">
            Tidak ada event yang cocok dengan filter saat ini.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-3">Waktu</th>
                  <th className="py-2.5 pr-3">Aktor</th>
                  <th className="py-2.5 pr-3">Aksi</th>
                  <th className="py-2.5 pr-3">Sumber Daya</th>
                  <th className="py-2.5 pr-3">Hasil</th>
                  <th className="py-2.5">Corr. ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {logs.map((l) => (
                  <tr
                    key={l.id}
                    onClick={() => onSelectEntry(l)}
                    className="cursor-pointer hover:bg-slate-50"
                  >
                    <td className="py-3 pr-3 text-xs text-[#475569] tabular-nums whitespace-nowrap">
                      {new Date(l.createdAt).toLocaleString("id-ID")}
                    </td>
                    <td className="py-3 pr-3 text-xs font-semibold text-[#0F172A]">
                      {l.actorName}
                    </td>
                    <td className="py-3 pr-3">
                      <code className="text-xs font-semibold text-[#0F172A]">{l.eventType}</code>
                    </td>
                    <td className="py-3 pr-3 text-xs text-[#475569]">
                      {l.targetEntity ?? "—"} {l.targetId ? `(${l.targetId})` : ""}
                    </td>
                    <td className="py-3 pr-3">
                      <StatusChip status={l.result} />
                    </td>
                    <td className="py-3 text-xs font-medium text-[#475569] tabular-nums">
                      {l.correlationId ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
