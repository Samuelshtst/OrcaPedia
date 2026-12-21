"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  CircleAlert,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { SiteHeader } from "@/shared/components/site-header";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { DemoBanner } from "@/shared/components/demo-banner";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import { useAuthSession } from "@/shared/lib/use-auth-status";
import { advancedLearningUnits } from "../data/advanced-learning";

type ComplianceStatus = "APPROVED" | "PENDING_REVIEW" | "WITHHELD";

interface PreviewPolicyRow {
  unitId: string;
  code: string;
  title: string;
  previewEnabled: boolean;
  articlePercent: number;
  videoSeconds: number | null;
  hasVideo: boolean;
  complianceStatus: ComplianceStatus;
  lastReason: string;
}

interface PreviewAuditEntry {
  id: string;
  time: string;
  actor: string;
  detail: string;
}

const INITIAL_ROWS: PreviewPolicyRow[] = advancedLearningUnits.map((u) => ({
  unitId: u.id,
  code: u.code,
  title: u.title,
  previewEnabled: u.previewEnabled,
  articlePercent: u.articlePreviewPercent,
  videoSeconds: u.videoPreviewSeconds,
  hasVideo: u.hasVideo,
  complianceStatus: "APPROVED",
  lastReason: "Baseline DT-13 (maks. 20% artikel / 60 dtk video).",
}));

