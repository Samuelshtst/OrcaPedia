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
  LockKeyhole,
  LogOut,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";

type Screen = "intro" | "question" | "review" | "submitted";
type AttemptStatus = "IN_PROGRESS" | "SUBMITTED";
type SaveStatus = "idle" | "saving" | "saved" | "failed";

type Attempt = {
  id: string;
  templateCode: "RISK_PROFILE";
  templateVersion: 1;
  status: AttemptStatus;
  answers: Record<string, string>;
  startedAt: number;
  lastSavedAt: number | null;
  submittedAt: number | null;
};

type Question = {
  id: string;
  code: string;
  category: string;
  label: string;
  text: string;
  options: Array<{ id: string; code: string; label: string }>;
};

const SESSION_KEY = "orcapedia-demo-session";
const ATTEMPT_KEY = "orcapedia-risk-assessment";
const QUESTIONS: Question[] = [
  {
    id: "q1",
    code: "INVESTMENT_GOAL",
    category: "Tujuan",
    label: "Tujuan investasi",
    text: "Apa tujuan utama yang ingin Anda capai dengan berinvestasi?",
    options: [
      { id: "q1o1", code: "GOAL_PRESERVE", label: "Menjaga nilai dana dari inflasi" },
      { id: "q1o2", code: "GOAL_INCOME", label: "Memperoleh tambahan penghasilan" },
      { id: "q1o3", code: "GOAL_GROWTH", label: "Meningkatkan nilai dana dalam jangka panjang" },
      { id: "q1o4", code: "GOAL_PLAN", label: "Mewujudkan tujuan khusus, seperti pendidikan atau rumah" },
    ],
  },
  {
    id: "q2",
    code: "INVESTMENT_HORIZON",
    category: "Jangka waktu",
    label: "Jangka waktu",
    text: "Berapa lama dana yang Anda gunakan untuk investasi tidak akan diperlukan?",
    options: [
      { id: "q2o1", code: "HORIZON_UNDER_1", label: "Kurang dari 1 tahun" },
      { id: "q2o2", code: "HORIZON_1_3", label: "1–3 tahun" },
      { id: "q2o3", code: "HORIZON_3_5", label: "3–5 tahun" },
      { id: "q2o4", code: "HORIZON_OVER_5", label: "Lebih dari 5 tahun" },
    ],
  },
  {
    id: "q3",
    code: "LOSS_TOLERANCE",
    category: "Toleransi penurunan",
    label: "Toleransi penurunan nilai",
    text: "Jika nilai investasi turun dalam jangka pendek, apa yang paling sesuai dengan sikap Anda?",
    options: [
      { id: "q3o1", code: "LOSS_VERY_LOW", label: "Saya lebih memilih agar nilai tetap stabil" },
      { id: "q3o2", code: "LOSS_LOW", label: "Saya dapat menerima penurunan kecil dengan nyaman" },
      { id: "q3o3", code: "LOSS_MEDIUM", label: "Saya dapat menerima penurunan sedang dan menunggu pemulihan" },
      { id: "q3o4", code: "LOSS_HIGH", label: "Saya dapat menerima penurunan besar demi tujuan jangka panjang" },
    ],
  },
  {
    id: "q4",
    code: "FINANCIAL_CONDITION",
    category: "Kondisi finansial",
    label: "Kondisi finansial",
    text: "Bagaimana kesiapan kebutuhan pokok dan dana darurat Anda saat ini?",
    options: [
      { id: "q4o1", code: "FINANCE_NOT_READY", label: "Belum tersedia dana darurat yang memadai" },
      { id: "q4o2", code: "FINANCE_BASIC", label: "Dana darurat tersedia untuk kebutuhan mendesak" },
      { id: "q4o3", code: "FINANCE_STABLE", label: "Dana darurat cukup dan kebutuhan rutin sudah terencana" },
      { id: "q4o4", code: "FINANCE_STRONG", label: "Posisi keuangan stabil dengan cadangan di luar dana darurat" },
    ],
  },
  {
    id: "q5",
    code: "INVESTMENT_EXPERIENCE",
    category: "Pengalaman",
    label: "Pengalaman investasi",
    text: "Seberapa sering Anda pernah berinvestasi pada instrumen berisiko?",
    options: [
      { id: "q5o1", code: "EXP_NONE", label: "Belum pernah" },
      { id: "q5o2", code: "EXP_UNDER_1", label: "Kurang dari 1 tahun" },
      { id: "q5o3", code: "EXP_1_3", label: "1–3 tahun" },
      { id: "q5o4", code: "EXP_OVER_3", label: "Lebih dari 3 tahun" },
    ],
  },
  {
    id: "q6",
    code: "INVESTMENT_KNOWLEDGE",
    category: "Pengetahuan",
    label: "Pengetahuan investasi",
    text: "Sejauh mana Anda memahami risiko dan cara kerja reksa dana?",
    options: [
      { id: "q6o1", code: "KNOW_BASIC", label: "Hanya mengenal istilah dasarnya" },
      { id: "q6o2", code: "KNOW_MODERATE", label: "Memahami jenis reksa dana dan risiko umumnya" },
      { id: "q6o3", code: "KNOW_ADVANCED", label: "Paham Fund Fact Sheet dan perbandingan produk" },
      { id: "q6o4", code: "KNOW_PRO", label: "Berpengalaman menganalisis data portofolio dan kinerja" },
    ],
  },
];

