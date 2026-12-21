# Panduan QA dan Pengujian Manual OrcaPedia

Dokumen ini menjadi panduan praktis bagi tim QA dan *tester* manual untuk memverifikasi seluruh alur utama, konsistensi UI, aturan bisnis, serta hak akses (RBAC) pada aplikasi **OrcaPedia**.

> **Catatan Keamanan:** Seluruh akun, kata sandi, dan kode OTP di dalam dokumen ini **hanya berlaku untuk lingkungan demo/QA/lokal**. Jangan gunakan data pribadi asli saat menguji dan jangan menyalin kredensial demo ke dokumentasi publik seperti `README.md`.

---

## 1. Informasi Lingkungan & Prasyarat Uji

### 1.1 URL Lingkungan

| Lingkungan | URL | Keterangan |
| :--- | :--- | :--- |
| **Produksi / Live Demo** | `https://orca-pedia.vercel.app` | Build yang saat ini ter-*deploy* di Vercel (database Neon PostgreSQL). |
| **Lokal (Dev/Preview)** | `http://localhost:3000` | Digunakan untuk menguji perubahan lokal sebelum di-*deploy*. |

> **Info Sinkronisasi:** Perbaikan 6 fase hasil audit E2E sudah di-*commit* pada `7029b36` (`end-to-end fix after audit`) dan selaras dengan `origin/main`. Pastikan proses *deployment* terbaru di Vercel telah selesai (`Ready`) sebelum menjalankan uji regresi pada `https://orca-pedia.vercel.app`.

### 1.2 Mode Tampilan Aplikasi (`NEXT_PUBLIC_APP_MODE`)

- **`live_like_demo` (bawaan / produksi):** Tampilan bersih menyerupai aplikasi *live* tanpa banner simulasi QA yang mengganggu. Pastikan tidak ada fallback `sessionStorage` yang aktif untuk Dashboard maupun Level 2.
- **`prototype`:** Menampilkan banner demo serta kontrol simulasi skenario QA untuk mempermudah pengujian tepi (*edge case*).

### 1.3 Kode OTP Demo

- **Kode OTP:** `123456`
- **Masa berlaku:** **5 menit**
- **Cakupan:** Pendaftaran akun baru (`/daftar`) dan perubahan kontak email/nomor HP (`/akun`). Hanya aktif pada mode demo/non-produksi.

### 1.4 Prasyarat Perangkat & Browser

1. Gunakan jendela **Incognito / Private** atau **profil browser terpisah** untuk setiap peran (misalnya satu profil untuk `USER`, satu untuk `ADMIN`, satu untuk `CONTENT_MANAGER`).
2. Buka **Chrome/Edge DevTools** (`F12`):
   - Tab **Console**: pantau error JavaScript (*uncaught exception*, *hydration mismatch*, error *runtime*).
   - Tab **Network**: pantau respons `4xx`/`5xx` yang tidak diharapkan serta cek respons HTML *Document* saat menguji RBAC SSR.
   - **Device Toolbar** (`Ctrl+Shift+M`): atur resolusi **`375 × 812`** untuk pengujian responsivitas *mobile*.
3. Untuk pengujian `mailto:`, pastikan tidak muncul error dan browser memicu aplikasi email atau tautan terformat benar (`mailto:samuelsitompul107@gmail.com`).

---

## 2. Daftar Akun Uji

### 2.1 Akun Bawaan (*Seeded* dari `db/seed.ts`)

| Email | Nama / Label | Peran | Status Akun | Paket & Keterangan Khusus | Kata Sandi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `raka@orcapedia.id` | Raka Pratama | `USER` | `ACTIVE` | Paket **Free** — akun standar untuk uji alur pemula & *gating* fitur berbayar. | `OrcaBelajar1!` |
| `nadia@orcapedia.id` | Nadia Kusuma | `USER` | `ACTIVE` | Paket **Free** — akun cadangan pengguna Free untuk uji paralel / perbandingan state. | `OrcaBelajar1!` |
| `dimas@orcapedia.id` | Dimas Prakoso | `USER` | `ACTIVE` | Paket **Plus** — Level 2 tanpa batas, 3 sesi FFS Lab/bulan, memiliki kredit Level 3 (1 unit sudah diredeem: `SEED-L3-UNIT-01`). | `OrcaBelajar1!` |
| `pending@orcapedia.id` | Akun Menunggu Verifikasi | `USER` | `PENDING_VERIFICATION` | `contactVerifiedAt: null` — uji blokir *login* sebelum verifikasi kontak. | `OrcaBelajar1!` |
| `suspended@orcapedia.id` | Akun Ditangguhkan | `USER` | `SUSPENDED` | Uji blokir *login* akun yang ditangguhkan oleh admin. | `OrcaBelajar1!` |
| `admin@orcapedia.id` | Admin OrcaPedia | `ADMIN` | `ACTIVE` | Akses penuh ke konsol `/admin` dan manajemen sistem/kepatuhan. | `OrcaAdmin1!` |
| `reviewer@orcapedia.id` | Reviewer Kepatuhan | `REVIEWER` | `ACTIVE` | Akses tinjauan kepatuhan dan rute editorial/preview sesuai kebijakan RBAC. | `OrcaAdmin1!` |
| `content@orcapedia.id` | Content Manager | `CONTENT_MANAGER` | `ACTIVE` | Akses editorial konten Foundation, Education, Video, dan konfigurasi preview Level 3. | `OrcaAdmin1!` |

