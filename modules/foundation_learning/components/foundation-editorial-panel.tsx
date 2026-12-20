"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CircleAlert,
  FileText,
  History,
  Pencil,
  PlayCircle,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { foundationModules } from "../data/foundation-learning";

type EditorialStatus =
  | "DRAFT"
  | "IN_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "PUBLISHED"
  | "ARCHIVED";

interface MediaPoolItem {
  id: string;
  type: "ARTICLE" | "VIDEO";
  title: string;
  level: "LEVEL_1" | "LEVEL_2" | "LEVEL_3";
  published: boolean;
  mediaReady: boolean;
  durationMinutes: number;
}

interface UnitVersionHistory {
  version: number;
  status: EditorialStatus;
  updatedAt: string;
  actor: string;
  note: string;
}

interface EditorialUnit {
  code: string;
  title: string;
  summary: string;
  moduleCode: string;
  topic: string;
  version: number;
  status: EditorialStatus;
  mediaIds: string[];
  reviewNote?: string;
  history: UnitVersionHistory[];
}

interface AuditEntry {
  id: string;
  time: string;
  actor: string;
  message: string;
}

const MEDIA_POOL: MediaPoolItem[] = [
  {
    id: "art-l1-inflasi",
    type: "ARTICLE",
    title: "Mengenal Risiko Inflasi & Daya Beli",
    level: "LEVEL_1",
    published: true,
    mediaReady: true,
    durationMinutes: 4,
  },
  {
    id: "vid-l1-inflasi",
    type: "VIDEO",
    title: "Video: Mengapa Uang Perlu Dikelola",
    level: "LEVEL_1",
    published: true,
    mediaReady: true,
    durationMinutes: 3,
  },
  {
    id: "art-l1-ffs",
    type: "ARTICLE",
    title: "Pengenalan Komponen Fund Fact Sheet",
    level: "LEVEL_1",
    published: true,
    mediaReady: true,
    durationMinutes: 5,
  },
  {
    id: "vid-l1-processing",
    type: "VIDEO",
    title: "Video: Suku Bunga & Harga Obligasi (Sedang Transcode)",
    level: "LEVEL_1",
    published: true,
    mediaReady: false,
    durationMinutes: 4,
  },
  {
    id: "art-l1-draft",
    type: "ARTICLE",
    title: "Artikel Draft: Mekanisme Bank Kustodian (Belum Tayang)",
    level: "LEVEL_1",
    published: false,
    mediaReady: true,
    durationMinutes: 4,
  },
  {
    id: "art-l2-expense",
    type: "ARTICLE",
    title: "Membedah Expense Ratio (Level 2 — Beda Level)",
    level: "LEVEL_2",
    published: true,
    mediaReady: true,
    durationMinutes: 5,
  },
];

const STATUS_META: Record<
  EditorialStatus,
  { label: string; badgeClass: string }
> = {
  DRAFT: { label: "Draft", badgeClass: "bg-[#F1F5F9] text-[#475569]" },
  IN_REVIEW: { label: "Dalam review", badgeClass: "bg-[#F59E0B]/15 text-[#92400E]" },
  APPROVED: { label: "Disetujui", badgeClass: "bg-[#80CBC4]/30 text-[#0F172A]" },
  REJECTED: { label: "Ditolak", badgeClass: "border border-[#F59E0B] bg-[#FFFBEB] text-[#92400E]" },
  PUBLISHED: { label: "Tayang", badgeClass: "bg-[#0D9488]/15 text-[#0D9488]" },
  ARCHIVED: { label: "Arsip", badgeClass: "bg-[#E2E8F0] text-[#475569]" },
};

