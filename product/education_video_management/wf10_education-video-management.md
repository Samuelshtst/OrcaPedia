# WF-10: Education Video Management

**PB:** PB-10 · **Referensi:** US-10, UF-10, DT-10, PRD v1.0 (§5.4, §7.8), Brand Guideline OrcaPedia
**Mockup pasangan:** `mo10_education-video-management.html`
**Hubungan:** melengkapi PB-09 (artikel). Taksonomi topik memakai master `education_topics` yang sama.

---

## 1. User Goal

| Aktor | Tujuan |
|---|---|
| **Pengguna / Pengunjung** | Menemukan video reksa dana per topik dan level, menonton tanpa menunggu unduhan penuh, melanjutkan dari posisi terakhir atau mengulang dari awal, dan paham apa yang boleh ditonton. |
| **Content Manager** | Membuat draft, mengunggah aset, memantau pemrosesan media, mengajukan review, menerbitkan, merevisi tanpa mengganggu video yang tayang, dan mengarsipkan. |
| **Reviewer** | Menyetujui atau menolak versi dengan rubrik (tanpa klaim return pasti, hak penggunaan musik/footage jelas, subtitle akurat). |

**Prinsip:** PB-10 memiliki konten, aset, dan workflow editorial video. PB-10 **tidak** memutuskan hak akses (PB-11–PB-13/PB-12), **tidak** menyimpan resume position atau completion (PB-14), dan **tidak** membocorkan stream penuh ketika akses belum terverifikasi (*fail-closed*).

---

## 2. Informasi Arsitektur (IA)

```
Video Edukasi
├── Katalog Video (/video)
│   ├── Banner konteks (anonim | provider terganggu)
│   ├── Filter Topik (chip, hanya topik aktif dari PB-09)
│   ├── Filter Level (segmented: Semua | L1 | L2 | L3)
│   ├── Toggle "Hanya dari jalur belajarku" (login)
│   └── Grid Kartu Video (thumbnail 16:9, durasi, CC) → Detail
├── Detail + Pemutar (/video/{slug})
│   ├── Pemutar (poster | player | overlay: resume / login / tidak terverifikasi / provider gagal / preview selesai)
│   ├── Metadata + label sponsor + info kuota / preview
│   ├── Transkrip (jika ada)
│   ├── Aktivitas pemutaran (event ke PB-14)
│   └── Sidebar: Tentang video + Disclaimer
└── Editorial (/video/editorial)   [Content Manager / Reviewer, RBAC PB-30]
    ├── Filter status
    ├── Daftar video: status editorial + status aset + aksi kontekstual
    ├── Modal: Editor metadata | Tinjau (rubrik) | Riwayat | Konfirmasi arsip
    └── Panel Audit terbaru (ke PB-30)
```

**Dua sumbu status pada editorial** (inti PB-10 yang tidak ada di PB-09):

| Sumbu | Nilai |
|---|---|
| Versi editorial | `DRAFT → IN_REVIEW → APPROVED → PUBLISHED`; `REJECTED`; `SUPERSEDED`; `ARCHIVED` |
| Aset media | `PENDING → PROCESSING → READY` atau `FAILED` (proses ulang) |

Aturan: ajukan review hanya bila aset `READY` dan durasi ada; terbitkan hanya bila `APPROVED` **dan** aset `READY`.

---

## 3. Layout ASCII

### 3.1 Katalog, Desktop (≥1024px, lebar maks 1200px)

