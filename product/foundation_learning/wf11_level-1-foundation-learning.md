# WF-11: Level 1 — Foundation Learning

**PB:** PB-11 · **Referensi:** US-11, UF-11, DT-11, PRD v1.0 (§5.4 A, BR-11), Brand Guideline OrcaPedia
**Mockup pasangan:** `mo11_level-1-foundation-learning.html`
**Hubungan:** PB-11 menyusun artikel (PB-09) dan video (PB-10) menjadi **learning unit kanonis** (`LU-xx`) yang juga dipakai PB-08, PB-12, PB-13, dan PB-14.

---

## 1. User Goal

| Aktor | Tujuan |
|---|---|
| **Pengguna / Pengunjung** | Membangun pemahaman dasar reksa dana secara **gratis, tanpa kuota, tanpa batas waktu**, dengan urutan belajar yang jelas, serta bebas mengulang. |
| **Content Manager** | Menyusun unit dari media yang sah (tayang, Level 1, tidak duplikat), mengatur urutan, mengajukan review, menerbitkan, dan merevisi tanpa mengganggu unit yang sedang tayang. |
| **Reviewer** | Memeriksa komposisi, urutan, dan kepatuhan unit sebelum tayang. |

**Pesan utama untuk pengguna:** *"Level 1 selalu gratis."* Layar tidak boleh memuat paywall, hitung mundur, penghitung kuota, atau dorongan berlangganan pada materi Level 1 (AC-03, AC-05, AC-21, AC-22).

**Batas lingkup:** PB-11 **tidak** menyimpan progres, posisi baca/tonton, atau completion (PB-14), tidak menghitung personalisasi (PB-08), dan tidak memeriksa langganan untuk Level 1.

---

## 2. Informasi Arsitektur (IA)

```
Foundation (Level 1)
├── Katalog Foundation (/foundation)
│   ├── Hero + 4 jaminan akses (Gratis · Tanpa kuota · Tanpa batas waktu · Boleh diulang)
│   ├── Banner konteks (anonim | langganan berakhir | PB-08 gagal | PB-14 gagal)
│   ├── Filter format (Semua | Artikel | Video | Artikel + Video) + toggle "jalur belajarku"
│   └── 6 Modul berurutan → Kartu Unit
│       A Mengenal Reksa Dana · B Jenis Reksa Dana · C Risiko dan Karakter
│       D Istilah Penting · E Mengenal Fund Fact Sheet · F Profil dan Kesiapan
├── Detail Unit (/foundation/{LU-xx})
│   ├── Header (modul, format, materi inti) + jaminan akses
│   ├── Tujuan pembelajaran
│   ├── Daftar media berurutan (akordeon artikel/video)
│   ├── Navigasi unit sebelumnya / berikutnya
│   └── Sidebar: Tentang unit + Disclaimer
└── Kurikulum (/foundation/editorial)   [Content Manager / Reviewer, RBAC PB-30]
    ├── Filter status
    ├── Daftar unit + aksi sesuai peran dan status
    ├── Modal: Susun unit (metadata + media + urutan) | Tinjau | Riwayat | Arsip
    └── Panel Audit terbaru (ke PB-30)
```

**Cakupan minimum kurikulum (AC-08)** dipetakan ke 12 unit pada 6 modul:

| Modul | Unit | Cakupan PRD |
|---|---|---|
| A | LU-01 Pengertian dan tujuan · LU-02 Mekanisme kerja · LU-03 Ekosistem MI/Kustodian/APERD | Pengertian, mekanisme, ekosistem |
| B | LU-04 RDPU · LU-05 RDPT · LU-06 RD Campuran dan RD Saham | Empat jenis reksa dana |
| C | LU-07 Risiko, likuiditas, horizon | Karakteristik dan risiko |
| D | LU-08 NAB, unit penyertaan, AUM, return | Istilah dasar |
| E | LU-09 Pengenalan FFS | FFS |
| F | LU-10 Profil risiko · LU-11 Alokasi aset edukatif · LU-12 Kesiapan finansial dan Belum Siap Berinvestasi | Profil, alokasi, kesiapan |

