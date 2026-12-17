# WF-09: Education Article Management

**PB:** PB-09 · **Referensi:** US-09, UF-09, DT-09, PRD v1.0 (§5.4, §7.8), Brand Guideline OrcaPedia
**Mockup pasangan:** `mo9_education-article-management.html`

---

## 1. User Goal

| Aktor | Tujuan |
|---|---|
| **Pengguna / Pengunjung** | Menemukan artikel reksa dana berdasarkan topik dan level, melihat mana yang ada di jalur belajarnya, lalu membaca dengan jelas apa yang boleh dan belum boleh diakses. |
| **Content Manager** | Membuat draft, mengajukan review, menerbitkan versi yang disetujui, membuat revisi tanpa mengganggu artikel yang sedang tayang, dan mengarsipkan. |
| **Reviewer** | Menyetujui atau menolak versi dengan rubrik editorial (tanpa klaim return pasti, bukan nasihat personal, sumber memadai). |

**Prinsip:** PB-09 memiliki konten dan workflow editorial, tetapi **tidak memutuskan hak akses**. Keputusan akses Level 1/2/3 berasal dari PB-11–PB-13 dan PB-12; kegagalan pengecekan akses berarti isi tidak ditampilkan (*fail-closed*).

---

## 2. Informasi Arsitektur (IA)

```
Education Center
├── Katalog Artikel (/education)
│   ├── Banner konteks (anonim | personalisasi tidak tersedia)
│   ├── Filter Topik (chip, hanya topik aktif)
│   ├── Filter Level (segmented: Semua | L1 | L2 | L3)
│   ├── Toggle "Hanya yang ada di jalur belajarku" (login + PB-08 tersedia)
│   └── Grid Kartu Artikel → Detail
├── Detail Artikel (/education/{slug})
│   ├── Header (level, topik, judul, metadata, versi tayang)
│   ├── Label sponsor (kondisional)
│   ├── Isi: Penuh | Preview | Login | Tidak terverifikasi
│   ├── Sumber dan referensi (kondisional)
│   └── Sidebar: Tentang artikel + Disclaimer
└── Editorial (/education/editorial)   [hanya Content Manager / Reviewer, RBAC PB-30]
    ├── Filter status (Semua | Draft | Dalam review | Disetujui | Ditolak | Tayang | Arsip)
    ├── Daftar artikel + aksi sesuai peran dan status
    ├── Modal: Editor draft | Tinjau (rubrik) | Riwayat versi | Konfirmasi arsip
    └── Panel Audit terbaru (ke PB-30)
```

**Mesin status versi:** `DRAFT → IN_REVIEW → APPROVED → PUBLISHED`; `IN_REVIEW → REJECTED → (revisi) DRAFT`; `PUBLISHED → (revisi) DRAFT v+1` sementara versi lama tetap tayang; `PUBLISHED → ARCHIVED`.

---

## 3. Layout ASCII

### 3.1 Katalog, Desktop (≥1024px, lebar maks 1200px)

