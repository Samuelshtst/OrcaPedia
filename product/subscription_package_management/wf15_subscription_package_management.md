# WF-15: Subscription Package Management (Katalog Paket)

| Atribut | Isi |
|---|---|
| PB / Prioritas | PB-15 / Must, Phase 1 sampai 2 |
| Sumber | `us15`, `uf15`, `dt15`, `brand_guideline_orcapedia.md`, PRD (BR-11 sampai BR-27) |
| Aktor | Visitor, Registered User (Free/Basic/Plus/Premium); admin paket di luar mockup ini |
| Mockup | `mo15_subscription_package_management.html` (harga dan versi berlabel **simulasi**) |
| Logo | Aset resmi yang sama dengan mo6, mo7, mo12 (PNG `h-8 md:h-9 w-auto`, reverse di footer, favicon logomark) |

## 1. User goal

Pengguna ingin **membandingkan Free, Basic, Plus, Premium** (harga, periode, benefit, batas) dan memilih tanpa tekanan. PB-15 hanya menampilkan katalog dan meneruskan pilihan; order dan pembayaran ada di PB-17, aktivasi di PB-20.

Prinsip desain:
- Level 1 gratis untuk semua paket dinyatakan di bagian paling atas (AC-05).
- Setiap batas memakai **unit + periode** eksplisit ("3 sesi per periode", bukan "terbatas") (NFR-10).
- Tidak ada label "terpopuler" atau "terbaik": belum ada data, dan netralitas adalah nilai merek. Paket pengguna ditandai "Paket Anda saat ini".
- Ketentuan (perpanjangan manual, upgrade tanpa prorata, downgrade di akhir periode, tanpa rollover) tampil **sebelum** tombol lanjut (AC-03, AC-39).
- Pembayaran ini untuk layanan belajar OrcaPedia, bukan pembelian reksa dana (BR-28).

## 2. Informasi arsitektur

```
Paket Belajar (/paket)                      [publik; login saat lanjut berbayar]
├─ Header halaman: judul, versi katalog (efektif), disclaimer
├─ Kartu paket x4: Free | Basic | Plus | Premium (harga, ringkas benefit, CTA)
├─ Perbandingan benefit (tabel desktop, daftar per benefit di mobile)
│   ├─ Belajar: Level 1, Level 2, Level 3, Kuis & progres
│   └─ Fasilitas analisis: FFS Lab, Advanced Simulation, Sonar Premium Insight
│   └─ Tombol Detail per baris -> dialog definisi, batas, rollover
├─ Hal yang perlu Anda tahu (perpanjangan, upgrade/downgrade, pembelian satuan)
├─ Dialog: belum login | ringkasan pilihan | penawaran diperbarui | detail benefit
└─ Footer kepatuhan
Keluar: Daftar/Masuk (PB-02/03), Checkout (PB-17), Jadwal downgrade (PB-20)
```

## 3. Layout ASCII

### Desktop (≥1024px)

```
┌────────────────────────────────────────────────────────────────────────────┐
│ [OrcaPedia logo]   Beranda  Belajar  Katalog  Paket●          [Masuk]/(RA) │
├────────────────────────────────────────────────────────────────────────────┤
│ Paket Belajar                                         [Data simulasi]      │
│ Level 1 gratis untuk semua. Paket berbayar menambah kedalaman belajar.     │
│ Katalog versi 1, efektif 1 Des 2026                                        │
│ (i) Pembayaran untuk layanan belajar OrcaPedia, bukan beli reksa dana.     │
│ [Panel simulasi: Pengguna v  Kondisi katalog v]                            │
├──────────────┬──────────────┬──────────────┬───────────────────────────────┤
│ Free         │ Basic        │ Plus         │ Premium                       │
│ Rp0          │ Rp5.000      │ Rp15.000     │ Rp30.000                      │
│              │ per bulan    │ per bulan    │ per bulan                     │
│ • 3-4 poin   │ • poin       │ • poin       │ • poin                        │
│ [Mulai]      │ [Pilih]      │ [Pilih]      │ [Pilih]  (atau "Paket Anda")  │
├──────────────┴──────────────┴──────────────┴───────────────────────────────┤
│ Perbandingan benefit                                                       │
│            │ Free        │ Basic      │ Plus          │ Premium            │
│ Belajar                                                                    │
│ Level 1 (i)│ ✓ Tanpa batas │ ✓ ...    │ ✓ ...         │ ✓ ...              │
│ Level 2 (i)│ ◐ 3 unit/5jam │ ✓ Tanpa  │ ✓ Tanpa       │ ✓ Tanpa            │
│ Level 3 (i)│ ◐ Preview     │ Beli satuan │ ◐ 3 kredit │ ✓ Penuh            │
│ Fasilitas analisis                                                         │
│ FFS Lab (i)│ – Tidak       │ – Tidak  │ ◐ 3 sesi/periode │ ✓ Penuh (wajar) │
├────────────────────────────────────────────────────────────────────────────┤
│ Hal yang perlu Anda tahu: 4 butir ketentuan                                │
├────────────────────────────────────────────────────────────────────────────┤
│ FOOTER navy: logo reverse + disclaimer kepatuhan                           │
└────────────────────────────────────────────────────────────────────────────┘
```