**Mesin status versi unit:** `DRAFT → IN_REVIEW → APPROVED → PUBLISHED`; `REJECTED`; `SUPERSEDED`; `ARCHIVED`. Maksimal **satu** versi `PUBLISHED` per unit; publikasi menggantikan versi lama secara atomik.

---

## 3. Layout ASCII

### 3.1 Katalog, Desktop (≥1024px, lebar maks 1200px)

```
┌───────────────────────────────────────────────────────────────────────────┐
│ [DATA SIMULASI] Skenario: [ v ]                                            │
├───────────────────────────────────────────────────────────────────────────┤
│ [Logo horizontal]   ▣ Foundation (Level 1)   ○ Kurikulum*      (Sari) Free│
├───────────────────────────────────────────────────────────────────────────┤
│ ┌───────────────────────────────────────────────────────────────────────┐ │
│ │ Level 1 · Foundation                                (sonar ripple)    │ │
│ │ Mulai dari dasar, dengan ritmemu sendiri                              │ │
│ │ Seluruh materi Level 1 gratis dan terbuka untuk semua orang…          │ │
│ │ (🎁 Gratis)(∞ Tanpa kuota)(📅 Tanpa batas waktu)(↻ Boleh diulang)     │ │
│ │ 12 unit · ±82 menit total · 6 modul                                  │ │
│ └───────────────────────────────────────────────────────────────────────┘ │
│ ⓘ Banner konteks (kondisional)                                            │
│ [Semua format|Artikel|Video|Artikel+Video]  ☐ Hanya dari jalur belajarku  │
│ [A] Mengenal Reksa Dana                                                    │
│     Apa, mengapa, dan siapa saja yang terlibat.                            │
│ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐                        │
│ │[Artikel+Video]│ │[Artikel]     │ │[Artikel+Video]│                        │
│ │[Inti][Jalur]  │ │[Sudah dibuka]│ │              │                        │
│ │ Judul         │ │ Judul        │ │ Judul        │                        │
│ │ Ringkasan…    │ │ Ringkasan…   │ │ Ringkasan…   │                        │
│ │🔓Gratis 2 media ±8mnt LU-01│…                                           │
│ │ [Buka lagi]   │ │ [Mulai]      │ │ [Mulai]      │                        │
│ └──────────────┘ └──────────────┘ └──────────────┘                        │
│ [B] Jenis Reksa Dana … (dst. sampai modul F)                              │
└───────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Detail Unit, Desktop

```
┌───────────────────────────────────────────────────────────────────────────┐
│ ← Foundation (Level 1)                                                     │
│ ┌──────────────────────────────────────────────┐ ┌─────────────────────┐  │
│ │ [Level 1][Modul A][Artikel+Video][Materi inti]│ │ Tentang unit ini    │  │
│ │ Judul unit (36px)                            │ │ ID unit  LU-01 · v1 │  │
│ │ Ringkasan                                    │ │ Topik    Dasar…     │  │
│ │ (Gratis)(Tanpa kuota)(Tanpa batas)(Diulang)  │ │ Estimasi ±8 menit   │  │
│ │ ┌ Setelah unit ini, kamu bisa ─────────────┐ │ │ Akses    Gratis     │  │
│ │ │ ✓ Menjelaskan pengertian reksa dana …    │ │ │ Diperbarui …        │  │
│ │ └──────────────────────────────────────────┘ │ ├─────────────────────┤  │
│ │ Materi dalam unit ini (2 bagian, berurutan)  │ │ ▦ Disclaimer edukasi│  │
│ │ ┌ ① Artikel · ±4 mnt · Judul          ⌄ ──┐ │ │ (sticky)            │  │
│ │ │ paragraf isi …                           │ │ └─────────────────────┘  │
│ │ ├ ② Video · ±4 mnt · Judul            ⌄ ──┤ │                          │
│ │ │ [ 16:9 poster ▶ ▬▬▬ ]                    │ │                          │
│ │ └──────────────────────────────────────────┘ │                          │
│ │ ⓘ Artikel dan video dihitung satu unit       │                          │
│ │ [← Sebelumnya]            [Berikutnya: … →]  │                          │
│ └──────────────────────────────────────────────┘                          │
└───────────────────────────────────────────────────────────────────────────┘
```

### 3.3 Kurikulum, Desktop

```
┌───────────────────────────────────────────────────────────────────────────┐
│ Kurikulum Level 1                                            [+ Unit baru]│
│ ⓘ Masuk sebagai Content Manager. Progres/completion dikelola PB-14.        │
│ (Semua 17)(Draft 1)(Review 2)(Disetujui 1)(Ditolak 1)(Tayang 11)(Arsip 1) │
│ ┌───────────────────────────────────────────────────────────────────────┐ │
│ │ [Draft][Level 1][LU-13]                                               │ │
│ │ Mengenal Risiko Inflasi                                               │ │
│ │ Modul C · Risiko dan Karakter · Versi 1 · belum ada media             │ │
│ │ ⚠ Belum bisa diajukan: minimal satu artikel/video valid (AC-17).      │ │
│ │ [Susun unit] [Ajukan review] [Riwayat]                                │ │
│ └───────────────────────────────────────────────────────────────────────┘ │
│ Audit terbaru (ke PB-30): 09:41 · Diterbitkan (atomik) · LU-15 · CM        │
└───────────────────────────────────────────────────────────────────────────┘
```

### 3.4 Modal Susun Unit

```
┌──────────────────────────────────────────────┐
│ Susun unit  LU-13 · v1                       │
│ Judul [____________]  Ringkasan [__________] │
│ Tujuan pembelajaran (satu per baris) [_____] │
│ Topik [v]  Modul [v]  ☐ Materi inti          │
│ Media dalam unit (urutan tampil)             │
│  1 📄 Judul media                 [↑][↓][✕]  │
│  [ + pilih artikel/video  v ] [Tambah]       │
│ ⚠ Pesan penolakan (level beda / belum tayang │
│   / duplikat)                                │
│                    [Tutup] [Simpan draft]    │
└──────────────────────────────────────────────┘
```

### 3.5 Mobile (<768px, referensi 375px)

```
┌─────────────────────────────┐        ┌─────────────────────────────┐
│ [Logo horiz.]  [Foundation▣]│        │ ← Foundation (Level 1)      │
│ Level 1 · Foundation        │        │ [L1][Modul A][Inti]         │
│ Mulai dari dasar…           │        │ Judul unit (26px)           │
│ (Gratis)(Tanpa kuota)…wrap  │        │ (Gratis)(Tanpa kuota)…      │
│ ⓘ Banner                    │        │ ┌ Tujuan pembelajaran ───┐  │
│ [Semua|Artikel|Video|A+V]   │        │ ① Artikel ⌄ (terbuka)       │
│ ☐ Jalur belajarku  12 unit  │        │ ② Video   ⌄                 │
│ [A] Mengenal Reksa Dana     │        │ [← Sebelumnya] (susun       │
│ ┌ Kartu 1 kolom ─────────┐  │        │ [Berikutnya →]   vertikal)  │
│ └────────────────────────┘  │        │ Tentang unit + Disclaimer   │
└─────────────────────────────┘        └─────────────────────────────┘
```

Mobile: kartu 1 kolom, filter format dapat membungkus, akordeon media selebar layar, sidebar turun ke bawah, modal editorial penuh lebar, target sentuh ≥36px.

---

## 4. Daftar Komponen UI

| # | Komponen | Perilaku | AC |
|---|---|---|---|
| C1 | Header + **Horizontal Main Logo** | Sticky 64px; tab Foundation; tab Kurikulum hanya untuk staf | PB-03/PB-30 |
| C2 | Hero + **Jaminan akses** (4 chip) | Gratis · Tanpa kuota · Tanpa batas waktu · Boleh diulang; ringkasan jumlah unit dan durasi | AC-03, 05, 06, 07 |
| C3 | Banner konteks | Anonim · Langganan berakhir · PB-08 gagal · PB-14 gagal (semua Amber/netral, tanpa memblokir) | AC-04, 23, 25, 27, 28 |
| C4 | Filter format | Semua / Artikel / Video / Artikel + Video | AC-09–11 |
| C5 | Toggle jalur belajar | Hanya bila login dan PB-08 tersedia | AC-24, 25 |
| C6 | **Header modul** | Huruf modul + judul + deskripsi; urutan kurikulum tetap | AC-08, 18 |
| C7 | **Kartu unit** | Badge format, "Materi inti", "Di jalur belajarmu", "Sudah dibuka" (dari PB-14); ringkasan; chip Gratis; jumlah media, durasi, kode `LU-xx`; CTA "Mulai belajar/Buka lagi" | AC-01, 11, 12 |
| C8 | Header unit + jaminan akses | Badge level/modul/format, judul, ringkasan | AC-21 |
| C9 | Kartu tujuan pembelajaran | Daftar centang | US-11 §4.1.5 |
| C10 | **Akordeon media** | Bagian bernomor sesuai `display_order`; artikel = teks, video = poster + pemutar ringkas | AC-09, 10, 18 |
| C11 | Catatan satu unit | "Artikel dan video dihitung sebagai satu unit pembelajaran" | AC-11 |
| C12 | Navigasi unit | Sebelumnya / Berikutnya sesuai urutan kurikulum | AC-18 |
| C13 | Sidebar "Tentang unit" + Disclaimer | ID kanonis, versi, topik, estimasi, akses, pemilik; disclaimer selalu tampil | AC-12, 31, 32 |
| C14 | **Kartu kurikulum (editorial)** | Status, "vN masih tayang", kode unit, komposisi media, peringatan validasi, catatan reviewer | AC-17, 19, 20 |
| C15 | **Modal Susun unit** | Metadata, tujuan, topik, modul, materi inti, daftar media dengan naik/turun/hapus, tambah media, pesan penolakan | AC-13–16 |
| C16 | Modal tinjau | 4 rubrik wajib untuk Setujui; catatan wajib untuk Tolak | AC-29, 30, 32 |
| C17 | Modal riwayat + Panel audit | Satu versi tayang; versi lama tidak dihapus; audit tanpa secret | AC-20, 30 |
| C18 | Toast | Umpan balik aksi dan event ke PB-14 | AC-26 |

**Token visual:** Navy `#0F172A` · Teal `#0D9488` · Aqua `#80CBC4` · Amber `#F59E0B` · Off-White `#F9FAFB` · Border `#E2E8F0` · Plus Jakarta Sans (judul) · Inter (isi, `tabular-nums` untuk angka dan kode unit) · grid 8pt.