```
┌───────────────────────────────────────────────────────────────────────────┐
│ [DATA SIMULASI] Skenario: [ v ]                                            │
├───────────────────────────────────────────────────────────────────────────┤
│ [Logo horizontal]    ▣ Education Center   ○ Editorial*          (Sari) Free │ sticky 64px
├───────────────────────────────────────────────────────────────────────────┤
│ ┌───────────────────────────────────────────────────────────────────────┐ │
│ │ Education Center                                      (sonar ripple)  │ │
│ │ Artikel reksa dana berbahasa sederhana, dari dasar sampai analisis.   │ │
│ └───────────────────────────────────────────────────────────────────────┘ │
│ ⓘ Banner konteks (kondisional)                                            │
│ (Semua topik 8)(Dasar 1)(Jenis 1)(FFS 1)(Risiko 2)(Kinerja 2)(Kesiapan 1) │
│ [Semua level|L1|L2|L3]   ☐ Hanya yang ada di jalur belajarku    8 artikel │
│ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐                        │
│ │[L1][Dasar]   │ │[L2][FFS][Jalur│ │[L3][Kinerja] │                        │
│ │ Judul        │ │ Judul        │ │ Judul        │                        │
│ │ Ringkasan…   │ │ Ringkasan…   │ │ Ringkasan…   │                        │
│ │ 🔓Gratis ±4mnt│ │ ⏲Kuota L2    │ │ 🔒Berbayar    │                        │
│ │ [Baca artikel]│ │ [Baca artikel]│ │ [Baca artikel]│                        │
│ └──────────────┘ └──────────────┘ └──────────────┘                        │
│ Catatan: level = pengelompokan, bukan hak akses. Bukan nasihat investasi. │
└───────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Detail Artikel, Desktop

```
┌───────────────────────────────────────────────────────────────────────────┐
│ ← Education Center                                                         │
│ ┌──────────────────────────────────────────────┐ ┌─────────────────────┐  │
│ │ [Level 2][Fund Fact Sheet]                   │ │ Tentang artikel ini │  │
│ │ Cara Membaca Fund Fact Sheet: NAB, AUM, …    │ │ Pemilik   Tim Edit. │  │
│ │ Oleh … · Terbit … · Diperbarui … · ±5 mnt · v1│ │ Reviewer  …         │  │
│ │ ┌ Label sponsor / Info kuota (kondisional) ┐ │ │ Status    [Tayang]  │  │
│ │ Paragraf isi (maks 68 karakter/baris)        │ ├─────────────────────┤  │
│ │ …                                            │ │ ▦ Disclaimer edukasi│  │
│ │ ┌ Gate: Preview | Login | Tidak terverifikasi┐│ │ (sticky)            │  │
│ │ Sumber dan referensi                         │ └─────────────────────┘  │
│ └──────────────────────────────────────────────┘                          │
└───────────────────────────────────────────────────────────────────────────┘
```

### 3.3 Editorial, Desktop

```
┌───────────────────────────────────────────────────────────────────────────┐
│ Editorial Artikel                                         [+ Artikel baru]│
│ ⓘ Masuk sebagai Content Manager. Izin diperiksa PB-30 di setiap aksi.      │
│ (Semua 13)(Draft 1)(Review 2)(Disetujui 1)(Ditolak 1)(Tayang 7)(Arsip 1)   │
│ ┌───────────────────────────────────────────────────────────────────────┐ │
│ │ [Dalam review][v1 masih tayang][Level 1]                              │ │
│ │ Mengenal RDPU, RDPT, Campuran, dan Saham                              │ │
│ │ Jenis Reksa Dana · Versi 2 · Pemilik … · Reviewer …                   │ │
│ │ [Riwayat]                          (Reviewer: [Tinjau])               │ │
│ ├───────────────────────────────────────────────────────────────────────┤ │
│ │ [Disetujui] … Apa Itu Unit Penyertaan…        [Terbitkan] [Riwayat]   │ │
│ └───────────────────────────────────────────────────────────────────────┘ │
│ Audit terbaru (ke PB-30): 09:41 · Diajukan review · a10 · oleh …          │
└───────────────────────────────────────────────────────────────────────────┘
```

### 3.4 Mobile (<768px, referensi 375px)

```
┌─────────────────────────────┐        ┌─────────────────────────────┐
│ [Logo horiz.]  [Education ▣]│        │ ← Education Center          │
│ Education Center            │        │ [L3][Kinerja]               │
│ Artikel reksa dana …        │        │ Judul (28px, 24 kar/baris)  │
│ ⓘ Banner                    │        │ Meta (wrap, 14px)           │
│ (Topik)(Topik)(Topik)→ scroll        │ Paragraf 16px/1.7           │
│ [Semua|L1|L2|L3]            │        │ ┌ Gate preview ──────────┐  │
│ ☐ Jalur belajarku   8 artikel        │ │ [Beli materi ini]      │  │
│ ┌ Kartu 1 kolom ─────────┐  │        │ │ [Lihat paket Premium]  │  │
│ │ …            [Baca]    │  │        │ └────────────────────────┘  │
│ └────────────────────────┘  │        │ ▦ Disclaimer (di bawah)     │
└─────────────────────────────┘        └─────────────────────────────┘
```

Pada mobile: kartu 1 kolom, filter topik bisa digulir horizontal, sidebar detail turun ke bawah isi, modal editorial penuh lebar, tombol aksi membungkus (*wrap*), target sentuh ≥40px.

---

## 4. Daftar Komponen UI

| # | Komponen | Perilaku | Sumber data / AC |
|---|---|---|---|
| C1 | Header + **Horizontal Main Logo** | Sticky, tab Education Center; tab Editorial hanya untuk peran staf | PB-03, PB-30 |
| C2 | Hero katalog | Judul + deskripsi, sonar ripple 6–8% | – |
| C3 | Banner konteks | Anonim: ajakan masuk. PB-08 gagal: peringatan Amber. | AC-06, AC-31 |
| C4 | Chip filter topik | Hanya topik aktif; menampilkan jumlah; `aria-pressed` | AC-02, AC-03, AC-24 |
| C5 | Segmented filter level | L1/L2/L3 sebagai pengelompokan, bukan hak akses | AC-04 |
| C6 | Toggle relevansi jalur | Hanya login + PB-08 tersedia; tidak mengarang label | AC-05, AC-06 |
| C7 | **Kartu artikel** | Level, topik, badge jalur, badge sponsor, ringkasan, label akses, estimasi baca, tanggal pembaruan | AC-01, AC-15 |
| C8 | Empty state | Ikon + pesan + "Atur ulang filter" | AC-03 |
| C9 | Header detail + metadata | Pemilik, tanggal terbit/pembaruan, waktu baca, versi tayang | AC-08, AC-15 |
| C10 | Label sponsor | Kotak Amber dengan ref. disclosure | AC-25, BR-50 |
| C11 | Info kuota Level 2 | Teks informasi, angka dari PB-12 | AC-11 |
| C12 | Body artikel | Dirender sebagai teks ter-escape (sanitasi) | AC-28 |
| C13 | **Gate akses** | Preview (L3) · Login (anonim) · Tidak terverifikasi (fail-closed) | AC-13, AC-14, AC-32 |
| C14 | Sumber dan referensi | Daftar bernomor, tautan eksternal `noopener` | AC-16 |
| C15 | Sidebar "Tentang artikel" + Disclaimer | Pemilik, reviewer, status; disclaimer selalu terlihat | AC-27, BR-51 |
| C16 | Daftar editorial | Kartu per artikel: status, versi, "vN masih tayang", catatan reviewer, aksi kontekstual | AC-17–23 |
| C17 | Modal editor | Judul, ringkasan, topik (nonaktif disabled), level, isi, sumber, sponsor + ref. disclosure | AC-18, AC-24, AC-25 |
| C18 | Modal tinjau | 3 rubrik wajib dicentang untuk Setujui; catatan wajib untuk Tolak | AC-20, AC-26 |
| C19 | Modal riwayat versi | Urutan versi + status; tidak ada hapus fisik | AC-22, AC-23 |
| C20 | Panel audit | Event tersanitasi, tanpa isi artikel | AC-29 |
| C21 | Toast | Umpan balik aksi dan event ke PB-14 | AC-30 |

**Token visual:** Navy `#0F172A` · Teal `#0D9488` · Aqua `#80CBC4` · Amber `#F59E0B` · Off-White `#F9FAFB` · Border `#E2E8F0` · Plus Jakarta Sans (judul) · Inter (isi, `tabular-nums` untuk angka) · grid 8pt.

