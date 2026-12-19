# WF-26: Risk-Based Product Filtering
**Ref:** US-26 · UF-26 · DT-26 · Brand Guideline v1.0 · BR-01–10, BR-36–43 · Prioritas 27/30 · Phase 1

---

## 1. User Goal

| Persona | Goal | Kebutuhan UX |
|---|---|---|
| **Raka** (Belum Siap) | Melihat produk tanpa merasa dilarang atau ditekan | Status kesiapan ditampilkan terpisah dengan nada hangat (amber), katalog tidak diblokir (AC-12) |
| **Nadia** (Moderat) | Mempersempit katalog sesuai profil, tujuan, horizon | Ringkasan kriteria jelas, bisa dimatikan kapan saja |
| **Dimas** (Agresif) | Memahami *mengapa* suatu produk muncul/diberi peringatan | Penjelasan dasar pembanding, versi ruleset, sumber & skema label risiko |
| **Siti** (Visitor/Comparer) | Tetap memakai filter faktual (kategori, MI) tanpa akun | Filter non-personal selalu tersedia (AC-01) |

**Prinsip:** *filter edukatif, bukan rekomendasi.* Tidak ada "cocok untukmu" / "aman". Tidak adanya peringatan ≠ izin (AC-35). Peringatan ≠ larangan (AC-34). Label risiko produk tidak pernah ditebak (AC-16/18). Kesiapan finansial **bukan** kategori risiko keempat (AC-10).

---

## 2. Arsitektur Informasi

```
Katalog + Filter Risiko (PB-26 di atas PB-24)
├── Header: Logo · Katalog · Belajar · Masuk / Akun
├── Panel Konteks Personal (berubah per akses)
│   ├── Visitor ........ "Masuk untuk menyaring sesuai profil" [Masuk]
│   ├── Tanpa profil ... "Selesaikan asesmen dulu" [Mulai asesmen → PB-05]
│   └── Punya profil ... Kategori risiko (PB-06) · Tujuan & Horizon (PB-05) · [Saring sesuai profil ◉]
│        └── Chip terpisah: Kesiapan finansial (PB-07) — bukan kategori risiko
├── Ringkasan Kriteria: ruleset vX · dasar penyaringan · "Bukan rekomendasi"
├── Filter faktual: Kategori · Manajer Investasi · Urutan
├── Hasil
│   ├── Kartu produk: nama · kategori · MI · label risiko sumber (+skema, tanggal) · status evaluasi
│   │     status: Peringatan edukatif | Tanpa peringatan | Belum terklasifikasi | Label perlu pembaruan
│   ├── "Di luar kriteria saat ini (n)" — dapat dibuka (transparan)
│   └── Detail produk → PB-25
├── Modal "Mengapa peringatan ini?" (dasar pembanding)
└── Disclaimer kepatuhan
```

---

## 3. Sketsa Layout ASCII

### 3.1 Desktop (≥1024px)