```
┌───────────────────────────────────────────────────────────────────────────┐
│ [DATA SIMULASI] Skenario: [ v ]                                            │
├───────────────────────────────────────────────────────────────────────────┤
│ [Logo horizontal]   ▣ Video Edukasi   ○ Editorial*             (Sari) Free│
├───────────────────────────────────────────────────────────────────────────┤
│ ┌───────────────────────────────────────────────────────────────────────┐ │
│ │ Video Edukasi                                       (sonar ripple)    │ │
│ │ Belajar reksa dana lewat video singkat, 3 sampai 7 menit.             │ │
│ └───────────────────────────────────────────────────────────────────────┘ │
│ (Semua topik 8)(Dasar)(Jenis)(FFS)(Risiko)(Kinerja)(Kesiapan)             │
│ [Semua level|L1|L2|L3]  ☐ Hanya dari jalur belajarku           8 video    │
│ ┌────────────────┐ ┌────────────────┐ ┌────────────────┐                  │
│ │ ░░ thumbnail ░ │ │ ░░ ▶ 5:12 ░░░░ │ │ ░░░░░░░ 7:00 ░ │                  │
│ │[L1][Dasar]     │ │[L2][FFS][Jalur]│ │[L3][Kinerja]   │                  │
│ │ Judul          │ │ Judul          │ │ Judul          │                  │
│ │ Ringkasan…     │ │ Ringkasan…     │ │ Ringkasan…     │                  │
│ │ 🔓Gratis  CC … │ │ ⏲Kuota L2  CC… │ │ 🔒Berbayar …   │                  │
│ └────────────────┘ └────────────────┘ └────────────────┘                  │
└───────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Detail + Pemutar, Desktop

```
┌───────────────────────────────────────────────────────────────────────────┐
│ ← Video Edukasi                                                            │
│ ┌──────────────────────────────────────────────┐ ┌─────────────────────┐  │
│ │ ┌──────────────────────────────────────────┐ │ │ Tentang video ini   │  │
│ │ │              16:9 stage                  │ │ │ Durasi    5:12      │  │
│ │ │     (poster / overlay / caption CC)      │ │ │ Subtitle  Indonesia │  │
│ │ ├──────────────────────────────────────────┤ │ │ Pemilik / Reviewer  │  │
│ │ │ ▶ 0:00/5:12 ━━━━━━○━━━━━━━━  [CC] [1×]   │ │ │ Sumber              │  │
│ │ └──────────────────────────────────────────┘ │ ├─────────────────────┤  │
│ │ [L2][FFS] 🔓/⏲/🔒 label akses                │ │ ▦ Disclaimer edukasi│  │
│ │ Judul                                        │ │ (sticky)            │  │
│ │ Oleh … · Terbit … · Diperbarui … · v1        │ └─────────────────────┘  │
│ │ [Info kuota L2 | Preview | Label sponsor]    │                          │
│ │ Ringkasan                                    │                          │
│ │ Transkrip (waktu + teks)                     │                          │
│ │ ▸ Aktivitas pemutaran (event ke PB-14)       │                          │
│ └──────────────────────────────────────────────┘                          │
└───────────────────────────────────────────────────────────────────────────┘
```

### 3.3 Editorial, Desktop

```
┌───────────────────────────────────────────────────────────────────────────┐
│ Editorial Video                                            [+ Video baru] │
│ ⓘ Masuk sebagai Content Manager. Izin diperiksa PB-30 di setiap aksi.      │
│ (Semua 15)(Draft 2)(Review 2)(Disetujui 2)(Ditolak 1)(Tayang 7)(Arsip 1)  │
│ ┌───────────────────────────────────────────────────────────────────────┐ │
│ │ [Disetujui][⟳ Memproses media 35%][Level 2]                           │ │
│ │ Mengenal Top Holdings dan Alokasi Aset                                │ │
│ │ Fund Fact Sheet · Versi 1 · Durasi 5:01 · Subtitle: belum · Reviewer … │ │
│ │ ▓▓▓▓▓░░░░░░░░░░                                                       │ │
│ │ ⚠ Belum bisa diterbitkan: aset media belum siap.                      │ │
│ │ [Terbitkan (nonaktif secara visual)] [Riwayat]                         │ │
│ └───────────────────────────────────────────────────────────────────────┘ │
│ Audit terbaru (ke PB-30): 09:41 · Pemrosesan aset selesai · v12 · sistem   │
└───────────────────────────────────────────────────────────────────────────┘
```

### 3.4 Mobile (<768px, referensi 375px)

```
┌─────────────────────────────┐        ┌─────────────────────────────┐
│ [Logo horiz.]  [Video ▣]    │        │ ← Video Edukasi             │
│ Video Edukasi               │        │ ┌─────────────────────────┐ │
│ Belajar lewat video singkat │        │ │ 16:9 pemutar            │ │
│ (Topik)(Topik)(Topik)→ scroll        │ ├─────────────────────────┤ │
│ [Semua|L1|L2|L3]            │        │ │ ▶ 0:00/5:12 ━○━ CC 1×   │ │
│ ☐ Jalur belajarku  8 video  │        │ └─────────────────────────┘ │
│ ┌ Kartu 1 kolom ─────────┐  │        │ [L2][FFS]  ⏲ Kuota L2       │
│ │ thumbnail 16:9         │  │        │ Judul (26px)                │
│ │ [L1][Dasar] Judul      │  │        │ Meta, info kuota, ringkasan │
│ └────────────────────────┘  │        │ Transkrip                   │
└─────────────────────────────┘        │ ▦ Disclaimer (di bawah)     │
                                       └─────────────────────────────┘
