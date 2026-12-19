# WF-28: Multi-APERD Product Comparison
**PB-28 · Must · Phase 3 (DEMO terisolasi untuk demonstrasi)** · Acuan: US-28, UF-28, DT-28, `brand_guideline_orcapedia.md`
Mockup: `mo28_multi-aperd-comparison.html` · Logo: identik dengan PB-17 (horizontal full-color di header, reverse di footer, brandmark sebagai favicon)

---

## 1. User Goal
| Persona | Tujuan | Kebutuhan UX |
|---|---|---|
| **Siti (Multi-Platform Comparer)** | Sudah punya satu produk incaran; ingin tahu **APERD mana yang menyediakan**, minimum beli, biaya, dan lanjut ke aplikasinya | Status verifikasi tegas, sumber & tanggal per data, tombol lanjut hanya bila valid |
| Nadia (Cautious Optimizer) | Memilih saluran dengan biaya efisien tanpa salah baca | Biaya ditampilkan dengan basisnya; tidak ada angka palsu |
| Dimas (Analytical) | Memeriksa konsistensi & kesegaran data | Detail sumber, timestamp per kelompok data |
| Raka (Beginner) | Tidak bingung istilah | Bahasa awam, legenda status, tanpa skor |

**Goal utama:** Membandingkan **satu produk yang sama** di beberapa APERD secara netral dan transparan, lalu melanjutkan ke APERD yang tersedia lewat PB-29.

**Prinsip desain (dari BR/AC):**
- Tidak ada skor, "terbaik", "termurah", atau "recommended" (AC-36).
- Urutan default **A–Z**, bukan komisi/sponsor (AC-28, AC-35).
- **Ketersediaan** dan **kelengkapan data** adalah dua hal terpisah (AC-21).
- Nilai kosong = *Belum disediakan*, **bukan Rp0** (AC-17).
- Biaya basis berbeda (% vs nominal tetap) **tidak digabung/diurutkan** (AC-15, AC-29).
- Timestamp & sumber **per kelompok data**, bukan satu timestamp global (AC-33).
- Warm Amber untuk menunggu verifikasi/kedaluwarsa (bukan merah); Teal hanya untuk *Tersedia · Terverifikasi*.
- Semua data diberi label DEMO/SIMULASI; nama APERD & produk fiktif agar tidak menyatakan fakta tentang perusahaan nyata.

---

## 2. Informasi Arsitektur (IA)
```
Header (logo · nav · chip pengguna / Masuk-Daftar)
├─ Banner DATA DEMO / SIMULASI
├─ Breadcrumb: Katalog Produk › Detail Produk (PB-25) › Bandingkan APERD
├─ Kepala Produk (nama, kategori, MI, ID produk, tombol kembali)
├─ Kartu Disclosure "Informasi, bukan rekomendasi" + tautan "Cara kami membandingkan"
├─ Panel Simulasi (khusus mockup: skenario, tipe pengguna)
├─ Toolbar: Filter status · Urutkan · Detail sumber · Tabel/Kartu · Catatan urutan aktif
├─ Hasil Perbandingan
│  ├─ Desktop/Tablet: Tabel side-by-side (kolom = APERD, baris = kriteria)
│  └─ Mobile: Kartu per APERD
├─ Legenda status data + info "Belum ada data pemetaan"
├─ Modal Ringkasan sebelum penerusan (→ PB-29)
└─ Footer (logo reverse + disclaimer kepatuhan)
```
**Baris perbandingan (urutan tetap):** Status ketersediaan · Min. pembelian awal · Min. pembelian berikutnya · Biaya pembelian · Biaya penjualan kembali · Metode pembayaran di APERD · Sumber & waktu (min. pembelian) · Sumber & waktu (biaya) · Langkah berikutnya.

---

## 3. Layout ASCII