const INITIAL_UNITS: EditorialUnit[] = [
  {
    code: "LU-13",
    title: "Mengenal Risiko Inflasi",
    summary: "Memahami bagaimana inflasi memengaruhi nilai uang dan pentingnya literasi instrumen.",
    moduleCode: "A",
    topic: "Dasar Reksa Dana",
    version: 1,
    status: "DRAFT",
    mediaIds: [],
    history: [
      {
        version: 1,
        status: "DRAFT",
        updatedAt: "18 Des 2026, 09:10",
        actor: "Content Manager",
        note: "Draft unit awal dibuat.",
      },
    ],
  },
  {
    code: "LU-14",
    title: "Dampak Perubahan Suku Bunga bagi Pemula",
    summary: "Pengantar ringan hubungan suku bunga acuan dengan instrumen pasar uang dan obligasi.",
    moduleCode: "C",
    topic: "Jenis Reksa Dana",
    version: 1,
    status: "IN_REVIEW",
    mediaIds: ["art-l1-inflasi", "vid-l1-inflasi"],
    history: [
      {
        version: 1,
        status: "IN_REVIEW",
        updatedAt: "18 Des 2026, 09:30",
        actor: "Content Manager",
        note: "Diajukan untuk peninjauan 4 rubrik kepatuhan.",
      },
    ],
  },
  {
    code: "LU-15",
    title: "Memahami Biaya Pengelolaan & Transparansi",
    summary: "Pengenalan komponen biaya reksa dana tanpa jargon teknis berlebih.",
    moduleCode: "D",
    topic: "NAB & Biaya",
    version: 1,
    status: "APPROVED",
    mediaIds: ["art-l1-ffs"],
    history: [
      {
        version: 1,
        status: "APPROVED",
        updatedAt: "18 Des 2026, 09:38",
        actor: "Reviewer",
        note: "Lulus seluruh 4 rubrik kepatuhan edukasi.",
      },
    ],
  },
  {
    code: "LU-09",
    title: "Pengenalan Fund Fact Sheet",
    summary: "Mengenal struktur dasar dokumen resmi bulanan dari Manajer Investasi.",
    moduleCode: "E",
    topic: "Fund Fact Sheet",
    version: 2,
    status: "PUBLISHED",
    mediaIds: ["art-l1-ffs"],
    history: [
      {
        version: 1,
        status: "ARCHIVED",
        updatedAt: "10 Des 2026, 14:00",
        actor: "Content Manager",
        note: "Versi awal digantikan v2.",
      },
      {
        version: 2,
        status: "PUBLISHED",
        updatedAt: "18 Des 2026, 09:41",
        actor: "Content Manager",
        note: "Diterbitkan secara atomik.",
      },
    ],
  },
];

const REVIEW_RUBRICS = [
  "Akurasi konsep dasar reksa dana & ekosistem (MI, Bank Kustodian, APERD)",
  "Bebas klaim keuntungan pasti atau instruksi jual/beli (BR-51)",
  "Bahasa ramah pemula dan bebas jargon tanpa penjelasan",
  "Seluruh media valid (Level 1, tayang, dan aset video siap putar)",
];

