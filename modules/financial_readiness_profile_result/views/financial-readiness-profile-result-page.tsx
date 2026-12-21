"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  Compass,
  Info,
  ShieldCheck,
  TableProperties,
  UserRound,
} from "lucide-react";
import { SiteHeader } from "@/shared/components/site-header";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { DemoBanner } from "@/shared/components/demo-banner";
import { isPrototypeMode } from "@/shared/lib/app-mode";

const SESSION_KEY = "orcapedia-demo-session";
const ATTEMPT_KEY = "orcapedia-risk-assessment";
const SCORING_JOB_KEY = "orcapedia-risk-scoring-job";

type RiskCategory = "CONSERVATIVE" | "MODERATE" | "AGGRESSIVE";
type ReadinessStatus = "NOT_READY" | "READY_TO_EVALUATE";

type Attempt = {
  id?: string;
  status?: string;
  submittedAt?: number;
  answers?: Record<string, string>;
};

const riskContent = {
  CONSERVATIVE: {
    label: "Konservatif",
    description: "Anda cenderung mengutamakan kestabilan nilai dan kenyamanan terhadap penurunan.",
    traits: ["Lebih mengutamakan stabilitas", "Nyaman pada fluktuasi rendah", "Tujuan cenderung jangka pendek"],
  },
  MODERATE: {
    label: "Moderat",
    description: "Anda dapat menerima fluktuasi terbatas untuk mengejar tujuan dalam jangka menengah.",
    traits: ["Toleransi risiko seimbang", "Nyaman menunggu pemulihan", "Fokus pada tujuan menengah"],
  },
  AGGRESSIVE: {
    label: "Agresif",
    description: "Anda cenderung menerima fluktuasi besar untuk mendukung tujuan jangka panjang.",
    traits: ["Toleransi fluktuasi tinggi", "Orientasi tujuan jangka panjang", "Siap meninjau risiko secara berkala"],
  },
} satisfies Record<RiskCategory, { label: string; description: string; traits: string[] }>;

const allocationSets: Record<RiskCategory, Array<{ label: string; percentage: number; color: string; description: string }>> = {
  CONSERVATIVE: [
    { label: "RD Pasar Uang", percentage: 60, color: "#0D9488", description: "Ilustrasi kelas aset untuk pembelajaran kestabilan dan likuiditas." },
    { label: "RD Pendapatan Tetap", percentage: 30, color: "#80CBC4", description: "Ilustrasi kelas aset untuk pembelajaran pendapatan dan fluktuasi lebih rendah." },
    { label: "RD Campuran", percentage: 10, color: "#F59E0B", description: "Ilustrasi kecil untuk memahami diversifikasi lintas kelas aset." },
  ],
  MODERATE: [
    { label: "RD Pasar Uang", percentage: 30, color: "#80CBC4", description: "Ilustrasi porsi kas untuk pembelajaran likuiditas." },
    { label: "RD Pendapatan Tetap", percentage: 45, color: "#0D9488", description: "Ilustrasi dominan pendapatan tetap untuk menyeimbangkan fluktuasi." },
    { label: "RD Campuran", percentage: 25, color: "#F59E0B", description: "Ilustrasi diversifikasi campuran dalam contoh belajar." },
  ],
  AGGRESSIVE: [
    { label: "RD Pendapatan Tetap", percentage: 20, color: "#80CBC4", description: "Ilustrasi pengendali fluktuasi dalam contoh belajar." },
    { label: "RD Campuran", percentage: 30, color: "#0D9488", description: "Ilustrasi kombinasi pendapatan tetap dan ekuitas." },
    { label: "RD Saham", percentage: 50, color: "#F59E0B", description: "Ilustrasi porsi ekuitas yang lebih tinggi untuk pembelajaran risiko." },
  ],
};

function formatEvaluationTime(value: number) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}