### 2.2 Akun Registrasi Mandiri (Disarankan untuk Uji *End-to-End* dari Nol)

Untuk menghindari benturan data dengan hasil uji tester lain, sangat disarankan membuat akun baru melalui `/daftar`:

- **Contoh email unik:** `qa.tester.01@example.com` (naikkan angka `02`, `03`, dst. pada sesi berikutnya)
- **Contoh kata sandi:** `OrcaQA2026!`
- **OTP verifikasi:** `123456` (berlaku 5 menit)

> **Catatan:** Akun hasil audit sebelumnya (`audit.orca.20261221.01@example.com`) mungkin sudah terdaftar dan berstatus **Premium** di lingkungan *live*. Jangan gunakan akun tersebut untuk skenario pengguna baru.

---

## 3. Peta Rute Utama (38 Halaman) & Matriks Hak Akses

Total terdapat 38 rute halaman Next.js yang terbagi ke dalam area berikut:

| Kelompok Area | Rute Utama | Tamu (Guest) | `USER` (Free) | `USER` (Plus/Premium) | Staf (`ADMIN` / `REVIEWER` / `CONTENT_MANAGER`) |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Publik & Auth** | `/`, `/daftar`, `/masuk` *(modal legal & FAQ diakses dari `/` dan `/daftar`)* | Diizinkan | Diizinkan | Diizinkan | Diizinkan |
| **Akun & Profil** | `/akun`, `/akun/langganan` | Redirect/Gate | Diizinkan | Diizinkan | Diizinkan |
| **Asesmen & Dashboard** | `/asesmen`, `/penilaian-risiko`, `/hasil-profil`, `/dashboard` | Gate/Preview | Diizinkan | Diizinkan | Diizinkan |
| **Pembelajaran Publik & Level 1** | `/foundation`, `/foundation/[slug]`, `/education`, `/education/[slug]`, `/video`, `/video/[slug]` | Terbatas/Publik | Diizinkan | Diizinkan | Diizinkan |
| **Pembelajaran Progres & Level 2–3** | `/belajar/progres/[slug]`, `/belajar/level-2`, `/belajar/level-3`, `/belajar/level-3/[slug]`, `/my-library` | Gate | Terbatas (kuota L2, preview L3) | Penuh sesuai paket | Diizinkan |
| **Paket & Pembayaran** | `/paket`, `/checkout`, `/pembayaran`, `/metode-pembayaran` | Lihat `/paket` | Diizinkan | Diizinkan | Diizinkan |
| **Orca FFS Lab** | `/ffs-lab`, `/ffs-lab/explorer`, `/ffs-lab/analysis` | Gate | Terbatas/Terkunci | Plus (3 sesi/bln), Premium penuh | Diizinkan |
| **Katalog & Multi-APERD** | `/katalog`, `/katalog/filter-risiko`, `/katalog/[id]`, `/katalog/[id]/aperd`, `/katalog/[id]/bandingkan`, `/katalog/[id]/lanjut` | Publik (CTA `Daftar Gratis`) | Diizinkan | Diizinkan | Diizinkan |
| **Rute Khusus Staf (RBAC)** | `/admin`, `/foundation/editorial`, `/education/editorial`, `/video/editorial`, `/belajar/level-3/preview-config` | **Ditolak (SSR)** | **Ditolak (SSR)** | **Ditolak (SSR)** | **Diizinkan sesuai peran** |

### 3.1 Rincian 5 Rute RBAC Khusus Staf

