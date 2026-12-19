# WF-23 — PB-23: FFS Analysis, Comparison & Simulation Tools

**Referensi:** `us23`, `uf23`, `dt23`, `brand_guideline_orcapedia.md` · **Mockup:** `mo23_ffs_analysis_comparison_simulation_tools.html`
**Persona utama:** Dimas Prakoso — *The Analytical Self-Directed Learner* (Plus/Premium). Pendukung: Nadia (belajar membaca FFS), Siti (membandingkan karakteristik produk).
**Fase:** Phase 2 · **Prioritas:** Should · **Environment mockup:** DEMO (semua data berlabel simulasi).

---

## 1. User Goal

| | |
|---|---|
| **Goal pengguna** | Membedah kinerja, risiko, komposisi, dan skenario pasar sebuah produk secara objektif untuk **belajar**, tanpa janji hasil dan tanpa instruksi transaksi. |
| **Goal sistem** | Setiap angka dapat ditelusuri (input, tanggal, sumber, formula, versi); data kurang → `PARTIAL` / `NOT_CALCULABLE`, bukan nol atau estimasi; entitlement diverifikasi server-side. |
| **Ketakutan yang dijawab UI** | "Angka ini dari mana?", "Kenapa produk A dan B tidak sebanding?", "Apakah ini prediksi?", "Berapa sesi saya terpakai?" |
| **Di luar layar ini** | Pengelolaan sesi & kuota (PB-21), harga & benefit paket (PB-15/20), data FFS sumber (PB-22), katalog (PB-24), perbandingan layanan Multi-APERD seperti minimal beli/biaya transaksi (PB-28), CMS editorial (PB-30). |

---

## 2. Arsitektur Informasi (IA)

```
Orca FFS Lab (workspace — split pane)
├─ Gate akses (server-side): Paket tanpa benefit · Sesi berakhir · Kuota habis
├─ Rail alat
│   ├─ T1 Kinerja & Risiko     (Return, Annualized, Volatilitas, Max Drawdown, Sharpe*)
│   ├─ T2 Perbandingan FFS     (2–3 produk, tanggal & sumber per nilai, urutan transparan)
│   ├─ T3 Pelacakan FFS        (≥2 snapshot produk sama, Δ absolut/relatif, NOT_COMPARABLE)
│   ├─ T4 DCA Simulator        (NAB historis, tanggal valuasi terlihat, biaya diungkap)
│   ├─ T5 Sonar Guard          (skenario hipotetis · Advanced Simulation = Premium)
│   ├─ T6 Market Pulse & Radar (Pulse · Monthly FFS & DCA Radar · Horizon Calibration)
│   └─ Riwayat Run             (immutable, fingerprint, label DEMO/ILUSTRATIF)
├─ Panel kerja (kontrol → hasil → disclaimer)
└─ Inspektur metodologi (panel kanan / bottom sheet mobile)
    └─ input · periode · sumber · environment · formula · versi · fingerprint
```
*Sharpe selalu `NOT_CALCULABLE` pada baseline karena seri risk-free belum disetujui (AC-13).

**Status hasil:** `COMPLETED` Lengkap · `PARTIAL` Parsial · `NOT_CALCULABLE` Tidak dapat dihitung · `NOT_COMPARABLE` Tidak sebanding · `MISSING` Tidak tersedia.

---

## 3. Sketsa Layout