```

Mobile: kartu 1 kolom, filter topik bisa digulir, pemutar selebar layar dengan kontrol tetap terlihat, sidebar turun ke bawah, modal editorial penuh lebar, target sentuh ≥36px.

---

## 4. Daftar Komponen UI

| # | Komponen | Perilaku | AC |
|---|---|---|---|
| C1 | Header + **Horizontal Main Logo** | Sticky 64px, tab Video Edukasi, tab Editorial hanya untuk staf | PB-03/PB-30 |
| C2 | Hero katalog | Judul, deskripsi, sonar ripple | – |
| C3 | Banner konteks | Anonim: ajakan masuk. Provider gangguan: peringatan Amber | AC-34 |
| C4 | Chip filter topik | Hanya topik aktif; jumlah; `aria-pressed` | AC-02, AC-03 |
| C5 | Segmented filter level | Level = pengelompokan, bukan hak akses | AC-04 |
| C6 | Toggle jalur belajar | Hanya bila login; katalog umum tidak bergantung profil | AC-05, AC-06 |
| C7 | **Kartu video** | Thumbnail 16:9, tombol putar, durasi, badge level/topik/jalur/sponsor, ikon CC bila subtitle ada, label akses | AC-01, AC-17, AC-18 |
| C8 | Empty state | Pesan + "Atur ulang filter" | AC-03 |
| C9 | **Pemutar** | Putar/jeda, seek, waktu, kecepatan 1×/1.25×/1.5×, tombol CC (hanya jika subtitle ada), klik stage untuk putar/jeda | AC-09, AC-17 |
| C10 | Overlay Lanjutkan | "Lanjutkan dari m:ss" atau "Mulai dari awal" | AC-21 |
| C11 | Indikator buffering | Spinner di stage saat memulai | AC-35 |
| C12 | Overlay gate | Masuk · Akses tidak terverifikasi · Provider gagal · Preview selesai | AC-15, AC-32, AC-34 |
| C13 | Caption (CC) | Teks sinkron di dasar stage | AC-17 |
| C14 | Info kuota / Preview / Sponsor | Kotak informasi di atas ringkasan | AC-13, AC-14, AC-31 |
| C15 | Transkrip | Daftar waktu + teks; pesan bila tidak tersedia | AC-17 |
| C16 | Aktivitas pemutaran | Daftar event `VIDEO_STARTED`, `VIDEO_PROGRESS`, `VIDEO_PLAYBACK_ENDED` | AC-19, AC-20 |
| C17 | Sidebar + Disclaimer | Durasi, subtitle, pemilik, reviewer, sumber; disclaimer selalu tampil | AC-18, BR-51 |
| C18 | **Kartu editorial** | Pil status versi, pil **status aset** (+ progres %), catatan reviewer, peringatan blokir publikasi | AC-23, AC-27 |
| C19 | Modal editor | Judul, ringkasan, topik (nonaktif disabled), level, subtitle, sumber/hak penggunaan, sponsor + disclosure | AC-25, AC-30, AC-31 |
| C20 | Modal tinjau | 4 rubrik wajib untuk Setujui; catatan wajib untuk Tolak | AC-26, AC-32 |
| C21 | Modal riwayat + Panel audit | Versi tidak dihapus fisik; audit tanpa token/signed URL | AC-29, AC-33 |
| C22 | Toast | Umpan balik aksi | – |

**Token visual:** Navy `#0F172A` · Teal `#0D9488` · Aqua `#80CBC4` · Amber `#F59E0B` · Off-White `#F9FAFB` · Border `#E2E8F0` · Plus Jakarta Sans (judul) · Inter (isi, `tabular-nums` untuk waktu dan angka) · grid 8pt.

