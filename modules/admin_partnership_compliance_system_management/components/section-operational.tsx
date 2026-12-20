"use client";

import { ArrowUpRight, ShieldAlert } from "lucide-react";
import type { OperationalSummaryDTO } from "../types/admin";
import { DataSourcePill, StatusChip } from "./admin-badges";

export function SectionOperational({
  data,
  onGuardAction,
}: {
  data: OperationalSummaryDTO;
  onGuardAction: (
    action: "PAYMENT_STATUS_OVERRIDE" | "AVAILABILITY_FORCE_PUBLISH" | "QUOTA_FORWARD_PB20",
    targetId: string
  ) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl">
            Operasional (Hanya Baca)
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Data berasal dari modul pemilik (PB-15–PB-20, PB-24–PB-28). PB-30 tidak menyimpan salinan
            dan tidak mengubah ledger secara langsung.
          </p>
        </div>
        <DataSourcePill source={data.dataSource} />
      </div>

      {/* Order & Pembayaran */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-base font-bold text-[#0F172A]">
            Pembayaran & Order (PB-17 / PB-19)
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
            <ShieldAlert className="h-3.5 w-3.5" strokeWidth={2} />
            Override Success diblokir
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-slate-500">
                <th className="py-2.5 pr-3">Referensi</th>
                <th className="py-2.5 pr-3">Metode</th>
                <th className="py-2.5 pr-3">Nominal</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5 text-right">Uji Kontrol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {data.payments.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-3 font-semibold text-[#0F172A] tabular-nums">
                    {p.paymentReference}
                  </td>
                  <td className="py-3 pr-3 text-xs text-[#475569]">{p.methodCode}</td>
                  <td className="py-3 pr-3 text-xs font-semibold text-[#0F172A] tabular-nums">
                    Rp{p.amount.toLocaleString("id-ID")}
                  </td>
                  <td className="py-3 pr-3">
                    <StatusChip status={p.status} />
                  </td>
                  <td className="py-3 text-right">
                    {p.status !== "SUCCESS" ? (
                      <button
                        type="button"
                        onClick={() =>
                          onGuardAction("PAYMENT_STATUS_OVERRIDE", p.paymentReference)
                        }
                        className="min-h-[48px] rounded-xl border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                      >
                        Paksa Success (Uji)
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">Terverifikasi PB-19</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Availability APERD */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-4">
        <h2 className="font-heading text-base font-bold text-[#0F172A]">
          Ketersediaan Produk & APERD (PB-27)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-slate-500">
                <th className="py-2.5 pr-3">Produk</th>
                <th className="py-2.5 pr-3">APERD</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5 text-right">Uji Kontrol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {data.availabilities.map((a) => (
                <tr key={a.id}>
                  <td className="py-3 pr-3 text-xs font-semibold text-[#0F172A]">
                    {a.productName}
                  </td>
                  <td className="py-3 pr-3 text-xs text-[#475569]">{a.aperdCode}</td>
                  <td className="py-3 pr-3">
                    <StatusChip status={a.availabilityStatus} />
                  </td>
                  <td className="py-3 text-right">
                    {a.availabilityStatus === "PENDING_VERIFICATION" ? (
                      <button
                        type="button"
                        onClick={() => onGuardAction("AVAILABILITY_FORCE_PUBLISH", a.id)}
                        className="min-h-[48px] rounded-xl border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                      >
                        Terbitkan Tanpa Bukti (Uji)
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">Terverifikasi PB-27</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Langganan & Kuota */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-4">
        <h2 className="font-heading text-base font-bold text-[#0F172A]">
          Langganan & Kuota (PB-20)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-slate-500">
                <th className="py-2.5 pr-3">No. Langganan</th>
                <th className="py-2.5 pr-3">Pengguna</th>
                <th className="py-2.5 pr-3">Paket</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {data.subscriptions.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 pr-3 font-semibold text-[#0F172A] tabular-nums">
                    {s.subscriptionNumber}
                  </td>
                  <td className="py-3 pr-3 text-xs text-[#0F172A]">{s.userName}</td>
                  <td className="py-3 pr-3 text-xs font-semibold text-teal-800">{s.packageCode}</td>
                  <td className="py-3 pr-3">
                    <StatusChip status={s.status} />
                  </td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onGuardAction("QUOTA_FORWARD_PB20", s.subscriptionNumber)}
                      className="min-h-[48px] inline-flex items-center gap-1 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                    >
                      Teruskan ke PB-20
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                    </button>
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