export function FinancialReadinessProfileResultPage() {
  const isPrototype = isPrototypeMode();
  const router = useRouter();
  const [sessionReady, setSessionReady] = useState(false);
  const [userName, setUserName] = useState("Raka");
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [scoringProcessing, setScoringProcessing] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [illustrationOpen, setIllustrationOpen] = useState(false);
  const [transparencyOpen, setTransparencyOpen] = useState(false);
  const [activeAllocation, setActiveAllocation] = useState(0);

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

      const rawAttempt = window.sessionStorage.getItem(ATTEMPT_KEY);
      if (!rawAttempt) {
        setAttempt(null);
        setSessionReady(true);
        return;
      }
      const parsedAttempt = JSON.parse(rawAttempt) as Attempt;
      setAttempt(parsedAttempt.status === "SUBMITTED" ? parsedAttempt : null);

      const rawJob = window.sessionStorage.getItem(SCORING_JOB_KEY);
      if (!rawJob) {
        setScoringProcessing(true);
      } else {
        const job = JSON.parse(rawJob) as { status?: string };
        setScoringProcessing(job.status !== "completed");
      }
      setSessionReady(true);
    } catch {
      window.sessionStorage.removeItem(SESSION_KEY);
      router.replace("/masuk?reason=required");
    }
  }, [router]);

  const result = useMemo(() => {
    if (!attempt?.answers) return null;
    const answers = attempt.answers;

    let riskCategory: RiskCategory = "CONSERVATIVE";
    if (answers.q3 === "LOSS_HIGH" && answers.q5 !== "EXP_NONE") {
      riskCategory = "AGGRESSIVE";
    } else if (answers.q3 === "LOSS_MEDIUM" || (answers.q3 === "LOSS_LOW" && answers.q5 === "EXP_1_3")) {
      riskCategory = "MODERATE";
    }

    const readinessStatus: ReadinessStatus =
      answers.q4 === "FINANCE_STABLE" || answers.q4 === "FINANCE_STRONG"
        ? "READY_TO_EVALUATE"
        : "NOT_READY";

    return { riskCategory, readinessStatus };
  }, [attempt]);

  useEffect(() => {
    if (result?.readinessStatus !== "NOT_READY") setIllustrationOpen(true);
  }, [result?.readinessStatus]);

  if (!sessionReady) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#F9FAFB] text-[#0F172A]">
        <div className="h-10 w-10 animate-pulse rounded-full bg-[#80CBC4]/30" aria-label="Memuat hasil" />
      </main>
    );
  }

  const headerNode = (
    <>
      <DemoBanner
        label="DATA SIMULASI"
        description="Kategori profil risiko, kesiapan finansial, dan ilustrasi alokasi merupakan fixture edukatif."
      />
      <SiteHeader
        navItems={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Belajar", href: "/education" },
          { label: "Katalog", href: "/katalog" },
          { label: "Hasil Profil", href: "/hasil-profil", active: true },
        ]}
        rightSlot={
          <div className="relative">
            <button type="button" className="flex min-h-12 items-center gap-2 rounded-xl px-2 text-sm font-semibold" onClick={() => setAccountMenuOpen((value) => !value)} aria-expanded={accountMenuOpen}>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#0F172A] text-sm text-white">{userName.slice(0, 1).toUpperCase()}</span>
              <UserRound className="hidden h-4 w-4 sm:block" strokeWidth={2} />
            </button>
            {accountMenuOpen && (
              <div className="absolute right-0 mt-1 w-44 rounded-xl border border-[#E2E8F0] bg-white p-2 shadow-lg">
                <button type="button" className="min-h-12 w-full rounded-lg px-3 text-left text-sm hover:bg-[#F9FAFB]" onClick={() => router.push("/dashboard")}>Dashboard</button>
                <button type="button" className="min-h-12 w-full rounded-lg px-3 text-left text-sm hover:bg-[#F9FAFB]" onClick={() => router.push("/akun")}>Akun Saya</button>
              </div>
            )}
          </div>
        }
      />
    </>
  );

  if (!attempt || !attempt.submittedAt) {
    return (
      <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
        {headerNode}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-16">
          <section className="mx-auto max-w-xl rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center md:p-10">
            <ShieldCheck className="mx-auto h-12 w-12 text-[#80CBC4]" strokeWidth={2} />
            <h1 className="mt-5 font-heading text-[28px] font-bold leading-tight md:text-4xl">Selesaikan asesmen terlebih dahulu</h1>
            <p className="mt-3 text-sm leading-6 text-[#475569]">Kirim asesmen agar profil risiko dan kesiapan finansial Anda dapat dihitung.</p>
            <button type="button" className="mt-7 inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0F172A] px-5 font-semibold text-white" onClick={() => router.push("/asesmen")}>
              Lanjutkan asesmen
            </button>
          </section>
        </main>
        <ComplianceFooter />
      </div>
    );
  }

  if (scoringProcessing || !result) {
    return (
      <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
        {headerNode}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-16">
          <section className="mx-auto max-w-xl rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center md:p-10">
            {isPrototype && (
              <span className="inline-flex rounded-full bg-[#0D9488]/10 px-3 py-1 text-xs font-semibold text-[#0D9488]">SIMULASI</span>
            )}
            <h1 className="mt-4 font-heading text-[28px] font-bold leading-tight md:text-4xl">Hasil Anda sedang diproses</h1>
            <p className="mt-3 text-sm leading-6 text-[#475569]">Kami menampilkannya setelah semua perhitungan selesai.</p>
            <button type="button" className="mt-7 min-h-12 rounded-xl border border-[#E2E8F0] px-5 font-semibold" onClick={() => window.location.reload()}>
              Muat ulang
            </button>
          </section>
        </main>
        <ComplianceFooter />
      </div>
    );
  }

  const risk = riskContent[result.riskCategory];
  const allocation = allocationSets[result.riskCategory];
  const isNotReady = result.readinessStatus === "NOT_READY";
  const allocationSegments = [
    `${allocation[0].color} 0 ${allocation[0].percentage}%`,
    `${allocation[1].color} ${allocation[0].percentage}% ${allocation[0].percentage + allocation[1].percentage}%`,
    `${allocation[2].color} ${allocation[0].percentage + allocation[1].percentage}% 100%`,
  ].join(", ");

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
      {headerNode}

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 pb-12">
        <div className="text-sm text-[#475569]">Dashboard <ChevronRight className="mx-1 inline h-4 w-4" strokeWidth={2} /> Asesmen <ChevronRight className="mx-1 inline h-4 w-4" strokeWidth={2} /> <span className="font-semibold text-[#0F172A]">Hasil Profil</span></div>

        <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            {isPrototype && (
              <span className="inline-flex rounded-full bg-[#0D9488]/10 px-3 py-1 text-xs font-semibold text-[#0D9488]">Data Simulasi</span>
            )}
            <h1 className="mt-3 font-heading text-[28px] font-bold leading-tight md:text-4xl">Hasil Profil & Kesiapan Finansial</h1>
            <p className="mt-2 text-sm tabular-nums text-[#475569]">Dievaluasi {formatEvaluationTime(attempt.submittedAt)} WIB</p>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#80CBC4]/50 bg-white p-4 text-sm leading-6">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" />
          <p>Hasil ini untuk personalisasi edukasi dan penyaringan informasi. Ini bukan penilaian suitability resmi APERD dan bukan nasihat investasi personal.</p>
        </div>

        <section className="mt-6 grid gap-4 md:grid-cols-2" aria-label="Hasil profil dan kesiapan">
          <article className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
            <div className="flex items-start gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#0F172A] text-white">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#475569]">Profil risiko Anda</p>
                <h2 className="mt-1 font-heading text-2xl font-bold">{risk.label}</h2>
              </div>
            </div>
            <p className="mt-5 text-sm leading-6 text-[#475569]">{risk.description}</p>
            <ul className="mt-5 space-y-2">
              {risk.traits.map((trait) => (
                <li key={trait} className="flex items-center gap-2 text-sm"><span className="h-1.5 w-1.5 rounded-full bg-[#0D9488]" />{trait}</li>
              ))}
            </ul>
          </article>

          <article className={`rounded-2xl border p-6 ${isNotReady ? "border-[#F59E0B]/50 bg-[#FFF9ED]" : "border-[#80CBC4]/60 bg-white"}`}>
            <div className="flex items-start gap-4">
              <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${isNotReady ? "bg-[#F59E0B]/20 text-[#92400E]" : "bg-[#0D9488]/10 text-[#0D9488]"}`}>
                <Compass className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#475569]">Kesiapan finansial</p>
                <h2 className="mt-1 font-heading text-xl font-bold">{isNotReady ? "Belum Siap Berinvestasi" : "Siap Mengevaluasi Produk"}</h2>
              </div>
            </div>
            <p className="mt-5 text-sm leading-6 text-[#475569]">
              {isNotReady
                ? "Ini bukan nilai buruk. Ini penanda bahwa fondasi keuangan perlu diperkuat lebih dulu."
                : "Fondasi keuangan Anda sudah cukup untuk mulai mempelajari dan mengevaluasi informasi produk."}
            </p>
            {isNotReady && (
              <ul className="mt-4 space-y-2 text-sm">
                <li>• Prioritaskan kebutuhan pokok dan dana darurat.</li>
                <li>• Susun kewajiban agar keputusan berinvestasi tidak mendesak.</li>
              </ul>
            )}
            <p className="mt-5 rounded-xl bg-white/70 px-3 py-2 text-sm font-semibold">Profil risiko Anda tetap {risk.label}.</p>
          </article>
        </section>

        <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-6" aria-labelledby="learning-title">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0D9488]">{isNotReady ? "Mulai dari sini" : "Langkah belajar berikutnya"}</p>
          <h2 id="learning-title" className="mt-2 font-heading text-xl font-bold">{isNotReady ? "Mulai dari fondasinya" : "Perdalam pemahaman Anda"}</h2>
          <p className="mt-2 text-sm text-[#475569]">{isNotReady ? "Semua materi Level 1 gratis dan tanpa batas." : "Pilih materi yang sesuai untuk memahami risiko dan cara membaca informasi produk."}</p>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {[
              ["Level 1", "15 menit", "Membangun Dana Darurat"],
              ["Level 1", "12 menit", "Mengelola Kewajiban"],
              ["Level 1", "18 menit", "Memahami Risiko Reksa Dana"],
            ].map(([level, duration, title]) => (
              <button key={title} type="button" className="min-h-32 rounded-xl border border-[#E2E8F0] p-4 text-left hover:border-[#80CBC4]" onClick={() => router.push("/foundation")}>
                <p className="text-xs font-semibold text-[#0D9488]">{level} · {duration}</p>
                <h3 className="mt-3 font-heading font-bold">{title}</h3>
                <ChevronRight className="mt-4 h-5 w-5 text-[#475569]" />
              </button>
            ))}
          </div>
          <button type="button" className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 font-semibold text-white" onClick={() => router.push(isNotReady ? "/foundation" : "/dashboard")}>
            {isNotReady ? "Mulai belajar Level 1" : "Buka dashboard belajar"} <ChevronRight className="h-4 w-4" />
          </button>
        </section>

        <section className="mt-6 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white" aria-labelledby="allocation-title">
          <button type="button" className="flex min-h-16 w-full items-center justify-between px-6 text-left" onClick={() => setIllustrationOpen((value) => !value)} aria-expanded={illustrationOpen}>
            <span>
              <span className="mr-2 inline-flex rounded-full bg-[#80CBC4]/20 px-2 py-1 text-xs font-semibold text-[#0F172A]">Edukatif</span>
              <span id="allocation-title" className="font-heading font-bold">Ilustrasi alokasi aset</span>
            </span>
            <ChevronDown className={`h-5 w-5 transition-transform ${illustrationOpen ? "rotate-180" : ""}`} />
          </button>
          {illustrationOpen && (
            <div className="border-t border-[#E2E8F0] p-6">
              <p className="text-sm text-[#475569]">Angka di sini contoh belajar, bukan rekomendasi, jaminan hasil, atau instruksi transaksi.</p>
              <div className="mt-5 grid items-center gap-6 md:grid-cols-[240px_1fr]">
                <div
                  className="relative mx-auto h-52 w-52 rounded-full"
                  style={{ background: `conic-gradient(${allocationSegments})` }}
                  role="img"
                  aria-label={allocation.map((item) => `${item.label} ${item.percentage} persen`).join(", ")}
                >
                  <div className="absolute inset-[28%] grid place-items-center rounded-full bg-white text-center">
                    <span className="text-xs font-semibold text-[#475569]">Contoh<br />belajar</span>
                  </div>
                </div>
                <div className="space-y-2">
                  {allocation.map((item, index) => (
                    <button key={item.label} type="button" className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-3 text-left ${activeAllocation === index ? "border-[#0D9488] bg-[#0D9488]/5" : "border-[#E2E8F0]"}`} onClick={() => setActiveAllocation(index)} aria-pressed={activeAllocation === index}>
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: item.color }} />
                      <span className="flex-1 text-sm font-semibold">{item.label}</span>
                      <span className="tabular-nums text-sm font-bold">{item.percentage}%</span>
                    </button>
                  ))}
                  <p className="pt-2 text-sm leading-6 text-[#475569]">{allocation[activeAllocation].description}</p>
                </div>
              </div>
            </div>
          )}
        </section>

        <section className="mt-6 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
          <button type="button" className="flex min-h-16 w-full items-center justify-between px-6 text-left" onClick={() => setTransparencyOpen((value) => !value)} aria-expanded={transparencyOpen}>
            <span className="flex items-center gap-2 font-heading font-bold"><TableProperties className="h-5 w-5 text-[#0D9488]" /> Transparansi hasil</span>
            <ChevronDown className={`h-5 w-5 transition-transform ${transparencyOpen ? "rotate-180" : ""}`} />
          </button>
          {transparencyOpen && (
            <dl className="grid gap-4 border-t border-[#E2E8F0] p-6 text-sm md:grid-cols-2">
              <div><dt className="text-[#475569]">ID hasil</dt><dd className="mt-1 font-semibold">{attempt.id ?? "RPA-482910"}</dd></div>
              <div><dt className="text-[#475569]">Versi ruleset kesiapan</dt><dd className="mt-1 font-semibold">FR-1.0</dd></div>
              <div><dt className="text-[#475569]">Versi set ilustrasi</dt><dd className="mt-1 font-semibold">AL-{result.riskCategory}-1.0</dd></div>
              <div><dt className="text-[#475569]">Waktu evaluasi</dt><dd className="mt-1 font-semibold tabular-nums">{formatEvaluationTime(attempt.submittedAt)}</dd></div>
            </dl>
          )}
        </section>
      </main>

      <ComplianceFooter bottomClearanceClass="pb-24 md:pb-8" />

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E2E8F0] bg-white p-3 md:hidden">
        <button type="button" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 font-semibold text-white" onClick={() => router.push(isNotReady ? "/foundation" : "/dashboard")}>
          {isNotReady ? "Mulai belajar Level 1" : "Buka dashboard belajar"} <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