**Warna status editorial:** Draft (netral) · Dalam review (Amber) · Disetujui (Aqua) · Ditolak (outline Amber, bukan merah) · Tayang (Teal solid) · Digantikan/Arsip (abu).

**Logo:** memakai aset yang sama dengan PB-08, yaitu **Horizontal Main Logo** full color dari `LOGO_ORCA_OPT.jpeg` (latar transparan, bentuk dan proporsi tidak diubah) di atas latar putih, tinggi 32px (lebar ±160px, di atas minimum 120px). Favicon memakai brandmark. Ruang bebas ≥1X di sekeliling logo.

---

## 5. Interactive States

### 5.1 Default (skenario 1: Pengguna Free, login)
Katalog 8 artikel tayang; badge "Ada di jalur belajarmu" pada artikel yang terhubung ke learning unit PB-08; level 1 berlabel "Gratis", level 2 "Kuota Level 2", level 3 "Berbayar · ada preview".

### 5.2 Logged-in vs belum login

| Kondisi | Katalog | Detail |
|---|---|---|
| **Anonim** (skenario 2) | Banner ajakan masuk, tanpa badge jalur, tanpa toggle relevansi | L1 terbaca penuh. L2/L3 hanya paragraf pembuka + gate **Masuk** |
| **Free login** | Badge jalur + toggle relevansi | L1 penuh; L2 penuh dengan info kuota; L3 preview + gate beli |
| **Premium** (skenario 5) | Label "Unlimited" / "Termasuk Premium" | L2 dan L3 terbaca penuh, tanpa info kuota |
| **Content Manager / Reviewer** (skenario 6–7) | Tab **Editorial** muncul; halaman langsung ke Editorial | Dapat membuka tampilan pembaca juga |