1. `/admin` — Konsol manajemen sistem, pengguna, dan kepatuhan (`AdminConsoleGate` di sisi server).
2. `/foundation/editorial` — Pengelolaan draf dan publikasi modul Foundation.
3. `/education/editorial` — Pengelolaan draf dan publikasi artikel Education.
4. `/video/editorial` — Pengelolaan draf, status editorial, dan publikasi Video.
5. `/belajar/level-3/preview-config` — Konfigurasi batas *preview* unit Level 3 (`Level3PreviewConfigGate` di sisi server, tersimpan lewat `GET`/`PATCH /api/level-3/units`).

---

## 4. Langkah Pengujian End-to-End (Modul 1 s.d. Modul 9)

Lakukan setiap modul secara berurutan atau sesuai fokus regresi. Catat setiap penyimpangan menggunakan **Template Laporan Bug** pada Bagian 5.

---

### Modul 1 — Halaman Utama (Landing Page), Legal, FAQ & Kesiapan

- **Akun yang digunakan:** Tamu (*guest*, belum *login*).
- **Rute:** `/`

**Langkah Uji:**
1. Buka `/` dalam keadaan belum *login*.
2. Periksa sapaan dan bahasa mikro (*microcopy*) di seluruh halaman.
3. Klik tautan **Syarat & Ketentuan**, **Kebijakan Privasi**, dan **FAQ** di *footer* atau bagian terkait untuk membuka modal dokumen legal.
4. Pada setiap modal dokumen legal:
   - Periksa judul dokumen, isi, serta baris `Terakhir diperbarui`.
   - Cari string `[Sesuaikan:` menggunakan fitur pencarian halaman (`Ctrl+F`).
5. Periksa widget kuota **Level 2** pada halaman utama.
6. Coba jawab **3 pertanyaan kesiapan** interaktif di halaman utama.
7. Periksa daftar **4 produk reksa dana** unggulan yang tampil di halaman utama, lalu bandingkan dengan daftar di `/katalog`.
8. Cari tombol/tautan kerja sama **B2B** dan klik untuk melihat aksinya.

**Kriteria Lulus (Expected Result):**
- Seluruh teks menggunakan Bahasa Indonesia baku yang hangat dengan sapaan **"Anda"**.
- Modal FAQ menampilkan dokumen **`FAQ Pengguna OrcaPedia`** (bukan panduan merek internal).
- Tidak ditemukan satu pun *placeholder* `[Sesuaikan: ...]` atau label draf pada S&K maupun Kebijakan Privasi.
- Label `Terakhir diperbarui` pada modal hanya muncul **satu kali** (tidak terduplikasi di isi bodi).
- Widget kuota Level 2 dimulai dari **`3/3`** dan dapat berkurang hingga **`0/3`** saat disimulasikan.
- 3 pertanyaan kesiapan berfungsi normal dan menampilkan umpan balik yang sesuai.
- 4 produk di halaman utama sinkron dengan data katalog resmi (`/api/catalogue?limit=12` dan ketersediaan APERD).
- Aksi B2B langsung mengarah ke **`mailto:samuelsitompul107@gmail.com`** (bukan modal formulir tiruan).

---

### Modul 2 — Registrasi, Autentikasi & Manajemen Akun

- **Akun yang digunakan:** Akun baru (mis. `qa.tester.01@example.com`), `pending@orcapedia.id`, dan `suspended@orcapedia.id`.
- **Rute:** `/daftar`, `/masuk`, `/akun`

**Langkah Uji:**
1. Buka `/daftar`. Pastikan *input* kontak memiliki atribut yang tepat (`name="contact"`, `autoComplete="username"` jika dicek lewat DevTools).
2. Buka modal **Syarat & Ketentuan** serta **Kebijakan Privasi** dari halaman `/daftar`, lalu tutup kembali.
3. Daftarkan akun baru (`qa.tester.01@example.com`, kata sandi `OrcaQA2026!`) dan selesaikan verifikasi menggunakan OTP **`123456`**.
4. Pastikan Anda berhasil masuk ke aplikasi, lalu klik **Keluar Akun** (konfirmasi **Ya, Keluar**).
5. Buka `/masuk` dan uji *login* negatif menggunakan:
   - `pending@orcapedia.id` / `OrcaBelajar1!`
   - `suspended@orcapedia.id` / `OrcaBelajar1!`