**Thumbnail:** gradien palet resmi per level (L1 Teal→Aqua, L2 Navy→Teal, L3 Navy→Slate) dengan lingkaran konsentris sonar. Tidak memakai foto stok, tumpukan uang, atau metafora kekayaan instan.

**Logo:** aset yang sama dengan PB-08 dan PB-09, yaitu Horizontal Main Logo full color dari `LOGO_ORCA_OPT.jpeg` (latar transparan, bentuk tidak diubah) di header putih, tinggi 32px. Favicon memakai brandmark.

---

## 5. Interactive States

### 5.1 Default (skenario 1: Pengguna Free, login)
8 video tayang. L1 berlabel "Gratis", L2 "Kuota Level 2", L3 "Berbayar · ada preview". Video "Membaca Fund Fact Sheet" memiliki posisi terakhir 2:08 sehingga overlay **Lanjutkan** muncul.

### 5.2 Logged-in vs belum login

| Kondisi | Katalog | Detail / Pemutar |
|---|---|---|
| **Anonim** (2) | Banner ajakan masuk; tanpa badge jalur | L1 dapat diputar. L2/L3 hanya poster + overlay **Masuk** |
| **Free login** (1) | Badge "Di jalur belajarmu" + toggle | L1 penuh; L2 penuh dengan info kuota; L3 **preview 45 detik** lalu overlay beli |
| **Premium** (5) | Label "Unlimited" / "Termasuk Premium" | L2 dan L3 penuh, tanpa info kuota |
| **Content Manager / Reviewer** (6–7) | Tab Editorial muncul, halaman awal ke Editorial | Dapat membuka tampilan pembaca |

> Kebijakan anonim Level 1 masih keputusan PO. Mockup mengasumsikan terbuka.

### 5.3 Alert / Disclaimer

| Kondisi | Tampilan | AC |
|---|---|---|
| Akses tidak terverifikasi (3) | Overlay Amber di stage, **tanpa kontrol pemutar dan tanpa stream**, tombol "Coba lagi". L1 tetap bisa diputar | AC-34 |
| Provider streaming gangguan (4) | Overlay "Video belum bisa diputar. Hak aksesmu tidak berubah." Tidak ada URL fallback tak terlindungi | AC-34 |
| Preview Level 3 | Pemutar dibatasi 45 detik; seek tidak bisa melewati batas; di akhir muncul overlay beli | AC-15 |
| Subtitle tidak ada | Tombol CC **tidak ditampilkan**; transkrip diganti pesan "belum tersedia" | AC-17 |
| Video tidak tayang / aset belum siap | Halaman "Video tidak tersedia" | AC-08 |
| Materi sponsor | Kotak Amber + ref. disclosure, badge di kartu | AC-31, BR-50 |
| Disclaimer edukasi | Sidebar detail dan catatan di katalog, selalu terlihat | AC-32 |

### 5.4 Pemutar: alur kejadian

