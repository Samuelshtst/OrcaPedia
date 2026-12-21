"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  CircleAlert,
  LockKeyhole,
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
type StaffActionRole = "CONTENT_MANAGER" | "REVIEWER" | "ADMIN";

interface PreviewPolicyRow {
  unitId: string;
  code: string;
  title: string;
  previewEnabled: boolean;
  articlePercent: number;
  videoSeconds: number | null;
  hasVideo: boolean;
  articleContentId: string | null;
  videoContentId: string | null;
  complianceStatus: ComplianceStatus;
  lastReason: string;
}

interface PreviewAuditEntry {
  id: string;
  time: string;
  actor: string;
  detail: string;
}

interface Level3ApiUnitContent {
  id: string;
  contentType: "ARTICLE" | "VIDEO";
  previewEnabled: boolean;
  previewLimitPercent: number | null;
  previewLimitSeconds: number | null;
}

interface Level3ApiUnit {
  id: string;
  unitCode: string;
  slug: string;
  title: string;
  contents: Level3ApiUnitContent[];
}

function mapSessionRoleToStaff(role: string | null | undefined): StaffActionRole {
  switch (role?.toUpperCase()) {
    case "ADMIN":
      return "ADMIN";
    case "REVIEWER":
      return "REVIEWER";
    default:
      return "CONTENT_MANAGER";
  }
}

const INITIAL_ROWS: PreviewPolicyRow[] = advancedLearningUnits.map((u) => ({
  unitId: u.id,
  code: u.code,
  title: u.title,
  previewEnabled: u.previewEnabled,
  articlePercent: u.articlePreviewPercent,
  videoSeconds: u.videoPreviewSeconds,
  hasVideo: u.hasVideo,
  articleContentId: null,
  videoContentId: null,
  complianceStatus: "APPROVED",
  lastReason: "Batas standar preview (maks. 20% artikel / 60 detik video).",
}));

