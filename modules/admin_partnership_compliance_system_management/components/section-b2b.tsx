"use client";

import { Handshake, Info, Lock } from "lucide-react";
import type { B2bOverviewDTO } from "../types/admin";
import { DataSourcePill, StatusChip } from "./admin-badges";

export function SectionB2b({ data }: { data: B2bOverviewDTO }) {
  if (!data.moduleEnabled) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl">Kemitraan B2B</h1>
            <p className="mt-1 text-sm text-[#475569]">
              Program literasi & edukasi reksa dana institusional (Phase 3).
            </p>
          </div>
          <DataSourcePill source={data.dataSource} />
        </div>

        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
            <Lock className="h-6 w-6" strokeWidth={2} />
          </div>
          <h2 className="font-heading text-lg font-bold text-[#0F172A]">
            Modul B2B belum diaktifkan
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-[#475569]">
            Program kemitraan edukasi dijadwalkan untuk Phase 3. Tidak ada operasi program yang
            dapat dijalankan sebelum fase dan konfigurasinya disetujui. Gunakan toggle{" "}
            <strong>Fase B2B aktif (sim)</strong> di header untuk melihat pratinjau simulasi.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl">Kemitraan B2B</h1>
          <p className="mt-1 text-sm text-[#475569]">
            Institusi mitra, perjanjian, program edukasi, dan pelabelan sponsorship (simulasi Phase 3).
          </p>
        </div>
        <DataSourcePill source={data.dataSource} />
      </div>

      <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 flex items-start gap-3">
        <Info className="h-5 w-5 text-teal-800 shrink-0 mt-0.5" strokeWidth={2} />
        <p className="text-xs sm:text-sm text-teal-900">
          <strong>Program murni edukasi.</strong> Tidak ada payroll, potongan gaji, penitipan dana,
          atau rekening investasi karyawan. Sponsorship wajib diungkapkan dan tidak boleh memengaruhi
          filter, ranking, atau hasil perbandingan produk.
        </p>
      </div>

      {/* Mitra */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Handshake className="h-4 w-4 text-[#0D9488]" strokeWidth={2} />
          <h2 className="font-heading text-base font-bold text-[#0F172A]">Institusi Mitra</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-slate-500">
                <th className="py-2 pr-3">Kode</th>
                <th className="py-2 pr-3">Institusi</th>
                <th className="py-2 pr-3">Tipe</th>
                <th className="py-2 pr-3">Kontak (Masking)</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {data.partners.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-3 font-mono text-xs font-semibold">{p.partnerCode}</td>
                  <td className="py-3 pr-3 text-xs font-semibold text-[#0F172A]">{p.partnerName}</td>
                  <td className="py-3 pr-3 text-xs text-[#475569]">{p.partnerType}</td>
                  <td className="py-3 pr-3 text-xs text-[#475569]">{p.maskedEmail ?? "—"}</td>
                  <td className="py-3">
                    <StatusChip status={p.partnerStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Program & Disclosure */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3">
        <h2 className="font-heading text-base font-bold text-[#0F172A]">
          Program Edukasi & Disclosure Sponsor
        </h2>
        <div className="space-y-3">
          {data.programs.map((pr) => (
            <div key={pr.id} className="rounded-xl border border-[#E2E8F0] p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[#0F172A]">{pr.programName}</p>
                  <p className="text-xs text-[#475569]">
                    {pr.partnerName} · {pr.programCode} · {pr.programType}
                  </p>
                </div>
                <StatusChip status={pr.programStatus} />
              </div>
              {pr.disclosureText && (
                <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-semibold">Label Disclosure Sponsor</span>
                    <StatusChip status={pr.disclosureStatus ?? "DRAFT"} />
                  </div>
                  <p>{pr.disclosureText}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
