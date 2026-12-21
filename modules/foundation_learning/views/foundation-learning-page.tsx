"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  FlaskConical,
  Gift,
  Infinity as InfinityIcon,
  Info,
  LockKeyhole,
  RefreshCw,
  Route,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { SiteHeader } from "@/shared/components/site-header";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { DemoBanner } from "@/shared/components/demo-banner";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import { useAuthSession } from "@/shared/lib/use-auth-status";
import { PreviewVideoPlayer } from "@/modules/advanced_learning/components/preview-video-player";
import { FoundationEditorialPanel } from "@/modules/foundation_learning/components/foundation-editorial-panel";
import { foundationModules, foundationUnits } from "@/modules/foundation_learning/data/foundation-learning";
import type { FoundationFormat } from "@/modules/foundation_learning/types/foundation-learning";

type View = "catalog" | "detail" | "editorial";

const LEGACY_FOUNDATION_SLUG_ALIASES: Record<string, string> = {
  "reksa-dana-campuran-dan-saham": "jenis-dan-karakteristik-reksa-dana",
  "kesiapan-finansial-dan-status-belum-siap":
    "kesiapan-finansial-dan-dana-darurat",
};

const totalFoundationMinutes = foundationUnits.reduce(
  (sum, unit) => sum + unit.durationMinutes,
  0,
);

const formatLabels: Record<FoundationFormat, string> = {
  ARTICLE: "Artikel",
  VIDEO: "Video",
  ARTICLE_VIDEO: "Artikel + Video",
};

function accessChip(label: string, icon: ReactNode) {
  return (
    <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569]">
      {icon}{label}
    </span>
  );
}

function formatBadge(format: FoundationFormat) {
  return (
    <span className="rounded-md bg-[#0F172A]/[0.06] px-2 py-1 text-[11px] font-semibold text-[#475569]">
      {formatLabels[format]}
    </span>
  );
}