```
Buka detail ─► keputusan akses ─► (full | preview) ─► poster + [resume?]
Klik putar ─► buffering ±0,7 dtk ─► VIDEO_STARTED ─► putar
Tiap ±30 dtk ─► VIDEO_PROGRESS
Selesai / batas preview ─► VIDEO_PLAYBACK_ENDED ─► (preview) overlay beli
```
Catatan prototipe: waktu berjalan dipercepat 6× untuk demo. Tidak ada file video nyata dan tidak ada token nyata; di produksi, token sementara diterbitkan backend setelah verifikasi akses dan tidak masuk audit.

### 5.5 Alur editorial dan aturan UI

| Aksi | Peran | Syarat | Hasil |
|---|---|---|---|
| Video baru / Simpan draft | CM | Judul, ringkasan, topik aktif, tanpa klaim terlarang | Draft + aset `PENDING` |
| Unggah aset / Proses ulang | CM | Aset `PENDING` atau `FAILED` | `PROCESSING` (progres naik otomatis), lalu `READY` lewat callback tervalidasi |
| Ajukan review | CM | Aset `READY`, durasi ada, sumber bila materi eksternal, disclosure bila sponsor | `IN_REVIEW` |
| Setujui | Reviewer | 4 rubrik dicentang | `APPROVED` |
| Tolak | Reviewer | Catatan wajib | `REJECTED` + catatan tampil |
| Terbitkan | CM | `APPROVED` **dan** aset `READY`; disclosure valid | `PUBLISHED`; versi lama `SUPERSEDED` |
| Buat revisi | CM | Tayang atau Ditolak | Draft v+1; **versi tayang tetap dapat ditonton** |
| Arsipkan | CM | Konfirmasi | Hilang dari katalog; riwayat tetap |

### 5.6 Loading dan aksesibilitas
Skeleton ±500ms saat berganti skenario; cincin fokus Teal 2px; `Esc` menutup modal; kontrol pemutar berlabel ARIA; `prefers-reduced-motion` dihormati.

---

## 6. Copywriting (Bahasa Indonesia)

| Elemen | Teks |
|---|---|
| H1 katalog | Video Edukasi |
| Deskripsi | Belajar reksa dana lewat video singkat, 3 sampai 7 menit. Lanjutkan dari posisi terakhir atau ulangi kapan pun kamu perlu. |
| Banner anonim | Kamu melihat katalog umum. **Masuk** agar posisi tontonan dan kuota Level 2 tersimpan. Video Level 1 gratis. |
| Banner provider | **Pemutaran video sedang terganggu.** Katalog tetap bisa dijelajahi. Coba putar lagi beberapa saat lagi. |
| Empty state | Belum ada video untuk filter ini. Coba pilih topik atau level lain. |
| Catatan level | Label level hanyalah pengelompokan materi, bukan pemberian hak akses. Hak akses diperiksa saat video diputar. |
| Overlay resume | Lanjutkan tontonanmu? Terakhir berhenti di 2:08. · [Lanjutkan dari 2:08] [Mulai dari awal] |
| Overlay login | Masuk untuk menonton. Video Level 2 dan 3 memerlukan akun agar kuota dan posisi tontonanmu tersimpan. Level 1 selalu gratis. |
| Overlay tidak terverifikasi | Akses belum dapat diverifikasi. Demi keamanan, video tidak diputar sampai hak aksesmu terkonfirmasi. Ini bukan kesalahan darimu. |
| Overlay provider | Video belum bisa diputar. Layanan pemutaran sedang terganggu. Hak aksesmu tidak berubah. Coba lagi sebentar lagi. |
| Info preview | Kamu menonton **preview 45 detik**. Video lengkap tersedia lewat pembelian satuan atau paket Premium. |
| Preview selesai | Preview selesai. Lanjutkan menonton lewat pembelian satuan (rencana awal Rp5.000) atau paket Premium. Akses diverifikasi di server. |
| Info kuota | Video ini memakai **1 unit kuota Level 2** (tersisa 1 dari 3). Bila artikel pendamping berada dalam satu learning unit, unit tidak dihitung dua kali. |
| Tanpa subtitle | Subtitle dan transkrip belum tersedia untuk video ini. |
| Label sponsor | **Materi sponsor.** Video ini didukung oleh {sponsor}. Sponsor tidak memengaruhi isi edukasi maupun urutan katalog. |
| Aktivitas pemutaran | PB-10 hanya mengirim event. Status selesai dan posisi terakhir dimiliki PB-14. |
| Disclaimer | Video ini bersifat edukatif, bukan nasihat investasi atau rekomendasi beli/jual. Kinerja masa lalu tidak menjamin kinerja masa depan. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. |
| Editorial: blokir | Belum bisa diterbitkan: aset media belum siap. |
| Editorial: aset dikirim | Aset dikirim ke provider. Status diperbarui lewat callback tervalidasi. |
| Editorial: revisi | Versi 2 dibuat sebagai Draft. Versi yang tayang tidak berubah. |
| Editorial: arsip | Video tidak akan tampil di katalog. Metadata, versi, referensi aset, dan audit tetap tersimpan. |