### Mobile (<768px)

```
┌──────────────────────────┐
│ [OrcaPedia logo] [Masuk] │
├──────────────────────────┤
│ Paket Belajar            │
│ (i) Disclaimer ringkas   │
│ [Panel simulasi]         │
│ ┌ Free  Rp0 ──────────┐  │
│ └─────────────────────┘  │
│ ┌ Basic Rp5.000/bulan ┐  │  kartu bertumpuk,
│ └─────────────────────┘  │  urutan sama dengan desktop
│ Perbandingan benefit     │
│ ┌ Level 2 (i) ────────┐  │  satu kartu per benefit,
│ │ Free   3 unit/5 jam │  │  4 baris paket
│ │ Basic  Tanpa batas  │  │
│ └─────────────────────┘  │
│ Hal yang perlu diketahui │
│ Dialog = bottom sheet    │
└──────────────────────────┘
```

## 4. Daftar komponen UI

| Komponen | Fungsi | Catatan |
|---|---|---|
| Logo horizontal | Navigasi merek | Aset resmi yang sama di semua PB; reverse di footer. |
| Chip versi katalog | AC-23, 31 | "Katalog versi 1, efektif 1 Des 2026". Dari satu `package_version_id`. |
| Kartu paket | AC-01 sampai 03 | Ikon, nama, tagline, harga IDR, periode, 3-4 poin kunci, CTA. |
| CTA adaptif | AC-21, 22, 39 | Visitor: Daftar gratis / Pilih. Login: Paket Anda saat ini / Upgrade / Turun di akhir periode. |
| Tabel perbandingan | AC-05 sampai 20 | Kolom paket aktif disorot lembut. Ikon + teks (tidak hanya warna). |
| Daftar perbandingan mobile | AF-13 | Data dan urutan identik dengan tabel. |
| Tombol Detail | AC-14, 15, 16 | Dialog definisi sesi FFS Lab, rollover, fair-use. |
| Blok "Hal yang perlu Anda tahu" | AC-28, 30, 39 | Renewal manual, 1 bulan kalender, upgrade, downgrade, pembelian satuan. |
| Dialog masuk | AF-07 | Harga tidak dipercaya dari client; ditampilkan ulang setelah login. |
| Dialog ringkasan pilihan | AC-22 | Paket, harga, periode, ketentuan; "Lanjut ke checkout" meneruskan ke PB-17. |
| Dialog penawaran diperbarui | EF-09 | Harga/benefit berubah sebelum checkout; pengguna meninjau ulang. |
| Kartu error katalog | AC-40, EF-01 | Tanpa harga tebakan; tombol Coba lagi. |
| Toast | Umpan balik | Menjelaskan hand-off ke PB-02/03/17/20 (simulasi). |
| Panel simulasi | Prototipe saja | Status pengguna dan kondisi katalog. |

## 5. Interactive states

