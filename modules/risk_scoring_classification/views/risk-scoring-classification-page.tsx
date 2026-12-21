"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronRight,
  CircleAlert,
  Clock3,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  TableProperties,
  UserRound,
} from "lucide-react";
import { SiteHeader } from "@/shared/components/site-header";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { DemoBanner } from "@/shared/components/demo-banner";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import { useAuthSession } from "@/shared/lib/use-auth-status";

type ViewMode = "user" | "operator";
type OperatorTab = "jobs" | "ruleset" | "detail";
type ProcessingStatus = "processing" | "completed" | "slow" | "configuration" | "failed";

type OperatorRuleSet = {
  id: string;
  ruleSetCode: string;
  version: number;
  status: string;
  scoreScaleMin: number | null;
  scoreScaleMax: number | null;
  bands: Array<{
    riskCategory: string;
    scoreMin: number | null;
    scoreMax: number | null;
    minInclusive: boolean;
    maxInclusive: boolean;
  }>;
};

type OperatorJob = {
  resultId: string;
  attemptId: string;
  ruleSetCode: string;
  totalScore: number | null;
  riskCategory: string;
  calculatedAt: string;
  contributions: Array<{
    category: string;
    questionCode: string;
    contribution: number | null;
  }>;
};

type ScoringApiResponse = {
  ok: boolean;
  userSurface: {
    status: "no_attempt" | "draft_only" | "processing" | "completed";
    attemptId: string | null;
    calculatedAt?: string;
  };
  operatorData: {
    ruleSets: OperatorRuleSet[];
    jobs: OperatorJob[];
  } | null;
};

const CATEGORY_LABELS: Record<string, string> = {
  INVESTMENT_GOAL: "Tujuan",
  INVESTMENT_HORIZON: "Jangka waktu",
  LOSS_TOLERANCE: "Toleransi penurunan",
  FINANCIAL_CONDITION: "Kondisi finansial",
  INVESTMENT_EXPERIENCE: "Pengalaman",
  INVESTMENT_KNOWLEDGE: "Pengetahuan",
};

const fixtureJobs = [
  { id: "RPA-482910", ruleset: "RS-1.0", status: "Diproses", time: "08:42", retryable: false },
  { id: "RPA-482877", ruleset: "RS-1.0", status: "Berhasil", time: "08:31", retryable: false },
  { id: "RPA-482844", ruleset: "RS-1.0", status: "Gagal", time: "08:20", retryable: true },
  { id: "RPA-482811", ruleset: "—", status: "Konfigurasi-belum-siap", time: "08:05", retryable: true },
];

function formatShortTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function formatAttemptDisplay(id: string | null): string {
  if (!id) return "—";
  if (id.length <= 16) return id;
  return id.slice(0, 8).toUpperCase();
}

