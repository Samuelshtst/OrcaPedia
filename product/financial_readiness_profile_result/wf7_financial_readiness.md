# WF-07: Financial Readiness & Profile Result

| Atribut | Isi |
|---|---|
| PB / Prioritas | PB-07 / Must, Phase 1 |
| Sumber | `us7`, `uf7`, `dt7`, `brand_guideline_orcapedia.md`, PRD (BR-08, BR-09, BR-10) |
| Aktor | Registered User yang sudah `SUBMITTED` di PB-05 dan memiliki hasil PB-06 |
| Mockup | `mo7_financial_readiness.html` (semua data berlabel **simulasi**) |

## 1. User goal

Pengguna ingin memahami **dua hasil yang berbeda**: (1) profil risiko dan (2) kesiapan finansial. Pengguna juga ingin tahu langkah belajar berikutnya tanpa merasa didorong membeli produk.

Prinsip desain:
- Profil risiko dan readiness tampil sebagai **dua kartu terpisah**, tidak pernah satu badge gabungan (BR-08, AC-10).
- Status "Belum Siap Berinvestasi" memakai Warm Amber yang menenangkan, bukan merah. Kategori risiko tidak berubah.
- Halaman ini nol CTA transaksi, nol CTA APERD (AC-17).

## 2. Informasi arsitektur

```
Hasil Profil (/hasil-profil)            [auth wajib, ownership dari sesi server]
├─ Header halaman: judul, waktu evaluasi, label Simulasi, banner disclaimer
├─ Hasil 1: Profil Risiko   (kategori PB-06, karakter, kecocokan belajar)
├─ Hasil 2: Kesiapan Finansial (status, alasan aman, catatan "terpisah")
├─ Panduan belajar (berubah menurut status readiness)
├─ Ilustrasi alokasi aset edukatif (donut + daftar komponen + disclaimer)
├─ Transparansi hasil (versi ruleset, set ilustrasi, waktu evaluasi)
└─ Disclaimer penuh + footer kepatuhan
Keluar: Dashboard Belajar (PB-08), Materi Level 1 (PB-11)
```

## 3. Layout ASCII

### Desktop (≥1024px)

```
┌────────────────────────────────────────────────────────────────────────────┐
│ [◖ OrcaPedia]    Beranda  Belajar  Katalog  Hasil Profil●           (RA)   │
├────────────────────────────────────────────────────────────────────────────┤
│ Dashboard > Asesmen > Hasil Profil                          [Data simulasi]│
│ Hasil Profil & Kesiapan Finansial                                          │
│ Dievaluasi 17 Des 2026, 09:41 WIB                                          │
│ (i) Untuk personalisasi edukasi, bukan penilaian resmi APERD / nasihat.    │
├────────────────────────────────────────────────────────────────────────────┤
│ ┌─ Panel simulasi (prototipe): Profil [v]  Kesiapan [v]  Kondisi [v] ────┐ │
├──────────────────────────────────┬─────────────────────────────────────────┤
│ HASIL PROFIL RISIKO              │ KESIAPAN FINANSIAL                      │
│ [shield] Konservatif             │ [compass] Belum Siap Berinvestasi       │
│ Mengutamakan stabilitas nilai    │ Fondasi keuangan perlu diperkuat dulu.  │
│ Penjelasan 2-3 kalimat           │ • Alasan aman 1   • Alasan 2   • 3      │
│ • Ciri 1 • Ciri 2 • Ciri 3       │ "Kategori risiko Anda tidak berubah."   │
├──────────────────────────────────┴─────────────────────────────────────────┤
│ Mulai dari sini (Level 1, gratis)                                          │
│ ┌ Dana darurat ┐ ┌ Mengelola kewajiban ┐ ┌ Memahami risiko ┐   [Mulai belajar]│
├────────────────────────────────────────────────────────────────────────────┤
│ Ilustrasi alokasi aset edukatif  [Edukatif]                       [v buka] │
│   ( donut 60/30/10 )   ● RD Pasar Uang        60%                          │
│                        ● RD Pendapatan Tetap  30%                          │
│                        ● RD Campuran          10%  + deskripsi aktif       │
│ (!) Bukan rekomendasi, jaminan hasil, atau instruksi transaksi.            │
├────────────────────────────────────────────────────────────────────────────┤
│ Transparansi hasil [v]                                                     │
├────────────────────────────────────────────────────────────────────────────┤
│ FOOTER navy: logo reverse + disclaimer kepatuhan                           │
└────────────────────────────────────────────────────────────────────────────┘
```