```
┌────────────────────────────────────────────────────────────────────────────┐
│ [Logo OrcaPedia]            Katalog · Belajar · Harga        (Nadia ▾)      │
├────────────────────────────────────────────────────────────────────────────┤
│ Saring Katalog Sesuai Profil Risiko            [DEMO / SIMULASI]            │
├───────────────────────────────┬────────────────────────────────────────────┤
│ PROFILMU (dari asesmen)       │ Kriteria aktif · ruleset v1.2 (edukatif)    │
│ Kategori risiko  [Moderat]    │ • Kategori produk sesuai horizon 3–5 th     │
│ Tujuan   Dana pendidikan      │ • Peringatan jika label risiko sumber       │
│ Horizon  3–5 tahun            │   melewati batas pembanding profil Moderat  │
│ ─────────────────────────     │ ⓘ Ini filter edukatif, bukan rekomendasi.   │
│ Kesiapan finansial (terpisah) │ [Kategori ▾] [MI ▾] [Urutan ▾]   ◉ Saring   │
│ [Belum Siap — Lihat panduan]  │ ────────────────────────────────────────── │
│ ◉ Saring sesuai profilku      │ ┌─────────────────┐ ┌─────────────────┐    │
│ [Perbarui asesmen]            │ │[RDPT] [DEMO]    │ │[RD Campuran]    │    │
│                               │ │Sim Pendapatan.. │ │Sim Campuran..   │    │
│                               │ │Label sumber:    │ │Label sumber:    │    │
│                               │ │ Rendah–Menengah │ │ Menengah–Tinggi │    │
│                               │ │ Per 30 Nov 2026 │ │ Per 30 Nov 2026 │    │
│                               │ │ ○ Tanpa peringat│ │ ⚠ Peringatan    │    │
│                               │ │ [Lihat Detail]  │ │ [Mengapa?]      │    │
│                               │ └─────────────────┘ └─────────────────┘    │
│                               │ ▸ Di luar kriteria saat ini (4)            │
├───────────────────────────────┴────────────────────────────────────────────┤
│ ⚠ Hasil edukatif, bukan nasihat investasi / asesmen resmi APERD. Kinerja …  │
└────────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Mobile (<640px)

```
┌─────────────────────────┐
│ [Logo]        [Akun] ☰  │
│ Saring Sesuai Profil    │
│ ┌─────────────────────┐ │
│ │ Moderat · 3–5 th    │ │  (kartu profil ringkas,
│ │ Dana pendidikan  ⌄  │ │   expand untuk detail)
│ │ ◉ Saring sesuai profil│ │
│ └─────────────────────┘ │
│ Kriteria ▸ ruleset v1.2 │
│ [Kategori][MI][Urutan]  │ (chip scroll-x)
│ ┌─────────────────────┐ │
│ │ RDPT · DEMO         │ │
│ │ Sim Pendapatan…     │ │
│ │ Label: Rendah–Menen.│ │
│ │ ○ Tanpa peringatan  │ │
│ └─────────────────────┘ │
│ ▸ Di luar kriteria (4)  │
│ Disclaimer              │
└─────────────────────────┘
```

---

## 4. Daftar Komponen UI

| Komponen | Deskripsi | Aturan |
|---|---|---|
| `ProfileContextCard` | Kategori risiko, tujuan, horizon | Diambil server-side; tidak ada raw answer/skor |
| `ReadinessChip` | Status kesiapan finansial | Terpisah dari kategori risiko; amber hangat; tidak memblokir |
| `PersonalFilterToggle` | Saring sesuai profil on/off | Default on bila profil valid; off = katalog umum |
| `CriteriaSummary` | Ruleset versi + dasar penyaringan | Selalu terlihat saat personal aktif (AC-27) |
| `FactualFilters` | Kategori, MI, Urutan | Tetap bekerja tanpa profil |
| `RiskLabelBadge` | Label sumber + skema + tanggal | "Label sumber", bukan penilaian Orca |
| `EvaluationStatus` | Peringatan edukatif / Tanpa peringatan / Belum terklasifikasi / Perlu pembaruan | "Tanpa peringatan" ≠ aman (AC-35) |
| `WarningModal` | "Mengapa peringatan ini?" | Dasar: label sumber vs batas ruleset; bukan suitability |
| `OutOfCriteriaAccordion` | Produk di luar kriteria | Transparan, bisa dibuka |
| `LoginCTA / AssessmentCTA` | Visitor / belum punya profil | Katalog umum tetap jalan (AC-02/05) |
| `FallbackBanner` | Ruleset belum siap | Personal dimatikan, tanpa hasil parsial (AC-22) |
| `ProductCard` | Seperti PB-24 + status evaluasi | Detail → PB-25 tidak diblokir (AC-34) |
| `SkeletonGrid`, `EmptyState` | Loading / kosong | Berbeda jelas |
| `ComplianceFooter` | Disclaimer | Selalu tampil |

---

## 5. Interactive States

| State | Tampilan | Perilaku |
|---|---|---|
| **Default – Visitor** | Panel "Masuk untuk menyaring sesuai profil" | Filter faktual tetap aktif |
| **Registered, tanpa profil** | "Selesaikan asesmen risiko dulu" | Personal off |
| **Logged-in, profil valid** | Profil + toggle on + ringkasan kriteria | Hasil dihitung server per request |
| **Belum Siap Berinvestasi** | Chip amber + catatan edukatif | Katalog **tidak** diblokir (AC-12) |
| **Alert: peringatan edukatif** | Kartu amber + [Mengapa?] | Tidak melarang; detail tetap bisa dibuka |
| **Tanpa peringatan** | Status netral abu + catatan | Tidak berarti sesuai |
| **Belum terklasifikasi** | "Label risiko belum bisa dibandingkan" | Tanpa tebakan (AC-18) |
| **Label kedaluwarsa** | "Label perlu pembaruan" | Tidak dipakai untuk peringatan (AC-19) |
| **Ruleset gagal/tidak siap** | Banner fallback | Katalog umum tetap tersedia |
| **Loading / Empty** | Skeleton / "Tidak ada produk dalam kriteria" + [Tampilkan semua] | — |
| **Disclaimer** | Footer + catatan kriteria | Selalu terlihat |

---

## 6. Copywriting (Bahasa Indonesia)

| Elemen | Teks |
|---|---|
| H1 | **Saring Katalog Sesuai Profil Risiko** |
| Sub | Persempit pilihan berdasarkan profil, tujuan, dan jangka waktumu. Ini alat belajar, bukan rekomendasi. |
| Visitor | Masuk untuk menyaring sesuai profil risikomu. Filter kategori dan MI tetap bisa dipakai. |
| Tanpa profil | Untuk menyaring sesuai profil, selesaikan asesmen risiko dulu. Katalog umum tetap bisa kamu jelajahi. |
| Profil | Kategori risiko · Tujuan · Horizon (dari asesmenmu) |
| Readiness | **Belum Siap Berinvestasi** — ini status terpisah dari profil risiko. Kamu tetap bisa membaca katalog; kami sarankan mulai dari panduan dana darurat. |
| Toggle | Saring sesuai profilku |
| Kriteria | Kriteria aktif · ruleset v1.2 · Produk diurutkan sesuai kategori yang relevan dengan horizonmu. Peringatan muncul jika label risiko dari sumber melewati batas pembanding profilmu. |
| Peringatan | **Peringatan edukatif:** label risiko produk dari sumber lebih tinggi dari batas pembanding untuk profil {kategori}. |
| Tanpa peringatan | Tidak ada peringatan dari aturan edukatif. Ini **bukan** jaminan produk sesuai untukmu. |
| Unclassified | Label risiko produk belum dapat dibandingkan, jadi kami tidak menilainya. |
| Stale | Label risiko perlu diperbarui — tidak dipakai untuk penilaian. |
| Modal | **Mengapa peringatan ini?** Label sumber ("Tinggi", skema FFS-Sim) dipetakan ke tingkat 5 dari 5 dan dibandingkan dengan batas profil Moderat (maks. tingkat 3). Ini perbandingan edukatif, bukan hasil suitability resmi, dan kamu tetap bebas melihat detail produk. |
| Di luar kriteria | Di luar kriteria saat ini (4) — ditampilkan agar kamu tahu apa yang tersaring. |
| Fallback | Aturan penyaringan belum siap. Kami menampilkan katalog umum agar kamu tetap bisa belajar. |
| Empty | **Belum ada produk dalam kriteria ini.** Matikan filter personal atau ubah kategori. |
| Disclaimer | Hasil ini bersifat edukatif dan terbatas pada informasi profilmu. Bukan nasihat investasi dan bukan asesmen resmi APERD. Kinerja masa lalu tidak menjamin kinerja masa depan. OrcaPedia tidak menghimpun dana dan bukan penjual efek. |

---

## 7. Rasional UX
1. **Pisahkan tiga konsep**: kategori risiko, kesiapan finansial, label risiko produk — tiga komponen berbeda agar tidak tercampur.
2. **Transparansi**: ruleset, kriteria, produk di luar kriteria, dan alasan peringatan semuanya bisa dibuka.
3. **Tidak menebak**: unclassified/stale ditampilkan apa adanya.
4. **Nada tenang**: amber, bahasa "peringatan edukatif", bukan "tidak cocok/bahaya".
5. **Privasi**: tidak ada jawaban/skor mentah di UI, URL, atau log.
6. **Ergonomi**: 8pt grid, sentuh ≥44px, keyboard, `tabular-nums`, kartu profil mobile yang bisa dilipat.