export function RiskScoringClassificationPage() {
  const isPrototype = isPrototypeMode();
  const { isStaff } = useAuthSession();
  const router = useRouter();
  const autoRetryTriggeredRef = useRef(false);

  const [viewMode, setViewMode] = useState<ViewMode>("user");
  const [activeTab, setActiveTab] = useState<OperatorTab>("jobs");
  const [processingStatus, setProcessingStatus] = useState<ProcessingStatus>("processing");
  const [completedStep, setCompletedStep] = useState(2);
  const [retrying, setRetrying] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [userName, setUserName] = useState("Pengguna");
  const [draftOnly, setDraftOnly] = useState(false);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [operatorData, setOperatorData] = useState<ScoringApiResponse["operatorData"]>(null);
  const [toast, setToast] = useState("");
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [bands, setBands] = useState({ conservative: 39, moderate: 69 });
  const [jobFilter, setJobFilter] = useState<string>("Semua");

  const applyServerState = useCallback((data: ScoringApiResponse) => {
    setOperatorData(data.operatorData ?? null);
    const surface = data.userSurface;
    setAttemptId(surface.attemptId ?? null);

    if (surface.status === "no_attempt" || surface.status === "draft_only") {
      setDraftOnly(true);
      setProcessingStatus("processing");
      setCompletedStep(1);
    } else if (surface.status === "completed") {
      setDraftOnly(false);
      setProcessingStatus("completed");
      setCompletedStep(4);
    } else {
      setDraftOnly(false);
      setProcessingStatus("processing");
      setCompletedStep(2);
    }
  }, []);

  const triggerScoringRetry = useCallback(async () => {
    const res = await fetch("/api/risk-scoring", { method: "POST" });
    if (res.status === 401) {
      router.replace("/masuk?reason=ended");
      return false;
    }
    const body = (await res.json().catch(() => ({}))) as { ok?: boolean; code?: string };
    if (!res.ok || !body.ok) {
      if (body.code === "CONFIGURATION_NOT_READY") {
        setProcessingStatus("configuration");
      } else {
        setProcessingStatus("failed");
      }
      return false;
    }
    const refreshed = await fetch("/api/risk-scoring", { cache: "no-store" });
    if (refreshed.ok) {
      const data = (await refreshed.json()) as ScoringApiResponse;
      applyServerState(data);
    }
    return true;
  }, [applyServerState, router]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const [sessionRes, scoreRes] = await Promise.all([
          fetch("/api/auth/session", { cache: "no-store" }),
          fetch("/api/risk-scoring", { cache: "no-store" }),
        ]);

        if (cancelled) return;

        if (sessionRes.status === 401 || scoreRes.status === 401) {
          router.replace("/masuk?reason=required");
          return;
        }

        if (sessionRes.ok) {
          const sData = (await sessionRes.json()) as {
            authenticated?: boolean;
            user?: { fullName?: string } | null;
          };
          if (!sData?.authenticated) {
            router.replace("/masuk?reason=required");
            return;
          }
          if (sData.user?.fullName?.trim()) {
            setUserName(sData.user.fullName.trim());
          }
        }

        if (scoreRes.ok) {
          const data = (await scoreRes.json()) as ScoringApiResponse;
          applyServerState(data);

          if (data.userSurface.status === "processing" && !autoRetryTriggeredRef.current) {
            autoRetryTriggeredRef.current = true;
            setCompletedStep(3);
            await triggerScoringRetry();
          }
        } else {
          setProcessingStatus("failed");
        }
        setSessionReady(true);
      } catch {
        if (!cancelled) {
          setProcessingStatus("failed");
          setSessionReady(true);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [applyServerState, router, triggerScoringRetry]);

  const retry = async () => {
    if (retrying) return;
    setRetrying(true);
    setProcessingStatus("processing");
    setCompletedStep(2);
    try {
      await triggerScoringRetry();
    } finally {
      setRetrying(false);
    }
  };

  const displayJobs = useMemo(() => {
    if (operatorData && operatorData.jobs.length > 0) {
      return operatorData.jobs.map((j) => ({
        id: formatAttemptDisplay(j.attemptId),
        fullId: j.attemptId,
        ruleset: j.ruleSetCode,
        status: "Berhasil",
        time: formatShortTime(j.calculatedAt),
        retryable: false,
      }));
    }
    if (isPrototype) {
      return fixtureJobs.map((j) => ({ ...j, fullId: j.id }));
    }
    return [];
  }, [isPrototype, operatorData]);

  const filteredJobs = useMemo(
    () =>
      jobFilter === "Semua"
        ? displayJobs
        : displayJobs.filter((j) => j.status === jobFilter),
    [displayJobs, jobFilter]
  );

  const primaryRuleSet = operatorData?.ruleSets[0] ?? null;
  const primaryJob = operatorData?.jobs[0] ?? null;

  const bandValidation = useMemo(() => {
    const valid =
      Number.isFinite(bands.conservative) &&
      Number.isFinite(bands.moderate) &&
      bands.conservative >= 0 &&
      bands.moderate > bands.conservative &&
      bands.moderate <= 100;
    return valid
      ? "Band valid: tidak ada gap atau overlap"
      : "Band tidak valid: periksa batas rentang";
  }, [bands]);

  if (!sessionReady) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#F9FAFB] text-[#0F172A]">
        <div className="h-10 w-10 animate-pulse rounded-full bg-[#80CBC4]/30" aria-label="Memuat pemrosesan" />
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
      <DemoBanner
        label="MODE DEMO / SIMULASI"
        description="Status pemrosesan dan ruleset penilaian pada halaman ini adalah fixture simulasi."
      />
      <SiteHeader
        navItems={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Asesmen", href: "/asesmen" },
          { label: "Penilaian", href: "/penilaian-risiko", active: true },
          { label: "Hasil Profil", href: "/hasil-profil" },
        ]}
        rightSlot={
          <div className="flex items-center gap-2">
            {(isPrototype || isStaff) && (
              <div className="flex rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-1" aria-label="Pilih tampilan">
                <button
                  type="button"
                  className={`min-h-12 rounded-lg px-3 text-xs font-semibold sm:text-sm ${viewMode === "user" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569]"}`}
                  onClick={() => setViewMode("user")}
                  aria-pressed={viewMode === "user"}
                >
                  Pengguna
                </button>
                <button
                  type="button"
                  className={`min-h-12 rounded-lg px-3 text-xs font-semibold sm:text-sm ${viewMode === "operator" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569]"}`}
                  onClick={() => setViewMode("operator")}
                  aria-pressed={viewMode === "operator"}
                >
                  Operator
                </button>
              </div>
            )}
            <div className="relative">
              <button
                type="button"
                className="flex min-h-12 items-center gap-2 rounded-xl px-2 text-sm font-semibold"
                onClick={() => setAccountMenuOpen((value) => !value)}
                aria-expanded={accountMenuOpen}
              >
                <span className="grid h-9 w-9 place-items-center rounded-full bg-[#0F172A] text-sm text-white">
                  {userName.slice(0, 1).toUpperCase()}
                </span>
                <UserRound className="hidden h-4 w-4 sm:block" strokeWidth={2} />
              </button>
              {accountMenuOpen && (
                <div className="absolute right-0 mt-1 w-44 rounded-xl border border-[#E2E8F0] bg-white p-2 shadow-lg">
                  <button type="button" className="min-h-12 w-full rounded-lg px-3 text-left text-sm hover:bg-[#F9FAFB]" onClick={() => router.push("/dashboard")}>
                    Dashboard
                  </button>
                  <button type="button" className="min-h-12 w-full rounded-lg px-3 text-left text-sm hover:bg-[#F9FAFB]" onClick={() => router.push("/akun")}>
                    Akun Saya
                  </button>
                </div>
              )}
            </div>
          </div>
        }
      />

      {viewMode === "user" ? (
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 md:py-16">
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 md:p-10">
            <div className="flex items-start justify-between gap-4">
              <div>
                {isPrototype && (
                  <span className="inline-flex rounded-full bg-[#0D9488]/10 px-3 py-1 text-xs font-semibold text-[#0D9488]">SIMULASI</span>
                )}
                <h1 className="mt-4 font-heading text-[28px] font-bold leading-tight md:text-4xl">
                  {draftOnly
                    ? "Selesaikan asesmen terlebih dahulu"
                    : processingStatus === "completed"
                      ? "Penilaian selesai"
                      : "Memproses jawaban Anda"}
                </h1>
                <p className="mt-3 max-w-xl text-sm leading-6 text-[#475569] md:text-base">
                  {draftOnly
                    ? "Kirim asesmen terlebih dahulu agar jawaban Anda dapat diproses."
                    : processingStatus === "completed"
                      ? "Hasil profil Anda sudah siap ditampilkan di halaman hasil."
                      : "Jawaban Anda sudah terkunci dan aman. Biasanya selesai dalam hitungan detik."}
                </p>
              </div>
              <ShieldCheck className="hidden h-12 w-12 text-[#80CBC4] sm:block" strokeWidth={2} aria-hidden="true" />
            </div>

            {!draftOnly && (
              <>
                <div className="mt-8 space-y-5" aria-label="Tahap pemrosesan">
                  {[
                    "Jawaban diterima",
                    "Memeriksa kelengkapan dan aturan",
                    "Menghitung penilaian",
                    "Menyiapkan hasil",
                  ].map((label, index) => {
                    const step = index + 1;
                    const done = processingStatus === "completed" || step < completedStep;
                    const current = processingStatus !== "completed" && step === completedStep;
                    return (
                      <div key={label} className="flex items-center gap-3">
                        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border ${done ? "border-[#0D9488] bg-[#0D9488] text-white" : current ? "border-[#0D9488] bg-white text-[#0D9488]" : "border-[#CBD5E1] bg-white text-[#94A3B8]"}`}>
                          {done ? <Check className="h-4 w-4" strokeWidth={2} /> : current ? <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#0D9488]" /> : <span className="h-2 w-2 rounded-full bg-[#CBD5E1]" />}
                        </span>
                        <span className={`text-sm ${done || current ? "font-semibold text-[#0F172A]" : "text-[#475569]"}`}>{label}</span>
                      </div>
                    );
                  })}
                </div>

                {processingStatus === "slow" && (
                  <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm text-[#92400E]">
                    <Clock3 className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2} />
                    <span>Prosesnya lebih lama dari biasanya. Jawaban Anda tetap aman dan akan dicoba kembali otomatis.</span>
                  </div>
                )}
                {processingStatus === "configuration" && (
                  <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm text-[#92400E]">
                    <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2} />
                    <span>Penilaian belum tersedia saat ini. Tim kami sedang menyiapkan aturan penilaian. Jawaban Anda tetap tersimpan.</span>
                  </div>
                )}
                {processingStatus === "failed" && (
                  <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm text-[#92400E]">
                    <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2} />
                    <span>Penilaian belum dapat diselesaikan. Tidak ada hasil sementara yang ditampilkan.</span>
                  </div>
                )}
              </>
            )}

            {draftOnly ? (
              <button
                type="button"
                className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 font-semibold text-white"
                onClick={() => router.push("/asesmen")}
              >
                Lanjutkan ke asesmen <ChevronRight className="h-4 w-4" strokeWidth={2} />
              </button>
            ) : processingStatus === "completed" ? (
              <button
                type="button"
                className="mt-8 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 font-semibold text-white"
                onClick={() => router.push("/hasil-profil")}
              >
                Lihat hasil profil <ChevronRight className="h-4 w-4" strokeWidth={2} />
              </button>
            ) : processingStatus === "failed" || processingStatus === "configuration" ? (
              <button
                type="button"
                disabled={retrying}
                className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] px-5 font-semibold disabled:opacity-50"
                onClick={() => void retry()}
              >
                <RefreshCw className={`h-4 w-4 ${retrying ? "animate-spin" : ""}`} strokeWidth={2} /> Cek status lagi
              </button>
            ) : null}

            <div className="mt-8 border-t border-[#E2E8F0] pt-5 text-xs leading-5 text-[#475569]">
              Alat personalisasi edukasi, bukan pengganti asesmen resmi APERD dan bukan nasihat investasi.
            </div>
          </section>
          {attemptId && (
            <p className="mt-5 text-center text-xs text-[#475569]">
              ID attempt <span className="font-semibold tabular-nums" title={attemptId}>{formatAttemptDisplay(attemptId)}</span>
            </p>
          )}

          {isPrototype && (
            <details className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-2">
              <summary className="flex min-h-12 cursor-pointer items-center text-sm font-semibold text-[#0F172A]">
                Panel Demo — simulasi status pemrosesan (WF-06)
              </summary>
              <div className="mt-3 flex flex-wrap gap-2">
                {(
                  [
                    ["processing", "Memproses"],
                    ["completed", "Selesai"],
                    ["slow", "Proses lambat"],
                    ["configuration", "Konfigurasi belum siap"],
                    ["failed", "Gagal"],
                  ] as Array<[ProcessingStatus, string]>
                ).map(([st, label]) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      setDraftOnly(false);
                      setProcessingStatus(st);
                      setCompletedStep(st === "completed" ? 4 : 2);
                    }}
                    className={`min-h-12 rounded-xl border px-3 text-xs font-semibold ${
                      processingStatus === st
                        ? "border-[#0D9488] bg-[#0D9488] text-white"
                        : "border-[#E2E8F0] bg-white text-[#475569]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </details>
          )}
        </main>
      ) : (
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              {isPrototype && (
                <span className="text-xs font-semibold text-[#F59E0B]">SIMULASI · DATA FIXTURE</span>
              )}
              <h1 className="mt-2 font-heading text-[28px] font-bold leading-tight md:text-4xl">Konsol Operasional Penilaian Risiko</h1>
              <p className="mt-2 text-sm text-[#475569]">Pantau status pemrosesan, versi ruleset, dan detail hasil evaluasi.</p>
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto border-b border-[#E2E8F0]" role="tablist">
            {([
              ["jobs", "Monitor Job", TableProperties],
              ["ruleset", "Ruleset", ShieldCheck],
              ["detail", "Detail Hasil", UserRound],
            ] as const).map(([tab, label, Icon]) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeTab === tab}
                className={`flex min-h-12 items-center gap-2 border-b-2 px-4 text-sm font-semibold ${activeTab === tab ? "border-[#0D9488] text-[#0D9488]" : "border-transparent text-[#475569]"}`}
                onClick={() => setActiveTab(tab)}
              >
                <Icon className="h-4 w-4" strokeWidth={2} /> {label}
              </button>
            ))}
          </div>

          {activeTab === "jobs" && (
            <section className="mt-6 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
              <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] bg-[#F9FAFB] p-4" role="group" aria-label="Filter status job">
                {["Semua", "Berhasil", "Diproses", "Gagal", "Konfigurasi-belum-siap"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setJobFilter(st)}
                    className={`min-h-12 rounded-xl border px-3 text-xs font-semibold ${
                      jobFilter === st
                        ? "border-[#0D9488] bg-[#0D9488] text-white"
                        : "border-[#E2E8F0] bg-white text-[#475569]"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F9FAFB] text-xs text-[#475569]">
                    <tr>
                      <th className="px-5 py-4">Attempt</th>
                      <th className="px-5 py-4">Ruleset</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Waktu</th>
                      <th className="px-5 py-4">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredJobs.length === 0 ? (
                      <tr className="border-t border-[#E2E8F0]">
                        <td colSpan={5} className="px-5 py-8 text-center text-sm text-[#475569]">
                          Belum ada job penilaian untuk filter ini.
                        </td>
                      </tr>
                    ) : (
                      filteredJobs.map((job) => (
                        <tr key={job.fullId} className="border-t border-[#E2E8F0]">
                          <td className="px-5 py-4 font-semibold tabular-nums" title={job.fullId}>{job.id}</td>
                          <td className="px-5 py-4">{job.ruleset}</td>
                          <td className="px-5 py-4">
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${job.status === "Berhasil" ? "bg-[#0D9488]/10 text-[#0D9488]" : job.status === "Gagal" ? "bg-[#F59E0B]/15 text-[#92400E]" : "bg-[#E2E8F0] text-[#475569]"}`}>
                              {job.status}
                            </span>
                          </td>
                          <td className="px-5 py-4 tabular-nums">{job.time}</td>
                          <td className="px-5 py-4">
                            {job.retryable ? (
                              <button
                                type="button"
                                className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 text-xs font-semibold"
                                onClick={() => {
                                  setToast("Retry berhasil; hasil tidak dibuat ganda");
                                  setTimeout(() => setToast(""), 2600);
                                }}
                              >
                                <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} /> Retry
                              </button>
                            ) : <span className="text-xs text-[#94A3B8]">—</span>}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === "ruleset" && (
            <section className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_0.6fr]">
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-lg font-bold">{primaryRuleSet?.ruleSetCode ?? "RS-1.0"}</h2>
                    <p className="mt-1 text-xs text-[#475569] tabular-nums">Penilaian Profil Risiko · Versi {primaryRuleSet?.version ?? 1}</p>
                  </div>
                  <span className="rounded-full bg-[#F59E0B]/15 px-3 py-1 text-xs font-semibold text-[#92400E]">
                    {primaryRuleSet?.status ?? "UNDER_REVIEW"}
                  </span>
                </div>
                {primaryRuleSet ? (
                  <div className="mt-6 space-y-3 text-sm">
                    <p className="font-semibold">Rentang klasifikasi aktif (skala {primaryRuleSet.scoreScaleMin ?? 0}–{primaryRuleSet.scoreScaleMax ?? 24})</p>
                    {primaryRuleSet.bands.map((b) => (
                      <div key={b.riskCategory} className="flex items-center justify-between rounded-xl border border-[#E2E8F0] px-4 py-3">
                        <span className="font-semibold">{b.riskCategory}</span>
                        <span className="tabular-nums text-[#475569]">
                          {b.minInclusive ? "[" : "("}{b.scoreMin ?? 0}, {b.scoreMax ?? 0}{b.maxInclusive ? "]" : ")"}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-6">
                    <p className="text-sm font-semibold">Rentang klasifikasi</p>
                    <div className="mt-4 flex gap-3">
                      <label htmlFor="band-conservative" className="text-xs text-[#475569]">Konservatif maks.
                        <input id="band-conservative" name="conservativeMax" type="number" min={0} max={99} value={bands.conservative} onChange={(event) => setBands((value) => ({ ...value, conservative: Number(event.target.value) }))} className="mt-2 block min-h-12 w-24 rounded-xl border border-[#E2E8F0] px-3 tabular-nums" />
                      </label>
                      <label htmlFor="band-moderate" className="text-xs text-[#475569]">Moderat maks.
                        <input id="band-moderate" name="moderateMax" type="number" min={1} max={100} value={bands.moderate} onChange={(event) => setBands((value) => ({ ...value, moderate: Number(event.target.value) }))} className="mt-2 block min-h-12 w-24 rounded-xl border border-[#E2E8F0] px-3 tabular-nums" />
                      </label>
                    </div>
                    <div className="mt-5 h-3 overflow-hidden rounded-full bg-[#E2E8F0]" aria-label="Skala skor 0 sampai 100">
                      <div className="float-left h-full bg-[#80CBC4]" style={{ width: `${Math.max(0, bands.conservative + 1)}%` }} />
                      <div className="float-left h-full bg-[#0D9488]/70" style={{ width: `${Math.max(0, bands.moderate - bands.conservative)}%` }} />
                      <div className="float-left h-full bg-[#0F172A]" style={{ width: `${Math.max(0, 100 - bands.moderate)}%` }} />
                    </div>
                    <div className={`mt-4 flex items-center gap-2 text-sm ${bandValidation.startsWith("Band valid") ? "text-[#0D9488]" : "text-[#92400E]"}`}>
                      {bandValidation.startsWith("Band valid") ? <Check className="h-4 w-4" strokeWidth={2} /> : <CircleAlert className="h-4 w-4" strokeWidth={2} />} {bandValidation}
                    </div>
                  </div>
                )}
              </div>
              <aside className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
                <h2 className="font-heading text-lg font-bold">Checklist validasi</h2>
                <ul className="mt-4 space-y-3 text-sm">
                  {["Mapping 6/6", "Tiga kategori", "Tidak ada gap", "Tidak ada overlap"].map((item) => (
                    <li key={item} className={`flex items-center gap-2 ${bandValidation.startsWith("Band valid") ? "text-[#0F172A]" : "text-[#475569]"}`}>
                      <Check className="h-4 w-4 text-[#0D9488]" strokeWidth={2} /> {item}
                    </li>
                  ))}
                </ul>
                <p className="mt-5 border-t border-[#E2E8F0] pt-4 text-xs leading-5 text-[#475569]">Ruleset PUBLISHED tidak dapat diedit. Perubahan metodologi memerlukan versi baru.</p>
              </aside>
            </section>
          )}

          {activeTab === "detail" && (
            <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-6">
              <h2 className="font-heading text-lg font-bold">
                Kontribusi per aspek — {primaryJob ? formatAttemptDisplay(primaryJob.attemptId) : "Belum ada data"}
              </h2>
              {primaryJob ? (
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {primaryJob.contributions.map((d) => (
                    <article key={d.questionCode} className="rounded-xl border border-[#E2E8F0] p-4">
                      <p className="text-sm font-semibold">{CATEGORY_LABELS[d.category] ?? d.category}</p>
                      <p className="mt-2 text-2xl font-bold tabular-nums">
                        {d.contribution ?? 0} <span className="text-xs font-normal text-[#475569]">poin</span>
                      </p>
                    </article>
                  ))}
                </div>
              ) : isPrototype ? (
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {["Tujuan", "Jangka waktu", "Toleransi penurunan", "Kondisi finansial", "Pengalaman", "Pengetahuan"].map((label, index) => (
                    <article key={label} className="rounded-xl border border-[#E2E8F0] p-4">
                      <p className="text-sm font-semibold">{label}</p>
                      <p className="mt-2 text-2xl font-bold tabular-nums">{[8, 7, 9, 6, 5, 7][index]} <span className="text-xs font-normal text-[#475569]">poin</span></p>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-sm text-[#475569]">Belum ada hasil evaluasi untuk ditampilkan.</p>
              )}
              <p className="mt-5 text-xs text-[#475569]">Rincian ini hanya untuk konsol operator dan tidak menampilkan jawaban mentah.</p>
            </section>
          )}

          {toast && (
            <div role="status" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#0F172A] px-4 py-3 text-sm font-semibold text-white shadow-lg">
              {toast}
            </div>
          )}
        </main>
      )}
      <ComplianceFooter />
    </div>
  );
}