### 3.1 Desktop (≥768px) — Tabel side-by-side
```
┌────────────────────────────────────────────────────────────────────────────────┐
│ ⚗ DATA DEMO / SIMULASI — nama, angka & sumber fiktif                           │
├────────────────────────────────────────────────────────────────────────────────┤
│ [🐋 OrcaPedia]  Belajar  [Katalog Produk]  Sonar              (Terdaftar)(SR) │
├────────────────────────────────────────────────────────────────────────────────┤
│ Katalog › Detail Produk › Bandingkan APERD                                     │
│ ┌────────────────────────────────────────────────────────────────────────────┐ │
│ │ BANDINGKAN KETERSEDIAAN APERD                      [← Kembali ke Detail]   │ │
│ │ RD Pendapatan Tetap Samudra Stabil                                         │ │
│ │ Pendapatan Tetap · MI: PT Samudra Aset Kelola · PRD-RDPT-0142              │ │
│ └────────────────────────────────────────────────────────────────────────────┘ │
│ 🛡 Informasi, bukan rekomendasi… [Cara kami membandingkan]                     │
│ ┌ Filter: (Semua)(Tersedia 3)(Menunggu 1)(Kedaluwarsa 1)(Tidak tersedia 1) ──┐ │
│ │ Urutkan: [Nama APERD A–Z ▾]            ☐ Detail sumber   [Tabel|Kartu]     │ │
│ │ Urutan: A–Z (netral; tidak dipengaruhi komisi/sponsor)                     │ │
│ └────────────────────────────────────────────────────────────────────────────┘ │
│ ┌──────────────┬────────────┬────────────┬────────────┬────────────┬── ▶ scroll│
│ │ (sticky)     │ Arunika    │ Bahari     │ Cakra      │ Delta      │ …        │ │
│ ├──────────────┼────────────┼────────────┼────────────┼────────────┤          │ │
│ │ Status       │ ✔Tersedia  │ ✔Tersedia  │ ✔Tersedia  │ ⏳Menunggu │          │ │
│ │ Min. awal    │ Rp10.000   │ Rp100.000  │ Rp50.000   │ Menunggu   │          │ │
│ │ Min. lanjut  │ Rp10.000   │ Rp50.000   │ Belum      │ Menunggu   │          │ │
│ │              │            │            │ disediakan │            │          │ │
│ │ Biaya beli   │ 0%         │ 0,25%      │ Rp2.500    │ Menunggu   │          │ │
│ │              │ % transaksi│ % transaksi│ nominal tp.│            │          │ │
│ │ Biaya jual   │ 0%         │ 0%         │ Tdk berlaku│ …          │          │ │
│ │ Metode bayar │ VA·QRIS·EW │ VA·Transfer│ VA·E-wallet│ Belum ada  │          │ │
│ │ Sumber (min) │ Segar      │ Segar      │ Segar      │ Belum ver. │          │ │
│ │              │ per 12 Des │ per 3 Des  │ per 20 Nov │            │          │ │
│ │ Aksi         │[Lanjut ke] │[Lanjut ke] │[Lanjut ke] │[Belum dapat│          │ │
│ │              │            │            │            │ dilanjutkan]│         │ │
│ └──────────────┴────────────┴────────────┴────────────┴────────────┴──────────┘ │
│ Legenda status data  |  Belum ada data pemetaan: Gita Asset Broker              │
└────────────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Mobile (375px) — Kartu per APERD
```
┌───────────────────────────┐
│ ⚗ DATA DEMO / SIMULASI    │
│ [🐋 OrcaPedia]  (Terdaftar)│
│ Katalog › Detail › Bandingkan│
│ RD Pendapatan Tetap       │
│ Samudra Stabil            │
│ 🛡 Informasi, bukan rek.  │
│ (Semua)(Tersedia)(Menunggu)→ chip scroll horizontal
│ Urutkan [Nama A–Z      ▾] │
│ ☐ Detail sumber           │
│ ┌───────────────────────┐ │
│ │ [A] Arunika Invest    │ │
│ │ Status                │ │
│ │ ✔ Tersedia·Terverifikasi│
│ │ Minimum pembelian awal│ │
│ │ Rp10.000              │ │
│ │ Biaya pembelian       │ │
│ │ 0%  % dari nilai trans│ │
│ │ Metode: VA QRIS E-wallet││
│ │ Segar · Data per 12 Des││
│ │ [ Lanjut ke Arunika ↗]│ │  ← 44px, lebar penuh
│ └───────────────────────┘ │
│ (kartu berikutnya …)      │
└───────────────────────────┘
```

---

## 4. Daftar Komponen UI
| # | Komponen | Aturan |
|---|---|---|
| 1 | Header + Logo Horizontal | Logo transparan hasil ekstraksi `LOGO_ORCA_OPT.jpg`, sama dengan PB-17; tinggi 32px, ruang bebas ≥1X |
| 2 | Banner DEMO | Amber, permanen (AC-45) |
| 3 | Breadcrumb | Menjaga konteks dari PB-25 |
| 4 | Kepala Produk | Satu canonical produk; tombol kembali ke detail |
| 5 | Kartu Disclosure + Metodologi | Teal muda; metodologi dapat dibuka |
| 6 | Filter Status (chip) | `aria-pressed`, tampilkan jumlah per status |
| 7 | Dropdown Urutkan | Opsi non-comparable **dinonaktifkan + alasan** (AC-29) |
| 8 | Catatan Urutan Aktif | Menyebut kriteria & berapa APERD ikut diurutkan |
| 9 | Toggle Detail Sumber | Menampilkan sumber, diambil, diverifikasi, berlaku s.d. (AC-32/33) |
| 10 | Toggle Tabel/Kartu | Tabel ≥768px; kartu otomatis di mobile |
| 11 | Tabel Side-by-Side | Kolom pertama sticky, scroll horizontal, header APERD |
| 12 | Chip Status Ketersediaan | Tersedia (Teal) · Tidak tersedia (Slate) · Menunggu verifikasi (Amber) · Kedaluwarsa (Amber) · Gagal dimuat (Slate) |
| 13 | Sel Nilai (Field State) | Nilai · Belum disediakan (garis putus) · Tidak berlaku · Menunggu verifikasi · Data bertentangan · Kedaluwarsa (dicoret) |
| 14 | Sel Sumber & Waktu | Chip kesegaran + "Data per …" per kelompok data |
| 15 | Tombol Lanjut | Aktif hanya untuk *Tersedia*; nonaktif + alasan untuk lainnya |
| 16 | Modal Ringkasan Penerusan | Produk, APERD, disclosure KYC/transaksi di APERD; persetujuan & tautan diproses PB-29 |
| 17 | Skeleton, Empty, Error, Toast | Sesuai state di bawah |
| 18 | Footer Kepatuhan | Logo reverse + disclaimer |

---

## 5. Interactive States
| State | Tampilan | Perilaku |
|---|---|---|
| **Loading** | Skeleton header, toolbar, tabel | Bukan spinner kosong |
| **Default (Registered)** | Chip "Terdaftar" + avatar; urutan A–Z | Semua filter aktif "Semua" |
| **Visitor** | Tombol Masuk / Daftar Gratis | Perbandingan tetap publik (read-only) |
| **Filter aktif** | Chip hitam terpilih | Hanya menyaring tampilan; tidak mengubah sumber (AC-30) |
| **Sort comparable** | Catatan: "N APERD ikut diurutkan" | Baris tidak comparable dipisah di akhir (AC-26) |
| **Sort biaya ditolak** | Opsi dinonaktifkan + banner amber basis berbeda | Tidak ada pemenang menyesatkan |
| **Partial data** | "Belum disediakan" / "Tidak berlaku" | Availability tidak terpengaruh (AC-21) |
| **Pending / Outdated** | Chip amber; nilai kedaluwarsa dicoret | Tombol lanjut nonaktif (AC-09/10/39) |
| **Tidak tersedia** | Chip slate "Tidak tersedia" | Tidak disamakan dengan pending (AC-08) |
| **Satu APERD** | Satu kolom + info "baru satu APERD" | Tidak ada kolom palsu (AC-24) |
| **Gangguan 1 APERD** | Kolom "Data gagal dimuat" + *Muat ulang* | APERD lain tetap tampil; bukan "Tidak tersedia" (AC-43) |
| **Layanan data down** | Ikon server-off + *Coba lagi* | Tidak menampilkan data lama sebagai terkini (AC-44) |
| **Produk tidak tersedia** | Empty state + kembali ke katalog | AC-03 |
| **Filter kosong** | "Tidak ada APERD dengan status ini" + *Tampilkan semua* | — |
| **Modal penerusan** | Ringkasan + disclosure | `Esc` menutup; toast DEMO setelah lanjut |
| **Alert/Disclaimer** | Banner DEMO, kartu disclosure, footer OJK | Selalu terlihat |

**Aksesibilitas:** keyboard (Tab/Enter/Esc), target sentuh ≥44px, header baris/kolom semantik (`th scope`), status tidak hanya bergantung warna (ikon + teks), `aria-live` pada area hasil, `prefers-reduced-motion`.

---

## 6. Copywriting (Bahasa Indonesia)
| Elemen | Teks |
|---|---|
| Banner | DATA DEMO / SIMULASI — nama produk, APERD, angka, dan sumber di halaman ini fiktif untuk demonstrasi. |
| Judul | Bandingkan ketersediaan APERD |
| Subjudul | Satu produk yang sama, beberapa APERD. Kami menampilkan ketentuan layanan tiap APERD apa adanya — tanpa skor, tanpa label "terbaik". |
| Disclosure | Informasi, bukan rekomendasi. Perbandingan ini bukan saran investasi dan bukan jaminan ketersediaan real-time. Registrasi, KYC, dan transaksi dilakukan di APERD, bukan di OrcaPedia. |
| Metodologi | Daftar APERD dan status berasal dari data pemetaan terverifikasi · Urutan awal A–Z; komisi/referral/sponsor tidak memengaruhi urutan · Angka hanya diurutkan bila jenis biaya, satuan, dasar hitung, dan periodenya setara · Nilai kosong ditulis "Belum disediakan", bukan Rp0 · Setiap kelompok data punya tanggal dan sumbernya sendiri |
| Status | Tersedia · Terverifikasi / Tidak tersedia / Menunggu verifikasi / Kedaluwarsa — perlu pembaruan / Data gagal dimuat |
| Field | Belum disediakan (tooltip: "Sumber tidak mencantumkan nilai ini. Bukan Rp0.") · Tidak berlaku · Menunggu verifikasi · Kedaluwarsa — bukan data terkini |
| Basis biaya | % dari nilai transaksi / nominal tetap per transaksi |
| Sort ditolak | Biaya pembelian tidak dapat diurutkan: ada APERD dengan persentase dan ada yang nominal tetap. Keduanya ditampilkan apa adanya tanpa digabung menjadi satu angka. |
| Catatan urutan | Urutan: nama APERD A–Z (netral, tidak dipengaruhi komisi, referral, atau sponsor). |
| Satu APERD | Baru satu APERD yang memiliki data pemetaan untuk produk ini. |
| Tidak ada pemetaan | Belum ada data pemetaan. Ini bukan berarti produk tidak tersedia. |
| CTA aktif | Lanjut ke *(APERD)* |
| CTA nonaktif | Belum dapat dilanjutkan + alasan |
| Modal | Registrasi, KYC, pembukaan rekening, dan transaksi berlangsung di sistem *(APERD)* · OrcaPedia tidak menerima dana investasi Anda · Informasi bisa berubah; cek ulang ketentuan di APERD. |
| Error | Data perbandingan belum dapat dimuat. Kami tidak menampilkan data lama sebagai data terkini. |

---

## 7. Rasional UX & Catatan Implementasi
1. **Matriks tabel** dipilih karena Siti membandingkan banyak kriteria sekaligus; kartu di mobile mencegah scroll horizontal yang melelahkan.
2. **Status ganda** (ketersediaan vs kelengkapan data) mencegah klaim palsu "tersedia di semua aplikasi".
3. **Tanpa ranking/badge** agar netral dan sesuai BR-41/42; sponsor, bila kelak ada, harus di wadah terpisah berlabel.
4. **Data demo:** nama produk dan APERD sengaja fiktif; angka biaya/minimum adalah simulasi. Sesuaikan dengan data PB-27 saat integrasi.
5. **Batas peran:** halaman ini read-only; referral code, consent, dan tracking sepenuhnya milik PB-29. Modal hanya ringkasan.
6. **Implementasi nyata:** environment DEMO/LIVE ditentukan server; batch read PB-27 (hindari N+1); tidak ada cache yang dilabeli "terkini" tanpa validasi freshness.
7. **Logo:** konsisten dengan PB-17, diekstrak dari `LOGO_ORCA_OPT.jpg`; gambar kedua yang diunggah memuat logo yang sama. Ganti dengan SVG resmi saat produksi.