export function Level3PreviewConfigPage({
  initialSessionRole = null,
}: {
  initialSessionRole?: string | null;
} = {}) {
  const isPrototype = isPrototypeMode();
  const { loading: authLoading, authenticated, isStaff, user } = useAuthSession();
  const [protoRole, setProtoRole] = useState<"CONTENT_MANAGER" | "REVIEWER">("CONTENT_MANAGER");
  const effectiveRole: StaffActionRole = isPrototype
    ? protoRole
    : mapSessionRoleToStaff(user?.role ?? initialSessionRole);

  const canEdit = effectiveRole === "CONTENT_MANAGER" || effectiveRole === "ADMIN";
  const canReview = effectiveRole === "REVIEWER" || effectiveRole === "ADMIN";

  const [rows, setRows] = useState<PreviewPolicyRow[]>(INITIAL_ROWS);
  const [loadingUnits, setLoadingUnits] = useState(!isPrototype);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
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
      detail: "Batas standar preview Level 3 (20% artikel / 60 detik video) aktif untuk seluruh 8 unit.",
    },
  ]);

  const addAudit = (actor: string, detail: string) => {
    const time = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setAuditLogs((prev) => [{ id: `pa-${Date.now()}`, time, actor, detail }, ...prev]);
  };

  const loadUnitsFromApi = useCallback(async () => {
    if (isPrototype) return;
    setLoadingUnits(true);
    try {
      const res = await fetch("/api/level-3/units", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { ok?: boolean; units?: Level3ApiUnit[] };
      if (!data.ok || !Array.isArray(data.units)) return;
      setRows(
        data.units.map((u) => {
          const article = u.contents.find((c) => c.contentType === "ARTICLE") ?? null;
          const video = u.contents.find((c) => c.contentType === "VIDEO") ?? null;
          const artEnabled = article ? article.previewEnabled : false;
          const vidEnabled = video ? video.previewEnabled : false;
          const anyEnabled = artEnabled || vidEnabled;
          const artPct = artEnabled ? Math.round(article?.previewLimitPercent ?? 20) : 0;
          const vidSec = video ? (vidEnabled ? (video.previewLimitSeconds ?? 60) : 0) : null;
          const aboveBaseline = anyEnabled && (artPct > 20 || (vidSec !== null && vidSec > 60));
          return {
            unitId: u.id,
            code: u.unitCode,
            title: u.title,
            previewEnabled: anyEnabled,
            articlePercent: artPct,
            videoSeconds: vidSec,
            hasVideo: Boolean(video),
            articleContentId: article?.id ?? null,
            videoContentId: video?.id ?? null,
            complianceStatus: !anyEnabled
              ? "WITHHELD"
              : aboveBaseline
                ? "PENDING_REVIEW"
                : "APPROVED",
            lastReason: anyEnabled
              ? "Tersinkron dari database kurikulum."
              : "Preview sedang dinonaktifkan.",
          };
        }),
      );
    } catch {
      setFeedback("Gagal memuat konfigurasi preview terbaru dari server.");
    } finally {
      setLoadingUnits(false);
    }
  }, [isPrototype]);

  useEffect(() => {
    void loadUnitsFromApi();
  }, [loadUnitsFromApi]);

  const patchContentPreview = async (payload: {
    contentId: string;
    previewEnabled: boolean;
    previewLimitPercent: number | null;
    previewLimitSeconds: number | null;
    reason: string;
  }) => {
    const res = await fetch("/api/level-3/units", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
    if (!res.ok || !data?.ok) {
      throw new Error(data?.message ?? "Gagal menyimpan konfigurasi preview ke server.");
    }
  };

  const openModal = (row: PreviewPolicyRow) => {
    setEditing(row);
    setEnabled(row.previewEnabled);
    setPercent(row.articlePercent || 20);
    setSeconds(row.videoSeconds ?? 60);
    setReason("");
    setFormError(null);
  };

  const handleSavePolicy = async () => {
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
    const nextStatus: ComplianceStatus = !enabled
      ? "WITHHELD"
      : aboveBaseline
        ? "PENDING_REVIEW"
        : "APPROVED";

    if (!isPrototype) {
      setSaving(true);
      setFormError(null);
      try {
        const requests: Promise<void>[] = [];
        if (editing.articleContentId) {
          requests.push(
            patchContentPreview({
              contentId: editing.articleContentId,
              previewEnabled: enabled,
              previewLimitPercent: enabled ? percent : null,
              previewLimitSeconds: null,
              reason: reason.trim(),
            }),
          );
        }
        if (editing.videoContentId) {
          requests.push(
            patchContentPreview({
              contentId: editing.videoContentId,
              previewEnabled: enabled,
              previewLimitPercent: null,
              previewLimitSeconds: enabled ? seconds : null,
              reason: reason.trim(),
            }),
          );
        }
        await Promise.all(requests);
        await loadUnitsFromApi();
        setFeedback(`Konfigurasi preview ${editing.code} berhasil disimpan ke server.`);
      } catch (err) {
        setFormError(err instanceof Error ? err.message : "Gagal menyimpan konfigurasi preview.");
        setSaving(false);
        return;
      } finally {
        setSaving(false);
      }
    } else {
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
            : r,
        ),
      );
    }

    addAudit(
      effectiveRole === "ADMIN" ? "Admin" : "Content Manager",
      `${editing.code}: preview=${enabled ? `${percent}% / ${editing.hasVideo ? `${seconds} dtk` : "-"}` : "NONAKTIF"} (${
        aboveBaseline ? "di atas batas standar — menunggu tinjauan Reviewer" : "sesuai batas standar"
      }). Alasan: ${reason.trim()}`,
    );
    setEditing(null);
  };

  const handleReviewerAction = async (
    row: PreviewPolicyRow,
    action: "APPROVE" | "REJECT" | "WITHHOLD",
  ) => {
    const actionReason =
      action === "APPROVE"
        ? "Disetujui Reviewer Compliance sesuai hasil peninjauan."
        : action === "REJECT"
          ? "Ditolak Reviewer — dikembalikan ke batas standar 20% artikel / 60 detik video."
          : "Preview ditarik sementara oleh Reviewer Compliance.";

    if (!isPrototype && (action === "REJECT" || action === "WITHHOLD")) {
      setSaving(true);
      try {
        const requests: Promise<void>[] = [];
        const enableFlag = action === "REJECT";
        if (row.articleContentId) {
          requests.push(
            patchContentPreview({
              contentId: row.articleContentId,
              previewEnabled: enableFlag,
              previewLimitPercent: enableFlag ? Math.min(row.articlePercent || 20, 20) : null,
              previewLimitSeconds: null,
              reason: actionReason,
            }),
          );
        }
        if (row.videoContentId) {
          requests.push(
            patchContentPreview({
              contentId: row.videoContentId,
              previewEnabled: enableFlag,
              previewLimitPercent: null,
              previewLimitSeconds: enableFlag ? Math.min(row.videoSeconds ?? 60, 60) : null,
              reason: actionReason,
            }),
          );
        }
        await Promise.all(requests);
        await loadUnitsFromApi();
        setFeedback(`Tindakan ${action === "WITHHOLD" ? "penarikan preview" : "pengembalian batas standar"} untuk ${row.code} tersimpan.`);
      } catch (err) {
        setFeedback(err instanceof Error ? err.message : "Gagal menyimpan tindakan Reviewer.");
        setSaving(false);
        return;
      } finally {
        setSaving(false);
      }
    } else {
      setRows((prev) =>
        prev.map((r) => {
          if (r.unitId !== row.unitId) return r;
          if (action === "APPROVE") {
            return { ...r, complianceStatus: "APPROVED", lastReason: actionReason };
          }
          if (action === "REJECT") {
            return {
              ...r,
              previewEnabled: true,
              articlePercent: Math.min(r.articlePercent || 20, 20),
              videoSeconds: r.hasVideo ? Math.min(r.videoSeconds ?? 60, 60) : null,
              complianceStatus: "APPROVED",
              lastReason: actionReason,
            };
          }
          return {
            ...r,
            previewEnabled: false,
            complianceStatus: "WITHHELD",
            lastReason: actionReason,
          };
        }),
      );
    }

    const msg =
      action === "APPROVE"
        ? `Menyetujui batas preview ${row.code}.`
        : action === "REJECT"
          ? `Menolak pengecualian batas ${row.code} dan mengembalikan ke batas standar.`
          : `Menarik preview ${row.code} untuk peninjauan kepatuhan.`;
    addAudit(effectiveRole === "ADMIN" ? "Admin" : "Reviewer Compliance", msg);
  };

  if (!isPrototype && authLoading && !initialSessionRole) {
    return (
      <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
        <SiteHeader
          navItems={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Katalog Level 3", href: "/belajar/level-3" },
          ]}
        />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8" aria-busy="true">
          <div className="h-10 w-64 animate-pulse rounded-xl bg-[#E2E8F0]" />
          <div className="mt-6 space-y-3">
            <div className="h-28 animate-pulse rounded-2xl bg-[#E2E8F0]" />
            <div className="h-28 animate-pulse rounded-2xl bg-[#E2E8F0]" />
          </div>
        </main>
        <ComplianceFooter />
      </div>
    );
  }

  if (!isPrototype && !authLoading && !isStaff && !initialSessionRole) {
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
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#F59E0B]/15 text-[#92400E]">
              <LockKeyhole className="h-6 w-6" strokeWidth={2} />
            </div>
            <h1 className="mt-4 font-heading text-2xl font-bold text-[#0F172A]">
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
              Konfigurasi Preview &amp; Kepatuhan
            </h1>
            <p className="mt-1 max-w-2xl text-sm tabular-nums text-[#475569]">
              Atur status dan batas preview artikel (standar ≤ 20%) serta video (standar ≤ 60 detik) untuk setiap unit Level 3. Batas di atas standar memerlukan tinjauan Reviewer Compliance.
            </p>
          </div>
          {isPrototype && (
            <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-white p-1">
              <button
                type="button"
                onClick={() => setProtoRole("CONTENT_MANAGER")}
                className={`min-h-12 rounded-lg px-3.5 text-xs font-semibold ${
                  protoRole === "CONTENT_MANAGER"
                    ? "bg-[#0F172A] text-white"
                    : "text-[#475569]"
                }`}
              >
                Content Manager
              </button>
              <button
                type="button"
                onClick={() => setProtoRole("REVIEWER")}
                className={`min-h-12 rounded-lg px-3.5 text-xs font-semibold ${
                  protoRole === "REVIEWER" ? "bg-[#0F172A] text-white" : "text-[#475569]"
                }`}
              >
                Reviewer Compliance
              </button>
            </div>
          )}
        </div>

        {feedback && (
          <div
            role="status"
            className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#0D9488]/30 bg-[#0D9488]/10 px-4 py-3 text-sm text-[#0F766E]"
          >
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Tutup pemberitahuan"
              className="grid h-12 w-12 place-items-center rounded-lg hover:bg-white/60"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        )}

        <div className="mt-6 space-y-3">
          {loadingUnits ? (
            <>
              <div className="h-28 animate-pulse rounded-2xl bg-[#E2E8F0]" />
              <div className="h-28 animate-pulse rounded-2xl bg-[#E2E8F0]" />
            </>
          ) : (
            rows.map((row) => (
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
                    {canEdit && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => openModal(row)}
                        className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-[#0D9488] px-4 text-sm font-semibold text-[#0D9488] hover:bg-[#0D9488] hover:text-white disabled:opacity-50"
                      >
                        <Settings2 className="h-4 w-4" strokeWidth={2} />
                        Ubah preview
                      </button>
                    )}

                    {canReview && (
                      <>
                        {row.complianceStatus === "PENDING_REVIEW" && (
                          <>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void handleReviewerAction(row, "APPROVE")}
                              className="inline-flex min-h-12 items-center gap-1.5 rounded-xl bg-[#0D9488] px-3.5 text-sm font-semibold text-white disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-4 w-4" strokeWidth={2} />
                              Setujui
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void handleReviewerAction(row, "REJECT")}
                              className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-[#F59E0B] bg-[#FFFBEB] px-3.5 text-sm font-semibold text-[#92400E] disabled:opacity-50"
                            >
                              Tolak
                            </button>
                          </>
                        )}
                        {row.complianceStatus !== "WITHHELD" && (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleReviewerAction(row, "WITHHOLD")}
                            className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 text-sm font-semibold text-amber-900 disabled:opacity-50"
                          >
                            <ShieldAlert className="h-4 w-4" strokeWidth={2} />
                            Tarik preview
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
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
              <label
                htmlFor="preview-enabled-toggle"
                className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-[#E2E8F0] px-3 text-sm font-semibold"
              >
                <input
                  id="preview-enabled-toggle"
                  name="previewEnabled"
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[#0D9488]"
                />
                Aktifkan preview untuk unit ini
              </label>

              {enabled && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label htmlFor="preview-article-pct" className="grid gap-1.5 text-sm font-semibold">
                    Batas artikel (%) — standar ≤ 20%
                    <input
                      id="preview-article-pct"
                      name="articlePercent"
                      type="number"
                      min={0}
                      max={50}
                      value={percent}
                      onChange={(e) => setPercent(Number(e.target.value))}
                      className="min-h-12 rounded-xl border border-[#E2E8F0] px-3 tabular-nums"
                    />
                  </label>
                  {editing.hasVideo && (
                    <label htmlFor="preview-video-sec" className="grid gap-1.5 text-sm font-semibold">
                      Batas video (detik) — standar ≤ 60
                      <input
                        id="preview-video-sec"
                        name="videoSeconds"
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

              <label htmlFor="preview-change-reason" className="grid gap-1.5 text-sm font-semibold">
                Alasan perubahan (wajib)
                <textarea
                  id="preview-change-reason"
                  name="reason"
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
                disabled={saving}
                onClick={() => setEditing(null)}
                className="min-h-12 rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold text-[#475569]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSavePolicy()}
                className="min-h-12 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0B7F75] disabled:opacity-50"
              >
                {saving ? "Menyimpan..." : "Simpan konfigurasi"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
