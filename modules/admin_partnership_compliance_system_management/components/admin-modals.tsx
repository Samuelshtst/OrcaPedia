"use client";

import { useState } from "react";
import { Lock, ShieldAlert, X } from "lucide-react";
import type { AdminRoleCode, AuditLogItemDTO } from "../types/admin";
import { ROLE_LABELS } from "../lib/rbac";
import { StatusChip } from "./admin-badges";

export function AccessDeniedCard({
  roleCode,
  permission,
  correlationId,
}: {
  roleCode: AdminRoleCode;
  permission: string;
  correlationId?: string;
}) {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 sm:p-8 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
        <Lock className="h-6 w-6" strokeWidth={2} />
      </div>
      <h2 className="font-heading text-lg font-bold text-[#0F172A]">
        Akses ditolak (403)
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-[#475569]">
        Peran <strong className="text-[#0F172A]">{ROLE_LABELS[roleCode]}</strong> tidak memiliki
        permission <code className="rounded bg-white px-1.5 py-0.5 text-xs font-semibold text-amber-900">{permission}</code>.
        Percobaan ini dicatat dalam audit log.
      </p>
      {correlationId && (
        <p className="mt-3 text-xs font-medium text-amber-800 tabular-nums">
          Ref: {correlationId}
        </p>
      )}
    </div>
  );
}

export function RejectionModal({
  open,
  title,
  message,
  reasonCode,
  correlationId,
  onClose,
}: {
  open: boolean;
  title: string;
  message: string;
  reasonCode: string;
  correlationId: string;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rejection-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-amber-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 text-amber-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100">
              <ShieldAlert className="h-5 w-5" strokeWidth={2} />
            </div>
            <h3 id="rejection-title" className="font-heading text-base font-bold text-[#0F172A]">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-[#475569]">{message}</p>
        <div className="mt-4 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs space-y-1 tabular-nums">
          <div className="flex justify-between gap-2">
            <span className="text-amber-900/80">Kode alasan</span>
            <code className="font-semibold text-amber-900">{reasonCode}</code>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-amber-900/80">Correlation ID</span>
            <code className="font-semibold text-amber-900">{correlationId}</code>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full min-h-[48px] rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Mengerti
        </button>
      </div>
    </div>
  );
}

export function GrantRoleModal({
  open,
  candidates,
  submitting,
  onClose,
  onSubmit,
}: {
  open: boolean;
  candidates: { id: string; fullName: string; maskedContact: string }[];
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: { targetUserId: string; roleCode: AdminRoleCode; grantReason: string }) => void;
}) {
  const [targetUserId, setTargetUserId] = useState(candidates[0]?.id ?? "");
  const [roleCode, setRoleCode] = useState<AdminRoleCode>("ADMIN");
  const [grantReason, setGrantReason] = useState("");
  const [error, setError] = useState("");

  if (!open) return null;

  const selectedId = targetUserId || candidates[0]?.id || "";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (grantReason.trim().length < 5) {
      setError("Alasan wajib diisi minimal 5 karakter.");
      return;
    }
    setError("");
    onSubmit({ targetUserId: selectedId, roleCode, grantReason: grantReason.trim() });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="grant-role-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 id="grant-role-title" className="font-heading text-base font-bold text-[#0F172A]">
            Beri penugasan role
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="admin-grant-user" className="block text-xs font-semibold text-[#0F172A]">
            Petugas penerima
          </label>
          <select
            id="admin-grant-user"
            name="targetUserId"
            value={selectedId}
            onChange={(e) => setTargetUserId(e.target.value)}
            className="w-full min-h-[48px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A]"
          >
            {candidates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.fullName} — {c.maskedContact}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="admin-grant-role" className="block text-xs font-semibold text-[#0F172A]">
            Role yang diberikan
          </label>
          <select
            id="admin-grant-role"
            name="roleCode"
            value={roleCode}
            onChange={(e) => setRoleCode(e.target.value as AdminRoleCode)}
            className="w-full min-h-[48px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A]"
          >
            {(Object.keys(ROLE_LABELS) as AdminRoleCode[]).map((code) => (
              <option key={code} value={code}>
                {ROLE_LABELS[code]} ({code})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="admin-grant-reason" className="block text-xs font-semibold text-[#0F172A]">
            Alasan pemberian (wajib)
          </label>
          <textarea
            id="admin-grant-reason"
            name="grantReason"
            rows={3}
            value={grantReason}
            onChange={(e) => setGrantReason(e.target.value)}
            placeholder="Contoh: Penugasan reviewer kepatuhan untuk kuartal IV 2026."
            className="w-full rounded-xl border border-[#CBD5E1] bg-white p-3 text-sm text-[#0F172A]"
          />
          {error && <p className="text-xs font-semibold text-amber-800">{error}</p>}
        </div>

        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[48px] rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 min-h-[48px] rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0b7f75] disabled:bg-slate-200 disabled:text-slate-500"
          >
            {submitting ? "Menyimpan..." : "Simpan Role"}
          </button>
        </div>
      </form>
    </div>
  );
}

export function AuditDetailDrawer({
  entry,
  onClose,
}: {
  entry: AuditLogItemDTO | null;
  onClose: () => void;
}) {
  if (!entry) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-drawer-title"
    >
      <div className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl border-l border-[#E2E8F0]">
        <div className="flex items-start justify-between gap-2 pb-4 border-b border-[#E2E8F0]">
          <div>
            <h3 id="audit-drawer-title" className="font-heading text-base font-bold text-[#0F172A]">
              Detail Audit Event
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              Append-only — tidak dapat diubah atau dihapus.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup drawer"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Hasil</span>
            <StatusChip status={entry.result} />
          </div>
          <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 border border-[#E2E8F0] p-4 text-xs">
            <div>
              <p className="text-slate-500">Waktu (server)</p>
              <p className="mt-0.5 font-semibold text-[#0F172A] tabular-nums">
                {new Date(entry.createdAt).toLocaleString("id-ID")}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Aktor</p>
              <p className="mt-0.5 font-semibold text-[#0F172A]">
                {entry.actorName} ({entry.actorType})
              </p>
            </div>
            <div>
              <p className="text-slate-500">Aksi</p>
              <code className="mt-0.5 block font-semibold text-[#0F172A]">{entry.eventType}</code>
            </div>
            <div>
              <p className="text-slate-500">Sumber daya</p>
              <p className="mt-0.5 font-semibold text-[#0F172A]">
                {entry.targetEntity ?? "—"} {entry.targetId ? `(${entry.targetId})` : ""}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Correlation ID</p>
              <code className="mt-0.5 block font-semibold text-[#0F172A] tabular-nums">
                {entry.correlationId ?? "—"}
              </code>
            </div>
            {entry.reasonCode && (
              <div>
                <p className="text-slate-500">Kode alasan</p>
                <code className="mt-0.5 block font-semibold text-amber-800">{entry.reasonCode}</code>
              </div>
            )}
          </div>

          {entry.changeSummary && (
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-1">Ringkasan perubahan</p>
              <p className="text-sm text-[#0F172A]">{entry.changeSummary}</p>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-slate-500 mb-1">Metadata tersanitasi</p>
            <pre className="overflow-x-auto rounded-xl bg-[#0F172A] p-3 text-xs text-teal-100">
              {JSON.stringify(entry.metadata ?? {}, null, 2)}
            </pre>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Kata sandi, OTP, token sesi, dan kredensial rahasia disaring sebelum dicatat.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