6. Masuk kembali dengan `qa.tester.01@example.com` / `OrcaQA2026!`, lalu buka `/akun`.
7. Periksa metadata tanggal akun (dibuat/diperbarui) dan bagian informasi kontak.
8. Ubah **Nama Lengkap** → simpan → muat ulang (*refresh*) halaman.
9. Ubah *toggle* **Persetujuan/Consent** → simpan → muat ulang halaman.
10. Lakukan simulasi **ubah kontak** dengan memverifikasi OTP **`123456`**.
11. Pada halaman `/akun`, klik tombol **Keluar Akun** → cek modal konfirmasi → pilih **Ya, Keluar**.

**Kriteria Lulus (Expected Result):**
- Registrasi dan verifikasi OTP `123456` berhasil membuat sesi aktif baru.
- `pending@orcapedia.id` ditolak masuk dengan pesan status **Menunggu Verifikasi** yang jelas.
- `suspended@orcapedia.id` ditolak masuk dengan pesan akun ditangguhkan yang jelas.
- Halaman `/akun` menampilkan tanggal metadata valid, tidak ada duplikasi label `"Kontak saat ini"`.
- Perubahan nama dan *toggle* persetujuan tetap tersimpan setelah halaman dimuat ulang.
- Perubahan kontak berhasil setelah verifikasi OTP `123456`.
- Tombol **Keluar Akun** memunculkan dialog konfirmasi dengan tombol **`Ya, Keluar`** dan mengakhiri sesi dengan benar.

---

### Modul 3 — Asesmen Kesiapan, Profil Risiko & Dashboard

- **Akun yang digunakan:** `raka@orcapedia.id` (atau akun baru `qa.tester.01@example.com`) dan `nadia@orcapedia.id`.
- **Rute:** `/asesmen`, `/penilaian-risiko`, `/hasil-profil`, `/dashboard`

**Langkah Uji:**
1. **Skenario A (Siap Mengevaluasi Produk — Moderat):**
   - Masuk sebagai `qa.tester.01@example.com` (atau `raka@orcapedia.id`).
   - Buka `/asesmen` dan isi jawaban yang mencerminkan kondisi finansial siap.
   - Lanjutkan ke `/penilaian-risiko` dan pilih profil risiko **Moderat**.
   - Buka `/hasil-profil` dan `/dashboard`.
2. **Skenario B (Belum Siap Berinvestasi):**
   - Gunakan akun lain (mis. `nadia@orcapedia.id` atau akun baru `qa.tester.02@example.com`).
   - Buka `/asesmen` dan isi jawaban yang menunjukkan dana darurat/utang belum aman sehingga belum siap berinvestasi.
   - Lanjutkan ke `/hasil-profil` dan `/dashboard`.
3. Periksa seluruh tautan rekomendasi unit belajar dari `/dashboard` (pastikan tidak ada rute mati seperti `risiko-likuiditas-dan-horizon`).

**Kriteria Lulus (Expected Result):**
- **Skenario A:** Label kesiapan seragam bertuliskan **`Siap Mengevaluasi Produk`**, mengarahkan ke **`Jalur Belajar Umum`**.
- **Skenario B:** Menampilkan status **`Belum Siap Berinvestasi`** dengan aksen visual *Warm Amber* dan mengarahkan ke **`Jalur Kesiapan Finansial`**.
- Tidak ada istilah kode internal atau enum mentah (mis. `RISK_PROFILE · v1` atau `LP-GENERAL v2` yang belum ramah pengguna) di tampilan utama.
- Semua kartu dan tautan di `/dashboard` dapat dibuka tanpa halaman 404.

---

### Modul 4 — Ekosistem Pembelajaran (Level 1, Level 2, Level 3, Education & Video)

- **Akun yang digunakan:** `qa.tester.01@example.com` (Free), `dimas@orcapedia.id` (Plus), dan akun Premium (setelah menyelesaikan Modul 5).
- **Rute:** `/foundation`, `/foundation/[slug]`, `/belajar/progres/pengertian-dan-tujuan`, `/belajar/level-2`, `/belajar/level-3`, `/my-library`, `/education`, `/video`, `/video/[slug]`