**Logo:** aset yang sama dengan PB-08 sampai PB-10, yaitu Horizontal Main Logo full color dari `LOGO_ORCA_OPT.jpeg` (latar transparan, bentuk tidak diubah) di header putih, tinggi 32px. Favicon memakai brandmark.

---

## 5. Interactive States

### 5.1 Default (skenario 1: Pengguna Free, login)
12 unit tampil dalam 6 modul. Setiap kartu berlabel **Gratis**. Unit LU-01 dan LU-02 berlabel "Sudah dibuka" (data PB-14, hanya penanda). Unit LU-01, LU-06, LU-09 berlabel "Di jalur belajarmu".

### 5.2 Logged-in vs belum login

| Kondisi | Katalog | Detail unit |
|---|---|---|
| **Anonim** (2) | Banner "bisa membaca tanpa akun"; tanpa badge jalur dan "Sudah dibuka" | Seluruh unit dapat dibaca |
| **Free login** (1) | Badge jalur + "Sudah dibuka" + toggle jalur | Toast: referensi aktivitas dikirim ke PB-14 |
| **Langganan berakhir** (3) | Banner Amber: Level 1 tetap gratis; Level 2 mengikuti paket aktif | Tidak ada perubahan akses |
| **Content Manager / Reviewer** (6–7) | Tab Kurikulum muncul, halaman awal ke Kurikulum | Dapat membuka tampilan pembaca |