function nowTimeStr() {
  return new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function FoundationEditorialPanel() {
  const [role, setRole] = useState<"CONTENT_MANAGER" | "REVIEWER">("CONTENT_MANAGER");
  const [statusFilter, setStatusFilter] = useState<"ALL" | EditorialStatus>("ALL");
  const [units, setUnits] = useState<EditorialUnit[]>(INITIAL_UNITS);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([
    {
      id: "aud-1",
      time: "09:41",
      actor: "Content Manager",
      message: "Versi LU-09 v2 diterbitkan secara atomik sebagai Level 1 Foundation.",
    },
  ]);

  // Editor modal state
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [formTitle, setFormTitle] = useState("");
  const [formSummary, setFormSummary] = useState("");
  const [formModule, setFormModule] = useState("A");
  const [formTopic, setFormTopic] = useState("Dasar Reksa Dana");
  const [formMediaIds, setFormMediaIds] = useState<string[]>([]);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [selectedPoolId, setSelectedPoolId] = useState<string>(MEDIA_POOL[0].id);

  // Review modal state
  const [reviewTarget, setReviewTarget] = useState<EditorialUnit | null>(null);
  const [checkedRubrics, setCheckedRubrics] = useState<boolean[]>([
    false,
    false,
    false,
    false,
  ]);
  const [reviewNotes, setReviewNotes] = useState("");

  // History modal state
  const [historyTarget, setHistoryTarget] = useState<EditorialUnit | null>(null);

  const appendAudit = (actor: string, message: string) => {
    setAuditLogs((prev) => [
      { id: `aud-${Date.now()}`, time: nowTimeStr(), actor, message },
      ...prev,
    ]);
  };

  const counts = useMemo(() => {
    const map: Record<string, number> = { ALL: units.length };
    for (const st of Object.keys(STATUS_META) as EditorialStatus[]) {
      map[st] = units.filter((u) => u.status === st).length;
    }
    return map;
  }, [units]);

  const filteredUnits = useMemo(
    () =>
      statusFilter === "ALL"
        ? units
        : units.filter((u) => u.status === statusFilter),
    [statusFilter, units]
  );

  const openNewEditor = () => {
    setEditingCode(null);
    setFormTitle("");
    setFormSummary("");
    setFormModule("A");
    setFormTopic("Dasar Reksa Dana");
    setFormMediaIds([]);
    setMediaError(null);
    setEditorOpen(true);
  };

  const openEditUnit = (unit: EditorialUnit) => {
    setEditingCode(unit.code);
    setFormTitle(unit.title);
    setFormSummary(unit.summary);
    setFormModule(unit.moduleCode);
    setFormTopic(unit.topic);
    setFormMediaIds([...unit.mediaIds]);
    setMediaError(null);
    setEditorOpen(true);
  };

  const handleAddMedia = () => {
    setMediaError(null);
    const candidate = MEDIA_POOL.find((m) => m.id === selectedPoolId);
    if (!candidate) return;

    if (candidate.level !== "LEVEL_1") {
      setMediaError(
        `Validasi DT-11: "${candidate.title}" berlevel ${candidate.level} dan tidak boleh dimasukkan ke unit Level 1 Foundation.`
      );
      return;
    }
    if (!candidate.published) {
      setMediaError(
        `Validasi DT-11: "${candidate.title}" belum berstatus Tayang (PUBLISHED).`
      );
      return;
    }
    if (!candidate.mediaReady) {
      setMediaError(
        `Validasi DT-10/DT-11: Aset video "${candidate.title}" masih diproses dan belum berstatus READY.`
      );
      return;
    }
    if (formMediaIds.includes(candidate.id)) {
      setMediaError("Media tersebut sudah ada di dalam unit ini (duplikat ditolak).");
      return;
    }
    setFormMediaIds((prev) => [...prev, candidate.id]);
  };

  const moveMedia = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= formMediaIds.length) return;
    const copy = [...formMediaIds];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    setFormMediaIds(copy);
  };

  const handleSaveUnit = (submitForReview: boolean) => {
    if (formTitle.trim().length < 5) {
      setMediaError("Judul unit minimal 5 karakter.");
      return;
    }
    if (submitForReview && formMediaIds.length === 0) {
      setMediaError(
        "Unit wajib memiliki minimal 1 artikel atau video Level 1 yang tayang sebelum diajukan ke review."
      );
      return;
    }

    const nextStatus: EditorialStatus = submitForReview ? "IN_REVIEW" : "DRAFT";
    const actor = role === "REVIEWER" ? "Reviewer" : "Content Manager";

    if (editingCode) {
      setUnits((prev) =>
        prev.map((u) => {
          if (u.code !== editingCode) return u;
          const nextVer = u.status === "PUBLISHED" ? u.version + 1 : u.version;
          return {
            ...u,
            title: formTitle.trim(),
            summary: formSummary.trim() || u.summary,
            moduleCode: formModule,
            topic: formTopic,
            version: nextVer,
            status: nextStatus,
            mediaIds: formMediaIds,
            history: [
              ...u.history,
              {
                version: nextVer,
                status: nextStatus,
                updatedAt: `18 Des 2026, ${nowTimeStr()}`,
                actor,
                note: submitForReview
                  ? "Diajukan untuk review 4 rubrik kepatuhan."
                  : "Perubahan draft disimpan.",
              },
            ],
          };
        })
      );
      appendAudit(
        actor,
        `${editingCode} ${submitForReview ? "diajukan ke review" : "disimpan sebagai draft"}.`
      );
    } else {
      const nextNum = 16 + units.length;
      const code = `LU-${nextNum}`;
      const created: EditorialUnit = {
        code,
        title: formTitle.trim(),
        summary: formSummary.trim() || "Ringkasan materi Level 1 Foundation.",
        moduleCode: formModule,
        topic: formTopic,
        version: 1,
        status: nextStatus,
        mediaIds: formMediaIds,
        history: [
          {
            version: 1,
            status: nextStatus,
            updatedAt: `18 Des 2026, ${nowTimeStr()}`,
            actor,
            note: submitForReview ? "Unit baru langsung diajukan ke review." : "Unit baru dibuat sebagai draft.",
          },
        ],
      };
      setUnits((prev) => [created, ...prev]);
      appendAudit(actor, `Unit baru ${code} (${created.title}) dibuat dengan status ${STATUS_META[nextStatus].label}.`);
    }

    setEditorOpen(false);
  };

  const openReviewModal = (unit: EditorialUnit) => {
    setReviewTarget(unit);
    setCheckedRubrics([false, false, false, false]);
    setReviewNotes("");
  };

  const handleReviewDecision = (approve: boolean) => {
    if (!reviewTarget) return;
    if (approve && !checkedRubrics.every(Boolean)) return;
    if (!approve && reviewNotes.trim().length < 5) return;

    const nextStatus: EditorialStatus = approve ? "APPROVED" : "REJECTED";
    setUnits((prev) =>
      prev.map((u) =>
        u.code === reviewTarget.code
          ? {
              ...u,
              status: nextStatus,
              reviewNote: reviewNotes.trim() || (approve ? "Memenuhi seluruh 4 rubrik." : "Perlu revisi."),
              history: [
                ...u.history,
                {
                  version: u.version,
                  status: nextStatus,
                  updatedAt: `18 Des 2026, ${nowTimeStr()}`,
                  actor: "Reviewer",
                  note: reviewNotes.trim() || (approve ? "Disetujui Reviewer." : "Ditolak untuk revisi."),
                },
              ],
            }
          : u
      )
    );
    appendAudit(
      "Reviewer",
      `${reviewTarget.code} v${reviewTarget.version} ${approve ? "disetujui" : "ditolak (minta revisi)"}.`
    );
    setReviewTarget(null);
  };

  const handlePublishAtomic = (unit: EditorialUnit) => {
    setUnits((prev) =>
      prev.map((u) =>
        u.code === unit.code
          ? {
              ...u,
              status: "PUBLISHED",
              history: [
                ...u.history,
                {
                  version: u.version,
                  status: "PUBLISHED",
                  updatedAt: `18 Des 2026, ${nowTimeStr()}`,
                  actor: "Content Manager",
                  note: "Diterbitkan secara atomik ke katalog Level 1 Foundation.",
                },
              ],
            }
          : u
      )
    );
    appendAudit("Content Manager", `${unit.code} v${unit.version} diterbitkan secara atomik.`);
  };

  const handleArchive = (unit: EditorialUnit) => {
    setUnits((prev) =>
      prev.map((u) =>
        u.code === unit.code
          ? {
              ...u,
              status: "ARCHIVED",
              history: [
                ...u.history,
                {
                  version: u.version,
                  status: "ARCHIVED",
                  updatedAt: `18 Des 2026, ${nowTimeStr()}`,
                  actor: "Content Manager",
                  note: "Diarsipkan (tidak dihapus fisik demi jejak audit).",
                },
              ],
            }
          : u
      )
    );
    appendAudit("Content Manager", `${unit.code} diarsipkan tanpa penghapusan fisik.`);
  };

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-sm font-semibold text-[#0D9488]">
            PB-11 · Kurikulum Kanonis Level 1
          </p>
          <h1 className="font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl">
            Kurikulum & Editorial Foundation
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Susun learning unit dari artikel dan video Level 1 yang tayang, tinjau 4 rubrik kepatuhan, lalu terbitkan secara atomik.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
              Reviewer
            </button>
          </div>
          {role === "CONTENT_MANAGER" && (
            <button
              type="button"
              onClick={openNewEditor}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0B7F75]"
            >
              <Plus className="h-4 w-4" strokeWidth={2} />
              Unit baru
            </button>
          )}
        </div>
      </div>

      {/* Filter Status Fungsional */}
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter status kurikulum">
        {(
          [
            ["ALL", "Semua"],
            ["DRAFT", "Draft"],
            ["IN_REVIEW", "Review"],
            ["APPROVED", "Disetujui"],
            ["REJECTED", "Ditolak"],
            ["PUBLISHED", "Tayang"],
            ["ARCHIVED", "Arsip"],
          ] as Array<["ALL" | EditorialStatus, string]>
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setStatusFilter(val)}
            className={`min-h-12 shrink-0 rounded-xl border px-3.5 text-sm font-semibold tabular-nums ${
              statusFilter === val
                ? "border-[#0D9488] bg-[#0D9488] text-white"
                : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#80CBC4]"
            }`}
          >
            {label} ({counts[val] ?? 0})
          </button>
        ))}
      </div>

      {/* Daftar Unit */}
      <div className="grid gap-3">
        {filteredUnits.map((item) => {
          const meta = STATUS_META[item.status];
          const needsMedia = item.mediaIds.length === 0;
          return (
            <article
              key={item.code}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold tabular-nums text-[#0F172A]">
                      {item.code} · v{item.version}
                    </span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}>
                      {meta.label}
                    </span>
                    <span className="rounded-full bg-[#F9FAFB] px-2.5 py-1 text-xs text-[#475569]">
                      Modul {item.moduleCode} · {item.topic}
                    </span>
                    <span className="text-xs tabular-nums text-[#475569]">
                      {item.mediaIds.length} media valid
                    </span>
                  </div>
                  <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-sm text-[#475569]">{item.summary}</p>
                  {needsMedia && item.status === "DRAFT" && (
                    <p className="mt-2 flex items-center gap-1.5 text-sm text-[#854D0E]">
                      <CircleAlert className="h-4 w-4 shrink-0" strokeWidth={2} />
                      Belum ada media Level 1 yang valid untuk diajukan ke review.
                    </p>
                  )}
                  {item.reviewNote && (
                    <p className="mt-2 text-xs text-[#475569]">
                      <strong>Catatan peninjauan:</strong> {item.reviewNote}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {role === "CONTENT_MANAGER" &&
                    (item.status === "DRAFT" ||
                      item.status === "REJECTED" ||
                      item.status === "PUBLISHED") && (
                      <button
                        type="button"
                        onClick={() => openEditUnit(item)}
                        className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-[#E2E8F0] px-3.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                      >
                        <Pencil className="h-4 w-4" strokeWidth={2} />
                        {item.status === "PUBLISHED" ? "Buat revisi" : "Susun"}
                      </button>
                    )}

                  {role === "REVIEWER" && item.status === "IN_REVIEW" && (
                    <button
                      type="button"
                      onClick={() => openReviewModal(item)}
                      className="inline-flex min-h-12 items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 text-sm font-semibold text-white hover:bg-[#1E293B]"
                    >
                      <ShieldCheck className="h-4 w-4" strokeWidth={2} />
                      Tinjau (4 rubrik)
                    </button>
                  )}

                  {role === "CONTENT_MANAGER" && item.status === "APPROVED" && (
                    <button
                      type="button"
                      onClick={() => handlePublishAtomic(item)}
                      className="inline-flex min-h-12 items-center gap-1.5 rounded-xl bg-[#0D9488] px-3.5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
                    >
                      <Send className="h-4 w-4" strokeWidth={2} />
                      Terbitkan
                    </button>
                  )}

                  {role === "CONTENT_MANAGER" && item.status === "PUBLISHED" && (
                    <button
                      type="button"
                      onClick={() => handleArchive(item)}
                      className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 text-sm font-semibold text-amber-900"
                    >
                      Arsipkan
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setHistoryTarget(item)}
                    className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-[#E2E8F0] px-3.5 text-sm font-semibold text-[#475569] hover:bg-[#F9FAFB]"
                  >
                    <History className="h-4 w-4" strokeWidth={2} />
                    Riwayat
                  </button>
                </div>
              </div>
            </article>
          );
        })}

        {filteredUnits.length === 0 && (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#475569]">
            Tidak ada unit kurikulum pada status ini.
          </div>
        )}
      </div>

      {/* Log Audit */}
      <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <h2 className="font-heading text-base font-bold text-[#0F172A]">
          Audit terbaru (PB-11 / PB-30)
        </h2>
        <ul className="mt-3 space-y-2 text-sm text-[#475569]">
          {auditLogs.map((log) => (
            <li key={log.id} className="flex flex-wrap gap-2">
              <span className="font-semibold tabular-nums text-[#0F172A]">{log.time}</span>
              <span>·</span>
              <span>{log.message}</span>
              <span className="text-xs text-[#64748B]">({log.actor})</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Modal Susun / Edit Unit */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/60 p-0 md:items-center md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Susun unit kurikulum Level 1"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white p-5 md:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-heading text-xl font-bold text-[#0F172A]">
                {editingCode ? `Susun unit ${editingCode}` : "Susun unit baru Level 1"}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Tutup"
                className="grid h-12 w-12 place-items-center rounded-xl hover:bg-[#F9FAFB]"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>

            <div className="grid gap-4">
              <label className="grid gap-1.5 text-sm font-semibold text-[#0F172A]">
                Judul unit
                <input
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="min-h-12 rounded-xl border border-[#E2E8F0] px-3 font-normal"
                  placeholder="Contoh: Mengenal Risiko Inflasi"
                />
              </label>

              <label className="grid gap-1.5 text-sm font-semibold text-[#0F172A]">
                Ringkasan materi
                <textarea
                  value={formSummary}
                  onChange={(e) => setFormSummary(e.target.value)}
                  className="min-h-24 rounded-xl border border-[#E2E8F0] p-3 font-normal"
                  placeholder="Jelaskan manfaat praktis unit ini bagi pemula."
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-semibold text-[#0F172A]">
                  Modul Foundation
                  <select
                    value={formModule}
                    onChange={(e) => setFormModule(e.target.value)}
                    className="min-h-12 rounded-xl border border-[#E2E8F0] px-3 font-normal"
                  >
                    {foundationModules.map((m) => (
                      <option key={m.code} value={m.code}>
                        {m.code} · {m.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1.5 text-sm font-semibold text-[#0F172A]">
                  Topik
                  <input
                    value={formTopic}
                    onChange={(e) => setFormTopic(e.target.value)}
                    className="min-h-12 rounded-xl border border-[#E2E8F0] px-3 font-normal"
                  />
                </label>
              </div>

              {/* Pemilih & Validator Media */}
              <div className="rounded-xl border border-[#E2E8F0] p-4">
                <p className="text-sm font-semibold text-[#0F172A]">
                  Media dalam unit (hanya Level 1, Tayang, & Aset READY)
                </p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <select
                    value={selectedPoolId}
                    onChange={(e) => setSelectedPoolId(e.target.value)}
                    className="min-h-12 flex-1 rounded-xl border border-[#E2E8F0] px-3 text-sm"
                  >
                    {MEDIA_POOL.map((m) => (
                      <option key={m.id} value={m.id}>
                        [{m.type === "ARTICLE" ? "Artikel" : "Video"} · {m.level}] {m.title}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddMedia}
                    className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-[#0D9488] px-4 text-sm font-semibold text-[#0D9488] hover:bg-[#0D9488] hover:text-white"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2} />
                    Tambahkan
                  </button>
                </div>

                {mediaError && (
                  <div
                    role="alert"
                    className="mt-3 flex items-start gap-2 rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-3 text-xs text-[#92400E]"
                  >
                    <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                    <span>{mediaError}</span>
                  </div>
                )}

                <ul className="mt-3 space-y-2">
                  {formMediaIds.map((id, idx) => {
                    const m = MEDIA_POOL.find((x) => x.id === id);
                    if (!m) return null;
                    return (
                      <li
                        key={id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] px-3 py-2 text-sm"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#0F172A] text-xs font-bold tabular-nums text-white">
                            {idx + 1}
                          </span>
                          {m.type === "ARTICLE" ? (
                            <FileText className="h-4 w-4 shrink-0 text-[#0D9488]" strokeWidth={2} />
                          ) : (
                            <PlayCircle className="h-4 w-4 shrink-0 text-[#0D9488]" strokeWidth={2} />
                          )}
                          <span className="font-medium text-[#0F172A]">{m.title}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveMedia(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Naikkan urutan"
                            className="grid h-12 w-12 place-items-center rounded-xl border border-[#E2E8F0] bg-white disabled:opacity-40"
                          >
                            <ArrowUp className="h-4 w-4" strokeWidth={2} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveMedia(idx, 1)}
                            disabled={idx === formMediaIds.length - 1}
                            aria-label="Turunkan urutan"
                            className="grid h-12 w-12 place-items-center rounded-xl border border-[#E2E8F0] bg-white disabled:opacity-40"
                          >
                            <ArrowDown className="h-4 w-4" strokeWidth={2} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setFormMediaIds((prev) => prev.filter((x) => x !== id))
                            }
                            aria-label="Hapus media"
                            className="grid h-12 w-12 place-items-center rounded-xl border border-[#F59E0B]/50 bg-[#FFFBEB] text-[#92400E]"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={2} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                  {formMediaIds.length === 0 && (
                    <li className="text-xs text-[#64748B]">
                      Belum ada media terpilih. Tambahkan minimal 1 artikel atau video Level 1.
                    </li>
                  )}
                </ul>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="min-h-12 rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold text-[#475569]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleSaveUnit(false)}
                className="min-h-12 rounded-xl border border-[#0D9488] px-4 text-sm font-semibold text-[#0D9488]"
              >
                Simpan draft
              </button>
              <button
                type="button"
                onClick={() => handleSaveUnit(true)}
                className="min-h-12 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0B7F75]"
              >
                Ajukan review
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tinjau 4 Rubrik (Reviewer) */}
      {reviewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/60 p-0 md:items-center md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Peninjauan 4 rubrik kepatuhan"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-2xl bg-white p-5 md:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-heading text-xl font-bold text-[#0F172A]">
                Tinjau {reviewTarget.code}: {reviewTarget.title}
              </h2>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                aria-label="Tutup"
                className="grid h-12 w-12 place-items-center rounded-xl hover:bg-[#F9FAFB]"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>

            <p className="text-sm text-[#475569]">
              Centang seluruh 4 rubrik untuk menyetujui, atau berikan catatan revisi jika ditolak.
            </p>
            <div className="mt-4 space-y-2.5">
              {REVIEW_RUBRICS.map((rubric, i) => (
                <label
                  key={rubric}
                  className="flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border border-[#E2E8F0] p-3 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={checkedRubrics[i]}
                    onChange={(e) =>
                      setCheckedRubrics((prev) =>
                        prev.map((v, idx) => (idx === i ? e.target.checked : v))
                      )
                    }
                    className="mt-1 h-4 w-4 accent-[#0D9488]"
                  />
                  <span>{rubric}</span>
                </label>
              ))}
            </div>

            <label className="mt-4 grid gap-1.5 text-sm font-semibold text-[#0F172A]">
              Catatan peninjauan (wajib jika menolak)
              <textarea
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                className="min-h-20 rounded-xl border border-[#E2E8F0] p-3 font-normal"
                placeholder="Tuliskan catatan kepatuhan atau poin revisi..."
              />
            </label>

            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="min-h-12 rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold text-[#475569]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={reviewNotes.trim().length < 5}
                onClick={() => handleReviewDecision(false)}
                className="min-h-12 rounded-xl border border-[#F59E0B] bg-[#FFFBEB] px-4 text-sm font-semibold text-[#92400E] disabled:opacity-40"
              >
                Tolak & minta revisi
              </button>
              <button
                type="button"
                disabled={!checkedRubrics.every(Boolean)}
                onClick={() => handleReviewDecision(true)}
                className="inline-flex min-h-12 items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white disabled:opacity-40"
              >
                <CheckCircle2 className="h-4 w-4" strokeWidth={2} />
                Setujui unit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Riwayat Versi */}
      {historyTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/60 p-0 md:items-center md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Riwayat versi unit"
        >
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 md:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                Riwayat versi {historyTarget.code}
              </h2>
              <button
                type="button"
                onClick={() => setHistoryTarget(null)}
                aria-label="Tutup"
                className="grid h-12 w-12 place-items-center rounded-xl hover:bg-[#F9FAFB]"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>
            <ol className="space-y-3">
              {historyTarget.history.map((h, idx) => (
                <li
                  key={`${h.version}-${idx}`}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0F172A]">
                      v{h.version} · {STATUS_META[h.status].label}
                    </span>
                    <span className="text-xs tabular-nums text-[#64748B]">
                      {h.updatedAt}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569]">{h.note}</p>
                  <p className="mt-1 text-[11px] text-[#64748B]">Aktor: {h.actor}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </main>
  );
}