**Nada:** membumi, menenangkan, bebas jargon, transparan soal risiko. Tidak memakai "pasti untung", "paling cuan", atau ajakan beli. Peringatan memakai Amber, bukan merah.

---

## 7. Data Simulasi di Mockup

| Item | Isi | Catatan |
|---|---|---|
| Video tayang | 8 video (3×L1, 3×L2, 2×L3), durasi 3:35 sampai 7:00 | Judul edukatif, tanpa nama produk |
| Editorial | Draft (aset menunggu), Draft (aset gagal), Dalam review, Disetujui (aset siap), Disetujui (aset **memproses**), Ditolak (klaim return pasti), Arsip, dan 1 video dengan **v1 tayang + v2 dalam review** | Menguji AC-23, AC-27, AC-28 |
| Subtitle | 1 video tayang tanpa subtitle | Menguji AC-17 |
| Sponsor | 1 video L2, `DSC-2026-004` | "Mitra Edukasi (simulasi)" |
| Resume | 2:08 pada video FFS | Simulasi data PB-14 |
| Angka dalam konten | Hanya ilustrasi, berlabel simulasi | Tidak ada NAB/kinerja produk nyata |
| Pemutaran | Tidak ada berkas video nyata; waktu dipercepat 6× | Prototipe |

---

## 8. Checklist Kepatuhan Desain

- [x] Hanya versi `PUBLISHED` dengan aset `READY` yang tampil (AC-01, AC-08)
- [x] Stream penuh tidak tersedia saat akses belum terverifikasi atau provider gagal (AC-15, AC-34)
- [x] Preview Level 3 dibatasi dan tidak bisa di-seek melewati batas (AC-15)
- [x] Level hanya pengelompokan, bukan hak akses (AC-04)
- [x] Kontrol CC tidak muncul bila subtitle tidak ada (AC-17)
- [x] Resume/ulang tersedia; PB-10 tidak menyimpan posisi atau completion (AC-20, AC-21)
- [x] Event pemutaran tidak menandai selesai belajar (AC-19, AC-20)
- [x] Publikasi diblokir sampai aset `READY` dan versi `APPROVED` (AC-23, AC-27)
- [x] Revisi tidak menimpa versi tayang (AC-28)
- [x] Hak penggunaan materi eksternal dan disclosure sponsor wajib (AC-30, AC-31)
- [x] Rubrik tolak klaim return pasti (AC-32, BR-51)
- [x] Audit tanpa token/signed URL (AC-33)
- [x] Logo konsisten dengan PB-08/PB-09, kontras AA, fokus terlihat, responsif

## 9. Keputusan Terbuka (US-10 §9.2)

Vendor video hosting/CDN dan teknologi player (di luar lingkup desain), batas preview Level 3 (mockup: 45 detik), ambang completion video (milik PB-14), format subtitle yang didukung (mockup: `.vtt`), kebijakan akses anonim Level 1, kewajiban owner ≠ reviewer, kebijakan retensi aset, serta apakah video dan artikel dalam satu learning unit tampil berdampingan pada halaman yang sama.
