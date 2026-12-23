"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  CircleAlert,
  Clock3,
  LayoutDashboard,
  LockKeyhole,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { SiteHeader } from "@/shared/components/site-header";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { DemoBanner } from "@/shared/components/demo-banner";

type Screen = "intro" | "question" | "review" | "submitted";
type AttemptStatus = "IN_PROGRESS" | "SUBMITTED";
type SaveStatus = "idle" | "saving" | "saved" | "failed";

type ApiOption = {
  id: string;
  optionCode: string;
  optionLabel: string;
  helperText?: string | null;
  displayOrder: number;
};

type ApiQuestion = {
  id: string;
  questionCode: string;
  category: string;
  questionText: string;
  helperText?: string | null;
  isRequired: boolean;
  displayOrder: number;
  options: ApiOption[];
};

type ApiTemplate = {
  id: string;
  templateCode: string;
  name: string;
  version: number;
  questions: ApiQuestion[];
};

type ApiAttempt = {
  id: string;
  status: AttemptStatus;
  startedAt: string;
  lastSavedAt: string | null;
  submittedAt: string | null;
  answers: Record<string, string>;
};

const CATEGORY_LABELS: Record<string, string> = {
  INVESTMENT_GOAL: "Tujuan",
  INVESTMENT_HORIZON: "Jangka waktu",
  LOSS_TOLERANCE: "Toleransi penurunan",
  FINANCIAL_CONDITION: "Kondisi finansial",
  INVESTMENT_EXPERIENCE: "Pengalaman",
  INVESTMENT_KNOWLEDGE: "Pengetahuan",
};

function getCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}