> Kebijakan anonim untuk Level 1 masih keputusan PO (US-09 §9.2 #3). Mockup mengasumsikan L1 terbuka bagi anonim.

### 5.3 Alert / Disclaimer

| Kondisi | Tampilan | AC |
|---|---|---|
| PB-08 tidak tersedia (skenario 3) | Banner Amber: katalog umum tetap tampil, tanpa label jalur | AC-31 |
| Akses tidak terverifikasi (skenario 4) | Panel Amber di detail L2/L3, **tanpa isi artikel**, tombol "Coba lagi". L1 tetap terbuka | AC-32 |
| Preview Level 3 | Hanya paragraf pertama; isi penuh **tidak ada di DOM** | AC-14 |
| Materi sponsor | Kotak Amber "Materi sponsor" + ref. disclosure di atas isi dan badge di kartu | AC-25 |
| Artikel tidak tayang | Halaman "Artikel tidak tersedia" | AC-09 |
| Disclaimer edukasi | Sidebar detail dan catatan di katalog, selalu tampil | AC-27 |
| Klaim return pasti terdeteksi | Simpan/ajukan ditolak dengan pesan BR-51 (pemeriksaan awal; reviewer tetap wajib memeriksa) | AC-26 |

### 5.4 Alur editorial dan aturan UI

| Aksi | Peran | Syarat | Hasil |
|---|---|---|---|
| Artikel baru / Simpan draft | CM | Judul, ringkasan, topik aktif | Status Draft, tidak tampil di katalog |
| Ajukan review | CM | Tanpa klaim terlarang; sponsor punya disclosure; sumber ada bila data eksternal | `IN_REVIEW`, reviewer dan waktu dicatat |
| Setujui | Reviewer | 3 rubrik dicentang | `APPROVED` |
| Tolak | Reviewer | Catatan wajib | `REJECTED` + catatan tampil di kartu |
| Terbitkan | CM | Status `APPROVED`; disclosure valid | `PUBLISHED`; versi lama menjadi digantikan |
| Buat revisi | CM | Status Tayang atau Ditolak | Draft v+1; **versi tayang tetap dibaca pengguna** |
| Arsipkan | CM | Konfirmasi | Hilang dari katalog; riwayat tetap ada |

Setiap aksi menambah baris pada panel Audit dan toast konfirmasi.

### 5.5 Loading dan fokus
Skeleton ±500ms saat berganti skenario; cincin fokus Teal 2px; `Esc` menutup modal; `prefers-reduced-motion` dihormati.

---

## 6. Copywriting (Bahasa Indonesia)

| Elemen | Teks |
|---|---|
| H1 katalog | Education Center |
| Deskripsi | Artikel reksa dana berbahasa sederhana, dari dasar sampai analisis. Pilih topik dan levelmu, lalu baca dengan ritmemu sendiri. |
| Banner anonim | Kamu melihat katalog umum. **Masuk** untuk melihat artikel yang relevan dengan jalurmu dan memakai kuota Level 2. Materi Level 1 gratis. |
| Banner PB-08 gagal | **Rekomendasi jalur belajar belum tersedia.** Katalog umum tetap bisa kamu jelajahi berdasarkan topik dan level. |
| Empty state | Belum ada artikel untuk filter ini. Coba pilih topik atau level lain. |
| Badge jalur | Ada di jalur belajarmu |
| Label akses | Gratis · Kuota Level 2 · Unlimited · Berbayar · ada preview · Termasuk Premium |
| Catatan level | Label level hanyalah pengelompokan materi dan bukan pemberian hak akses. Hak akses diperiksa saat artikel dibuka. |
| Info kuota | Artikel ini memakai **1 unit kuota Level 2** (tersisa 1 dari 3 pada periode ini). |
| Gate preview | Lanjutan artikel ini berbayar. Kamu membaca preview. Isi lengkap Level 3 tersedia lewat pembelian satuan (rencana awal Rp5.000) atau paket Premium. Akses tetap diverifikasi di server. |
| Gate login | Masuk untuk melanjutkan membaca. Level 2 dan 3 memerlukan akun agar kuota dan progresmu tersimpan. Level 1 selalu gratis. |
| Gate tidak terverifikasi | Status aksesmu belum dapat diverifikasi. Demi keamanan, isi artikel tidak ditampilkan sampai hak akses terkonfirmasi. Ini bukan kesalahan darimu. |
| Label sponsor | **Materi sponsor.** Artikel ini didukung oleh {sponsor}. Sponsor tidak memengaruhi isi edukasi, kriteria, maupun urutan perbandingan produk. |
| Disclaimer | Artikel ini bersifat edukatif, bukan nasihat investasi atau rekomendasi beli/jual. Kinerja masa lalu tidak menjamin kinerja masa depan. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. |
| Toast PB-14 | Event "artikel dibuka" dikirim ke PB-14 (bukan penanda selesai belajar). |
| Editorial: draft | Draft tersimpan. Belum tampil di katalog publik. |
| Editorial: revisi | Versi 2 dibuat sebagai Draft. Versi yang tayang tidak berubah. |
| Editorial: arsip | Artikel tidak akan tampil di katalog. Metadata, versi, reviewer, dan audit tetap tersimpan. |
| Tolak klaim | Teks mengandung klaim yang menyiratkan keuntungan pasti (BR-51). Ubah menjadi deskripsi edukatif. |

**Nada:** membumi, menenangkan, bebas jargon, transparan soal risiko. Tidak memakai "pasti untung", "terbaik", atau ajakan beli. Peringatan memakai Amber, bukan merah.

---

## 7. Data Simulasi di Mockup

| Item | Isi | Catatan |
|---|---|---|
| Artikel tayang | 8 artikel (3×L1, 3×L2, 2×L3) pada 6 topik aktif | Topik "Reksa Dana Syariah" sengaja **nonaktif** untuk menguji AC-24 |
| Artikel editorial | Draft, Dalam review, Disetujui, Ditolak (klaim return pasti), Arsip, serta satu artikel dengan **v1 tayang + v2 dalam review** | Menguji AC-22 |
| Artikel sponsor | 1 artikel L2 dengan `DSC-2026-004` | Sponsor "Mitra Edukasi (simulasi)" |
| Angka dalam isi | NAB per unit Rp1.250, drawdown 18% | Hanya ilustrasi, berlabel simulasi |
| Nama produk / ranking | **Tidak ada** | Katalog produk bukan lingkup PB-09 |
| Kuota Level 2 | 3 unit, tersisa 1 | Diputuskan "PB-12" (mock), tidak dihitung di UI |

---

## 8. Checklist Kepatuhan Desain

- [x] Hanya versi `PUBLISHED` aktif yang tampil; draft dan arsip tidak bocor (AC-01, AC-09)
- [x] Isi L2/L3 tidak dikirim bila akses belum terverifikasi; preview tidak memuat body penuh (AC-14, AC-32)
- [x] Level hanya pengelompokan, bukan hak akses (AC-04)
- [x] Fallback tanpa mengarang label "sesuai profil" (AC-06, AC-31)
- [x] Revisi tidak menimpa versi tayang (AC-22)
- [x] Sponsor wajib disclosure dan berlabel (AC-25, BR-50)
- [x] Rubrik tolak klaim return pasti (AC-26, BR-51)
- [x] Konten ter-escape; tautan eksternal `noopener` (AC-28)
- [x] Audit hanya metadata, tanpa isi artikel (AC-29)
- [x] Pembukaan artikel tidak menandai selesai (AC-30)
- [x] Logo konsisten dengan PB-08, kontras AA, fokus terlihat, responsif

## 9. Keputusan Terbuka (US-09 §9.2)

Taksonomi topik final, aturan sorting (mockup: urutan kurasi), keyword search (di luar MVP), akses anonim L1, field preview L3 (mockup: paragraf pertama), editor Markdown vs rich text, kewajiban owner ≠ reviewer, redaksi disclaimer, kebijakan retensi versi, serta kontrak event ke PB-14.