export function FoundationLearningPage({
  view,
  slug,
}: {
  view: View;
  slug?: string;
}) {
  const [scenario, setScenario] = useState("free");
  const [formatFilter, setFormatFilter] = useState<"ALL" | FoundationFormat>("ALL");
  const [learningPathOnly, setLearningPathOnly] = useState(false);
  const [openMedia, setOpenMedia] = useState<number[]>([0]);
  const [liveAuth, setLiveAuth] = useState<{
    loaded: boolean;
    authenticated: boolean;
    fullName: string | null;
    packageName: string | null;
    progressBySlug: Record<string, { status: string; progressPercent: number }>;
    learningPathSlugs: string[];
    learningPathUnits: Array<{
      unitCode: string;
      slug: string;
      title: string;
      progressStatus: string;
      progressPercent: number;
    }>;
  }>({
    loaded: false,
    authenticated: false,
    fullName: null,
    packageName: null,
    progressBySlug: {},
    learningPathSlugs: [],
    learningPathUnits: [],
  });

  const isPrototype = isPrototypeMode();
  const auth = useAuthSession();

  const fetchFoundationStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/foundation/units", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        authenticated?: boolean;
        user?: { fullName?: string } | null;
        subscription?: { packageName?: string } | null;
        progressBySlug?: Record<string, { status: string; progressPercent: number }>;
        learningPathSlugs?: string[];
        learningPathUnits?: Array<{
          unitCode: string;
          slug: string;
          title: string;
          progressStatus: string;
          progressPercent: number;
        }>;
      };
      if (!data?.ok) return;
      setLiveAuth({
        loaded: true,
        authenticated: Boolean(data.authenticated),
        fullName: data.user?.fullName ?? null,
        packageName: data.subscription?.packageName ?? null,
        progressBySlug: data.progressBySlug ?? {},
        learningPathSlugs: data.learningPathSlugs ?? [],
        learningPathUnits: data.learningPathUnits ?? [],
      });
    } catch {
      // Tetap gunakan tampilan katalog publik gratis
    }
  }, []);

  useEffect(() => {
    void fetchFoundationStatus();
    const onFocus = () => {
      void fetchFoundationStatus();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [fetchFoundationStatus]);

  const selectedUnit = useMemo(() => {
    if (!slug) return foundationUnits[0];
    const resolvedSlug = LEGACY_FOUNDATION_SLUG_ALIASES[slug] ?? slug;
    return foundationUnits.find((unit) => unit.slug === resolvedSlug) ?? null;
  }, [slug]);
  const completedFoundationCount = useMemo(
    () =>
      foundationUnits.filter(
        (unit) => liveAuth.progressBySlug[unit.slug]?.status === "COMPLETED",
      ).length,
    [liveAuth.progressBySlug],
  );
  const filteredUnits = useMemo(() => foundationUnits.filter((unit) =>
    (formatFilter === "ALL" || unit.format === formatFilter) &&
    (!learningPathOnly ||
      (isPrototype
        ? unit.inLearningPath
        : liveAuth.learningPathSlugs.length > 0
          ? liveAuth.learningPathSlugs.includes(unit.slug)
          : unit.inLearningPath)),
  ), [formatFilter, isPrototype, learningPathOnly, liveAuth.learningPathSlugs]);

  const isStaff = isPrototype
    ? scenario === "content-manager" || scenario === "reviewer"
    : auth.isStaff;
  const banner = scenario === "anonymous"
    ? "Anda bisa membaca seluruh materi Level 1 tanpa akun."
    : scenario === "expired"
      ? "Langganan Anda telah berakhir. Level 1 tetap gratis dan terbuka."
      : scenario === "no-personalization"
        ? "Jalur personalisasi belum tersedia. Anda tetap dapat belajar dari semua modul Foundation."
        : scenario === "no-progress"
          ? "Riwayat progres sedang tidak tersedia. Materi Level 1 tetap dapat dibuka dan diulang."
          : null;

  const demoBanner = (
    <DemoBanner
      label="DATA SIMULASI"
      description="Seluruh materi Level 1 gratis tanpa kuota. Pilih skenario untuk meninjau state akses."
    >
      <label htmlFor="scenario" className="font-semibold text-[#92400E]">Skenario:</label>
      <select
        id="scenario"
        value={scenario}
        onChange={(event) => setScenario(event.target.value)}
        className="min-h-12 rounded-xl border border-[#F59E0B]/50 bg-white px-3 text-xs font-semibold text-[#0F172A]"
      >
        <option value="anonymous">Pengunjung anonim</option>
        <option value="free">Pengguna Free</option>
        <option value="expired">Langganan berakhir</option>
        <option value="no-personalization">Personal tidak tersedia</option>
        <option value="no-progress">Progres tidak tersedia</option>
        <option value="content-manager">Content Manager</option>
        <option value="reviewer">Reviewer</option>
      </select>
    </DemoBanner>
  );

  const header = (
    <SiteHeader
      ariaLabel="Navigasi Foundation"
      navItems={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Pusat Edukasi", href: "/education" },
        { label: "Level 1", href: "/foundation", active: view !== "editorial" },
        { label: "Level 2", href: "/belajar/level-2" },
        { label: "Level 3", href: "/belajar/level-3" },
        ...(isStaff
          ? [
              {
                label: "Kurikulum",
                href: "/foundation/editorial",
                active: view === "editorial",
              },
            ]
          : []),
      ]}
      rightSlot={
        <div className="flex items-center gap-2 text-xs font-semibold text-[#475569] sm:text-sm">
          <UserRound className="h-4 w-4 text-[#0D9488]" strokeWidth={2} />
          <span>
            {isPrototype
              ? scenario === "anonymous"
                ? "Pengunjung"
                : isStaff
                  ? scenario === "reviewer"
                    ? "Reviewer"
                    : "Content Manager"
                  : "Pengguna Free"
              : liveAuth.authenticated
                ? `${liveAuth.fullName ?? "Pengguna"}${liveAuth.packageName ? ` · ${liveAuth.packageName}` : ""}`
                : "Pengunjung"}
          </span>
        </div>
      }
    />
  );

  if (view === "editorial") {
    if (!isPrototype && auth.loading) {
      return (
        <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
          {demoBanner}
          {header}
          <main
            className="mx-auto w-full max-w-2xl flex-1 px-4 py-12"
            aria-label="Memeriksa hak akses"
          >
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
              <div className="mx-auto h-10 w-10 animate-pulse rounded-full bg-[#80CBC4]/40" />
              <p className="mt-4 text-sm font-semibold text-[#475569]">
                Memeriksa hak akses...
              </p>
            </section>
          </main>
          <ComplianceFooter />
        </div>
      );
    }

    if (!isStaff) {
      return (
        <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
          {demoBanner}
          {header}
          <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12">
            <section
              className="rounded-2xl border border-[#F59E0B]/50 bg-[#FFF9ED] p-6 text-center md:p-8"
              role="alert"
            >
              <LockKeyhole
                className="mx-auto h-8 w-8 text-[#854D0E]"
                strokeWidth={2}
              />
              <h1 className="mt-3 font-heading text-2xl font-bold text-[#0F172A]">
                Akses Khusus Staf
              </h1>
              <p className="mt-2 text-sm leading-6 text-[#475569]">
                Editorial Foundation hanya tersedia untuk peran Content Manager, Reviewer, atau Admin.
                {isPrototype
                  ? " Pilih peran staf pada skenario demo di atas untuk meninjau tampilan editorial."
                  : !auth.authenticated
                    ? " Silakan masuk dengan akun staf untuk mengakses halaman ini."
                    : ""}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/foundation"
                  className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0F766E]"
                >
                  Kembali ke Foundation
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                >
                  Buka Dashboard
                </Link>
                {!isPrototype && !auth.authenticated && (
                  <Link
                    href="/masuk?reason=required"
                    className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#0D9488] bg-white px-5 text-sm font-semibold text-[#0D9488] hover:bg-[#0D9488]/10"
                  >
                    Masuk
                  </Link>
                )}
              </div>
            </section>
          </main>
          <ComplianceFooter />
        </div>
      );
    }

    return (
      <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
        {demoBanner}
        {header}
        <FoundationEditorialPanel />
        <ComplianceFooter />
      </div>
    );
  }

  if (view === "detail") {
    if (!selectedUnit) {
      return (
        <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
          {demoBanner}
          {header}
          <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-16">
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
              <h1 className="font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl">
                Unit tidak tersedia
              </h1>
              <p className="mt-2 text-sm text-[#475569]">
                Materi Level 1 Foundation yang Anda cari belum diterbitkan atau sudah diarsipkan.
              </p>
              <Link
                href="/foundation"
                className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0F766E]"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={2} />
                Kembali ke katalog Foundation
              </Link>
            </section>
          </main>
          <ComplianceFooter />
        </div>
      );
    }
    const index = foundationUnits.findIndex((unit) => unit.code === selectedUnit.code);
    const previous = foundationUnits[index - 1];
    const next = foundationUnits[index + 1];
    const selectedProg = liveAuth.progressBySlug[selectedUnit.slug];
    const selectedDone = selectedProg?.status === "COMPLETED";
    const selectedInProgress = Boolean(selectedProg) && !selectedDone;
    return (
      <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
        {demoBanner}
        {header}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
          <Link href="/foundation" className="mb-5 inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-[#475569] hover:text-[#0D9488]"><ArrowLeft className="h-4 w-4" strokeWidth={2} />Foundation (Level 1)</Link>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
            <article className="rounded-2xl border border-[#E2E8F0] bg-white p-5 md:p-8">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#0D9488]/10 px-2.5 py-1 text-xs font-bold text-[#0D9488]">Level 1</span>
                <span className="rounded-full bg-[#F9FAFB] px-2.5 py-1 text-xs font-semibold text-[#475569]">Modul {selectedUnit.moduleCode}</span>
                {formatBadge(selectedUnit.format)}
                {selectedUnit.core && <span className="rounded-full border border-[#80CBC4] px-2.5 py-1 text-xs font-semibold">Materi inti</span>}
                {selectedDone ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#0D9488]/10 px-2.5 py-1 text-xs font-semibold text-[#0D9488]">
                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
                    Selesai
                  </span>
                ) : selectedInProgress ? (
                  <span className="rounded-full bg-[#F1F5F9] px-2.5 py-1 text-xs font-semibold tabular-nums text-[#475569]">
                    Progres · {Math.round(selectedProg.progressPercent)}%
                  </span>
                ) : null}
              </div>
              <h1 className="font-heading text-[28px] font-bold leading-tight md:text-4xl">{selectedUnit.title}</h1>
              <p className="mt-3 max-w-2xl text-[#475569]">{selectedUnit.summary}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {accessChip("Gratis", <Gift className="h-4 w-4 text-[#0D9488]" />)}
                {accessChip("Tanpa kuota", <InfinityIcon className="h-4 w-4" />)}
                {accessChip("Tanpa batas waktu", <Clock3 className="h-4 w-4" />)}
                {accessChip("Boleh diulang", <RefreshCw className="h-4 w-4" />)}
              </div>
              <section className="mt-7 rounded-2xl border border-[#80CBC4]/50 bg-[#80CBC4]/10 p-5">
                <h2 className="font-heading font-bold">Setelah unit ini, Anda dapat:</h2>
                <ul className="mt-3 space-y-2">
                  {selectedUnit.objectives.map((objective) => (
                    <li key={objective} className="flex gap-2 text-sm text-[#475569]"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />{objective}</li>
                  ))}
                </ul>
              </section>
              <section className="mt-7">
                <h2 className="font-heading text-xl font-bold">Materi dalam unit ini</h2>
                <p className="mt-1 text-sm text-[#475569]">{selectedUnit.media.length} bagian, disajikan berurutan</p>
                <div className="mt-4 space-y-3">
                  {selectedUnit.media.map((medium, mediumIndex) => {
                    const isOpen = openMedia.includes(mediumIndex);
                    return (
                      <div key={`${medium.type}-${medium.title}`} className="overflow-hidden rounded-xl border border-[#E2E8F0]">
                        <button type="button" aria-expanded={isOpen} onClick={() => setOpenMedia((current) => isOpen ? current.filter((item) => item !== mediumIndex) : [...current, mediumIndex])} className="flex min-h-16 w-full items-center justify-between gap-3 px-4 text-left">
                          <div className="flex items-center gap-3">
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#0F172A] text-xs font-bold tabular-nums text-white">{mediumIndex + 1}</span>
                            <div>
                              <p className="text-sm font-bold">{medium.type === "ARTICLE" ? "Artikel" : "Video"} · {medium.title}</p>
                              <p className="text-xs tabular-nums text-[#475569]">±{medium.durationMinutes} menit</p>
                            </div>
                          </div>
                          {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                        </button>
                        {isOpen && (
                          medium.type === "ARTICLE" ? (
                            <div className="border-t border-[#E2E8F0] px-5 py-5 text-[15px] leading-7 text-[#475569]">
                              {medium.body?.map((paragraph) => <p key={paragraph} className="mb-3 last:mb-0">{paragraph}</p>)}
                            </div>
                          ) : (
                            <div className="space-y-3 border-t border-[#E2E8F0] p-4">
                              <PreviewVideoPlayer
                                title={medium.title}
                                hasFullAccess
                                previewEnabled
                                previewLimitSeconds={Math.max(60, medium.durationMinutes * 60)}
                                totalDurationSeconds={Math.max(60, medium.durationMinutes * 60)}
                              />
                              <Link
                                href={`/belajar/progres/${selectedUnit.slug}#video-player`}
                                className="inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-[#0D9488] hover:underline"
                              >
                                Lacak progres video &amp; kuis
                                <ArrowRight className="h-4 w-4" strokeWidth={2} />
                              </Link>
                            </div>
                          )
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
              <p className="mt-5 flex items-start gap-2 rounded-xl bg-[#F9FAFB] p-3 text-xs text-[#475569]"><Info className="mt-0.5 h-4 w-4 shrink-0" />Artikel dan video dalam unit ini dihitung sebagai satu unit pembelajaran.</p>
              <Link href={`/belajar/progres/${selectedUnit.slug}`} className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0B7F75]">
                Lihat progres & kerjakan kuis <ArrowRight className="h-4 w-4" />
              </Link>
              <div className="mt-6 grid grid-cols-2 gap-3">
                {previous ? <Link href={`/foundation/${previous.slug}`} aria-label={`Unit sebelumnya: ${previous.title}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] px-3 text-sm font-semibold"><ArrowLeft className="h-4 w-4" strokeWidth={2} /><span className="hidden sm:inline">Sebelumnya</span></Link> : <span />}
                {next ? <Link href={`/foundation/${next.slug}`} aria-label={`Unit berikutnya: ${next.title}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-3 text-sm font-semibold text-white"><span className="hidden sm:inline">Berikutnya</span><ArrowRight className="h-4 w-4" strokeWidth={2} /></Link> : <span />}
              </div>
            </article>
            <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
              <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                <h2 className="font-heading font-bold">Tentang unit ini</h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between gap-3"><dt className="text-[#475569]">Kode unit</dt><dd className="font-semibold tabular-nums">{selectedUnit.code}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#475569]">Status belajar</dt><dd className={`font-semibold ${selectedDone ? "text-[#0D9488]" : "text-[#0F172A]"}`}>{selectedDone ? "Selesai" : selectedInProgress ? `Progres ${Math.round(selectedProg.progressPercent)}%` : "Belum dimulai"}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#475569]">Estimasi</dt><dd className="font-semibold tabular-nums">±{selectedUnit.durationMinutes} menit</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#475569]">Akses</dt><dd className="font-semibold text-[#0D9488]">Gratis</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#475569]">Diperbarui</dt><dd className="font-semibold">18 Des 2026</dd></div>
                </dl>
              </section>
              <section className="rounded-2xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-5 text-sm">
                <div className="flex items-center gap-2 font-bold"><ShieldCheck className="h-4 w-4 text-[#854D0E]" />Disclaimer edukasi</div>
                <p className="mt-2 leading-6 text-[#475569]">Materi ini bersifat edukatif dan bukan nasihat investasi atau rekomendasi jual/beli. Kinerja masa lalu tidak menjamin kinerja masa depan.</p>
              </section>
            </aside>
          </div>
        </main>
        <ComplianceFooter />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
      {demoBanner}
      {header}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7">
        <section className="relative overflow-hidden rounded-2xl bg-[#0F172A] p-6 text-white md:p-8">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full border border-[#80CBC4]/20" />
          <div className="absolute -right-8 -top-8 h-44 w-44 rounded-full border border-[#80CBC4]/20" />
          <div className="relative max-w-2xl">
            <p className="text-sm font-semibold text-[#80CBC4]">Level 1 · Foundation</p>
            <h1 className="mt-2 font-heading text-[28px] font-bold leading-tight md:text-4xl">Mulai dari dasar, dengan ritme Anda sendiri</h1>
            <p className="mt-3 max-w-xl leading-7 text-white/75">Seluruh materi Level 1 gratis dan terbuka untuk semua orang. Belajar tanpa kuota, tanpa batas waktu, dan boleh diulang.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {accessChip("Gratis", <Gift className="h-4 w-4 text-[#0D9488]" strokeWidth={2} />)}
              {accessChip("Tanpa kuota", <InfinityIcon className="h-4 w-4" strokeWidth={2} />)}
              {accessChip("Tanpa batas waktu", <Clock3 className="h-4 w-4" strokeWidth={2} />)}
              {accessChip("Boleh diulang", <RefreshCw className="h-4 w-4" strokeWidth={2} />)}
            </div>
            <p className="mt-5 text-sm tabular-nums text-white/60">
              {foundationUnits.length} unit · ±{totalFoundationMinutes} menit total · {foundationModules.length} modul
            </p>
          </div>
        </section>
        {banner && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-4 text-sm text-[#854D0E]">
            <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />{banner}
          </div>
        )}
        {!isPrototype && liveAuth.learningPathUnits.length > 0 && (
          <section className="mt-6 rounded-2xl border border-[#80CBC4]/50 bg-white p-5" aria-labelledby="lp-units-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0D9488]">Terhubung ke Dashboard</p>
                <h2 id="lp-units-heading" className="mt-1 font-heading text-lg font-bold text-[#0F172A]">
                  Unit Level 1 di Jalur Belajar Anda
                </h2>
                <p className="mt-1 max-w-3xl text-xs leading-5 text-[#475569]">
                  3 unit ini adalah materi inti Level 1 pada Jalur Belajar Terpandu di Dashboard Anda (bersama 2 unit inti Level 2 menjadi 5 materi terpandu). Seluruh 12 unit Foundation di bawah tetap gratis dipelajari dan progresnya tersimpan di akun Anda.
                </p>
                {liveAuth.authenticated && (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#0D9488]/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-[#0D9488]">
                    Progres Foundation Anda: {completedFoundationCount} dari {foundationUnits.length} unit selesai
                  </p>
                )}
              </div>
              <Link href="/dashboard" className="inline-flex min-h-12 items-center gap-1 text-sm font-semibold text-[#0D9488] hover:underline">
                Lihat progres Dashboard <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </Link>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {liveAuth.learningPathUnits.map((u) => {
                const done = u.progressStatus === "COMPLETED";
                const started = u.progressStatus === "IN_PROGRESS";
                return (
                  <Link
                    key={u.slug}
                    href={`/belajar/progres/${u.slug}`}
                    className="flex min-h-[104px] flex-col justify-between rounded-xl border border-[#E2E8F0] p-4 transition hover:border-[#0D9488]"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#475569] tabular-nums">{u.unitCode}</span>
                      <span className={`rounded-full px-2 py-0.5 font-semibold ${done ? "bg-[#0D9488]/10 text-[#0D9488]" : started ? "bg-[#80CBC4]/25 text-[#0F172A]" : "bg-[#F1F5F9] text-[#475569]"}`}>
                        {done ? "Selesai" : started ? `${Math.round(u.progressPercent)}%` : "Belum dimulai"}
                      </span>
                    </div>
                    <p className="mt-2 font-heading text-sm font-bold text-[#0F172A]">{u.title}</p>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2" aria-label="Filter format">
            {([
              ["ALL", "Semua"],
              ["ARTICLE", "Artikel"],
              ["VIDEO", "Video"],
              ["ARTICLE_VIDEO", "Artikel + Video"],
            ] as [typeof formatFilter, string][]).map(([value, label]) => (
              <button key={value} type="button" onClick={() => setFormatFilter(value)} className={`min-h-12 rounded-xl border px-3.5 text-sm font-semibold ${formatFilter === value ? "border-[#0D9488] bg-[#0D9488] text-white" : "border-[#E2E8F0] bg-white text-[#475569]"}`}>{label}</button>
            ))}
          </div>
          {scenario !== "anonymous" && scenario !== "no-personalization" && (
            <label className="flex min-h-12 cursor-pointer items-center gap-2 text-sm text-[#475569]">
              <input type="checkbox" checked={learningPathOnly} onChange={(event) => setLearningPathOnly(event.target.checked)} className="h-4 w-4 accent-[#0D9488]" />
              Hanya dari jalur belajar saya
            </label>
          )}
        </div>
        <div className="mt-7 space-y-8">
          {foundationModules.map((module) => {
            const units = filteredUnits.filter((unit) => unit.moduleCode === module.code);
            if (!units.length) return null;
            return (
              <section key={module.code}>
                <div className="mb-3 flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-[#0F172A] font-heading text-sm font-bold text-white">{module.code}</span>
                  <div>
                    <h2 className="font-heading text-xl font-bold">{module.title}</h2>
                    <p className="text-sm text-[#475569]">{module.description}</p>
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {units.map((unit) => {
                    const dbProg = liveAuth.progressBySlug[unit.slug];
                    const isCompleted = dbProg?.status === "COMPLETED";
                    const isOpened =
                      Boolean(dbProg) || (isPrototype && unit.opened);
                    const inPath = isPrototype
                      ? unit.inLearningPath && scenario !== "anonymous"
                      : liveAuth.authenticated &&
                        liveAuth.learningPathSlugs.includes(unit.slug);
                    return (
                    <article key={unit.code} className="flex min-h-[280px] flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5 transition hover:border-[#80CBC4] hover:shadow-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        {formatBadge(unit.format)}
                        {unit.core && <span className="rounded-full border border-[#80CBC4] px-2 py-1 text-[11px] font-semibold">Materi inti</span>}
                        {inPath && <span className="inline-flex items-center gap-1 rounded-full bg-[#80CBC4]/25 px-2 py-1 text-[11px] font-semibold"><Route className="h-3 w-3" strokeWidth={2} />Di jalur belajar Anda</span>}
                      </div>
                      <h3 className="mt-4 font-heading text-lg font-bold leading-snug">{unit.title}</h3>
                      <p className="mt-2 flex-1 text-sm leading-6 text-[#475569]">{unit.summary}</p>
                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4">
                        <div className="text-xs text-[#475569]">
                          <p className="font-semibold text-[#0D9488]">Gratis</p>
                          <p className="mt-1 tabular-nums">{unit.media.length} media · ±{unit.durationMinutes} menit · {unit.code}</p>
                        </div>
                        {isCompleted ? (
                          <span className="inline-flex shrink-0 rounded-full bg-[#0D9488]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0D9488]">
                            Selesai
                          </span>
                        ) : isOpened ? (
                          <span className="inline-flex shrink-0 text-[11px] font-semibold tabular-nums text-[#475569]">
                            {dbProg ? `Sudah dibuka · ${Math.round(dbProg.progressPercent)}%` : "Sudah dibuka"}
                          </span>
                        ) : null}
                      </div>
                      <Link href={`/foundation/${unit.slug}`} className="mt-4 inline-flex min-h-12 items-center justify-center rounded-xl border border-[#0D9488] text-sm font-bold text-[#0D9488] hover:bg-[#0D9488] hover:text-white">
                        {isCompleted ? "Buka lagi" : isOpened ? "Lanjutkan belajar" : "Mulai belajar"}
                      </Link>
                    </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
          {!filteredUnits.length && <p className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-[#475569]">Tidak ada unit yang cocok dengan filter.</p>}
        </div>
      </main>
      <ComplianceFooter />
    </div>
  );
}