**Langkah Uji:**
1. **Level 1 — Progres Artikel, Video & Kuis:**
   - Buka `/foundation` lalu masuk ke salah satu unit (`/foundation/[slug]`) dan buka halaman progres `/belajar/progres/pengertian-dan-tujuan`.
   - **Drag scrollbar menggunakan mouse** (jangan hanya *scroll wheel*) sampai bagian paling bawah artikel tanpa menekan tombol **Tandai Selesai**.
   - Periksa persentase progres artikel dan *ring* progres unit.
   - Putar video pembelajaran sampai **≥ 90%**. Setelah mencapai ≥ 90%, uji tombol putar ulang (*replay*).
   - Kerjakan kuis akhir hingga mendapat skor **≥ 70%**.
   - Kembali ke `/dashboard` dan `/foundation`.
2. **Level 2 — Kuota & Responsivitas Mobile:**
   - Dengan akun Free (`raka@orcapedia.id`), buka `/belajar/level-2`.
   - Buka **3 unit berbeda** hingga kuota habis.
   - Buka kembali salah satu unit yang sudah pernah dibuka.
   - Periksa jumlah dan isi kartu unit dibandingkan jalur belajar (`LP-GENERAL v2`).
   - Aktifkan Device Toolbar **`375 × 812`** dan geser halaman secara horizontal.
3. **Level 3 & Perpustakaan (`/my-library`):**
   - Dengan akun **Free** (`raka@orcapedia.id`): buka `/belajar/level-3` dan `/my-library` → cek status kosong/*preview*.
   - Dengan akun **Plus** (`dimas@orcapedia.id`): cek kredit Level 3 dan unit `SEED-L3-UNIT-01` yang sudah diredeem.
   - Dengan akun **Premium** (setelah Modul 5): cek akses penuh & klik CTA menuju `/belajar/progres/[slug]`.
4. **Halaman Education & Video Publik:**
   - Buka `/education`, `/video`, dan salah satu `/video/[slug]`.
   - Periksa *badge* paket pada *header*/kartu, tidak adanya kebocoran status editorial internal (mis. tombol/toast draf editorial untuk `USER`), serta klik tautan **`Kurikulum Level 1–3`**.

**Kriteria Lulus (Expected Result):**
- Sebelum menekan **Tandai Selesai**, baik lewat *mouse drag scrollbar* maupun *wheel*, progres artikel tertahan di **`≤ 99%`** dan *ring* unit tetap **`0%`**.
- Video dapat ditandai selesai di ≥ 90% dan **tetap dapat diputar ulang** setelah mencapai ≥ 90%.
- Setelah kuis ≥ 70%, progres unit menjadi **`100%`**, tersinkron di `/dashboard` (**20%**, **1/5** unit untuk 1 unit selesai), dan `/foundation` menampilkan badge **`Selesai`** serta **`PreviewVideoPlayer`** yang interaktif.
- Tidak ada typo ganda seperti `..` atau `Video · Video:`.
- Di `/belajar/level-2`: membuka 3 unit memicu hitung mundur **`5 jam`**, membuka ulang unit yang sudah terbuka **gratis** (tidak memakan kuota), kartu sesuai jalur belajar aktif, dan tidak ada *horizontal overflow* di `375 × 812`.
- Pada `/video` dan `/video/[slug]`, pengguna biasa tidak melihat status/toast editorial internal dan tautan `Kurikulum Level 1–3` berfungsi.

---

### Modul 5 — Paket, Checkout, Pembayaran & Langganan

- **Akun yang digunakan:** `qa.tester.01@example.com` (atau akun Free lain yang ingin diuji *upgrade*).
- **Rute:** `/paket`, `/checkout`, `/pembayaran`, `/akun/langganan`, `/metode-pembayaran`

**Langkah Uji:**
1. Buka `/paket` dan pilih paket **Premium** (atau **Plus**).
2. Periksa modal konfirmasi pemilihan paket (hitung jumlah modal, cek apakah ada UUID mentah, cek spasi kata **`efektif`**).
3. Lanjutkan ke `/checkout`. Periksa detail periode langganan, versi S&K, dan jenis perpanjangan.
4. Lanjutkan ke `/pembayaran`. Pilih metode **QRIS** atau **Virtual Account (VA)**.
5. **Uji Negatif Pembayaran:** Simulasikan status **`FAILED`** atau **`EXPIRED`**, lalu cek `/akun/langganan` dan fitur berbayar.
6. **Uji Positif Pembayaran:** Buat pesanan ulang dan selesaikan simulasi hingga status **`SUCCESS`**.
7. Buka `/akun/langganan` dan `/metode-pembayaran`.