> Akses anonim ke Level 1 masih keputusan PO (AC-28). Mockup mengasumsikan terbuka.

### 5.3 Alert / Disclaimer

| Kondisi | Tampilan | AC |
|---|---|---|
| Langganan berakhir | Banner Amber, **tanpa** kunci apa pun pada Level 1 | AC-04 |
| PB-08 tidak tersedia (4) | Banner: penanda jalur belajar belum tersedia; seluruh katalog tetap tampil | AC-23, 25 |
| PB-14 tidak tersedia (5) | Banner: pencatatan progres sementara tidak tersedia; materi tetap terbuka; label "Sudah dibuka" disembunyikan | AC-27 |
| Unit tidak tayang | Halaman "Unit tidak tersedia" | AC-02 |
| Filter tanpa hasil | Empty state + "Atur ulang filter" | – |
| Disclaimer edukasi | Sidebar detail dan catatan di katalog, selalu tampil | AC-31, 32 |
| **Tidak pernah muncul** | Paywall, preview gate Level 3, hitung mundur kuota, ajakan berlangganan pada materi Level 1 | AC-05, 21, 22 |

### 5.4 Aturan validasi editorial

| Kondisi | Respons UI | AC |
|---|---|---|
| Media berlevel selain Level 1 | Ditolak saat ditambahkan: "media berlevel 2, sedangkan unit berlevel 1" | AC-15 |
| Media belum tayang / aset gagal / diarsipkan | Ditolak saat ditambahkan: "bukan Tayang" | AC-13, 14 |
| Media sudah ada di versi unit yang sama | Ditolak: "sudah ada di versi unit ini" | AC-16 |
| Unit tanpa media | Tombol ajukan menolak dengan pesan | AC-17 |
| Judul/ringkasan menyiratkan untung pasti | Ditolak saat simpan atau ajukan | AC-32, BR-51 |
| Terbitkan | Memeriksa ulang media; versi lama menjadi Digantikan; hanya satu versi tayang | AC-19, 20 |
| Revisi unit tayang | Draft v+1 dibuat dari salinan; **versi tayang tetap dibaca pengguna** | AC-19 |