### Mobile (<768px)

```
┌──────────────────────────┐
│ [◖ OrcaPedia]       (RA) │
├──────────────────────────┤
│ Hasil Profil &           │
│ Kesiapan Finansial       │
│ (i) Disclaimer ringkas   │
│ [Panel simulasi]         │
│ ┌ Profil Risiko ───────┐ │
│ └──────────────────────┘ │
│ ┌ Kesiapan Finansial ──┐ │
│ └──────────────────────┘ │
│ Mulai dari sini          │
│ [kartu materi] x3 (stack)│
│ Ilustrasi alokasi  [v]   │
│   donut, lalu daftar     │
│ Transparansi hasil [v]   │
│ Footer                   │
├──────────────────────────┤
│ [Mulai belajar Level 1]  │  sticky bottom
└──────────────────────────┘
```

## 4. Daftar komponen UI

| Komponen | Fungsi | Catatan |
|---|---|---|
| Logo horizontal | Navigasi merek | Aset resmi `LOGO_ORCA_OPT_1` (identik dengan mo6): `<img>` PNG, `h-8 md:h-9 w-auto`, lebar ≥120px. Versi reverse (putih + teal) di footer navy. Favicon dari logomark. Jangan digambar ulang; pakai `logo_kit_orcapedia.html`. |
| Banner disclaimer | AC-26 | Selalu terlihat di atas; bukan tooltip. |
| Kartu Profil Risiko | Menampilkan kategori PB-06 | Ikon + nama kategori + penjelasan + 3 ciri. Tidak menghitung ulang. |
| Kartu Kesiapan Finansial | Menampilkan status PB-07 | Badge amber (Belum Siap) atau teal (status pembanding). Berisi daftar alasan aman (reason code), bukan jawaban mentah. |
| Penanda "Terpisah" | Mencegah salah baca | Teks di kartu readiness: kategori risiko tetap sama. |
| Kartu materi belajar | Panduan edukasi | Level, durasi, judul. Hanya ke materi Level 1/2, tidak ke produk. |
| Donut alokasi interaktif | Ilustrasi edukatif | Klik segmen atau baris untuk melihat deskripsi komponen. |
| Badge "Edukatif" + disclaimer | AC-15 | Menempel pada ilustrasi, tidak bisa disembunyikan. |
| Accordion ilustrasi | Kebijakan Not Ready | Tertutup default untuk Belum Siap, terbuka untuk status lain. |
| Transparansi hasil | Audit untuk pengguna | ID hasil, versi ruleset, versi set ilustrasi, waktu evaluasi. |
| Panel simulasi | Hanya prototipe | Mengganti kategori, readiness, dan kondisi halaman. Tidak ada di produksi. |
| CTA sticky mobile | Jalur belajar | Label "Mulai belajar Level 1" atau "Buka dashboard belajar". |

## 5. Interactive states

| State | Perilaku UI | Rujukan |
|---|---|---|
| Default, Belum Siap | Kartu readiness amber, panduan "Mulai dari sini", ilustrasi tertutup. Tanpa CTA produk. | AC-10, 16, 17 |
| Default, status pembanding | Kartu readiness teal, panduan "Langkah belajar berikutnya", ilustrasi terbuka. | AC-11 |
| Logged-in | Avatar + nama di header; hasil diambil dari sesi server. | AC-01, 02 |
| 3 kategori risiko | Konten karakter dan ilustrasi berganti sesuai kategori; kategori lain tidak pernah muncul. | AC-05, 12, 13 |
| Memproses | Skeleton + "Hasil sedang diproses"; tidak ada angka sementara. Tombol Muat ulang. | EF-04 |
| Ilustrasi tidak tersedia | Panel info; hasil risiko dan readiness tetap tampil. Tidak memakai set kategori lain. | AF-07, EF-10, 11 |
| Alert/Disclaimer | Banner atas, disclaimer di ilustrasi, disclaimer penuh di bawah. | AC-15, 26 |
| Sesi berakhir (produksi) | Modal "Masuk lagi untuk melihat hasil"; tidak ada data personal dirender. | EF-01 |
| Attempt belum selesai (produksi) | Halaman arahan "Selesaikan asesmen"; tombol ke PB-05. | EF-03 |
| Konten/disclaimer tidak tersedia (produksi) | Ilustrasi disembunyikan, pesan "belum lengkap". | EF-15 |