### 3.1 Desktop (≥1024px) — Kinerja & Risiko
```
┌────────────────────────────────────────────────────────────────────────────────────┐
│ ▓ MODE DEMO / SIMULASI — data produk, NAB, FFS bersifat simulasi                    │
├────────────────────────────────────────────────────────────────────────────────────┤
│ [Logo OrcaPedia] (🔬 Orca FFS Lab)          (● Sesi aktif · sisa 2 dari 3)  (DP) Dimas│
├──────────────┬─────────────────────────────────────────────┬───────────────────────┤
│ ▣ Kinerja&Risiko │ Kinerja & Risiko                         │ 🔎 Inspektur metodologi│
│ ▢ Perbandingan   │ [Produk ▾ Samudra Dana Pend. Tetap]      │ Return kumulatif       │
│ ▢ Pelacakan FFS  │ Periode [3B][6B][1T*][2T][3T]            │ NAB awal   1.5xx,xx    │
│ ▢ DCA Simulator  │ Mulai [__/__/__]   Akhir [__/__/__]      │ NAB akhir  1.6xx,xx    │
│ ▢ Sonar Guard    │ [Lengkap] Data per 30 Nov 2026 · DEMO    │ Periode / n observasi  │
│ ▢ Pulse & Radar  │ ┌──────────┬──────────┬──────────┐       │ Sumber / Environment   │
│ ─────────────    │ │Return    │Return thn│Volatilit.│       │ Versi formula PERF-1.0 │
│ ▢ Riwayat Run(2) │ │ 6,41%    │ 6,41%    │ 2,10%    │       │ Rumus: (NAB akhir ÷    │
│                  │ ├──────────┼──────────┼──────────┤       │  NAB awal) − 1         │
│                  │ │Max DD    │Sharpe ⚑  │Observasi │       │ [Tutup]                │
│                  │ │−1,9%     │Tdk dpt   │ 247      │       └───────────────────────┘
│                  │ │          │dihitung  │          │
│                  │ └──────────┴──────────┴──────────┘       │
│                  │  ╭ grafik NAB (hover crosshair) ●puncak ●lembah
│                  │ [💾 Simpan ke Riwayat Run]               │
│                  │ ⚠ Kinerja masa lalu tidak menjamin …     │
└──────────────┴─────────────────────────────────────────────┘
```

### 3.2 Desktop — Perbandingan FFS
```
 [✓ Samudra RDPT] [✓ Nusantara Campuran] [✓ Garuda Saham] [ Kencana ] … (maks 3)
 Urutkan: [Expense ratio terendah ▾]   "Tidak dipengaruhi sponsor/komisi/referral"
 ⚠ Tanggal data produk berbeda — sel ⚑ berbeda dari mayoritas
 ┌──────────────────┬────────────┬────────────┬────────────┐
 │                  │ Samudra    │ Nusantara  │ Garuda     │
 │ Tanggal FFS      │ ⚑30 Sep 26 │ 30 Okt 26  │ 30 Okt 26  │
 │ AUM / Exp. ratio │ …          │ …          │ …          │
 │ Alokasi s/o/k    │ …          │ …          │ …          │
 │ Durasi           │ 3,1 th     │ Tdk tersedia│ Tdk tersedia│
 │ Return 12 bln    │ …          │ …          │ …          │
 │ Kualitas data    │ [Lengkap]  │ [Lengkap]  │ [Lengkap]  │
 └──────────────────┴────────────┴────────────┴────────────┘
 ▸ Metodologi perbandingan   Run ref: CMP-xxxxxxxx
```

### 3.3 Desktop — DCA Simulator (hasil)
```
 Produk ▾ · Kontribusi Rp[500.000] · [Bulanan|Mingguan] · Mulai · Akhir
 Kebijakan tanggal: NAB hari bursa berikutnya (maks 5 hari) · Biaya: tidak disertakan
 [▶ Jalankan Simulasi]
 [Lengkap] Run 1a2b3c4d · disimpan
 ┌ Total kontribusi ┬ Unit terakumulasi ┬ NAB valuasi akhir ┐
 ├ Nilai akhir historis ┼ Selisih nominal ┼ Penyesuaian tanggal ┤
 Grafik: ┈┈ kontribusi kumulatif  ── nilai historis
 ▸ Jadwal & tanggal valuasi (35)   ⚑ = tanggal digeser
```

