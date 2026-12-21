"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Clock3,
  GraduationCap,
  LayoutDashboard,
  Library,
  LogOut,
  PackageCheck,
  Play,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import { useAuthSession } from "@/shared/lib/use-auth-status";

type Scenario = "free" | "notready" | "noassess" | "quota0" | "premium" | "partial";

type LearningUnit = {
  title: string;
  level: "Level 1" | "Level 2";
  status: "complete" | "current" | "locked";
  rationale: string;
};

const SESSION_KEY = "orcapedia-demo-session";
const ATTEMPT_KEY = "orcapedia-risk-assessment";
const SCENARIO_KEY = "orcapedia-dashboard-scenario";

const generalPath: LearningUnit[] = [
  { title: "Jenis Reksa Dana", level: "Level 1", status: "complete", rationale: "Dasar untuk mengenali karakter produk." },
  { title: "Mengenal Risiko Reksa Dana", level: "Level 1", status: "complete", rationale: "Membangun pemahaman bahwa hasil tidak pasti." },
  { title: "Mengenal Fund Fact Sheet", level: "Level 2", status: "current", rationale: "Komponen berikutnya untuk belajar membaca informasi." },
  { title: "Kinerja dan Benchmark", level: "Level 2", status: "locked", rationale: "Menilai konteks kinerja, bukan angka tunggal." },
  { title: "Expense Ratio dan Biaya", level: "Level 2", status: "locked", rationale: "Memahami dampak biaya terhadap pembelajaran." },
  { title: "Volatilitas dan Jangka Waktu", level: "Level 2", status: "locked", rationale: "Menghubungkan risiko dengan tujuan belajar." },
];

const readinessPath: LearningUnit[] = [
  { title: "Membangun Dana Darurat", level: "Level 1", status: "current", rationale: "Menguatkan fondasi kebutuhan mendesak." },
  { title: "Mengelola Kewajiban", level: "Level 1", status: "locked", rationale: "Memahami prioritas kewajiban sebelum berinvestasi." },
  { title: "Memahami Risiko Reksa Dana", level: "Level 1", status: "locked", rationale: "Mengenali fluktuasi sebagai bagian dari risiko." },
  { title: "Jangka Waktu dan Tujuan", level: "Level 1", status: "locked", rationale: "Menentukan tujuan dengan horizon yang masuk akal." },
];

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard, active: true, href: "/dashboard" },
  { label: "Pusat Edukasi", icon: Library, active: false, href: "/education" },
  { label: "My Library", icon: BookOpen, active: false, href: "/my-library" },
  { label: "Profil Risiko", icon: ShieldCheck, active: false, href: "/hasil-profil" },
  { label: "Katalog Produk", icon: BarChart3, active: false, href: "/katalog" },
  { label: "Paket Langganan", icon: PackageCheck, active: false, href: "/paket" },
];

function formatFreshness(value: number) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}

