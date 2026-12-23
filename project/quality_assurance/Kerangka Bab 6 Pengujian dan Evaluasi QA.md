# Kerangka Lengkap Bab 6: Pengujian dan Evaluasi (Quality Assurance)

> **Catatan Penggunaan:** Dokumen ini disusun sebagai panduan operasional dan kerangka siap pakai untuk menulis **Bab 6 Pengujian dan Evaluasi** (bobot **16 / 100 poin**, bobot tertinggi di seluruh laporan UAS KIKD) agar memenuhi deskriptor **Level 4 (Sangat Baik)** pada [KRITERIA PENILAIAN, LEMBAR SKOR, DAN RUBRIK UAS.md](file:///c:/OrcaPedia/laporan/KRITERIA%20PENILAIAN,%20LEMBAR%20SKOR,%20DAN%20RUBRIK%20UAS.md). Seluruh temuan eksploratif mentah dari [Pengujian dan Evaluasi oleh Quality Assurance.docx](file:///c:/OrcaPedia/laporan/Pengujian%20dan%20Evaluasi%20oleh%20Quality%20Assurance.docx) dan [Pengujian dan Evaluasi oleh Quality Assurance lanjutan 1.docx](file:///c:/OrcaPedia/laporan/Pengujian%20dan%20Evaluasi%20oleh%20Quality%20Assurance%20lanjutan%201.docx) telah ditriase terhadap `US1–US30` dan `AC01–AC03` pada draf laporan [UAS KIKD KELOMPOK 7_21122026_1053_v2.docx](file:///c:/OrcaPedia/laporan/UAS%20KIKD%20KELOMPOK%207_21122026_1053_v2.docx) serta riwayat perbaikan aktual di [prompt-log.md](file:///c:/OrcaPedia/project/prompt-log.md).

---

## Metadata Proyek & Peta Kepatuhan Rubrik Bab 6

| Item | Keterangan |
| :--- | :--- |
| **Nama Aplikasi** | **OrcaPedia** (`https://orca-pedia.vercel.app/`) |
| **Repositori Kode** | `https://github.com/Samuelshtst/OrcaPedia` |
| **Penanggung Jawab Bab 6** | **Raymond Nugraha Situmorang (2406349700)** — *Quality Assurance* |
| **Benang Merah Kode** | `US1–US30` → `AC01-US1–AC03-US30` (90 AC) → `TC01-US1–TC05-US30` (108 TC baseline / 111 TC bila +3 TC Lanjutan 1) → `BUG01–BUG20` *(+ `BUG21–BUG23` Lanjutan 1)* → `UAT01-US2–UAT10-US29` |
| **Acuan Persona UAT** | 5 Persona pada [persona.md](file:///c:/OrcaPedia/product/general/persona.md): **Raka**, **Nadia**, **Dimas**, **Siti**, dan **Budi** |
| **Acuan Prosedur Uji** | [panduan-qa-manual.md](file:///c:/OrcaPedia/project/panduan-qa-manual.md) (9 modul uji end-to-end & smoke test 15 menit) |
| **Prinsip Keamanan Laporan** | Tidak mencantumkan kata sandi, kode OTP produksi, API key, token, atau *connection string* di dalam naskah laporan maupun dokumen ini (anti-penalti **D.3**). |

### Peta Kepatuhan Subbab Bab 6 terhadap Rubrik (Total 16 Poin)

| Kode | Subbab | Bobot | Syarat Wajib Level 4 (Sangat Baik) | Lampiran Pendukung |
| :---: | :--- | :---: | :--- | :--- |
| **6.1** | **Test Plan** | 3 | Ruang lingkup (diuji & tidak), strategi/jenis uji beserta alasan, lingkungan/browser/perangkat, data uji dummy, jadwal per sprint/gelombang & peran, kriteria lulus terukur. | Lampiran 6 |
| **6.2** | **Test Case** | 3 | Diturunkan dari AC (kolom `Dari AC` terisi), memakai teknik positif, negatif, batas nilai, dan partisi kelas data; langkah dan hasil diharapkan jelas serta dapat diulang. | Lampiran 7 |
| **6.3** | **Requirements Traceability Matrix (RTM)** | 3 | Setiap AC terpetakan ke TC, hasil, dan bug; cakupan (*coverage*) dan *pass rate* dihitung benar; AC yang belum teruji disebut beserta alasannya. | Lampiran 7 |
| **6.4** | **Hasil Eksekusi dan Bug Log** | 3 | Ringkasan per gelombang/sprint (total, pass, fail, blocked, pass rate) konsisten dengan RTM; bug berkode, ber-*severity*, punya langkah reproduksi, status, dan tautan ke TC/AC. | Lampiran 8 |
| **6.5** | **User Acceptance Test (UAT)** | 3 | Jumlah & profil responden sesuai persona; skenario tugas berkode `UATnn-USn`; kriteria diterima jelas; hasil per responden dan tindak lanjut tercatat. | Lampiran 9 |
| **6.6–6.7** | **Ringkasan, Keputusan Rilis & Checklist Keamanan** | 1 | Keputusan rilis didasarkan pada cakupan RTM, *pass rate*, bug terbuka, dan hasil UAT; checklist keamanan (data dummy, rahasia tidak di repo, *password* di-*hash*, validasi sisi server) terisi lengkap dengan bukti. | Lampiran 8–10 |

> [!IMPORTANT]
> **Catatan Sinkronisasi Versi Laporan (Wajib Dicek Sebelum Submit):**
> Draf laporan [UAS KIKD KELOMPOK 7_21122026_1053_v2.docx](file:///c:/OrcaPedia/laporan/UAS%20KIKD%20KELOMPOK%207_21122026_1053_v2.docx) (disusun 21–22 Desember 2026) mencatat **90 AC**, **108 TC**, dan **20 bug (`BUG01–BUG20`)**. Setelah itu, dokumen [Pengujian dan Evaluasi oleh Quality Assurance lanjutan 1.docx](file:///c:/OrcaPedia/laporan/Pengujian%20dan%20Evaluasi%20oleh%20Quality%20Assurance%20lanjutan%201.docx) menghasilkan **3 temuan tambahan (`BUG21–BUG23`)** yang seluruhnya telah diperbaiki dan berstatus **`Closed` pada 23 Desember 2026**.
>
> Anda memiliki dua opsi konsisten:
> - **Opsi 1 (Tetap Baseline v2 — 20 Bug):** Pertahankan angka `BUG01–BUG20` dan `108 TC` agar selaras dengan seluruh bab pada `v2.docx`, dan tempatkan `QA-18` s.d. `QA-20` sebagai catatan pemeliharaan pasca-rilis (*post-release regression*).
> - **Opsi 2 (Mutakhirkan ke 23 Bug & 111 TC):** Jika Anda memasukkan `BUG21–BUG23` ke Tabel Bug Log utama Bab 6.4 dan menambahkan 3 TC regresi (`TC05-US29`, `TC04-US15`, `TC04-US4`), **perbarui seluruh angka secara serempak** pada **Abstrak (A.2), Bab 6.3, Bab 6.4, Bab 6.6, Bab 7.2, Bab 8.1, serta Lampiran 7 dan Lampiran 8** agar tidak melanggar aturan ketertelusuran rubrik.

---

## Bagian A — Triase Lengkap Temuan Kedua File `.docx` terhadap `US` & `AC`

Seluruh **20 butir catatan/tangkapan layar** (17 butir dari file utama + 3 butir dari file lanjutan 1) telah ditriase terhadap spesifikasi `US1–US30` dan `AC01–AC03`:

| Kategori Hasil Triase | Jumlah Butir | Keterangan |
| :--- | :---: | :--- |
| **Bug Valid — Terpetakan ke `BUG01–BUG20`** | **11** | `QA-01` s.d. `QA-11`, plus `QA-17` (masukan UX/bug minor badge `Selesai`). |
| **Bug Valid / Penyempurnaan UX — Lanjutan 1 (`BUG21–BUG23`)** | **3** | `QA-18`, `QA-19`, dan `QA-20` (ditindaklanjuti & ditutup pada 23 Des 2026). |
| **Bukan Bug (*By Design* / Data Simulasi DEMO)** | **5** | `QA-12` s.d. `QA-16` (perilaku sesuai `BR-38`, `PRD §5.8`, dan uji *empty state*). |
| **Total Butir Triase** | **20** | *Catatan: `QA-05` dan `QA-03` memuat kombinasi bug valid sekaligus klarifikasi desain fitur; `QA-06` dan `QA-09` masing-masing menghasilkan 2 kode bug berbeda.* |

### Tabel Triase Lengkap `QA-01` s.d. `QA-20`

| ID Triase | Sumber (File & Hal.) | Rute / Modul | Ringkasan Temuan / Pertanyaan QA | Pemetaan US & AC | Klasifikasi Triase | Tautan Bug Log & Status Aktual |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| **QA-01** | File 1, Hal. 1 atas | `/my-library` | *"trs ini ditaham knp ya??"* — Menampilkan 4 kartu demo *hardcoded* (`LU-33`, `LU-35`, `LU-36`, `LU-37`) berstatus `Ditangguhkan`/`Dicabut`/`Akses ditahan` dan badge `Basic` pada akun Premium. | `US16 (AC01-US16)`, `US13 (AC02-US13)` | **Bug Valid (Sedang)** | `BUG12` — **Closed** (21–22 Des 2026; fixture *hardcoded* dibersihkan saat `/api/my-library` kosong). |
| **QA-02** | File 1, Hal. 1 bawah | `/belajar/level-3/[slug]` | *"utk level 3 emng kuis nya bgtu apa hrusnya ada kyk di level 1 yak?"* — Hanya tampil teks statis menyebut `PB-14` tanpa CTA kuis, disertai panel `LU-37` berstatus `Akses ditahan`. | `US13 (AC02-US13)`, `US14 (AC03-US14)` | **Bug Valid (Sedang)** | `BUG12` & `BUG18` — **Closed** (CTA diarahkan ke `/belajar/progres/[slug]`; kode `PB-14` dihapus dari UI). |
| **QA-03** | File 1, Hal. 2–3 atas | `/belajar/level-2` & `/video` | *"ni video level 2 emng gk mutar atau gmn?"* & pertanyaan perbedaan fitur `/video` vs Level 1–3. | `US12 (AC03-US12)`, `US10 (AC01–AC02-US10)` | **Bug Valid (Sedang) + Klarifikasi Fitur** | `BUG11` — **Closed** (placeholder statis diganti `PreviewVideoPlayer` interaktif; `/video` adalah katalog video terpusat L1–L3; badge `Jalur belajar demo` di-gate). |
| **QA-04** | File 1, Hal. 3 bawah–4 atas | `/hasil-profil` & `/dashboard` | Profil sudah dievaluasi (`Konservatif / Belum Siap Berinvestasi`), tetapi Dashboard tetap menampilkan *"Asesmen profil risiko belum selesai"*. | `US7 (AC01-US7, AC03-US7)`, `US8 (AC01–AC02-US8)` | **Bug Valid (Tinggi)** | `BUG03` — **Closed** (disambungkan penuh ke API DB; bug pencocokan `option.id` vs `option.code` diperbaiki). |
| **QA-05** | File 1, Hal. 4 bawah & Hal. 7 | `/dashboard` & `/foundation` | Level 1 Bagian A sudah dikerjakan 100%, tetapi progres Dashboard masih `0% (0 dari 5 materi)`, hanya 1 unit berlabel `Selesai`, dan pertanyaan mengapa hanya 3 unit masuk Dashboard. | `US14 (AC01-US14, AC03-US14)`, `US11 (AC02-US11)`, `US8 (AC01-US8, AC03-US8)` | **Bug Valid (Tinggi) + Klarifikasi Desain** | `BUG04` & `BUG17` — **Closed** (kalkulasi progres DB disinkronkan; Dashboard memang menampilkan 5 unit jalur personal: 3 L1 + 2 L2, diperjelas dengan counter `X dari 12 unit selesai` di `/foundation`). |
| **QA-06** | File 1, Hal. 5 | `/ffs-lab` & `/katalog` | Spinner *"Menyiapkan workspace..."* berputar terus & tombol cek ketersediaan APERD buntu tanpa halaman tujuan. | `US21 (AC02-US21)`, `US27 (AC01-US27)` | **2 Bug Valid (Tinggi & Sedang)** | `BUG07` (auto-ready `INITIALIZING → ACTIVE`) & `BUG10` (tautan ke `/aperd` + mapping 11/12 produk) — **Closed**. |
| **QA-07** | File 1, Hal. 8 atas | `/katalog/[id]/lanjut` | Perpindahan APERD terblokir dengan kode `REFERRAL_CONFIG_UNAVAILABLE` (*"Konfigurasi referral belum tersedia atau menunggu persetujuan mitra"*). | `US29 (AC02-US29)` | **Bug Valid (Tinggi — Seed DB Produksi)** | `BUG09` / `BUG10` — **Closed** (auto-bootstrap `demo-referral-bootstrap.ts` untuk `APERD_A..E` `APPROVED` di mode `DEMO`). |
| **QA-08** | File 1, Hal. 8 bawah & Hal. 9 | `/katalog/[id]` → `/ffs-lab` | Memilih *"Sim Pasar Uang Harian"* dari katalog, tetapi FFS Lab membuka *"RD Pasar Uang Nusantara Likuid"*; Ringkasan FFS di detail produk berstatus *"Tidak tersedia pada sumber"*. | `US25 (AC01-US25, AC03-US25)`, `US21 (AC03-US21)`, `US22 (AC01-US22)` | **Bug Valid (Tinggi)** | `BUG09` — **Closed** (katalog ↔ FFS Lab disatukan, `?productId=` didukung, dan `demo-ffs-bootstrap.ts` mengisi 12 produk). |
| **QA-09** | File 1, Hal. 10 atas, 11 bawah, 12 | `/ffs-lab/analysis` | Seluruh tab analisis `NOT_CALCULABLE` (*"Seri NAB historis produk ini belum tersedia"*), Sonar Behavioral Guard belum ada produk, Perbandingan FFS & DCA kosong. | `US22 (AC01-US22)`, `US23 (AC01–AC03-US23)` | **Bug Valid (Tinggi)** | `BUG09` & `BUG14` — **Closed** (auto-bootstrap 24 snapshot + ≥700 titik NAB/produk; preset `1T` dimundurkan menjadi 367 hari). |
| **QA-10** | File 1, Hal. 10 bawah | `/katalog/[id]` (sidebar APERD) | Klik *"Lanjut ke APERD"* hanya memunculkan toast di pojok kanan atas tanpa berpindah ke halaman handoff. | `US25 (AC03-US25)`, `US29 (AC01-US29)` | **Bug Valid (Sedang)** | `BUG10` — **Closed** (`handleConfirmHandoff` kini memanggil `router.push` ke `/katalog/[id]/lanjut`). |
| **QA-11** | File 1, Hal. 11 atas | `/katalog/filter-risiko` | Menampilkan *"Penyaringan personal sedang nonaktif — Aturan penyaringan belum siap"* dan label risiko tidak tersedia pada sumber. | `US26 (AC01-US26)` | **Bug Valid (Tinggi)** | `BUG09` & `BUG18` — **Closed** (`demo-risk-filter-bootstrap.ts` menerbitkan `PRODUCT_FILTER_DEMO_V1` & kode internal dihumanisasi). |
| **QA-12** | File 1, Hal. 13 atas | `/katalog/[id]/lanjut` | *"Kenapa gambar diatas pelacakan konversinya tidak didukung mitra"* pada `APERD Contoh B`. | `US29 (AC03-US29)`, PRD §5.8 poin 10 | **Bukan Bug (*By Design*)** | Dikonfirmasi sesuai rancangan: *conversion tracking* hanya aktif bila didukung perjanjian & integrasi resmi mitra. |
| **QA-13** | File 1, Hal. 13 bawah | `/katalog/[id]/aperd` (Sim Saham Indeks Kompas) | *"Kenapa gambar diatas APERD Contoh A menunggu verifikasi"*. | `US27 (AC02-US27)`, `BR-38` | **Bukan Bug (*By Design* / Data DEMO)** | Dikonfirmasi sesuai aturan: data belum terverifikasi tidak boleh diklaim `Tersedia`. |
| **QA-14** | File 1, Hal. 14 atas | `/katalog/[id]/aperd` (`PRD-0012-SIM`) | *"Kenapa gambar diatas belum ada APERD terverifikasi untuk produk ini"* pada Sim Saham Sektor Konsumsi. | `US27 (AC01-US27)` | **Bukan Bug (*By Design* / Uji Empty State)** | `PRD-0012-SIM` sengaja tidak diberi mapping APERD untuk memverifikasi *empty state* jujur. |
| **QA-15** | File 1, Hal. 14 bawah | `/katalog/[id]/aperd` (`PRD-0004-SIM`) | *"Kenapa gambar diatas ada yang menunggu verifikasi dan perlu pembaruan"* (APERD C & APERD D). | `US27 (AC02–AC03-US27)` | **Bukan Bug (*By Design* / Data DEMO)** | Menampilkan 4 status verifikasi berbeda dan pengecekan tanggal kedaluwarsa saat baca (`valid_until <= now`). |
| **QA-16** | File 1, Hal. 15 atas & bawah | `/katalog/[id]/aperd` | APERD D `Menunggu verifikasi` (Sim Pasar Uang Likuid) & APERD C `Tidak tersedia` (Sim Campuran Berimbang Asia). | `US27 (AC02-US27)` | **Bukan Bug (*By Design* / Data DEMO)** | Tidak semua APERD menyediakan seluruh produk reksa dana; status merefleksikan pemetaan per pasangan produk–APERD. |
| **QA-17** | File 1, Hal. 16 | `/belajar/level-2` & `/belajar/level-3` | Unit sudah selesai 100% di dalam, tetapi kartu katalog luar Level 2 & Level 3 belum menampilkan badge `Selesai` seperti Level 1. | `US12 (AC03-US12)`, `US13 (AC01-US13)`, `US14 (AC03-US14)` | **Bug Valid / Masukan UX (Rendah)** | `BUG16` — **Closed** (helper `buildUnitProgressBySlug` + pil ringkasan & badge `Selesai` / `Progres · XX%`). |
| **QA-18** | File 2, Hal. 1 | `/katalog/[id]` → `/katalog/[id]/lanjut` | Pada detail produk `APERD Contoh E` berstatus `Tersedia`, tetapi saat dipilih diblokir `PARTNER_GATE_NOT_APPROVED`. | `US27 (AC02-US27)`, `US29 (AC02–AC03-US29)` | **Bug Valid (Sedang)** | `BUG21` *(Lanjutan 1)* — **Closed** (23 Des 2026: `policy-ref.ts`, `handoff-service.ts`, & `db/seed.ts` diselaraskan ke `ACTIVE` / `APPROVED`). |
| **QA-19** | File 2, Hal. 2 atas | `/paket` | Pertanyaan alur *downgrade* paket saat pengguna aktif berada di `Premium`. | `US15 (AC02-US15)`, `US17 (AC02-US17)`, `US20 (AC03-US20)`, `BR-26` | **By Design (Manual Renewal) + Penyempurnaan UX (Rendah)** | `BUG22` *(Lanjutan 1)* — **Closed** (23 Des 2026: tombol informatif `"Cara kembali ke Free"` / `"Cara pindah ke <Paket>"`, modal panduan + `activePeriod.endsAt` + tautan `/akun/langganan`). |
| **QA-20** | File 2, Hal. 2 bawah | `/akun` (Kontak Utama) | *"kenapa hanya email saja kontaknya, pada saat aku isi nomor hp yg muncul email juga"* — Ekspektasi tampil 2 kontak sekaligus. | `US4 (AC02-US4)`, `US2 (AC01-US2)` | **By Design (1 Kontak Utama) + 2 Bug Minor (`double-masking` & `resendOtp`)** | `BUG23` *(Lanjutan 1)* — **Closed** (23 Des 2026: flag `isMasked` & `formatPendingContact`, endpoint `PATCH /api/account/contact-change` cooldown 60 dtk + audit log `RESEND`, microcopy diperjelas). |

---

## Bagian B — Kerangka & Template `6.1 Test Plan` (Bobot 3)

### 6.1.1 Ruang Lingkup dan Strategi Pengujian

- **Dalam Ruang Lingkup (*In-Scope*):** Seluruh 30 *user story* (`US1–US30`), 90 *acceptance criteria* (`AC01-US1` s.d. `AC03-US30`), 38 rute halaman Next.js, 122 API route (khususnya endpoint sensitif pembayaran, autentikasi, progres, dan 18 endpoint admin), serta 5 rute RBAC khusus staf (`/admin`, `/foundation/editorial`, `/education/editorial`, `/video/editorial`, `/belajar/level-3/preview-config`).
- **Di Luar Ruang Lingkup (*Out-of-Scope*):** Uji beban konkurensi skala produksi (*load/stress testing*), transaksi uang sungguhan melalui *payment gateway* komersial, serta pengiriman data pribadi/rujukan nyata ke APERD mitra (di luar batas MVP akademik).
- **Strategi Pengujian 5 Lapis (beserta alasan):**
  1. **Pengujian Fungsional Kotak Hitam (*Black-Box*):** Positif, negatif, batas nilai, dan partisi kelas data untuk memastikan tiap `AC` teruji biner (lulus/gagal).
  2. **Pengujian Integrasi Domain Otomatis:** Skrip terisolasi (`verify-pb20` s.d. `verify-pb28`, `verify-phase1-2`, `verify-phase3-6`) guna memverifikasi transaksi atomik, idempotency webhook/pembayaran, dan isolasi lingkungan `DEMO` terhadap `LIVE`.
  3. **Pengujian RBAC & Keamanan SSR:** Uji negatif akses `USER` terhadap 5 rute staf (termasuk inspeksi *View Page Source* / *Network Document*) dan 18 API admin.
  4. **Pengujian Responsivitas & Aksesibilitas:** Verifikasi tata letak tanpa *horizontal overflow* di lebar `375 × 812` (`document.documentElement.scrollWidth <= window.innerWidth`), tinggi sentuh `min-h-[48px]`, dan navigasi *keyboard* (`Tab`/`Enter`/`Esc`).
  5. **User Acceptance Test (UAT):** Evaluasi pengalaman pengguna nyata bersama 5 responden perwakilan persona (`R1–R5`).

### 6.1.2 Lingkungan, Perangkat, dan Data Uji Dummy

| Parameter | Spesifikasi |
| :--- | :--- |
| **Lingkungan Produksi Demo** | `https://orca-pedia.vercel.app/` (Vercel + Neon PostgreSQL, mode `NEXT_PUBLIC_APP_MODE=live_like_demo`) |
| **Lingkungan Lokal** | `http://localhost:3000` (SQLite terisolasi untuk uji migrasi & regresi pra-deploy) |
| **Peramban & Resolusi** | Google Chrome Desktop (`1280 × 800 px`) & Device Toolbar Mobile (`375 × 812 px`) |
| **Alat Bantu Inspeksi** | Chrome DevTools (`Console`, `Network`, `View Page Source`), TypeScript (`tsc --noEmit`), ESLint v9, `next build` |
| **Data Produk Dummy** | 12 produk simulasi (`PRD-0001-SIM` s.d. `PRD-0012-SIM`) dan 5 mitra `APERD Contoh A–E` |
| **Akun Peran Uji (Anonim)** | Tamu (*Guest*), `USER` Free, `USER` Plus, `USER` Premium (pasca-upgrade checkout demo), `PENDING_VERIFICATION`, `SUSPENDED`, `ADMIN`, `REVIEWER`, `CONTENT_MANAGER` *(kredensial disimpan internal di [panduan-qa-manual.md](file:///c:/OrcaPedia/project/panduan-qa-manual.md), tidak ditulis dalam laporan)* |

### 6.1.3 Jadwal per Gelombang, Peran, dan Kriteria Lulus (*Exit Criteria*)

| Gelombang / Fase | Tanggal | Fokus Kegiatan | Peran Terlibat |
| :--- | :--- | :--- | :--- |
| **Gelombang 1: Baseline Audit** | 21 Des 2026 (pagi) | Audit E2E 38 rute & pengumpulan catatan QA eksploratif (File 1). | QA, Vibe Coder |
| **Gelombang 2: Pasca-Perbaikan Awal** | 21 Des 2026 (malam) | Uji ulang penyatuan langganan PB-20, auto-bootstrap katalog/FFS/filter, dan RBAC awal. | QA, Vibe Coder |
| **Gelombang 3: Regresi Final & UAT** | 22 Des 2026 | Regresi penuh pasca-commit `7029b36` (6 fase perbaikan) + sesi UAT 5 responden (`R1–R5`). | QA, Seluruh Tim, Responden |
| **Gelombang 4: Regresi Lanjutan 1** | 23 Des 2026 | Verifikasi ulang 3 temuan lanjutan (`QA-18`–`QA-20`: `APERD Contoh E`, UX turun paket `/paket`, & kontak utama `/akun`). | QA, Vibe Coder |

**Kriteria Masuk (*Entry Criteria*):** Aplikasi ter-deploy (`Ready`) di URL target, database demo ter-bootstrap/seed, dan seluruh skrip uji statis siap dijalankan.

**Kriteria Lulus (*Exit Criteria*):**
- [ ] Cakupan *Requirements Traceability Matrix* (RTM) = **100%** untuk seluruh 90 AC MVP.
- [ ] *Pass Rate* uji regresi final **≥ 95%**.
- [ ] Bug terbuka berkeparahan **Kritis** atau **Tinggi** = **0**.
- [ ] Tingkat penyelesaian tugas UAT (*Task Completion Rate*) **≥ 90%**.
- [ ] Pemeriksaan `tsc --noEmit`, `npm run lint`, dan `npm run build` lulus dengan **0 error**.

---

## Bagian C — Kerangka & Template `6.2 Test Case` (Bobot 3)

### Konvensi Kode & Teknik Desain Test Case
- **Format Kode:** `TCnn-USn` (contoh: `TC01-US14` = *test case* ke-1 untuk *User Story* 14).
- **Teknik Wajib:**
  - **Positif:** Alur utama (*happy path*) dengan data sah.
  - **Negatif:** Masukan salah, akses tanpa hak (RBAC), atau status akun terblokir.
  - **Batas Nilai (*Boundary Value*):** Ambang `≤ 99%` vs `100%` artikel, `≥ 90%` video, `≥ 70%` kuis, kuota L2 ke-3, dan preset `1T ≥ 365 hari`.
  - **Partisi Kelas Data (*Equivalence Partitioning*):** Kelas paket (`Free`/`Basic`/`Plus`/`Premium`), status akun, serta 4 status pemetaan APERD.

### Template Kosong Test Case (Salin untuk Penambahan Kasus Uji)

| Kode TC | Dari AC | US / Rute | Teknik Uji | Prasyarat & Data Uji | Langkah Uji | Hasil Diharapkan | Hasil Aktual | Status | Bukti |
| :---: | :---: | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| `TCxx-USn` | `ACxx-USn` | `USn` (`/rute`) | Positif / Negatif / Batas Nilai / Partisi | Akun peran X, data Y | 1. ...<br>2. ...<br>3. ... | Kriteria lulus terukur | Hasil di peramban/API | `Pass` / `Fail` / `Blocked` | Screenshot / Log |

### Tabel Contoh Test Case Representatif (21 Kasus: 18 Baseline v2 + 3 Regresi Lanjutan 1)

| Kode TC | Dari AC | US / Rute | Teknik Uji | Skenario Uji Ringkas | Hasil Diharapkan | Status |
| :---: | :---: | :--- | :--- | :--- | :--- | :---: |
| `TC03-US1` | `AC03-US1` | `US1` (`/`) | Negatif/Konten | Buka modal FAQ, S&K, dan Kebijakan Privasi dari footer. | 0 teks `[Sesuaikan: ...]`; tab FAQ menampilkan `FAQ Pengguna OrcaPedia`. | Pass |
| `TC01-US2` | `AC03-US2` | `US2` (`/daftar`) | Positif | Registrasi akun baru dan verifikasi OTP demo 6 digit (berlaku 5 menit). | Akun aktif & sesi JWT `httpOnly` terbentuk. | Pass |
| `TC02-US3` | `AC02-US3` | `US3` (`/masuk`) | Negatif | Uji masuk dengan akun `PENDING_VERIFICATION` dan `SUSPENDED`. | Ditolak masuk dengan pesan status `Menunggu Verifikasi` / ditangguhkan yang jelas. | Pass |
| `TC01-US4` | `AC01-US4` | `US4` (`/akun`) | Positif | Ubah nama lengkap & preferensi persetujuan, simpan, lalu muat ulang (`F5`). | Perubahan tersimpan permanen di basis data. | Pass |
| **`TC04-US4`** *(Lanjutan 1)* | `AC02-US4` | `US4` (`/akun`) | Positif/Negatif/Batas | Ajukan ganti kontak utama (Email → Nomor HP), cek tampilan masking, lalu klik **Kirim ulang OTP**. | Tidak ada *double-masking*; tombol memanggil `PATCH /api/account/contact-change` dengan cooldown 60 detik; kontak lama tetap aktif sebelum OTP baru valid. | Pass |
| `TC01-US5` | `AC01-US5` | `US5` (`/asesmen`) | A11y/Positif | Periksa radio button & navigasi keyboard (`Tab`/panah) pada 6 soal asesmen. | Tidak ada radio bersarang; fokus keyboard terlihat jelas. | Pass |
| `TC02-US7` | `AC01-US7` | `US7` (`/hasil-profil`) | Positif | Bandingkan kartu profil risiko & kesiapan finansial dengan jawaban aktual. | Kedua kartu terpisah dan sesuai jawaban asesmen (bukan *hardcoded*). | Pass |
| `TC03-US8` | `AC03-US8` | `US8` (`/dashboard`) | Positif | Klik seluruh tautan kartu unit jalur belajar dari Dashboard. | Seluruh tautan valid menuju `/belajar/progres/[slug]` (0 halaman 404). | Pass |
| `TC03-US11` | `AC03-US11` | `US11` (`/foundation/editorial`) | Negatif/RBAC | Akses rute editorial dengan sesi `USER` biasa. | Ditolak; menampilkan layar `Akses Khusus Staf`. | Pass |
| `TC01-US12` | `AC01-US12` | `US12` (`/belajar/level-2`) | Batas Nilai | Buka 3 unit berbeda dengan akun `Free`, lalu buka ulang unit ke-1. | Cooldown 5 jam aktif setelah unit ke-3; *re-access* unit ke-1 gratis. | Pass |
| `TC04-US12` | `AC03-US12` | `US12` (`/belajar/level-2`) | Batas/UI | Uji lebar halaman pada viewport seluler `375 × 812`. | `document.documentElement.scrollWidth <= window.innerWidth` (tanpa *overflow*). | Pass |
| `TC01-US14` | `AC01-US14` | `US14` (`/belajar/progres/...`) | Batas Nilai | *Drag scrollbar* artikel hingga dasar tanpa menekan **Tandai Selesai**. | Progres artikel tertahan `≤ 99%` & ring progres unit tetap `0%`. | Pass |
| `TC02-US14` | `AC02-US14` | `US14` (`/belajar/progres/...`) | Batas Nilai | Putar video hingga `≥ 90%`, lalu tekan tombol putar ulang (*replay*). | Video tercatat selesai & dapat diputar ulang normal. | Pass |
| **`TC04-US15`** *(Lanjutan 1)* | `AC02-US15` | `US15` (`/paket`) | Positif/UX | Sebagai pengguna `Premium`, klik tombol turun paket (`Cara kembali ke Free`). | Modal panduan menjelaskan mekanisme perpanjangan manual tanpa auto-debit, menampilkan tanggal berakhir periode aktif (bila ada), catatan My Library, dan tombol ke `/akun/langganan`. | Pass |
| `TC01-US19` | `AC01-US19` | `US19` (`/api/payments/webhook`) | Negatif/Keamanan | Kirim webhook dengan *signature* HMAC salah dan nominal tidak cocok. | Ditolak (`REJECTED_SIGNATURE` / `REJECTED_MISMATCH`); akses berbayar tetap terkunci. | Pass |
| `TC02-US20` | `AC01-US20` | `US20` (`/akun/langganan`) | Positif/Integrasi | Upgrade `Free → Plus → Premium` via `/checkout` & `/pembayaran`. | Seluruh 6 modul membaca paket aktif seragam dari `getActiveSubscriptionSnapshot`. | Pass |
| `TC02-US21` | `AC02-US21` | `US21` (`/ffs-lab`) | Positif | Buka `/ffs-lab` sebagai pengguna `Plus` di mode `live_like_demo`. | Otomatis beralih dari `INITIALIZING` ke `ACTIVE` tanpa macet di spinner. | Pass |
| `TC02-US23` | `AC01-US23` | `US23` (`/ffs-lab/analysis`) | Batas Nilai | Pilih preset `1T` pada tab **Kinerja & Risiko**. | Rentang `≥ 365 hari` (mulai `28 Nov 2025`, 367 hari) & `Return tahunan` terhitung. | Pass |
| `TC01-US27` | `AC01-US27` | `US27` (`/katalog/[id]/aperd`) | Partisi Kelas | Cek pemetaan APERD untuk `PRD-0001-SIM` dan `PRD-0012-SIM`. | `PRD-0001-SIM` menampilkan 3 APERD; `PRD-0012-SIM` menampilkan *empty state*. | Pass |
| **`TC05-US29`** *(Lanjutan 1)* | `AC02-US29` | `US29` (`/katalog/[id]/lanjut`) | Positif/Integrasi | Pilih `APERD Contoh E` yang berstatus `Tersedia` lalu lanjutkan ke halaman handoff. | Tidak lagi terblokir `PARTNER_GATE_NOT_APPROVED`; lolos cek kelayakan & menampilkan opsi rujukan sesuai kebijakan mitra `ACTIVE`. | Pass |
| `TC01-US30` | `AC01-US30` | `US30` (`/admin`) | Negatif/SSR RBAC | Akses `/admin` sebagai `USER` dan periksa *View Page Source* (`Ctrl+U`). | 0 kebocoran HTML konsol admin ke respons klien. | Pass |

---

## Bagian D — Kerangka & Template `6.3 Requirements Traceability Matrix (RTM)` (Bobot 3)

### Rumus Metrik Wajib di Bab 6.3
$$\text{Cakupan Pengujian (AC Coverage)} = \frac{\text{Jumlah AC yang memiliki } \ge 1 \text{ Test Case}}{\text{Total AC}} \times 100\%$$

$$\text{Tingkat Kelulusan (Pass Rate)} = \frac{\text{Jumlah Test Case berstatus Pass}}{\text{Total Test Case yang dieksekusi}} \times 100\%$$

**Perhitungan Baseline (v2 — 90 AC, 108 TC):**
- **AC Coverage:** `(90 ÷ 90) × 100% = 100,00%`
- **Pass Rate Gelombang 1:** `(80 ÷ 108) × 100% = 74,07%`
- **Pass Rate Gelombang 2:** `(95 ÷ 108) × 100% = 87,96%`
- **Pass Rate Gelombang 3 (Regresi Final):** `(108 ÷ 108) × 100% = 100,00%`
- *(Catatan bila Opsi 2 dipilih — +3 TC Regresi Lanjutan 1 menjadi 111 TC: Pass Rate Gelombang 4 = `111 ÷ 111 = 100,00%`)*

### Template RTM Rinci per Baris AC (Untuk Lampiran 7)

| Kode US | Kode AC | Ringkasan AC | Kode TC | Status Eksekusi | Kode Bug Terkait | Kode UAT | Alasan Jika Belum Teruji |
| :---: | :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| `USn` | `AC01-USn` | ... | `TC01-USn` | `Pass` / `Fail` / `Blocked` | `-` / `BUGxx` | `-` / `UATxx-USn` | `-` (isi alasan bila belum teruji) |

### Tabel Ringkasan RTM Lengkap `US1–US30` (90 AC, 108 TC Baseline)

| User Story / AC | Test Case | Hasil Final | Terkait Bug *(+ Lanjutan 1)* | UAT |
| :--- | :--- | :---: | :--- | :--- |
| `US1 (AC01–03)` | `TC01–TC04-US1` | Pass (4/4) | `BUG05` (Closed) | `UAT01` / `UAT10` |
| `US2 (AC01–03)` | `TC01–TC04-US2` | Pass (4/4) | - | `UAT01-US2` |
| `US3 (AC01–03)` | `TC01–TC03-US3` | Pass (3/3) | - | `UAT01-US2` |
| `US4 (AC01–03)` | `TC01–TC03-US4` *(+ `TC04-US4`)* | Pass (3/3) | `BUG13` *(+ `BUG23` Lanjutan 1)* (Closed) | - |
| `US5 (AC01–03)` | `TC01–TC03-US5` | Pass (3/3) | `BUG19` (Closed) | `UAT02-US5` |
| `US6 (AC01–03)` | `TC01–TC03-US6` | Pass (3/3) | - | `UAT02-US5` |
| `US7 (AC01–03)` | `TC01–TC03-US7` | Pass (3/3) | `BUG03` (Closed) | `UAT02-US5` |
| `US8 (AC01–03)` | `TC01–TC03-US8` | Pass (3/3) | `BUG17` (Closed) | `UAT03-US8` |
| `US9 (AC01–03)` | `TC01–TC03-US9` | Pass (3/3) | - | - |
| `US10 (AC01–03)` | `TC01–TC03-US10` | Pass (3/3) | - | - |
| `US11 (AC01–03)` | `TC01–TC04-US11` | Pass (4/4) | `BUG01` (Closed) | `UAT04-US14` |
| `US12 (AC01–03)` | `TC01–TC04-US12` | Pass (4/4) | `BUG06`, `BUG11`, `BUG16` (Closed) | `UAT05-US12` |
| `US13 (AC01–03)` | `TC01–TC04-US13` | Pass (4/4) | `BUG12` (Closed) | - |
| `US14 (AC01–03)` | `TC01–TC04-US14` | Pass (4/4) | `BUG04`, `BUG15` (Closed) | `UAT04-US14` |
| `US15 (AC01–03)` | `TC01–TC03-US15` *(+ `TC04-US15`)* | Pass (3/3) | `BUG20` *(+ `BUG22` Lanjutan 1)* (Closed) | `UAT06-US15` |
| `US16 (AC01–03)` | `TC01–TC03-US16` | Pass (3/3) | - | `UAT06-US15` |
| `US17 (AC01–03)` | `TC01–TC03-US17` | Pass (3/3) | - | `UAT06-US15` |
| `US18 (AC01–03)` | `TC01–TC03-US18` | Pass (3/3) | - | `UAT07-US19` |
| `US19 (AC01–03)` | `TC01–TC04-US19` | Pass (4/4) | - | `UAT07-US19` |
| `US20 (AC01–03)` | `TC01–TC04-US20` | Pass (4/4) | `BUG02` (Closed) | `UAT07-US19` |
| `US21 (AC01–03)` | `TC01–TC04-US21` | Pass (4/4) | `BUG07` (Closed) | `UAT08-US23` |
| `US22 (AC01–03)` | `TC01–TC04-US22` | Pass (4/4) | `BUG09` (Closed) | `UAT08-US23` |
| `US23 (AC01–03)` | `TC01–TC04-US23` | Pass (4/4) | `BUG14` (Closed) | `UAT08-US23` |
| `US24 (AC01–03)` | `TC01–TC04-US24` | Pass (4/4) | `BUG08` (Closed) | `UAT09-US27` |
| `US25 (AC01–03)` | `TC01–TC03-US25` | Pass (3/3) | - | `UAT09-US27` |
| `US26 (AC01–03)` | `TC01–TC03-US26` | Pass (3/3) | `BUG18` (Closed) | `UAT09-US27` |
| `US27 (AC01–03)` | `TC01–TC04-US27` | Pass (4/4) | `BUG10` (Closed) | `UAT09-US27` |
| `US28 (AC01–03)` | `TC01–TC03-US28` | Pass (3/3) | - | `UAT09-US27` |
| `US29 (AC01–03)` | `TC01–TC04-US29` *(+ `TC05-US29`)* | Pass (4/4) | *(+ `BUG21` Lanjutan 1)* (Closed) | `UAT10-US29` |
| `US30 (AC01–03)` | `TC01–TC05-US30` | Pass (5/5) | `BUG01` (Closed) | - |

---

## Bagian E — Kerangka & Template `6.4 Hasil Eksekusi dan Bug Log` (Bobot 3)

### 6.4.1 Ringkasan Eksekusi per Gelombang Uji

| Gelombang Uji | Total TC | Pass | Fail | Blocked | Pass Rate |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Gelombang 1: Baseline Audit (21 Des pagi) | 108 | 80 | 21 | 7 | 74,07% |
| Gelombang 2: Pasca-Perbaikan Awal (21 Des malam) | 108 | 95 | 10 | 3 | 87,96% |
| Gelombang 3: Regresi Final (22 Des, commit `7029b36`) | 108 | 108 | 0 | 0 | 100,00% |
| *Gelombang 4: Regresi Lanjutan 1 (23 Des, opsional Opsi 2)* | *111* | *111* | *0* | *0* | *100,00%* |

### 6.4.2 Definisi Severity, Siklus Hidup Bug & Template Detail Bug

| Tingkat Severity | Kriteria Dampak |
| :--- | :--- |
| **Kritis** | Celah keamanan, bypass RBAC/otorisasi, kebocoran data/HTML admin, atau kehilangan data. |
| **Tinggi** | Alur utama macet/gagal total, data kosong di produksi, atau ketidakkonsistenan lintas modul. |
| **Sedang** | Fungsi sekunder/sebagian konten gagal bekerja, atau inkonsistensi kebijakan antar-halaman. |
| **Rendah** | Kekurangan kosmetik, microcopy, badge UI, atau aksesibilitas minor. |

**Siklus Hidup Status Bug:**
`Open` → `In Progress` → `Fixed` → `Retest` → `Closed` *(atau `Reopened` bila gagal uji ulang)*

#### Template Formulir Detail Bug (Salin untuk Lampiran 8)

```markdown
### [BUG-XX] Judul Singkat Bug

- **Kode Bug:** BUGxx
- **Tautan Traceability:** `TCxx-USn` / `ACxx-USn` / `USn`
- **Severity:** Kritis / Tinggi / Sedang / Rendah
- **Sumber Akar Masalah (untuk Bab 7.2):** Kode & Integrasi AI / Konfigurasi, RBAC & Seed DB / Kebutuhan, AC & Dokumen Legal / Desain UI/UX & A11y
- **Lingkungan & Browser:** `https://orca-pedia.vercel.app/` (Chrome XX, Desktop 1280×800 / Mobile 375×812)
- **Akun Uji (Anonim):** `USER` Free / Plus / Premium / `ADMIN` (tanpa mencantumkan kata sandi)
- **Rute / URL:** `/...`
- **Status:** Open / In Progress / Fixed / Retest / Closed

**Langkah Reproduksi:**
1. ...
2. ...
3. ...

**Hasil yang Diharapkan (Expected):**
- ...

**Hasil Aktual (Actual):**
- ...

**Resolusi & Bukti Verifikasi:**
- Perbaikan / commit:
- Screenshot / hasil `tsc`, `lint`, `build`:
```

### Rekap Bug Log Utama (`BUG01–BUG20` — Selaras `v2.docx`, Seluruhnya `Closed`)

| Kode | Judul Temuan Bug | TC / AC | Severity | Status |
| :---: | :--- | :--- | :---: | :---: |
| `BUG01` | Bypass RBAC pada rute `/foundation/editorial` & flash HTML `/admin` | `TC03-US11` / `AC03-US11` | Kritis | Closed |
| `BUG02` | Inkonsistensi paket langganan di `/paket`, Dashboard & FFS Lab | `TC02-US20` / `AC01-US20` | Tinggi | Closed |
| `BUG03` | Asesmen & hasil profil tidak sinkron (`Konservatif`/`Belum Siap` *hardcoded*) | `TC02-US7` / `AC01-US7` | Tinggi | Closed |
| `BUG04` | Progres unit `LU-01` langsung 100% sebelum tombol **Tandai Selesai** diklik | `TC01-US14` / `AC01-US14` | Tinggi | Closed |
| `BUG05` | Placeholder draf & FAQ internal bocor di modal legal | `TC03-US1` / `AC03-US1` | Sedang | Closed |
| `BUG06` | Luapan horizontal (*horizontal overflow*) pada `/belajar/level-2` di `375px` | `TC04-US12` / `AC03-US12` | Sedang | Closed |
| `BUG07` | FFS Lab macet di spinner *"Menyiapkan workspace..."* pada mode `live_like_demo` | `TC02-US21` / `AC02-US21` | Tinggi | Closed |
| `BUG08` | Katalog `/katalog` kosong (0 produk) pada database produksi baru | `TC01-US24` / `AC01-US24` | Tinggi | Closed |
| `BUG09` | Snapshot FFS, seri NAB & Filter Risiko kosong di produksi | `TC01-US22` / `AC01-US22` | Tinggi | Closed |
| `BUG10` | Cek ketersediaan APERD buntu & hanya 2 dari 12 produk terpetakan | `TC01-US27` / `AC01-US27` | Sedang | Closed |
| `BUG11` | Video Level 2 menampilkan placeholder statis & tidak dapat diputar | `TC03-US12` / `AC03-US12` | Sedang | Closed |
| `BUG12` | Kuis Level 3 non-interaktif & label `LU-37` palsu pada akun Premium | `TC02-US13` / `AC02-US13` | Sedang | Closed |
| `BUG13` | Edit nama & preferensi `/akun` tidak tersimpan permanen ke basis data | `TC01-US4` / `AC01-US4` | Sedang | Closed |
| `BUG14` | Preset `1T` FFS Analysis kurang dari 365 hari (`Return tahunan` kosong) | `TC02-US23` / `AC01-US23` | Sedang | Closed |
| `BUG15` | Video tidak dapat diputar ulang setelah mencapai cakupan `≥ 90%` | `TC02-US14` / `AC02-US14` | Rendah | Closed |
| `BUG16` | Kartu luar katalog Level 2 & Level 3 tidak menampilkan badge `Selesai` | `TC03-US12` / `AC03-US12` | Rendah | Closed |
| `BUG17` | Tautan unit `risiko-likuiditas-dan-horizon` pada Dashboard berujung 404 | `TC03-US8` / `AC03-US8` | Sedang | Closed |
| `BUG18` | Kebocoran kode internal (`PB-xx`, enum mentah) pada tampilan pengguna | `TC03-US26` / `AC01-US26` | Rendah | Closed |
| `BUG19` | Empat field form di `/` tanpa `id`/`name` & radio bersarang di `/asesmen` | `TC01-US5` / `AC01-US5` | Rendah | Closed |
| `BUG20` | Menu Dashboard ganda & modal `/paket` menampilkan UUID mentah | `TC02-US15` / `AC02-US15` | Rendah | Closed |

### Bug Log Tambahan — Lanjutan 1 (`BUG21–BUG23`, 23 Desember 2026)

| Kode | Judul Temuan Bug | TC / AC | Severity | Status | Resolusi Ringkas |
| :---: | :--- | :--- | :---: | :---: | :--- |
| `BUG21` | `APERD Contoh E` berstatus `Tersedia` di detail produk, tetapi diblokir `PARTNER_GATE_NOT_APPROVED` saat handoff | `TC05-US29` / `AC02-US29` | Sedang | Closed | Kebijakan `CONTOH_E` di `policy-ref.ts`, pesan `handoff-service.ts`, dan seed `APERD_E` di `db/seed.ts` diselaraskan (`ACTIVE`/`APPROVED`). |
| `BUG22` | Alur turun paket di `/paket` kurang jelas (menimbulkan kesan fitur *downgrade* otomatis) | `TC04-US15` / `AC02-US15` | Rendah | Closed | CTA diubah menjadi `"Cara kembali ke Free"` / `"Cara pindah ke <Paket>"`, modal panduan *manual renewal* + `activePeriod.endsAt` + tautan `/akun/langganan`. |
| `BUG23` | *Double-masking* tampilan kontak baru pending & fungsi `resendOtp` di `/akun` belum terhubung API | `TC04-US4` / `AC02-US4` | Rendah | Closed | Ditambahkan flag `isMasked`, `formatPendingContact`, endpoint `PATCH /api/account/contact-change` (cooldown 60 dtk + audit log `RESEND`), serta microcopy penegasan 1 kontak utama. |

> **Catatan *By Design* yang Dikonfirmasi Bukan Bug (`QA-12` s.d. `QA-16`):**
> Lima pertanyaan pada File 1 halaman 13–15 (pelacakan konversi tidak didukung mitra pada `APERD Contoh B`, status `Menunggu verifikasi` pada `APERD Contoh A`/`C`/`D`, status `Perlu pembaruan` pada `APERD Contoh D`, status `Tidak tersedia` pada `APERD Contoh C`, dan *empty state* `PRD-0012-SIM`) **bukan cacat sistem**, melainkan perilaku sesuai aturan bisnis `BR-38`, `PRD §5.8`, serta data simulasi `PB-27`/`PB-29` untuk memperlihatkan seluruh variasi status verifikasi secara jujur.

---

## Bagian F — Kerangka & Template `6.5 User Acceptance Test (UAT)` (Bobot 3)

### 6.5.1 Profil Responden & Kriteria Diterima

| Kode Responden | Profil Anonim | Persona Acuan | Kriteria Penerimaan UAT |
| :---: | :--- | :--- | :--- |
| **R1** | Mahasiswa tingkat akhir tanpa pengalaman reksa dana | **Raka** (*Pemula / Free*) | **Task Completion Rate ≥ 90%** (minimal 45/50 percobaan tugas selesai mandiri). |
| **R2** | Staf muda pengguna awal Reksa Dana Pasar Uang | **Nadia** (*Berkembang / Basic*) | **Skor Kepuasan Rata-rata ≥ 4,0 / 5,0**. |
| **R3** | Karyawan analitis yang pernah membaca FFS | **Dimas** (*Lanjutan / Plus–Premium*) | Tidak ada hambatan fatal yang membuat pengguna gagal menyelesaikan alur utama tanpa bantuan teknis. |
| **R4** | Pengguna dua aplikasi APERD berbeda | **Siti** (*Evaluator Multi-APERD*) | Seluruh umpan balik minor tercatat dengan tindak lanjut jelas. |
| **R5** | Koordinator kegiatan literasi kampus | **Budi** (*Mitra Edukasi B2B*) | Data identitas responden 100% dianonimkan (anti-penalti **D.2**). |

### 6.5.2 Skenario Tugas & Rekap Hasil UAT (`UAT01-US2` s.d. `UAT10-US29`)

| Kode UAT | Persona Utama | Skenario Tugas & Kriteria Diterima | Hasil Responden (`R1–R5`) | % Sukses | Skor (1–5) | Catatan |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| `UAT01-US2` | Raka | Mendaftar akun baru, membuka S&K, & verifikasi OTP demo. | 5/5 berhasil | 100% | 4,8 | Alur daftar jelas; tombol isi otomatis OTP membantu. |
| `UAT02-US5` | Raka | Mengisi 6 soal asesmen & membaca kartu Profil vs Kesiapan. | 5/5 berhasil | 100% | 4,6 | Pemisahan profil risiko & kesiapan mudah dimengerti. |
| `UAT03-US8` | Raka | Menavigasi Dashboard & membuka rekomendasi jalur belajar. | 5/5 berhasil | 100% | 4,6 | Ring progres & sisa kuota langsung terlihat di layar awal. |
| `UAT04-US14` | Nadia | Menyelesaikan artikel, video `≥ 90%`, & kuis unit `LU-01`. | 5/5 berhasil | 100% | 4,8 | Batas 99% sebelum klik **Tandai Selesai** dinilai wajar. |
| `UAT05-US12` | Nadia | Membuka 3 unit Level 2 di layar ponsel `375px` & cek cooldown. | 4/5 berhasil (`R5` bingung awal) | 80% | 4,2 | Perjelas label bahwa *re-access* unit sama tidak mengurangi kuota. |
| `UAT06-US15` | Nadia | Membandingkan paket `Free–Premium` & melanjutkan checkout. | 5/5 berhasil | 100% | 4,6 | Lencana `Perpanjangan Manual` meningkatkan rasa aman. |
| `UAT07-US19` | Nadia | Mensimulasikan pembayaran QRIS/VA gagal vs berhasil. | 5/5 berhasil | 100% | 4,6 | Status gagal tidak membuka paket; sukses langsung aktif. |
| `UAT08-US23` | Dimas | Membuka FFS Explorer & menjalankan simulasi DCA `1T`. | 4/5 berhasil (`R3` perlu arahan) | 80% | 4,4 | Penjelasan istilah 3 lapis sangat membantu setelah ditemukan. |
| `UAT09-US27` | Siti | Menyaring katalog & memeriksa status ketersediaan APERD. | 5/5 berhasil | 100% | 4,8 | Pembedaan warna `Tersedia` vs `Menunggu Verifikasi` jernih. |
| `UAT10-US29` | Siti / Budi | Meninjau modal handoff APERD & persetujuan data eksplisit. | 5/5 berhasil | 100% | 4,6 | Penafian bukan penjual efek terasa jujur & menenangkan. |
| **Total** | | **50 percobaan tugas (10 skenario × 5 responden)** | **48 / 50 berhasil** | **96,0%** | **4,6 / 5,0** | **Melampaui ambang penerimaan ≥ 90%.** |

### 6.5.3 Template Lembar Kerja UAT per Responden (Siap Isi untuk Bukti Lampiran 9)

| Field | Isian |
| :--- | :--- |
| **Kode Responden** | `R__` (anonim — tanpa nama lengkap/email asli) |
| **Persona yang Diwakili** | Raka / Nadia / Dimas / Siti / Budi |
| **Tanggal & Perangkat** | `__ Desember 2026` — Desktop / Ponsel (`Chrome`) |
| **Persetujuan Uji Data Dummy** | [ ] Responden memahami aplikasi memakai data simulasi & tidak memasukkan data finansial nyata. |

| Kode UAT | Berhasil Mandiri? (`Ya` / `Dengan Arahan` / `Gagal`) | Skor Kemudahan (1–5) | Komentar / Hambatan yang Dialami |
| :---: | :---: | :---: | :--- |
| `UAT01-US2` | | | |
| `UAT02-US5` | | | |
| `UAT03-US8` | | | |
| `UAT04-US14` | | | |
| `UAT05-US12` | | | |
| `UAT06-US15` | | | |
| `UAT07-US19` | | | |
| `UAT08-US23` | | | |
| `UAT09-US27` | | | |
| `UAT10-US29` | | | |

### 6.5.4 Tabel Tindak Lanjut Temuan UAT

| Kode UAT | Temuan Minor | Tindakan Perbaikan / Rencana | Status |
| :---: | :--- | :--- | :---: |
| `UAT05-US12` | `R5` sempat ragu apakah membuka ulang unit Level 2 yang sama akan memotong sisa kuota gratis. | Memperjelas label microcopy pada kartu Level 2 bahwa akses ulang materi yang sudah dikonsumsi bersifat gratis. | Selesai |
| `UAT08-US23` | `R3` membutuhkan arahan awal untuk menemukan panel inspektur penjelasan 3 lapis di Orca FFS Lab. | Dicatat ke *product backlog* iterasi berikutnya untuk menambahkan tur panduan singkat (*onboarding tooltip*) saat kunjungan pertama. | Backlog Iterasi Berikutnya |

---

## Bagian G — Kerangka & Template `6.6 Keputusan Rilis` & `6.7 Checklist Kepatuhan dan Keamanan` (Bobot 1)

### 6.6 Matriks Keputusan Rilis Berbasis Data

| Indikator Mutu | Ambang Lulus (*Exit Criteria*) | Capaian Aktual | Status |
| :--- | :---: | :---: | :---: |
| **Cakupan RTM** | 100% AC MVP | **100,00%** (90 / 90 AC) | Lulus |
| **Pass Rate Regresi Final** | ≥ 95% | **100,00%** (108 / 108 TC baseline; *111/111 bila +Lanjutan 1*) | Lulus |
| **Bug Kritis / Tinggi Terbuka** | 0 bug | **0 bug terbuka** (seluruh `BUG01–BUG20` *+ `BUG21–BUG23`* berstatus `Closed`) | Lulus |
| **User Acceptance Test (UAT)** | ≥ 90% sukses | **96,0%** (48 / 50 tugas), kepuasan **4,6 / 5,0** | Lulus |
| **Build & Pemeriksaan Statis** | 0 galat | `tsc --noEmit` 0 error, `npm run lint` 0 error, `npm run build` lulus | Lulus |

**Keputusan Rilis:** **Siap Rilis dengan Catatan (*Conditional Go — Mode Demo Edukasi / `live_like_demo`*)**.

**Syarat *Go-Live* Komersial (sebelum mengaktifkan transaksi & agregasi nyata):**
1. Pemenuhan regulasi dan perizinan resmi **PAJK / PSE** (POJK Nomor 4 Tahun 2025 & POJK Nomor 30 Tahun 2025).
2. Perjanjian kerja sama data resmi dengan Manajer Investasi dan APERD mitra.
3. Integrasi *payment gateway* berizin untuk menggantikan mode simulasi pembayaran.

### 6.7 Checklist Kepatuhan Regulasi dan Keamanan

| No | Butir Pemeriksaan | Status | Bukti Verifikasi Teknis |
| :---: | :--- | :---: | :--- |
| 1 | Seluruh data produk & pengguna bersifat dummy/simulasi | [x] Terpenuhi | `PRD-0001-SIM` s.d. `PRD-0012-SIM`; akun & responden `R1–R5` anonim. |
| 2 | Tidak ada API key, token, atau *password* di repositori/laporan | [x] Terpenuhi | Rahasia hanya berada di `.env` & Vercel Environment Variables (dikecualikan oleh `.gitignore`); bagian akun demo dihapus dari `README.md`. |
| 3 | Kata sandi pengguna di-*hash* adaptif (bukan *plaintext*) | [x] Terpenuhi | `bcryptjs` diterapkan pada `shared/lib/auth.ts`. |
| 4 | Sesi *login* memakai JWT pada cookie `httpOnly` | [x] Terpenuhi | Terverifikasi pada `/api/auth/login` dan `/api/auth/logout`. |
| 5 | Otorisasi peran staf dijaga di sisi server & SSR | [x] Terpenuhi | `AdminConsoleGate`, `Level3PreviewConfigGate`, 5 rute staf & 18 API admin menolak `USER` (`401`/`403`). |
| 6 | Validasi input dilakukan sisi server dengan Zod | [x] Terpenuhi | Skema Zod v4 di seluruh `modules/<fitur>/schemas/`. |
| 7 | Verifikasi webhook & enkripsi instruksi/referral aman | [x] Terpenuhi | HMAC-SHA256 *timing-safe* & AES-256-GCM. |
| 8 | Mode `LIVE` pembayaran & referral *fail-closed* | [x] Terpenuhi | 8 kanal produksi nonaktif; tidak ada klaim komisi/referral palsu. |
| 9 | Dokumen legal S&K, Privasi & FAQ bebas *placeholder* | [x] Terpenuhi | Modal legal memuat 3 berkas resmi tanpa teks `[Sesuaikan: ...]`. |
| 10 | Disclaimer edukasi & batas non-APERD tampil konsisten | [x] Terpenuhi | `ComplianceFooter` tampil pada seluruh halaman & modal handoff. |

---

## Bagian H — Checklist Self-Assessment Pra-Submit & Anti-Penalti UAS

Sebelum menyusun naskah akhir cetak/PDF, periksa hal-hal berikut:

- [ ] **Konsistensi Angka Lintas Bab:** Angka cakupan RTM, *pass rate*, jumlah bug (`20` atau `23`), dan hasil UAT (`96,0%`, `4,6/5,0`) **sama persis** di **Abstrak (A.2)**, **Bab 6**, **Bab 7.1–7.3**, **Bab 8.1**, serta **Lampiran 6–9**.
- [ ] **Bebas Data Nyata (Penalti D.2):** Tidak ada NIK, nomor rekening, nomor HP asli, atau data pribadi responden di tangkapan layar maupun tabel lampiran.
- [ ] **Bebas Secret / Kredensial (Penalti D.3):** Tidak ada API key, JWT secret, *connection string* Neon, maupun kata sandi akun demo di laporan cetak maupun repositori publik.
- [ ] **Seluruh Klaim Dapat Dibuktikan (Penalti D.4):** Penguji dapat memverifikasi fitur, angka *pass rate*, dan *flow* yang diklaim langsung di `https://orca-pedia.vercel.app/` dan repositori GitHub.
- [ ] **Pengungkapan Penggunaan AI (Penalti D.5):** Pernyataan transparan pemanfaatan asisten AI dalam *vibe coding* tercantum pada Lampiran 10 dan konsisten dengan `project/prompt-log.md`.
- [ ] **Kelengkapan Lampiran 6–9 (R.2):** Lampiran 6 (Test Plan lengkap), Lampiran 7 (108 TC / RTM rinci 90 AC), Lampiran 8 (Bug Log detail lengkap dengan tangkapan layar *before/after*), dan Lampiran 9 (rekap & lembar kerja UAT).