| Aksi | Peran | Hasil |
|---|---|---|
| Unit baru / Simpan draft | CM | Draft, tidak tampil di katalog |
| Ajukan review | CM | `IN_REVIEW` |
| Setujui / Tolak | Reviewer | `APPROVED` / `REJECTED` + catatan |
| Terbitkan | CM | `PUBLISHED`, versi lama `SUPERSEDED` |
| Buat revisi | CM | Draft v+1 |
| Arsipkan | CM | Hilang dari katalog; riwayat tetap |

### 5.5 Loading dan aksesibilitas
Skeleton ±500ms saat berganti skenario; cincin fokus Teal 2px; akordeon memakai `aria-expanded`; `Esc` menutup modal; `prefers-reduced-motion` dihormati.

---

## 6. Copywriting (Bahasa Indonesia)

| Elemen | Teks |
|---|---|
| Eyebrow | Level 1 · Foundation |
| H1 | Mulai dari dasar, dengan ritmemu sendiri |
| Deskripsi | Seluruh materi Level 1 gratis dan terbuka untuk semua orang. Tidak ada kuota, tidak ada hitung mundur, dan tidak perlu berlangganan. |
| Chip jaminan | Gratis · Tanpa kuota · Tanpa batas waktu · Boleh diulang kapan pun |
| Banner anonim | Kamu bisa membaca semua materi Level 1 tanpa akun. **Masuk** agar jalur belajar dan progresmu tersimpan. |
| Banner langganan berakhir | **Langganan Basic-mu sudah berakhir.** Seluruh materi Level 1 tetap gratis dan terbuka. Akses Level 2 mengikuti paket yang aktif. |
| Banner PB-08 | **Penanda jalur belajar belum tersedia.** Seluruh materi Foundation tetap bisa kamu buka dari daftar di bawah. |
| Banner PB-14 | **Pencatatan progres sementara tidak tersedia.** Materi tetap bisa dibaca dan ditonton seperti biasa. |
| Catatan satu unit | Satu unit dapat berisi artikel, video, atau keduanya, dan dihitung sebagai **satu unit pembelajaran**. |
| CTA kartu | Mulai belajar · Buka lagi |
| Tujuan | Setelah unit ini, kamu bisa … |
| Daftar media | Materi dalam unit ini (2 bagian, urut sesuai kurikulum) |
| Catatan pemutar | Pemutar disederhanakan untuk prototipe. Pemutar lengkap dengan subtitle dan resume ada di PB-10. |
| Toast PB-14 | Referensi aktivitas dikirim ke PB-14 (bukan penanda selesai). |
| Toast PB-14 gagal | Materi tetap dibuka. Pencatatan progres sementara tidak tersedia. |
| Disclaimer | Materi ini bersifat edukatif, bukan nasihat investasi atau rekomendasi beli/jual. Kinerja masa lalu tidak menjamin kinerja masa depan. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. |
| Editorial: blokir | Belum bisa diajukan: unit wajib memiliki minimal satu artikel atau video valid. |
| Editorial: publikasi | Diterbitkan. Versi sebelumnya otomatis digantikan, hanya satu versi aktif. |
| Editorial: revisi | Versi 2 dibuat sebagai Draft. Versi yang tayang tidak berubah. |