function formatTime(value: string | number | null): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function RiskProfilingAssessmentPage() {
  const router = useRouter();
  const confirmRef = useRef<HTMLDialogElement>(null);
  const [screen, setScreen] = useState<Screen>("intro");
  const [template, setTemplate] = useState<ApiTemplate | null>(null);
  const [templateAvailable, setTemplateAvailable] = useState(true);
  const [attempt, setAttempt] = useState<ApiAttempt | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [saveErrorMsg, setSaveErrorMsg] = useState("");
  const [loadError, setLoadError] = useState("");
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [sessionReady, setSessionReady] = useState(false);
  const [userName, setUserName] = useState("Pengguna");

  useEffect(() => {
    let cancelled = false;

    const loadAssessment = async () => {
      try {
        const [sessionRes, assessRes] = await Promise.all([
          fetch("/api/auth/session", { cache: "no-store" }),
          fetch("/api/risk-assessment", { cache: "no-store" }),
        ]);

        if (cancelled) return;

        if (sessionRes.status === 401 || assessRes.status === 401) {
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

        if (!assessRes.ok) {
          setLoadError("Asesmen belum dapat dimuat saat ini. Silakan muat ulang halaman.");
          setSessionReady(true);
          return;
        }

        const aData = (await assessRes.json()) as {
          ok?: boolean;
          templateAvailable?: boolean;
          template?: ApiTemplate | null;
          attempt?: ApiAttempt | null;
        };

        if (!aData?.templateAvailable || !aData.template) {
          setTemplateAvailable(false);
          setTemplate(null);
          setAttempt(null);
          setSessionReady(true);
          return;
        }

        setTemplateAvailable(true);
        setTemplate(aData.template);
        setAttempt(aData.attempt ?? null);

        if (aData.attempt?.status === "SUBMITTED") {
          setScreen("submitted");
        }
        setSessionReady(true);
      } catch {
        if (!cancelled) {
          setLoadError("Terjadi gangguan jaringan saat memuat asesmen. Silakan coba lagi.");
          setSessionReady(true);
        }
      }
    };

    void loadAssessment();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const questions = template?.questions ?? [];

  const getOptionLabel = (questionId: string, optionId: string | undefined): string => {
    if (!optionId) return "Belum dijawab";
    const question = questions.find((item) => item.id === questionId);
    return question?.options.find((item) => item.id === optionId)?.optionLabel ?? "Belum dijawab";
  };

  const startOrContinueAssessment = () => {
    if (!attempt || questions.length === 0) return;
    const firstUnanswered = questions.findIndex((q) => !attempt.answers[q.id]);
    setQuestionIndex(firstUnanswered >= 0 ? firstUnanswered : 0);
    setScreen("question");
  };

  const chooseOption = async (optionId: string) => {
    if (!attempt || attempt.status !== "IN_PROGRESS" || !questions[questionIndex]) return;
    const questionId = questions[questionIndex].id;
    const prevAnswers = attempt.answers;

    setSaveErrorMsg("");
    setSaveStatus("saving");
    setAttempt((current) =>
      current
        ? {
            ...current,
            answers: { ...current.answers, [questionId]: optionId },
          }
        : current
    );

    try {
      const res = await fetch("/api/risk-assessment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId: attempt.id,
          questionId,
          selectedOptionId: optionId,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        savedAt?: string;
        code?: string;
        message?: string;
      };

      if (res.status === 401) {
        router.replace("/masuk?reason=ended");
        return;
      }

      if (!res.ok || !data.ok) {
        setSaveStatus("failed");
        setSaveErrorMsg(data.message ?? "Jawaban belum tersimpan. Silakan coba pilih kembali.");
        if (data.code === "ATTEMPT_LOCKED") {
          setAttempt((current) =>
            current ? { ...current, status: "SUBMITTED", answers: prevAnswers } : current
          );
          setScreen("submitted");
        }
        return;
      }

      setAttempt((current) =>
        current
          ? {
              ...current,
              lastSavedAt: data.savedAt ?? new Date().toISOString(),
            }
          : current
      );
      setSaveStatus("saved");
    } catch {
      setSaveStatus("failed");
      setSaveErrorMsg("Koneksi terganggu. Jawaban belum tersimpan ke server, silakan pilih kembali.");
    }
  };

  const goNext = () => {
    if (questionIndex < questions.length - 1) {
      setQuestionIndex((value) => value + 1);
    } else {
      setScreen("review");
    }
  };

  const submitAttempt = async () => {
    if (!attempt || submitting) return;
    const missing = questions.filter((q) => q.isRequired && !attempt.answers[q.id]);
    if (missing.length > 0) {
      confirmRef.current?.close();
      setScreen("review");
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch("/api/risk-assessment/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId: attempt.id }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        status?: AttemptStatus;
        submittedAt?: string;
        code?: string;
        message?: string;
      };

      if (res.status === 401) {
        confirmRef.current?.close();
        router.replace("/masuk?reason=ended");
        return;
      }

      if (!res.ok || !data.ok) {
        if (data.code === "INCOMPLETE_ANSWERS") {
          confirmRef.current?.close();
          setScreen("review");
          return;
        }
        setSubmitError(data.message ?? "Jawaban belum dapat dikirim saat ini. Silakan coba lagi.");
        return;
      }

      setAttempt((current) =>
        current
          ? {
              ...current,
              status: "SUBMITTED",
              submittedAt: data.submittedAt ?? new Date().toISOString(),
              lastSavedAt: data.submittedAt ?? new Date().toISOString(),
            }
          : current
      );
      confirmRef.current?.close();
      setScreen("submitted");
    } catch {
      setSubmitError("Terjadi gangguan jaringan saat mengirim jawaban. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  const answeredCount = attempt
    ? questions.filter((q) => Boolean(attempt.answers[q.id])).length
    : 0;
  const unanswered = questions.filter(
    (question) => question.isRequired && !attempt?.answers[question.id]
  );
  const currentQuestion = questions[questionIndex];
  const progress =
    questions.length > 0 ? (answeredCount / questions.length) * 100 : 0;

  if (!sessionReady) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#F9FAFB] text-[#0F172A]">
        <div className="h-10 w-10 animate-pulse rounded-full bg-[#80CBC4]/30" aria-label="Memuat asesmen" />
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
      <DemoBanner
        label="MODE DEMO"
        description="Jawaban asesmen disimpan untuk personalisasi edukasi OrcaPedia."
      />
      <SiteHeader
        navItems={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Asesmen", href: "/asesmen", active: true },
          { label: "Belajar", href: "/education" },
          { label: "Katalog", href: "/katalog" },
          { label: "Paket", href: "/paket" },
        ]}
        rightSlot={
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
              <span className="hidden sm:inline">{userName}</span>
              <ChevronDown className="h-4 w-4" strokeWidth={2} />
            </button>
            {accountMenuOpen && (
              <div className="absolute right-0 mt-1 w-48 rounded-xl border border-[#E2E8F0] bg-white p-2 shadow-lg">
                <button type="button" className="flex min-h-12 w-full items-center gap-2 rounded-lg px-3 text-left text-sm hover:bg-[#F9FAFB]" onClick={() => router.push("/akun")}>
                  <UserRound className="h-4 w-4" strokeWidth={2} /> Akun Saya
                </button>
                <button type="button" className="flex min-h-12 w-full items-center gap-2 rounded-lg px-3 text-left text-sm hover:bg-[#F9FAFB]" onClick={() => router.push("/dashboard")}>
                  <LayoutDashboard className="h-4 w-4" strokeWidth={2} /> Ke Dashboard
                </button>
              </div>
            )}
          </div>
        }
      />

      {loadError ? (
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-16">
          <section className="rounded-2xl border border-[#F59E0B]/40 bg-[#FFF9ED] p-6 text-center md:p-10">
            <CircleAlert className="mx-auto h-10 w-10 text-[#92400E]" strokeWidth={2} />
            <h1 className="mt-4 font-heading text-[28px] font-bold leading-tight md:text-4xl">
              Asesmen belum dapat dimuat
            </h1>
            <p className="mt-3 text-sm leading-6 text-[#475569]">{loadError}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0F172A] px-5 font-semibold text-white"
            >
              Muat ulang
            </button>
          </section>
        </main>
      ) : !templateAvailable || !template ? (
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-16">
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center md:p-10">
            <ShieldCheck className="mx-auto h-10 w-10 text-[#80CBC4]" strokeWidth={2} />
            <h1 className="mt-4 font-heading text-[28px] font-bold leading-tight md:text-4xl">
              Kuesioner belum tersedia
            </h1>
            <p className="mt-3 text-sm leading-6 text-[#475569]">
              Tim kami sedang menyiapkan template asesmen profil risiko. Anda tetap dapat mulai belajar seluruh materi Level 1 secara gratis.
            </p>
            <button
              type="button"
              onClick={() => router.push("/foundation")}
              className="mt-6 inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 font-semibold text-white"
            >
              Belajar Level 1
            </button>
          </section>
        </main>
      ) : screen === "intro" ? (
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 md:py-12">
          <div className="mb-6">
            <button type="button" onClick={() => router.push("/dashboard")} className="inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-[#475569]">
              <ArrowLeft className="h-4 w-4" strokeWidth={2} /> Kembali ke Dashboard
            </button>
          </div>
          <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 md:p-8">
              <span className="inline-flex rounded-full bg-[#0D9488]/10 px-3 py-1 text-xs font-semibold text-[#0D9488]">Asesmen profil risiko</span>
              <h1 className="mt-5 font-heading text-[28px] font-bold leading-tight md:text-4xl">Kenali cara pandang Anda terhadap risiko</h1>
              <p className="mt-3 max-w-2xl text-base leading-7 text-[#475569]">
                <span className="tabular-nums">{questions.length}</span> pertanyaan singkat untuk mengenali cara pandang Anda terhadap risiko dan kesiapan finansial. Tidak ada jawaban benar atau salah.
              </p>

              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {questions.map((question, index) => (
                  <div key={question.id} className="flex min-h-[72px] items-center gap-3 rounded-xl border border-[#E2E8F0] px-4">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#F9FAFB] text-xs font-bold text-[#475569] tabular-nums">{index + 1}</span>
                    <span className="text-sm font-semibold">{getCategoryLabel(question.category)}</span>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-xl border border-[#80CBC4]/50 bg-[#80CBC4]/10 p-4 text-sm leading-6 text-[#475569]">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" strokeWidth={2} />
                  <p><strong className="text-[#0F172A]">Privasi Anda:</strong> Jawaban dipakai hanya untuk personalisasi materi edukasi di OrcaPedia, tidak dikirim ke APERD atau pihak lain, dan tidak meminta nomor rekening atau saldo rinci.</p>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 font-semibold text-white"
                  onClick={startOrContinueAssessment}
                >
                  {answeredCount > 0 ? (
                    <>Lanjutkan draf (<span className="tabular-nums">{answeredCount}</span> dari <span className="tabular-nums">{questions.length}</span>)</>
                  ) : (
                    <>Mulai asesmen <ArrowRight className="h-4 w-4" strokeWidth={2} /></>
                  )}
                </button>
              </div>
            </section>

            <aside className="h-fit rounded-2xl border border-[#E2E8F0] bg-white p-6">
              <h2 className="font-heading text-lg font-bold">Tentang kuesioner</h2>
              <dl className="mt-5 space-y-4 text-sm">
                <div className="flex justify-between gap-4"><dt className="text-[#475569]">Versi</dt><dd className="font-semibold tabular-nums">{template.templateCode === "RISK_PROFILE" ? "Profil Risiko" : template.templateCode} · v{template.version}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-[#475569]">Jumlah</dt><dd className="font-semibold tabular-nums">{questions.length} pertanyaan</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-[#475569]">Estimasi</dt><dd className="font-semibold tabular-nums">3–5 menit</dd></div>
              </dl>
              <p className="mt-6 border-t border-[#E2E8F0] pt-5 text-xs leading-5 text-[#475569]">
                Alat ini membantu personalisasi edukasi. Bukan pengganti asesmen resmi APERD dan bukan nasihat investasi.
              </p>
            </aside>
          </div>
        </main>
      ) : screen === "question" && currentQuestion && attempt ? (
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
          <div className="mb-5 flex items-center justify-between gap-4">
            <p className="text-sm font-semibold text-[#475569]">
              Pertanyaan <span className="tabular-nums">{questionIndex + 1}</span> dari <span className="tabular-nums">{questions.length}</span> · {getCategoryLabel(currentQuestion.category)}
            </p>
            <SaveIndicator status={saveStatus} savedAt={attempt.lastSavedAt} />
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#E2E8F0]" aria-label={`${answeredCount} dari ${questions.length} pertanyaan terjawab`}>
            <div className="h-full rounded-full bg-[#0D9488] transition-[width]" style={{ width: `${progress}%` }} />
          </div>

          <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-5 md:p-8">
            <span className="rounded-full bg-[#0F172A]/5 px-3 py-1 text-xs font-semibold text-[#475569]">
              {getCategoryLabel(currentQuestion.category)}
            </span>
            <h1 className="mt-5 font-heading text-2xl font-bold leading-tight md:text-3xl">
              {currentQuestion.questionText}
            </h1>
            {currentQuestion.helperText && (
              <p className="mt-2 text-sm leading-6 text-[#475569]">{currentQuestion.helperText}</p>
            )}
            <div className="mt-6 grid gap-3" role="radiogroup" aria-label={getCategoryLabel(currentQuestion.category)}>
              {currentQuestion.options.map((option) => {
                const selected = attempt.answers[currentQuestion.id] === option.id;
                const inputId = `risk-opt-${option.id}`;
                return (
                  <label
                    key={option.id}
                    htmlFor={inputId}
                    className={`flex min-h-[56px] cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-colors focus-within:ring-2 focus-within:ring-[#0D9488] focus-within:ring-offset-1 ${selected ? "border-[#0D9488] bg-[#0D9488]/5 ring-1 ring-[#0D9488]" : "border-[#E2E8F0] hover:border-[#80CBC4]"}`}
                  >
                    <input
                      id={inputId}
                      type="radio"
                      name={currentQuestion.id}
                      value={option.id}
                      checked={selected}
                      onChange={() => void chooseOption(option.id)}
                      className="sr-only"
                    />
                    <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${selected ? "border-[#0D9488]" : "border-[#CBD5E1]"}`}>
                      {selected && <span className="h-2.5 w-2.5 rounded-full bg-[#0D9488]" />}
                    </span>
                    <span className="font-medium">{option.optionLabel}</span>
                  </label>
                );
              })}
            </div>

            {saveStatus === "failed" && (
              <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm text-[#92400E]">
                <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2} />
                <span>{saveErrorMsg || "Jawaban belum tersimpan. Coba pilih kembali."}</span>
              </div>
            )}

            <div className="mt-8 flex items-center justify-between gap-3">
              <button
                type="button"
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#E2E8F0] px-4 font-semibold disabled:opacity-40"
                onClick={() => setQuestionIndex((value) => Math.max(0, value - 1))}
                disabled={questionIndex === 0}
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={2} /> Sebelumnya
              </button>
              <button
                type="button"
                className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0D9488] px-5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                onClick={goNext}
                disabled={!attempt.answers[currentQuestion.id] || saveStatus === "saving"}
              >
                {questionIndex === questions.length - 1 ? "Tinjau jawaban" : "Lanjutkan"} <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
          </section>

          <nav className="mt-5 flex flex-wrap justify-center gap-2" aria-label="Navigator pertanyaan">
            {questions.map((question, index) => (
              <button
                key={question.id}
                type="button"
                onClick={() => setQuestionIndex(index)}
                className={`grid h-12 w-12 place-items-center rounded-full border text-sm font-semibold tabular-nums ${index === questionIndex ? "border-[#0F172A] bg-[#0F172A] text-white" : attempt.answers[question.id] ? "border-[#80CBC4] bg-[#80CBC4]/15 text-[#0D9488]" : "border-[#E2E8F0] bg-white text-[#475569]"}`}
                aria-label={`Pertanyaan ${index + 1}${attempt.answers[question.id] ? ", terjawab" : ", belum dijawab"}`}
              >
                {attempt.answers[question.id] ? <Check className="h-4 w-4" strokeWidth={2} /> : index + 1}
              </button>
            ))}
          </nav>
          <p className="mt-6 text-center text-xs text-[#475569]">Bukan asesmen resmi APERD dan bukan nasihat investasi</p>
        </main>
      ) : screen === "review" && attempt ? (
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
          <button type="button" onClick={() => setScreen("question")} className="inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-[#475569]">
            <ArrowLeft className="h-4 w-4" strokeWidth={2} /> Kembali ke pertanyaan
          </button>
          <h1 className="mt-3 font-heading text-[28px] font-bold leading-tight md:text-4xl">Tinjau jawaban</h1>
          {unanswered.length > 0 ? (
            <div className="mt-5 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4">
              <p className="text-sm font-semibold tabular-nums text-[#92400E]">Masih ada {unanswered.length} pertanyaan yang belum dijawab.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {unanswered.map((question) => (
                  <button
                    key={question.id}
                    type="button"
                    className="min-h-12 rounded-lg border border-[#F59E0B]/40 bg-white px-3 text-sm font-semibold"
                    onClick={() => {
                      setQuestionIndex(questions.indexOf(question));
                      setScreen("question");
                    }}
                  >
                    {getCategoryLabel(question.category)}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="mt-2 text-sm text-[#475569]">Semua pertanyaan sudah dijawab. Periksa ringkasan sebelum mengirim.</p>
          )}

          <div className="mt-6 grid gap-3">
            {questions.map((question, index) => (
              <article key={question.id} className="rounded-xl border border-[#E2E8F0] bg-white p-4 md:flex md:items-center md:justify-between md:gap-5">
                <div>
                  <p className="text-xs font-semibold text-[#475569]">{index + 1}. {getCategoryLabel(question.category)}</p>
                  <p className="mt-1 text-sm font-semibold">{getOptionLabel(question.id, attempt.answers[question.id])}</p>
                </div>
                <button
                  type="button"
                  className="mt-3 min-h-12 rounded-lg px-3 text-sm font-semibold text-[#0D9488] md:mt-0"
                  onClick={() => {
                    setQuestionIndex(index);
                    setScreen("question");
                  }}
                >
                  Ubah
                </button>
              </article>
            ))}
          </div>
          <button
            type="button"
            className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
            disabled={unanswered.length > 0}
            onClick={() => {
              setSubmitError("");
              confirmRef.current?.showModal();
            }}
          >
            <LockKeyhole className="h-4 w-4" strokeWidth={2} /> Kirim jawaban
          </button>
        </main>
      ) : screen === "submitted" && attempt ? (
        <main className="mx-auto grid w-full max-w-3xl flex-1 place-items-center px-4 py-12 md:py-20">
          <section className="w-full rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center md:p-10">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#0D9488]/10">
              <Check className="h-8 w-8 text-[#0D9488]" strokeWidth={2} />
            </div>
            <h1 className="mt-5 font-heading text-[28px] font-bold leading-tight md:text-4xl">Jawaban Anda sudah terkirim dan terkunci</h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#475569]">
              Hasil penilaian akan ditampilkan pada tahap berikutnya. Asesmen ini hanya mengumpulkan jawaban untuk personalisasi edukasi.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] px-4 py-2 text-sm">
              <Clock3 className="h-4 w-4 text-[#475569]" strokeWidth={2} />
              <span className="text-[#475569]">Terkirim</span>
              <span className="font-semibold tabular-nums">{formatTime(attempt.submittedAt)}</span>
            </div>
            <button
              type="button"
              className="mt-7 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#0F172A] px-5 font-semibold text-white"
              onClick={() => router.push("/penilaian-risiko")}
            >
              Lihat pemrosesan hasil
            </button>
            <details className="mt-6 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] px-4 py-2 text-left">
              <summary className="flex min-h-12 cursor-pointer items-center text-sm font-semibold text-[#0F172A]">
                Lihat ringkasan jawaban terkunci (read-only)
              </summary>
              <dl className="mt-3 space-y-2 text-xs text-[#475569]">
                {questions.map((q, idx) => (
                  <div key={q.id} className="border-t border-[#E2E8F0] pt-2 first:border-0 first:pt-0">
                    <dt className="font-semibold text-[#0F172A]">{idx + 1}. {getCategoryLabel(q.category)}</dt>
                    <dd className="mt-0.5">{getOptionLabel(q.id, attempt.answers[q.id])}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </section>
          <p className="mt-6 text-center text-xs text-[#475569]">Alat ini membantu personalisasi edukasi dan bukan nasihat investasi.</p>
        </main>
      ) : null}

      <ComplianceFooter />

      <dialog ref={confirmRef} className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 text-[#0F172A]">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F59E0B]/15">
          <LockKeyhole className="h-5 w-5 text-[#92400E]" strokeWidth={2} />
        </div>
        <h2 className="mt-4 font-heading text-xl font-bold">Kirim jawaban?</h2>
        <p className="mt-2 text-sm leading-6 text-[#475569]">Setelah dikirim, jawaban terkunci dan tidak dapat diubah.</p>
        {submitError && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3 text-xs text-[#92400E]">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
            <span>{submitError}</span>
          </div>
        )}
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            className="min-h-12 flex-1 rounded-xl border border-[#E2E8F0] font-semibold"
            onClick={() => confirmRef.current?.close()}
            disabled={submitting}
          >
            Batal
          </button>
          <button
            type="button"
            className="min-h-12 flex-1 rounded-xl bg-[#0D9488] font-semibold text-white disabled:opacity-50"
            onClick={() => void submitAttempt()}
            disabled={submitting}
          >
            {submitting ? "Mengirim..." : "Ya, kirim"}
          </button>
        </div>
      </dialog>
    </div>
  );
}

function SaveIndicator({ status, savedAt }: { status: SaveStatus; savedAt: string | null }) {
  if (status === "saving") {
    return <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#475569]"><Clock3 className="h-4 w-4 animate-pulse" strokeWidth={2} /> Menyimpan...</span>;
  }
  if (status === "failed") {
    return <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#92400E]"><CircleAlert className="h-4 w-4" strokeWidth={2} /> Belum tersimpan</span>;
  }
  if (status === "saved" || savedAt) {
    return <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488]"><Check className="h-4 w-4" strokeWidth={2} /> Tersimpan {formatTime(savedAt)}</span>;
  }
  return null;
}