### 3.4 Mobile (<640px)
```
┌─────────────────────────┐
│▓ MODE DEMO / SIMULASI   │
│[Logo]            (DP)   │
│(🔬Lab)                  │
│[Kinerja][Banding][Lacak]→ scroll horizontal (rail)
│ Produk ▾                │
│ [3B][6B][1T][2T][3T]    │
│ Mulai ▢   Akhir ▢       │
│ ┌────────┬────────┐     │
│ │Return  │Return  │ 2 kolom, tap kartu →
│ │Vol.    │Max DD  │ Inspektur muncul di bawah
│ └────────┴────────┘     │
│ ╭ grafik (sentuh/geser) │
│ [Simpan ke Riwayat Run] │
│ ⚠ Disclaimer            │
│ ▸ Inspektur metodologi  │
│ Footer + logo reverse   │
└─────────────────────────┘
        (◉ Kontrol Demo)
```
Tabel perbandingan/pelacakan: scroll horizontal dengan kolom label *sticky*.

---

## 4. Daftar Komponen UI

| # | Komponen | Aturan |
|---|---|---|
| C1 | **Demo Banner** | Navy + amber, wajib selama environment DEMO (AC-35, AC-49). |
| C2 | **Header + Logo horizontal** | Logo resmi, lencana "Orca FFS Lab", chip sesi (sisa kuota, read-only dari PB-21), chip pengguna + paket. |
| C3 | **Rail Alat** | Vertikal (desktop) / tab scroll (mobile); target ≥44px; `aria-current`. |
| C4 | **Product Selector** | Dari katalog; menampilkan jenis (RDPU/RDPT/Campuran/Saham). |
| C5 | **Period Chips + Date Input** | Validasi urutan & batas data (AC-06); pesan inline, bukan dialog. |
| C6 | **Metric Card** | Nilai `tabular-nums` + sub-info; klik → Inspektur. Varian `NOT_CALCULABLE` memuat alasan. |
| C7 | **Status Chip** | Lengkap / Parsial / Tidak dapat dihitung / Tidak sebanding / Tidak tersedia (amber/slate, tanpa merah). |
| C8 | **Line Chart (SVG)** | Hover/sentuh crosshair + tooltip, penanda amber puncak/lembah drawdown, `aria-label`. |
| C9 | **Comparison Table** | Kolom per produk, tanggal per kolom, penanda ⚑ ketidaksebandingan, "Tidak tersedia" ≠ 0. |
| C10 | **Sort Select** | Nama / Expense ratio terendah / AUM terbesar; catatan netralitas komersial. |
| C11 | **Snapshot Delta Table** | Δ absolut & relatif; baris `NOT_COMPARABLE`; bar alokasi A vs B. |
| C12 | **DCA Form** | Nominal (batas server), frekuensi, tanggal; kebijakan tanggal valuasi & pengungkapan biaya selalu terlihat. |
| C13 | **Schedule Table** | Tanggal jadwal vs tanggal valuasi, NAB, unit, kumulatif; ⚑ jika digeser. |
| C14 | **Scenario Controls** | Slider shock (batas server), horizon, toggle Advanced (Premium), alokasi ilustratif. |
| C15 | **Impact Bars** | Dampak hipotetis per kelas aset (amber untuk penurunan, bukan merah). |
| C16 | **Pulse Brief** | Ringkasan Dampak → Konteks Historis → Catatan Risiko; sumber, tanggal, reviewer. |
| C17 | **Radar Item** | Perubahan FFS & info biaya/promo APERD terverifikasi + tautan ke Pelacakan. |
| C18 | **Horizon Calibration** | Pilihan horizon + 3 pernyataan pemahaman → bahan refleksi netral. |
| C19 | **Inspektur Metodologi** | Panel kanan / bottom sheet; input, sumber, tanggal, formula, versi, fingerprint. |
| C20 | **Riwayat Run** | Daftar run immutable; label DEMO / DATA ILUSTRATIF; empty state dot-grid. |
| C21 | **Access Gate + Modal Sesi** | Alasan akses ditolak + CTA; konfirmasi "Menggunakan 1 dari 3 sesi (sisa 2 → 1)". |
| C22 | **Disclaimer Strip** | Amber, tampil di setiap hasil (AC-14, AC-33, AC-40, AC-53). |
| C23 | **Skeleton Loader** | Saat DCA/analisis berjalan; bukan spinner kosong. |
| C24 | **Footer + Logo reverse** | Disclaimer kepatuhan brand. |