**Nada:** membumi, menenangkan, bebas jargon, transparan soal risiko. Tidak memakai "pasti untung", "paling cuan", atau ajakan beli. Peringatan memakai Amber, bukan merah. Status "Belum Siap Berinvestasi" dijelaskan sebagai fondasi yang perlu diperkuat, bukan kegagalan.

---

## 7. Data Simulasi di Mockup

| Item | Isi | Catatan |
|---|---|---|
| Unit tayang | 12 unit (`LU-01`–`LU-12`), 6 modul, 5 unit artikel saja dan 7 unit artikel + video | Judul edukatif, tanpa nama produk |
| Unit editorial | Draft tanpa media, Dalam review, Disetujui, Ditolak (klaim "paling cuan"), Arsip, dan satu unit dengan **v1 tayang + v2 dalam review** | Menguji AC-17, 19, 20 |
| Kolam media | Artikel Level 2, artikel belum tayang, video aset gagal, video diarsipkan, artikel Level 1 valid | Menguji AC-13–16 |
| Angka dalam isi | NAB per unit Rp1.000 ke Rp1.050 (5%) | Ilustrasi simulasi |
| Penanda "Sudah dibuka" dan jalur belajar | LU-01, LU-02 / LU-01, LU-06, LU-09 | Simulasi data PB-14 dan PB-08 |
| Kuota, subscription | Tidak ada di layar Level 1 | Sesuai BR-11 |

---

## 8. Checklist Kepatuhan Desain

- [x] Level 1 gratis, tanpa kuota, tanpa batas waktu, tanpa paywall (AC-03, 05, 07, 21)
- [x] Akses tidak bergantung pada paket atau masa langganan (AC-04, 22)
- [x] Artikel + video dalam satu `learning_unit_id`, tidak dihitung ganda (AC-11)
- [x] Urutan media mengikuti `display_order`, bukan asumsi frontend (AC-18)
- [x] Kegagalan PB-08/PB-14 tidak mengunci konten (AC-25, 27)
- [x] Progres dan completion bukan milik PB-11 (AC-26)
- [x] Validasi media: Level 1, tayang, tidak duplikat, minimal satu media (AC-13–17)
- [x] Revisi tidak menimpa versi tayang; satu versi aktif (AC-19, 20)
- [x] Tidak menjanjikan return atau menyuruh beli/jual (AC-32, BR-51)
- [x] Audit tanpa secret (AC-30)
- [x] Logo konsisten dengan PB-08–PB-10, kontras AA, fokus terlihat, responsif (AC-33)

## 9. Keputusan Terbuka (US-11 §9.2)

Akses anonim Level 1 (mockup: terbuka), arti "materi inti" dan kontraknya dengan PB-14, apakah unit multi-media dibuka sebagai satu halaman atau bertahap (mockup: satu halaman, akordeon), jumlah dan urutan final unit kurikulum, kebijakan penautan unit ke jalur PB-08, serta pembagian peran owner dan reviewer.