**Kriteria Lulus (Expected Result):**
- Pemilihan paket di `/paket` hanya menampilkan **1 modal konfirmasi** tanpa UUID mentah, dengan penulisan **`efektif`** berspasi benar.
- Halaman `/checkout` menampilkan periode **`/ 1 bulan kalender`**, referensi **`S&K-ORCA-v1.0`**, dan keterangan **perpanjangan manual**.
- Biaya demo QRIS/VA tercatat **`Rp0`**.
- Status `FAILED`/`EXPIRED` **tidak membuka akses** paket berbayar.
- Status `SUCCESS` mengaktifkan paket secara konsisten di `/dashboard`, `/paket`, `/akun/langganan`, dan `/ffs-lab`.
- Halaman `/metode-pembayaran` menampilkan paket aktif sebenarnya dan biaya kanal **`Rp0`** (bukan teks *hardcoded* `Basic Rp5.000`).

---

### Modul 6 — Orca FFS Lab (Explorer & Analysis)

- **Akun yang digunakan:** `raka@orcapedia.id` (Free), `dimas@orcapedia.id` (Plus), dan akun Premium (dari Modul 5).
- **Rute:** `/ffs-lab`, `/ffs-lab/explorer`, `/ffs-lab/analysis`

**Langkah Uji:**
1. **Gating Paket di `/ffs-lab`:**
   - Dengan `raka@orcapedia.id` (Free): pastikan akses dibatasi/*gated*.
   - Dengan `dimas@orcapedia.id` (Plus): pastikan kuota **3 sesi/bulan** ditampilkan dan dapat masuk ke status **`ACTIVE`**.
   - Dengan akun **Premium**: pastikan akses penuh dan status sesi langsung siap/`ACTIVE`.
2. **FFS Explorer (`/ffs-lab/explorer`):**
   - Buka dokumen simulasi Fund Fact Sheet.
   - Periksa urutan bobot **Top Holdings**.
   - Periksa referensi nomor halaman sumber (*source page number*).
   - Periksa tombol pada modal pratinjau dokumen demo.
3. **FFS Analysis (`/ffs-lab/analysis`):**
   - Klik dan periksa seluruh **7 tab** analisis.
   - Pilih preset jangka waktu **`1T`** dan amati nilai **`Return tahunan`**.
   - Buka simulasi **DCA** dan periksa batas bawah sumbu Y (*Y-axis*) pada grafik.
   - Buka tab **Monthly Radar / Insights** dan periksa nama/ID produk yang digunakan.

**Kriteria Lulus (Expected Result):**
- Pembatasan akses sesuai tier (Free terkunci/terbatas, Plus 3 sesi/bulan, Premium penuh).
- Pada `/ffs-lab/explorer`: **Top Holdings** terurut **menurun (descending)** berdasarkan bobot persentase, referensi halaman selaras (`hal. 1`/`2`/`3`), dan modal pratinjau demo jujur (tidak ada tombol palsu `"Buka di tab baru"` jika memang pratinjau internal).
- Pada `/ffs-lab/analysis`: seluruh **7 tab** tampil tanpa error Console.
- Preset **`1T`** mencakup ≥ 365 hari (mulai `2025-11-28`) sehingga nilai **`Return tahunan`** terhitung normal (tidak kosong/`NaN`).
- Sumbu Y grafik **DCA** dimulai **`≥ Rp0`** untuk data non-negatif.
- Monthly Radar memakai produk katalog resmi (`PRD-0004-SIM`, `PRD-0007-SIM`, `PRD-0010-SIM`).

---

### Modul 7 — Katalog Produk, Filter Risiko & Multi-APERD

- **Akun yang digunakan:** Tamu (*guest*) dan `USER` aktif.
- **Rute:** `/katalog`, `/katalog/filter-risiko`, `/katalog/[id]`, `/katalog/[id]/aperd`, `/katalog/[id]/bandingkan`, `/katalog/[id]/lanjut`

**Langkah Uji:**
1. Sebagai tamu, buka `/katalog`. Pastikan ada CTA **`Daftar Gratis`** di antarmuka.
2. Hitung daftar produk simulasi (`PRD-0001-SIM` s.d. `PRD-0012-SIM`), uji fitur pencarian dan filter.
3. Buka **`PRD-0001-SIM`** dan cek tab/halaman ketersediaan **APERD**.
4. Buka **`PRD-0012-SIM`** dan cek ketersediaan **APERD** (*empty state*).
5. Buka `/katalog/filter-risiko` dan periksa label kesiapan serta nama skema/aturan yang tampil.
6. Dari halaman detail `/katalog/[id]`, klik tautan menuju FFS Lab (`/ffs-lab?productId=...`).
7. Lanjutkan alur **`/aperd` → `/bandingkan` → `/lanjut`**:
   - Periksa *header* pada `/bandingkan`.
   - Centang persetujuan eksplisit di `/lanjut` sebelum melanjutkan.

**Kriteria Lulus (Expected Result):**
- 12 produk katalog (`PRD-0001-SIM` s.d. `PRD-0012-SIM`) tampil dengan filter dan pencarian bekerja normal.
- `PRD-0001-SIM` menampilkan **3 APERD**; `PRD-0012-SIM` menampilkan ***empty state*** yang informatif.
- `/katalog/filter-risiko` menampilkan **`Siap Mengevaluasi Produk`** tanpa teks kode internal mentah seperti `PRODUCT_FILTER_DEMO_V1` atau `ORCA_RISK_SCHEME_V1`.
- Halaman `/bandingkan` tidak menampilkan kode `PB-27` / `PB-29` dan *header* menampilkan **nama akun yang sedang masuk**.
- Halaman `/lanjut` mewajibkan persetujuan eksplisit dan menampilkan pratinjau tautan demo secara jujur (dibedakan jelas dari tautan eksternal *live*).

---

### Modul 8 — Kontrol Akses Berbasis Peran (RBAC Negatif & Positif)

- **Akun yang digunakan:** `raka@orcapedia.id` (`USER`), `admin@orcapedia.id` (`ADMIN`), `content@orcapedia.id` (`CONTENT_MANAGER`), `reviewer@orcapedia.id` (`REVIEWER`).
- **Rute:** `/admin`, `/foundation/editorial`, `/education/editorial`, `/video/editorial`, `/belajar/level-3/preview-config`

**Langkah Uji:**
1. **Uji Negatif (`USER`):**
   - Masuk sebagai `raka@orcapedia.id`.
   - Akses langsung kelima URL staf di atas satu per satu.
   - Untuk `/admin` dan `/belajar/level-3/preview-config`, buka **View Page Source** (`Ctrl+U`) atau tab **Network → Document → Response**.
2. **Uji Positif (Staf):**
   - Keluar lalu masuk sebagai `admin@orcapedia.id`: akses `/admin` dan pastikan panel admin tampil lengkap.
   - Masuk sebagai `content@orcapedia.id`: akses `/foundation/editorial`, `/education/editorial`, `/video/editorial`, dan `/belajar/level-3/preview-config`.
   - Pada `/belajar/level-3/preview-config`, ubah nilai **batas *preview*** → klik **Simpan** → muat ulang halaman (`F5`).
   - Masuk sebagai `reviewer@orcapedia.id`: pastikan akses tinjauan kepatuhan berfungsi sesuai perannya.

**Kriteria Lulus (Expected Result):**
- Pengguna `USER` **ditolak dengan bersih** pada seluruh 5 rute staf.
- Pada respons HTML SSR (*View Page Source* / *Network Document*) untuk `/admin` dan `/belajar/level-3/preview-config`, **tidak ada sedikit pun konten/flash antarmuka admin atau konfigurasi** yang bocor ke pengguna `USER`.
- Setiap peran staf dapat mengakses konsol sesuai kewenangannya.
- Perubahan batas *preview* di `/belajar/level-3/preview-config` **tetap tersimpan di database** setelah halaman dimuat ulang.

---

### Modul 9 — Responsivitas Mobile, Aksesibilitas & Kebersihan Microcopy

- **Akun yang digunakan:** Campuran tamu dan `USER` aktif.
- **Rute:** `/`, `/dashboard`, `/belajar/level-2`, `/katalog`, `/ffs-lab`, `/paket`

**Langkah Uji:**
1. Aktifkan DevTools Device Toolbar dengan ukuran **`375 × 812`**.
2. Kunjungi keenam rute di atas. Di tab Console, jalankan pemeriksaan singkat:
   ```js
   document.documentElement.scrollWidth <= window.innerWidth
   ```
3. Uji navigasi menggunakan *keyboard* (`Tab`, `Shift+Tab`, `Enter`, dan `Esc` untuk menutup modal).
4. Periksa tab **Console** dan **Network** dari seluruh navigasi untuk memastikan tidak ada error `500` atau error React yang tidak tertangani.
5. Lakukan pemeriksaan cepat teks antarmuka:
   - Cek tidak ada kode internal (`PB-xx`, `DT-13`, `BR-51`, `EQUITY`, `GOV_BOND`, `SIMPLE_NAV_RETURN`, `PROVIDER_CONFIRMED`, `ORDER_FULFILLMENT`, `ACCOUNT_ACTIVATED_DEFAULT_FREE`).
   - Cek navigasi *header*: tidak ada menu **`Dashboard`** ganda, dan seluruh tautan **`Belajar`** mengarah ke **`/education`**.

**Kriteria Lulus (Expected Result):**
- Pemeriksaan `document.documentElement.scrollWidth <= window.innerWidth` bernilai **`true`** (tidak ada geser horizontal) pada keenam rute di lebar `375px`.
- Fokus keyboard terlihat jelas, seluruh modal dapat ditutup dengan `Esc`.
- Tidak ada error *runtime* JS maupun respons API `500` yang tak terduga.
- Tidak ada kode internal atau enum mentah yang bocor ke layar pengguna.
- Menu *header* bersih tanpa duplikasi `Dashboard` dan tautan `Belajar` konsisten ke `/education`.

---

## 5. Checklist Cepat Smoke Test (15 Menit) & Template Laporan Bug

### 5.1 Checklist Smoke Test (15 Menit)

Gunakan daftar ringkas ini untuk verifikasi cepat setiap selesai *deploy*:

- [ ] **`/`:** Memuat tanpa error Console; modal FAQ menampilkan `FAQ Pengguna OrcaPedia`; tidak ada `[Sesuaikan:...]`; tombol B2B mengarah ke `mailto:samuelsitompul107@gmail.com`.
- [ ] **`/daftar` & `/masuk`:** Registrasi akun uji baru + OTP `123456` berhasil; `pending@orcapedia.id` dan `suspended@orcapedia.id` tertolak; tombol `Keluar Akun` → `Ya, Keluar` di `/akun` berfungsi.
- [ ] **`/asesmen` → `/dashboard`:** Status kesiapan `Siap Mengevaluasi Produk` tampil konsisten dan tidak ada tautan mati.
- [ ] **`/belajar/progres/pengertian-dan-tujuan`:** *Drag scrollbar* artikel tertahan `≤ 99%` sebelum `Tandai Selesai`; video dapat diputar ulang setelah ≥ 90%.
- [ ] **`/belajar/level-2` (`375 × 812`):** Tidak ada *overflow* horizontal; kuota berjalan normal.
- [ ] **`/paket` → `/pembayaran` → `/metode-pembayaran`:** 1 modal konfirmasi tanpa UUID; `S&K-ORCA-v1.0`; biaya demo `Rp0`; status `SUCCESS` tersinkron penuh.
- [ ] **`/ffs-lab/analysis`:** Preset `1T` menampilkan `Return tahunan`; sumbu Y DCA `≥ Rp0`.
- [ ] **`/katalog`:** 12 produk tampil; `PRD-0001-SIM` punya 3 APERD; `PRD-0012-SIM` tampil *empty state*.
- [ ] **RBAC (`/admin`, `/belajar/level-3/preview-config`):** Akun `USER` tertolak tanpa kebocoran HTML SSR; `admin@orcapedia.id` & `content@orcapedia.id` dapat masuk.
- [ ] **Header & Mobile:** Tidak ada `Dashboard` ganda; tautan `Belajar` menuju `/education`; `scrollWidth <= 375` di 6 rute utama.

---

### 5.2 Template Laporan Bug

Salin templat di bawah ini setiap kali Anda menemukan masalah selama pengujian:

```markdown
### [JUDUL SINGKAT BUG]

- **ID / Nomor:** BUG-XXX
- **Tingkat Keparahan:** Kritis / Tinggi / Sedang / Rendah
- **Lingkungan:** Live (`https://orca-pedia.vercel.app`) / Lokal (`http://localhost:3000`)
- **Mode Aplikasi:** `live_like_demo` / `prototype`
- **Perangkat & Browser:** Desktop (Chrome XX) / Mobile Emulation `375×812`
- **Akun yang Digunakan:** (contoh: `raka@orcapedia.id` — `USER` / Free)
- **URL / Rute:** (contoh: `/belajar/level-2`)

**Langkah Reproduksi:**
1. ...
2. ...
3. ...

**Hasil yang Diharapkan (Expected):**
- ...

**Hasil yang Terjadi (Actual):**
- ...

**Bukti Tambahan (Opsional):**
- Screenshot / rekaman layar:
- Error Console / Network (status code & endpoint):
```
