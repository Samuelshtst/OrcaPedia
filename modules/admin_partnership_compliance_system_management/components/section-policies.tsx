"use client";

import { useState } from "react";
import { Lock, Plus } from "lucide-react";
import type {
  AdminRoleCode,
  ConsentRecordReadOnlyDTO,
  PolicyDocumentDTO,
} from "../types/admin";
import { hasPermission } from "../lib/rbac";
import { DataSourcePill, StatusChip } from "./admin-badges";

export function SectionPolicies({
  roleCode,
  dataSource,
  documents,
  consents,
  onCreateDraft,
  onUpdateStatus,
}: {
  roleCode: AdminRoleCode;
  dataSource: "DATABASE" | "DEMO_FALLBACK";
  documents: PolicyDocumentDTO[];
  consents: ConsentRecordReadOnlyDTO[];
  onCreateDraft: (docId: string, versionCode: string, contentReference: string) => void;
  onUpdateStatus: (versionId: string, action: "SUBMIT_REVIEW" | "APPROVE_PUBLISH") => void;
}) {
  const canWrite = hasPermission(roleCode, "POLICY_WRITE");
  const canApprove = hasPermission(roleCode, "POLICY_APPROVE");
  const [draftDocId, setDraftDocId] = useState<string | null>(null);
  const [versionCode, setVersionCode] = useState("");
  const [contentRef, setContentRef] = useState("internal://policies/draft-baru.md");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl">
            Kebijakan & Disclaimer
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Setiap perubahan membuat versi baru. Versi yang pernah dipakai tidak pernah ditimpa.
          </p>
        </div>
        <DataSourcePill source={dataSource} />
      </div>

      {/* Daftar Dokumen Kebijakan */}
      <div className="space-y-4">
        {documents.map((doc) => (
          <section key={doc.id} className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-heading text-base font-bold text-[#0F172A]">
                    {doc.documentName}
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Kode: <code className="font-semibold text-[#0F172A]">{doc.documentCode}</code> ·
                  Tipe: {doc.documentType}
                </p>
              </div>
              {canWrite && (
                <button
                  type="button"
                  onClick={() => {
                    setDraftDocId(draftDocId === doc.id ? null : doc.id);
                    setVersionCode(`v${doc.versions.length + 1}.0-draft`);
                    setContentRef(`internal://policies/${doc.documentCode.toLowerCase()}-v${doc.versions.length + 1}.md`);
                  }}
                  className="min-h-[48px] inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                >
                  <Plus className="h-4 w-4" strokeWidth={2} />
                  Buat versi draf baru
                </button>
              )}
            </div>

            {draftDocId === doc.id && (
              <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    id="admin-policy-version-code"
                    name="versionCode"
                    value={versionCode}
                    onChange={(e) => setVersionCode(e.target.value)}
                    placeholder="Kode versi (mis. v2.1)"
                    className="min-h-[48px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm"
                  />
                  <input
                    id="admin-policy-content-ref"
                    name="contentRef"
                    value={contentRef}
                    onChange={(e) => setContentRef(e.target.value)}
                    placeholder="internal://policies/..."
                    className="min-h-[48px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onCreateDraft(doc.id, versionCode, contentRef);
                      setDraftDocId(null);
                    }}
                    className="min-h-[48px] rounded-xl bg-[#0D9488] px-4 text-xs font-semibold text-white hover:bg-[#0b7f75]"
                  >
                    Simpan Draf
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftDocId(null)}
                    className="min-h-[48px] rounded-xl border border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#0F172A]"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-slate-500">
                    <th className="py-2 pr-3">Versi</th>
                    <th className="py-2 pr-3">Status Review</th>
                    <th className="py-2 pr-3">Publikasi</th>
                    <th className="py-2 pr-3">Referensi Internal</th>
                    <th className="py-2 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {doc.versions.map((v) => (
                    <tr key={v.id}>
                      <td className="py-3 pr-3 font-semibold text-[#0F172A] tabular-nums">
                        {v.versionCode}
                      </td>
                      <td className="py-3 pr-3">
                        <StatusChip status={v.reviewStatus} />
                      </td>
                      <td className="py-3 pr-3">
                        <StatusChip status={v.publicationStatus} />
                      </td>
                      <td className="py-3 pr-3 text-xs text-[#475569] truncate max-w-[220px]">
                        {v.contentReference}
                      </td>
                      <td className="py-3 text-right">
                        {v.publicationStatus === "PUBLISHED" ? (
                          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                            <Lock className="h-3.5 w-3.5" strokeWidth={2} />
                            Immutable
                          </span>
                        ) : v.reviewStatus === "DRAFT" && canWrite ? (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(v.id, "SUBMIT_REVIEW")}
                            className="min-h-[48px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                          >
                            Ajukan tinjauan
                          </button>
                        ) : v.reviewStatus === "IN_REVIEW" && canApprove ? (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(v.id, "APPROVE_PUBLISH")}
                            className="min-h-[48px] rounded-xl bg-[#0D9488] px-3 text-xs font-semibold text-white hover:bg-[#0b7f75]"
                          >
                            Setujui & Terbitkan
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">Menunggu reviewer</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </div>

      {/* Riwayat Consent Read-only */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-base font-bold text-[#0F172A]">
              Riwayat Consent Pengguna (Read-Only)
            </h2>
            <p className="mt-0.5 text-xs text-[#475569]">
              Catatan consent bersifat append-only. Admin tidak dapat mengubah atau menghapusnya;
              koreksi dibuat sebagai catatan baru oleh pengguna.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            <Lock className="h-3.5 w-3.5" strokeWidth={2} />
            Hanya baca
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-slate-500">
                <th className="py-2 pr-3">Pengguna</th>
                <th className="py-2 pr-3">Jenis Consent</th>
                <th className="py-2 pr-3">Versi Dokumen</th>
                <th className="py-2 pr-3">Waktu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {consents.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 pr-3">
                    <p className="text-xs font-semibold text-[#0F172A]">{c.userName}</p>
                    <p className="text-[11px] text-slate-500">{c.maskedContact}</p>
                  </td>
                  <td className="py-3 pr-3 text-xs text-[#475569]">{c.consentType}</td>
                  <td className="py-3 pr-3 text-xs font-semibold text-[#0F172A] tabular-nums">
                    {c.documentVersion}
                  </td>
                  <td className="py-3 pr-3 text-xs text-[#475569] tabular-nums">
                    {new Date(c.actionAt).toLocaleString("id-ID")}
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
