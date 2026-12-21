"use client";

import { useState } from "react";
import { ShieldAlert } from "lucide-react";
import type {
  AdminRoleCode,
  ServiceHealthItemDTO,
  SystemConfigVersionDTO,
} from "../types/admin";
import { hasPermission } from "../lib/rbac";
import { ALLOWED_CONFIG_KEYS } from "../schemas/admin";
import { DataSourcePill, StatusChip } from "./admin-badges";

export function SectionMonitoringConfig({
  roleCode,
  dataSource,
  services,
  configs,
  onSaveDraft,
  onActivate,
}: {
  roleCode: AdminRoleCode;
  dataSource: "DATABASE" | "DEMO_FALLBACK";
  services: ServiceHealthItemDTO[];
  configs: SystemConfigVersionDTO[];
  onSaveDraft: (key: string, env: string, jsonText: string) => void;
  onActivate: (id: string) => void;
}) {
  const canWrite = hasPermission(roleCode, "SYSTEM_CONFIG_WRITE");
  const [selectedKey, setSelectedKey] = useState<string>(ALLOWED_CONFIG_KEYS[1]);
  const [envCode, setEnvCode] = useState<string>("development");
  const [jsonText, setJsonText] = useState<string>(
    JSON.stringify({ freeUnitsPerWindow: 3, windowHours: 5 }, null, 2)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl">
            Monitoring & Konfigurasi
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Status layanan ditampilkan apa adanya — layanan yang tidak dapat diperiksa tidak ditampilkan sebagai sehat.
          </p>
        </div>
        <DataSourcePill source={dataSource} />
      </div>

      {/* Status Layanan */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {services.map((s) => (
          <div key={s.serviceCode} className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[#0F172A]">{s.serviceName}</p>
                <p className="text-xs text-slate-500">
                  Modul {s.moduleRef} · Ref {s.reference}
                </p>
              </div>
              <StatusChip status={s.status} />
            </div>
            <p className="mt-3 text-xs text-[#475569]">{s.detail}</p>
          </div>
        ))}
      </section>

      {/* Editor Versi Konfigurasi */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-800" strokeWidth={2} />
          <p>
            API key, token, dan kredensial integrasi tidak boleh disimpan di sini — kelola melalui
            secret management terpisah. Versi ACTIVE tidak diubah di tempat.
          </p>
        </div>

        {canWrite && (
          <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-slate-50 p-4">
            <h2 className="font-heading text-sm font-bold text-[#0F172A]">
              Simpan Draf Konfigurasi Baru
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                id="admin-config-key"
                name="configKey"
                value={selectedKey}
                onChange={(e) => setSelectedKey(e.target.value)}
                className="min-h-[48px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm"
              >
                {ALLOWED_CONFIG_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              <select
                id="admin-config-env"
                name="environmentCode"
                value={envCode}
                onChange={(e) => setEnvCode(e.target.value)}
                className="min-h-[48px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm"
              >
                <option value="development">development</option>
                <option value="staging">staging</option>
                <option value="production">production</option>
              </select>
            </div>
            <textarea
              id="admin-config-json"
              name="configJson"
              rows={4}
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              className="w-full rounded-xl border border-[#CBD5E1] bg-white p-3 font-mono text-xs text-[#0F172A]"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onSaveDraft(selectedKey, envCode, jsonText)}
                className="min-h-[48px] rounded-xl bg-[#0D9488] px-4 text-xs font-semibold text-white hover:bg-[#0b7f75]"
              >
                Simpan sebagai Draf
              </button>
              <button
                type="button"
                onClick={() =>
                  setJsonText(JSON.stringify({ api_key: "sk-demo-forbidden-1234567890" }, null, 2))
                }
                className="min-h-[48px] rounded-xl border border-amber-300 bg-amber-50 px-4 text-xs font-semibold text-amber-800 hover:bg-amber-100"
              >
                Muat contoh secret (Uji tolak)
              </button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-slate-500">
                <th className="py-2 pr-3">Kunci</th>
                <th className="py-2 pr-3">Versi</th>
                <th className="py-2 pr-3">Env</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Nilai</th>
                <th className="py-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {configs.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 pr-3 font-mono text-xs font-semibold text-[#0F172A]">
                    {c.configurationKey}
                  </td>
                  <td className="py-3 pr-3 text-xs font-semibold tabular-nums">v{c.versionNumber}</td>
                  <td className="py-3 pr-3 text-xs text-[#475569]">{c.environmentCode}</td>
                  <td className="py-3 pr-3">
                    <StatusChip status={c.status} />
                  </td>
                  <td className="py-3 pr-3">
                    <code className="text-[11px] text-[#475569]">
                      {JSON.stringify(c.valueJson)}
                    </code>
                  </td>
                  <td className="py-3 text-right">
                    {canWrite && c.status === "DRAFT" ? (
                      <button
                        type="button"
                        onClick={() => onActivate(c.id)}
                        className="min-h-[48px] rounded-xl bg-[#0F172A] px-3 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Aktifkan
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
    </div>
  );
}
