"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CircleAlert,
  CirclePlay,
  Clock3,
  FlaskConical,
  Info,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import { advancedLearningTopics, advancedLearningUnits } from "@/modules/advanced_learning/data/advanced-learning";
import type { AdvancedLearningTopic } from "@/modules/advanced_learning/types/advanced-learning";

type AdvancedLearningPageProps = {
  unitSlug?: string;
};

type AccessFilter = "all" | "open" | "locked";

function getTopicLabel(topic: AdvancedLearningTopic) {
  return advancedLearningTopics.find((item) => item.code === topic)?.label ?? "Materi lanjutan";
}

export function AdvancedLearningPage({ unitSlug }: AdvancedLearningPageProps) {
  const [topicFilter, setTopicFilter] = useState<"all" | AdvancedLearningTopic>("all");
  const [accessFilter, setAccessFilter] = useState<AccessFilter>("all");
  const selectedUnit = unitSlug
    ? advancedLearningUnits.find((unit) => unit.slug === unitSlug)
    : undefined;

  const filteredUnits = useMemo(
    () =>
      advancedLearningUnits.filter(
        (unit) =>
          (topicFilter === "all" || unit.topic === topicFilter) &&
          (accessFilter === "all" || accessFilter === "locked"),
      ),
    [accessFilter, topicFilter],
  );

  const header = (
    <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/" aria-label="OrcaPedia, ke beranda" className="shrink-0">
          <BrandLogo />
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi belajar">
          <Link href="/foundation" className="inline-flex min-h-12 items-center rounded-xl px-3 text-sm font-semibold text-[#475569] hover:bg-[#F9FAFB]">
            Level 1
          </Link>
          <Link href="/belajar/level-2" className="inline-flex min-h-12 items-center rounded-xl px-3 text-sm font-semibold text-[#475569] hover:bg-[#F9FAFB]">
            Level 2
          </Link>
          <Link href="/belajar/level-3" aria-current={unitSlug ? undefined : "page"} className="inline-flex min-h-12 items-center rounded-xl bg-[#0D9488]/10 px-3 text-sm font-semibold text-[#0D9488]">
            Advanced
          </Link>
          <Link href="/education" className="inline-flex min-h-12 items-center rounded-xl px-3 text-sm font-semibold text-[#475569] hover:bg-[#F9FAFB]">
            Pusat Edukasi
          </Link>
        </nav>
        <Link href="/masuk" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0B7F75]">
          Masuk
        </Link>
      </div>
    </header>
  );

  if (unitSlug) {
    if (!selectedUnit) {
      return (
        <div className="min-h-screen bg-[#F9FAFB] text-[#0F172A]">
          {header}
          <main className="mx-auto max-w-3xl px-4 py-16">
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
              <h1 className="font-heading text-2xl font-bold">Materi tidak ditemukan</h1>
              <p className="mt-2 text-sm text-[#475569]">Unit yang Anda cari tidak tersedia pada katalog demo Level 3.</p>
              <Link href="/belajar/level-3" className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white">
                Kembali ke katalog <ArrowRight className="h-4 w-4" />
              </Link>
            </section>
          </main>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#F9FAFB] text-[#0F172A]">
        {header}
        <main className="mx-auto max-w-6xl px-4 pb-14 pt-6">
          <Link href="/belajar/level-3" className="mb-5 inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-[#475569] hover:text-[#0D9488]">
            <ArrowLeft className="h-4 w-4" /> Advanced (Level 3)
          </Link>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <article className="min-w-0 rounded-2xl border border-[#E2E8F0] bg-white p-5 md:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#0F172A] px-3 text-xs font-semibold text-white">
                  <Sparkles className="h-3.5 w-3.5" /> Advanced
                </span>
                <span className="inline-flex min-h-9 items-center rounded-full bg-[#F59E0B]/15 px-3 text-xs font-semibold text-[#854D0E]">Berbayar</span>
                <span className="inline-flex min-h-9 items-center rounded-full border border-[#E2E8F0] bg-[#F9FAFB] px-3 text-xs font-semibold text-[#475569]">{getTopicLabel(selectedUnit.topic)}</span>
                <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#F59E0B]/10 px-3 text-xs font-semibold text-[#854D0E]">
                  <LockKeyhole className="h-3.5 w-3.5" /> Preview saja
                </span>
              </div>
              <p className="mt-5 text-sm font-semibold text-[#0D9488]">{selectedUnit.code} · Data materi simulasi</p>
              <h1 className="mt-2 font-heading text-3xl font-bold leading-tight md:text-4xl">{selectedUnit.title}</h1>
              <p className="mt-3 max-w-2xl text-[15px] leading-7 text-[#475569]">{selectedUnit.summary}</p>

              <section className="mt-6 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-5" aria-labelledby="objectives-title">
                <h2 id="objectives-title" className="font-heading text-lg font-bold">Setelah unit ini, Anda dapat</h2>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-[#475569]">
                  {selectedUnit.objectives.map((objective) => (
                    <li key={objective} className="flex gap-2">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-[#0D9488]" />
                      <span>{objective}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {selectedUnit.hasArticle && (
                <section className="mt-7" aria-labelledby="article-title">
                  <h2 id="article-title" className="flex items-center gap-2 font-heading text-xl font-bold">
                    <BookOpen className="h-5 w-5 text-[#0D9488]" />
                    Artikel
                    {selectedUnit.previewEnabled && (
                      <span className="font-sans text-xs font-medium text-[#475569]">
                        (preview {selectedUnit.articlePreviewPercent}%)
                      </span>
                    )}
                  </h2>
                  {selectedUnit.previewEnabled && selectedUnit.articlePreview ? (
                    <div className="mt-3 max-w-[72ch] text-[15px] leading-7 text-[#334155]">
                      <p>{selectedUnit.articlePreview}</p>
                      <p className="mt-2 text-[#94A3B8]" aria-hidden="true">…</p>
                    </div>
                  ) : (
                    <p className="mt-3 rounded-xl border border-dashed border-[#E2E8F0] p-4 text-sm text-[#475569]">
                      Preview tidak tersedia untuk unit ini.
                    </p>
                  )}
                  <div role="note" className="mt-5 flex gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm leading-6 text-[#475569]">
                    <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0 text-[#854D0E]" />
                    <p>
                      Anda sedang membaca preview. Isi lengkap dan kuis memerlukan hak akses yang
                      terverifikasi. Preview tidak memakai kredit atau mencatat progres belajar.
                    </p>
                  </div>
                </section>
              )}

              {selectedUnit.hasVideo && (
                <section className="mt-7" aria-labelledby="video-title">
                  <h2 id="video-title" className="flex items-center gap-2 font-heading text-xl font-bold">
                    <CirclePlay className="h-5 w-5 text-[#0D9488]" /> Video
                    {selectedUnit.previewEnabled && selectedUnit.videoPreviewSeconds !== null && (
                      <span className="font-sans text-xs font-medium text-[#475569]">
                        (preview {selectedUnit.videoPreviewSeconds} detik)
                      </span>
                    )}
                  </h2>
                  <div className="mt-3 flex min-h-40 flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[#0F172A] p-5 text-center text-white">
                    <CirclePlay className="h-9 w-9 text-[#80CBC4]" />
                    <p className="mt-3 font-semibold">Video belum tersedia pada demo ini</p>
                    <p className="mt-1 max-w-md text-sm leading-6 text-white/70">
                      Batas preview akan diterapkan oleh layanan video PB-10 saat media dan pemeriksaan akses tersedia.
                    </p>
                  </div>
                </section>
              )}

              <section className="mt-7 rounded-xl border border-[#E2E8F0] bg-white p-4" aria-labelledby="quiz-title">
                <div className="flex items-start gap-3">
                  <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0 text-[#475569]" />
                  <div>
                    <h2 id="quiz-title" className="font-heading font-bold">Kuis unit terkunci</h2>
                    <p className="mt-1 text-sm leading-6 text-[#475569]">Kuis dan kunci jawaban tersedia setelah akses penuh dikonfirmasi melalui layanan pembelajaran.</p>
                  </div>
                </div>
              </section>
            </article>

            <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
              <section className="rounded-2xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-5">
                <div className="flex items-start gap-3">
                  <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]" />
                  <div>
                    <h2 className="font-heading text-lg font-bold">Akses belum terverifikasi</h2>
                    <p className="mt-2 text-sm leading-6 text-[#475569]">
                      Integrasi pembelian PB-16 dan hak paket/kredit PB-20 belum tersedia. Demi keamanan, konten penuh tetap terkunci.
                    </p>
                  </div>
                </div>
                <Link href="/masuk" className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0B7F75]">
                  Masuk
                </Link>
                <Link href="/#langganan" className="mt-2 inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-[#0D9488] px-4 text-sm font-semibold text-[#0D9488] hover:bg-white">
                  Lihat informasi paket
                </Link>
                <p className="mt-3 text-xs leading-5 text-[#475569]">
                  Basic membeli unit satuan; Plus memperoleh 3 kredit per periode; Premium memberi akses penuh selama aktif. Hak akses harus diperiksa oleh layanan terkait.
                </p>
              </section>

              <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                <h2 className="font-heading text-lg font-bold">Tentang unit ini</h2>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3"><dt className="text-[#475569]">Kode unit</dt><dd className="tabular-nums font-semibold">{selectedUnit.code}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#475569]">Topik</dt><dd className="text-right font-semibold">{getTopicLabel(selectedUnit.topic)}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#475569]">Estimasi</dt><dd className="tabular-nums font-semibold">±{selectedUnit.durationMinutes} menit</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#475569]">Artikel</dt><dd className="font-semibold">{selectedUnit.previewEnabled ? `${selectedUnit.articlePreviewPercent}% preview` : "Preview nonaktif"}</dd></div>
                  {selectedUnit.hasVideo && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#475569]">Video</dt>
                      <dd className="tabular-nums text-right font-semibold">
                        {selectedUnit.previewEnabled && selectedUnit.videoPreviewSeconds !== null
                          ? `${selectedUnit.videoPreviewSeconds} detik preview`
                          : "Preview tidak tersedia"}
                      </dd>
                    </div>
                  )}
                </dl>
              </section>

              <div role="note" className="flex gap-2 rounded-xl border border-[#E2E8F0] bg-white p-4 text-xs leading-5 text-[#475569]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                <p>Materi bersifat edukatif, bukan rekomendasi beli/jual atau nasihat investasi personal. Kinerja masa lalu tidak menjamin kinerja masa depan. Contoh berlabel simulasi.</p>
              </div>
            </aside>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#0F172A]">
      {header}
      <main className="mx-auto max-w-6xl px-4 pb-14 pt-6">
        <p className="text-sm text-[#475569]">Belajar / <span className="font-medium text-[#0F172A]">Level 3</span></p>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#854D0E]">Level 3 · Advanced · Berbayar</p>
            <h1 className="mt-1 font-heading text-3xl font-bold md:text-4xl">Analisis reksa dana tingkat lanjut</h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-7 text-[#475569]">
              Untuk Anda yang ingin memahami risiko, komposisi, dan kinerja lebih dalam. Setiap unit memiliki informasi preview dan jalur akses yang transparan.
            </p>
            <p className="mt-2 text-sm text-[#475569]">Satu unit = satu pembelian atau satu kredit, termasuk artikel dan video di dalamnya.</p>
          </div>
          <span className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#475569]">
            <FlaskConical className="h-4 w-4 text-[#F59E0B]" /> Data simulasi
          </span>
        </div>

        <div role="status" className="mt-5 flex gap-3 rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm leading-6 text-[#475569]">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]" />
          <p>
            Katalog ini adalah demo. Hak beli, kredit Plus, Premium, progres, dan konfigurasi preview belum terhubung ke layanan produksinya; seluruh unit tetap dalam mode preview dan tanpa akses penuh.
          </p>
        </div>

        <section className="mt-5 grid gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 md:grid-cols-3" aria-label="Cara akses Level 3">
          <div>
            <p className="text-sm font-semibold text-[#0F172A]">Basic</p>
            <p className="mt-1 text-sm leading-6 text-[#475569]">Membeli unit satuan melalui PB-16. Basic tidak membuka Level 3 otomatis.</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#0F172A]">Plus</p>
            <p className="mt-1 text-sm leading-6 text-[#475569]">Tiga kredit per periode subscription; kredit yang tidak terpakai tidak rollover.</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#0F172A]">Premium</p>
            <p className="mt-1 text-sm leading-6 text-[#475569]">Akses penuh selama subscription aktif, setelah entitlement dikonfirmasi.</p>
          </div>
        </section>

        <div className="mt-6 flex flex-col gap-4">
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter topik">
            <button type="button" aria-pressed={topicFilter === "all"} onClick={() => setTopicFilter("all")} className={`min-h-12 shrink-0 rounded-full border px-4 text-sm font-semibold ${topicFilter === "all" ? "border-[#0F172A] bg-[#0F172A] text-white" : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0D9488]"}`}>
              Semua topik
            </button>
            {advancedLearningTopics.map((topic) => (
              <button key={topic.code} type="button" aria-pressed={topicFilter === topic.code} onClick={() => setTopicFilter(topic.code)} className={`min-h-12 shrink-0 rounded-full border px-4 text-sm font-semibold ${topicFilter === topic.code ? "border-[#0F172A] bg-[#0F172A] text-white" : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0D9488]"}`}>
                {topic.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex min-h-12 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white" role="group" aria-label="Filter akses">
              {([
                ["all", "Semua"],
                ["open", "Terbuka untuk saya"],
                ["locked", "Terkunci"],
              ] as const).map(([value, label]) => (
                <button key={value} type="button" aria-pressed={accessFilter === value} onClick={() => setAccessFilter(value)} className={`min-h-12 px-3 text-sm font-semibold ${accessFilter === value ? "bg-[#0D9488] text-white" : "text-[#475569] hover:bg-[#F9FAFB]"}`}>
                  {label}
                </button>
              ))}
            </div>
            <span className="ml-auto text-sm text-[#475569]"><span className="tabular-nums font-semibold">{filteredUnits.length}</span> unit</span>
          </div>
        </div>

        {accessFilter === "open" ? (
          <div className="mt-5 rounded-2xl border border-dashed border-[#E2E8F0] bg-white p-8 text-center">
            <LockKeyhole className="mx-auto h-8 w-8 text-[#475569]" />
            <h2 className="mt-3 font-heading font-bold">Belum ada unit yang akses penuhnya terverifikasi</h2>
            <p className="mt-2 text-sm text-[#475569]">Layanan entitlement belum terhubung. Preview unit tetap dapat dilihat tanpa mengonsumsi kredit.</p>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredUnits.map((unit) => (
              <article key={unit.id} className="flex min-h-[300px] flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5 transition hover:border-[#80CBC4]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex min-h-8 items-center rounded-full bg-[#0F172A] px-2.5 text-xs font-semibold text-white">Advanced</span>
                  <span className="inline-flex min-h-8 items-center rounded-full bg-[#F9FAFB] px-2.5 text-xs font-semibold text-[#475569]">{getTopicLabel(unit.topic)}</span>
                </div>
                <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-[#854D0E]">
                  <LockKeyhole className="h-3.5 w-3.5" /> Berbayar · preview
                </div>
                <h2 className="mt-2 font-heading text-lg font-bold leading-snug">{unit.title}</h2>
                <p className="mt-2 flex-1 text-sm leading-6 text-[#475569]">{unit.summary}</p>
                <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-[#475569]">
                  <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" /> ±{unit.durationMinutes} menit</span>
                  <span className="inline-flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" /> {unit.hasVideo ? "Artikel + video" : "Artikel"}</span>
                </div>
                <p className="mt-2 text-xs leading-5 text-[#475569]">
                  {unit.previewEnabled
                    ? `Preview ${unit.articlePreviewPercent}% artikel${unit.hasVideo && unit.videoPreviewSeconds !== null ? ` · ${unit.videoPreviewSeconds} detik video` : ""}`
                    : "Preview tidak tersedia"}
                </p>
                <Link href={`/belajar/level-3/${unit.slug}`} className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#0D9488] px-4 text-sm font-semibold text-[#0D9488] transition hover:bg-[#0D9488] hover:text-white">
                  Lihat unit <ArrowRight className="h-4 w-4" />
                </Link>
              </article>
            ))}
            {filteredUnits.length === 0 && (
              <p className="rounded-xl border border-dashed border-[#E2E8F0] bg-white p-6 text-sm text-[#475569]">Belum ada unit pada filter ini.</p>
            )}
          </div>
        )}

        <p className="mt-7 max-w-4xl text-xs leading-5 text-[#475569]">
          Materi ini bersifat edukatif, bukan rekomendasi beli/jual atau nasihat investasi personal. Kinerja masa lalu tidak menjamin kinerja masa depan. Angka dan contoh pada demo diberi label simulasi.
        </p>
      </main>
    </div>
  );
}