## 6. Copywriting (Bahasa Indonesia)

| Elemen | Teks |
|---|---|
| H1 | Hasil Profil & Kesiapan Finansial |
| Banner | Hasil ini untuk personalisasi edukasi dan penyaringan informasi. Ini bukan penilaian suitability resmi APERD dan bukan nasihat investasi personal. |
| Kartu 1 judul | Profil risiko Anda: Konservatif |
| Kartu 2 judul (Belum Siap) | Kesiapan finansial: Belum Siap Berinvestasi |
| Kartu 2 isi | Ini bukan nilai buruk. Ini penanda bahwa fondasi keuangan perlu diperkuat lebih dulu. Profil risiko Anda tetap Konservatif. |
| Kartu 2 judul (pembanding) | Kesiapan finansial: Siap Mengevaluasi Produk *(label sementara, menunggu persetujuan PO)* |
| Panduan (Belum Siap) | Mulai dari fondasinya. Semua materi Level 1 gratis dan tanpa batas. |
| Panduan (pembanding) | Langkah belajar berikutnya |
| CTA | Mulai belajar Level 1 / Buka dashboard belajar |
| Ilustrasi | Ilustrasi alokasi aset (edukatif). Angka di sini contoh belajar, bukan rekomendasi atau instruksi transaksi. |
| Memproses | Hasil Anda sedang diproses. Kami menampilkannya setelah semua perhitungan selesai. |
| Ilustrasi kosong | Ilustrasi alokasi untuk profil Anda belum tersedia. Profil risiko dan kesiapan Anda tetap berlaku. |
| Disclaimer wajib | Kinerja masa lalu tidak menjamin kinerja masa depan. |
| Footer kepatuhan | OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. |

## 7. Rasional UX dan kepatuhan

- **Dua kartu, dua bahasa visual.** Profil risiko memakai navy dan ikon perisai/timbangan/aktivitas. Readiness memakai amber atau teal dengan ikon kompas/centang. Bentuk dan warna berbeda, sehingga tidak terbaca sebagai satu hasil.
- **Amber, bukan merah.** Sesuai brand guideline (Warm Amber, Sonar Guard), status belum siap bersifat menenangkan dan mengarahkan belajar.
- **Alasan aman.** Kartu hanya menampilkan pesan dari reason code. Jawaban finansial mentah tidak dirender (AC-27).
- **Angka tabular.** Persentase dan waktu memakai `tabular-nums` (brand guideline 1.2).
- **Aksesibilitas.** Donut selalu punya tabel/daftar setara, segmen bisa dipilih dengan keyboard, warna tidak menjadi satu-satunya penanda.
- **Fixture simulasi.** Persentase alokasi, label status pembanding, dan teks readiness pada mockup adalah contoh; di produksi harus berasal dari konfigurasi PB-30 yang disetujui (tidak hard-coded).

## 8. Keputusan terbuka (PO / domain / compliance)

1. Label dan makna status pembanding (mockup: "Siap Mengevaluasi Produk", sementara).
2. Persentase dan komponen ilustrasi final; apakah komponen mengikuti jenis reksa dana (RDPU/RDPT/Campuran/Saham) atau kelas aset.
3. Apakah ilustrasi ditampilkan untuk Belum Siap (mockup: tersedia tetapi tertutup).
4. Kebijakan retake dan hasil mana yang dianggap aktif.
5. Mekanisme retake (belum ada tombol "Ulangi asesmen" di mockup karena belum ada kebijakan).