| State | Perilaku UI | Rujukan |
|---|---|---|
| Default, Visitor | 4 kartu, CTA "Daftar gratis" dan "Pilih ...". Pilih berbayar membuka dialog masuk. | AC-01, AF-07 |
| Logged-in Free | Kartu Free "Paket Anda saat ini"; paket lain "Pilih". | AC-04 |
| Logged-in Basic/Plus/Premium | Paket sendiri ditandai + masa aktif; paket lebih tinggi "Upgrade", lebih rendah "Turun di akhir periode". | AC-39, AF-08, 09 |
| Pilih Free (visitor) | Diarahkan daftar; tidak ada order berbayar. | AC-21 |
| Pilih berbayar (login) | Dialog ringkasan, lalu hand-off ke PB-17 dengan `package_version_id`. | AC-22 |
| Upgrade | Ringkasan: berlaku segera setelah pembayaran terverifikasi, tanpa prorata otomatis. | BR (baseline 5) |
| Downgrade | Ringkasan: paket berjalan tetap sampai tanggal berakhir; bisa dibatalkan sebelum itu. | BR (baseline 6) |
| Detail benefit | Dialog definisi (sesi FFS Lab 30 menit idle, rollover, fair-use). | AC-14 |
| Penawaran diperbarui | Dialog harga lama vs baru (simulasi); katalog dimuat ulang. | EF-09, AC-25 |
| Paket berbayar tidak tersedia | Kartu berbayar nonaktif "Sementara tidak tersedia"; Free dan Level 1 tetap. | AF-12 |
| Layanan paket gagal | Kartu error, tanpa angka harga; Coba lagi. | AC-40, EF-10 |
| Alert/Disclaimer | Banner pembayaran layanan, catatan edukasi, footer kepatuhan. | BR-28 |
| Produksi saja | Versi `SCHEDULED` tidak tampil sebelum efektif (AF-10); paket `RETIRED` tidak ditawarkan (AF-11). | AC-31 |

## 6. Copywriting (Bahasa Indonesia)

| Elemen | Teks |
|---|---|
| H1 | Paket Belajar |
| Subjudul | Level 1 gratis untuk semua. Paket berbayar menambah kedalaman belajar dan fasilitas analisis. |
| Banner | Pembayaran di halaman ini hanya untuk layanan belajar OrcaPedia. OrcaPedia tidak menjual atau menerima dana investasi reksa dana. |
| Free | Untuk mulai memahami dasar reksa dana |
| Basic | Level 2 tanpa batas |
| Plus | Tambahan kredit Level 3 dan fasilitas analisis terbatas |
| Premium | Akses penuh materi dan fasilitas analisis |
| CTA | Daftar gratis / Pilih Basic / Paket Anda saat ini / Upgrade ke Plus / Turun ke Basic di akhir periode |
| Ketentuan 1 | Perpanjangan dilakukan manual. Tidak ada perpanjangan otomatis kecuali Anda menyetujuinya. |
| Ketentuan 2 | Paket berbayar berlaku satu bulan kalender sejak aktif. |
| Ketentuan 3 | Upgrade berlaku segera setelah pembayaran terverifikasi; masa paket lama berakhir saat itu tanpa prorata otomatis. |
| Ketentuan 4 | Turun paket berlaku di akhir periode berjalan. Benefit paket lama tetap berlaku sampai saat itu. |
| Ketentuan 5 | Kredit, sesi, dan penggunaan yang tidak terpakai tidak dibawa ke periode berikutnya. |
| Ketentuan 6 | Materi Level 3 yang dibeli satuan tetap ada di My Library setelah paket berakhir. |
| Error | Paket belum dapat dimuat. Kami tidak menampilkan harga sementara agar tidak keliru. |
| Disclaimer | Materi edukasi, bukan nasihat investasi. Kinerja masa lalu tidak menjamin kinerja masa depan. |
| Footer kepatuhan | OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. |

## 7. Rasional UX dan kepatuhan

- **Netral, bukan upsell.** Tanpa badge popularitas; Free tetap terlihat penuh saat paket berbayar bermasalah (AF-12).
- **Batas yang bisa dihitung.** Setiap sel menyebut unit dan periode; detail definisi satu klik jauhnya.
- **Ketentuan sebelum aksi.** Informasi upgrade, downgrade, renewal, dan rollover ada di halaman dan diulang di ringkasan.
- **Server sebagai sumber.** Mockup mensimulasikan versi katalog; produksi hanya menampilkan versi `PUBLISHED` yang efektif dan checkout mengambil ulang versi aktif (AC-23, EF-09).
- **Aksesibilitas.** Status benefit memakai ikon dan teks, tabel memakai header benar, dialog bisa ditutup dengan Esc, angka memakai `tabular-nums`.

## 8. Keputusan terbuka

1. Teks tagline paket dan urutan poin kunci pada kartu (konten pemasaran perlu review kepatuhan, BR-51).
2. Apakah masa aktif dan tanggal berakhir paket pengguna ditampilkan di halaman ini (dibaca dari PB-20) atau hanya di dashboard.
3. Wording "kredit Level 3" dan "penggunaan Advanced Simulation" agar tidak tertukar dengan kuota Level 2.
4. Apakah visitor melihat harga lengkap tanpa login (mockup: ya, sesuai UF-15).