---

## 5. Interactive States

| State | Kondisi | Tampilan |
|---|---|---|
| **Default (Plus, sesi aktif)** | Masuk, benefit valid | Kinerja & Risiko produk default; chip "Sesi aktif · sisa 2 dari 3". |
| **Logged-in** | Dimas, Plus/Premium | Chip pengguna + paket; Advanced Simulation terbuka hanya Premium. |
| **Akses: paket tanpa benefit** | Basic | Gate "belum termasuk paket Basic" + CTA paket Plus; tanpa data analisis (AC-03). |
| **Akses: sesi berakhir** | Sesi tutup | Gate + "Mulai Sesi Baru" → modal konfirmasi kuota (AC-01, 02, 05). |
| **Loading** | DCA berjalan | Skeleton kartu + grafik. |
| **Hasil Lengkap** | Data cukup | Kartu metrik + grafik + Inspektur. |
| **Hasil Parsial** | Ada gap 14 observasi | Chip Parsial + alert amber; tanpa pengisian data (AC-08). |
| **Tidak dapat dihitung** | Data < 20 observasi / periode < 365 hari / tanpa seri NAB / tanpa risk-free | Kartu menampilkan alasan spesifik (AC-08, 10, 13). |
| **Alert: periode tidak valid** | Awal ≥ akhir / > data terakhir | Alert inline di atas hasil (AC-06). |
| **Alert: tanggal FFS berbeda** | Produk dibandingkan beda tanggal | Alert + ⚑ per sel (AC-17). |
| **Alert: seri NAB tidak ada (DCA)** | Produk hanya punya snapshot | Alert + opsi "Pakai dataset DEMO ilustratif" (AC-29). |
| **Alert: rentang di luar data** | Mulai < data pertama | Tawaran "Gunakan rentang tersedia"; tanggal tidak digeser diam-diam. |
| **Tracking: riwayat kurang** | 1 snapshot | Empty state "Riwayat belum cukup" (AC-25). |
| **Tracking: NOT_COMPARABLE** | Definisi kategori berubah | Chip + penjelasan (AC-23). |
| **Fitur terkunci** | Advanced Sim di Plus | Kartu terkunci "tersedia di Premium" (AC-39). |
| **Konten ditarik** | Insight ditarik editor | Empty state "Insight ini sudah ditarik" (AC-48). |
| **Empty: Riwayat Run** | Belum ada run | Dot-grid + penjelasan. |
| **Disclaimer** | Semua hasil | Strip amber "Kinerja masa lalu tidak menjamin kinerja masa depan…". |

---

## 6. Copywriting (Bahasa Indonesia)