export function DashboardPersonalizedLearningPathPage() {
  const isPrototype = isPrototypeMode();
  const { isStaff } = useAuthSession();
  const router = useRouter();
  const [sessionReady, setSessionReady] = useState(false);
  const [userName, setUserName] = useState("Raka");
  const [scenario, setScenario] = useState<Scenario>("free");
  const [showFullPath, setShowFullPath] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(30 * 60);
  const [partialReloading, setPartialReloading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      try {
        const res = await fetch("/api/auth/session");
        if (res.ok) {
          const data = await res.json();
          if (data?.authenticated && data.user) {
            if (cancelled) return;
            setUserName(data.user.fullName);
            const expMs = data.expiresAt
              ? new Date(data.expiresAt).getTime()
              : Date.now() + 30 * 60 * 1000;
            setSecondsLeft(Math.max(0, Math.floor((expMs - Date.now()) / 1000)));
            window.sessionStorage.setItem(
              SESSION_KEY,
              JSON.stringify({
                name: data.user.fullName,
                identifier: data.user.contactValue,
                expiresAt: expMs,
              })
            );
            const savedScenario = window.sessionStorage.getItem(SCENARIO_KEY);
            if (savedScenario && ["free", "notready", "noassess", "quota0", "premium", "partial"].includes(savedScenario)) {
              setScenario(savedScenario as Scenario);
            }
            setSessionReady(true);
            return;
          }
        }
      } catch {
        // fallback ke sessionStorage demo
      }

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
        setSecondsLeft(Math.max(0, Math.floor((session.expiresAt - Date.now()) / 1000)));

        const savedScenario = window.sessionStorage.getItem(SCENARIO_KEY);
        if (savedScenario && ["free", "notready", "noassess", "quota0", "premium", "partial"].includes(savedScenario)) {
          setScenario(savedScenario as Scenario);
        }
        setSessionReady(true);
      } catch {
        window.sessionStorage.removeItem(SESSION_KEY);
        router.replace("/masuk?reason=required");
      }
    };
    init();
    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((value) => {
        if (value <= 1) {
          window.sessionStorage.removeItem(SESSION_KEY);
          router.replace("/masuk?reason=ended");
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [router, secondsLeft]);

  const profile = useMemo(() => {
    if (scenario === "noassess") return null;
    if (scenario === "notready") return { risk: "Moderat", readiness: "Belum Siap Berinvestasi" };
    return { risk: "Moderat", readiness: "Siap Mengevaluasi Produk" };
  }, [scenario]);

  const isReadinessPath = scenario === "notready";
  const learningPath = isReadinessPath ? readinessPath : generalPath;
  const visiblePath = showFullPath ? learningPath : learningPath.slice(0, 4);
  const isPremium = scenario === "premium";
  const quotaRemaining = scenario === "quota0" ? 0 : isPremium ? 3 : 1;

  const selectScenario = (value: Scenario) => {
    setScenario(value);
    window.sessionStorage.setItem(SCENARIO_KEY, value);
  };

  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // tetap bersihkan sesi lokal
    }
    window.sessionStorage.removeItem(SESSION_KEY);
    setToast("Anda sudah keluar.");
    window.setTimeout(() => router.replace("/masuk"), 700);
  };

  const openLearning = (title: string) => {
    if (title === "Mengenal Fund Fact Sheet" || title === "Kinerja dan Benchmark" || title === "Expense Ratio dan Biaya" || title === "Volatilitas dan Jangka Waktu") {
      router.push("/belajar/level-2");
    } else if (title === "Mengenal Risiko Reksa Dana" || title === "Memahami Risiko Reksa Dana") {
      router.push("/belajar/progres/risiko-likuiditas-dan-horizon");
    } else {
      router.push("/foundation");
    }
  };

  if (!sessionReady) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#F9FAFB]" aria-label="Memuat dashboard">
        <div className="h-10 w-10 animate-pulse rounded-full bg-[#80CBC4]/30" />
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#0F172A] lg:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-[#0F172A] p-5 text-white lg:flex">
        <div className="py-1"><BrandLogo reverse /></div>
        <nav className="mt-8 space-y-1" aria-label="Navigasi utama">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => router.push(item.href)}
              className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium ${item.active ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5"}`}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </button>
          ))}
          {isStaff && (
            <button
              type="button"
              onClick={() => router.push("/admin")}
              className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-[#80CBC4] hover:bg-white/5"
            >
              <ShieldCheck className="h-5 w-5" />
              Konsol Admin
            </button>
          )}
        </nav>
        <div className="mt-auto">
          <p className="border-t border-white/10 pt-4 text-xs leading-5 text-slate-300">
            Edukatif, bukan nasihat investasi.
          </p>
          <button type="button" onClick={() => setAccountMenuOpen((value) => !value)} className="mt-3 flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold hover:bg-white/5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-[#0F172A]">{userName.slice(0, 1).toUpperCase()}</span>
            <span className="flex-1">{userName}</span>
            <ChevronDown className="h-4 w-4" />
          </button>
          {accountMenuOpen && (
            <div className="mb-2 rounded-xl bg-white p-2 text-[#0F172A]">
              <button type="button" className="flex min-h-12 w-full items-center gap-2 rounded-lg px-3 text-sm" onClick={() => router.push("/akun")}><UserRound className="h-4 w-4" /> Akun Saya</button>
              <button type="button" className="flex min-h-12 w-full items-center gap-2 rounded-lg px-3 text-sm" onClick={logout}><LogOut className="h-4 w-4" /> Keluar Akun</button>
            </div>
          )}
        </div>
      </aside>

      <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 pb-24 pt-5 md:px-6 lg:px-8 lg:pb-10">
        <div className="relative mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 lg:hidden">
          <BrandLogo />
          <button type="button" className="grid h-12 w-12 place-items-center rounded-xl" onClick={() => setAccountMenuOpen((value) => !value)} aria-label="Menu akun">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#0F172A] text-sm font-semibold text-white">{userName.slice(0, 1).toUpperCase()}</span>
          </button>
          {accountMenuOpen && (
            <div className="absolute right-2 top-full z-50 mt-1 w-48 rounded-xl border border-[#E2E8F0] bg-white p-2 shadow-lg">
              <button type="button" className="flex min-h-12 w-full items-center gap-2 rounded-lg px-3 text-sm" onClick={() => router.push("/akun")}><UserRound className="h-4 w-4" /> Akun Saya</button>
              <button type="button" className="flex min-h-12 w-full items-center gap-2 rounded-lg px-3 text-sm" onClick={logout}><LogOut className="h-4 w-4" /> Keluar Akun</button>
            </div>
          )}
        </div>

        <section className="mb-5 flex flex-col gap-3 border-b border-[#E2E8F0] pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm tabular-nums text-[#475569]">Diperbarui {formatFreshness(Date.now())}</p>
            <h1 className="mt-1 font-heading text-[28px] font-bold leading-tight md:text-4xl">Halo, {userName}</h1>
            <p className="mt-1 text-sm text-[#475569]">
              {scenario === "notready" ? "Belajar pelan-pelan adalah langkah yang baik. Mulai dari fondasinya." : scenario === "noassess" ? "Selesaikan asesmen kapan pun Anda siap. Jalur umum sudah menunggu Anda." : "Lanjutkan perjalanan belajar Anda hari ini."}
            </p>
          </div>
          {isPrototype && (
            <label className="flex min-h-12 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-semibold">
              <span className="rounded-full bg-[#F59E0B]/15 px-2 py-1 text-[#92400E]">DATA SIMULASI</span>
              <select
                value={scenario}
                onChange={(event) => selectScenario(event.target.value as Scenario)}
                className="min-h-12 border-0 bg-transparent text-sm text-[#0F172A] outline-none"
                aria-label="Skenario pengguna"
              >
                <option value="free">Free, profil lengkap</option>
                <option value="notready">Belum Siap Berinvestasi</option>
                <option value="noassess">Belum mengisi asesmen</option>
                <option value="quota0">Kuota Level 2 habis</option>
                <option value="premium">Subscriber Premium</option>
                <option value="partial">Layanan sebagian gagal</option>
              </select>
            </label>
          )}
        </section>

        {scenario === "partial" && (
          <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#FFF9ED] p-4 text-sm" role="status">
            <div className="flex gap-3">
              <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]" />
              <p>Sebagian data belum dapat dimuat. Kartu bermasalah ditandai jelas; kami tidak mengganti data yang hilang dengan angka perkiraan.</p>
            </div>
            <button type="button" className="min-h-12 shrink-0 rounded-lg border border-[#F59E0B]/40 px-3 font-semibold" onClick={() => { setPartialReloading(true); window.setTimeout(() => setPartialReloading(false), 700); }}>
              <RefreshCw className={`h-4 w-4 ${partialReloading ? "animate-spin" : ""}`} />
              <span className="sr-only">Muat ulang data sebagian</span>
            </button>
          </div>
        )}

        <section className="grid gap-4 md:grid-cols-3" aria-label="Ringkasan belajar">
          <article className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">Profil Anda</p>
            {profile ? (
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-[#475569]">Profil risiko</p>
                  <p className="mt-1 font-heading text-lg font-bold">{profile.risk}</p>
                </div>
                <div>
                  <p className="text-xs text-[#475569]">Kesiapan</p>
                  <p className={`mt-1 text-sm font-bold ${profile.readiness === "Belum Siap Berinvestasi" ? "text-[#92400E]" : "text-[#0D9488]"}`}>{profile.readiness}</p>
                </div>
              </div>
            ) : (
              <div className="mt-4">
                <p className="font-heading font-bold">Asesmen profil risiko belum selesai</p>
                <p className="mt-2 text-xs leading-5 text-[#475569]">Dua pertanyaan singkat tentang tujuan dan jangka waktu belum cukup; jalur umum sudah tersedia.</p>
              </div>
            )}
            <button type="button" className="mt-5 inline-flex min-h-12 items-center text-sm font-semibold text-[#0D9488]" onClick={() => router.push(profile ? "/hasil-profil" : "/asesmen")}>
              {profile ? "Lihat hasil" : "Mulai asesmen"} <ChevronRight className="ml-1 h-4 w-4" />
            </button>
          </article>

          {scenario === "partial" ? (
            <article className="rounded-2xl border border-[#F59E0B]/40 bg-[#FFF9ED] p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#92400E]">Progres belajar</p>
              <p className="mt-4 font-heading text-lg font-bold">Progres belum dapat dimuat</p>
              <p className="mt-2 text-sm leading-6 text-[#475569]">Kami tidak menampilkan angka agar tidak menyesatkan.</p>
              <button type="button" className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-lg border border-[#F59E0B]/40 px-3 text-sm font-semibold" onClick={() => setPartialReloading(true)}>
                <RefreshCw className="h-4 w-4" /> Muat ulang
              </button>
            </article>
          ) : (
            <article className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">Progres belajar</p>
              <div className="mt-4 flex items-center gap-5">
                <div
                  className="relative grid h-20 w-20 shrink-0 place-items-center rounded-full"
                  style={{
                    background: `conic-gradient(#0D9488 ${scenario === "noassess" ? 0 : 33}%, #E2E8F0 0)`,
                  }}
                >
                  <div className="grid h-14 w-14 place-items-center rounded-full bg-white font-heading text-lg font-bold tabular-nums">
                    {scenario === "noassess" ? "0%" : "33%"}
                  </div>
                </div>
                <div>
                  <p className="font-heading text-xl font-bold tabular-nums">{scenario === "noassess" ? "0" : "2"} dari 6</p>
                  <p className="mt-1 text-sm text-[#475569]">materi selesai</p>
                </div>
              </div>
            </article>
          )}

          <article className="rounded-2xl bg-[#0F172A] p-5 text-white">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#80CBC4]">Lanjut belajar</p>
            <h2 className="mt-4 font-heading text-lg font-bold">{isReadinessPath ? "Membangun Dana Darurat" : "Mengenal Fund Fact Sheet"}</h2>
            <div className="mt-3 flex items-center gap-2 text-xs">
              <span className="rounded-full bg-white/10 px-2.5 py-1">{isReadinessPath ? "Level 1" : "Level 2"}</span>
              <span>{isReadinessPath ? "Gratis" : scenario === "premium" ? "Unlimited" : "Kuota Level 2"}</span>
            </div>
            <button type="button" className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold" onClick={() => openLearning(isReadinessPath ? "Membangun Dana Darurat" : "Mengenal Fund Fact Sheet")}>
              {scenario === "quota0" ? "Lihat info kuota" : isReadinessPath ? "Mulai belajar" : "Lanjutkan"} <ChevronRight className="h-4 w-4" />
            </button>
          </article>
        </section>

        <section className="mt-4 grid gap-4 lg:grid-cols-[2fr_1fr]">
          <article className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0D9488]">{isReadinessPath ? "LP-READINESS v1" : "LP-GENERAL v2"}</p>
                <h2 className="mt-1 font-heading text-xl font-bold">Jalur belajar Anda</h2>
              </div>
              <GraduationCap className="h-6 w-6 text-[#80CBC4]" />
            </div>

            <div className="mt-5 space-y-1">
              {visiblePath.map((item, index) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => openLearning(item.title)}
                  className="group flex min-h-16 w-full gap-3 rounded-xl px-2 text-left hover:bg-[#F9FAFB]"
                >
                  <div className="relative flex w-8 shrink-0 justify-center">
                    {index < visiblePath.length - 1 && <span className="absolute bottom-[-8px] top-8 w-0.5 bg-[#E2E8F0]" />}
                    <span className={`z-10 grid h-8 w-8 place-items-center rounded-full border ${item.status === "complete" ? "border-[#0D9488] bg-[#0D9488] text-white" : item.status === "current" ? "border-[#0D9488] bg-white text-[#0D9488]" : "border-[#E2E8F0] bg-white text-[#94A3B8]"}`}>
                      {item.status === "complete" ? <Check className="h-4 w-4" /> : item.status === "current" ? <Play className="h-3.5 w-3.5 fill-current" /> : <span className="text-xs tabular-nums">{index + 1}</span>}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 border-b border-[#E2E8F0] pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading text-sm font-bold">{item.title}</h3>
                      {item.status === "current" && <span className="rounded-full bg-[#0D9488]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0D9488]">Berikutnya</span>}
                    </div>
                    <p className="mt-1 text-xs leading-5 text-[#475569]">{item.rationale}</p>
                    <p className="mt-2 text-[11px] font-semibold text-[#475569]">{item.level} · {item.status === "complete" ? "Selesai" : item.level === "Level 1" ? "Gratis" : "Kuota L2"}</p>
                  </div>
                </button>
              ))}
            </div>

            {learningPath.length > 4 && (
              <button type="button" className="mt-3 inline-flex min-h-12 items-center gap-1 text-sm font-semibold text-[#0D9488]" onClick={() => setShowFullPath((value) => !value)}>
                {showFullPath ? "Ringkas jalur" : `Lihat jalur lengkap (${learningPath.length} materi)`}
                <ChevronDown className={`h-4 w-4 transition-transform ${showFullPath ? "rotate-180" : ""}`} />
              </button>
            )}
          </article>

          <div className="space-y-4">
            <article className={`rounded-2xl border p-5 ${scenario === "quota0" ? "border-[#F59E0B]/50 bg-[#FFF9ED]" : "border-[#E2E8F0] bg-white"}`}>
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-bold">Kuota Level 2</h2>
                <Clock3 className={`h-5 w-5 ${scenario === "quota0" ? "text-[#92400E]" : "text-[#0D9488]"}`} />
              </div>
              {isPremium ? (
                <p className="mt-5 text-lg font-bold text-[#0D9488]">Unlimited</p>
              ) : scenario === "quota0" ? (
                <>
                  <div className="mt-4 flex gap-2" aria-label="Kuota habis">
                    {[0, 1, 2].map((item) => <span key={item} className="h-3 w-10 rounded-full bg-[#E2E8F0]" />)}
                  </div>
                  <p className="mt-4 tabular-nums text-sm font-bold text-[#92400E]">Kuota kembali dalam 04:12:09</p>
                  <p className="mt-2 text-xs leading-5 text-[#475569]">Materi Level 1 tetap gratis dan dapat dibaca kapan saja.</p>
                </>
              ) : (
                <>
                  <div className="mt-4 flex gap-2" aria-label={`${quotaRemaining} dari 3 kuota tersisa`}>
                    {[0, 1, 2].map((item) => <span key={item} className={`h-3 w-10 rounded-full ${item < quotaRemaining ? "bg-[#0D9488]" : "bg-[#E2E8F0]"}`} />)}
                  </div>
                  <p className="mt-3 tabular-nums text-sm font-semibold">{quotaRemaining}/3 kuota tersisa</p>
                  <p className="mt-2 text-xs leading-5 text-[#475569]">Reset Level 2 dikelola oleh layanan sumber.</p>
                </>
              )}
            </article>

            <article className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <h2 className="font-heading text-base font-bold">Paket langganan</h2>
              <div className="mt-4 flex items-center justify-between">
                <span className="rounded-full bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white">{isPremium ? "Premium" : "Free"}</span>
                <span className="text-xs text-[#475569]">{isPremium ? "Aktif" : "Tidak ada paket aktif"}</span>
              </div>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-[#475569]">Kredit Level 3</dt><dd className="text-right font-semibold">{isPremium ? "Akses penuh" : "Preview saja"}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-[#475569]">FFS Lab</dt><dd className="text-right font-semibold">{isPremium ? "Termasuk" : "Belum termasuk"}</dd></div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1">
                <button type="button" className="inline-flex min-h-12 items-center text-sm font-semibold text-[#0D9488]" onClick={() => router.push("/paket")}>
                  Lihat paket <ChevronRight className="ml-1 h-4 w-4" />
                </button>
                <button type="button" className="inline-flex min-h-12 items-center text-sm font-semibold text-[#0F172A] hover:text-[#0D9488]" onClick={() => router.push("/ffs-lab")}>
                  Buka FFS Lab <ChevronRight className="ml-1 h-4 w-4" />
                </button>
              </div>
            </article>
          </div>
        </section>

        <footer className="mt-6 rounded-2xl bg-[#0F172A] px-5 py-4 text-xs leading-relaxed text-[#CBD5E1]">
          <span className="mr-2 inline-flex align-middle"><ShieldCheck className="h-4 w-4 text-[#80CBC4]" strokeWidth={2} /></span>
          OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. Seluruh konten di dashboard bersifat edukatif dan bukan nasihat investasi maupun penilaian resmi APERD. Kinerja masa lalu tidak menjamin kinerja masa depan.
        </footer>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-4 border-t border-[#E2E8F0] bg-white px-2 lg:hidden" aria-label="Navigasi bawah">
        {[
          { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
          { label: "Belajar", icon: BookOpen, href: "/education" },
          { label: "Katalog", icon: BarChart3, href: "/katalog" },
          { label: "Akun", icon: UserRound, href: "/akun" },
        ].map((item, index) => (
          <button key={item.label} type="button" onClick={() => router.push(item.href)} className={`flex min-h-12 flex-col items-center justify-center gap-1 text-[11px] ${index === 0 ? "font-semibold text-[#0D9488]" : "text-[#475569]"}`}>
            <item.icon className="h-5 w-5" /> {item.label}
          </button>
        ))}
      </nav>

      {toast && (
        <div className="fixed bottom-20 right-4 z-50 max-w-sm rounded-xl bg-[#0F172A] px-4 py-3 text-sm text-white shadow-lg lg:bottom-5" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