export function Level3PreviewConfigPage() {
  const isPrototype = isPrototypeMode();
  const { loading: authLoading, authenticated, isStaff } = useAuthSession();
  const [role, setRole] = useState<"CONTENT_MANAGER" | "REVIEWER">("CONTENT_MANAGER");
  const [rows, setRows] = useState<PreviewPolicyRow[]>(INITIAL_ROWS);
  const [editing, setEditing] = useState<PreviewPolicyRow | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [percent, setPercent] = useState(20);
  const [seconds, setSeconds] = useState(60);
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [auditLogs, setAuditLogs] = useState<PreviewAuditEntry[]>([
    {
      id: "prev-aud-1",
      time: "09:15",
      actor: "Reviewer Compliance",
      detail: "Baseline preview Level 3 (20% artikel / 60 detik video) disetujui untuk seluruh 8 unit.",
    },
  ]);

  const addAudit = (actor: string, detail: string) => {
    const time = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setAuditLogs((prev) => [{ id: `pa-${Date.now()}`, time, actor, detail }, ...prev]);
  };

  const openModal = (row: PreviewPolicyRow) => {
    setEditing(row);
    setEnabled(row.previewEnabled);
    setPercent(row.articlePercent);
    setSeconds(row.videoSeconds ?? 60);
    setReason("");
    setFormError(null);
  };

  const handleSavePolicy = () => {
    if (!editing) return;
    if (reason.trim().length < 5) {
      setFormError("Alasan perubahan konfigurasi preview wajib diisi minimal 5 karakter.");
      return;
    }
    if (percent < 0 || percent > 50) {
      setFormError("Batas preview artikel harus antara 0% hingga 50%.");
      return;
    }
    if (editing.hasVideo && (seconds < 0 || seconds > 180)) {
      setFormError("Batas preview video harus antara 0 hingga 180 detik.");
      return;
    }

    const aboveBaseline = enabled && (percent > 20 || (editing.hasVideo && seconds > 60));
    const nextStatus: ComplianceStatus = aboveBaseline ? "PENDING_REVIEW" : "APPROVED";

    setRows((prev) =>
      prev.map((r) =>
        r.unitId === editing.unitId
          ? {
              ...r,
              previewEnabled: enabled,
              articlePercent: enabled ? percent : 0,
              videoSeconds: editing.hasVideo ? (enabled ? seconds : 0) : null,
              complianceStatus: nextStatus,
              lastReason: reason.trim(),
            }
          : r
      )
    );

    addAudit(
      "Content Manager",
      `${editing.code}: preview=${enabled ? `${percent}% / ${editing.hasVideo ? `${seconds} dtk` : "-"}` : "NONAKTIF"} (${
        aboveBaseline ? "di atas baseline — menunggu approval Reviewer" : "sesuai baseline"
      }). Alasan: ${reason.trim()}`
    );
    setEditing(null);
  };

  const handleReviewerAction = (
    row: PreviewPolicyRow,
    action: "APPROVE" | "REJECT" | "WITHHOLD"
  ) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.unitId !== row.unitId) return r;
        if (action === "APPROVE") {
          return { ...r, complianceStatus: "APPROVED" };
        }
        if (action === "REJECT") {
          return {
            ...r,
            articlePercent: Math.min(r.articlePercent, 20),
            videoSeconds: r.hasVideo ? Math.min(r.videoSeconds ?? 60, 60) : null,
            complianceStatus: "APPROVED",
            lastReason: "Ditolak Reviewer — dikembalikan ke batas baseline 20% / 60 dtk.",
          };
        }
        return {
          ...r,
          previewEnabled: false,
          complianceStatus: "WITHHELD",
          lastReason: "Preview ditarik sementara oleh Compliance.",
        };
      })
    );

    const msg =
      action === "APPROVE"
        ? `Menyetujui batas preview ${row.code}.`
        : action === "REJECT"
          ? `Menolak pengecualian batas ${row.code} dan mengembalikan ke baseline.`
          : `Menarik preview ${row.code} (Compliance Withhold).`;
    addAudit("Reviewer Compliance", msg);
  };

  if (!isPrototype && !authLoading && !isStaff) {
    return (
      <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
        <SiteHeader
          navItems={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Katalog Level 3", href: "/belajar/level-3" },
          ]}
        />
        <main className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-12">
          <div className="w-full rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
            <h1 className="font-heading text-2xl font-bold text-[#0F172A]">
              Akses Khusus Staf
            </h1>
            <p className="mt-2 text-sm text-[#475569]">
              {authenticated
                ? "Akun Anda tidak memiliki izin untuk mengelola konfigurasi preview Level 3."
                : "Silakan masuk dengan akun staf untuk mengakses halaman ini."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href={authenticated ? "/belajar/level-3" : "/masuk"}
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0F766E]"
              >
                {authenticated ? "Kembali ke Level 3" : "Masuk"}
              </Link>
            </div>
          </div>
        </main>
        <ComplianceFooter />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
      <DemoBanner
        label="MODE DEMO / TATA KELOLA"
        description="Simulasi konfigurasi batas preview Level 3 dan persetujuan Reviewer."
      />
      <SiteHeader
        navItems={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Katalog Level 3", href: "/belajar/level-3" },
          { label: "Konfigurasi Preview", href: "/belajar/level-3/preview-config", active: true },
        ]}
        rightSlot={
          <Link
            href="/belajar/level-3"
            className="inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-[#475569] hover:text-[#0D9488]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} />
            <span className="hidden sm:inline">Kembali ke Katalog Level 3</span>
          </Link>
        }
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#0D9488]">
              Tata Kelola Batas Preview Level 3
            </p>
            <h1 className="mt-1 font-heading text-[28px] font-bold leading-tight md:text-4xl">
              Konfigurasi Preview & Kepatuhan
            </h1>
            <p className="mt-1 max-w-2xl text-sm tabular-nums text-[#475569]">
              Atur status dan batas preview artikel (baseline ≤ 20%) serta video (baseline ≤ 60 detik) pada tabel{" "}
              <code className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-xs">learning_unit_version_contents</code>.
              Batas di atas baseline memerlukan persetujuan Reviewer.
            </p>
          </div>
          {isPrototype && (
            <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-white p-1">
              <button
                type="button"
                onClick={() => setRole("CONTENT_MANAGER")}
                className={`min-h-12 rounded-lg px-3.5 text-xs font-semibold ${
                  role === "CONTENT_MANAGER"
                    ? "bg-[#0F172A] text-white"
                  : "text-[#475569]"
              }`}
            >
              Content Manager
            </button>
            <button
              type="button"
              onClick={() => setRole("REVIEWER")}
              className={`min-h-12 rounded-lg px-3.5 text-xs font-semibold ${
                role === "REVIEWER" ? "bg-[#0F172A] text-white" : "text-[#475569]"
              }`}
            >
              Reviewer Compliance
            </button>
          </div>
          )}
        </div>

        <div className="mt-6 space-y-3">
          {rows.map((row) => (
            <article
              key={row.unitId}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold tabular-nums text-[#0F172A]">
                      {row.code}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        row.complianceStatus === "APPROVED"
                          ? "bg-[#0D9488]/15 text-[#0D9488]"
                          : row.complianceStatus === "PENDING_REVIEW"
                            ? "bg-[#F59E0B]/15 text-[#92400E]"
                            : "border border-[#F59E0B] bg-[#FFFBEB] text-[#92400E]"
                      }`}
                    >
                      {row.complianceStatus === "APPROVED"
                        ? "Disetujui"
                        : row.complianceStatus === "PENDING_REVIEW"
                          ? "Menunggu Reviewer"
                          : "Ditarik Compliance"}
                    </span>
                    <span className="rounded-full bg-[#F9FAFB] px-2.5 py-0.5 text-xs tabular-nums text-[#475569]">
                      {row.previewEnabled
                        ? `Artikel ${row.articlePercent}% · Video ${
                            row.hasVideo ? `${row.videoSeconds ?? 0} dtk` : "—"
                          }`
                        : "Preview Nonaktif"}
                    </span>
                  </div>
                  <h2 className="mt-2 font-heading text-lg font-bold">{row.title}</h2>
                  <p className="mt-1 text-xs text-[#475569]">
                    Catatan terakhir: {row.lastReason}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {role === "CONTENT_MANAGER" && (
                    <button
                      type="button"
                      onClick={() => openModal(row)}
                      className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-[#0D9488] px-4 text-sm font-semibold text-[#0D9488] hover:bg-[#0D9488] hover:text-white"
                    >
                      <Settings2 className="h-4 w-4" strokeWidth={2} />
                      Ubah preview
                    </button>
                  )}

                  {role === "REVIEWER" && (
                    <>
                      {row.complianceStatus === "PENDING_REVIEW" && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleReviewerAction(row, "APPROVE")}
                            className="inline-flex min-h-12 items-center gap-1.5 rounded-xl bg-[#0D9488] px-3.5 text-sm font-semibold text-white"
                          >
                            <CheckCircle2 className="h-4 w-4" strokeWidth={2} />
                            Setujui
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReviewerAction(row, "REJECT")}
                            className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-[#F59E0B] bg-[#FFFBEB] px-3.5 text-sm font-semibold text-[#92400E]"
                          >
                            Tolak
                          </button>
                        </>
                      )}
                      {row.complianceStatus !== "WITHHELD" && (
                        <button
                          type="button"
                          onClick={() => handleReviewerAction(row, "WITHHOLD")}
                          className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 text-sm font-semibold text-amber-900"
                        >
                          <ShieldAlert className="h-4 w-4" strokeWidth={2} />
                          Tarik compliance
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Panel Audit */}
        <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#0D9488]" strokeWidth={2} />
            <h2 className="font-heading text-base font-bold">
              Log Audit Konfigurasi Preview
            </h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-[#475569]">
            {auditLogs.map((a) => (
              <li key={a.id} className="flex flex-wrap gap-2">
                <span className="font-semibold tabular-nums text-[#0F172A]">{a.time}</span>
                <span>·</span>
                <span>{a.detail}</span>
                <span className="text-xs text-[#64748B]">({a.actor})</span>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <ComplianceFooter />

      {/* Modal Ubah Batas Preview */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/60 p-0 md:items-center md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Ubah konfigurasi preview"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 md:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold">
                Konfigurasi Preview · {editing.code}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Tutup"
                className="grid h-12 w-12 place-items-center rounded-xl hover:bg-[#F9FAFB]"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>

            <div className="space-y-4">
              <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-[#E2E8F0] px-3 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[#0D9488]"
                />
                Aktifkan preview untuk unit ini (`preview_enabled`)
              </label>

              {enabled && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-sm font-semibold">
                    Batas artikel (%) — baseline ≤ 20%
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={percent}
                      onChange={(e) => setPercent(Number(e.target.value))}
                      className="min-h-12 rounded-xl border border-[#E2E8F0] px-3 tabular-nums"
                    />
                  </label>
                  {editing.hasVideo && (
                    <label className="grid gap-1.5 text-sm font-semibold">
                      Batas video (detik) — baseline ≤ 60
                      <input
                        type="number"
                        min={0}
                        max={180}
                        value={seconds}
                        onChange={(e) => setSeconds(Number(e.target.value))}
                        className="min-h-12 rounded-xl border border-[#E2E8F0] px-3 tabular-nums"
                      />
                    </label>
                  )}
                </div>
              )}

              <label className="grid gap-1.5 text-sm font-semibold">
                Alasan perubahan (wajib)
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="min-h-20 rounded-xl border border-[#E2E8F0] p-3 font-normal"
                  placeholder="Jelaskan dasar kurasi atau kepatuhan untuk perubahan batas preview..."
                />
              </label>

              {formError && (
                <p
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"
                >
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                  <span>{formError}</span>
                </p>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="min-h-12 rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold text-[#475569]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSavePolicy}
                className="min-h-12 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0B7F75]"
              >
                Simpan konfigurasi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