| Konteks | Teks |
|---|---|
| Banner demo | "MODE DEMO / SIMULASI — Seluruh produk, NAB, FFS, dan konten pada halaman ini adalah data simulasi." |
| Judul & sub | "Kinerja & Risiko — Lihat kinerja historis dan indikator risiko dari seri NAB. Deskriptif, bukan prediksi." |
| Sharpe NC | "Seri suku bunga bebas risiko yang disetujui belum tersedia. Tidak memakai angka bawaan." |
| Annualisasi NC | "Periode 170 hari kurang dari 365 hari minimum annualisasi." |
| Data kurang | "Hanya 12 observasi pada periode ini (minimum 20). Sistem tidak mengisi nilai yang hilang." |
| Parsial | "Ada jeda 14 observasi berurutan. Angka dihitung dari data yang tersedia tanpa pengisian atau interpolasi." |
| Perbandingan netral | "Urutan hanya mengikuti kriteria yang kamu pilih — tidak dipengaruhi sponsor, komisi, atau referral." |
| Tanggal beda | "Nilai FFS berasal dari tanggal yang tidak sama. Sistem tidak menyetarakan tanggal secara diam-diam." |
| Tracking NC | "Definisi kategori berubah antar-snapshot." |
| Tracking kosong | "Produk ini baru punya 1 snapshot FFS terpublikasi — kami tidak membuat data historis buatan." |
| DCA kebijakan | "Jika jadwal jatuh di hari tanpa NAB, dipakai NAB hari bursa berikutnya (maks. 5 hari kalender)." |
| DCA biaya | "Biaya tidak disertakan — data biaya produk belum tersedia/terverifikasi." |
| DCA tanpa seri | "Snapshot periodik bukan deret harga harian, jadi simulasi real tidak dijalankan." |
| Dataset demo | "DATASET DEMO ILUSTRATIF — angka memakai seri buatan, bukan NAB produk ini." |
| Sonar | "Alokasi ilustratif — bukan portofolio aktualmu. Kami tidak mengakses portofolio atau akun APERD-mu." |
| Sonar catatan | "Perhatikan bagaimana porsi saham, obligasi, dan kas membentuk ukuran dampak. Ini bukan pertanda apa yang akan terjadi." |
| Advanced lock | "Advanced Simulation tersedia di paket Premium. Akses ditentukan benefit paket aktif." |
| Modal sesi | "Menggunakan 1 dari 3 sesi FFS Lab bulan ini (sisa: 2 sesi → 1)." |
| Pulse risiko | "Ini penjelasan edukatif tentang mekanisme, bukan prediksi arah suku bunga dan bukan saran membeli atau menjual produk apa pun." |
| Radar | "Tidak memengaruhi urutan produk." |
| Disclaimer | "Kinerja masa lalu tidak menjamin kinerja masa depan. Hasil ini bersifat historis/hipotetis dan edukatif — bukan rekomendasi membeli, menjual, atau memilih produk." |

---

## 7. Rasional UX & Kepatuhan

1. **Traceability di setiap angka.** Kartu → Inspektur menampilkan input, tanggal, sumber, formula, versi, fingerprint (AC-09, 11, 12, 21, 41).
2. **Jujur soal batas data.** `NOT_CALCULABLE` dan `PARTIAL` tampil dengan alasan, tidak pernah 0 atau perkiraan.
3. **Tidak ada ranking/label "terbaik".** Urutan hanya dari kriteria transparan pilihan pengguna.
4. **Amber, bukan merah/hijau berkedip.** Penurunan dan peringatan memakai amber/slate untuk menghindari kecemasan dan kesan "sinyal trading".
5. **Skenario ≠ prediksi.** Parameter terlihat, alokasi ilustratif dilabeli, horizon tidak memproyeksikan pemulihan.
6. **Payung kepatuhan.** Tidak menghimpun dana, tidak ada tombol beli/jual, tidak ada akses portofolio pengguna, tidak membandingkan layanan APERD (itu PB-28).
7. **Ergonomi analitis (Dimas).** Split-pane, hover/sentuh grafik, Inspektur kanan; mobile memakai rail scroll dan bottom sheet.
8. **Aksesibilitas.** Navigasi keyboard, fokus terlihat, target sentuh ≥44px, `aria-live` pada workspace, status tidak bergantung warna, `prefers-reduced-motion`.
9. **Tipografi.** Plus Jakarta Sans (heading) + Inter (data); `tabular-nums` untuk NAB, persentase, unit, tanggal.

**Catatan implementasi:** Produk ("Samudra Dana Pendapatan Tetap", dst.) dan angka NAB/FFS adalah data fiktif buatan untuk demo. Formula (`PERF-1.0`, `DCA-1.0`, `SONAR-1.0`, `CMP-1.0`) hanyalah label ilustratif; metodologi final menunggu persetujuan Product Owner (termasuk nama final "Monthly FFS & DCA Radar", cadence, dan perilaku Horizon Calibration yang masih terbuka di US-23 §5.7).