function createAttempt(): Attempt {
  return {
    id: `attempt-${Date.now()}`,
    templateCode: "RISK_PROFILE",
    templateVersion: 1,
    status: "IN_PROGRESS",
    answers: {},
    startedAt: Date.now(),
    lastSavedAt: null,
    submittedAt: null,
  };
}

function formatTime(value: number | null): string {
  if (!value) return "";
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}

function getOptionLabel(questionId: string, optionId: string): string {
  const question = QUESTIONS.find((item) => item.id === questionId);
  return question?.options.find((item) => item.id === optionId)?.label ?? "Belum dijawab";
}

export function RiskProfilingAssessmentPage() {
  const router = useRouter();
  const confirmRef = useRef<HTMLDialogElement>(null);
  const saveTimerRef = useRef<number | null>(null);
  const [screen, setScreen] = useState<Screen>("intro");
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [userName, setUserName] = useState("Raka");

  useEffect(() => {
    const rawSession = window.sessionStorage.getItem(SESSION_KEY);
    if (!rawSession) {
      router.replace("/masuk?reason=required");
      return;
    }

    try {
      const session = JSON.parse(rawSession) as { name?: string; expiresAt: number };
      if (session.expiresAt <= Date.now()) {
        window.sessionStorage.removeItem(SESSION_KEY);
        router.replace("/masuk?reason=ended");
        return;
      }
      if (typeof session.name === "string" && session.name.trim()) setUserName(session.name);
      setSessionReady(true);
    } catch {
      window.sessionStorage.removeItem(SESSION_KEY);
      router.replace("/masuk?reason=required");
    }
  }, [router]);

  useEffect(() => {
    if (!sessionReady) return;
    const rawAttempt = window.sessionStorage.getItem(ATTEMPT_KEY);
    if (!rawAttempt) return;
    try {
      const stored = JSON.parse(rawAttempt) as Attempt;
      if (
        stored.templateCode === "RISK_PROFILE" &&
        stored.templateVersion === 1 &&
        stored.status === "SUBMITTED"
      ) {
        setAttempt(stored);
        setScreen("submitted");
        return;
      }
      if (stored.templateCode === "RISK_PROFILE" && stored.templateVersion === 1) {
        setAttempt(stored);
      }
    } catch {
      window.sessionStorage.removeItem(ATTEMPT_KEY);
    }
  }, [sessionReady]);

  useEffect(() => () => {
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
  }, []);

  const persistAttempt = (nextAttempt: Attempt) => {
    setSaveStatus("saving");
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      try {
        const savedAttempt = { ...nextAttempt, lastSavedAt: Date.now() };
        window.sessionStorage.setItem(ATTEMPT_KEY, JSON.stringify(savedAttempt));
        setAttempt(savedAttempt);
        setSaveStatus("saved");
      } catch {
        setSaveStatus("failed");
      }
    }, 350);
  };

  const startAssessment = () => {
    if (attempt) {
      setQuestionIndex(0);
      setScreen("question");
      return;
    }
    const nextAttempt = createAttempt();
    setAttempt(nextAttempt);
    setQuestionIndex(0);
    setScreen("question");
    persistAttempt(nextAttempt);
  };

  const continueDraft = () => {
    if (!attempt) return;
    setQuestionIndex(0);
    setScreen("question");
  };

  const chooseOption = (optionId: string) => {
    if (!attempt || attempt.status !== "IN_PROGRESS") return;
    const questionId = QUESTIONS[questionIndex].id;
    const nextAttempt = {
      ...attempt,
      answers: { ...attempt.answers, [questionId]: optionId },
    };
    setAttempt(nextAttempt);
    persistAttempt(nextAttempt);
  };

  const goNext = () => {
    if (questionIndex < QUESTIONS.length - 1) {
      setQuestionIndex((value) => value + 1);
    } else {
      setScreen("review");
    }
  };

  const submitAttempt = () => {
    if (!attempt || submitting) return;
    if (Object.keys(attempt.answers).length < QUESTIONS.length) {
      setScreen("review");
      return;
    }
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    setSubmitting(true);
    window.setTimeout(() => {
      const submitted: Attempt = {
        ...attempt,
        status: "SUBMITTED",
        submittedAt: Date.now(),
        lastSavedAt: Date.now(),
      };
      try {
        window.sessionStorage.setItem(ATTEMPT_KEY, JSON.stringify(submitted));
        setAttempt(submitted);
        confirmRef.current?.close();
        setScreen("submitted");
      } catch {
        setSaveStatus("failed");
      } finally {
        setSubmitting(false);
      }
    }, 650);
  };

  const answeredCount = attempt ? Object.keys(attempt.answers).length : 0;
  const unanswered = QUESTIONS.filter((question) => !attempt?.answers[question.id]);
  const currentQuestion = QUESTIONS[questionIndex];
  const progress = attempt ? (answeredCount / QUESTIONS.length) * 100 : 0;

  if (!sessionReady) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#F9FAFB] text-[#0F172A]">
        <div className="h-10 w-10 animate-pulse rounded-full bg-[#80CBC4]/30" aria-label="Memuat asesmen" />
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#0F172A]">
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-6 px-4">
          <button type="button" onClick={() => router.push("/dashboard")} aria-label="Kembali ke dashboard">
            <BrandLogo />
          </button>
          <nav className="hidden items-center gap-6 text-sm font-medium text-[#475569] md:flex" aria-label="Navigasi utama">
            <button type="button" onClick={() => router.push("/foundation")} className="min-h-12 content-center">Belajar</button>
            <button type="button" onClick={() => router.push("/#bandingkan")} className="min-h-12 content-center">Bandingkan</button>
            <button type="button" onClick={() => router.push("/paket")} className="min-h-12 content-center">Langganan</button>
          </nav>
          <div className="relative ml-auto">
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
              <ChevronDown className="h-4 w-4" />
            </button>
            {accountMenuOpen && (
              <div className="absolute right-0 mt-1 w-48 rounded-xl border border-[#E2E8F0] bg-white p-2 shadow-lg">
                <button type="button" className="flex min-h-12 w-full items-center gap-2 rounded-lg px-3 text-left text-sm hover:bg-[#F9FAFB]" onClick={() => router.push("/akun")}>
                  <UserRound className="h-4 w-4" /> Akun Saya
                </button>
                <button type="button" className="flex min-h-12 w-full items-center gap-2 rounded-lg px-3 text-left text-sm hover:bg-[#F9FAFB]" onClick={() => router.push("/dashboard")}>
                  <LogOut className="h-4 w-4" /> Ke Dashboard
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {screen === "intro" && (
        <main className="mx-auto max-w-5xl px-4 py-8 md:py-12">
          <div className="mb-6">
            <button type="button" onClick={() => router.push("/dashboard")} className="inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-[#475569]">
              <ArrowLeft className="h-4 w-4" /> Kembali ke Dashboard
            </button>
          </div>
          <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 md:p-8">
              <span className="inline-flex rounded-full bg-[#0D9488]/10 px-3 py-1 text-xs font-semibold text-[#0D9488]">Asesmen profil risiko</span>
              <h1 className="mt-5 font-heading text-3xl font-bold md:text-4xl">Kenali cara pandang Anda terhadap risiko</h1>
              <p className="mt-3 max-w-2xl text-base leading-7 text-[#475569]">
                Enam pertanyaan singkat untuk mengenali cara pandang Anda terhadap risiko. Tidak ada jawaban benar atau salah.
              </p>

              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {QUESTIONS.map((question, index) => (
                  <div key={question.id} className="flex min-h-[72px] items-center gap-3 rounded-xl border border-[#E2E8F0] px-4">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#F9FAFB] text-xs font-bold text-[#475569] tabular-nums">{index + 1}</span>
                    <span className="text-sm font-semibold">{question.category}</span>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-xl border border-[#80CBC4]/50 bg-[#80CBC4]/10 p-4 text-sm leading-6 text-[#475569]">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" />
                  <p><strong className="text-[#0F172A]">Privasi Anda:</strong> Jawaban dipakai hanya untuk personalisasi materi edukasi di OrcaPedia, tidak dikirim ke APERD atau pihak lain, dan tidak meminta nomor rekening atau saldo rinci.</p>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                {attempt ? (
                  <button type="button" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 font-semibold text-white" onClick={continueDraft}>
                    Lanjutkan draf ({answeredCount} dari 6)
                  </button>
                ) : (
                  <button type="button" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 font-semibold text-white" onClick={startAssessment}>
                    Mulai asesmen <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </section>

            <aside className="h-fit rounded-2xl border border-[#E2E8F0] bg-white p-6">
              <h2 className="font-heading text-lg font-bold">Tentang kuesioner</h2>
              <dl className="mt-5 space-y-4 text-sm">
                <div className="flex justify-between gap-4"><dt className="text-[#475569]">Versi</dt><dd className="font-semibold tabular-nums">RISK_PROFILE · v1</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-[#475569]">Jumlah</dt><dd className="font-semibold tabular-nums">6 pertanyaan</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-[#475569]">Estimasi</dt><dd className="font-semibold tabular-nums">3–5 menit</dd></div>
              </dl>
              <p className="mt-6 border-t border-[#E2E8F0] pt-5 text-xs leading-5 text-[#475569]">
                Alat ini membantu personalisasi edukasi. Bukan pengganti asesmen resmi APERD dan bukan nasihat investasi.
              </p>
            </aside>
          </div>
        </main>
      )}

      {screen === "question" && currentQuestion && attempt && (
        <main className="mx-auto max-w-3xl px-4 py-8">
          <div className="mb-5 flex items-center justify-between gap-4">
            <p className="text-sm font-semibold text-[#475569]">Pertanyaan <span className="tabular-nums">{questionIndex + 1}</span> dari <span className="tabular-nums">6</span> · {currentQuestion.category}</p>
            <SaveIndicator status={saveStatus} savedAt={attempt.lastSavedAt} />
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#E2E8F0]" aria-label={`${answeredCount} dari 6 pertanyaan terjawab`}>
            <div className="h-full rounded-full bg-[#0D9488] transition-[width]" style={{ width: `${progress}%` }} />
          </div>

          <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-5 md:p-8">
            <span className="rounded-full bg-[#0F172A]/5 px-3 py-1 text-xs font-semibold text-[#475569]">{currentQuestion.category}</span>
            <h1 className="mt-5 font-heading text-2xl font-bold leading-tight md:text-3xl">{currentQuestion.text}</h1>
            <div className="mt-6 grid gap-3" role="radiogroup" aria-label={currentQuestion.label}>
              {currentQuestion.options.map((option) => {
                const selected = attempt.answers[currentQuestion.id] === option.id;
                return (
                  <label
                    key={option.id}
                    role="radio"
                    aria-checked={selected}
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        chooseOption(option.id);
                      }
                    }}
                    className={`flex min-h-[56px] cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-colors ${selected ? "border-[#0D9488] bg-[#0D9488]/5 ring-1 ring-[#0D9488]" : "border-[#E2E8F0] hover:border-[#80CBC4]"}`}
                  >
                    <input
                      type="radio"
                      name={currentQuestion.id}
                      value={option.id}
                      checked={selected}
                      onChange={() => chooseOption(option.id)}
                      className="sr-only"
                    />
                    <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${selected ? "border-[#0D9488]" : "border-[#CBD5E1]"}`}>
                      {selected && <span className="h-2.5 w-2.5 rounded-full bg-[#0D9488]" />}
                    </span>
                    <span className="font-medium">{option.label}</span>
                  </label>
                );
              })}
            </div>

            {saveStatus === "failed" && (
              <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm text-[#92400E]">
                <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
                <span>Jawaban belum tersimpan. Coba pilih lagi, ya.</span>
              </div>
            )}

            <div className="mt-8 flex items-center justify-between gap-3">
              <button type="button" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#E2E8F0] px-4 font-semibold disabled:opacity-40" onClick={() => setQuestionIndex((value) => Math.max(0, value - 1))} disabled={questionIndex === 0}>
                <ArrowLeft className="h-4 w-4" /> Sebelumnya
              </button>
              <button type="button" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0D9488] px-5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40" onClick={goNext} disabled={!attempt.answers[currentQuestion.id]}>
                {questionIndex === QUESTIONS.length - 1 ? "Tinjau jawaban" : "Lanjutkan"} <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </section>

          <nav className="mt-5 flex justify-center gap-2" aria-label="Navigator pertanyaan">
            {QUESTIONS.map((question, index) => (
              <button
                key={question.id}
                type="button"
                onClick={() => setQuestionIndex(index)}
                className={`grid h-11 w-11 place-items-center rounded-full border text-sm font-semibold tabular-nums ${index === questionIndex ? "border-[#0F172A] bg-[#0F172A] text-white" : attempt.answers[question.id] ? "border-[#80CBC4] bg-[#80CBC4]/15 text-[#0D9488]" : "border-[#E2E8F0] bg-white text-[#475569]"}`}
                aria-label={`Pertanyaan ${index + 1}${attempt.answers[question.id] ? ", terjawab" : ", belum dijawab"}`}
              >
                {attempt.answers[question.id] ? <Check className="h-4 w-4" /> : index + 1}
              </button>
            ))}
          </nav>
          <p className="mt-6 text-center text-xs text-[#475569]">Bukan asesmen resmi APERD dan bukan nasihat investasi</p>
        </main>
      )}

      {screen === "review" && attempt && (
        <main className="mx-auto max-w-4xl px-4 py-8">
          <button type="button" onClick={() => setScreen("question")} className="inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-[#475569]">
            <ArrowLeft className="h-4 w-4" /> Kembali ke pertanyaan
          </button>
          <h1 className="mt-3 font-heading text-3xl font-bold">Tinjau jawaban</h1>
          {unanswered.length > 0 ? (
            <div className="mt-5 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4">
              <p className="text-sm font-semibold text-[#92400E]">Masih ada {unanswered.length} pertanyaan yang belum dijawab.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {unanswered.map((question) => (
                  <button key={question.id} type="button" className="min-h-12 rounded-lg border border-[#F59E0B]/40 bg-white px-3 text-sm font-semibold" onClick={() => { setQuestionIndex(QUESTIONS.indexOf(question)); setScreen("question"); }}>
                    {question.category}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="mt-2 text-sm text-[#475569]">Semua pertanyaan sudah dijawab. Periksa ringkasan sebelum mengirim.</p>
          )}

          <div className="mt-6 grid gap-3">
            {QUESTIONS.map((question, index) => (
              <article key={question.id} className="rounded-xl border border-[#E2E8F0] bg-white p-4 md:flex md:items-center md:justify-between md:gap-5">
                <div>
                  <p className="text-xs font-semibold text-[#475569]">{index + 1}. {question.category}</p>
                  <p className="mt-1 text-sm font-semibold">{getOptionLabel(question.id, attempt.answers[question.id])}</p>
                </div>
                <button type="button" className="mt-3 min-h-12 rounded-lg px-3 text-sm font-semibold text-[#0D9488] md:mt-0" onClick={() => { setQuestionIndex(index); setScreen("question"); }}>
                  Ubah
                </button>
              </article>
            ))}
          </div>
          <button type="button" className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40" disabled={unanswered.length > 0} onClick={() => confirmRef.current?.showModal()}>
            <LockKeyhole className="h-4 w-4" /> Kirim jawaban
          </button>
        </main>
      )}

      {screen === "submitted" && attempt && (
        <main className="mx-auto grid max-w-3xl place-items-center px-4 py-12 md:py-20">
          <section className="w-full rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center md:p-10">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#0D9488]/10">
              <Check className="h-8 w-8 text-[#0D9488]" />
            </div>
            <h1 className="mt-5 font-heading text-3xl font-bold">Jawabanmu sudah terkirim dan terkunci</h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#475569]">
              Hasil penilaian akan ditampilkan pada tahap berikutnya. Asesmen ini hanya mengumpulkan jawaban untuk personalisasi edukasi.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] px-4 py-2 text-sm">
              <Clock3 className="h-4 w-4 text-[#475569]" />
              <span className="text-[#475569]">Terkirim</span>
              <span className="font-semibold tabular-nums">{formatTime(attempt.submittedAt)}</span>
            </div>
            <button type="button" className="mt-7 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#0F172A] px-5 font-semibold text-white" onClick={() => router.push("/penilaian-risiko")}>
              Lihat pemrosesan hasil
            </button>
            <details className="mt-6 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-4 text-left">
              <summary className="cursor-pointer text-sm font-semibold text-[#0F172A]">
                Lihat ringkasan jawaban terkunci (read-only)
              </summary>
              <dl className="mt-3 space-y-2 text-xs text-[#475569]">
                {QUESTIONS.map((q, idx) => (
                  <div key={q.id} className="border-t border-[#E2E8F0] pt-2 first:border-0 first:pt-0">
                    <dt className="font-semibold text-[#0F172A]">{idx + 1}. {q.category}</dt>
                    <dd className="mt-0.5">{getOptionLabel(q.id, attempt.answers[q.id])}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </section>
          <p className="mt-6 text-center text-xs text-[#475569]">Alat ini membantu personalisasi edukasi dan bukan nasihat investasi.</p>
        </main>
      )}

      <footer className="border-t border-[#E2E8F0] px-4 py-5 text-center text-xs leading-5 text-[#475569]">
        OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek.
      </footer>

      <dialog ref={confirmRef} className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 text-[#0F172A]">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F59E0B]/15">
          <LockKeyhole className="h-5 w-5 text-[#92400E]" />
        </div>
        <h2 className="mt-4 font-heading text-xl font-bold">Kirim jawaban?</h2>
        <p className="mt-2 text-sm leading-6 text-[#475569]">Setelah dikirim, jawaban terkunci dan tidak dapat diubah.</p>
        <div className="mt-6 flex gap-3">
          <button type="button" className="min-h-12 flex-1 rounded-xl border border-[#E2E8F0] font-semibold" onClick={() => confirmRef.current?.close()} disabled={submitting}>Batal</button>
          <button type="button" className="min-h-12 flex-1 rounded-xl bg-[#0D9488] font-semibold text-white disabled:opacity-50" onClick={submitAttempt} disabled={submitting}>
            {submitting ? "Mengirim..." : "Ya, kirim"}
          </button>
        </div>
      </dialog>
    </div>
  );
}

function SaveIndicator({ status, savedAt }: { status: SaveStatus; savedAt: number | null }) {
  if (status === "saving") {
    return <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#475569]"><Clock3 className="h-4 w-4 animate-pulse" /> Menyimpan...</span>;
  }
  if (status === "failed") {
    return <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#92400E]"><CircleAlert className="h-4 w-4" /> Belum tersimpan</span>;
  }
  if (status === "saved" || savedAt) {
    return <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488]"><Check className="h-4 w-4" /> Tersimpan {formatTime(savedAt)}</span>;
  }
  return null;
}
