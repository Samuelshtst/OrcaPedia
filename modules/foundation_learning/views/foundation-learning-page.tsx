"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  Clock3,
  FlaskConical,
  Gift,
  History,
  Infinity as InfinityIcon,
  Info,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Route,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import { foundationModules, foundationUnits } from "@/modules/foundation_learning/data/foundation-learning";
import type { FoundationFormat } from "@/modules/foundation_learning/types/foundation-learning";

type View = "catalog" | "detail" | "editorial";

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
  const [editorOpen, setEditorOpen] = useState(false);

  const selectedUnit = useMemo(
    () => foundationUnits.find((unit) => unit.slug === slug) ?? foundationUnits[0],
    [slug],
  );
  const filteredUnits = useMemo(() => foundationUnits.filter((unit) =>
    (formatFilter === "ALL" || unit.format === formatFilter) &&
    (!learningPathOnly || unit.inLearningPath),
  ), [formatFilter, learningPathOnly]);

  const isStaff = scenario === "content-manager" || scenario === "reviewer";
  const banner = scenario === "anonymous"
    ? "Anda bisa membaca seluruh materi Level 1 tanpa akun."
    : scenario === "expired"
      ? "Langganan Anda telah berakhir. Level 1 tetap gratis dan terbuka."
      : scenario === "no-personalization"
        ? "Jalur personalisasi belum tersedia. Anda tetap dapat belajar dari semua modul Foundation."
        : scenario === "no-progress"
          ? "Riwayat progres sedang tidak tersedia. Materi Level 1 tetap dapat dibuka dan diulang."
          : null;

  const header = (
    <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4">
        <div className="flex items-center gap-5">
          <Link href="/" aria-label="Beranda OrcaPedia"><BrandLogo /></Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi Foundation">
            <Link href="/foundation" className="rounded-lg bg-[#0D9488]/10 px-3 py-2 text-sm font-semibold text-[#0D9488]">Foundation</Link>
            {isStaff && <Link href="/foundation/editorial" className="rounded-lg px-3 py-2 text-sm font-semibold text-[#475569] hover:bg-[#F9FAFB]">Kurikulum</Link>}
          </nav>
        </div>
        <div className="flex items-center gap-2 text-sm text-[#475569]">
          <UserRound className="h-4 w-4" />
          <span>{isStaff ? (scenario === "reviewer" ? "Reviewer" : "Content Manager") : "Pengguna Free"}</span>
        </div>
      </div>
    </header>
  );

  if (view === "editorial") {
    return (
      <div className="min-h-screen bg-[#F9FAFB]">
        {header}
        <main className="mx-auto max-w-[1200px] px-4 py-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-sm font-semibold text-[#0D9488]">PB-11</p>
              <h1 className="font-heading text-3xl font-bold">Kurikulum Level 1</h1>
            </div>
            <button onClick={() => setEditorOpen(true)} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white">
              <Plus className="h-4 w-4" />Unit baru
            </button>
          </div>
          <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
            {["Semua 12", "Draft 1", "Review 2", "Disetujui 1", "Ditolak 1", "Tayang 11", "Arsip 1"].map((label) => (
              <button key={label} className="min-h-11 shrink-0 rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#475569]">{label}</button>
            ))}
          </div>
          <div className="grid gap-3">
            {[
              { code: "LU-13", title: "Mengenal Risiko Inflasi", status: "Draft", warning: "Belum ada media valid untuk diajukan." },
              { code: "LU-14", title: "Dampak Perubahan Suku Bunga", status: "Dalam review", warning: "Menunggu peninjauan kepatuhan." },
              { code: "LU-09", title: "Pengenalan Fund Fact Sheet", status: "Tayang", warning: null },
            ].map((item) => (
              <article key={item.code} className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="mb-2 flex items-center gap-2">
                      <span className="text-xs font-bold text-[#475569]">{item.code}</span>
                      <span className="rounded-full bg-[#F9FAFB] px-2 py-1 text-xs">{item.status}</span>
                    </div>
                    <h2 className="font-heading text-lg font-bold">{item.title}</h2>
                    {item.warning && <p className="mt-2 flex items-center gap-1.5 text-sm text-[#854D0E]"><CircleAlert className="h-4 w-4" />{item.warning}</p>}
                  </div>
                  <div className="flex gap-2">
                    <button className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#E2E8F0] px-3 text-sm"><Pencil className="h-4 w-4" />Susun</button>
                    <button className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#E2E8F0] px-3 text-sm"><History className="h-4 w-4" />Riwayat</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <h2 className="font-heading font-bold">Audit terbaru</h2>
            <p className="mt-2 text-sm text-[#475569]">09:41 · Versi LU-09 diterbitkan secara atomik · Content Manager</p>
          </section>
        </main>
        {editorOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/60 p-0 md:items-center md:p-4" role="dialog" aria-modal="true">
            <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-2xl bg-white p-5 md:rounded-2xl">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-heading text-xl font-bold">Susun unit baru</h2>
                <button onClick={() => setEditorOpen(false)} aria-label="Tutup" className="grid h-11 w-11 place-items-center rounded-lg hover:bg-[#F9FAFB]"><X className="h-5 w-5" /></button>
              </div>
              <div className="grid gap-4">
                <label className="grid gap-1.5 text-sm font-semibold">Judul<input className="min-h-12 rounded-xl border border-[#E2E8F0] px-3" placeholder="Judul unit" /></label>
                <label className="grid gap-1.5 text-sm font-semibold">Ringkasan<textarea className="min-h-24 rounded-xl border border-[#E2E8F0] p-3" placeholder="Ringkasan materi" /></label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="grid gap-1.5 text-sm font-semibold">Modul<select className="min-h-12 rounded-xl border border-[#E2E8F0] px-3"><option>A · Mengenal Reksa Dana</option></select></label>
                  <label className="grid gap-1.5 text-sm font-semibold">Topik<select className="min-h-12 rounded-xl border border-[#E2E8F0] px-3"><option>Dasar</option></select></label>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] p-4">
                  <p className="mb-3 text-sm font-semibold">Media dalam unit</p>
                  <button className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-dashed border-[#80CBC4] px-3 text-sm text-[#0D9488]"><Plus className="h-4 w-4" />Pilih artikel/video</button>
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-2">
                <button onClick={() => setEditorOpen(false)} className="min-h-12 rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold">Tutup</button>
                <button onClick={() => setEditorOpen(false)} className="min-h-12 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white">Simpan draft</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (view === "detail") {
    const index = foundationUnits.findIndex((unit) => unit.code === selectedUnit.code);
    const previous = foundationUnits[index - 1];
    const next = foundationUnits[index + 1];
    return (
      <div className="min-h-screen bg-[#F9FAFB]">
        {header}
        <main className="mx-auto max-w-[1200px] px-4 py-6">
          <Link href="/foundation" className="mb-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#475569]"><ArrowLeft className="h-4 w-4" />Foundation (Level 1)</Link>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
            <article className="rounded-2xl border border-[#E2E8F0] bg-white p-5 md:p-8">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#0D9488]/10 px-2.5 py-1 text-xs font-bold text-[#0D9488]">Level 1</span>
                <span className="rounded-full bg-[#F9FAFB] px-2.5 py-1 text-xs font-semibold text-[#475569]">Modul {selectedUnit.moduleCode}</span>
                {formatBadge(selectedUnit.format)}
                {selectedUnit.core && <span className="rounded-full border border-[#80CBC4] px-2.5 py-1 text-xs font-semibold">Materi inti</span>}
              </div>
              <h1 className="font-heading text-3xl font-bold leading-tight md:text-4xl">{selectedUnit.title}</h1>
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
                        <button onClick={() => setOpenMedia((current) => isOpen ? current.filter((item) => item !== mediumIndex) : [...current, mediumIndex])} className="flex min-h-16 w-full items-center justify-between gap-3 px-4 text-left">
                          <div className="flex items-center gap-3">
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#0F172A] text-xs font-bold text-white">{mediumIndex + 1}</span>
                            <div>
                              <p className="text-sm font-bold">{medium.type === "ARTICLE" ? "Artikel" : "Video"} · {medium.title}</p>
                              <p className="text-xs text-[#475569]">±{medium.durationMinutes} menit</p>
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
                            <div className="border-t border-[#E2E8F0] p-4">
                              <div className="grid aspect-video max-h-72 place-items-center rounded-xl bg-[#0F172A] text-white">
                                <button aria-label={`Putar ${medium.title}`} className="grid h-14 w-14 place-items-center rounded-full bg-white text-[#0D9488]"><Play className="h-6 w-6 fill-current" /></button>
                              </div>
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
                {previous ? <Link href={`/foundation/${previous.slug}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] px-3 text-sm font-semibold"><ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">Sebelumnya</span></Link> : <span />}
                {next ? <Link href={`/foundation/${next.slug}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-3 text-sm font-semibold text-white"><span className="hidden sm:inline">Berikutnya</span><ArrowRight className="h-4 w-4" /></Link> : <span />}
              </div>
            </article>
            <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
              <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                <h2 className="font-heading font-bold">Tentang unit ini</h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between gap-3"><dt className="text-[#475569]">Kode unit</dt><dd className="font-semibold tabular-nums">{selectedUnit.code}</dd></div>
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
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB]">
      <div className="bg-[#0F172A] text-white">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-3 px-4 py-2 text-[13px]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B] px-2.5 py-1 text-xs font-bold text-[#0F172A]"><FlaskConical className="h-3.5 w-3.5" />DATA SIMULASI</span>
          <label htmlFor="scenario" className="text-white/70">Skenario:</label>
          <select id="scenario" value={scenario} onChange={(event) => setScenario(event.target.value)} className="min-h-9 rounded-lg border border-white/20 bg-white/10 px-2 text-[13px] text-white">
            <option className="text-[#0F172A]" value="anonymous">Pengunjung anonim</option>
            <option className="text-[#0F172A]" value="free">Pengguna Free</option>
            <option className="text-[#0F172A]" value="expired">Langganan berakhir</option>
            <option className="text-[#0F172A]" value="no-personalization">Personal tidak tersedia</option>
            <option className="text-[#0F172A]" value="no-progress">Progres tidak tersedia</option>
            <option className="text-[#0F172A]" value="content-manager">Content Manager</option>
            <option className="text-[#0F172A]" value="reviewer">Reviewer</option>
          </select>
        </div>
      </div>
      {header}
      <main className="mx-auto max-w-[1200px] px-4 py-7">
        <section className="relative overflow-hidden rounded-2xl bg-[#0F172A] p-6 text-white md:p-8">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full border border-[#80CBC4]/20" />
          <div className="absolute -right-8 -top-8 h-44 w-44 rounded-full border border-[#80CBC4]/20" />
          <div className="relative max-w-2xl">
            <p className="text-sm font-semibold text-[#80CBC4]">Level 1 · Foundation</p>
            <h1 className="mt-2 font-heading text-3xl font-bold md:text-4xl">Mulai dari dasar, dengan ritme Anda sendiri</h1>
            <p className="mt-3 max-w-xl leading-7 text-white/75">Seluruh materi Level 1 gratis dan terbuka untuk semua orang. Belajar tanpa kuota, tanpa batas waktu, dan boleh diulang.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {accessChip("Gratis", <Gift className="h-4 w-4 text-[#0D9488]" />)}
              {accessChip("Tanpa kuota", <InfinityIcon className="h-4 w-4" />)}
              {accessChip("Tanpa batas waktu", <Clock3 className="h-4 w-4" />)}
              {accessChip("Boleh diulang", <RefreshCw className="h-4 w-4" />)}
            </div>
            <p className="mt-5 text-sm text-white/60">12 unit · ±82 menit total · 6 modul</p>
          </div>
        </section>
        {banner && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-4 text-sm text-[#854D0E]">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />{banner}
          </div>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2" aria-label="Filter format">
            {([
              ["ALL", "Semua"],
              ["ARTICLE", "Artikel"],
              ["VIDEO", "Video"],
              ["ARTICLE_VIDEO", "Artikel + Video"],
            ] as [typeof formatFilter, string][]).map(([value, label]) => (
              <button key={value} onClick={() => setFormatFilter(value)} className={`min-h-11 rounded-xl border px-3 text-sm font-semibold ${formatFilter === value ? "border-[#0D9488] bg-[#0D9488] text-white" : "border-[#E2E8F0] bg-white text-[#475569]"}`}>{label}</button>
            ))}
          </div>
          {scenario !== "anonymous" && scenario !== "no-personalization" && (
            <label className="flex min-h-11 items-center gap-2 text-sm text-[#475569]">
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
                  {units.map((unit) => (
                    <article key={unit.code} className="flex min-h-[280px] flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5 transition hover:border-[#80CBC4] hover:shadow-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        {formatBadge(unit.format)}
                        {unit.core && <span className="rounded-full border border-[#80CBC4] px-2 py-1 text-[11px] font-semibold">Materi inti</span>}
                        {unit.inLearningPath && scenario !== "anonymous" && <span className="inline-flex items-center gap-1 rounded-full bg-[#80CBC4]/25 px-2 py-1 text-[11px] font-semibold"><Route className="h-3 w-3" />Di jalur belajarmu</span>}
                      </div>
                      <h3 className="mt-4 font-heading text-lg font-bold leading-snug">{unit.title}</h3>
                      <p className="mt-2 flex-1 text-sm leading-6 text-[#475569]">{unit.summary}</p>
                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4">
                        <div className="text-xs text-[#475569]">
                          <p className="font-semibold text-[#0D9488]">Gratis</p>
                          <p className="mt-1 tabular-nums">{unit.media.length} media · ±{unit.durationMinutes} menit · {unit.code}</p>
                        </div>
                        {unit.opened && <span className="hidden text-[11px] font-semibold text-[#475569] sm:block">Sudah dibuka</span>}
                      </div>
                      <Link href={`/foundation/${unit.slug}`} className="mt-4 inline-flex min-h-12 items-center justify-center rounded-xl border border-[#0D9488] text-sm font-bold text-[#0D9488] hover:bg-[#0D9488] hover:text-white">
                        {unit.opened ? "Buka lagi" : "Mulai belajar"}
                      </Link>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
          {!filteredUnits.length && <p className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-[#475569]">Tidak ada unit yang cocok dengan filter.</p>}
        </div>
      </main>
    </div>
  );
}
