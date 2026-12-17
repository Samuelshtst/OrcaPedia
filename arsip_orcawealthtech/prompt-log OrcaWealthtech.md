# Prompt Execution Log: Orca Wealthtech

Format pencatatan sesi untuk menjamin transparansi perubahan arsitektur, basis kode, dan database.

---

## Sesi 32: 2026-12-14 — Pengalihan Tautan Tombol "Daftar Gratis" ke `/daftar/jenis-akun`

### 1. Perintah Pengguna
> Pada dashboard tombol "Daftar Gratis", tolong ubah dari /register ke /daftar/jenis-akun

### 2. Perubahan yang Dilakukan
- Mengubah seluruh tautan tombol **"Daftar Gratis"** pada modul `modules/landing_page/` dari `/register` menjadi `/daftar/jenis-akun`:
  - `modules/landing_page/components/landing-header.tsx` (desktop/tablet & mobile drawer)
  - `modules/landing_page/components/hero-section.tsx`
  - `modules/landing_page/components/cta-section.tsx`
  - `modules/landing_page/components/landing-footer.tsx`
  - `modules/landing_page/views/public-document-view.tsx`
- **Skema Database**: Tidak ada perubahan pada `db/schema.prisma`.

### 3. Status Verifikasi
- `npm run type-check` (`tsc --noEmit`): ✅ Lolos (exit code 0).

---

## Sesi 30: 2026-12-14 — Integrasi Menyeluruh PRD-PR-02 v2.1 (PB-01 s.d. PB-40): Direktori 5 Mitra APERD Default, Portal Mitra APERD (PB-36..PB-38), Simulasi Anomali Sonar (PB-39), & Orkestrator Payroll End-to-End (PB-40)

### 1. Perintah Pengguna
> `/plan` Baca dan pahamilah `@product/general/PRD-PR-02_Orca_Wealthtech.md`, integrasikan dokumen ini dengan progres selama ini dengan presisi dan konsisten

### 2. Perubahan yang Dilakukan
- **Tata Kelola Dokumen Spesifikasi (`AGENTS.md` & `product/`)**:
  - Memperbarui `AGENTS.md` agar menyertakan `product/general/PRD-PR-02_Orca_Wealthtech.md` sebagai baseline utama kebutuhan produk v2.1 (`PB-01` s.d. `PB-40`), sambil menjaga dokumen awal (`prd.md`, `us15`..`us35`) tetap utuh sebagai arsip.
  - Menambahkan dokumen spesifikasi `-PR-02`:
    - `product/investment/us15-direktori-mitra-dan-informasi-produk-rdpu-PR-02.md` & `uf15-wf15-dt15-direktori-mitra-dan-produk-PR-02.md` (`PB-15`).
    - `product/investment/us16-persetujuan-eksplisit-program-investasi-PR-02.md` (`PB-16`, pemisahan 3 persetujuan `BR-16`, `CR-13`, `CR-24`).
    - Pasangan folder baru `product/partner/` (`us36/uf36/wf36/dt36`, `us37/uf37/wf37/dt37`, `us38/uf38/wf38/dt38`).
    - `product/dashboard/us39-uf39-wf39-dt39-simulasi-anomali-harga-sonar-PR-02.md` (`PB-39`).
    - `product/program/us40-uf40-wf40-dt40-orkestrasi-payroll-end-to-end-PR-02.md` (`PB-40`).
- **Skema Database Terpusat (`db/schema.prisma` & `db/migrations/20261214050015_add_prd_pr02_pb36_to_pb40/`)**:
  - Memperluas `InvestmentPartner` untuk memisahkan 4 dimensi status (`directoryStatus`, `partnershipStatus`, `verificationStatus`, `integrationStatus`), asal entri (`entryOrigin`: `DEFAULT_MVP` | `ADDITIONAL_PB36`), serta catatan kepatuhan merek `brandDisclaimerNote`.
  - Memperluas `InvestmentProduct` (`dataClassification`, `dataSourceLabel`, `offeringStatus`, `latestNavPerUnit`, `latestNavDate`) dan `InvestmentProgramConsent` (`dataProcessingConsent`, `payrollDeductionAuthorization`, `investmentInstructionConsent`).
  - Menambahkan 7 model baru: `UserPartnerSelection`, `AperdPartnerAdmin`, `AperdPartnerRegistrationRequest`, `ProductNavRecord`, `SonarAnomalySimulationLog`, `PayrollOrchestrationRun`, dan `PayrollOrchestrationStep`.
  - Menerapkan migrasi SQLite lokal (`20261214050015_add_prd_pr02_pb36_to_pb40`) lalu mengembalikan `datasource db.provider = "postgresql"` agar siap deployment produksi Vercel/Supabase.
- **Komponen Integritas Simulasi Bersama (`shared/`)**:
  - `shared/components/ui/simulation-status-badge.tsx` (`SimulationStatusBadge` & `SimulationBoundaryNotice`, diekspor via `shared/components/ui/index.ts`) untuk menegaskan prinsip *Realistic Product Experience, Simulated Financial Execution* (`CR-27`, `CR-28`, `NFR-25`, `NFR-28`).
- **Ekstensi Peran `aperd_admin` & Pemisahan Jalur `PB-07` vs `PB-36` (`modules/auth/` & `modules/landing_page/`)**:
  - Memperluas `ACCOUNT_TYPES` di `modules/auth/types/register.ts` (`employee | company_admin | individual | aperd_admin`), `DASHBOARD_ROUTES` (`/dashboard/mitra`), `ACCOUNT_TYPE_DISPLAY_LABELS`, `REGISTER_SUCCESS_COPY`, tipe OTP, `profile-service.ts`, `profile-view-card.tsx`, serta `AUDIT_ACTION_LABELS` di `modules/auth/constants/security.ts`.
  - Menambahkan tautan terpisah pengajuan Mitra APERD tambahan (`/daftar/mitra`) pada `/daftar/jenis-akun` dan `LandingFooter`, menjaga `PB-07` (Perusahaan) dan `PB-36` (Mitra APERD) tetap terpisah tegas.
- **Direktori 5 Mitra APERD Default, Pemilihan Mitra, & Persetujuan 3-Lapis (`modules/investment/`)**:
  - `modules/investment/server/rdpu-seed.ts`: Mengonfigurasi seed idempoten untuk 5 entri mitra default MVP (**Bibit, AyoVest, Bareksa, tanamduit, Ajaib**), 4 status terpisah, produk RDPU demonstrasi berlabel (`DEMO_SIMULATION`), *disclaimer* non-afiliasi `CR-37`/`CR-38`, serta `ProductNavRecord` awal bersumber dan bertanggal (`KPI-18`, `KPI-27`).
  - `modules/investment/server/rdpu-catalog-service.ts`, `actions/rdpu-catalog-action.ts`, `components/aperd-directory-panel.tsx`, `components/rdpu-product-card.tsx`, dan `views/rdpu-catalog-view.tsx`: Menggabungkan 5 entri default + mitra tambahan `PB-36` aktif (`BR-06`), menyimpan pilihan mitra ke `UserPartnerSelection` + `AuditLog` (`FR-11`, `FR-36`), dan menampilkan NAB referensi beserta sumber data.
  - `modules/investment/constants/program-consent.ts` & `server/program-consent-service.ts`: Menegaskan pemisahan 3 kotak persetujuan (*data*, *otorisasi payroll simulasi*, *instruksi investasi mandiri*).
- **Modul Portal Mitra APERD `PB-36`, `PB-37`, & `PB-38` (`modules/partner/`)**:
  - Membangun `modules/partner/` (`constants/partner.ts`, `types/partner.ts`, `schemas/partner-schema.ts`, `server/partner-service.ts`, `actions/partner-action.ts`, `components/partner-dashboard-shell.tsx`, `views/partner-registration-view.tsx`, `views/partner-dashboard-view.tsx`, `views/partner-products-view.tsx`, `views/partner-nav-orders-view.tsx`, `views/partner-loading.tsx`).
  - Menghubungkan perhitungan alokasi unit di `modules/payment/server/order-processing-service.ts` (`PB-31`) dan `modules/program/server/payroll-settlement-service.ts` (`PB-33`) agar memprioritaskan `ProductNavRecord` referensi dari `PB-38`.
- **Simulasi Anomali Harga Orca Sonar `PB-39` (`modules/dashboard/`)**:
  - Menambahkan `constants/orca-sonar-anomaly.ts`, `server/orca-sonar-anomaly-service.ts`, `components/orca-sonar-anomaly-simulator.tsx`, aksi `recordSonarAnomalySimulationAction`, serta tab **Simulasi Anomali Harga (PB-39)** di `views/orca-sonar-view.tsx` (`FR-32`, `BR-20`, `BR-21`, `R-16`).
- **End-to-End Payroll Investment Orchestrator `PB-40` (`modules/program/`) & Rute Tipis (`app/`)**:
  - Menambahkan `constants/payroll-orchestration.ts`, `types/payroll-orchestration.ts`, `schemas/payroll-orchestration-schema.ts`, `server/payroll-orchestration-service.ts`, `actions/payroll-orchestration-action.ts`, `views/payroll-orchestration-view.tsx`, dan `views/payroll-orchestration-loading.tsx` (mengkoordinasikan 5 tahap `PB-16/17` -> `PB-32` -> `PB-33` -> `PB-38/31` -> `PB-20/25` tanpa menggantikan fungsi mandiri `PB-32` & `PB-33` serta tanpa mengekspos portofolio individu ke HR).
  - Menambahkan menu **Orkestrasi E2E** di `CompanyDashboardShell`, allowlist rute di `modules/notifications/utils/notification-rules.ts`, rute tipis di `app/daftar/mitra/`, `app/dashboard/mitra/`, `app/mitra/produk/`, `app/mitra/nab-order/`, `app/payroll/orkestrasi/`, `app/payroll/orkestrasi/[companyId]/`, serta pembaruan `app/dashboard/[role]/page.tsx` dan `README.md`.

### 3. Status Verifikasi
- `npm run type-check` (`tsc --noEmit`): ✅ Lolos (exit code 0, tanpa error TypeScript).
- Uji integrasi database & alur `PRD-PR-02` (`verify-prd-pr02.mjs` pada SQLite lokal): ✅ Lolos (`ALL_PRD_PR02_INTEGRATION_CHECKS_PASSED` — memverifikasi 5 mitra default + 4 status + `ProductNavRecord` awal `KPI-27`/`KPI-18`, kontrol visibilitas mitra tambahan `PB-36` sebelum vs sesudah aktivasi `BR-04`/`KPI-28`, master produk `PB-37`, pencatatan NAB `PB-38`, pilihan mitra direktori `FR-36`, simulasi anomali `PB-39`, 3 persetujuan terpisah `PB-16`, serta `PayrollOrchestrationRun` 5 tahap `PB-40` lengkap dengan pembersihan data uji).
- `npx prisma generate` & `npx prisma validate` (dengan `provider = "postgresql"`): ✅ Lolos (`The schema at db\schema.prisma is valid`).
- `npm run build` (`next build`): ✅ Sukses (exit code 0; seluruh rute termasuk `/daftar/mitra`, `/dashboard/mitra`, `/mitra/produk`, `/mitra/nab-order`, `/payroll/orkestrasi`, dan `/payroll/orkestrasi/[companyId]` lolos kompilasi produksi Next.js, ESLint, dan pengecekan tipe).

---

## Sesi 29: 2026-12-11 — Implementasi Kebijakan Privasi, Syarat & Ketentuan, dan FAQ Brand Guidelines ke Pendaftaran, Footer, dan Keamanan & Privasi

### 1. Perintah Pengguna
> Terdapat file baru:
> - `product/general/Kebijakan-Privasi-Orca-Wealthtech.md`
> - `product/general/Syarat-dan-Ketentuan-Orca-Wealthtech.md`
> - `product/general/FAQ-Orca-Wealthtech-Brand-Guidelines.md`
>
> Implementasikan ke halaman pendaftaran, footer, dan halaman Keamanan & Privasi.

### 2. Perubahan yang Dilakukan
- **Loader & Renderer Dokumen Publik (`modules/landing_page/`)**:
  - `modules/landing_page/lib/markdown-loader.ts`: Membaca langsung berkas Markdown di `product/general/` saat *build* statis Next.js, mengekstrak judul, tanggal pembaruan terakhir, serta daftar isi (*Table of Contents*) dari heading `##`.
  - `modules/landing_page/components/markdown-document.tsx`: Renderer Markdown *server-side* tanpa dependensi eksternal sesuai sistem desain Orca (`Plus Jakarta Sans` + `Inter`, tabel, *blockquote*, daftar bernomor/sub-bullet, *swatch* kode HEX, dan pemetaan tautan internal antar-dokumen).
  - `modules/landing_page/views/public-document-view.tsx` & `modules/landing_page/views/legal-pages.tsx`: Tampilan halaman dokumen publik dengan *sticky header*, *hero banner* Deep Navy, tab switcher antar-dokumen (`min-h-[48px]`), sidebar Daftar Isi *sticky*, dan `LandingFooter`.
- **Rute Tipis Publik (`app/`)**:
  - `app/kebijakan-privasi/page.tsx` (`/kebijakan-privasi`), `app/syarat-ketentuan/page.tsx` (`/syarat-ketentuan`), `app/faq/page.tsx` (`/faq`).
  - Rute pengalihan kompatibilitas: `app/pemberitahuan-privasi/page.tsx` → `/kebijakan-privasi` dan `app/syarat-penggunaan/page.tsx` → `/syarat-ketentuan`.
- **Halaman Pendaftaran (`modules/auth/`)**:
  - `modules/auth/constants/register.ts`: Memperbarui `CONSENT_DOCUMENTS` (`/register`) ke `/syarat-ketentuan` dan `/kebijakan-privasi` (versi `2026-12-v1`).
  - `modules/auth/components/individu-registration-form.tsx` (`/daftar/individu`) & `modules/auth/components/perusahaan-registration-form.tsx` (`/daftar/perusahaan`): Mengubah teks Syarat & Ketentuan serta Kebijakan Privasi pada checkbox persetujuan menjadi tautan klikabel (`target="_blank" rel="noopener noreferrer"` dengan `stopPropagation`).
- **Footer & Seksi FAQ Landing Page (`modules/landing_page/`)**:
  - `modules/landing_page/components/landing-footer.tsx`: Mengarahkan tautan `FAQ` ke `/faq`, memperbarui anchor `#tentang`/`#layanan` menjadi `/#tentang` dan `/#layanan`, serta menambahkan tautan **Kebijakan Privasi**, **Syarat & Ketentuan**, dan **FAQ Brand** di baris bawah hak cipta (`min-h-[48px]`).
  - `modules/landing_page/components/faq-section.tsx`: Menambahkan tautan ke halaman `/faq` (**FAQ Brand Guidelines Orca Wealthtech**).
- **Halaman Keamanan & Privasi (`modules/auth/`)**:
  - `modules/auth/components/legal-documents-card.tsx`: Kartu **Dokumen Legal & Hak Data Pribadi** berisi tautan cepat ke Kebijakan Privasi, Syarat & Ketentuan, dan FAQ Brand Guidelines beserta kontak resmi hak subjek data (`info@orcawealthtech.id`).
  - `modules/auth/views/security-settings-view.tsx` & `modules/auth/components/privacy-settings-card.tsx`: Memasang `LegalDocumentsCard` pada `/keamanan` dan menambahkan tautan **Baca Kebijakan Privasi** pada kartu pengaturan privasi.
- **Skema Database**: Tidak ada perubahan pada `db/schema.prisma`.

### 3. Status Verifikasi
- `npm run type-check` (`tsc --noEmit`): ✅ Lolos (exit code 0, tanpa error TypeScript).
- `npm run build` (`next build`): ✅ Sukses (exit code 0; seluruh rute termasuk rute statis baru `○ /kebijakan-privasi`, `○ /syarat-ketentuan`, `○ /faq`, `○ /pemberitahuan-privasi`, dan `○ /syarat-penggunaan` lolos kompilasi produksi Next.js, ESLint, dan pengecekan tipe).

---

## Sesi 28: 2026-12-11 — Pengambilan 35 Tangkapan Layar Desktop Aplikasi Live & Penyisipan ke `Laporan-Final-Vibe-Coder.docx`

### 1. Perintah Pengguna
> Mengambil tangkapan layar (*screenshot*) desktop (`1280×800`) seluruh 35 fitur (`US1` s.d. `US35`) secara langsung dari aplikasi *live* `https://orca-wealthtecha.vercel.app/` menggunakan tiga akun uji *dummy* (`employee`, `company_admin`, dan `individual`) serta menyisipkannya ke dalam `laporan/Laporan-Final-Vibe-Coder.docx`. *(Kredensial uji tidak dicatat pada log demi keamanan).*

### 2. Perubahan yang Dilakukan
- **Pengambilan 35 Tangkapan Layar Desktop Asli (`laporan/screenshots/us01.png` s.d. `us35.png`)**:
  - Menginstal `playwright` (`1.65.3`) dan menjalankan otomatisasi peramban Chrome *headless* (`1280×800`, `device_scale_factor = 1.5`) langsung terhadap aplikasi *live* `https://orca-wealthtecha.vercel.app/`.
  - Memotret seluruh **35 fitur (`US1` s.d. `US35`)** lintas kondisi publik (`/` s.d. `/daftar/individu`, serta alur registrasi *dummy* untuk memotret layar aktif 6-digit OTP `/verifikasi-otp` `US26`), peran `employee` (`/dashboard/karyawan`, modal konfirmasi **"Keluar dari akun? / Ya, Keluar"** `US3`, `/profil`, `/produk`, `/program/persetujuan`, `/orca-stream`, halaman kelola instruksi `/orca-stream/instruksi/[id]` `US18`, `/orca-stream/riwayat`, `/orca-stream/portofolio`, `/orca-goals`, `/orca-sonar`, `/notifikasi`, `/keamanan`, `/verifikasi-kyc`, `/akun-investor`, `/pesan-investasi`, `/pembayaran-rekening`, `/pesanan/status`, `/portofolio/penjualan-kembali`), serta peran `company_admin` (`/dashboard/perusahaan`, `/organisasi`, `/peserta`, `/integrasi`, `/orca-pod`, `/payroll/siklus`, `/payroll/penyelesaian-dana`, `/penanganan-transaksi`).
- **Penyisipan Otomatis ke `laporan/Laporan-Final-Vibe-Coder.docx`**:
  - Menggantikan seluruh **35 placeholder** `[Sisipkan gambar: tangkapan layar fitur US1]` hingga `[Sisipkan gambar: tangkapan layar fitur US35]` dengan gambar PNG asli berukuran proporsional (`5,4 inci` / ~`13,7 cm`, sejajar lebar konten & tabel), berbingkai tipis `#CBD5E1`, rata tengah, dan `keep_with_next = True` tepat di atas caption `Gambar 7.` hingga `Gambar 41.`.
- **Sterilitas Workspace & Skema**: Seluruh skrip bantu dijalankan dari direktori *scratch* di luar repositori (tidak ada skrip sementara tertinggal di `laporan/`), dan tidak ada perubahan pada `db/schema.prisma` maupun kode aplikasi.

### 3. Status Verifikasi
- Validitas ZIP/XML `laporan/Laporan-Final-Vibe-Coder.docx` (`7.075.634 bytes`): ✅ Lolos (seluruh bagian XML/`.rels` valid).
- Audit penyisipan gambar (`verify_embedded.py`): ✅ `ALL_35_SCREENSHOT_EMBED_CHECKS_PASSED` — tepat **37 media tertanam** (`2` bawaan template + `35` screenshot `US1`–`US35`), **0** placeholder tersisa, **35/35** caption `Gambar 7.`–`Gambar 41.` terpasang langsung di bawah gambar terkait, serta `Heading 1` (`10/10`) & `Heading 2` (`52/52`) tetap cocok persis.

---

## Sesi 27: 2026-12-11 — Perakitan Dokumen Word `laporan/Laporan-Final-Vibe-Coder.docx` dari Template `UAS KIKD 2026.docx`

### 1. Perintah Pengguna
> Baca `@laporan/bab-2-4-dan-lampiran-5.md`, `@laporan/bab-5-bagian-1.md`, dan `@laporan/bab-5-bagian-2.md`, serta periksa file template Word `@laporan/UAS KIKD 2026.docx`.
> Tugas: Buat skrip Python (`python-docx`) untuk menyalin `@laporan/UAS KIKD 2026.docx` menjadi `@laporan/Laporan-Final-Vibe-Coder.docx`, lalu sisipkan isi draf Bab 2.4, Bab 5 (5.1 sampai 5.6), dan Lampiran 5 tepat pada bagian yang sesuai tanpa merusak margin, header/footer, maupun penomoran halaman bawaan template. Konversi seluruh tabel Markdown menjadi tabel Word asli, jalankan skripnya, dan hapus skrip sementara setelah file `.docx` selesai dibuat.

### 2. Perubahan yang Dilakukan
- **Instalasi Dependensi & Inspeksi XML Template**: Menginstal `python-docx` (`1.2.0`) dan membedah struktur XML `laporan/UAS KIKD 2026.docx` (31 *section*, 19 berkas *footer*, gaya `Normal`, `Heading 1`–`Heading 6`, penomoran otomatis `numId=9` untuk Bab 2 dan `numId=5` untuk Bab 5, serta posisi kotak panduan kuning `<mc:AlternateContent>`).
- **Perakitan `laporan/Laporan-Final-Vibe-Coder.docx` via Skrip Sementara `python-docx`**:
  - Menyalin verbatim `laporan/UAS KIKD 2026.docx` menjadi `laporan/Laporan-Final-Vibe-Coder.docx` sehingga seluruh 19 bagian *footer*, *header*, *style*, penomoran otomatis, dan 10 judul `Heading 1` serta 52 `Heading 2` tetap utuh.
  - **Bab 2.4 (`Teknologi Pengembangan`)**: Mengganti kotak panduan kuning dengan konten lengkap dari `laporan/bab-2-4-dan-lampiran-5.md` (`2.4.1`, `2.4.2`, `2.4.3` menggunakan `Heading 3` bernomor otomatis `numId=9`, daftar bernomor & sub-bullet berindentasi rapi, dan format *bold*/*italic*/*inline code*).
  - **Bab 5 (`5.1` s.d. `5.6`)**: Menyisipkan pengantar Bab 5, Sub-bab `5.1` (+ **Tabel 6. Tech stack** 7×3 asli Word), `5.2` (`5.2.1` pohon direktori monospace berbingkai + `5.2.2`), `5.3` (diagram alur panah Unicode + **Tabel 7. Contoh prompt-log** 6×4 asli Word, tanpa catatan penyusunan sementara), `5.4` (seluruh **35 sub-bab** `5.4.1 US1` s.d. `5.4.35 US35` dari `laporan/bab-5-bagian-2.md` dengan 35 kotak placeholder gambar & caption `Gambar 7.` s.d. `Gambar 41.`), `5.5` (`5.5.1` ERD tekstual 9 domain, `5.5.2`, `5.5.3` + blok perintah build), dan `5.6` (+ **Tabel 8. Tantangan implementasi** 6×3 asli Word). Merapikan artefak *section break* + angka statis `'11'` di tengah placeholder `US1` dengan tetap mewariskan margin standar Bab 5 (`top=3,39 cm`, `bottom=1,69 cm`, `left/right=2,75 cm`) ke penutup Bab 5.
  - **Lampiran 5**: Menghapus hanya kotak panduan kuning yang menempel pada paragraf judul `Lampiran 5`, mempertahankan judul aslinya, lalu menyisipkan pengantar, subjudul, dan **Tabel Rekam Jejak Lengkap Prompt-Log** asli Word (**42×5**, terdiri dari 1 baris *header* berulang `tblHeader` + 41 baris sesi kronologis dengan konversi `<br>` menjadi *line break*).
- **Pembersihan Skrip Sementara**: Menghapus skrip sementara `laporan/_build_laporan_final.py` setelah dokumen selesai dibuat dan diverifikasi.
- **Skema Database & Kode Aplikasi**: Tidak ada perubahan pada `db/schema.prisma` maupun kode sumber aplikasi.

### 3. Status Verifikasi
- Validitas ZIP/XML `laporan/Laporan-Final-Vibe-Coder.docx` (`1.025.259 bytes`): ✅ Lolos (46/46 berkas XML & `.rels` terurai bersih tanpa galat).
- Integritas struktur template: ✅ `Heading 1` (10/10) dan `Heading 2` (52/52) cocok persis; 19/19 berkas *footer* identik secara semantik (0 selisih).
- Kelengkapan isi & tabel Word asli: ✅ Bab 2.4 (`3` `Heading 3`), Bab 5 (`2` `Heading 3` di 5.2, `35` `Heading 3` `US1`–`US35` + `35` placeholder/caption `Gambar 7`–`Gambar 41` di 5.4, `3` `Heading 3` di 5.5), 4 tabel Word asli (`Tabel 6` 7×3, `Tabel 7` 6×4, `Tabel 8` 6×3, `Lampiran 5` 42×5 semuanya ber-`tblHeader` dan `cantSplit`).
- Audit kebersihan sintaks Markdown & sisa panduan kuning pada ketiga area sisipan (472 elemen): ✅ 0 temuan (`0` markdown mentah `**`/`*`/`` ` ``/`<br>`/`$$`, `0` kotak panduan kuning tersisa).
- Verifikasi penghapusan skrip sementara: ✅ `laporan/_build_laporan_final.py` sudah terhapus dari direktori `laporan/`.

---

## Sesi 26: 2026-12-11 — Penyusunan Draf Bab 2.4 Teknologi Pengembangan & Lampiran 5 Prompt-Log Lengkap

### 1. Perintah Pengguna
> Baca `@AGENTS.md`, `@GEMINI.md`, `@project/prompt-log.md`, dan baca bagian Bab 2.4 serta Lampiran 5 pada file outline laporan `@laporan/Master Outline Laporan Akhir Orca Wealthtech.md`.
> Tugas: Buatkan draf dokumentasi untuk Bab 2.4 dan Lampiran 5 ke dalam file baru `laporan/bab-2-4-dan-lampiran-5.md` menggunakan bahasa Indonesia formal standar laporan akademik (Bab 2.4 konseptual-metodologis mencakup metodologi *vibe coding* *Specification-First*, *human-in-the-loop*, strategi konteks & efisiensi kuota Antigravity dengan pembagian peran Gemini Pro/Flash; serta Lampiran 5 menyalin dan merapikan seluruh entri `project/prompt-log.md` secara kronologis ke dalam tabel Markdown terstruktur bebas rahasia `.env`).

### 2. Perubahan yang Dilakukan
- **Penyelarasan Outline & Ekstraksi Kronologis `prompt-log.md`**: Memverifikasi penomoran dan judul resmi pada `laporan/Master Outline Laporan Akhir Orca Wealthtech.md` (**2.4 Teknologi Pengembangan** dan **Lampiran 5. Dokumentasi Tech Stack, Struktur Proyek, Isi Lengkap AGENTS.md, dan Prompt-Log Lengkap**) serta mengekstrak seluruh **41 sesi** terdokumentasi (Sesi 1 s.d. Sesi 25 beserta sub-sesinya) dalam urutan kronologis menaik.
- **Penyusunan Draf (`laporan/bab-2-4-dan-lampiran-5.md`)**:
  - **Bab 2.4 Teknologi Pengembangan** (konseptual-metodologis, tidak mengulang detail kode Bab 5):
    - `2.4.1 Landasan Arsitektur Aplikasi Web Modern dan Infrastruktur Pengembangan` (*frontend* responsif, validasi *server-side*, basis data relasional & ORM *schema-first*, *version control* Git, *cloud deployment* & *environment variables*).
    - `2.4.2 Konsep dan Metodologi Vibe Coding Berbasis Specification-First` (paket dokumen atomik `us`/`uf`/`wf`/`mo`/`dt`, pemisahan struktural `product/` dan `modules/`, serta gerbang kendali *human-in-the-loop* untuk perencanaan, skema basis data, dan audit keamanan).
    - `2.4.3 Strategi Pengelolaan Konteks dan Efisiensi Kuota Agen AI di Antigravity` (aturan pagar deklaratif `AGENTS.md`/`GEMINI.md`, isolasi sesi per fitur/fase & ekstraksi desain awal, serta pembagian peran model **Gemini Pro** dan **Gemini Flash**).
  - **Lampiran 5 (Rekam Jejak Lengkap Prompt-Log)**: Merapikan seluruh **41 sesi** secara kronologis dari Sesi 1 (2026-11-23) hingga Sesi 25 (2026-12-11) ke dalam tabel Markdown 5 kolom (`No / Tanggal | Fitur / PB | Prompt Utama | Hasil AI | Tindak Lanjut / Perbaikan`) yang steril dari rahasia `.env`, token sesi, URL database asli, ID deployment mentah, dan angka OTP statis.
- **Skema Database & Kode Aplikasi**: Tidak ada perubahan pada `db/schema.prisma` maupun kode sumber aplikasi.

### 3. Status Verifikasi
- Audit struktur heading & kelengkapan baris Lampiran 5 via PowerShell: ✅ Lengkap (94 baris, ~5.044 kata; tepat **41/41 entri kronologis** dari Sesi 1 hingga Sesi 25).
- Audit sterilitas rahasia (`postgresql://`, `postgres://`, `supabase.co`, JWT/API key, nilai OTP statis mentah, ID deployment): ✅ Bersih (0 temuan kebocoran).

---

## Sesi 25: 2026-12-11 — Penyusunan Draf BAB 5 Sub-bab 5.4 Implementasi Fitur (`US1` s.d. `US35`)

### 1. Perintah Pengguna
> Baca `@AGENTS.md`, `@laporan/Master Outline Laporan Akhir Orca Wealthtech.md`, serta telusuri seluruh file spesifikasi `us*.md` dan `uf*.md` di `@product/` (`landing_page`, `auth`, `dashboard`, `program`, `investment`, `notifications`, `payment`) beserta implementasi kode aktualnya di `@modules/`, `@shared/`, dan `@app/`.
> Tugas: Susun draf lengkap khusus sub-bab 5.4 Implementasi Fitur ke dalam file baru `laporan/bab-5-bagian-2.md` berurutan dari `5.4.1 US1` hingga `5.4.35 US35` sesuai nomor dan judul pada `us*.md` (memuat Konteks & Prompt Kunci, Struktur Kode & Arsitektur nyata di `modules/`/`shared/`/`app/`, Ketertelusuran Acceptance Criteria & Keamanan, serta placeholder gambar berurutan `Gambar 7` hingga `Gambar 41`), lalu verifikasi bahwa seluruh path file yang disebut benar-benar ada di repositori.

### 2. Perubahan yang Dilakukan
- **Inventarisasi Menyeluruh Spesifikasi & Basis Kode**: Mengekstrak seluruh 35 berkas `product/*/us*.md`, 34 berkas `product/*/uf*.md`, serta 500 baris inventaris berkas dan simbol ekspor nyata dari `app/`, `modules/`, dan `shared/`.
- **Penyusunan Draf Sub-bab 5.4 (`laporan/bab-5-bagian-2.md`)**:
  - Menyusun secara berurutan **35 sub-bab** (`5.4.1 US1: Landing Page` hingga `5.4.35 US35: Penanganan Transaksi Gagal dan Rekonsiliasi`) dalam bahasa Indonesia formal standar laporan akademik.
  - Setiap sub-bab memuat struktur konsisten: **Konteks & Prompt Kunci**, **Struktur Kode & Arsitektur** (menyebutkan nama berkas, *Server Actions*, skema Zod, layanan server, komponen UI/view nyata di `modules/`, `shared/`, dan rute tipis `app/`), **Ketertelusuran Acceptance Criteria & Keamanan** (pemetaan AC ke kode validasi, RBAC 3 peran, *k-anonymity* Orca Pod, guardrail *Mode Sandbox*, dan *prototype auto-verification*), serta placeholder tangkapan layar berurutan (`Gambar 7. Tampilan fitur US1` hingga `Gambar 41. Tampilan fitur US35`).
- **Skema Database & Kode Aplikasi**: Tidak ada perubahan pada `db/schema.prisma` maupun kode sumber aplikasi.

### 3. Status Verifikasi
- Audit keberadaan path lengkap (`app/`, `modules/`, `shared/`, `db/`) via PowerShell: ✅ **356/356 path unik terverifikasi ada** (0 *missing*).
- Audit keberadaan nama berkas pendek (`*.ts`/`*.tsx`) via PowerShell: ✅ **99/99 nama berkas unik terverifikasi ada** (0 *missing*).
- Audit kelengkapan sub-bab (`5.4.1 US1`–`5.4.35 US35`) dan placeholder gambar (`Gambar 7`–`Gambar 41`): ✅ **35/35 sub-bab & 35/35 placeholder lengkap** (580 baris, ~9.270 kata).
- Audit sterilitas rahasia (`.env`, URL PostgreSQL/Supabase, token/API key, angka OTP statis): ✅ Bersih (0 temuan).

---

## Sesi 24: 2026-12-11 — Penyusunan Draf BAB 5 Implementasi Vibe Coding (Bagian 1: Sub-bab 5.1, 5.2, 5.3, 5.5, dan 5.6)

### 1. Perintah Pengguna
> Bertindaklah sebagai Vibe Coder proyek Orca Wealthtech. Baca `@AGENTS.md`, `@GEMINI.md`, `@package.json`, `@db/schema.prisma`, `@project/prompt-log.md`, `@product/general/tech-stack.md`, file `.docx` di `UAS KIKD 2026`, serta file outline laporan `@laporan/Master Outline Laporan Akhir Orca Wealthtech.md`.
> Tugas: Susun draf lengkap BAB 5 IMPLEMENTASI VIBE CODING untuk sub-bab 5.1, 5.2, 5.3, 5.5, dan 5.6 ke dalam file baru `laporan/bab-5-bagian-1.md` menggunakan bahasa Indonesia formal standar laporan akademik (meliputi Tabel 6 Tech stack, pohon direktori aktual & peran `AGENTS.md`/`GEMINI.md`, alur vibe coding & Tabel 7 Contoh prompt-log, ERD tekstual 55 model `db/schema.prisma` + Git + alur migrasi/deployment tanpa mencantumkan secret `.env`, serta Tabel 8 Tantangan implementasi).

### 2. Perubahan yang Dilakukan
- **Penelaahan Artefak Proyek & Panduan Laporan**: Membaca `AGENTS.md`, `GEMINI.md`, `package.json`, `db/schema.prisma` (55 model), `project/prompt-log.md` (39 sesi eksekusi Sesi 1–23), `product/general/tech-stack.md`, `product/general/brand-guideline-orca-wealthtech.md`, `tailwind.config.ts`, `app/globals.css`, `.env.example`, `.gitignore`, `README.md`, `laporan/Master Outline Laporan Akhir Orca Wealthtech.md`, serta mengekstrak templat resmi `laporan/UAS KIKD 2026.docx` dan memetakan pohon direktori aktual (`app/`, `modules/`, `product/`, `db/`, `shared/`, `project/`) beserta riwayat `git log`.
- **Penyusunan Draf Laporan (`laporan/bab-5-bagian-1.md`)**:
  - **5.1 Tech Stack**: Menguraikan rasionalisasi arsitektur *full-stack TypeScript* untuk alur *vibe coding*, ekstraksi *design system* Tailwind CSS v3 (palet warna Orca `#0B192C`, `#1A5F7A`, `#48CFCB`, font *Plus Jakarta Sans* & *Inter*, `.tabular-nums`, dan ergonomi sentuh `min-h-[48px]`), serta **Tabel 6. Tech stack** (Frontend, Backend, Database/ORM, Auth/RBAC, Version Control, Deployment).
  - **5.2 Struktur Proyek dan Aturan Agent**: Menampilkan pohon direktori aktual proyek (`app/` 56 rute, `modules/` 7 modul / 397 berkas, `product/` 144 berkas, `db/` 55 model & 15 migrasi, `shared/` 19 berkas, `project/prompt-log.md`) serta menjabarkan peran tata kelola `AGENTS.md` dan `GEMINI.md`.
  - **5.3 Alur Vibe Coding per Sprint**: Menjelaskan siklus 5 tahap (*Spesifikasi* → *Rekayasa Prompt* → *Review Kritis & Uji* → *Perbaikan* → *`prompt-log.md` & Git Commit*) serta **Tabel 7. Contoh prompt-log** berisi 5 contoh nyata representatif (Sesi 1, Sesi 13F, Sesi 14, Sesi 20, dan Sesi 23).
  - **5.5 Database, Version Control, dan Deployment**: Menyajikan ERD tekstual 9 domain (55 model) pada `db/schema.prisma`, konvensi Git & `.gitignore`, alur migrasi lokal (SQLite) vs produksi (Vercel/PostgreSQL Supabase), serta manajemen *environment variables* steril tanpa secret atau URL database asli.
  - **5.6 Tantangan dan Cara Mengatasinya**: Menyusun **Tabel 8. Tantangan implementasi** mencakup manajemen token/kuota spesifikasi besar, transisi Prisma lokal–produksi (`P1012`/`P3019`), mode bypass prototipe & isolasi OTP statis sandbox, privasi agregat *Orca Pod* (`PB-23`) + sinkronisasi `CustomerProfile` akun individu, serta validasi rekening utama KYC, *snapshot* pencairan, dan idempotensi transaksi (`PB-30`–`PB-35`).
- **Skema Database**: Tidak ada perubahan pada `db/schema.prisma` maupun kode sumber aplikasi.

### 3. Status Verifikasi
- Audit struktur heading & penomoran tabel (`5.1`, `5.2`, `5.3`, `5.5`, `5.6`, `Tabel 6`, `Tabel 7`, `Tabel 8`) pada `laporan/bab-5-bagian-1.md`: ✅ Lengkap dan selaras dengan `laporan/UAS KIKD 2026.docx` dan `Master Outline Laporan Akhir Orca Wealthtech.md`.
- Audit sterilitas rahasia (`.env`, URL PostgreSQL/Supabase, JWT/API key, angka OTP statis) pada `laporan/bab-5-bagian-1.md`: ✅ Bersih (0 temuan kebocoran rahasia).

---

## Sesi 23: 2026-12-08 — Implementasi Lengkap Modul Payment PB-30, PB-31, dan PB-34 (Alur Pembayaran, Settlement, hingga Penjualan Kembali)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan kode order di @modules/investment/.
> Kemudian baca seluruh dokumen PB30, PB31, dan PB34 di @product/payment/:
> us30-...md, uf30-...md, wf30-...md, mo30-...html
> us31-...md, uf31-...md, wf31-...md, mo31-...html
> us34-...md, uf34-...md, wf34-...md, mo34-...html.
>
> Tugas:
> Buat modul modules/payment/ yang mencakup:
> - PB30 (Metode Pembayaran & Rekening Bank Utama): CRUD rekening bank milik user (validasi nama pemilik rekening harus sesuai nama terverifikasi KYC), penetapan rekening utama untuk pencairan dana, serta pilihan metode pembayaran.
> - PB31 (Pemrosesan Pesanan & Konfirmasi Investasi): Server Action pemrosesan pembayaran & simulasi konfirmasi settlement dari mitra (mengubah status order dari PENDING_PAYMENT / PROCESSING menjadi SETTLED, menghitung unit penyertaan berdasarkan NAB, dan memperbarui portofolio PB20).
> - PB34 (Penjualan Kembali & Pencairan Investasi): Validasi kepemilikan unit/saldo portofolio aktif, pembuatan instruksi redemption (sebagian atau seluruhnya) menuju rekening bank utama user, serta simulasi penyelesaian pencairan dana.
> Bangun antarmuka ketiganya sesuai wf30/mo30, wf31/mo31, dan wf34/mo34 menggunakan komponen shared/.
> Hubungkan ke rute tipis di app/ dengan proteksi sesi JWT, uji alur beli hingga jual kembali di lokal, lalu catat ke project/prompt-log.md

### 2. Perubahan yang Dilakukan

**1. Skema Database (`db/schema.prisma`)**
- Tidak ada perubahan tabel atau migrasi Prisma baru karena seluruh tabel (`UserBankAccount`, `PaymentChannel`, `PaymentTransaction`, `SonarTransactionReflection`, `InvestmentOrder`, `RedemptionOrder`, `InvestmentTransaction`, `InvestmentTransactionEvent`, `PortfolioSummarySnapshot`, `PortfolioHoldingItem`, `AuditLog`, `UserNotification`) telah tersedia di `db/schema.prisma`.
- Tetap memastikan `datasource db.provider = "postgresql"` untuk kompatibilitas deployment produksi Vercel/Supabase.

**2. Helper Sinkronisasi Portofolio Bersama (`modules/payment/server/portfolio-sync.ts`)**
- Membangun `syncUserPortfolioSnapshotTx()` untuk menyinkronkan ulang `PortfolioSummarySnapshot` dan `PortfolioHoldingItem` (PB-20) secara atomik dalam transaksi Prisma, mencakup transaksi pembelian (`+`) maupun transaksi penjualan kembali / redemption (`-`) dengan pengurangan modal proporsional (average cost basis) dan penyaringan posisi bersisa 0 unit (`availabilityStatus = 'EMPTY'`).

**3. PB-30 — Metode Pembayaran & Rekening Bank Utama (`modules/payment/`)**
- `constants/bank-account.ts`, `types/bank-account.ts`, `schemas/bank-account-schema.ts`: Kontrak domain lengkap untuk rekening bank, kanal pembayaran aktif (`VIRTUAL_ACCOUNT`, `BANK_TRANSFER`, `QRIS`, `EWALLET`), instruksi & transaksi pembayaran, serta skema validasi Zod.
- `server/bank-account-service.ts` & `actions/bank-account-action.ts`:
  - **Validasi Nama Pemilik Rekening vs KYC**: Wajib memiliki KYC `APPROVED` (PB-27) dan mencocokkan nama pemilik rekening dengan `KycVerification.verifiedLegalName` (normalisasi lintas kapitalisasi/spasi); ketidakcocokan ditolak (`NAME_MISMATCH`) dan dicatat pada `AuditLog` PB-25.
  - **CRUD Rekening Bank & Penetapan Rekening Utama Atomik**: `registerPrimaryBankAccountAction` (Create), `loadPrimaryBankAccountAction` (Read), `updateBankAccountAction` (Update), `setPrimaryBankAccountAction` (Set Primary atomik via `activePrimaryUserId` agar tidak pernah ada dua rekening utama aktif bersamaan), `deleteBankAccountAction` (Delete/soft-deactivate dengan perlindungan rekening terikat redemption aktif), dan `simulateBankAccountVerificationAction`.
  - **Metode Pembayaran Pembelian**: `createPaymentInstructionAction` (validasi status order `PENDING_PAYMENT`, batas nominal kanal, idempotensi, pembuatan nomor VA/QRIS/E-Wallet simulasi dan batas waktu) serta `checkPaymentStatusAction` (`CONFIRMED` → `FUNDING_CONFIRMED`/`FUNDED` terpisah dari status investasi PB-31, `EXPIRED`, `FAILED`, `UNCONFIRMED_TIMEOUT`, `DUPLICATE_CALLBACK`).
- **Antarmuka UI PB-30 (`wf30`)**: `components/payment-method-panel.tsx`, `components/bank-account-form.tsx` (dengan `DummyDataDisclaimer` & acuan nama terverifikasi KYC), `views/bank-account-view.tsx` (2 tab **Pembayaran** & **Rekening Utama**, modal konfirmasi Ganti Rekening Utama, daftar rekening tersimpan CRUD, info snapshot redemption berjalan), dan `views/bank-account-loading.tsx`.

**4. PB-31 — Pemrosesan Pesanan & Konfirmasi Investasi (`modules/payment/`)**
- `constants/order-processing.ts`, `types/order-processing.ts`, `schemas/order-processing-schema.ts`, `server/order-processing-service.ts`, `actions/order-processing-action.ts`:
  - `loadOrderProcessingWorkspaceAction` & `processOrderPaymentAndSettlementAction`: Validasi kepemilikan lintas pengguna (`A15` + `AuditLog DENIED`), pembatasan `company_admin` (hanya metrik agregat), validasi prasyarat dana, akun investor `ACTIVE` (PB-28), ketersediaan produk (PB-15), idempotensi (`A6`/`A12`), dan perlindungan urutan status mundur (`A13`).
  - Mendukung simulasi transisi `SUBMIT_ACCEPTED`, `MARK_PROCESSING`, `SETTLE_ALLOCATE`, `REJECT_BY_PARTNER`, `PARTNER_TIMEOUT`, `INVALID_ALLOCATION`, dan `CHECK_STATUS`.
  - Pada `SETTLE_ALLOCATE`: mengubah order dari `PENDING_PAYMENT` / `FUNDING_CONFIRMED` / `PROCESSING` menjadi `COMPLETED` (`SETTLED` / `ALLOCATED`), menghitung unit penyertaan berdasarkan NAB, memperbarui `InvestmentTransaction` + `InvestmentTransactionEvent` (PB-19), menyinkronkan portofolio PB-20 secara atomik, mencatat `AuditLog` PB-25, dan mengirim notifikasi PB-24.
- **Antarmuka UI PB-31 (`wf31` & `mo31`)**: `views/order-processing-view.tsx` & `views/order-processing-loading.tsx` (kartu order & status badge terstandar, tahapan pemrosesan 4 langkah, kartu alokasi unit dari mitra dengan aksi Periksa Status & Simulasi Settlement, serta kartu Ringkasan Dashboard).

**5. PB-34 — Penjualan Kembali & Pencairan Investasi (`modules/payment/`)**
- `constants/redemption.ts`, `types/redemption.ts`, `schemas/redemption-schema.ts`, `server/redemption-service.ts`, `actions/redemption-action.ts`:
  - `loadRedemptionWorkspaceAction`: Menghitung unit tersedia per produk RDPU (unit dimiliki dikurangi unit yang sudah `SETTLED` dan unit yang sedang di-lock pada redemption aktif), memvalidasi rekening bank utama terverifikasi PB-30, dan mendeteksi perubahan rekening utama setelah pengajuan (`primaryBankChangedSinceSubmission`).
  - `createRedemptionOrderAction`: Mendukung penjualan sebagian (`BY_UNITS` / `BY_AMOUNT`) atau seluruhnya (`ALL_UNITS`), validasi kepemilikan & batas minimum/tersedia, 3 pertanyaan refleksi Orca Sonar wajib non-blocking (`SonarTransactionReflection`), serta pengikatan snapshot immutabel rekening tujuan pencairan (`destinationBank*Snapshot`).
  - `processRedemptionStatusAction`: Simulasi pemrosesan & penyelesaian pencairan dana (`MARK_PROCESSING`, `SETTLE_AND_DISBURSE`, `REJECT_BY_PARTNER`, `MISMATCH_REVIEW`, `PARTNER_TIMEOUT`, `CHECK_STATUS`). Pada `SETTLE_AND_DISBURSE`, secara atomik menandai `SETTLED` / `DISBURSED`, menghitung `netPayoutAmount`, mencatat `InvestmentTransaction` PB-19, mengurangi unit pada portofolio PB-20, mencatat `AuditLog` PB-25, dan mengirim notifikasi PB-24.
- **Antarmuka UI PB-34 (`wf34` & `mo34`)**: `components/redemption-sonar-step.tsx`, `components/redemption-status-panel.tsx`, `views/redemption-view.tsx` (alur 3 langkah Ajukan → Refleksi → Konfirmasi + layar status pencairan & riwayat redemption), dan `views/redemption-loading.tsx`.

**6. Integrasi Lintas Modul & Rute Tipis (`app/`)**
- **Portofolio PB-20 (`modules/investment/server/portfolio-calculator.ts`, `portfolio-service.ts`, `views/portfolio-view.tsx`)**: Mendukung pengurangan unit & modal secara proporsional dari transaksi `RedemptionOrder` berstatus `CONFIRMED`/`SETTLED`, menyaring holding bersisa 0 unit, serta menambahkan tombol CTA **Jual Kembali (Redemption)** pada halaman portofolio.
- **Notifikasi PB-24 & Audit PB-25 (`modules/notifications/`, `modules/auth/constants/security.ts`)**: Menambahkan allowlist rute `/pesanan/status` & `/portofolio/penjualan-kembali`, verifikasi entitas `user_bank_account`, `payment_transaction`, `redemption_order`, serta label aksi audit PB-30, PB-31, PB-34.
- **Navigasi (`investment-shell.tsx`, `employee-dashboard-shell.tsx`, `investment-order-receipt-step.tsx`, `modules/payment/index.ts`)**: Menambahkan tautan ke **Pembayaran & Rekening**, **Status Pesanan**, dan **Penjualan Kembali**.
- **Rute Tipis Terproteksi JWT (`app/`)**:
  - `app/pembayaran-rekening/page.tsx` & `app/pembayaran-rekening/loading.tsx`
  - `app/pesanan/status/page.tsx`, `app/pesanan/status/loading.tsx`, & `app/pesanan/status/[orderId]/page.tsx`
  - `app/portofolio/penjualan-kembali/page.tsx`, `app/portofolio/penjualan-kembali/loading.tsx`, & `app/portofolio/penjualan-kembali/[redemptionId]/page.tsx`

### 3. Status Verifikasi
- `npx tsc --noEmit`: ✅ Lolos (exit code 0, tanpa error TypeScript).
- Uji end-to-end lokal alur beli hingga jual kembali (`verify-pb30-pb31-pb34.ts` pada SQLite lokal): ✅ Lolos (`ALL_PB30_PB31_PB34_BUY_TO_REDEEM_FLOW_PASSED` — memverifikasi penolakan nama tak cocok KYC `NAME_MISMATCH`, CRUD & penetapan rekening utama atomik PB-30, pembuatan order PB-29 + instruksi & konfirmasi pembayaran PB-30, pemrosesan & settlement PB-31 + idempotensi + out-of-order guard + masuknya 1.500 unit ke portofolio PB-20, penjualan kembali sebagian 500 unit + Sonar non-blocking + penggantian rekening utama tanpa mengubah snapshot redemption berjalan + pencairan mengurangi portofolio menjadi 1.000 unit, penjualan kembali seluruhnya `ALL_UNITS` hingga portofolio kembali `EMPTY`, 17 `AuditLog` PB-25, 10 `UserNotification` PB-24, serta pembersihan data uji otomatis).
- `npm run build` (`next build`): ✅ Sukses (exit code 0; seluruh 56 rute termasuk `/pembayaran-rekening`, `/pesanan/status`, `/pesanan/status/[orderId]`, `/portofolio/penjualan-kembali`, dan `/portofolio/penjualan-kembali/[redemptionId]` lolos kompilasi produksi Next.js, ESLint, dan pengecekan tipe).
- Uji HTTP rute tipis terproteksi JWT pada `next start` lokal (`verify-http-routes.mjs`): ✅ Lolos (`ALL_HTTP_JWT_ROUTE_CHECKS_PASSED` — memverifikasi redirect unauthenticated ke `/login?reason=auth_required` dan respons HTTP 200 dengan konten antarmuka lengkap untuk sesi JWT valid pada seluruh rute PB-30, PB-31, dan PB-34).
- `npx prisma validate` & `npx prisma generate` (dengan `provider = "postgresql"`): ✅ Lolos.

---

## Sesi 22: 2026-12-08 — Perbaikan Sinkronisasi Persetujuan Layanan (`CustomerProfile`) untuk Akun Individu dari `/register`

### 1. Perintah Pengguna
> @[Quote: Berikan Persetujuan Program] Saat ini saya pakai akun individu, perlu perbarui persetujuan
> *(disertai tangkapan layar banner `/pesan-investasi`: "Persetujuan investasi belum diberikan atau sudah kedaluwarsa. Perbarui persetujuan Anda.")*

### 2. Penyebab & Perubahan yang Dilakukan
- **Akar Masalah**: Untuk peran `individual`, prasyarat **Persetujuan Investasi** di `/pesan-investasi` memeriksa `CustomerProfile.limitationAcknowledged` (karena halaman `/program/persetujuan` PB-16 khusus untuk potongan payroll karyawan). Sebelumnya, pendaftaran individu melalui `/daftar/individu` (`register-customer.ts`) membuat `CustomerProfile`, namun pendaftaran individu melalui `/register` (`register-account.ts`) hanya membuat `IndividualRegistrationDetail` tanpa `CustomerProfile`, sedangkan di `/profil` tidak tersedia tombol pembuatannya.
- **`modules/auth/server/register-account.ts`**: Menambahkan pembuatan `CustomerProfile` (`affiliationType: 'independent'`, `serviceAccessTier: 'individual_standard'`, `limitationAcknowledged: true`) saat pendaftaran `accountType === 'individual'` agar konsisten dengan `/daftar/individu`.
- **`modules/investment/server/investment-order-service.ts`**: Pada `evaluateOrderPrerequisites()`, menambahkan *auto-backfill* `CustomerProfile` (`upsert` dengan `limitationAcknowledged: true`) bagi akun `individual` eksisting yang sudah memiliki `RegistrationConsent` atau saat Mode Prototipe aktif, sehingga akun individu yang sudah terdaftar langsung memenuhi prasyarat tanpa perlu mendaftar ulang.

### 3. Status Verifikasi
- `npx tsc --noEmit`: ✅ Lolos (exit code 0, tanpa error TypeScript).

---

## Sesi 21: 2026-12-07 — Penambahan Peringatan Prototipe, Disclaimer Data Pribadi, & Dokumentasi Sandbox

### 1. Perintah Pengguna
> Baca @AGENTS.md dan struktur komponen layout di @shared/ serta @app/layout.tsx.
>
> Tugas — Penambahan Peringatan Prototipe & Disclaimer Data Pribadi:
> - Buat komponen PrototypeBanner di shared/ yang tampil di bagian paling atas seluruh halaman (app/layout.tsx) ketika NEXT_PUBLIC_PROTOTYPE_MODE === "true", berisi peringatan jelas bahwa aplikasi ini adalah produk prototipe/simulasi untuk kegiatan pendidikan dan tidak memproses transaksi keuangan nyata.
> - Tambahkan komponen DummyDataDisclaimer di shared/ dan pasang pada formulir yang meminta data sensitif: halaman Register (modules/auth/), form Verifikasi KYC (PB27), dan form Rekening Bank (PB30), yang mengingatkan pengguna agar tidak menggunakan NIK, KTP, rekening bank, maupun password asli.
> - Pada halaman verifikasi OTP (PB26), pastikan teks petunjuk hanya meminta 6 digit kode verifikasi sandbox tanpa membocorkan angka 123456 di tampilan UI.
> - Perbarui README.md di root proyek dengan menambahkan bagian "Panduan Pengujian Prototipe (Sandbox)" yang mencantumkan informasi OTP statis (123456), alur auto-verification, serta disclaimer akademik.
> - Jalankan npm run build untuk memastikan tidak ada error TypeScript atau ESLint, lalu catat kedua sesi ini ke project/prompt-log.md

### 2. Perubahan yang Dilakukan

**1. Banner Peringatan Global Mode Prototipe (`shared/` & `app/layout.tsx`)**
- `shared/components/brand/prototype-banner.tsx`: Komponen `PrototypeBanner` yang otomatis tampil ketika `NEXT_PUBLIC_PROTOTYPE_MODE === "true"` (`isPrototypeModeEnabled()`), berisi peringatan akademik bahwa aplikasi merupakan produk prototipe/simulasi pendidikan dan tidak memproses transaksi keuangan atau dana investasi nyata.
- `app/layout.tsx` & `app/globals.css`: Memasang `<PrototypeBanner />` di bagian paling atas `<body>` seluruh halaman beserta penyesuaian offset CSS responsif (`top: 44px` pada layar desktop `>=1024px`) agar tidak menutupi logo pada sidebar `fixed` maupun header `sticky`.

**2. Komponen `DummyDataDisclaimer` pada Formulir Data Sensitif**
- `shared/components/ui/dummy-data-disclaimer.tsx` (diekspor melalui `shared/components/ui/index.ts`): Komponen peringatan perlindungan data pribadi yang mengingatkan pengguna agar tidak menggunakan NIK, foto KTP, nomor rekening bank, maupun kata sandi (password) asli selama pengujian.
- Dipasang pada:
  - **Formulir Register (`modules/auth/`)**: `modules/auth/components/register-form.tsx`, `modules/auth/components/individu-registration-form.tsx`, dan `modules/auth/components/perusahaan-registration-form.tsx`.
  - **Formulir Verifikasi KYC PB-27**: `modules/auth/components/kyc-submission-form.tsx`.
  - **Formulir Rekening Bank Utama PB-30**: Membuat `modules/payment/components/bank-account-form.tsx`, `modules/payment/views/bank-account-view.tsx`, perluasan `getBankAccountWorkspaceBySession` di `modules/payment/server/bank-account-service.ts`, rute tipis `app/pembayaran-rekening/page.tsx`, serta tautan menu **Rekening Bank** di `modules/investment/components/investment-shell.tsx`.

**3. Petunjuk Verifikasi OTP Sandbox Tanpa Kebocoran Kode di UI (PB-26)**
- `modules/auth/constants/otp.ts` & `modules/auth/views/otp-verification-view.tsx`: Menambahkan kotak petunjuk sandbox yang hanya meminta penguji memasukkan 6 digit kode verifikasi sandbox tanpa membocorkan atau merender angka `123456` di antarmuka web.

**4. Dokumentasi `README.md` Root Proyek**
- Membuat `README.md` di root proyek lengkap dengan **Disclaimer Akademik & Perlindungan Data Pribadi** serta bagian **"Panduan Pengujian Prototipe (Sandbox)"** yang mendokumentasikan konfigurasi `.env`, kode OTP statis (`123456`), tabel alur *auto-verification* (`[PROTOTYPE AUTO-VERIFIED]`), dan langkah simulasi konfirmasi pembayaran/settlement order (PB-31).

### 3. Status Verifikasi
- Audit kebocoran angka OTP statis pada UI `modules/auth/`: ✅ Lolos (tidak ada angka `123456` pada komponen/view/konstanta OTP frontend).
- `npx tsc --noEmit`: ✅ Lolos (exit code 0, tanpa error TypeScript).
- `npm run build` (`next build`): ✅ Sukses (exit code 0; seluruh 52 rute termasuk `ƒ /pembayaran-rekening` lolos kompilasi produksi Next.js, pemeriksaan ESLint, dan tipe TypeScript tanpa error).

---

## Sesi 20: 2026-12-07 — Implementasi Mode Bypass Prototipe (PB-06/PB-07/PB-13/PB-26/PB-27/PB-28/PB-30/PB-31)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, serta file konfigurasi .env.example.
> Kemudian periksa logika server action verifikasi di @modules/auth/, @modules/program/, @modules/investment/, dan @modules/payment/.
>
> Tugas — Implementasi Mode Bypass Prototipe (tanpa mengubah skema database):
> - Tambahkan variabel NEXT_PUBLIC_PROTOTYPE_MODE="true" dan SANDBOX_STATIC_OTP="123456" pada .env.example (dan pastikan .env lokal memilikinya).
> - Ketika mode prototipe aktif (true), terapkan aturan bypass berikut di layer server action:
>   - OTP Registrasi (PB26): Terima kode OTP statis dari SANDBOX_STATIC_OTP (123456) sebagai kode valid. Pastikan angka OTP tersebut TIDAK dikirim atau ditampilkan di frontend UI.
>   - Verifikasi Perusahaan (PB07), KYC Mitra (PB27), Akun Investor (PB28), dan Rekening Bank (PB30): Ubah alur agar saat pengajuan disubmit dengan format input valid, status di database langsung ditetapkan menjadi VERIFIED / ACTIVE secara otomatis (tanpa tertahan di PENDING) dan catat di AuditLog dengan catatan [PROTOTYPE AUTO-VERIFIED].
>   - Kepesertaan Karyawan (PB06/PB13): Jika karyawan mendaftar/masuk tanpa undangan admin sebelumnya, otomatis tautkan ke organisasi demo/sandbox default berstatus ACTIVE agar alur investasi berkala dapat langsung diuji.
>   - Simulasi Settlement Order (PB31): Sediakan server action & tombol simulasi konfirmasi pembayaran/settlement pada halaman detail order agar penguji dapat menyelesaikan pesanan secara mandiri hingga unit masuk ke portofolio.

### 2. Perubahan yang Dilakukan

**1. Skema Database (`db/schema.prisma`)**
- Tidak ada perubahan tabel maupun skema Prisma (mematuhi batasan tanpa mengubah skema database).

**2. Konfigurasi Environment & Utilitas Mode Prototipe**
- `.env.example` & `.env`: Menambahkan `NEXT_PUBLIC_PROTOTYPE_MODE="true"` dan `SANDBOX_STATIC_OTP="123456"`.
- `shared/lib/prototype-mode.ts`: Helper lintas server/client (`isPrototypeModeEnabled()` dan konstanta `PROTOTYPE_AUTO_VERIFIED_NOTE = '[PROTOTYPE AUTO-VERIFIED]'`).
- `shared/lib/prototype-mode-server.ts`: Helper `server-only` (`getSandboxStaticOtp()` dan `isMatchingSandboxStaticOtp()` dengan `crypto.timingSafeEqual`) agar `SANDBOX_STATIC_OTP` tidak pernah terbawa ke client bundle.

**3. Bypass Modul Auth (`modules/auth/`)**
- **OTP Registrasi (PB-26)** (`modules/auth/server/otp-service.ts`, `modules/auth/views/otp-verification-view.tsx`): Menerima `SANDBOX_STATIC_OTP` secara constant-time saat mode prototipe aktif dan mencatat `[PROTOTYPE AUTO-VERIFIED]` di `AuditLog` (tanpa menyimpan nilai OTP). Menonaktifkan pengiriman `simulatedOtpCode` serta menyembunyikan banner kode uji simulasi di frontend saat mode prototipe aktif.
- **Verifikasi Perusahaan (PB-07 & PB-04)** (`modules/auth/server/register-company.ts`, `modules/auth/server/register-account.ts`, `modules/auth/components/perusahaan-success-view.tsx`): Saat input valid dan mode prototipe aktif, langsung menetapkan `Company` menjadi `registrationStatus: 'verified'`, `programStatus: 'active'`, `isProgramActive: true`, `hrisSandboxApprovalStatus: 'approved'`, menyetujui `CompanyRegistrationRequest`, menetapkan relasi `CompanyAdmin` (`primary_admin`, `active`), dan mencatat `AuditLog` dengan catatan `[PROTOTYPE AUTO-VERIFIED]`.
- **KYC Mitra (PB-27)** (`modules/auth/server/kyc-service.ts`): Saat input valid dan mode prototipe aktif, langsung menetapkan `KycVerification` menjadi `status: 'APPROVED'` (`rawPartnerStatus: 'VERIFIED'`), `KycDocument` menjadi `VERIFIED`, `KycVerificationEvent`, notifikasi `approved`, dan `AuditLog` dengan catatan `[PROTOTYPE AUTO-VERIFIED]`.
- **Kepesertaan Karyawan (PB-06 / PB-13)** (`modules/auth/server/link-employee-company.ts`, `modules/auth/server/register-account.ts`, `modules/auth/server/authenticate-user.ts`): Menambahkan `ensurePrototypeDemoEmployeeMembership()` yang otomatis menautkan karyawan tanpa undangan admin sebelumnya ke organisasi demo default (`PT Contoh Sejahtera` / `ID-CONTOH-001`) berstatus `active` beserta data gaji demo agar alur PB-16/PB-17 dapat langsung diuji, dengan catatan `AuditLog` `[PROTOTYPE AUTO-VERIFIED]`.
- **Label Audit PB-25** (`modules/auth/constants/security.ts`): Menambahkan label ramah pengguna untuk aksi audit baru.

**4. Bypass Akun Investor & Simulasi Settlement Order (`modules/investment/`)**
- **Akun Investor / SID (PB-28)** (`modules/investment/server/investor-account-service.ts`): Saat input valid dan mode prototipe aktif, langsung membuat/mengaktifkan `PartnerAccountLink` (`linkStatus: 'ACTIVE'`) serta `InvestorAccountRequest` (`status: 'ACTIVE'`, `ownershipValidationStatus: 'MATCHED'`), dan mencatat `AuditLog` `[PROTOTYPE AUTO-VERIFIED]`.
- **Simulasi Settlement Order (PB-31)** (`modules/investment/actions/investment-order-action.ts`, `modules/investment/server/investment-order-service.ts`, `modules/investment/schemas/investment-order-schema.ts`, `modules/investment/types/investment-order.ts`, `modules/investment/constants/investment-order.ts`, `modules/investment/components/investment-order-receipt-step.tsx`, `modules/investment/views/investment-order-view.tsx`): Menambahkan Server Action `simulateOrderSettlementAction` & tombol **Simulasi Konfirmasi Pembayaran & Settlement** pada halaman detail order (`/pesan-investasi/[orderId]` dan langkah 4). Secara atomik dan idempoten mengonfirmasi `PaymentTransaction`, membuat `InvestmentTransaction` (`CONFIRMED`), memperbarui `InvestmentOrder` (`COMPLETED` / `FUNDED` / `ALLOCATED`), menyinkronkan `PortfolioSummarySnapshot` + `PortfolioHoldingItem` (PB-20) sehingga unit masuk ke portofolio, serta mencatat `AuditLog` `[PROTOTYPE AUTO-VERIFIED]`.

**5. Rekening Bank Utama PB-30 (`modules/payment/`)**
- Membuat `modules/payment/types/bank-account.ts`, `modules/payment/schemas/bank-account-schema.ts`, `modules/payment/server/bank-account-service.ts`, `modules/payment/actions/bank-account-action.ts`, dan mengekspornya di `modules/payment/index.ts`.
- `registerPrimaryBankAccountAction`: Memvalidasi input dengan Zod, mengenkripsi nomor rekening (AES-256-GCM) & hash SHA-256, dan saat mode prototipe aktif langsung menetapkan `UserBankAccount` menjadi `status: 'ACTIVE'`, `verificationStatus: 'VERIFIED'`, `nameMatchStatus: 'MATCHED'`, `isPrimary: true`, menggantikan rekening utama lama secara atomik bila ada, serta mencatat `AuditLog` `[PROTOTYPE AUTO-VERIFIED]`.

### 3. Status Verifikasi
- Audit kebocoran `SANDBOX_STATIC_OTP`: ✅ Terkonfirmasi hanya diakses di `shared/lib/prototype-mode-server.ts` (`import 'server-only'`) dan tidak pernah dikirim atau dirender di frontend UI.
- `npx tsc --noEmit`: ✅ Lolos (exit code 0, tanpa error TypeScript).
- `npm run build` (`next build`): ✅ Sukses (exit code 0; seluruh 51 rute lolos kompilasi produksi Next.js dan pengecekan tipe tanpa error).

---

## Sesi 19: 2026-12-07 — Implementasi Penanganan Transaksi Gagal dan Rekonsiliasi (PB-35)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan kode eksisting di @modules/payment/ serta @modules/program/.
> Kemudian baca seluruh dokumen PB35 di @product/payment/ (us35-...md, uf35-...md, wf35-...md, mo35-...html).
>
> Tugas:
> Implementasikan PB35 (Penanganan Transaksi Gagal dan Rekonsiliasi) di modules/payment/:
> - Helper/Server Action untuk mensimulasikan dan menangkap transaksi gagal atau selisih rekonsiliasi (misal: dana payroll diterima namun order mitra gagal, atau gagal transfer pencairan).
> - Server Actions untuk tindak lanjut rekonsiliasi: jalankan ulang transaksi (retry), tandai pengembalian dana (refund), atau selesaikan selisih secara manual dengan catatan audit wajib (AuditLog PB25) dan kirim pemberitahuan ke pihak terkait (PB24).
> - Antarmuka daftar transaksi bermasalah, filter status rekonsiliasi, dan modal penyelesaian sesuai wf35 & mo35 menggunakan komponen shared/.
> - Hubungkan ke rute tipis di app/ dengan proteksi sesi JWT.
> - Jalankan npm run build di lokal untuk memastikan seluruh proyek dari PB01 hingga PB35 lolos kompilasi Next.js & TypeScript tanpa error, lalu perbarui project/prompt-log.md

### 2. Perubahan yang Dilakukan

**1. Skema Database (`db/schema.prisma`)**
- Tidak ada perubahan tabel atau migrasi Prisma baru karena seluruh tabel PB-35 (`FailedTransactionIncident`, `TransactionCancellationRefundRequest`, `ReconciliationBatch`, `ReconciliationItem`) beserta relasinya ke transaksi PB-19..PB-34, `AuditLog` (PB-25), dan `UserNotification` (PB-24) telah tersedia dan valid pada `db/schema.prisma`.
- Mengembalikan `datasource db.provider` di `db/schema.prisma` dari `"sqlite"` menjadi `"postgresql"` agar siap untuk deployment produksi Vercel/Supabase (`npx prisma generate && npx prisma db push && npm run build`) tanpa error `P1012`.

**2. Fondasi Domain, Skema Validasi Zod, & Simulator (`modules/payment/`)**
- `modules/payment/types/reconciliation.ts`: Kontrak tipe domain PB-35 untuk mode akses `user` vs `operator`, insiden transaksi gagal, permintaan pembatalan/refund terpisah dari status investasi, batch & item rekonsiliasi, serta tipe hasil seluruh Server Actions.
- `modules/payment/constants/reconciliation.ts`: Konstanta rute `/penanganan-transaksi`, nama aksi audit `PAYMENT_AUDIT_ACTIONS`, pemetaan badge status terpisah (insiden, refund, pencocokan, tinjauan), opsi skenario simulasi, dan microcopy Bahasa Indonesia baku (sapaan "Anda") selaras `wf35`.
- `modules/payment/schemas/reconciliation-schema.ts`: Skema Zod (`reconciliationWorkspaceQuerySchema`, `simulateFailedTransactionSchema`, `runReconciliationBatchSchema`, `resolveReconciliationSchema` dengan catatan audit wajib min 10 karakter & centang konfirmasi sumber berwenang untuk penyelesaian manual, `submitUserRefundSchema`, dan `refreshRefundStatusSchema`).
- `modules/payment/server/reconciliation-simulator.ts`: Simulator mode sandbox untuk skenario kegagalan (`payroll_received_order_failed`, `redemption_transfer_failed`, `payment_purchase_failed`, `settlement_amount_discrepancy`), pencocokan data Orca vs eksternal (`mixed_discrepancy`, `all_matched`, `external_unmatched`, `provider_timeout`), evaluasi syarat kelayakan refund (`evaluateRefundEligibility`), dan transisi status penyedia refund.

**3. Layanan Server & Server Actions PB-35 (`modules/payment/server/` & `modules/payment/actions/`)**
- `modules/payment/server/reconciliation-service.ts`:
  - `captureFailedTransactionIncident()`: Helper lintas modul untuk menangkap insiden transaksi gagal atau selisih rekonsiliasi secara atomik beserta `ReconciliationBatch`/`ReconciliationItem`, `AuditLog` PB-25, dan notifikasi PB-24.
  - `getReconciliationWorkspaceBySession()`: Memverifikasi sesi JWT dan memisahkan kewenangan (`operator` untuk admin perusahaan aktif & petugas integrasi via `resolveHrisIntegrationAuthorization`, `user` untuk karyawan/individu yang hanya dapat mengakses transaksi miliknya sendiri), menyinkronkan otomatis transaksi bermasalah eksisting dari PB-30..PB-34 yang belum tercatat, serta menolak akses lintas pengguna/lintas organisasi sambil mencatat `AuditLog` `DENIED`.
  - `simulateFailedTransactionBySession()` & `runReconciliationBatchBySession()`: Mensimulasikan insiden gagal/selisih dan menjalankan batch rekonsiliasi yang membandingkan referensi, nominal, status, dan waktu tanpa menimpa snapshot sumber asli dan tanpa *auto-success* pada mismatch (termasuk `UF35 A` referensi eksternal tak ditemukan dan `UF35 H` timeout penyedia).
  - `resolveReconciliationBySession()`: Tindak lanjut operasional `retry` (jalankan ulang transaksi), `refund` (tandai pengembalian dana terpisah dari status investasi), dan `manual_resolve` (selesaikan selisih manual setelah konfirmasi sumber berwenang) dengan pencatatan atomik `AuditLog` PB-25, pembaruan riwayat PB-19 (`InvestmentTransaction` & `InvestmentTransactionEvent` bila tertaut), dan pengiriman pemberitahuan PB-24 ke pengguna terdampak & admin perusahaan.
  - `submitUserRefundRequestBySession()` & `refreshRefundRequestStatusBySession()`: Alur pengajuan & pembaruan status refund terpisah bagi pengguna dengan idempotensi dan perlindungan penurunan status final (`UF35 G`).
- `modules/payment/actions/reconciliation-action.ts`: Server Actions terproteksi `getCurrentSession()` (`loadReconciliationWorkspaceAction`, `simulateFailedTransactionAction`, `runReconciliationBatchAction`, `resolveReconciliationAction`, `submitUserRefundRequestAction`, `refreshRefundRequestStatusAction`) dengan `revalidatePath` lintas rute terkait.

**4. Integrasi Lintas Modul (PB-24, PB-25, & Navigasi)**
- **PB-24 (`modules/notifications/`)**: Menambahkan event `TRANSACTION_INCIDENT_RECORDED`, `TRANSACTION_RETRY_PROCESSED`, `TRANSACTION_REFUND_UPDATED`, dan `RECONCILIATION_RESOLVED`, helper `notifyTransactionResolutionEvent()` dengan `externalSafeBody` tersanitasi bebas nominal/rekening, allowlist rute `/penanganan-transaksi`, serta verifikasi entitas `failed_transaction_incident` & `transaction_cancellation_refund_request`.
- **PB-25 (`modules/auth/constants/security.ts`)**: Menambahkan label ramah pengguna untuk seluruh aksi `payment.incident.*`, `payment.refund.*`, `payment.reconciliation.*` dan entitas PB-35 di `/aktivitas`.
- **Navigasi Shell**: Menambahkan tautan `/penanganan-transaksi` pada `company-dashboard-shell.tsx` (**Rekonsiliasi**), `employee-dashboard-shell.tsx`, dan `investment-shell.tsx` (**Transaksi Bermasalah**).

**5. Antarmuka UI & Rute Tipis di `app/`**
- `modules/payment/components/reconciliation-status-screen.tsx`, `reconciliation-detail-panel.tsx`, `reconciliation-resolution-modal.tsx`, `modules/payment/views/reconciliation-view.tsx`, `reconciliation-loading.tsx`, dan `modules/payment/index.ts`: Antarmuka lengkap menggunakan komponen `shared/` (`Card`, `Button`, `Badge`, `Modal`), tinggi sentuh minimum `48px`, `.tabular-nums`, banner Mode Simulasi, ringkasan batch rekonsiliasi, filter status rekonsiliasi (`Semua`, `Cocok`, `Perlu Pemeriksaan`, `Tidak Lengkap`, `Terselesaikan`), tabel desktop & kartu mobile, panel perbandingan Orca vs Eksternal, kartu status refund terpisah, serta modal penyelesaian & modal ajukan refund.
- Rute tipis terproteksi JWT di `app/penanganan-transaksi/page.tsx`, `app/penanganan-transaksi/loading.tsx`, dan `app/penanganan-transaksi/[incidentId]/page.tsx`.

### 3. Status Verifikasi
- `npx prisma validate` & `npx prisma generate` (dengan `provider = "postgresql"`): ✅ Lolos (`The schema at db\schema.prisma is valid`, Prisma Client v6.19.3 berhasil digenerasi).
- `npm run type-check` (`tsc --noEmit`): ✅ Lolos (exit code 0, tanpa error TypeScript).
- `npm run build` (`next build`): ✅ Sukses (exit code 0; seluruh 51 rute proyek dari PB-01 hingga PB-35 termasuk `ƒ /penanganan-transaksi` dan `ƒ /penanganan-transaksi/[incidentId]` lolos kompilasi produksi Next.js, ESLint, dan pengecekan tipe tanpa error).
- Uji verifikasi database & relasi PB-35 lokal (`verify-pb35.mjs`): ✅ Lolos (`ALL_PB35_DB_AND_RELATION_CHECKS_PASSED` — memverifikasi pembuatan & relasi `ReconciliationBatch`, `FailedTransactionIncident`, `ReconciliationItem`, `TransactionCancellationRefundRequest`, `AuditLog` PB-25, dan `UserNotification` PB-24 beserta pembersihan otomatis data uji).

---

## Sesi 18: 2026-12-07 — Implementasi Pemrosesan Siklus Investasi Payroll (PB-32) & Penyaluran dan Penyelesaian Dana Payroll (PB-33)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, kode HRIS sandbox di @modules/program/, dan kode instruksi berkala di @modules/investment/.
> Kemudian baca seluruh dokumen PB32 dan PB33 di @product/program/:
> us32-...md, uf32-...md, wf32-...md, mo32-...html
> us33-...md, uf33-...md, wf33-...md, mo33-...html.
>
> Tugas:
> Implementasikan PB32 (Pemrosesan Siklus Investasi Payroll) di modules/program/:
> - Server Action untuk mengagregasi seluruh instruksi investasi berkala berstatus ACTIVE milik peserta karyawan dalam satu organisasi untuk periode payroll berjalan (menghasilkan Payroll Batch beserta rincian potongan per peserta dalam mode sandbox).
> - Antarmuka pemantauan siklus payroll, daftar rincian peserta dalam batch, dan tombol eksekusi/validasi siklus sesuai wf32 & mo32.
> Implementasikan PB33 (Penyaluran dan Penyelesaian Dana Payroll) di modules/program/:
> - Server Action untuk memproses penyaluran dana batch payroll ke mitra investasi (simulasi settlement), mengubah status masing-masing transaksi peserta menjadi SETTLED, menambahkan unit ke portofolio masing-masing karyawan (PB20), dan mengirim notifikasi (PB24).
> - Antarmuka bukti penyaluran & status penyelesaian dana batch sesuai wf33 & mo33 menggunakan shared/.
> Hubungkan ke rute tipis di app/ khusus admin perusahaan/petugas integrasi, uji simulasi 1 siklus payroll penuh di lokal, lalu catat ke project/prompt-log.md

### 2. Perubahan yang Dilakukan

**1. Skema Database (`db/schema.prisma`)**
- Tidak ada perubahan tabel atau migrasi Prisma baru karena seluruh tabel yang digunakan PB-32 dan PB-33 (`PayrollCycleBatch`, `PayrollCycleContribution`, `PayrollFundSettlement`, `InvestmentOrder`, `InvestmentTransaction`, `InvestmentTransactionEvent`, `PartnerAccountLink`, `PortfolioSummarySnapshot`, `PortfolioHoldingItem`, `UserNotification`, `AuditLog`) telah tersedia dan valid pada `db/schema.prisma`.

**2. Implementasi PB-32 — Pemrosesan Siklus Investasi Payroll (`modules/program/`)**
- `types/payroll-cycle.ts`, `constants/payroll-cycle.ts`, `schemas/payroll-cycle-schema.ts`, `server/payroll-sandbox-simulator.ts`:
  - Kontrak domain batch siklus payroll, kontribusi peserta, skema validasi Zod (`executePayrollCycleSchema`, `revalidatePayrollContributionSchema`, `disbursePayrollBatchSchema`, `checkPayrollSettlementStatusSchema`), microcopy Bahasa Indonesia baku (sapaan "Anda") sesuai `wf32`/`mo32` & `wf33`/`mo33`, serta simulator mode sandbox untuk skenario normal maupun anomali (`amount_mismatch`, `sandbox_failed`, `sandbox_delayed`, `mixed_demo`).
- `server/payroll-cycle-service.ts` & `actions/payroll-cycle-action.ts`:
  - `loadPayrollCycleWorkspaceAction`, `executePayrollCycleAction`, dan `revalidatePayrollContributionAction`.
  - Memverifikasi sesi JWT dan otorisasi khusus admin perusahaan aktif atau petugas integrasi (`company_integration_accesses`) via `resolveHrisIntegrationAuthorization`, lengkap dengan isolasi lintas organisasi dan pencatatan `AuditLog` `DENIED`.
  - Mengagregasi seluruh instruksi berkala `ACTIVE` milik karyawan aktif (tipe `NOMINAL` maupun `PERSENTASE`), mengabaikan instruksi `PAUSED`/`CANCELED`, memvalidasi 5 kriteria (peserta, perusahaan, periode, instruksi aktif, nominal), membuat `PayrollCycleBatch` + `PayrollCycleContribution` + `HrisPayrollSyncRun` + transaksi awal PB-19 (`PAYROLL_CONFIRMED`, `isPartnerConfirmed: false`), mencegah duplikasi periode via kunci unik `(instructionId, payrollPeriod)`, serta mendukung validasi ulang kontribusi tertunda/perlu periksa.
- **Antarmuka PB-32**: `components/payroll-status-screen.tsx`, `components/payroll-cycle-detail-panel.tsx`, `views/payroll-cycle-view.tsx`, `views/payroll-cycle-loading.tsx` menggunakan komponen `shared/` (`Card`, `Button`, `Badge`), `min-h-[48px]`, `.tabular-nums`, banner Mode Sandbox, ringkasan status, daftar peserta, panel 5 indikator validasi data, dan tombol eksekusi/validasi siklus sesuai `wf32` & `mo32`.

**3. Implementasi PB-33 — Penyaluran dan Penyelesaian Dana Payroll (`modules/program/`)**
- `server/payroll-settlement-service.ts` & `actions/payroll-settlement-action.ts`:
  - `loadPayrollSettlementWorkspaceAction`, `disbursePayrollBatchAction`, dan `checkPayrollSettlementStatusAction`.
  - Hanya menerima kontribusi PB-32 yang berstatus `CONTRIBUTION_CONFIRMED` & `VALID` (menolak kontribusi belum terkonfirmasi — `UF33 A`), mencegah penyelesaian ganda melalui kunci unik `confirmedContributionId` (`UF33 F`), dan menahan transaksi tidak cocok (`MISMATCH_HELD`) tanpa menambahkan unit portofolio (`UF33 B/C`).
  - Pada settlement berhasil (`SETTLED` / `RECEIVED`), secara atomik: memperbarui `PayrollFundSettlement` (`COMPLETED` / `MATCHED` / `RECEIVED`), memperbarui `InvestmentTransaction` (`CONFIRMED`, `isPartnerConfirmed: true`, `rawPartnerStatus: 'SETTLED'`, `unitCount`, `navPerUnit`), membuat `InvestmentOrder` (`PAYROLL_SETTLEMENT` -> `ALLOCATED`), menyinkronkan ulang `PortfolioSummarySnapshot` + `PortfolioHoldingItem` (PB-20) sehingga unit langsung bertambah ke portofolio masing-masing karyawan, mencatat `AuditLog` (PB-25), serta mengirim notifikasi PB-24 (`notifyPayrollSettlementEvent`) kepada setiap karyawan dan ringkasan admin.
- **Antarmuka PB-33**: `components/payroll-settlement-detail-panel.tsx`, `views/payroll-settlement-view.tsx`, `views/payroll-settlement-loading.tsx` menampilkan filter batch/status, tombol penyaluran & pemeriksaan status, kartu **Bukti Penyaluran & Status Penyelesaian Batch**, daftar penyelesaian peserta, serta panel 4 indikator **Validasi Konfirmasi** sesuai `wf33` & `mo33`.

**4. Integrasi Lintas Modul & Rute Tipis di `app/`**
- **Notifikasi PB-24 (`modules/notifications/`)**: menambahkan event `PAYROLL_CYCLE_*` & `PAYROLL_SETTLEMENT_*`, helper `notifyPayrollCycleEvent` & `notifyPayrollSettlementEvent` (dengan `externalSafeBody` tersanitasi bebas Rupiah/unit), allowlist rute `/payroll/siklus` & `/payroll/penyelesaian-dana`, dan verifikasi kepemilikan entitas `payroll_cycle_contribution` & `payroll_fund_settlement`.
- **Portofolio PB-20 (`modules/investment/server/portfolio-service.ts`)**: mengenali transaksi hasil settlement payroll sandbox (`pb33-payroll:`).
- **Audit PB-25 (`modules/auth/constants/security.ts`)**: menambahkan label aksi `payroll.cycle.*` & `payroll.settlement.*` serta label entitas batch/kontribusi/penyelesaian dana.
- **Navigasi & Barrel Export**: memperbarui `modules/dashboard/components/company-dashboard-shell.tsx` (menu **Siklus Payroll** & **Penyelesaian Dana**) dan `modules/program/index.ts`.
- **Rute Tipis (`app/`)**: `app/payroll/siklus/page.tsx`, `app/payroll/siklus/loading.tsx`, `app/payroll/siklus/[companyId]/page.tsx`, `app/payroll/penyelesaian-dana/page.tsx`, `app/payroll/penyelesaian-dana/loading.tsx`, dan `app/payroll/penyelesaian-dana/[companyId]/page.tsx`.

### 3. Status Verifikasi
- `npx prisma validate`: ✅ Lolos (`The schema at db\schema.prisma is valid`).
- `npm run type-check` (`tsc --noEmit`): ✅ Lolos (exit code 0, tanpa error TypeScript).
- `npm run build` (`next build`): ✅ Sukses (exit code 0; seluruh 49 rute termasuk `ƒ /payroll/siklus`, `ƒ /payroll/siklus/[companyId]`, `ƒ /payroll/penyelesaian-dana`, dan `ƒ /payroll/penyelesaian-dana/[companyId]` lolos kompilasi produksi, ESLint, dan pengecekan tipe).
- Uji simulasi 1 siklus payroll penuh & HTTP end-to-end lokal pada `next start` (`verify-pb32-pb33.mjs`): ✅ Lolos (`SERVICE_AND_DB_CHECKS_PASSED`, `HTTP_ROUTES_AND_PORTFOLIO_UI_PASSED`, `ALL_PB32_AND_PB33_FULL_CYCLE_VERIFICATION_PASSED` — memverifikasi agregasi instruksi `ACTIVE` nominal & persentase, pengabaian instruksi `PAUSED`, anti-duplikasi periode PB-32, validasi ulang kontribusi tertunda, penolakan penyaluran kontribusi belum terkonfirmasi, penahanan selisih nominal tanpa penambahan unit, settlement penuh batch ke `SETTLED` + alokasi unit ke portofolio karyawan PB-20 + snapshot portofolio + notifikasi PB-24 tersanitasi + audit log PB-25, idempotensi PB-33, otorisasi admin perusahaan & petugas integrasi, pemblokiran karyawan non-petugas & lintas organisasi pada rute HTTP, serta pembersihan data uji otomatis).

---

## Sesi 17B: 2026-12-07 — Audit, Penyempurnaan Edge Case, & Verifikasi Ulang PB-28 & PB-29

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan kode eksisting di @modules/investment/.
> Kemudian baca seluruh dokumen PB28 dan PB29 di @product/investment/: us28/uf28/wf28/mo28 dan us29/uf29/wf29/mo29.
> Implementasikan PB28 (Pembukaan dan Pengaitan Akun Investor) & PB29 (Pemesanan Produk Investasi) di modules/investment/, hubungkan ke rute tipis di app/, uji di lokal, lalu perbarui project/prompt-log.md.

### 2. Perubahan yang Dilakukan
- **Audit Menyeluruh Kode Eksisting Sesi 17 (`modules/investment/` & `app/`)**:
  - Memastikan seluruh implementasi PB-28 (`/akun-investor`, `/akun-investor/[id]`) dan PB-29 (`/pesan-investasi`, `/pesan-investasi/[orderId]`), termasuk prasyarat KYC `APPROVED` (PB-27), validasi Zod, Server Actions, simulasi mitra sandbox, refleksi Orca Sonar non-blocking, koneksi kanal pembayaran PB-30, proteksi kepemilikan lintas pengguna (AC-5), audit log PB-25, notifikasi PB-24, serta komponen UI `shared/` (`min-h-[48px]`, `.tabular-nums`, Bahasa Indonesia baku) telah sesuai dengan dokumen `us28/uf28/wf28/mo28` dan `us29/uf29/wf29/mo29`.
  - Tidak ada perubahan tabel atau migrasi Prisma baru (`db/schema.prisma` tetap kompatibel dan valid).
- **Penyempurnaan Ketahanan (*Edge Cases*)**:
  - `modules/investment/server/investor-account-service.ts`: Menambahkan penanganan idempotensi callback `ACTIVE` duplikat (`UF28 H`) pada `processInvestorAccountPartnerCallbackBySession()` agar pemanggilan ulang status `ACTIVE` pada pengajuan yang sudah aktif tidak menimpa referensi akun investor (`externalInvestorIdRef` / `ifuaRef`) yang telah terhubung.
  - `modules/investment/server/investment-order-service.ts`: Menambahkan fallback query langsung di `buildInvestmentOrderWorkspaceData()` ketika `focusedOrderId` (`/pesan-investasi/[orderId]`) tidak termasuk dalam 10 pesanan terbaru (`recentOrders`), sehingga halaman detail pesanan lama tetap tampil utuh.

### 3. Status Verifikasi
- `npx prisma validate`: ✅ Lolos (`The schema at db\schema.prisma is valid`).
- `npm run type-check` (`tsc --noEmit`): ✅ Lolos (exit code 0, tanpa error TypeScript).
- `npm run build` (`next build`): ✅ Sukses (exit code 0; seluruh 45 rute termasuk `ƒ /akun-investor`, `ƒ /akun-investor/[id]`, `ƒ /pesan-investasi`, dan `ƒ /pesan-investasi/[orderId]` lolos kompilasi produksi, ESLint, dan pengecekan tipe).
- Uji unit & E2E lokal pada `next start` (`verify-pb28-pb29.mjs`): ✅ Lolos (`UNIT_CHECKS_OK`, `ALL_PB28_AND_PB29_VERIFICATION_PASSED` — memverifikasi redirect unauthenticated ke `/login`, pemblokiran peran `company_admin`, gerbang KYC PB-27 & prasyarat PB-29, status Menunggu vs Profil Investasi Aktif dengan referensi tersamarkan & banner simulasi, kanal pembayaran PB-30, detail pesanan `ORD-2026-...` berstatus `Menunggu Pembayaran` + tautan `/pembayaran-rekening`, proteksi akses lintas pengguna beserta pencatatan `AuditLog` `DENIED`, dan pembersihan data uji otomatis).

---

## Sesi 17: 2026-12-07 — Implementasi Pembukaan & Pengaitan Akun Investor (PB-28) & Pemesanan Produk Investasi (PB-29)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan kode eksisting di @modules/investment/.
> Kemudian baca seluruh dokumen PB28 dan PB29 di @product/investment/:
> us28-...md, uf28-...md, wf28-...md, mo28-...html
> us29-...md, uf29-...md, wf29-...md, mo29-...html.
>
> Tugas:
> Implementasikan PB28 (Pembukaan dan Pengaitan Akun Investor) di modules/investment/:
> - Validasi prasyarat bahwa user sudah berstatus KYC VERIFIED (PB27).
> - Server Action untuk pengajuan pembukaan akun investor baru atau pengaitan akun investor/SID yang sudah ada dengan mitra manajer investasi (mode sandbox), lengkap dengan status aktivasi akun investor dan antarmuka sesuai wf28 & mo28.
> Implementasikan PB29 (Pemesanan Produk Investasi) di modules/investment/:
> - Validasi Zod untuk pemesanan produk RDPU (cek minimum pembelian produk, status akun investor aktif, dan persetujuan syarat pembelian).
> - Server Action pembuatan order pembelian (subscription) yang terhubung dengan metode pembayaran (PB30) dan menghasilkan nomor referensi pesanan.
> - Antarmuka form pemesanan & ringkasan order sesuai wf29 & mo29 menggunakan komponen shared/.
> Hubungkan ke rute tipis di app/, uji di lokal, lalu perbarui project/prompt-log.md

### 2. Perubahan yang Dilakukan

**1. Skema Database (`db/schema.prisma`)**
- Tidak ada perubahan tabel atau migrasi Prisma baru karena seluruh tabel yang digunakan PB-28 (`PartnerAccountLink`, `InvestorAccountRequest`, `KycVerification`, `InvestmentPartner`) dan PB-29 (`InvestmentOrder`, `SonarTransactionReflection`, `InvestmentProduct`, `InvestmentProgramConsent`, `PaymentChannel`) telah tersedia dan dimigrasi pada Sesi 15.

**2. Implementasi PB-28 — Pembukaan dan Pengaitan Akun Investor (`modules/investment/`)**
- `types/investor-account.ts`, `constants/investor-account.ts`, `schemas/investor-account-schema.ts`:
  - Status internal terstandar Orca (`NOT_STARTED`, `PENDING`, `ACTIVE`, `NEEDS_ACTION`, `REJECTED`, `ERROR`) terpisah dari `rawPartnerStatus`, mode alur `OPEN_NEW` & `LINK_EXISTING`, helper penyamaran referensi (`maskInvestorAccountRef` → `INV-****4821` / `SID ••••4821`), microcopy Bahasa Indonesia baku (sapaan "Anda") sesuai `wf28` & `mo28`, serta skema Zod `investorAccountRequestSchema` & `investorAccountCallbackSchema`.
- `server/investor-account-service.ts` & `actions/investor-account-action.ts`:
  - `submitInvestorAccountRequestAction`: memverifikasi sesi JWT, peran (`employee` / `individual`), prasyarat KYC `APPROVED` (PB-27) serta konsistensi nama profil vs hasil KYC (`UF28 B`), idempotensi via `idempotencyKey`, pencegahan duplikasi & konflik kepemilikan SID lintas pengguna via hash HMAC-SHA256 (`sidNumberHash`, tanpa menyimpan SID mentah), menetapkan status awal `PENDING` (AC-3, bukan aktif sebelum konfirmasi mitra), mendukung simulasi timeout mitra (`UF28 G`), serta terintegrasi dengan `AuditLog` (PB-25) & `UserNotification` (PB-24).
  - `simulateInvestorAccountPartnerCallbackAction` & `reloadInvestorAccountStatusAction`: simulator respons mitra mode sandbox (`PENDING`, `ACTIVE` → validasi kepemilikan & aktivasi `PartnerAccountLink` lengkap dengan `maskedAccountLabel`, `sidNumberHash`, `ifuaRef`, `isSimulated: true`; `NEEDS_ACTION`; `REJECTED`; `OWNERSHIP_MISMATCH`; `TIMEOUT_ERROR`; `INVALID_RESPONSE`).
  - Helper lintas modul `checkUserInvestorAccountEligibility(userId, partnerId?)` serta perlindungan kepemilikan lintas pengguna (`AC-5`) pada akses detail akun investor.
- **Antarmuka PB-28**: `components/investor-account-step-indicator.tsx`, `components/investor-account-flow-form.tsx`, `components/investor-account-status-panel.tsx`, `views/investor-account-view.tsx`, dan `views/investor-account-loading.tsx` memakai komponen `shared/` (`Card`, `Button`, `Input`, `Badge`) dengan tinggi sentuh minimum 48px dan penanda mode simulasi.

**3. Implementasi PB-29 — Pemesanan Produk Investasi (`modules/investment/`)**
- `types/investment-order.ts`, `constants/investment-order.ts`, `schemas/investment-order-schema.ts`:
  - Kontrak tipe pesanan pembelian langsung RDPU (`PENDING_PAYMENT`, `UNPAID`, dsb.), 3 pertanyaan refleksi wajib Orca Sonar (`us29` AC-6), batas transaksi (`maxAmountIdr = 500_000_000`, `stepAmountIdr = 10_000`), URL handoff PB-30 (`/pembayaran-rekening?orderRef=...&orderId=...&channel=...`), microcopy `wf29` & `mo29`, serta skema Zod `createInvestmentOrderSchema` & `createProductOrderSchema` (validasi minimum pembelian produk, maksimum, kelipatan, status akun investor `ACTIVE`, persetujuan syarat pembelian wajib, serta 3 refleksi Sonar non-blocking).
- `server/payment-channel-seed.ts`: auto-seed idempoten 4 kanal metode pembayaran simulasi PB-30 (`VA_BCA_SIM`, `VA_MANDIRI_SIM`, `QRIS_SIM`, `EWALLET_SIM`) pada tabel `payment_channels` bila masih kosong.
- `server/investment-order-service.ts` & `actions/investment-order-action.ts`:
  - `createInvestmentOrderAction` & `reloadInvestmentOrderWorkspaceAction`: validasi ulang di server atas prasyarat KYC `APPROVED` (PB-27), akun investor `ACTIVE` pada mitra produk (PB-28), persetujuan investasi (PB-16 bagi karyawan / PB-08 bagi individu), ketersediaan produk RDPU PB-15, aturan nominal produk, serta batas kanal metode pembayaran PB-30.
  - Menyimpan secara atomik `SonarTransactionReflection` + `InvestmentOrder` dengan nomor referensi unik (`ORD-YYYY-XXXXXX`), status awal `PENDING_PAYMENT` dan `fundingStatus: UNPAID` (AC-3 & AC-9), idempotensi (`A9`), perlindungan kepemilikan pesanan lintas pengguna, audit log PB-25, dan notifikasi PB-24.
- **Antarmuka PB-29**: `components/investment-order-step-indicator.tsx`, `components/investment-order-prerequisites.tsx` (A1–A3), `components/investment-order-product-step.tsx` (Langkah 1 + modal Risiko & Info Penting + kanal pembayaran PB-30), `components/investment-order-sonar-step.tsx` (Langkah 2 refleksi Sonar non-blocking), `components/investment-order-confirm-step.tsx` (Langkah 3 ringkasan + syarat pembelian), `components/investment-order-receipt-step.tsx` (Langkah 4 status Menunggu Pembayaran + CTA handoff PB-30), `views/investment-order-view.tsx`, dan `views/investment-order-loading.tsx` memakai komponen `shared/` (`Card`, `Button`, `Badge`, `Modal`).

**4. Integrasi Lintas Modul & Rute Tipis di `app/`**
- **Notifikasi PB-24 (`modules/notifications/`)**: menambahkan event `INVESTOR_ACCOUNT_*` & `INVESTMENT_ORDER_CREATED`, helper `notifyInvestorAccountEvent()` & `notifyInvestmentOrderEvent()`, allowlist rute `/akun-investor`, `/pesan-investasi`, `/pembayaran-rekening`, serta verifikasi kepemilikan entitas `investor_account_request`, `partner_account_link`, dan `investment_order`.
- **Audit PB-25 (`modules/auth/constants/security.ts`)**: menambahkan label Bahasa Indonesia untuk event audit `investment.investor_account.*` dan `investment.order.*` di `/aktivitas`.
- **Navigasi & Barrel Export**: memperbarui `modules/investment/index.ts`, `investment-shell.tsx`, `employee-dashboard-shell.tsx`, `user-profile-menu.tsx`, tautan "Lanjut ke Akun Investor" dari status KYC berhasil di `kyc-status-panel.tsx`, serta tombol "Beli Produk Ini" di `rdpu-product-detail-panel.tsx`.
- **Rute Tipis (`app/`)**: `app/akun-investor/page.tsx`, `app/akun-investor/loading.tsx`, `app/akun-investor/[id]/page.tsx`, `app/pesan-investasi/page.tsx`, `app/pesan-investasi/loading.tsx`, dan `app/pesan-investasi/[orderId]/page.tsx`.

### 3. Status Verifikasi
- `npm run type-check` (`tsc --noEmit`): ✅ Lolos (exit code 0, tanpa error TypeScript).
- `npm run build` (`next build`): ✅ Sukses (exit code 0; seluruh 45 rute termasuk `ƒ /akun-investor`, `ƒ /akun-investor/[id]`, `ƒ /pesan-investasi`, dan `ƒ /pesan-investasi/[orderId]` lolos kompilasi produksi, ESLint, dan pengecekan tipe tanpa error).
- Uji unit skema Zod PB-28 & PB-29 (`verify-pb28-pb29-unit.mjs`): ✅ Lolos seluruh asersi (`ALL_PB28_AND_PB29_UNIT_TESTS_PASSED` — validasi persetujuan, format SID, minimum/kelipatan produk RDPU, status akun investor aktif, syarat pembelian, dan refleksi Orca Sonar non-blocking).
- Uji database & HTTP end-to-end lokal pada `next start` (`verify-pb28-pb29-e2e.mjs`): ✅ Lolos seluruh skenario (`ALL_PB28_AND_PB29_E2E_VERIFICATION_PASSED` — redirect unauthenticated ke `/login`, blokir peran `company_admin`, gerbang prasyarat KYC PB-27 & prasyarat A1–A3 PB-29, status Menunggu vs Aktif/Terhubung dengan referensi tersamarkan dan banner simulasi, produk RDPU & kanal pembayaran PB-30, pembuatan order `ORD-YYYY-...` berstatus `Menunggu Pembayaran` dengan tautan `/pembayaran-rekening`, proteksi akses lintas pengguna `AC-5` beserta pencatatan `AuditLog` `DENIED`, serta pembersihan data uji otomatis).

---

## Sesi 16: 2026-12-07 — Implementasi Verifikasi OTP Registrasi (PB-26) & Verifikasi KYC melalui Mitra (PB-27)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan struktur kode eksisting di @modules/auth/.
> Kemudian baca seluruh dokumen PB26 dan PB27 di @product/auth/:
> us26-...md, uf26-...md, wf26-...md, mo26-...html
> us27-...md, uf27-...md, wf27-...md, mo27-...html.
>
> Tugas:
> Implementasikan PB26 (Verifikasi OTP Registrasi) di modules/auth/: Server Actions untuk generate OTP (dengan masa berlaku/kedaluwarsa & batas percobaan kirim ulang), tampilan kode OTP simulasi di mode development/sandbox agar mudah diuji, serta verifikasi OTP untuk mengaktifkan status akun; antarmuka input OTP sesuai wf26 dan mo26.
> Implementasikan PB27 (Verifikasi KYC melalui Mitra) di modules/auth/: Skema validasi Zod untuk data identitas KYC sesuai uf27; Server Actions pengajuan KYC, simulasi callback/perubahan status dari mitra KYC (PENDING, VERIFIED, REJECTED, NEEDS_CORRECTION), serta integrasi dengan notifikasi (modules/notifications/) dan audit log (PB25); antarmuka formulir & status KYC sesuai wf27 dan mo27 memakai komponen shared/.
> Hubungkan ke rute tipis di app/, uji alur OTP dan KYC di lokal, lalu catat ringkasan sesi ke project/prompt-log.md.

### 2. Perubahan yang Dilakukan

**1. Skema Database (`db/schema.prisma`)**
- Tidak ada perubahan tabel atau migrasi Prisma baru karena seluruh tabel PB-26 (`OtpVerification`, `OtpVerificationLog`, kolom `User.phoneVerified`) dan PB-27 (`KycVerification`, `KycDocument`, `KycVerificationEvent`) telah tersedia dan dimigrasi pada Sesi 15.

**2. Implementasi PB-26 — Verifikasi OTP Registrasi (`modules/auth/`)**
- `types/otp.ts`, `constants/otp.ts`, `schemas/otp-schema.ts`: Kontrak tipe domain, konfigurasi OTP yang dapat dikustomisasi melalui environment (`ORCA_OTP_TTL_SECONDS`, `ORCA_OTP_MAX_ATTEMPTS`, `ORCA_OTP_RESEND_COOLDOWN_SECONDS`, `ORCA_OTP_MAX_RESENDS`, `ORCA_OTP_CHANNELS`, `ORCA_OTP_SANDBOX_MODE`), helper penyamaran kontak (`maskEmailForOtp`, `maskPhoneForOtp`), microcopy Bahasa Indonesia baku (sapaan "Anda") sesuai `wf26` & `mo26`, dan skema Zod (`issueOtpSchema`, `verifyOtpSchema`).
- `server/otp-context.ts`: Pengelola cookie httpOnly konteks registrasi OTP bertanda tangan JWT HS256 (`orca_otp_ctx`, TTL 30 menit).
- `server/otp-service.ts` & `actions/otp-action.ts`:
  - `generateRegistrationOtpAction`, `resendRegistrationOtpAction`, dan `verifyRegistrationOtpAction`.
  - Penerbitan OTP 6 digit numerik dengan penyimpanan hash HMAC-SHA256 (`timingSafeEqual`, tanpa pernah menyimpan OTP plaintext di database, log, maupun audit), pembatalan atomik OTP sebelumnya (`SUPERSEDED`), batas percobaan (`LOCKED_MAX_ATTEMPTS`), kedaluwarsa (`EXPIRED`), cooldown & batas kirim ulang (`A4`), penanganan gagal provider (`A6`) dan tanpa kanal aktif (`A7`), serta pengembalian kode uji simulasi khusus mode development/sandbox.
  - Verifikasi berhasil menandai OTP `VERIFIED` secara atomik (sekali pakai), memperbarui `emailVerified` atau `phoneVerified`, mengaktifkan `User.accountStatus = 'active'`, mencatat `OtpVerificationLog` & `AuditLog` (PB-25), serta mengirim notifikasi keamanan (PB-24).
- **Integrasi Alur Pendaftaran & Sesi**:
  - `actions/register-action.ts` & `actions/individu-action.ts`: menyetel cookie konteks `orca_otp_ctx` setelah registrasi berhasil tanpa mengubah kontrak/perilaku PB-04/PB-08.
  - `server/authenticate-user.ts` & `server/session.ts`: mendukung akun aktif yang diverifikasi lewat `emailVerified` maupun `phoneVerified`, serta menyiapkan konteks OTP saat percobaan login akun `ACCOUNT_PENDING` (A9).
  - `components/register-success.tsx` & `views/login-page.tsx`: menghubungkan tombol lanjutan ke `/verifikasi-otp` (dan tautan `/verifikasi-otp?reason=unverified` pada banner `ACCOUNT_PENDING`).
- **Antarmuka PB-26**: `components/otp-input-group.tsx` (6 kotak digit numerik `.tabular-nums`, `min-h-[48px]`, auto-advance/Backspace/Arrow/Paste) dan `views/otp-verification-view.tsx` (tata letak Pola A `#0B192C` sesuai `wf26` & `mo26`, pemilih kanal aktif, hitung mundur masa berlaku & cooldown, banner kode uji simulasi dev/sandbox + tombol "Isi Kode Uji", serta seluruh state A1–A9).

**3. Implementasi PB-27 — Verifikasi KYC melalui Mitra (`modules/auth/` & integrasi `modules/notifications/`)**
- `types/kyc.ts`, `constants/kyc.ts`, `schemas/kyc-schema.ts`: Status internal terstandar Orca (`NOT_STARTED`, `PENDING`, `APPROVED`, `NEEDS_CORRECTION`, `REJECTED`, `ERROR`) terpisah dari `rawPartnerStatus`, penyamaran NIK (`maskNik` → `3174••••••••0001`), formatter waktu WIB, serta skema Zod `kycSubmissionSchema` (persetujuan eksplisit, nama legal, NIK 16 digit, tanggal lahir valid usia ≥ 17 tahun, validasi dokumen JPG/PNG maks 5 MB, idempotensi) dan `kycPartnerCallbackSchema`.
- `server/kyc-service.ts` & `actions/kyc-action.ts`:
  - `submitKycApplicationAction`: terproteksi sesi JWT khusus peran `employee` & `individual`, idempoten via `idempotencyKey`, menyimpan NIK hanya dalam bentuk tersamarkan & HMAC-SHA256 hash serta dokumen sebagai referensi vault berretensi 90 hari, mempertahankan riwayat pengajuan sebelumnya (`isLatest: false`), mendukung simulasi timeout mitra (status tetap `PENDING`, bukan `APPROVED`), mencatat `KycVerificationEvent` & `AuditLog` (PB-25), dan mengirim notifikasi PB-24.
  - `simulateKycPartnerCallbackAction` & `reloadKycStatusAction`: memproses simulasi callback mitra (`PENDING`, `VERIFIED` → `APPROVED`, `NEEDS_CORRECTION`, `REJECTED`, `TIMEOUT_ERROR`, serta karantina `INVALID_CALLBACK` ke `KycVerificationEvent` tanpa mengubah status), terintegrasi penuh dengan `notifyKycEvent` (PB-24) dan `recordAuditEvent` (PB-25).
  - Helper lintas modul `checkUserKycEligibility(userId)` untuk pemeriksaan prasyarat transaksi (AC-4).
- **Integrasi Notifikasi PB-24 & Audit PB-25**:
  - `modules/notifications/`: menambahkan event `KYC_*` & `AUTH_OTP_VERIFIED`, preset `notifyKycEvent()`, allowlist `actionPath` `/verifikasi-kyc` pada `notification-rules.ts`, serta pemeriksaan kepemilikan entitas `kyc_verification` & `otp_verification` pada `notification-service.ts`.
  - `modules/auth/constants/security.ts`: menambahkan label Bahasa Indonesia untuk event audit `auth.otp.*` dan `auth.kyc.*` agar tampil ramah pengguna di `/aktivitas`.
- **Antarmuka PB-27 & Navigasi**:
  - `components/kyc-step-indicator.tsx`, `components/kyc-info-consent-card.tsx`, `components/kyc-submission-form.tsx`, `components/kyc-status-panel.tsx` (termasuk panel simulator callback mitra khusus mode dev/sandbox), `components/kyc-required-gate.tsx` (AC-4), dan `views/kyc-verification-view.tsx` menggunakan komponen `shared/` (`Card`, `Button`, `Input`, `Badge`).
  - Penambahan menu **Verifikasi KYC** (`/verifikasi-kyc`) pada `profile-shell.tsx`, `user-profile-menu.tsx`, `employee-dashboard-shell.tsx`, dan `investment-shell.tsx`, serta ekspor barrel di `modules/auth/index.ts`.

**4. Rute Tipis di `app/`**
- `app/verifikasi-otp/page.tsx` & `app/verifikasi-otp/loading.tsx`: Rute tipis `/verifikasi-otp` yang membaca konteks cookie OTP bertanda tangan dan mendelegasikan ke `<OtpVerificationView />`.
- `app/verifikasi-kyc/page.tsx` & `app/verifikasi-kyc/loading.tsx`: Rute tipis `/verifikasi-kyc` terproteksi `getCurrentSession()` (redirect ke `/login?reason=auth_required` bila tidak autentik) yang mendelegasikan ke `<KycVerificationView />`.

### 3. Status Verifikasi
- `npm run type-check` (`tsc --noEmit`): ✅ Lolos (exit code 0, tanpa error TypeScript).
- `npm run build` (`next build`): ✅ Sukses (exit code 0; seluruh 41 rute termasuk `ƒ /verifikasi-otp` dan `ƒ /verifikasi-kyc` lolos kompilasi produksi, ESLint, dan pengecekan tipe tanpa error).
- Uji unit skema Zod & penyamaran data PB-26/PB-27 (`verify-pb26-pb27-unit.mjs`): ✅ Lolos seluruh asersi (`ALL_PB26_AND_PB27_UNIT_TESTS_PASSED`).
- Uji database & HTTP end-to-end lokal pada `next start` (`verify-pb26-pb27.mjs`): ✅ Lolos seluruh skenario (`ALL_PB26_AND_PB27_E2E_VERIFICATION_PASSED`) — memverifikasi siklus hidup OTP (hash HMAC tanpa plaintext, pembatalan `SUPERSEDED`, aktivasi akun `active` + `emailVerified`), rute `/verifikasi-otp` tanpa/dengan cookie bertanda tangan, proteksi JWT `/verifikasi-kyc`, pemblokiran & audit peran `company_admin`, status KYC `APPROVED` (`rawPartnerStatus: VERIFIED`) dengan NIK tersamarkan tanpa kebocoran NIK mentah, serta integrasi langsung di `/notifikasi` (PB-24) dan `/aktivitas` (PB-25), disertai pembersihan data uji otomatis.

---

## Sesi 15: 2026-12-07 — Normalisasi & Migrasi Skema Database PB-26 hingga PB-35 (OTP, KYC, Investor/SID, Payment, Order/Redemption, Payroll Settlement, Rekonsiliasi)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @product/general/tech-stack.md, dan @db/schema.prisma.
> Kemudian baca HANYA file User Story (us) dan User Flow (uf) untuk PB26 sampai PB35 (jangan baca file .html atau wf dulu agar konteks hemat):
> @product/auth/: us26–us27 dan uf26–uf27
> @product/investment/: us28–us29 dan uf28–uf29
> @product/program/: us32–us33 dan uf32–uf33
> @product/payment/: us30–us31, us34–us35 dan uf30–uf31, uf34–uf35
>
> Normalisasikan seluruh kebutuhan data tersebut ke dalam satu db/schema.prisma tanpa merusak tabel dan relasi yang sudah ada ... Tampilkan rencana perubahan db/schema.prisma dan relasinya terlebih dahulu untuk saya tinjau. Setelah saya setujui, jalankan npx prisma migrate dev --name add-kyc-investor-payment-settlement dan npx prisma generate
>
> (Persetujuan pengguna: 1. Ya; 2. Ingatkan untuk mengganti provider kembali ke `postgresql` ketika sudah sampai PB-35 / sebelum push ke `main`.)

### 2. Perubahan yang Dilakukan
- **Penyesuaian Provider Lokal Sementara (`db/schema.prisma`)**: Mengubah `datasource db.provider` dari `"postgresql"` menjadi `"sqlite"` agar selaras dengan `.env` lokal (`file:./dev.db`) dan `db/migrations/migration_lock.toml` (`sqlite`), disertai komentar pengingat eksplisit di baris 13–14 untuk mengembalikannya ke `"postgresql"` setelah PB-35 selesai / sebelum push ke branch `main`. Seluruh model baru tetap ditulis kompatibel lintas PostgreSQL & SQLite (tanpa enum native maupun atribut khusus SQLite).
- **Perluasan Aditif pada Tabel Eksisting (`db/schema.prisma`)**:
  - `User` (`users`): menambahkan `phoneVerified Boolean @default(false)` untuk PB-26 dan *virtual relations* ke tabel baru PB-26..PB-35.
  - `PartnerAccountLink` (`partner_account_links`): menambahkan kolom aditif opsional/ber-default aman (`kycVerificationId`, `linkMode`, `sidNumberHash`, `ifuaRef`, `rawPartnerStatus`, `statusReasonSafe`, `isSimulated`, `consentVersion`, `consentedAt`) serta `@@unique([partnerId, sidNumberHash])` untuk menyatukan akun investor/SID PB-20 & PB-28 tanpa memecah kompatibilitas PB-20.
  - `Company`, `EmployeeProfile`, `HrisPayrollIntegration`, `HrisPayrollSyncRun`, `InvestmentPartner`, `InvestmentProduct`, `InvestmentProgramConsent`, `InvestmentInstruction`, `InvestmentTransaction`: hanya penambahan *virtual relation fields* (tidak ada perubahan kolom fisik).
- **Penambahan 19 Tabel Baru Ternormalisasi (`db/schema.prisma`)**:
  - **PB-26 (OTP Registrasi):** `OtpVerification` (`otp_verifications`), `OtpVerificationLog` (`otp_verification_logs`).
  - **PB-27 (KYC Mitra):** `KycVerification` (`kyc_verifications`), `KycDocument` (`kyc_documents`), `KycVerificationEvent` (`kyc_verification_events`).
  - **PB-28 (Akun Investor/SID):** `InvestorAccountRequest` (`investor_account_requests`).
  - **PB-30 (Rekening Bank Utama & Metode Pembayaran):** `UserBankAccount` (`user_bank_accounts` dengan `activePrimaryUserId @unique`), `PaymentChannel` (`payment_channels`), `PaymentTransaction` (`payment_transactions`).
  - **PB-29, PB-31, PB-34 (Refleksi Sonar, Order Pembelian & Redemption):** `SonarTransactionReflection` (`sonar_transaction_reflections`), `InvestmentOrder` (`investment_orders`), `RedemptionOrder` (`redemption_orders`).
  - **PB-32 & PB-33 (Batch & Penyelesaian Dana Payroll):** `PayrollCycleBatch` (`payroll_cycle_batches`), `PayrollCycleContribution` (`payroll_cycle_contributions` dengan `@@unique([instructionId, payrollPeriod])`), `PayrollFundSettlement` (`payroll_fund_settlements` dengan `confirmedContributionId @unique`).
  - **PB-35 (Transaksi Gagal, Pembatalan/Refund & Rekonsiliasi):** `FailedTransactionIncident` (`failed_transaction_incidents`), `TransactionCancellationRefundRequest` (`transaction_cancellation_refund_requests`), `ReconciliationBatch` (`reconciliation_batches`), `ReconciliationItem` (`reconciliation_items`).
- **Migrasi Database SQLite Lokal**: Dibuat dan diterapkan migrasi `db/migrations/20261206173235_add_kyc_investor_payment_settlement/migration.sql`.
- **⚠️ PENGINGAT PB-35**: Saat implementasi **PB-35** selesai (sebelum push ke `main` untuk Vercel/Supabase), **WAJIB** kembalikan `datasource db.provider` di `db/schema.prisma` dari `"sqlite"` menjadi `"postgresql"`.

### 3. Status Verifikasi
- `npx prisma validate`: ✅ Lolos (`The schema at db\schema.prisma is valid`).
- `npx prisma migrate dev --name add-kyc-investor-payment-settlement`: ✅ Berhasil diterapkan (`20261206173235_add_kyc_investor_payment_settlement`, database sinkron dengan skema).
- `npx prisma generate`: ✅ Berhasil menghasilkan Prisma Client v6.19.3.
- `npm run type-check` (`tsc --noEmit`): ✅ Lolos (exit code 0, tanpa error TypeScript di seluruh proyek PB-01..PB-25).

---

## Sesi 14: 2026-11-30 — Investigasi & Perbaikan Kegagalan Deployment Vercel (Prisma Datasource Provider)

### 1. Perintah Pengguna
> Vercel - Deployment has failed — run this Vercel CLI command: npx vercel inspect dpl_FcrJutCwwVunFVEUWMmbNHYyxpxy --logs
>
> (Pilihan perbaikan pengguna: Opsi 1 — mengganti provider Prisma ke `postgresql` di `db/schema.prisma`)

### 2. Perubahan yang Dilakukan
- **Inspeksi Log Deployment Vercel**: Menjalankan `npx vercel inspect dpl_FcrJutCwwVunFVEUWMmbNHYyxpxy --logs` dan menemukan kegagalan pada langkah `npx prisma db push` dengan error `P1012` (`Error validating datasource db: the URL must start with the protocol file:.`) karena `db/schema.prisma` masih menggunakan `provider = "sqlite"` sementara `DATABASE_URL` di Vercel mengarah ke PostgreSQL (Supabase).
- **Penyesuaian Skema Database (`db/schema.prisma`)**: Mengubah `datasource db.provider` pada baris 14 dari `"sqlite"` menjadi `"postgresql"` agar sesuai dengan database produksi Vercel (Supabase). Tidak ada perubahan tabel, kolom, maupun relasi.
- **Penyelarasan Dokumentasi Operasional PostgreSQL (`AGENTS.md` & `product/general/tech-stack.md`)**: Menambahkan catatan pemisahan alur skema lokal (SQLite `file:./dev.db` + `db/migrations/` + `npx prisma migrate dev`) dan produksi Vercel (PostgreSQL/Supabase + `npx prisma generate && npx prisma db push && npm run build`), peringatan error `P3019` bila menjalankan `migrate dev/deploy` saat `provider = "postgresql"`, keharusan menjaga `provider = "postgresql"` sebelum push ke `main`, penyesuaian `.env` lokal, serta larangan sintaks khusus SQLite di `db/schema.prisma`.

### 3. Status Verifikasi
- `npx vercel inspect dpl_FcrJutCwwVunFVEUWMmbNHYyxpxy --logs`: ✅ Log berhasil diambil & akar masalah teridentifikasi (`P1012`).
- `npx prisma validate` (dengan URL PostgreSQL) & `npx prisma generate`: ✅ Lolos (`The schema at db\schema.prisma is valid`, Prisma Client v6.19.3 berhasil digenerasi).
- `npm run build` (`next build`): ✅ Sukses (exit code 0; seluruh 39 rute lolos kompilasi produksi, ESLint, dan pengecekan tipe TypeScript tanpa error).
- `git status --short` & `git diff --stat`: ✅ Perubahan working tree saat ini hanya pada `AGENTS.md`, `product/general/tech-stack.md`, dan `project/prompt-log.md` (`db/schema.prisma` sudah terlebih dahulu di-commit pada `7598908`).

---

## Sesi 13H (Tahap 13H): 2026-11-30 — Implementasi Keamanan Akun, Privasi, dan Audit Aktivitas (PB-25)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan kode pengaturan akun di @modules/auth/.
> Kemudian baca seluruh dokumen PB25 di @product/auth/ (us25-...md, uf25-...md, wf25-...md, mo25-...html).
>
> Tugas:
>
> Implementasikan fitur PB25 di modules/auth/:
>
> Skema validasi Zod dan Server Action untuk pembaruan password (verifikasi password lama dengan bcrypt + hash password baru), pengaturan preferensi privasi/berbagi data agregat, serta pencatatan & tampilan Audit Log aktivitas penting akun (login, ubah password, persetujuan investasi, perubahan instruksi).
>
> Antarmuka keamanan, privasi, dan tabel riwayat audit aktivitas sesuai wf25 dan mo25 menggunakan komponen shared/.
>
> Hubungkan ke rute tipis di app/ dengan proteksi sesi JWT.
>
> Jalankan npm run build di lokal untuk memastikan seluruh proyek dari PB01 hingga PB25 lolos kompilasi Next.js & TypeScript tanpa error, lalu perbarui project/prompt-log.md.

### 2. Perubahan yang Dilakukan

**1. Skema Database & Migrasi (`db/schema.prisma`)**
- Menambahkan kolom `shareAggregateDataEnabled Boolean @default(true)` pada model `UserPrivacySecuritySetting` (`user_privacy_security_settings`) untuk menyimpan preferensi izin berbagi data agregat anonim (PB-25) tanpa mengubah tabel fitur lain.
- Menjalankan migrasi Prisma: `20261130132314_add_privacy_aggregate_sharing` (`npx prisma migrate dev --name add_privacy_aggregate_sharing`) dan meregenerasi Prisma Client.

**2. Penguatan Layanan Audit Terpusat (`shared/lib/audit-log.ts`)**
- Memperluas `recordAuditEvent()` untuk mendukung seluruh kolom audit PB-25 (`subjectUserId`, `actorRole`, `eventCategory`, `outcome`, `severity`, `denialReason`, `visibilityScope`, `isSanitized`) secara *append-only* dan transaksional (`tx`).
- Menambahkan sanitasi rekursif `sanitizeAuditMetadata()` (AF-06) agar field sensitif (`password`, `token`, `secret`, `hash`, `authorization`, `cookie`, `credential`, `apiKey`) tidak pernah tersimpan ke log audit, serta inferensi otomatis kategori & outcome untuk kompatibilitas seluruh event lintas fitur (PB-12..PB-24).

**3. Fondasi Domain, Skema Zod, Layanan Server, & Server Actions (`modules/auth/`)**
- `modules/auth/constants/security.ts` & `modules/auth/types/security.ts`: Konstanta rute `/keamanan` & `/aktivitas`, nama event `SECURITY_AUDIT_ACTIONS`, pemetaan label ramah pengguna untuk aktivitas login, ubah kata sandi, privasi, persetujuan investasi, instruksi berkala, konfigurasi organisasi/integrasi, dan akses ditolak, serta microcopy Bahasa Indonesia baku (sapaan "Anda") sesuai `wf25` & `mo25`.
- `modules/auth/schemas/security-schema.ts`: Skema validasi Zod `changePasswordSchema` (panjang 8–72 karakter, kombinasi huruf & angka, konfirmasi cocok, wajib berbeda dari sandi lama), `privacySettingsSchema` (`.strict()`), dan `activityLogQuerySchema` (tab, jenis aktivitas, periode, paginasi).
- `modules/auth/server/security-service.ts`:
  - `getSecurityOverviewBySession()`: Memuat preferensi privasi & waktu terakhir ubah kata sandi milik sesi aktif.
  - `changePasswordBySession()`: Memverifikasi kata sandi saat ini via `bcrypt.compare`, mencatat percobaan gagal bila salah, melakukan hash kata sandi baru (bcrypt cost 12), mencabut sesi perangkat lain, dan mencatat event `auth.password.changed` secara atomik dalam satu transaksi (kebijakan AF-04: bila pencatatan audit gagal, perubahan dibatalkan), plus mengirim notifikasi keamanan esensial PB-24.
  - `updatePrivacySettingsBySession()`: Menyimpan preferensi privasi & berbagi data agregat (`shareAggregateDataEnabled`, `maskBalancesByDefault`, `securityLoginAlertEnabled`, `recordSessionMetadata`) disertai jejak audit atomik `privacy.settings.updated`.
- `modules/auth/server/audit-log-service.ts`: Layanan query `listActivityLogsBySession()` dengan otorisasi server-side berbasis peran & cakupan organisasi (`Aktivitas Saya` untuk subjek/aktor sendiri, `Audit Sistem` khusus admin perusahaan aktif sesuai perusahaan yang dikelola), pencatatan otomatis `auth.audit.access_denied` untuk akses tak berwenang (AC-4 / AF-02), deteksi cakupan parsial (AF-05), dan penyamaran ringkasan sensitif (AF-06).
- `modules/auth/server/authenticate-user.ts`: Menambahkan pencatatan audit `auth.login.succeeded` (menghormati preferensi `recordSessionMetadata`), `auth.login.failed`, serta notifikasi peringatan masuk (`securityLoginAlertEnabled`).
- `modules/auth/actions/security-action.ts`: Server Actions terproteksi sesi JWT (`changePasswordAction`, `updatePrivacySettingsAction`, `loadActivityLogsAction`).

**4. Antarmuka Keamanan, Privasi, & Tabel Riwayat Audit (`modules/auth/components/`, `modules/auth/views/`)**
- `modules/auth/components/security-password-card.tsx`: Formulir Ubah Kata Sandi dengan komponen `Input`, `Button`, `Card` dari `shared/`, toggle tampil/sembunyi 48×48px, indikator kekuatan sandi, serta banner AF-03/AF-04 dengan tombol "Coba Lagi".
- `modules/auth/components/privacy-settings-card.tsx`: Kartu Preferensi Privasi & Berbagi Data Agregat dengan tombol `role="switch"` minimal tinggi sentuh 48px.
- `modules/auth/components/activity-audit-panel.tsx`: Antarmuka Audit Log sesuai `wf25` & `mo25` — tab `Aktivitas Saya` & `Audit Sistem 🔒`, banner info read-only, banner peringatan AF-05, filter `Jenis Aktivitas` & `Periode`, skeleton loading, empty state, tabel desktop / kartu mobile dengan waktu WIB `.tabular-nums`, badge status (`Berhasil`/`Ditolak`/`Gagal`), indikator data disamarkan AF-06, dan paginasi.
- `modules/auth/components/security-status-screen.tsx`: Layar penuh AF-01 (Sesi Berakhir) dan AF-02 (Akses Dibatasi).
- `modules/auth/views/security-settings-view.tsx` & `modules/auth/views/activity-audit-view.tsx`: Halaman penuh `/keamanan` dan `/aktivitas`, serta penambahan navigasi di `profile-shell.tsx`, `user-profile-menu.tsx`, `profile-view-card.tsx`, ekspor barrel `modules/auth/index.ts`, dan allowlist `actionPath` `/keamanan` & `/aktivitas` pada `modules/notifications/utils/notification-rules.ts`.

**5. Rute Tipis Terproteksi Sesi JWT (`app/`)**
- `app/aktivitas/page.tsx` & `app/aktivitas/loading.tsx`: Rute tipis `/aktivitas` (sesuai `wf25`) terproteksi `getCurrentSession()` (redirect ke `/login?reason=auth_required` bila tidak autentik) yang mendelegasikan tampilan ke `<ActivityAuditView />`.
- `app/keamanan/page.tsx` & `app/keamanan/loading.tsx`: Rute tipis `/keamanan` terproteksi `getCurrentSession()` yang mendelegasikan tampilan ke `<SecuritySettingsView />`.

### 3. Status Verifikasi
- `npx prisma migrate dev --name add_privacy_aggregate_sharing`: ✅ Berhasil (migrasi diterapkan & Prisma Client digenerasi).
- `npm run type-check` (`tsc --noEmit`): ✅ Lolos (exit code 0, tanpa error TypeScript di seluruh proyek).
- `npm run build` (`next build`): ✅ Sukses (exit code 0; seluruh 39 rute dari PB01 hingga PB25 termasuk `ƒ /aktivitas` dan `ƒ /keamanan` lolos kompilasi produksi, ESLint, dan pengecekan tipe tanpa error).
- Verifikasi database & bcrypt lokal (`verify-pb25.mjs`): ✅ Lolos (`ALL_PB25_DB_AND_BCRYPT_CHECKS_PASSED` — memverifikasi penyimpanan `shareAggregateDataEnabled`, perbandingan & pembaruan hash bcrypt, serta pencatatan atomik `AuditLog`, diikuti pembersihan data uji otomatis).

---

## Sesi 13G (Tahap 13G): 2026-11-30 — Implementasi Notifikasi & Pusat Pemberitahuan (PB-24)

### 1. Perintah Pengguna
> Baca @AGENTS.md dan @db/schema.prisma.
> Kemudian baca seluruh dokumen PB24 di @product/notifications/ (us24-...md, uf24-...md, wf24-...md, mo24-...html).
>
> Tugas:
>
> Buat modul modules/notifications/ yang berisi:
>
> Helper/service createNotification() yang dapat dipanggil lintas modul (untuk event undangan, perubahan instruksi, transaksi berhasil/gagal, dan aktivitas keamanan).
>
> Server Actions untuk mengambil daftar notifikasi user, menghitung jumlah belum dibaca (unread count), menandai satu/semua sudah dibaca, dan filter kategori.
>
> Komponen halaman pusat pemberitahuan sesuai wf24 dan mo24, serta komponen ikon lonceng + popover ringkas di shared/ agar dapat dipasang di header/navbar aplikasi.
>
> Hubungkan ke rute tipis di app/ dengan proteksi sesi JWT, uji di lokal, lalu catat ke project/prompt-log.md.
>
> Tampilkan rencana struktur file terlebih dahulu

### 2. Perubahan yang Dilakukan

**1. Skema Database (`db/schema.prisma`)**
- Tidak ada perubahan tabel atau migrasi Prisma baru karena seluruh model PB-24 (`UserNotification` / `user_notifications`, `NotificationDeliveryAttempt` / `notification_delivery_attempts`, `UserPrivacySecuritySetting` / `user_privacy_security_settings`, dan `AuditLog` / `audit_logs`) telah tersedia lengkap di `db/schema.prisma`.

**2. Fondasi Domain, Konstanta, Skema Zod, & Aturan Keamanan (`modules/notifications/`)**
- `modules/notifications/types/notification.ts`: Kontrak tipe domain PB-24 (`NotificationSourceFeature`, `NotificationClassification`, `NotificationCategory`, `NotificationItem`, `NotificationPreferenceState`, `NotificationCenterWorkspaceData`, `CreateNotificationResult`, dan tipe hasil seluruh Server Actions).
- `modules/notifications/constants/notification.ts`: Rute `/notifikasi`, builder `/notifikasi/[id]`, metadata kategori (`ALL`, `INVITATION`, `INSTRUCTION`, `TRANSACTION`, `SECURITY`, `PROGRAM_OTHER`), konstanta `NOTIFICATION_EVENT_TYPES`, kode audit `NOTIFICATION_AUDIT_ACTIONS`, klasifikasi default `ESSENTIAL`/`NON_ESSENTIAL`, serta seluruh microcopy baku Bahasa Indonesia (sapaan "Anda") selaras `wf24` & `mo24`.
- `modules/notifications/schemas/notification-schema.ts`: Skema validasi Zod v4 (`createNotificationSchema`, `getNotificationsQuerySchema`, `markNotificationReadSchema`, `markAllNotificationsReadSchema`, `openNotificationDetailSchema`, `updateNotificationPreferenceSchema`).
- `modules/notifications/utils/notification-rules.ts`: Fungsi murni untuk sanitasi konten sensitif kanal eksternal bebas nominal Rupiah/saldo/unit/gaji/kredensial (`sanitizeExternalNotificationBody`, AC-4 & A7), validasi `actionPath` internal aman & otorisasi per peran (`normalizeSafeActionPath`, `isActionPathAllowedForRole`, AC-2 & A9), pemetaan kategori/ikon, dan pemformatan waktu relatif Indonesia.

**3. Layanan Server Lintas Modul & Server Actions Terproteksi JWT (`modules/notifications/server/`, `modules/notifications/actions/`)**
- `modules/notifications/server/create-notification.ts` & `modules/notifications/server/index.ts`:
  - `createNotification()` (`server-only`, mendukung Prisma transaction client `tx` lintas modul) dengan validasi event (A2 + log audit), idempotensi `idempotencyKey` (A3), verifikasi peran & keanggotaan organisasi penerima (AC-1 / A4), evaluasi preferensi non-esensial `UserPrivacySecuritySetting` (AC-3 / A5), pembatasan isi kanal eksternal (AC-4 / A7), serta pencatatan jujur `NotificationDeliveryAttempt` (`SENT` / `FAILED` / `SKIPPED_BY_PREFERENCE`, A6).
  - 4 helper preset lintas modul siap pakai: `notifyInvitationEvent` (undangan peserta/admin), `notifyInstructionEvent` (buat/ubah/jeda/lanjutkan/batal Orca Stream), `notifyTransactionEvent` (transaksi berhasil/gagal/tertunda), dan `notifySecurityEvent` (login baru, ubah kata sandi, ubah email, pencabutan sesi).
- `modules/notifications/server/notification-service.ts`: Layanan query ruang kerja Pusat Pemberitahuan, daftar terfilter tab baca + kategori, perhitungan `unreadCount`, tandai satu/semua dibaca (validasi kepemilikan A11), pembuka detail terverifikasi (`openNotificationDetailBySession` — cek kepemilikan A11, otorisasi peran/org A9, ketersediaan entitas sumber A8, lalu tandai dibaca), dan pembaruan preferensi non-esensial dengan jejak audit atomik.
- `modules/notifications/actions/notification-action.ts`: Server Actions terproteksi `getCurrentSession()` JWT (`getNotificationsAction`, `getUnreadNotificationCountAction`, `markNotificationAsReadAction`, `markAllNotificationsAsReadAction`, `openNotificationDetailAction`, `updateNotificationPreferenceAction`).

**4. UI Pusat Pemberitahuan & Komponen Ikon Lonceng + Popover di `shared/`**
- `shared/components/ui/notification-bell-popover.tsx` & `shared/components/ui/index.ts`: Komponen UI reusable ikon lonceng (`min-h-[48px] min-w-[48px]`, badge unread `.tabular-nums`, popover ringkas daftar terbaru, aksi tandai satu/semua dibaca, dan tautan ke `/notifikasi`).
- `shared/components/notifications/header-notification-bell.tsx`: Komponen siap pasang di header/navbar yang terhubung langsung ke Server Actions PB-24 dan tersinkronisasi lintas komponen via event `orca:notifications-updated`.
- `modules/notifications/components/`: `notification-shell.tsx` (tata letak Pola B sesuai `wf24` & `mo24`), `notification-list-card.tsx` (tab Semua/Belum Dibaca, filter kategori, tombol "Tandai Semua Dibaca", kartu notifikasi `●`/`○` `min-h-[48px]`, state "Membuka detail..."), `notification-preference-card.tsx` (switch `role="switch"` non-esensial, info privasi, status A5, error merah + "Coba Lagi"), `notification-status-screen.tsx` (skeleton, Empty Semua/Belum Dibaca/Kategori, banner A6, dan layar status A1/A8/A9/A10/A11).
- `modules/notifications/views/notification-center-view.tsx`, `notification-center-loading.tsx`, & `modules/notifications/index.ts`.
- Integrasi `HeaderNotificationBell` di header & tautan menu **Notifikasi** (`/notifikasi`) di sidebar shell eksisting (`employee-dashboard-shell.tsx`, `company-dashboard-shell.tsx`, `orca-sonar-shell.tsx`, `investment-shell.tsx`, `profile-shell.tsx`, dan `dashboard-preview.tsx`).

**5. Rute Tipis Terproteksi JWT (`app/notifikasi/`)**
- `app/notifikasi/page.tsx` & `app/notifikasi/loading.tsx`: Rute tipis `/notifikasi` dengan proteksi `getCurrentSession()` (redirect ke `/login?reason=auth_required` bila sesi tidak valid) yang mendelegasikan tampilan ke `<NotificationCenterView />`.
- `app/notifikasi/[id]/page.tsx`: Rute tipis pembuka detail terverifikasi server yang memvalidasi sesi JWT (A1), kepemilikan notifikasi (A11), otorisasi peran/organisasi (A9), serta ketersediaan entitas (A8) sebelum menandai dibaca & redirect aman ke `actionPath`.

### 3. Status Verifikasi
- `npm run type-check` (`tsc --noEmit`): ✅ Lolos (exit code 0, tanpa error TypeScript).
- Uji unit aturan & sanitasi PB-24 (`verify-pb24-unit.mjs`): ✅ Lolos seluruh asersi (`ALL_PB24_UNIT_TESTS_PASSED`) — memverifikasi sanitasi konten sensitif kanal eksternal (AC-4/A7), validasi `actionPath` aman & otorisasi berbasis peran (AC-2/A9), pemetaan kategori & ikon, format waktu relatif Indonesia, serta skema Zod v4.
- `npm run build` (`next build`): ✅ Sukses (exit code 0, seluruh 37 rute termasuk `ƒ /notifikasi` dan `ƒ /notifikasi/[id]` terkompilasi tanpa error lint/tipe).
- Uji HTTP end-to-end & database lokal pada `next start` (`verify-pb24-http.mjs`): ✅ Lolos seluruh skenario (`ALL_PB24_HTTP_AND_DB_E2E_TESTS_PASSED`) — memverifikasi `createNotification` & preset undangan/instruksi/transaksi/keamanan, idempotensi A3, penolakan penerima tidak berhak A4, sanitasi konten kanal eksternal A7, pencatatan gagal kanal eksternal `FAILED` + banner A6, preferensi non-esensial A5 & AC-3, proteksi sesi JWT `/notifikasi` tanpa sesi (A1), filter kategori + unread count + tandai satu/semua dibaca, pembukaan detail `/notifikasi/[id]` milik sendiri (otomatis `isRead: true` & redirect aman), serta penolakan A11 saat akun lain mencoba mengakses notifikasi bukan miliknya, dengan pembersihan data uji otomatis.

---

## Sesi 13F (Tahap 13F): 2026-11-30 — Implementasi Orca Pod: Dashboard Agregat Kesejahteraan Finansial (PB-23)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan kode dashboard perusahaan di @modules/dashboard/.
> Kemudian baca seluruh dokumen PB23 di @product/dashboard/ (us23-...md, uf23-...md, wf23-...md, mo23-...html).
>
> Tugas:
>
> Implementasikan logika agregasi data kesejahteraan finansial perusahaan di modules/dashboard/ (tingkat partisipasi karyawan terundang vs aktif, rata-rata konsistensi kontribusi, distribusi pencapaian Orca Goals secara agregat).
>
> Terapkan aturan privasi ketat: pastikan query server hanya mengembalikan angka agregat/statistik tingkat organisasi dan tidak pernah mengekspos saldo portofolio maupun detail transaksi pribadi karyawan ke admin perusahaan.
>
> Bangun antarmuka Orca Pod sesuai wf23 dan mo23 menggunakan shared/, hubungkan ke rute tipis di app/ khusus admin perusahaan, uji di lokal, dan catat ke project/prompt-log.md.

### 2. Perubahan yang Dilakukan

**1. Skema Database (`db/schema.prisma`)**
- Tidak ada perubahan tabel atau migrasi Prisma baru karena model `CompanyWellnessAggregateSnapshot` (`company_wellness_aggregate_snapshots`) beserta seluruh tabel sumber (`Company`, `CompanyAdmin`, `CompanyInvitation`, `EmployeeProfile`, `EmployeeRegistrationDetail`, `InvestmentProgramConsent`, `InvestmentInstruction`, `InvestmentTransaction`, `FinancialGoal`, `PortfolioSummarySnapshot`, dan `AuditLog`) telah tersedia lengkap.

**2. Tipe Domain, Konstanta, Validasi Zod, & Agregator Privasi (`modules/dashboard/`)**
- `modules/dashboard/types/orca-pod.ts`: Kontrak tipe murni agregat PB-23 (`OrcaPodParticipationAggregate`, `OrcaPodContributionConsistencyAggregate`, `OrcaPodGoalsDistributionAggregate`, `OrcaPodCohortBreakdown`, `OrcaPodWorkspaceData`, `OrcaPodInitialState`, serta hasil Server Actions) tanpa field identitas, saldo, maupun detail transaksi individu.
- `modules/dashboard/constants/orca-pod.ts`: Rute `/orca-pod`, ambang privasi default *k-anonymity* (`DEFAULT_ORCA_POD_MIN_COHORT_THRESHOLD = 5`, dapat dikonfigurasi via env), daftar parameter drill-down terlarang, daftar kunci respons terlarang (`ORCA_POD_FORBIDDEN_RESPONSE_KEYS`), kode aksi audit (`ORCA_POD_AUDIT_ACTIONS`), pembuat opsi periode bulanan WIB & formatter timestamp WIB (`formatOrcaPodWibTimestamp`), serta seluruh microcopy Bahasa Indonesia baku (sapaan "Anda") selaras `wf23` & `mo23`.
- `modules/dashboard/schemas/orca-pod-schema.ts`: Skema Zod v4 (`orcaPodQuerySchema`, `orcaPodTenureBandSchema`, `rejectOrcaPodDrilldownSchema`) dan detektor upaya drill-down individu (`hasForbiddenOrcaPodDrilldownRequest`).
- `modules/dashboard/utils/orca-pod-aggregator.ts`: Fungsi murni agregasi dan perlindungan privasi:
  - `aggregateParticipationMetrics`: Menghitung karyawan terundang vs aktif, peserta berpersetujuan PB-16, peserta berinstruksi PB-17, dan tingkat partisipasi (%) dengan *k-anonymity* (menyamarkan seluruh angka bila populasi `< threshold`).
  - `aggregateContributionConsistency`: Menghitung rata-rata konsistensi kontribusi berkala (%) dalam jendela 3 bulan terakhir, jumlah instruksi berkala aktif (agregat), rata-rata bulan konsisten, dan proporsi konsisten penuh (%) tanpa nominal Rupiah.
  - `aggregateOrcaGoalsDistribution`: Menghitung adopsi Orca Goals (%), rata-rata progres (%), proporsi tercapai 100%, sebaran 5 rentang progres (`0–25%` s.d. `100%`), dan kategori utama secara agregat dengan penyembunyian bucket kecil dan penggabungan kategori kecil ke `Kategori Lainnya`.
  - `aggregateCohortParticipation`: Menghitung partisipasi per kelompok dengan penggabungan kelompok kecil ke `Kelompok Lainnya` atau penyembunyian sebagai `Kelompok kecil` (A3), serta pemblokiran/penyamaran kombinasi filter berisiko mengisolasi individu (A4).
  - `evaluateOrcaPodFreshness` & `assertAggregatePayloadFreeOfIndividualFields`: Evaluasi kesegaran data (`Data Terkini` vs `Belum Diperbarui` A6) dan *runtime defense-in-depth guard* anti-kebocoran kunci data individu.

**3. Layanan Server & Server Actions (`modules/dashboard/server/`, `modules/dashboard/actions/`)**
- `modules/dashboard/server/orca-pod-service.ts`: Layanan `server-only` (`getOrcaPodBySession`, `rejectOrcaPodDrilldownBySession`):
  - Memvalidasi sesi JWT & kewenangan `company_admin` terverifikasi di server melalui `queryCompanyAdminAuthorization` (A1 & A2); menolak non-admin dan akses lintas organisasi (`FORBIDDEN_CROSS_ORG`) dengan pencatatan `audit_logs`.
  - Membatasi kolom query Prisma hanya pada field minimum untuk agregasi (tidak pernah mengambil nama, email karyawan, NIP, gaji pokok, maupun nominal transaksi ke payload respons; rasio progres Orca Goals dihitung sementara di server lalu nilai Rupiah langsung dibuang).
  - Menyimpan snapshot agregat murni ke `company_wellness_aggregate_snapshots` (`isLatest: true`) dengan verifikasi `assertAggregatePayloadFreeOfIndividualFields`.
  - Menolak setiap upaya drill-down identitas/saldo/transaksi (AC-3 / A7) dan mencatatnya ke `audit_logs` (`dashboard.orca_pod.individual_drilldown_denied`, `outcome: 'DENIED'`).
- `modules/dashboard/actions/orca-pod-action.ts`: Server Actions terproteksi sesi JWT (`loadOrcaPodAction`, `reloadOrcaPodAction`, `rejectOrcaPodDrilldownAction`).

**4. Antarmuka Orca Pod & Sinkronisasi Navigasi (`modules/dashboard/`, `modules/auth/`)**
- Dibangun berbasis komponen `shared/components/ui` (`Card`, `Button`, `Badge`, `Modal`), token warna `orca-*`, font `Plus Jakarta Sans` & `Inter`, `.tabular-nums`, `lucide-react` stroke 2px, dan tinggi sentuh minimum `48px` (`min-h-[48px]`):
  - `components/orca-pod-filter-bar.tsx`: Filter Organisasi (bila >1), Periode Laporan, Kelompok, Masa Kerja, tombol `Muat Ulang Data`, serta informasi waktu pembaruan & badge kesegaran (`Data Terkini` / `Belum Diperbarui`).
  - `components/orca-pod-kpi-grid.tsx`: 4 kartu KPI agregat (Peserta Program Aktif terundang vs aktif, Tingkat Partisipasi, Instruksi Berkala Aktif agregat, Rata-Rata Konsistensi Kontribusi).
  - `components/orca-pod-cohort-chart.tsx`: Kartu *Partisipasi per Kelompok* lengkap dengan penanganan kelompok gabungan `Kelompok Lainnya` (ikon `Lock` + badge `Digabung`), kelompok tersembunyi (A3), dan penyamaran kombinasi filter berisiko (A4).
  - `components/orca-pod-goals-distribution-card.tsx`: Kartu *Distribusi Pencapaian Orca Goals (Agregat)* menampilkan adopsi, rata-rata progres, proporsi tercapai 100%, sebaran 5 rentang progres, dan kategori utama yang lolos ambang privasi.
  - `components/orca-pod-status-screen.tsx`: Skeleton shimmer loading, layar penuh A1 (sesi berakhir), A2 (akses dibatasi / lintas organisasi), A8 (gagal muat), kartu Empty / A5 (data belum tersedia) / populasi di bawah ambang privasi, serta Modal Peringatan A7 (*Akses Ditolak*).
  - `views/orca-pod-view.tsx`, `views/orca-pod-loading.tsx`, & ekspor barrel `modules/dashboard/index.ts`.
  - Penambahan menu navigasi **Orca Pod** (`/orca-pod`, ikon `PieChart`) pada `modules/dashboard/components/company-dashboard-shell.tsx` dan `modules/auth/components/profile-shell.tsx` khusus peran `company_admin`.

**5. Rute Tipis Khusus Admin Perusahaan (`app/orca-pod/`)**
- `app/orca-pod/page.tsx` & `app/orca-pod/loading.tsx`: Rute tipis utama `/orca-pod` terproteksi sesi JWT (`getCurrentSession()`), memvalidasi query filter & mendeteksi percobaan drill-down (A7), dan mendelegasikan tampilan ke `<OrcaPodView />`.
- `app/orca-pod/[companyId]/page.tsx`: Rute tipis pelindung akses lintas organisasi berbasis path (A2).

### 3. Status Verifikasi
- `npm run type-check` (`tsc --noEmit`): ✅ Lolos (exit code 0, tanpa error TypeScript).
- Uji unit agregasi & aturan privasi PB-23 (`verify-pb23-unit.mjs`): ✅ Lolos seluruh asersi (`ALL_PB23_UNIT_AND_PRIVACY_AGGREGATOR_TESTS_PASSED`) — memverifikasi validasi Zod, deteksi drill-down A7, agregasi partisipasi terundang vs aktif + k-anonymity, rata-rata konsistensi kontribusi, distribusi pencapaian Orca Goals + penyembunyian bucket kecil, penggabungan kelompok kecil A3, pemblokiran kombinasi filter berisiko A4, kesegaran data A6, dan runtime guard anti-kebocoran field individu.
- `npm run build` (`next build`): ✅ Sukses (exit code 0, seluruh 35 rute termasuk `/orca-pod` dan `/orca-pod/[companyId]` terkompilasi sebagai dynamic route tanpa error lint/tipe).
- Uji HTTP end-to-end & verifikasi privasi database lokal pada `next start` (`verify-pb23-http.mjs`): ✅ Lolos 7/7 skenario (`ALL_PB23_HTTP_AND_PRIVACY_E2E_TESTS_PASSED`) — (1) akses tanpa sesi JWT diarahkan ke `/login?reason=auth_required` tanpa kebocoran data, (2) peran `employee` ditolak dengan layar *Akses Dibatasi* + tercatat di `audit_logs`, (3) `company_admin` terverifikasi melihat KPI terundang vs aktif, konsistensi kontribusi, distribusi Orca Goals, dan penggabungan `Kelompok Lainnya` (A3), snapshot tersimpan di `company_wellness_aggregate_snapshots`, serta 0 kebocoran nama/email/NIP/gaji/saldo portofolio/nominal transaksi/judul goal pribadi pada HTML maupun JSON snapshot, (4) akses lintas organisasi via `?companyId` & `/orca-pod/[companyId]` ditolak + tercatat di `audit_logs`, (5) percobaan drill-down `?userId=...&view=saldo` memicu penolakan A7 + `audit_logs` tanpa kebocoran data, (6) kombinasi filter berisiko `?cohort=Operasional&tenure=lt_1y` memunculkan banner A4 & *Hasil disamarkan*, dan (7) organisasi dengan populasi `< 5` karyawan menyamarkan angka agregat demi privasi, dengan pembersihan data uji otomatis.

---

## Sesi 13E (Tahap 13E): 2026-11-30 — Implementasi Orca Sonar: Edukasi dan Pengingat Perilaku (PB-22)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan struktur @modules/dashboard/.
> Kemudian baca seluruh dokumen PB22 di @product/dashboard/ (us22-...md, uf22-...md, wf22-...md, mo22-...html).
>
> Tugas:
>
> Buat data seed materi edukasi singkat & aturan pemicu pengingat perilaku (misal: pengingat menjelang siklus payroll, apresiasi streak investasi, atau tips profil risiko RDPU).
>
> Bangun komponen kartu Orca Sonar dan Server Action penanda status baca/interaksi di modules/dashboard/ sesuai wf22 dan mo22, lalu integrasikan ke tampilan dashboard karyawan serta rute detailnya di app/.
>
> Uji di lokal tanpa error dan catat ke project/prompt-log.md

### 2. Perubahan yang Dilakukan

**1. Skema Database (`db/schema.prisma`)**
- Tidak ada perubahan tabel atau migrasi Prisma baru karena model `SonarContent` (`sonar_contents`), `SonarReminderLog` (`sonar_reminder_logs`), `UserNotification` (`user_notifications`), `UserPrivacySecuritySetting` (`user_privacy_security_settings`), dan `AuditLog` (`audit_logs`) telah tersedia lengkap dari Tahap 13A.

**2. Data Seed Materi Edukasi & Engine Aturan Pemicu Perilaku (`modules/dashboard/`, `db/`, `package.json`)**
- `modules/dashboard/types/orca-sonar.ts`: Tipe domain PB-22 (`SonarContentType`, `SonarCategory`, `SonarContentStatus`, `SonarTargetAudience`, `SonarReminderStatus`, `SonarTriggerContext`, `SonarContentItem`, `SonarBehavioralReminder`, `SonarPreferenceState`, `OrcaSonarDashboardSummary`, `OrcaSonarWorkspaceData`, `OrcaSonarInitialState`, serta kontrak hasil Server Actions).
- `modules/dashboard/constants/orca-sonar.ts`: Rute `/orca-sonar` & helper `buildSonarDetailPath`, metadata kategori & tipe konten, label pemicu perilaku, kode aksi audit (`ORCA_SONAR_AUDIT_ACTIONS`), formatter tanggal WIB (`12 Okt 2026`), serta seluruh microcopy Bahasa Indonesia baku (sapaan "Anda") selaras `wf22` & `mo22`.
- `modules/dashboard/schemas/orca-sonar-schema.ts`: Skema validasi Zod v4 (`markSonarContentReadSchema`, `dismissSonarReminderSchema`, `updateSonarPreferenceSchema`) untuk interaksi baca, tutup pengingat, dan pengaturan preferensi non-esensial.
- `modules/dashboard/utils/orca-sonar-rules.ts`: Fungsi murni (*pure functions*) evaluasi aturan pemicu pengingat perilaku netral:
  - `evaluateSonarBehavioralTriggers`: Mengevaluasi 4 aturan pemicu perilaku kontekstual netral tanpa rekomendasi beli/jual personal maupun jaminan hasil (AC-2): (1) `PRE_PAYROLL_CYCLE` menjelang batas cut-off/siklus payroll karyawan aktif, (2) `INVESTMENT_STREAK_APPRECIATION` apresiasi konsistensi streak transaksi terkonfirmasi PB-19 (`computeConsecutiveConfirmedMonths`), (3) `RDPU_RISK_LITERACY_TIP` tips literasi profil risiko RDPU untuk peserta baru/belum membaca materi risiko, dan (4) `GOAL_HABIT_CHECKIN` pengingat rutin meninjau tujuan finansial (konteks PB-21 / `wf22`).
  - `selectPrimarySonarReminder`: Memilih 1 pengingat prioritas teratas yang materinya tersedia dan belum di-`DISMISSED` pada periode berjalan (`idempotencyKey`).
  - `isSonarContentAvailableForUser` & `isValidNeutralReminderCopy`: Memfilter kelayakan status publikasi, masa berlaku (A5), audiens akun, serta menjaga kepatuhan bahasa netral non-rekomendasi.
- `modules/dashboard/server/orca-sonar-seed.ts`, `db/seed-sonar.mjs`, & `package.json` (`db:seed:sonar`): Seed idempoten (*upsert by slug*) berisi 7 materi edukasi & pengingat perilaku (6 `PUBLISHED` termasuk materi tanpa sumber/tanggal untuk skenario A2 dan materi bertaut edukatif ke RDPU PB-15, serta 1 materi `RETRACTED` untuk validasi skenario A5).

**3. Layanan Server & Server Actions (`modules/dashboard/`)**
- `modules/dashboard/server/orca-sonar-service.ts`: Layanan `server-only` mencakup:
  - `getEmployeeSonarDashboardSummary`: Fetcher ringan dan *non-blocking* untuk kartu Orca Sonar pada Dashboard Karyawan.
  - `getOrcaSonarWorkspaceBySession`: Memvalidasi peran khusus `employee` & `individual` aktif (menolak `company_admin` dengan pencatatan `audit_logs` `dashboard.sonar.access_denied`), memuat materi `PUBLISHED` valid & menangani materi dicabut/kedaluwarsa (A5), membaca preferensi `UserPrivacySecuritySetting` dengan gerbang aman A3 & A7, mengevaluasi aturan perilaku, serta mencatat `SonarReminderLog` dan meneruskan pengingat non-esensial ke `UserNotification` (PB-24) secara idempoten.
  - `markSonarContentReadBySession`, `dismissSonarReminderBySession`, & `updateSonarPreferenceBySession`: Memperbarui status baca (`READ`), penutupan pengingat (`DISMISSED` tanpa memblokir transaksi/instruksi valid sesuai AC-3/A4), menandai notifikasi PB-24 terkait telah dibaca, menyimpan preferensi non-esensial `sonarRemindersEnabled` (AC-4), dan mencatat setiap aksi ke `audit_logs` secara atomik.
- `modules/dashboard/actions/orca-sonar-action.ts`: 4 Server Actions berproteksi sesi JWT (`reloadOrcaSonarWorkspaceAction`, `markSonarContentReadAction`, `dismissSonarReminderAction`, `updateSonarReminderPreferenceAction`) disertai `revalidatePath('/orca-sonar')` & `revalidatePath('/dashboard/karyawan')`.

**4. Komponen UI, Integrasi Dashboard Karyawan, & Navigasi (`modules/dashboard/`, `modules/investment/`, `modules/auth/`)**
- Menggunakan komponen `shared/components/ui` (`Card`, `Button`, `Badge`), token `orca-*`, font `Plus Jakarta Sans` / `Inter`, `.tabular-nums`, target sentuh `min-h-[48px]`, dan ikon `lucide-react` stroke 2px:
  - `components/orca-sonar-dashboard-card.tsx`: Kartu **Orca Sonar** terintegrasi di Dashboard Karyawan lengkap dengan kotak pengingat perilaku kontekstual yang dapat langsung ditutup (`Tutup Pengingat`), 3 materi edukasi singkat dengan badge `Sudah dibaca`/`Baru`, tombol `Tandai Sudah Dibaca`, disclaimer edukatif netral, dan tautan `Buka Orca Sonar` & `/orca-sonar/[slug]`.
  - `components/orca-sonar-shell.tsx`: Layout Pola B `/orca-sonar` sesuai `mo22` (sidebar desktop 240px `#0B192C`, header breadcrumb desktop, header & bottom nav mobile).
  - `components/orca-sonar-preference-card.tsx`: Kartu **Preferensi Pengingat** (toggle switch aksesibel `role="switch"`, simpan/batal, loading `"Menyimpan..."`, A3, A7) + ringkasan mobile (`Atur Pengingat`).
  - `components/orca-sonar-content-list.tsx`: Daftar kartu materi edukasi (mendukung A2 `Sumber: Tidak tersedia` tanpa karangan) + Empty State A1 (*Belum ada materi edukasi*).
  - `components/orca-sonar-content-detail.tsx`: Panel detail materi + tautan edukatif info produk RDPU + kartu Pengingat Perilaku Netral (`Tutup Pengingat` -> A4) + status A5 (*Materi ini sudah tidak tersedia*) + disclaimer kaki.
  - `components/orca-sonar-status-screen.tsx`: Layar status penuh (`role_not_allowed`, `inactive_account`, `session_expired`, `load_failed` A6) & skeleton `#E2E8F0` (*Memuat materi edukasi...*).
  - `views/orca-sonar-view.tsx`, `views/orca-sonar-loading.tsx`, & barrel export `modules/dashboard/index.ts`.
  - Integrasi ke `modules/dashboard/types/employee-dashboard.ts`, `modules/dashboard/server/employee-dashboard-service.ts`, & `modules/dashboard/views/employee-dashboard-view.tsx`.
  - Penambahan menu navigasi **Orca Sonar** (`/orca-sonar`, ikon `Radar`) pada `employee-dashboard-shell.tsx`, `investment-shell.tsx`, dan `profile-shell.tsx`.

**5. Rute Tipis Berproteksi JWT (`app/orca-sonar/`)**
- `app/orca-sonar/page.tsx` & `app/orca-sonar/loading.tsx`: Rute tipis utama `/orca-sonar` dengan proteksi sesi JWT (`getCurrentSession()`, redirect `/login?reason=auth_required` bila tidak login).
- `app/orca-sonar/[slug]/page.tsx` & `app/orca-sonar/[slug]/loading.tsx`: Rute tipis detail `/orca-sonar/[slug]` dengan proteksi sesi JWT dan validasi ketersediaan materi (A5) di server.

### 3. Status Verifikasi
- `npm run db:seed:sonar`: ✅ Sukses (`7 konten Orca Sonar (6 berstatus PUBLISHED) berhasil di-upsert`).
- `npm run type-check` (`tsc --noEmit`): ✅ Lolos (exit code 0, tanpa error TypeScript).
- Uji unit Zod & aturan pemicu perilaku PB-22 (`verify-pb22-unit.mjs`): ✅ Lolos seluruh asersi (`ALL_PB22_ZOD_AND_BEHAVIORAL_RULE_TESTS_PASSED`) — memverifikasi skema Zod, filter status/masa berlaku/audiens (A5), kalkulasi streak bulan beruntun, prioritas aturan `PRE_PAYROLL_CYCLE` / `INVESTMENT_STREAK_APPRECIATION` / `RDPU_RISK_LITERACY_TIP` / `GOAL_HABIT_CHECKIN`, seleksi melewati trigger `DISMISSED`, dan netralitas konten (AC-2).
- `npm run build` (`next build`): ✅ Sukses (exit code 0, seluruh 30+ rute termasuk `/orca-sonar` dan `/orca-sonar/[slug]` terkompilasi bersih tanpa error lint/tipe).
- Uji HTTP & database lokal pada `next start` (`verify-pb22-http.mjs`): ✅ Lolos 6/6 skenario (`ALL_PB22_HTTP_AND_DB_TESTS_PASSED`) — (1) akses `/orca-sonar` & `/orca-sonar/[slug]` tanpa sesi JWT diarahkan ke `/login?reason=auth_required` tanpa kebocoran konten, (2) sesi `company_admin` ditolak dengan layar *Orca Sonar tidak tersedia* + tercatat di `audit_logs`, (3) `/dashboard/karyawan` menampilkan kartu **Orca Sonar** terintegrasi beserta disclaimer netral, (4) `/orca-sonar` menampilkan daftar materi, skenario A2 (*Tidak tersedia*), kartu Preferensi Pengingat, serta mencatat `SonarReminderLog` & penyerahan `UserNotification` PB-24 secara idempoten, (5) `/orca-sonar/[slug]` memuat detail materi RDPU valid dan menampilkan banner A5 untuk materi `RETRACTED`, dan (6) saat `sonarRemindersEnabled: false` (A3), pengingat non-esensial tidak ditampilkan dan banner A3 tampil, dengan pembersihan data uji otomatis.

---

## Sesi 13D (Tahap 13D): 2026-11-30 — Implementasi Orca Goals: Penetapan Tujuan Finansial (PB-21)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan kode PB20 di @modules/investment/.
> Kemudian baca seluruh dokumen PB21 di @product/investment/ (us21-...md, uf21-...md, wf21-...md, mo21-...html).
>
> Tugas:
>
> Implementasikan fitur Orca Goals (PB21) di modules/investment/:
> - Skema validasi Zod untuk pembuatan/pembaruan target finansial (nama tujuan, kategori, target nominal, tenggat waktu, serta simulasi rekomendasi setoran berkala).
> - Server Actions CRUD target finansial dan kalkulasi persentase progres pencapaiannya terhadap portofolio/instruksi berjalan.
> - Komponen UI daftar goals, progress bar, dan form tambah/edit goal sesuai wf21 dan mo21 memakai shared/.
> - Hubungkan ke rute tipis di app/ dengan proteksi sesi JWT, uji di lokal, lalu perbarui project/prompt-log.md

### 2. Perubahan yang Dilakukan

**1. Skema Database (`db/schema.prisma`)**
- Tidak ada perubahan tabel atau migrasi baru karena model `FinancialGoal` (`financial_goals`) beserta kolom `name`, `category`, `currency`, `targetAmount`, `manualCurrentAmount`, `targetDate`, `notes`, `status`, `deletedAt`, dan relasi `User` telah tersedia dari Tahap 13A.

**2. Domain, Kalkulator Progres & Simulasi, dan Skema Validasi Zod (`modules/investment/`)**
- `types/orca-goals.ts`: Tipe domain PB-21 mencakup `GoalCategory` (`EMERGENCY_FUND | EDUCATION | HOUSING | RETIREMENT | OTHER`), `GoalEditableStatus`, `GoalSimulationFrequency`, `GoalProgressMetrics`, `GoalDepositSimulation`, `GoalsReferenceContext`, `GoalsAggregateSummary`, `FinancialGoalItem`, `OrcaGoalsWorkspaceData`, serta kontrak hasil seluruh Server Actions.
- `constants/orca-goals.ts`: Rute `/orca-goals`, metadata & badge 5 kategori tujuan, kode aksi audit (`ORCA_GOALS_AUDIT_ACTIONS`), formatter tanggal kalender WIB (`31 Des 2027`), parser/formatter Rupiah, serta microcopy baku Bahasa Indonesia (sapaan "Anda") selaras `wf21` & `mo21`.
- `utils/orca-goals-calculator.ts`: Fungsi murni (*pure functions*) yang digunakan bersama di server dan pratinjau live klien:
  - `distributePortfolioAcrossGoals`: Membagi nilai pasar portofolio PB-20 secara proporsional ternormalisasi (*largest-remainder*) ke seluruh tujuan aktif agar tidak terjadi penghitungan ganda lintas tujuan.
  - `computeGoalProgress`: Menghitung progres pencapaian tujuan (`manualCurrentAmountIdr + portfolioReferenceShareIdr`), sisa target, dan persentase progres (0–100%).
  - `computeGoalDepositSimulation`: Menghitung simulasi rekomendasi setoran berkala linear bulanan (`MONTHLY`) dan dua mingguan (`BIWEEKLY`) **tanpa asumsi/janji imbal hasil investasi (AC-5)**, serta membandingkannya terhadap ekuivalen bulanan instruksi Orca Stream aktif PB-17/18 (`computeInstructionMonthlyEquivalentIdr`).
  - `computeGoalsAggregateSummary`: Ringkasan agregat seluruh target aktif, progres gabungan, dan total simulasi setoran bulanan.
- `schemas/orca-goals-schema.ts`: Skema validasi Zod v4 (`createFinancialGoalSchema`, `updateFinancialGoalSchema`, `deleteFinancialGoalSchema`, `goalSimulationInputSchema`, `toGoalFieldErrors`) untuk nama tujuan (1–60 karakter), kategori, target nominal (`> Rp 0`), validasi kalender ketat tenggat waktu (tidak sebelum hari ini WIB untuk tujuan baru), dana awal manual opsional (`>= 0`), catatan opsional, frekuensi simulasi, dan konfirmasi eksplisit penghapusan (`confirmDelete: true`).

**3. Layanan Server & Server Actions CRUD (`modules/investment/`)**
- `server/orca-goals-service.ts` & `actions/orca-goals-action.ts`: Layanan `server-only` dan 5 Server Actions terproteksi sesi JWT (`loadOrcaGoalsWorkspaceAction`, `getFinancialGoalDetailAction`, `createFinancialGoalAction`, `updateFinancialGoalAction`, `deleteFinancialGoalAction`):
  - Mengambil identitas pemilik (`userId`) ketat dari sesi JWT server, bukan input klien.
  - Membatasi peran hanya untuk `employee` dan `individual` aktif; menolak `company_admin` dengan pencatatan `audit_logs` (`investment.goal.access_denied`, `COMPANY_ADMIN_FORBIDDEN`).
  - Memverifikasi kepemilikan (`goal.userId === session.user.id`) pada operasi detail, ubah, dan hapus; menolak akses non-pemilik (AC-4 / A6) tanpa kebocoran data disertai pencatatan `audit_logs`.
  - Mengintegrasikan konteks portofolio PB-20 (`getPortfolioSummaryBySession`) dan instruksi berkala aktif PB-17/18 secara non-blocking.
  - Menyimpan, memperbarui, dan menghapus secara *soft-delete* (`status: 'DELETED'`, `deletedAt`) secara atomik bersama `audit_logs` (`investment.goal.created | updated | deleted`) dan `revalidatePath('/orca-goals')`.

**4. Komponen UI, Views, & Navigasi (`modules/investment/`, `modules/dashboard/`, `modules/auth/`)**
- Menggunakan komponen `shared/components/ui` (`Card`, `Button`, `Badge`, `Modal`), `formatRupiah`, `.tabular-nums`, target sentuh `min-h-[48px]`, dan ikon `lucide-react` stroke 2px:
  - `components/orca-goals-progress-bar.tsx`: Komponen progress bar aksesibel (`role="progressbar"`) dengan indikator warna dinamis dan persentase `.tabular-nums`.
  - `components/orca-goals-summary-strip.tsx`: Ringkasan 3 kartu (Total Target Aktif & Progres Gabungan, Referensi Portofolio RDPU PB-20, Simulasi Setoran/Bulan & Instruksi Orca Stream Aktif).
  - `components/orca-goals-list.tsx`: Daftar tujuan responsif (tabel 4 kolom desktop `Tujuan Saya` & kartu mobile) lengkap dengan badge kategori, progress bar, estimasi setoran/bln, aksi `Detail`/`Ubah`/`Hapus`, dan Empty State A1 (*Belum ada tujuan finansial*).
  - `components/orca-goals-detail.tsx`: Panel Detail Tujuan menampilkan rincian progres (porsi portofolio PB-20 + dana manual), kartu **Simulasi Rekomendasi Setoran Berkala** (bulanan & dua mingguan + perbandingan instruksi aktif), disclaimer AC-5, serta tombol `Ubah Tujuan` & `Hapus Tujuan`.
  - `components/orca-goals-form.tsx`: Formulir Tambah/Ubah Tujuan dengan validasi inline A2, pratinjau live simulasi setoran berkala saat mengetik, disclaimer AC-5, dan banner error A7.
  - `components/orca-goals-modals.tsx`: Modal konfirmasi hapus merah A5 (`Ya, Hapus` / `Batalkan`) dan modal batal pengisian A3 (`Batalkan pengisian?`).
  - `components/orca-goals-status-screen.tsx`: Layar penuh untuk peran tidak sesuai (`company_admin`), A6/AC-4 akses ditolak non-pemilik, tujuan tidak ditemukan, akun nonaktif, dan gagal muat A7.
  - `views/orca-goals-view.tsx`, `views/orca-goals-loading.tsx`, dan pembaruan ekspor barrel client-safe `modules/investment/index.ts`.
  - `modules/investment/components/investment-shell.tsx`, `modules/dashboard/components/employee-dashboard-shell.tsx`, `modules/auth/components/profile-shell.tsx`: Menambahkan tautan navigasi **Orca Goals** (`/orca-goals`, ikon `Target`) pada sidebar desktop dan navigasi bawah mobile untuk akun karyawan dan customer individu.

**5. Rute Tipis Berproteksi JWT (`app/orca-goals/`)**
- `app/orca-goals/page.tsx` & `app/orca-goals/loading.tsx`: Rute tipis utama `/orca-goals` dengan proteksi sesi JWT (`getCurrentSession()`, redirect ke `/login?reason=auth_required` bila tidak terautentikasi).
- `app/orca-goals/[id]/page.tsx` & `app/orca-goals/[id]/loading.tsx`: Rute tipis detail `/orca-goals/[id]` untuk validasi langsung kepemilikan tujuan (AC-4 / A6) di server.

### 3. Status Verifikasi
- `npm run type-check` (`tsc --noEmit`): ✅ Lolos (exit code 0, tanpa error TypeScript).
- Uji unit Zod & kalkulator PB-21 (`verify-pb21-unit.mjs`): ✅ Lolos seluruh asersi (`ALL_PB21_ZOD_AND_CALCULATOR_TESTS_PASSED`) — memverifikasi validasi A2 (nama kosong, target Rp 0, tanggal tidak valid/lampau, konfirmasi hapus wajib), distribusi proporsional portofolio tanpa penghitungan ganda, perhitungan persentase progres, simulasi setoran linear bulanan/dua mingguan (AC-5), ekuivalen instruksi `NOMINAL`/`PERSENTASE`, serta ringkasan agregat.
- `npm run build` (`next build`): ✅ Sukses (exit code 0, seluruh rute termasuk `/orca-goals` dan `/orca-goals/[id]` terkompilasi bersih tanpa galat lint/tipe).
- Uji HTTP lokal `next start` (`verify-pb21-http.mjs`): ✅ Lolos 6/6 skenario (`ALL_PB21_HTTP_AND_OWNERSHIP_TESTS_PASSED`) — (1) tanpa sesi JWT diarahkan ke `/login?reason=auth_required`, (2) sesi `company_admin` ditolak dengan layar *Orca Goals tidak tersedia* + tercatat di `audit_logs`, (3) peserta tanpa tujuan menampilkan Empty State A1 + disclaimer AC-5, (4) pemilik tujuan melihat daftar, progres `20%`, detail, dan simulasi setoran berkala di `/orca-goals` & `/orca-goals/[id]`, (5) pengguna lain yang mengakses `/orca-goals/[id]` ditolak dengan layar *Akses ditolak* tanpa kebocoran nama tujuan + tercatat di `audit_logs` (AC-4/A6), dan (6) tujuan berstatus *soft-delete* (`DELETED`) tidak lagi tampil di daftar, dengan pembersihan data uji otomatis.

---

## Sesi 13C (Tahap 13C): 2026-11-30 — Implementasi Ringkasan Portofolio & Agregasi RDPU (PB-20)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan kode PB19 di @modules/investment/.
> Kemudian baca seluruh dokumen PB20 di @product/investment/ (us20-...md, uf20-...md, wf20-...md, mo20-...html).
>
> Tugas:
> - Bangun logika kalkulasi agregasi portofolio di modules/investment/ (total modal disetor, estimasi nilai pasar terkini, keuntungan/imbal hasil nominal & persentase, serta alokasi per produk RDPU) berdasarkan transaksi berstatus berhasil pada PB19.
> - Bangun antarmuka ringkasan portofolio sesuai wf20 dan mo20 menggunakan komponen shared/, lengkap dengan empty state jika peserta belum memiliki unit portofolio.
> - Buat rute tipis di app/ dengan proteksi sesi JWT, uji di lokal, lalu catat ke project/prompt-log.md.
> - Tampilkan rencana perhitungan dan struktur file terlebih dahulu
>
> *(Dilanjutkan persetujuan eksekusi: "Sesuai")*

### 2. Perubahan yang Dilakukan

**1. Skema Database (`db/schema.prisma`)**
- Tidak ada perubahan tabel atau migrasi baru karena model `InvestmentTransaction`, `InvestmentProduct`, `InvestmentPartner`, `PartnerAccountLink`, `PortfolioSummarySnapshot`, dan `PortfolioHoldingItem` telah tersedia dari Tahap 13A.

**2. Logika Agregasi & Layanan Server PB-20 (`modules/investment/`)**
- `types/portfolio.ts`: Tipe domain PB-20 untuk ringkasan total (`PortfolioTotalsSummary`), item alokasi per produk RDPU (`PortfolioAllocationItem`), rincian kepemilikan produk (`PortfolioHoldingRow`), payload workspace (`PortfolioWorkspaceData`), dan kode error/status akses.
- `constants/portfolio.ts`: Rute `/orca-stream/portofolio`, palet warna bar komposisi sesuai `mo20`, microcopy baku Bahasa Indonesia sesuai `wf20` & `mo20`, konstanta audit action (`investment.portfolio.access_denied`), serta formatter unit reksa dana, NAB/unit, Rupiah bertanda, persentase, dan waktu WIB.
- `schemas/portfolio-schema.ts`: Skema validasi Zod untuk opsi pemuatan ulang portofolio.
- `server/portfolio-calculator.ts`: Fungsi murni (*pure functions*) agregasi portofolio (`aggregatePortfolioFromTransactions`, `computeReferenceCurrentNav`, `computeNormalizedAllocationBps`) yang secara ketat hanya mengagregasi transaksi berhasil PB-19 (`partnerTransactionStatus === 'CONFIRMED'` dan `isPartnerConfirmed === true`), menghitung total modal disetor, estimasi nilai pasar terkini (prioritas snapshot partner segar, atau estimasi referensi mode sandbox berbasis `historicalReturn1YrBps` tanpa mengarang nilai saat data null sesuai AF-06), imbal hasil nominal & persentase, serta bobot alokasi RDPU ternormalisasi tepat `10000 bps` (`100,00%`).
- `server/portfolio-service.ts` & `actions/portfolio-action.ts`: Layanan server (`getPortfolioSummaryBySession`) dan Server Action (`refreshPortfolioSummaryAction`) berproteksi sesi JWT, memvalidasi status akun & keanggotaan karyawan/individu, menolak akses `company_admin` ke portofolio individual karyawan disertai pencatatan `audit_logs` (EF-06 / AC-4), memisahkan `sourceAsOf` (*Data per*) dan `receivedAt` (*Diterima Orca*), serta mendukung fallback snapshot (AF-05) dan empty state (AF-03).

**3. Antarmuka Pengguna & Navigasi PB-20 (`modules/investment/`)**
- Menggunakan komponen `shared/components/ui` (`Card`, `Button`, `Badge`), `formatRupiah`, kelas `.tabular-nums`, target sentuh `min-h-[48px]`, dan ikon `lucide-react` stroke 2px:
  - `components/portfolio-summary-card.tsx`: Kartu **Total Nilai Portofolio** menampilkan estimasi nilai pasar terkini, total modal disetor, estimasi imbal hasil (nominal & persentase), badge *Data Lama* bila stale, metadata *Data per*, *Diterima Orca*, *Sumber*, jumlah transaksi terkonfirmasi, dan tombol *Muat Ulang*.
  - `components/portfolio-allocation-card.tsx`: Kartu **Komposisi Alokasi RDPU** dengan progress bar proporsional per produk RDPU, persentase 2 desimal, dan ringkasan nilai pasar vs modal (atau *"Tidak tersedia"* saat AF-06).
  - `components/portfolio-holdings-card.tsx`: Kartu **Produk Dimiliki** (tabel 6 kolom desktop & baris responsif mobile: Produk, Unit, NAB, Modal Disetor, Nilai & Imbal Hasil, Diperbarui; mendukung AF-06 *"Tidak tersedia"* dan tautan ke detail produk `/produk/[slug]`).
  - `components/portfolio-status-screen.tsx`: Layar penuh untuk Empty State (AF-03, termasuk petunjuk jika ada transaksi masih diproses pada PB-19), Akses Ditolak Admin Perusahaan (EF-06), Akses Belum Tervalidasi / Akun Nonaktif, Ketidakcocokan Pemilik (EF-03), dan Data Tidak Tersedia / Snapshot Kedaluwarsa (AF-04/AF-05).
  - `views/portfolio-view.tsx` & `views/portfolio-loading.tsx`: View utama PB-20 lengkap dengan banner disclaimer informasional (desktop di atas, mobile di bawah), toast sukses muat ulang, banner peringatan data lama, CTA *Lihat Riwayat Transaksi* (`/orca-stream/riwayat`), serta skeleton loading `#E2E8F0`.
  - `components/investment-shell.tsx` & `index.ts`: Menambahkan menu navigasi **Portofolio** (`/orca-stream/portofolio`) pada sidebar desktop dan bottom navigation mobile serta memperbarui barrel export client-safe.

**4. Rute Tipis (`app/orca-stream/portofolio/`)**
- `app/orca-stream/portofolio/page.tsx` & `app/orca-stream/portofolio/loading.tsx`: Rute tipis Server Component dengan proteksi sesi JWT (`getCurrentSession()`, redirect ke `/login?reason=auth_required` jika tidak terautentikasi) yang mendelegasikan tampilan penuh ke `<PortfolioView />` dan `<PortfolioLoading />`.

### 3. Status Verifikasi
- `npm run type-check` (`tsc --noEmit`): ✅ Lolos (exit code 0, tanpa error TypeScript).
- Uji unit kalkulator agregasi (`portfolio-calculator.ts`): ✅ Lolos seluruh asersi (empty state untuk transaksi non-confirmed/belum `isPartnerConfirmed`, agregasi multi-produk RDPU, total alokasi tepat `10000 bps` / `100,00%`, penanganan AF-06 field `null` tanpa mengarang nilai).
- `npm run build` (`next build`): ✅ Sukses (exit code 0, rute dinamis `/orca-stream/portofolio` terkompilasi bersih).
- Uji HTTP lokal `GET /orca-stream/portofolio` pada `next start`: ✅ Lolos 4/4 skenario — (1) tanpa sesi JWT diarahkan ke `/login?reason=auth_required`, (2) sesi `company_admin` ditolak dengan layar *Akses ditolak* tanpa kebocoran data portofolio (EF-06), (3) peserta tanpa transaksi berhasil menampilkan *Empty State* AF-03 (*Belum ada data portofolio*), dan (4) peserta dengan transaksi berhasil PB-19 menampilkan kartu Total Nilai Portofolio, Modal Disetor, Estimasi Imbal Hasil, Komposisi Alokasi RDPU, Produk Dimiliki, dan disclaimer informasional.

---

## Sesi 13B (Tahap 13B): 2026-11-30 — Implementasi Status dan Riwayat Instruksi/Transaksi (PB-19)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan kode instruksi berkala di @modules/investment/.
> Kemudian baca seluruh dokumen PB19 di @product/investment/ (us19-...md, uf19-...md, wf19-...md, mo19-...html).
>
> Tugas:
> Implementasikan fitur PB19 di modules/investment/:
> - Data fetcher dengan filter status (misal: Menunggu Payroll, Diproses, Berhasil, Gagal) dan rentang waktu, serta fungsi seed/simulasi transaksi dummy berdasarkan instruksi aktif di mode sandbox agar riwayat dapat diuji.
> - Komponen tabel/daftar status dan detail riwayat transaksi sesuai wf19 dan mo19 menggunakan komponen shared/.
> - Hubungkan ke rute tipis di app/ dengan proteksi sesi JWT khusus peserta program.
> - Uji di lokal tanpa error TypeScript, lalu catat ringkasan sesi ke project/prompt-log.md.
> - Tampilkan rencana struktur file terlebih dahulu
>
> *(Dilanjutkan persetujuan eksekusi: "Lanjut")*

### 2. Perubahan yang Dilakukan

**1. Skema Database (`db/schema.prisma`)**
- Tidak ada perubahan tabel atau migrasi baru karena model `InvestmentTransaction` (`investment_transactions`) dan `InvestmentTransactionEvent` (`investment_transaction_events`) beserta relasinya ke `InvestmentInstruction`, `InvestmentInstructionHistory`, `InvestmentPartner`, `InvestmentProduct`, dan `HrisPayrollSyncRun` sudah tersedia dari Tahap 13A.

**2. Modul Fitur Investasi PB-19 (`modules/investment/`)**
- `types/transaction-history.ts`: Tipe domain PB-19 meliputi pemisahan 3 status (`InstructionLifecycleStatus`, `PayrollProcessingStatus`, `PartnerTransactionStatus`), status ringkas tampilan (`DisplayTransactionStatus`), parameter filter & paginasi, kronologi event *append-only*, snapshot riwayat PB-18, serta kontrak hasil service/actions.
- `constants/transaction-history.ts`: Rute `/orca-stream/riwayat`, label status Bahasa Indonesia baku, pemetaan badge/tone (menjaga aturan AC-5 agar status belum terkonfirmasi tidak memakai ikon/warna sukses), opsi filter jenis/status/rentang waktu, pemformatan tanggal & jam WIB, serta seluruh microcopy sesuai `wf19` dan `mo19`.
- `schemas/transaction-history-schema.ts`: Skema validasi Zod untuk filter riwayat (`recordType`, `status`, `dateRange`, `startDate`, `endDate`, `query`, `page`, `pageSize`) dan permintaan detail transaksi.
- `server/transaction-history-seed.ts`: Fungsi seed/simulasi transaksi dummy mode sandbox (`seedSandboxTransactionsForUser`) berbasis instruksi berkala aktif milik karyawan secara idempoten (`idempotencyKey` & `externalEventId`), mencakup 6 skenario uji: *Menunggu Payroll*, *Diproses*, *Tertunda* (AF-05), *Belum Terkonfirmasi* dengan nominal/produk `null` (AF-03 & AC-5), *Terkonfirmasi* oleh Partner Sandbox (AC-2), dan *Gagal* (AF-06).
- `server/transaction-history-service.ts` & `actions/transaction-history-action.ts`: Data fetcher `getTransactionHistoryWorkspaceBySession`, fetcher detail dengan verifikasi ulang kepemilikan & audit log akses ditolak (`getTransactionDetailBySession` — AF-07), serta pemicu simulasi sandbox (`simulateSandboxTransactionsBySession`). Memproteksi akses khusus peserta program aktif dan menolak `company_admin` mengakses transaksi individual karyawan.
- Komponen UI berbasis `shared/components/ui` (`min-h-[48px]`, `.tabular-nums`, `lucide-react` stroke 2px):
  - `components/transaction-status-badge.tsx`: Badge status terstandardisasi berbasis `shared/Badge`.
  - `components/transaction-history-filters.tsx`: Filter jenis (*Semua | Instruksi | Transaksi*), filter status, filter rentang waktu (*30/90 hari, 6 bulan, rentang tanggal kustom*), dan pencarian produk/tanggal/referensi.
  - `components/transaction-history-list.tsx`: Daftar responsif (kartu mobile, tabel 5 kolom desktop), penanganan AF-03 (`Tidak tersedia`), EF-05, empty state terfilter, dan paginasi.
  - `components/transaction-history-detail.tsx`: Panel detail 2 kolom menampilkan ringkasan, pemisahan 3 status (*Status Instruksi*, *Status Payroll*, *Status Transaksi Partner*), kartu penjelasan & langkah tindak lanjut (AF-04/AF-05/AF-06/EF-03), tautan ke PB-18, kronologi event terurut waktu sumber (EF-02/EF-04), dan ringkasan riwayat perubahan instruksi PB-18.
  - `components/transaction-history-status-screen.tsx`: Layar status penuh untuk akun belum aktif, akses ditolak (AF-07), dan gagal muat (EF-06).
  - `views/transaction-history-view.tsx` & `views/transaction-history-loading.tsx`: View utama PB-19 lengkap dengan banner read-only, tombol *Muat Ulang*, pemicu simulasi mode sandbox, ringkasan cepat per status, empty state (AF-02), error sinkronisasi (EF-01), dan skeleton `#E2E8F0`.
  - `components/investment-shell.tsx` & `index.ts`: Menambahkan menu navigasi **Riwayat** (`/orca-stream/riwayat`) pada sidebar desktop dan navigasi bawah mobile serta memperbarui barrel export client-safe.

**3. Rute Tipis (`app/orca-stream/riwayat/`)**
- `app/orca-stream/riwayat/page.tsx` & `app/orca-stream/riwayat/loading.tsx`: Rute tipis berproteksi sesi JWT (`getCurrentSession()`, redirect `/login?reason=auth_required` bila tanpa sesi) yang meneruskan filter `searchParams` ke service lalu mendelegasikan tampilan ke `<TransactionHistoryView />`.

### 3. Status Verifikasi
- `npx tsc --noEmit`: ✅ Lolos (exit code 0, tanpa error TypeScript).

---

## Sesi 13A (Tahap 13A): 2026-11-30 — Normalisasi & Migrasi Skema Database Terpusat PB-19 s.d. PB-25

### 1. Perintah Pengguna
> Baca @AGENTS.md, @product/general/tech-stack.md, dan @db/schema.prisma.
> Kemudian baca HANYA file User Story (us) dan User Flow (uf) untuk PB19 sampai PB25 (jangan baca file .html atau wf dulu agar konteks hemat):
> - @product/investment/: us19–us21 dan uf19–uf21
> - @product/dashboard/: us22–us23 dan uf22–uf23
> - @product/notifications/: us24 dan uf24
> - @product/auth/: us25 dan uf25
>
> Tugas tahap ini (fokus database saja):
> - Analisis kebutuhan data seluruh fitur tersebut dan normalisasikan ke dalam satu db/schema.prisma tanpa merusak tabel/relasi eksisting (mencakup entitas: Riwayat Transaksi/Eksekusi Instruksi, Kepemilikan/Ringkasan Portofolio, Target Finansial Orca Goals, Konten/Log Pengingat Orca Sonar, Notifikasi Pengguna, serta Pengaturan Privasi & Audit Log Keamanan Akun).
> - Tampilkan rencana perubahan db/schema.prisma dan relasinya terlebih dahulu untuk saya tinjau. Setelah saya setujui, jalankan npx prisma migrate dev --name add-portfolio-goals-sonar-notif-security dan npx prisma generate
>
> *(Dilanjutkan persetujuan eksekusi: "Setuju")*

### 2. Perubahan yang Dilakukan

**1. Penambahan 12 Model Baru Terpusat pada `db/schema.prisma`**
- **PB-19 (Riwayat Transaksi & Eksekusi Instruksi)**:
  - `InvestmentTransaction` (`investment_transactions`): menyimpan eksekusi siklus instruksi Orca Stream (`employee`) maupun transaksi melalui partner berizin (`employee` / `individual`), memisahkan status instruksi (`instructionStatusSnapshot`), pemrosesan payroll (`payrollStatus`), dan status partner (`partnerTransactionStatus`), penegas eksplisit `isPartnerConfirmed`, nominal/unit/NAB bertipe `Decimal?` (tidak mengarang angka bila belum tersedia), serta pemisahan `sourceUpdatedAt` dan `lastReceivedAt`.
  - `InvestmentTransactionEvent` (`investment_transaction_events`): log event status *append-only* untuk kronologi perubahan status, deduplikasi webhook (`@@unique([eventSource, externalEventId])`), penanganan event *out-of-order*, serta karantina respons tidak valid/tidak cocok (`ingestionStatus`).
- **PB-20 (Kepemilikan & Ringkasan Portofolio)**:
  - `PartnerAccountLink` (`partner_account_links`): pemetaan dan status verifikasi akun pengguna Orca terhadap identitas akun investasi pada partner berizin (`@@unique([userId, partnerId])`, `@@unique([partnerId, externalInvestorIdRef])`).
  - `PortfolioSummarySnapshot` (`portfolio_summary_snapshots`): snapshot ringkasan nilai total dan komposisi resmi sumber partner (`compositionJson`), status kesegaran (`availabilityStatus`, `freshUntil`), serta pemisahan waktu valuasi sumber (`sourceAsOf`) dan waktu diterima (`receivedAt`).
  - `PortfolioHoldingItem` (`portfolio_holding_items`): rincian kepemilikan posisi per produk di dalam snapshot dengan referensi opsional ke katalog `InvestmentProduct` (PB-15) tanpa menduplikasi master produk.
- **PB-21 (Target Finansial Orca Goals)**:
  - `FinancialGoal` (`financial_goals`): perencanaan tujuan finansial pribadi milik karyawan atau customer individu (`name`, `targetAmount` `Decimal`, `currency`, `targetDate`, `manualCurrentAmount`, `status`, dan `deletedAt` *soft-delete*).
- **PB-22 (Konten & Log Pengingat Orca Sonar)**:
  - `SonarContent` (`sonar_contents`): materi edukasi finansial dan pengingat perilaku netral terstruktur (`slug`, `contentType`, `category`, `sourceName`, `publishedAt`, `effectiveUntil`, `status`, `targetAudience`, referensi edukatif opsional `relatedProductId`).
  - `SonarReminderLog` (`sonar_reminder_logs`): log evaluasi, penahanan karena preferensi, penyerahan ke pusat pemberitahuan PB-24 (`notificationId`), pembacaan, dan pengabaian (`DISMISSED`) pengingat Sonar oleh pengguna.
- **PB-23 (Orca Pod — Dashboard Agregat Kesejahteraan Finansial)**:
  - `CompanyWellnessAggregateSnapshot` (`company_wellness_aggregate_snapshots`): snapshot indikator partisipasi program agregat per perusahaan dan periode dengan proteksi ambang minimum privasi (`privacyMinCohortThreshold`, `meetsPrivacyThreshold`, `suppressedCohortCount`) tanpa identitas atau saldo individu.
- **PB-24 (Notifikasi Pengguna & Pusat Pemberitahuan)**:
  - `UserNotification` (`user_notifications`): catatan inbox pemberitahuan per pengguna sesuai peran & cakupan organisasi (`classification` `ESSENTIAL | NON_ESSENTIAL`, pemisahan `body` in-app vs `externalSafeBody` tersanitasi, rute aman `actionPath`, status `isRead`/`readAt`, dan `idempotencyKey`).
  - `NotificationDeliveryAttempt` (`notification_delivery_attempts`): log percobaan pengiriman ke kanal eksternal (`EMAIL | PUSH`), penanda sanitasi `isSanitized`, status jujur `PENDING | SENT | FAILED | SKIPPED_BY_PREFERENCE`, dan jadwal retry.
- **PB-25 (+ Preferensi Non-Esensial PB-22 & PB-24)**:
  - `UserPrivacySecuritySetting` (`user_privacy_security_settings`): pengaturan 1:1 per pengguna yang menormalisasi preferensi pengingat perilaku Sonar (`sonarRemindersEnabled`), preferensi notifikasi non-esensial (`nonEssentialInAppEnabled`, `nonEssentialEmailEnabled`, `nonEssentialPushEnabled`), serta kontrol privasi & keamanan akun (`maskBalancesByDefault`, `securityLoginAlertEnabled`, `recordSessionMetadata`, `lastPasswordChangedAt`).

**2. Perluasan *Backward-Compatible* pada Tabel Eksisting (`db/schema.prisma`)**
- `AuditLog` (`audit_logs`): menambahkan kolom opsional/bernilai default (`subjectUserId`, `actorRole`, `eventCategory @default("GENERAL")`, `outcome @default("SUCCESS")`, `severity @default("INFO")`, `denialReason`, `visibilityScope @default("USER_AND_ADMIN")`, `isSanitized @default(true)`) serta indeks pendukung untuk melengkapi satu mekanisme audit terpusat PB-25 tanpa merusak pemanggilan audit pada PB-12 s.d. PB-18.
- `UserSession` (`user_sessions`): menambahkan kolom opsional `ipAddress`, `userAgent`, dan `revokeReason` untuk mendukung visibilitas dan pencabutan sesi pada PB-25 tanpa mengubah alur PB-02/PB-03.
- Menambahkan relasi balik virtual Prisma pada `User`, `Company`, `EmployeeProfile`, `HrisPayrollSyncRun`, `InvestmentPartner`, `InvestmentProduct`, dan `InvestmentInstruction`.

**3. Migrasi Database & Regenerasi Prisma Client**
- Menjalankan `npx prisma migrate dev --name add-portfolio-goals-sonar-notif-security` -> menghasilkan dan menerapkan migrasi `db/migrations/20261130105716_add_portfolio_goals_sonar_notif_security/migration.sql`.
- Menjalankan `npx prisma generate` -> menghasilkan Prisma Client `v6.19.3`.

### 3. Status Verifikasi
- `npx prisma migrate dev --name add-portfolio-goals-sonar-notif-security`: ✅ Sukses (exit code 0, migrasi diterapkan tanpa kehilangan data eksisting).
- `npx prisma generate`: ✅ Sukses (exit code 0, Prisma Client `v6.19.3` berhasil diperbarui).
- `npx prisma migrate status`: ✅ Sukses (`13 migrations found in prisma/migrations`, `Database schema is up to date!`).
- `npx tsc --noEmit`: ✅ Lolos (exit code 0, tidak ada error kompilasi TypeScript maupun regresi pada kode PB-01 s.d. PB-18).

---

## Sesi 12B (Tahap 12B): 2026-11-25 — Implementasi Perubahan, Penonaktifan, dan Pembatalan Instruksi Investasi Berkala (PB-18)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan implementasi PB17 di @modules/investment/.
> Kemudian baca seluruh dokumen PB18 di @product/investment/:
> us18-...md, uf18-...md, wf18-...md, dan mo18-...html.
>
> Tugas:
> Kembangkan fitur PB18 di modules/investment/:
> - Skema validasi Zod untuk pembaruan nominal/persentase/jadwal, alasan/konfirmasi penonaktifan sementara (pause), serta konfirmasi pembatalan permanen (cancel) sesuai spesifikasi uf18 dan wf18.
> - Server Actions yang memvalidasi kepemilikan instruksi oleh user yang login, memperbarui status/nilai instruksi di database, dan mencatat setiap aksi (ubah, nonaktifkan, aktifkan kembali, batalkan) ke log riwayat perubahan lengkap dengan timestamp.
> - Antarmuka pengelolaan, modal/dialog konfirmasi penonaktifan dan pembatalan, serta tampilan status terkini sesuai wf18 dan mo18 menggunakan komponen shared/.
> - Hubungkan ke rute tipis di app/ (atau integrasikan ke halaman manajemen instruksi/dashboard karyawan sesuai rute di uf18) dengan proteksi sesi JWT.
> - Jalankan npm run build di lokal untuk memastikan seluruh proyek dari PB01 hingga PB18 lolos kompilasi tanpa error, lalu catat ke project/prompt-log.md.
> - Tampilkan rencana alur state transition dan daftar file terlebih dahulu sebelum menulis kode
>
> *(Dilanjutkan persetujuan eksekusi: "Sesuai!")*

### 2. Perubahan yang Dilakukan

**1. Skema Database (`db/schema.prisma`)**
- Tidak ada perubahan tabel atau migrasi Prisma baru karena model `InvestmentInstruction`, `InvestmentInstructionHistory`, dan `AuditLog` pada `db/schema.prisma` telah mendukung penuh seluruh kebutuhan PB-18 (siklus hidup `ACTIVE | PAUSED | CANCELED`, status pemrosesan terpisah, versi, snapshot sebelum & sesudah, `pausedAt`, `canceledAt`, `statusReason`, `reason`, `effectiveDate`, `cutoffDate`, `requestStatus`, dan `idempotencyKey`).

**2. Modul Fitur Investasi PB-18 (`modules/investment/`)**
- `types/orca-stream-manage.ts`: Tipe domain PB-18 (`PauseReasonCategory`, `CancelReasonCategory`, `OrcaStreamManageCutoffSchedule`, `OrcaStreamManageCapabilities`, `OrcaStreamInstructionHistoryDetail`, `OrcaStreamManageWorkspaceData`, `OrcaStreamManageInitialState`, kontrak payload & hasil 5 Server Actions).
- `constants/orca-stream-manage.ts`: Konstanta rute `/orca-stream/instruksi/[id]`, daftar tanggal potongan `1..28`, opsi alasan penonaktifan sementara & pembatalan permanen, utilitas kalkulasi cut-off & periode efektif WIB `computeManageCutoffSchedule()` (mendukung AF-05 & EF-05), pemetaan label status permintaan, serta seluruh microcopy Bahasa Indonesia baku (sapaan "Anda") selaras `wf18` & `mo18`.
- `schemas/orca-stream-manage-schema.ts`: Skema validasi Zod (`buildUpdateOrcaStreamInstructionSchema`, `updateOrcaStreamInstructionSchema`, `pauseOrcaStreamInstructionSchema`, `resumeOrcaStreamInstructionSchema`, `cancelOrcaStreamInstructionSchema`, `toOrcaStreamManageFieldErrors`) untuk batas nominal/persentase dinamis program, frekuensi, tanggal potongan `1..28`, alasan kondisional (`lainnya` wajib ≥ 5 karakter), konfirmasi eksplisit `confirmPause: true` & `confirmPermanentCancel: true`, `expectedVersion`, `expectedEffectiveDate`, dan `idempotencyKey`.
- `server/orca-stream-manage-service.ts` & `actions/orca-stream-manage-action.ts`: Layanan `server-only` dan 5 Server Actions terproteksi sesi JWT (`loadOrcaStreamInstructionDetailAction`, `updateOrcaStreamInstructionAction`, `pauseOrcaStreamInstructionAction`, `resumeOrcaStreamInstructionAction`, `cancelOrcaStreamInstructionAction`) dengan:
  - Validasi ketat kepemilikan instruksi (`instruction.userId === session.user.id`, AF-02 tanpa kebocoran data) dan peran khusus karyawan aktif (AF-01).
  - Transisi status terkontrol: `ACTIVE → UPDATED` (tetap `ACTIVE`), `ACTIVE → PAUSED`, `PAUSED → RESUMED` (`ACTIVE`, validasi ulang PB-16 & produk), `ACTIVE | PAUSED → CANCELED` (status terminal AF-03), serta pemblokiran saat sedang diproses (`SUBMITTED_SANDBOX`).
  - Deteksi konflik versi (`VERSION_CONFLICT`), pergeseran cut-off saat konfirmasi (`CUTOFF_CHANGED` / EF-05), deduplikasi `idempotencyKey` (EF-04), serta status pemrosesan jujur (`PENDING_PROCESSING` / `UNCONFIRMED_INTEGRATION`, tidak mengklaim sukses sebelum konfirmasi partner AC-5/EF-03).
  - Transaksi atomik (`prisma.$transaction`) yang memperbarui `investment_instructions`, menambahkan baris immutabel pada `investment_instruction_histories` (`UPDATED | PAUSED | RESUMED | CANCELED`, snapshot sebelum & sesudah, `changeRequestRef` `ORH-YYYY-NNNNNN`, timestamp `createdAt`), dan mencatat `audit_logs`.
- Komponen UI & Views berbasis `@/shared/components/ui` (`min-h-[48px]`, `.tabular-nums`, `lucide-react` stroke 2px):
  - `components/orca-stream-manage-status-screen.tsx`: Skeleton (`Memuat instruksi Anda...`) dan layar penuh AF-01, AF-02 (`Akses Ditolak`), `not_found`, & gagal muat EF-01.
  - `components/orca-stream-current-card.tsx`: Kartu **Instruksi Saat Ini** (status siklus hidup & pemrosesan terpisah, nominal/jadwal, tanggal efektif, versi, info cut-off, serta tombol aksi kontekstual).
  - `components/orca-stream-edit-form.tsx`: Kartu **Ubah Instruksi** (toggle Nominal/Persentase, input validasi inline AF-04, select frekuensi & tanggal `1..28`, banner cut-off AF-05, kartu **Ringkasan Perubahan** nilai lama → baru AC-1, tombol Simpan & Batalkan).
  - `components/orca-stream-manage-modals.tsx`: 5 dialog konfirmasi berbasis `shared/components/ui/Modal` (`PauseInstructionModal` dengan info dampak EF-06, `ResumeInstructionModal`, `CancelInstructionModal` permanen, `DiscardChangesModal` AF-06, dan `CutoffChangedModal` EF-05).
  - `components/orca-stream-history-timeline.tsx`: Timeline kronologis **Riwayat Perubahan Instruksi** lengkap dengan versi, transisi status, status permintaan, referensi `ORH-...`, periode efektif, alasan, dan timestamp WIB.
  - `views/orca-stream-manage-view.tsx`, `views/orca-stream-manage-loading.tsx`, dan pembaruan ekspor `modules/investment/index.ts`.

**3. Rute Tipis & Integrasi Navigasi (`app/orca-stream/instruksi/[id]/`, `modules/investment/`)**
- `app/orca-stream/instruksi/[id]/page.tsx` & `app/orca-stream/instruksi/[id]/loading.tsx`: Rute tipis PB-18 (`/orca-stream/instruksi/[id]`) berproteksi sesi JWT (`getCurrentSession()`, redirect `/login?reason=auth_required` jika tanpa sesi) yang mendelegasikan tampilan ke `<OrcaStreamManageView />`.
- `modules/investment/components/orca-stream-instruction-list.tsx` & `modules/investment/components/orca-stream-result-card.tsx`: Menambahkan tombol tautan **Kelola Instruksi** / **Kelola Instruksi Ini** (`min-h-[48px]`) dari PB-17 langsung menuju `/orca-stream/instruksi/[id]`.

### 3. Status Verifikasi
- `npx tsc --noEmit`: ✅ Lolos (exit code 0, tanpa error TypeScript).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 mengompilasi seluruh 28 rute dari PB-01 hingga PB-18, termasuk `/orca-stream/instruksi/[id]` sebagai dynamic route, tanpa galat).
- Uji Zod, State Transition, & Database PB-18 (`verify-pb18.mjs`): ✅ Lolos (`ALL_PB18_ZOD_STATE_TRANSITION_AND_DB_TESTS_PASSED`) — memverifikasi validasi batas Zod AF-04, konfirmasi wajib Pause/Cancel, kalkulasi cut-off sebelum/sesudah (AF-05), penolakan akses non-pemilik (AF-02), deteksi cut-off drift (EF-05), pembaruan `v1 → v2` & replay idempotensi (EF-04), transisi `ACTIVE → PAUSED (v3) → RESUMED (v4) → CANCELED (v5)`, penguncian update saat `PAUSED` & terminal `CANCELED` (AF-03), serta pencatatan lengkap 4 entri `InvestmentInstructionHistory` + 4 `AuditLog` dengan pembersihan data uji otomatis.

---

## Sesi 12A (Tahap 12A): 2026-11-25 — Implementasi Pengaturan Instruksi Investasi Berkala / Orca Stream (PB-17)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan kode PB16 yang sudah ada di @modules/investment/.
> Kemudian baca seluruh dokumen PB17 di @product/investment/:
> us17-...md, uf17-...md, wf17-...md, dan mo17-...html.
>
> Tugas:
> - Periksa @db/schema.prisma: pastikan model instruksi investasi berkala (Orca Stream) sudah mendukung pilihan tipe kontribusi (NOMINAL atau PERSENTASE), nilai kontribusi, jadwal eksekusi berkala, status instruksi (ACTIVE, PAUSED, CANCELED), serta tabel/log riwayat perubahan instruksi (sekaligus siap untuk kebutuhan PB18 nanti). Jika ada kolom atau relasi yang perlu ditambahkan/disesuaikan, jalankan npx prisma migrate dev --name update-investment-instruction dan npx prisma generate.
> - Implementasikan modul PB17 di modules/investment/:
>   - Skema validasi Zod untuk nominal minimum/maksimum atau batas persentase gaji serta pilihan jadwal berkala sesuai aturan pada uf17/wf17.
>   - Server Action untuk menyimpan dan menampilkan pengaturan instruksi berkala (wajib memvalidasi bahwa karyawan telah memberikan persetujuan eksplisit pada PB16).
>   - Antarmuka pengaturan Orca Stream sesuai wf17 dan mo17 menggunakan komponen dari shared/.
> - Hubungkan ke rute tipis di app/ dengan proteksi sesi JWT khusus karyawan peserta program, uji di lokal tanpa error TypeScript, lalu catat ringkasan sesi ke project/prompt-log.md.
> - Tampilkan rencana perubahan skema (jika ada) dan struktur file terlebih dahulu sebelum menulis kode
>
> *(Dilanjutkan persetujuan eksekusi: "Lanjutkan!")*

### 2. Perubahan yang Dilakukan

**1. Skema Database & Migrasi Prisma (`db/schema.prisma`, `modules/investment/server/program-term-seed.ts`)**
- Menambahkan 2 model baru terpusat pada `db/schema.prisma`:
  - `InvestmentInstruction` (`investment_instructions`): menyimpan instruksi investasi berkala Orca Stream (`referenceCode` unik `ORS-YYYY-NNNNNN`, relasi ke `User`, `EmployeeProfile`, `Company`, `InvestmentProgramConsent`, `InvestmentProduct`, `InvestmentProgramTerm`, `contributionType` `NOMINAL | PERSENTASE`, `contributionAmountIdr`, `contributionPercentageBps`, `scheduleFrequency` `MONTHLY | BIWEEKLY`, `scheduleDayOfMonth`, `cutoffDate`, `effectiveDate`, `nextExecutionDate`, status siklus hidup `status` `ACTIVE | PAUSED | CANCELED`, status pemrosesan terpisah `processingStatus` `PENDING_PROCESSING | UNCONFIRMED_INTEGRATION | SUBMITTED_SANDBOX | CONFIRMED | FAILED`, `version`, `idempotencyKey` unik untuk EF-05, snapshot konfigurasi, serta kolom `pausedAt`, `canceledAt`, `statusReason` siap PB-18).
  - `InvestmentInstructionHistory` (`investment_instruction_histories`): tabel log riwayat pembuatan & perubahan instruksi non-destruktif (`instructionId`, `actorUserId`, `companyId`, `changeRequestRef` unik `ORH-YYYY-NNNNNN`, `actionType` `CREATED | UPDATED | PAUSED | RESUMED | CANCELED`, `versionNumber`, `previousStatus`, `newStatus`, `requestStatus`, `previousSnapshotJson`, `newSnapshotJson`, `effectiveDate`, `cutoffDate`, `reason`, `idempotencyKey` unik).
- Perluasan *backward-compatible* pada tabel eksisting:
  - `InvestmentProgramTerm` (`investment_program_terms`): menambahkan kolom aturan kontribusi & payroll cut-off dengan `@default(...)` (`allowNominalContribution`, `allowPercentageContribution`, `minAmountIdr @default(100000)`, `maxAmountIdr @default(2000000)`, `minPercentageBps @default(100)`, `maxPercentageBps @default(1000)`, `payrollExecutionDay @default(25)`, `payrollCutoffLeadDays @default(5)`).
  - `EmployeeProfile` (`employee_profiles`): menambahkan kolom opsional *nullable* `baseSalaryIdr Int?` & `salarySyncedAt DateTime?` untuk validasi ketersediaan & kemutakhiran data gaji pada metode `PERSENTASE` (EF-01, tanpa menebak gaji).
  - Menambahkan relasi balik virtual Prisma pada `User`, `Company`, `InvestmentProduct`, dan `InvestmentProgramConsent`.
- Menjalankan migrasi `npx prisma migrate dev --name update-investment-instruction` (`db/migrations/20261125095923_update_investment_instruction/migration.sql`) & `npx prisma generate`.
- Memperbarui `modules/investment/server/program-term-seed.ts` agar seed ketentuan standar v1.2 turut menyertakan nilai batas kontribusi dan cut-off default PB-17.

**2. Modul Fitur Investasi PB-17 (`modules/investment/`)**
- `types/orca-stream.ts`: Tipe domain Orca Stream (`InstructionContributionType`, `InstructionScheduleFrequency`, `InstructionLifecycleStatus`, `InstructionProcessingStatus`, `InstructionHistoryActionType`, `OrcaStreamProgramRules`, `OrcaStreamSalaryStatus`, `OrcaStreamScheduleWindow`, `OrcaStreamConfigSnapshot`, `OrcaStreamInstructionRecord`, `OrcaStreamInstructionHistoryItem`, `OrcaStreamWorkspaceData`, `OrcaStreamInitialState`, serta kontrak hasil Server Actions).
- `constants/orca-stream.ts`: Konstanta rute `/orca-stream`, batas default (`Rp 100.000`–`Rp 2.000.000` & `1%`–`10%`), pemetaan label/badge status, kode aksi audit (`ORCA_STREAM_AUDIT_ACTIONS`), utilitas deterministik WIB `computeOrcaStreamScheduleWindows()` untuk tanggal efektif & payroll cut-off, serta microcopy Bahasa Indonesia baku (sapaan "Anda") selaras `wf.17` & `mo.17`.
- `schemas/orca-stream-schema.ts`: Skema validasi Zod dinamis (`buildCreateOrcaStreamInstructionSchema`, `createOrcaStreamInstructionSchema`, `toOrcaStreamFieldErrors`) untuk pilihan tipe kontribusi (`NOMINAL`/`PERSENTASE`), batas minimum/maksimum sesuai aturan program (AF-06/AF-07), pilihan jadwal berkala (`MONTHLY`/`BIWEEKLY`), produk RDPU, tanggal efektif, dan `idempotencyKey`.
- `server/orca-stream-service.ts` & `actions/orca-stream-action.ts`: Layanan `server-only` dan 2 Server Actions berproteksi sesi JWT (`loadOrcaStreamWorkspaceAction`, `createOrcaStreamInstructionAction`) dengan validasi server:
  - Peran khusus `employee` aktif & keanggotaan/program aktif (AF-01, AF-02; menolak `company_admin` & `individual`).
  - Wajib memeriksa keberadaan dan keabsahan persetujuan eksplisit PB-16 aktif di server (AF-03/AF-04).
  - Validasi ketersediaan produk RDPU (AF-05), metode diizinkan (AF-06), batas kontribusi & minimum produk (AF-07), data gaji resmi untuk `PERSENTASE` (EF-01), cut-off/tanggal efektif (AF-08), perubahan aturan program (EF-03), deduplikasi `idempotencyKey` (EF-05), serta status pemrosesan jujur sesuai kesiapan integrasi (EF-04).
  - Penyimpanan atomik (`prisma.$transaction`) ke `investment_instructions`, `investment_instruction_histories` (`CREATED`), dan `audit_logs` (`investment.instruction.created`).
- Komponen UI & Views berbasis `@/shared/components/ui` (`min-h-[48px]`, `.tabular-nums`, `lucide-react` stroke 2px):
  - `components/orca-stream-status-screen.tsx`: Skeleton loading (`Memeriksa persetujuan dan aturan program Anda...`), banner status, dan layar penuh AF-01 / akses khusus karyawan / gagal muat.
  - `components/orca-stream-form.tsx`: Tata letak 2 kolom desktop (`1fr_340px` sticky `Ringkasan Instruksi`) & alur tinjau 2 layar mobile, formulir 3 bagian (`1. Metode Kontribusi`, `2. Produk RDPU`, `3. Jadwal Kontribusi`), preset cepat, callout tanggal efektif & cut-off, serta modal AF-04, AF-09, dan EF-03.
  - `components/orca-stream-result-card.tsx`: Layar hasil penyimpanan (`Instruksi Tersimpan` / `Instruksi Tersimpan, Belum Diproses` EF-04) dengan nomor referensi `ORS-...` dan badge status jujur.
  - `components/orca-stream-instruction-list.tsx`: Daftar pengaturan instruksi berkala tersimpan beserta riwayat perubahan (`InvestmentInstructionHistory`) yang siap untuk PB-18.
  - `views/orca-stream-view.tsx`, `views/orca-stream-loading.tsx`, dan ekspor barrel `modules/investment/index.ts`.

**3. Rute Tipis & Sinkronisasi Navigasi (`app/orca-stream/`, `modules/investment/`, `modules/dashboard/`, `modules/auth/`)**
- `app/orca-stream/page.tsx` & `app/orca-stream/loading.tsx`: Rute tipis `/orca-stream` terproteksi sesi JWT (`getCurrentSession()`, redirect `/login?reason=auth_required` jika tanpa sesi), mendukung query `?produk=<slug>`.
- `modules/investment/components/investment-shell.tsx`, `modules/dashboard/components/employee-dashboard-shell.tsx`, `modules/auth/components/profile-shell.tsx`: Menambahkan tautan menu navigasi **Orca Stream** (`/orca-stream`, ikon `CalendarClock`) khusus peran `employee`.
- `modules/investment/components/program-consent-active-card.tsx`: Menambahkan tombol CTA **Atur Instruksi Berkala di Orca Stream** untuk menghubungkan alur PB-16 aktif ke PB-17.

### 3. Status Verifikasi
- `npx prisma migrate dev --name update-investment-instruction` & `npx prisma generate`: ✅ Sukses (`20261125095923_update_investment_instruction` diterapkan, Prisma Client v6.19.3 ter-generate, `12 migrations found`, `Database schema is up to date!`).
- `npm run db:seed:investment`: ✅ Sukses (`3 partner, 7 produk investasi, & ketentuan program v1.2 berhasil di-upsert`).
- `npx tsc --noEmit`: ✅ Lolos (exit code 0, tanpa error TypeScript).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 mengompilasi seluruh 27 rute termasuk `/orca-stream` sebagai dynamic route tanpa galat).
- Uji Zod, Service, & Database PB-17 (`verify-pb17.mjs`): ✅ Lolos (`ALL_PB17_ZOD_SERVICE_AND_DB_TESTS_PASSED`) — memverifikasi batas Zod AF-06/AF-07, kalkulasi cut-off sebelum/sesudah cut-off, penolakan admin (`ROLE_NOT_ALLOWED`), wajib persetujuan PB-16 (AF-03 & AF-04 saat dicabut), EF-01 data gaji belum tersedia, AF-08 tanggal lewat cut-off, penyimpanan atomik `NOMINAL` & `PERSENTASE` + riwayat `InvestmentInstructionHistory` + `AuditLog`, status jujur EF-04, serta deduplikasi idempotensi EF-05.

---

## Sesi 11E (Tahap 11E): 2026-11-25 — Implementasi Persetujuan Eksplisit Program Investasi (PB-16)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan kode PB15 yang sudah ada di @modules/investment/.
> Kemudian baca seluruh dokumen PB16 di @product/investment/:
> us16-...md, uf16-...md, wf16-...md, dan mo16-...html.
>
> Tugas:
> Implementasikan fitur PB16 (Persetujuan Eksplisit Program Investasi) di modules/investment/:
> - Skema validasi Zod yang mewajibkan pilihan produk RDPU, nominal/persentase kontribusi berkala per siklus payroll, serta seluruh checkbox persetujuan eksplisit bernilai true sebelum form dapat dikirim.
> - Server Actions untuk: memeriksa status kepesertaan karyawan (memastikan karyawan sudah terundang/aktif di program perusahaan), menyimpan instruksi investasi berkala beserta catatan audit trail persetujuan (ID user, ID produk, nominal, versi syarat & ketentuan, dan timestamp persetujuan), serta fitur mengubah nominal atau menghentikan/mencabut persetujuan instruksi berkala.
> - Bangun antarmuka formulir persetujuan, ringkasan instruksi aktif, dan riwayat persetujuan sesuai wf16 dan mo16.
> - Hubungkan ke rute tipis di app/ dengan proteksi sesi JWT khusus karyawan peserta program, dan sambungkan tombol aksi dari halaman detail produk PB15 menuju alur persetujuan PB16.
> - Jalankan npm run build di lokal untuk memastikan seluruh proyek (dari PB01 hingga PB16) lolos kompilasi Next.js & TypeScript tanpa error, lalu catat sesi ini ke project/prompt-log.md.
> - Tampilkan rencana alur validasi dan struktur file terlebih dahulu sebelum menulis kode
>
> *(Dilanjutkan persetujuan eksekusi: "Sesuai")*

### 2. Perubahan yang Dilakukan

**1. Skema Database & Seed Ketentuan Program (`db/schema.prisma`, `modules/investment/server/program-term-seed.ts`, `db/seed-investment.mjs`)**
- Tidak ada perubahan tabel atau migrasi baru karena `InvestmentProgramTerm`, `InvestmentProgramConsent`, dan `AuditLog` di `db/schema.prisma` telah mendukung penuh seluruh kebutuhan PB-16.
- Menambahkan auto-seed idempoten dokumen ketentuan standar program (`Versi 1.2`) melalui `modules/investment/server/program-term-seed.ts` dan menyertakannya pada skrip CLI `db/seed-investment.mjs` (`npm run db:seed:investment`).

**2. Modul Fitur Investasi PB-16 (`modules/investment/`)**
- `types/program-consent.ts`: Tipe domain PB-16 (`ContributionType`, `ContributionFrequency`, `ProgramConsentStatus`, `ProgramTermSummary`, `EmployeeProgramEligibility`, `ProgramConsentChoiceSnapshot`, `ProgramConsentRecord`, `ProgramConsentAuditItem`, `ProgramConsentWorkspaceData`, `ProgramConsentInitialState`, dan kontrak hasil seluruh Server Action).
- `constants/program-consent.ts`: Konstanta rute `/program/persetujuan`, batas & preset nominal Rupiah/persentase gaji (bps), label frekuensi siklus payroll, kode aksi audit (`PROGRAM_CONSENT_AUDIT_ACTIONS`), pemetaan badge status, formatter nilai kontribusi, serta microcopy Bahasa Indonesia baku (sapaan "Anda") selaras `wf16` & `mo16`.
- `schemas/program-consent-schema.ts`: Skema Zod v4 (`submitProgramConsentSchema`, `updateProgramConsentSchema`, `revokeProgramConsentSchema`, `toProgramConsentFieldErrors`) yang mewajibkan pilihan produk RDPU, nominal/persentase berkala valid per siklus payroll, versi ketentuan, serta ketiga checkbox persetujuan eksplisit bernilai `true` (`z.literal(true)`).
- `server/program-consent-service.ts` & `actions/program-consent-action.ts`: Layanan `server-only` dan 4 Server Actions terproteksi JWT (`loadProgramConsentWorkspaceAction`, `submitProgramConsentAction`, `updateProgramConsentAction`, `revokeProgramConsentAction`) untuk:
  - Memeriksa keaktifan akun, peran khusus `employee` (menolak `company_admin` agar admin tidak dapat menyetujui atas nama karyawan & menolak `individual`), status keanggotaan karyawan aktif pada perusahaan (`EmployeeProfile`), dan status aktif program perusahaan (AF-01, AF-02).
  - Menyimpan instruksi berkala + bukti persetujuan ke `investment_program_consents` beserta catatan audit trail atomik ke `audit_logs` (`userId`, `productId`, nominal/persentase, frekuensi, `termsVersion`, `consentedAt`, `ipAddress`, `userAgent`) dengan proteksi idempotensi (EF-04), anti-duplikasi consent aktif (AF-03), validasi minimum produk RDPU, dan deteksi perubahan versi ketentuan (AF-06).
  - Mengubah nominal/persentase, produk RDPU, atau frekuensi instruksi aktif secara atomik (menandai bukti lama `superseded` dan membuat catatan bukti baru `active` + audit log `investment.consent.updated`).
  - Menghentikan / mencabut persetujuan instruksi berkala secara eksplisit (`status: 'revoked'`, `revokedAt`, `revokeReason`, + audit log `investment.consent.revoked`).
- Komponen UI & Views berbasis `@/shared/components/ui` (`min-h-[48px]`, `.tabular-nums`, `lucide-react` stroke 2px):
  - `components/program-consent-status-screen.tsx`: Skeleton pemuatan, banner status/error, dan layar penuh AF-01 (sesi/akun), AF-02 (belum memenuhi syarat), EF-01 (dokumen belum tersedia), serta gagal muat.
  - `components/program-consent-form.tsx`: Alur 2 langkah (`Langkah 1 dari 2: Tinjau` -> `Langkah 2 dari 2: Konfirmasi`), pemilih produk RDPU & nominal/persentase payroll, kartu Risiko & Ketentuan (`Baca Selengkapnya`), 3 checkbox persetujuan eksplisit (default tidak tercentang), modal konfirmasi batal (AF-05), dan proteksi klik ganda (EF-04).
  - `components/program-consent-active-card.tsx`: Kartu ringkasan persetujuan & instruksi aktif dengan tombol **Ubah Kontribusi / Produk** dan **Hentikan / Cabut Persetujuan** beserta modal konfirmasi pencabutan eksplisit.
  - `components/program-consent-history-list.tsx`: Daftar riwayat persetujuan (`Aktif`, `Diperbarui`, `Dicabut`, `Kedaluwarsa`) dan log aktivitas audit persetujuan.
  - `views/program-consent-view.tsx`, `views/program-consent-loading.tsx`, dan ekspor barrel di `modules/investment/index.ts`.

**3. Rute Tipis, Sambungan dari PB-15, & Sinkronisasi Navigasi (`app/program/persetujuan/`, `modules/investment/`, `modules/dashboard/`, `modules/auth/`)**
- `app/program/persetujuan/page.tsx` & `app/program/persetujuan/loading.tsx`: Rute tipis `/program/persetujuan` berproteksi sesi JWT (`getCurrentSession()`, redirect ke `/login?reason=auth_required` jika tanpa sesi), mendukung query `?produk=<slug>` untuk memilih produk RDPU secara otomatis dari PB-15.
- `modules/investment/components/rdpu-product-detail-panel.tsx`, `modules/investment/views/rdpu-product-detail-view.tsx`, `modules/investment/views/rdpu-catalog-view.tsx`: Menambahkan kartu/tombol aksi **Lanjutkan ke Persetujuan Program** (`/program/persetujuan?produk=<slug>`) pada halaman detail produk dan modal pratinjau cepat PB-15 khusus untuk akun karyawan.
- `modules/investment/components/investment-shell.tsx`, `modules/dashboard/components/employee-dashboard-shell.tsx`, `modules/auth/components/profile-shell.tsx`: Menambahkan tautan menu navigasi **Program** (`/program/persetujuan`, ikon `FileCheck`) pada sidebar desktop dan bottom nav mobile khusus untuk akun karyawan.

### 3. Status Verifikasi
- `npm run db:seed:investment`: ✅ Sukses (`3 partner, 7 produk investasi, & ketentuan program v1.2 berhasil di-upsert`).
- `npx tsc --noEmit`: ✅ Lolos (exit code 0, tanpa error TypeScript).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 mengompilasi seluruh 26 rute dari PB-01 hingga PB-16, termasuk `/program/persetujuan`, `/produk`, dan `/produk/[slug]`, tanpa error kompilasi, lint, maupun tipe).
- Verifikasi data DB PB-16 (`verify-pb16-db.mjs`): ✅ Lolos (`activeTermVersions: ['1.2']`, `eligibleEmployeeRdpuCount: 4`).

---

## Sesi 11D (Tahap 11D): 2026-11-25 — Implementasi Informasi Produk Reksa Dana Pasar Uang / RDPU (PB-15)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan komponen bersama di @shared/.
> Kemudian baca seluruh dokumen PB15 di @product/investment/:
> us15-...md, uf15-...md, wf15-...md, dan mo15-...html.
>
> Tugas:
> - Buat skrip seed data dummy (atau auto-seed saat data kosong) untuk daftar produk Reksa Dana Pasar Uang (RDPU) dari partner berizin OJK lengkap dengan parameter imbal hasil historis, tingkat risiko, manajer investasi, bank kustodian, minimum investasi, dan ringkasan prospektus/risiko sesuai wf15.
> - Bangun modul modules/investment/ untuk PB15:
>   - Data fetcher & filter produk RDPU.
>   - Komponen katalog kartu produk, halaman/modal detail produk, serta bagian edukasi profil risiko dan disclaimer investasi sesuai wf15 dan mo15.
> - Buat rute tipis di app/ dengan proteksi sesi JWT untuk role karyawan dan customer individu yang memiliki akses layanan investasi.
> - Verifikasi tampilan responsif desktop & HP di lokal tanpa error, lalu catat ke project/prompt-log.md.
> - Tampilkan rencana struktur file dan data seed terlebih dahulu
>
> *(Dilanjutkan persetujuan eksekusi: "Lanjutkan")*

### 2. Perubahan yang Dilakukan

**1. Perluasan Skema Database (`db/schema.prisma`, Khusus Tabel PB-15 `investment_products`)**
- Menambahkan 5 kolom opsional (`nullable`, backward-compatible PB-16 & mendukung AF-06) pada model `InvestmentProduct` (`investment_products`): `investmentManager`, `historicalReturn1YrBps`, `historicalReturnPeriod`, `historicalReturnAsOf`, dan `prospectusSummary` tanpa mengubah tabel milik fitur lain.
- Menjalankan migrasi `npx prisma migrate dev --name add-investment-product-rdpu-details` (`db/migrations/20261125020955_add_investment_product_rdpu_details/migration.sql`) dan meng-generate Prisma Client v6.19.3.

**2. Skrip Seed & Auto-Seed Katalog RDPU (`db/seed-investment.mjs`, `modules/investment/server/rdpu-seed.ts`, `package.json`)**
- Membuat data seed idempoten untuk 3 partner (`PT Mitra Investasi Nusantara (APERD)` OJK `KEP-142/PM.21/2023`, `PT Cakrawala Aset Digital (APERD)` OJK `KEP-089/PM.21/2024`, dan `PT Mitra Katalog Pending` untuk guardrail AF-08) serta 7 produk investasi (4 RDPU aktif MVP mencakup skenario lengkap AC-1, parsial AF-06, stale/gagal AF-05, dan filter akses khusus karyawan; 2 produk non-RDPU `fixed_income`/`equity` untuk guardrail AF-07; 1 RDPU partner `pending` untuk guardrail AF-08).
- Mendukung auto-seed otomatis saat tabel kosong (`ensureRdpuCatalogSeeded()`) sekaligus CLI manual via `npm run db:seed:investment`.

**3. Modul Fitur Investasi PB-15 (`modules/investment/`)**
- `types/rdpu-catalog.ts`, `constants/rdpu-catalog.ts`, `schemas/rdpu-catalog-schema.ts`: Tipe domain PB-15, konstanta rute `/produk`, formatter WIB & basis points (`.tabular-nums`), konten edukasi profil risiko RDPU, microcopy Bahasa Indonesia baku (sapaan "Anda") selaras `wf15` & `mo15`, serta validasi Zod filter katalog & slug produk.
- `server/rdpu-catalog-service.ts` & `actions/rdpu-catalog-action.ts`: Layanan `server-only` dan Server Actions terproteksi JWT (`getRdpuCatalogBySession`, `getRdpuProductDetailBySession`, `loadRdpuCatalogAction`, `loadRdpuProductDetailAction`) dengan otorisasi ketat untuk `employee` dan `individual` (menolak `company_admin`, karyawan `rejected`/`inactive`, dan customer individu `restricted` dengan layar AF-02), filter cakupan MVP hanya RDPU (`category = 'rdpu'`, `isMvpEligible = true`, `status = 'active'`, partner `verified` & `isActive = true`), pencarian/filter partner/minimum investasi/pengurutan, serta penanganan AF-01..AF-08 dan EF-01..EF-02.
- Komponen UI & Views berbasis `@/shared/components/ui` (`min-h-[48px]`, `.tabular-nums`, `lucide-react` stroke 2px):
  - `components/investment-shell.tsx`: Tata letak Pola B (Sidebar Desktop 240px `#0B192C` + Header Mobile 64px & Bottom Nav 3 menu 48px).
  - `components/rdpu-status-banner.tsx`, `components/rdpu-filter-bar.tsx`, `components/rdpu-product-card.tsx`, `components/rdpu-product-detail-panel.tsx`, `components/rdpu-risk-education-section.tsx`, `components/rdpu-status-screen.tsx`.
  - `views/rdpu-catalog-view.tsx` (katalog, filter server-backed, modal Pratinjau Cepat, & edukasi risiko), `views/rdpu-product-detail-view.tsx`, `views/rdpu-catalog-loading.tsx`, dan `index.ts`.

**4. Rute Tipis & Sinkronisasi Navigasi (`app/produk/`, `modules/dashboard/`, `modules/auth/`)**
- `app/produk/page.tsx` & `app/produk/[slug]/page.tsx`: Rute tipis terproteksi sesi JWT (`getCurrentSession()`, HTTP `307` redirect ke `/login?reason=auth_required` jika tidak terautentikasi) yang mendelegasikan seluruh tampilan ke `modules/investment`.
- `modules/dashboard/components/employee-dashboard-shell.tsx`, `modules/auth/components/profile-shell.tsx`, `modules/auth/views/dashboard-preview.tsx`: Menambahkan tautan menu `Produk` (`/produk`, ikon `TrendingUp`) khusus untuk akun Karyawan & Customer Individu (disembunyikan dari Admin Perusahaan).

### 3. Status Verifikasi
- `npx prisma migrate dev --name add-investment-product-rdpu-details` & `npx prisma migrate status`: ✅ Sukses (`11 migrations found`, `Database schema is up to date!`, Prisma Client v6.19.3 ter-generate).
- `npm run db:seed:investment`: ✅ Sukses (`3 partner & 7 produk investasi berhasil di-upsert`).
- `npx tsc --noEmit`: ✅ Lolos (exit code 0).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 mengompilasi 25 rute termasuk `/produk` dan `/produk/[slug]` sebagai dynamic route tanpa galat).
- Uji HTTP End-to-End dengan sesi JWT (`verify-pb15.mjs`): ✅ Lolos (`ALL_PB15_HTTP_E2E_VERIFICATION_TESTS_PASSED`) — memverifikasi AF-01 tanpa sesi/token palsu (`307` ke `/login?reason=auth_required`), AF-02 penolakan `company_admin`/`employee inactive`/`individual restricted` tanpa kebocoran katalog, AC-1..AC-4 untuk `employee` & `individual`, filter query string, AF-04 produk tidak tersedia/non-MVP/partner pending, AF-05 status `Belum Diperbarui` + timestamp terakhir, AF-06 fallback `"Tidak tersedia"`, AF-07 pengecualian non-RDPU, dan AF-08 banner sumber belum terverifikasi.
- Uji Responsif Browser Headless Desktop & HP (`verify-pb15-responsive.mjs`, Microsoft Edge headless CDP): ✅ Lolos (`ALL_RESPONSIVE_CHECKS_PASSED`) — Desktop `1280×800` (`/produk`, modal Pratinjau Cepat, `/produk/rdpu-kas-likuid-nusantara`) dan Mobile `390×844` (`/produk` & `/produk/rdpu-kas-likuid-nusantara`) terverifikasi `innerWidth` presisi (`1280` & `390`), `overflowX: false`, sidebar desktop & bottom nav mobile tampil tepat sesuai breakpoint, seluruh kontrol interaktif utama `>= 48px`, dan `0` console/page error.

---

## Sesi 11C (Tahap 11C): 2026-11-25 — Implementasi Koneksi HRIS/Payroll Mode Sandbox (PB-14)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan struktur eksisting di @modules/program/.
> Kemudian baca seluruh dokumen PB14 di @product/program/:
> us14-...md, uf14-...md, wf14-...md, dan mo14-...html.
>
> Tugas:
> Implementasikan fitur PB14 (Koneksi HRIS/Payroll Mode Sandbox) di modules/program/:
> - Skema validasi Zod untuk konfigurasi konektor HRIS/payroll (provider HRIS, API endpoint/token simulasi, jadwal siklus payroll).
> - Server Actions untuk: menyimpan konfigurasi koneksi sandbox, menjalankan simulasi test connection & sinkronisasi data karyawan dummy, serta memutuskan koneksi.
> - Terapkan guardrail eksplisit bahwa sistem berjalan 100% dalam Mode Sandbox tanpa pemotongan gaji maupun transaksi finansial nyata, lengkap dengan pencatatan log aktivitas sinkronisasi.
> - Bangun tampilan antarmuka sesuai wf14 dan mo14 (termasuk indikator badge Mode Sandbox yang jelas, status koneksi, dan riwayat sinkronisasi simulasi) menggunakan gaya dari shared/.
> - Hubungkan ke rute tipis di app/ dengan validasi sesi JWT khusus admin perusahaan atau petugas integrasi berwenang.
> - Jalankan pengecekan TypeScript, uji skenario koneksi berhasil & gagal di lokal, lalu perbarui project/prompt-log.md.
> - Tampilkan rencana implementasi terlebih dahulu sebelum menulis kode
>
> *(Dilanjutkan persetujuan eksekusi: "Sesuai")*

### 2. Perubahan yang Dilakukan

**1. Perluasan Skema Database (`db/schema.prisma`, Khusus Tabel PB-14)**
- Menambahkan kolom `payrollCycleSchedule String @default("monthly_25")` pada model `HrisPayrollIntegration` (`hris_payroll_integrations`) untuk menyimpan jadwal siklus payroll simulasi (`monthly_25 | monthly_end | biweekly | manual_sandbox`) tanpa mengubah tabel milik fitur lain.
- Menjalankan migrasi `npx prisma migrate dev --name add-hris-payroll-cycle-schedule` (`db/migrations/20261125015233_add_hris_payroll_cycle_schedule/migration.sql`) dan meng-generate Prisma Client v6.19.3.

**2. Modul Fitur Program PB-14 (`modules/program/`)**
- `types/hris-integration.ts`: Definisi tipe domain PB-14 (`HrisSandboxEnvironment`, `HrisIntegrationStatus`, `HrisAuthMethod`, `HrisPayrollCycleSchedule`, `HrisSyncRunType`, `HrisSyncRunStatus`, `HrisSandboxApprovalStatus`, `HrisIntegrationItem`, `HrisSyncRunItem`, `HrisIntegrationWorkspaceData`, `HrisIntegrationInitialState`, serta 5 kontrak hasil Server Action).
- `constants/hris-integration.ts`: Konstanta rute `/integrasi`, opsi penyedia HRIS sandbox (`VendorHR`, `PayrollPro`, `HRCloud`, `Talenta Sandbox`, `Gadjian Sandbox`), metode autentikasi, opsi jadwal siklus payroll simulasi, kode aksi audit PB-25 (`HRIS_AUDIT_ACTIONS`), pemetaan badge status koneksi & riwayat, serta seluruh microcopy Bahasa Indonesia baku selaras `wf14` & `mo14`.
- `schemas/hris-integration-schema.ts`: Skema validasi Zod (`hrisIntegrationQuerySchema`, `saveHrisIntegrationSchema`, `retestHrisConnectionSchema`, `runHrisSandboxSyncSchema`, `disconnectHrisIntegrationSchema`) dengan validasi ketat HTTPS khusus sandbox (`validateSandboxEndpointUrl`), penolakan endpoint/host private & produksi serta token produksi `live_*`/`prod_*` (AF-05), penguncian `environment: z.literal('sandbox')`, dan pemeta error kolom (`toHrisIntegrationFieldErrors`).
- `server/hris-sandbox-vault.ts`: Adapter Secret Vault terisolasi (`AES-256-GCM`) yang hanya menyimpan `credentialSecretRef` (`vault://sandbox/hris/...`) + `credentialMaskedHint` (`••••XXXX`) di database (bukan plaintext secret), mendukung rotasi & pencabutan secret serta simulasi kegagalan vault (AF-07).
- `server/hris-sandbox-connector.ts`: Konektor simulasi HRIS/Payroll **100% Mode Sandbox** dengan guardrail eksplisit tanpa pemotongan gaji/transaksi finansial nyata (`isSimulatedData: true`, `payrollDeductionAmountIdr: 0`), sanitasi ringkasan agar secret tidak pernah bocor, simulasi uji koneksi berhasil & gagal (`ERR-AUTH`, `ERR-TIMEOUT`, `ERR-DISCONNECTED`, `ERR-SERVICE`), sinkronisasi data karyawan dummy sintetis, serta penolakan/karantina data non-uji (`rejected_non_sandbox_data`, AF-10).
- `server/hris-integration-auth.ts`: Resolusi otorisasi berbasis sesi JWT terautentikasi untuk **Admin Perusahaan aktif** (via `queryCompanyAdminAuthorization` PB-12) maupun **Petugas Integrasi berwenang** (`company_integration_accesses` dengan scope `hris_sandbox_manage` / `hris_sandbox_view`), serta penolakan non-berwenang (AF-02) dan akses lintas perusahaan (EF-02).
- `server/hris-integration-service.ts`: Layanan `server-only` (`getHrisIntegrationsBySession`, `saveAndTestHrisIntegrationBySession`, `retestHrisConnectionBySession`, `runHrisSandboxSyncBySession`, `disconnectHrisIntegrationBySession`) yang menegakkan pemeriksaan persetujuan sandbox perusahaan (`hrisSandboxApprovalStatus === 'approved'`, AF-03), menyimpan riwayat ke `hris_payroll_sync_runs` dan jejak audit PB-25 ke `audit_logs` secara atomik, serta mencabut secret vault saat koneksi diputus (AF-09).
- `actions/hris-integration-action.ts`: 5 Server Actions Next.js (`loadHrisIntegrationsAction`, `saveAndTestHrisIntegrationAction`, `retestHrisConnectionAction`, `runHrisSandboxSyncAction`, `disconnectHrisIntegrationAction`) dengan verifikasi `getCurrentSession()`, metadata IP/User-Agent, dan `revalidatePath('/integrasi')`.
- Komponen UI & View berbasis `@/shared/components/ui` (`Card`, `Button`, `Input`, `Badge`, `Modal`, `min-h-[48px]`, `.tabular-nums`, `lucide-react` stroke 2px):
  - `components/hris-connection-list-card.tsx`, `components/hris-connection-detail-panel.tsx`, `components/hris-integration-form.tsx`, `components/hris-disconnect-modal.tsx`, `components/hris-status-screen.tsx`.
  - `views/hris-integration-view.tsx`, `views/hris-integration-loading.tsx`, dan `index.ts`.

**3. Thin Routes & Sinkronisasi Navigasi Pola B (`app/integrasi/`, `modules/dashboard/`, `modules/auth/`)**
- `app/integrasi/page.tsx`: Rute tipis utama PB-14 (`/integrasi`) dengan verifikasi sesi JWT (`getCurrentSession()`), mendukung admin perusahaan & petugas integrasi berwenang, memeriksa `?companyId`/`?orgId` (EF-02), dan mendelegasikan tampilan ke `<HrisIntegrationView />`.
- `app/integrasi/[companyId]/page.tsx`: Rute tipis pelindung akses lintas perusahaan berbasis path (EF-02).
- `modules/dashboard/components/company-dashboard-shell.tsx` & `modules/auth/components/profile-shell.tsx`: Menambahkan menu navigasi `Integrasi` (`/integrasi`, ikon `Plug`) pada sidebar desktop dan navigasi bawah mobile.

### 3. Status Verifikasi
- `npx prisma migrate dev --name add-hris-payroll-cycle-schedule` & `npx prisma migrate status`: ✅ Sukses (`10 migrations found`, `Database schema is up to date!`, Prisma Client v6.19.3 ter-generate).
- `npx tsc --noEmit`: ✅ Lolos (exit code 0).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 mengompilasi seluruh 23 rute termasuk `/integrasi` dan `/integrasi/[companyId]` sebagai dynamic route tanpa galat).
- Uji unit/integrasi Zod & layanan PB-14 (`verify-pb14-logic.mjs`): ✅ Lolos (`ALL_PB14_SERVICE_AND_ZOD_TESTS_PASSED`) — mencakup validasi Zod AF-04/AF-05 (penolakan non-HTTPS, endpoint/token produksi, non-sandbox env), AF-02/EF-02, AF-03 belum disetujui sandbox, AF-07 gagal vault, EF-01 gangguan layanan, AC-1 koneksi berhasil + secret terenkripsi di vault tanpa plaintext di DB/log, AC-2/AF-06 uji gagal (`ERR-AUTH`), AC-3 sinkronisasi data karyawan dummy (`isSimulatedData: true`, 120 diterima), AF-08 timeout, AF-10 penolakan data non-uji (`rejected_non_sandbox_data`), otorisasi petugas integrasi (`hris_sandbox_view` vs `hris_sandbox_manage`), dan AC-4/AF-09 pemutusan koneksi + pencabutan vault secret.
- Uji HTTP End-to-End dengan sesi JWT terhadap `next start` (`verify-pb14-e2e.mjs`): ✅ Lolos (`ALL_PB14_HTTP_E2E_VERIFICATION_TESTS_PASSED`) — memverifikasi AF-01 tanpa sesi/token palsu (`307` ke `/login?reason=auth_required`), AF-02 non-berwenang (`Akses Ditolak`), AC-1/UI admin approved (badge `Mode Sandbox`, banner guardrail, status `Terhubung`, riwayat `120 diterima, 0 ditolak`, hint `••••8899`, tanpa kebocoran `credentialSecretRef` maupun perusahaan lain), akses petugas integrasi eksplisit (`CompanyIntegrationAccess`), AF-03 perusahaan pending, EF-02 akses lintas perusahaan via query & path, serta pembersihan data uji otomatis.

---

## Sesi 11B (Tahap 11B): 2026-11-25 — Implementasi Undangan & Pengelolaan Peserta Karyawan (PB-13)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan referensi pola kode di @modules/dashboard/.
> Kemudian baca seluruh dokumen PB13 di @product/program/:
> us13-...md, uf13-...md, wf13-...md, dan mo13-...html.
>
> Tugas:
> Buat modul modules/program/ untuk fitur PB13 (Undangan dan Pengelolaan Peserta Karyawan) yang mencakup:
> - Skema validasi Zod untuk input undangan karyawan (email, nama, NIK/ID karyawan, divisi/jabatan sesuai spesifikasi uf13/wf13).
> - Server Actions untuk: membuat undangan baru (mencegah duplikasi email aktif dalam satu organisasi), mengambil daftar peserta & status undangannya (misal: Pending, Terdaftar, Aktif, Dibatalkan), mengirim ulang undangan, serta mencabut/menonaktifkan peserta.
> - Komponen UI sesuai wireframe wf13 dan mockup mo13 menggunakan komponen dasar dari shared/.
> - Buat rute halaman tipis di app/ (sesuai rute pada uf13) dengan proteksi sesi JWT agar hanya admin perusahaan yang berwenang yang dapat mengaksesnya.
> - Pastikan tidak ada error TypeScript (npx tsc --noEmit), uji alur tambah & kelola status undangan di lokal, lalu catat ringkasan sesi ke project/prompt-log.md.
> - Tampilkan rencana struktur file terlebih dahulu sebelum menulis kode
>
> *(Dilanjutkan persetujuan eksekusi: "Ya")*

### 2. Perubahan yang Dilakukan

**1. Perluasan Skema Database (`db/schema.prisma`, Backward-Compatible PB-06)**
- Menambahkan 5 kolom opsional (`nullable`) pada model `CompanyInvitation` (`company_invitations`): `inviteeEmail`, `inviteeName`, `employeeNumber`, `department`, `jobPosition`, serta indeks `@@index([companyId, inviteeEmail, status])` untuk mendukung undangan karyawan spesifik dan pencegahan duplikasi email aktif per organisasi tanpa merusak PB-06 maupun data eksisting.
- Menjalankan migrasi `npx prisma migrate dev --name add-employee-invitation-target-fields` (`db/migrations/20261125012954_add_employee_invitation_target_fields/migration.sql`) dan meng-generate Prisma Client v6.19.3.
- Daftar peserta tetap membaca dari `employee_profiles` (disinkronkan dengan `employee_registration_details`) tanpa membuat tabel keanggotaan kedua.

**2. Modul Fitur Program PB-13 (`modules/program/`)**
- `types/participant-management.ts`: Definisi tipe domain `InvitationEffectiveStatus`, `InvitationDeliveryStatus`, `ParticipantMembershipStatus`, `EmployeeInvitationItem`, `CompanyParticipantItem`, `ParticipantSummaryMetrics`, `ParticipantManagementData`, `ParticipantManagementInitialState`, dan 5 kontrak hasil Server Action.
- `constants/participant-management.ts`: Konstanta rute `/peserta`, opsi masa berlaku (`7, 14, 30, 60, 90` hari), batas penggunaan, pemetaan lencana status, kode aksi audit PB-25 (`PROGRAM_AUDIT_ACTIONS`), pemformat tanggal WIB deterministik `formatShortIdDate()`, serta seluruh microcopy Bahasa Indonesia baku selaras `wf13` & `mo13`.
- `schemas/participant-management-schema.ts`: Skema validasi Zod (`participantQuerySchema`, `createEmployeeInvitationSchema`, `resendEmployeeInvitationSchema`, `revokeEmployeeInvitationSchema`, `deactivateParticipantSchema`) dan pemeta error per kolom `toCreateInvitationFieldErrors()`.
- `server/employee-invitation-delivery.ts`: Adapter pengiriman undangan karyawan terisolasi untuk penanganan jujur status `sent`/`failed` (AF-03).
- `server/participant-management-service.ts`: Layanan `server-only` menggunakan otorisasi terpusat PB-12 (`queryCompanyAdminAuthorization` + `ensureExplicitCompanyAdminRecord`):
  - `getParticipantManagementBySession()`: Mengambil ringkasan, daftar undangan, dan daftar peserta operasional minimum tanpa pernah mengakses saldo/portofolio/nominal investasi karyawan (AC-4), serta mendeteksi data peserta parsial (EF-03).
  - `createEmployeeInvitationBySession()`: Membuat kode undangan acak `ORCA-XXXX-XXXX`, menyimpan hanya hash SHA-256 (identik dengan PB-06) + `codeSnippet`, mencegah duplikasi email aktif (baik undangan aktif yang belum kedaluwarsa maupun peserta aktif/menunggu di organisasi yang sama), menangani gagal kirim AF-03, dan mencatat `AuditLog`.
  - `resendEmployeeInvitationBySession()`: Merotasi kode undangan aman, mengirim ulang notifikasi (AF-03), dan mencatat `AuditLog`.
  - `revokeEmployeeInvitationBySession()`: Mengubah status undangan menjadi `revoked` + `revokedAt`/`revokedByUserId`/`revokeReason` + `AuditLog` secara atomik (AF-04).
  - `deactivateParticipantBySession()`: Menonaktifkan peserta (`membershipStatus: 'inactive'`) secara atomik pada `employee_profiles` & `employee_registration_details` + `AuditLog`.
- `actions/participant-management-action.ts`: 5 Server Actions Next.js (`loadParticipantManagementAction`, `createEmployeeInvitationAction`, `resendEmployeeInvitationAction`, `revokeEmployeeInvitationAction`, `deactivateParticipantAction`) dengan verifikasi `getCurrentSession()`, metadata IP/User-Agent, dan `revalidatePath('/peserta')` + `revalidatePath('/dashboard/perusahaan')`.
- Komponen UI berbasis `@/shared/components/ui` (`Card`, `Button`, `Input`, `Badge`, `Modal`, `min-h-[48px]`, `.tabular-nums`, `lucide-react` stroke 2px):
  - `components/participant-summary-card.tsx`, `components/invitation-list-card.tsx`, `components/create-invitation-form.tsx`, `components/participant-list-card.tsx`, `components/invitation-code-modal.tsx`, `components/participant-confirm-modals.tsx`, `components/participant-status-screen.tsx`.
- `views/participant-management-view.tsx`, `views/participant-management-loading.tsx`, dan `index.ts`: Orkestrator client state PB-13 (Tab Undangan & Peserta, pemilih organisasi >1, banner status, dialog kode sekali tampil, modal konfirmasi cabut & nonaktifkan, serta barrel export client-safe).

**3. Thin Routes & Sinkronisasi Navigasi Pola B (`app/peserta/`, `modules/dashboard/`, `modules/auth/`)**
- `app/peserta/page.tsx`: Rute tipis utama PB-13 terproteksi sesi JWT (`getCurrentSession()`), khusus `company_admin`, memeriksa `?companyId`/`?orgId` (EF-02), dan mendelegasikan tampilan ke `<ParticipantManagementView />`.
- `app/peserta/[companyId]/page.tsx`: Rute tipis pelindung akses lintas organisasi berbasis path (EF-02) tanpa kebocoran data target.
- `modules/dashboard/components/company-dashboard-shell.tsx` & `modules/auth/components/profile-shell.tsx`: Menambahkan menu navigasi `Peserta` (`/peserta`, ikon `Users`) pada sidebar desktop dan navigasi bawah mobile khusus peran `company_admin`.

### 3. Status Verifikasi
- `npx prisma migrate dev --name add-employee-invitation-target-fields`: ✅ Sukses (migrasi `20261125012954_add_employee_invitation_target_fields` diterapkan & Prisma Client v6.19.3 ter-generate).
- `npx prisma migrate status`: ✅ Lolos (`9 migrations found`, `Database schema is up to date!`).
- `npx tsc --noEmit`: ✅ Lolos (exit code 0).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 mengompilasi 21 rute termasuk `/peserta` dan `/peserta/[companyId]` sebagai dynamic route).
- Uji unit skema Zod & layanan PB-13 (`verify-pb13-logic.ts`): ✅ Lolos (`ALL_PB13_SERVICE_AND_ZOD_TESTS_PASSED`) — memverifikasi validasi kosong/angka/email/nama, pembuatan undangan & hash SHA-256 kompatibel PB-06, pencegahan duplikasi email aktif (undangan aktif & peserta aktif), skenario AF-03 gagal kirim & kirim ulang dengan rotasi kode, pencabutan undangan (termasuk izin mengundang ulang email setelah undangan dicabut), serta penonaktifan peserta.
- Uji HTTP End-to-End dengan sesi JWT terhadap `next start` (`verify-pb13.mjs`): ✅ Lolos (`ALL_PB13_VERIFICATION_TESTS_PASSED`) — memverifikasi AF-01 (tanpa sesi → HTTP `307` ke `/login?reason=auth_required`), AF-02 (non-admin `employee` → layar `Akses Ditolak` tanpa kebocoran data), AC-1/AC-4 (admin melihat organisasinya & kode tersamar `ORCA-****-...` tanpa kebocoran organisasi lain), EF-02 (`?companyId=<OrgB>` & `/peserta/<OrgB>` → layar `Akses Ditolak` lintas organisasi), dan pembersihan data uji otomatis.

---

## Sesi 11 (Tahap 11A): 2026-11-25 — Skema Database & Migrasi Modul Program & Investasi (PB-13 s.d. PB-16)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @product/general/tech-stack.md, dan @db/schema.prisma.
> Kemudian baca seluruh User Story dan User Flow untuk PB13 sampai PB16 di:
> - @product/program/us13-undangan-pengelolaan-peserta-karyawan.md & uf13
> - @product/program/us14-koneksi-hris-payroll-sandbox.md & uf14
> - @product/investment/us15-informasi-produk-rdpu.md & uf15
> - @product/investment/us16-persetujuan-eksplisit-program-investasi.md & uf16
>
> Tugas tahap ini (fokus database saja, belum menulis kode UI/backend):
> Analisis kebutuhan data dari seluruh dokumen us dan uf tersebut, lalu normalisasikan ke dalam satu db/schema.prisma tanpa merusak tabel dan data yang sudah ada pada modul auth dan dashboard.
> Tampilkan rencana perubahan db/schema.prisma dan daftar tabel/enum baru terlebih dahulu untuk saya tinjau. Setelah saya setujui, jalankan npx prisma migrate dev --name add-program-and-investment dan npx prisma generate.
>
> *(Dilanjutkan persetujuan eksekusi: "Jalankan")*

### 2. Perubahan yang Dilakukan

**1. Penambahan 7 Model Baru di `db/schema.prisma` (SQLite Prisma 6 — Enum Logis String Terdokumentasi)**
- **PB-14 (Program — Integrasi HRIS/Payroll Sandbox):**
  - `CompanyIntegrationAccess` (`company_integration_accesses`): otorisasi eksplisit petugas integrasi non-admin (`companyId`, `userId`, `permissionScope`, `status`, `grantedByUserId`, `revokedByUserId`, unik `[companyId, userId]`) terpisah dari `company_admins`.
  - `HrisPayrollIntegration` (`hris_payroll_integrations`): konfigurasi koneksi HRIS/Payroll khusus mode `sandbox` (`companyId`, `name`, `providerName`, `environment`, `endpointUrl`, `authMethod`, `credentialSecretRef` tanpa plaintext secret, `credentialMaskedHint`, `status`, `lastTestedAt`, `lastSyncAt`, `lastErrorCode`, `lastErrorSummary`, `createdByUserId`, `updatedByUserId`, unik `[companyId, name]`).
  - `HrisPayrollSyncRun` (`hris_payroll_sync_runs`): riwayat uji koneksi (`connection_test`) dan sinkronisasi data simulasi (`sandbox_sync`) (`integrationId`, `companyId`, `triggeredByUserId`, `runType`, `environment`, `status`, `isSimulatedData`, `recordsReceived`, `recordsAccepted`, `recordsRejected`, `safeErrorCode`, `sanitizedSummary`, `startedAt`, `completedAt`).
- **PB-15 (Investment — Katalog Produk RDPU):**
  - `InvestmentPartner` (`investment_partners`): master mitra investasi berizin (`code` unik, `name`, `licenseAuthority`, `licenseNumber`, `verificationStatus`, `isActive`, `verifiedAt`).
  - `InvestmentProduct` (`investment_products`): katalog produk investasi dengan filter cakupan MVP RDPU (`partnerId`, `productCode` unik, `slug` unik, `name`, `category`, `isMvpEligible`, `status`, `summary`, `riskLevel`, `riskDisclosure`, `managementFeeText`, `managementFeeBps`, `otherFeeText`, `minimumInvestmentIdr`, `custodianBank`, `prospectusUrl`, `sourceSyncStatus`, `sourceUpdatedAt`, `lastSyncAttemptAt`, `lastSyncErrorCode`, `availableForEmployee`, `availableForIndividual`).
- **PB-16 (Investment — Persetujuan Eksplisit Program Investasi):**
  - `InvestmentProgramTerm` (`investment_program_terms`): master versi ketentuan program investasi payroll (`companyId?`, `productId?`, `version`, `title`, `summaryText`, `fullContent`, `riskDisclosureText`, `payrollProcessorName`, `investmentProcessorName`, `defaultContributionType`, `defaultAmountIdr`, `defaultPercentageBps`, `defaultFrequency`, `status`, `effectiveFrom`, `effectiveUntil`).
  - `InvestmentProgramConsent` (`investment_program_consents`): log bukti persetujuan eksplisit investasi berkala oleh karyawan (`userId`, `employeeProfileId`, `companyId`, `productId`, `programTermId`, `status`, `termsVersion`, `idempotencyKey` unik untuk EF-04, `contributionType`, `contributionAmountIdr`, `contributionPercentageBps`, `frequency`, snapshot immutabel `productNameSnapshot`/`payrollProcessorSnapshot`/`investmentProcessorSnapshot`/`choiceSummaryJson`, `explicitAffirmation`, `consentedAt`, `expiresAt`, `revokedAt`, `revokeReason`, `ipAddress`, `userAgent`).

**2. Perluasan Tabel Eksisting (*Backward-Compatible*, Tanpa Menghapus/Mengubah Kolom Lama)**
- `Company` (`companies`): menambahkan `hrisSandboxApprovalStatus` (`@default("pending")`), `hrisSandboxApprovedAt`, indeks `[hrisSandboxApprovalStatus]`, dan relasi balik ke tabel PB-14/PB-16.
- `CompanyInvitation` (`company_invitations`): menambahkan `createdByUserId`, `deliveryStatus` (`@default("not_sent")`), `deliveryError`, `lastSentAt`, `revokedAt`, `revokedByUserId`, `revokeReason`, indeks `[companyId, status]` & `[expiresAt]`, serta relasi balik `employeeProfiles` untuk kebutuhan PB-13 tanpa mematahkan PB-06.
- `EmployeeProfile` (`employee_profiles`): menambahkan kolom opsional `invitationId` (FK ke `company_invitations`, `onDelete: SetNull`), indeks `[invitationId]`, serta relasi balik `investmentProgramConsents` tanpa membuat tabel keanggotaan kedua.
- `User` (`users`): menambahkan relasi balik virtual Prisma (tanpa perubahan kolom SQL).

**3. Migrasi Prisma**
- Menerapkan migrasi `db/migrations/20261125012326_add_program_and_investment/migration.sql` dan meng-generate Prisma Client v6.19.3.

### 3. Status Verifikasi
- `npx prisma migrate dev --name add-program-and-investment`: ✅ Sukses (migrasi `20261125012326_add_program_and_investment` diterapkan ke SQLite `dev.db`).
- `npx prisma generate`: ✅ Sukses (Prisma Client v6.19.3 ter-generate).
- `npx prisma migrate status`: ✅ Lolos (`8 migrations found`, `Database schema is up to date!`).
- `npm run type-check`: ✅ Lolos (`tsc --noEmit` exit code 0, seluruh modul `auth` & `dashboard` tetap kompatibel).
- Uji integrasi skema & relasi database (`verify-pb13-pb16-schema.mjs`): ✅ Lolos (`ALL_PB13_TO_PB16_SCHEMA_RELATION_TESTS_PASSED`) — memverifikasi relasi FK lintas `User`, `Company`, `CompanyInvitation`, `EmployeeProfile`, `CompanyIntegrationAccess`, `HrisPayrollIntegration`, `HrisPayrollSyncRun`, `InvestmentPartner`, `InvestmentProduct`, `InvestmentProgramTerm`, `InvestmentProgramConsent`, constraint unik `idempotencyKey` (`P2002`), dan pembersihan data uji otomatis.

---

## Sesi 10B (Tahap 10B): 2026-11-23 — Antarmuka Pengelolaan Organisasi & Manajemen Admin Perusahaan (PB-12)

### 1. Perintah Pengguna
> Baca @AGENTS.md, logika server action organisasi yang sudah dibuat di modules/dashboard/, serta @product/dashboard/wf12-pengelolaan-organisasi-admin-perusahaan.md dan @product/dashboard/mo12-pengelolaan-organisasi-dan-admin-perusahaan.html.
>
> Bangun antarmuka pengelolaan profil organisasi dan manajemen admin perusahaan di modules/dashboard/, hubungkan ke rute di app/ dan server action yang sudah tersedia, uji skenario tambah/hapus admin, lalu catat ke project/prompt-log.md

### 2. Perubahan yang Dilakukan

**1. Sinkronisasi Navigasi Pola B (`modules/dashboard/` & `modules/auth/`)**
- `modules/dashboard/components/company-dashboard-shell.tsx`: Menambahkan prop `activeNav?: 'dashboard' | 'organization'` dan tautan menu `Organisasi` (`/organisasi`, ikon `Building2` stroke 2px, `min-h-[48px]`) pada sidebar desktop `240px` (`#0B192C`) serta bottom navigation mobile 3-kolom (`Dashboard`, `Organisasi`, `Profil`) sesuai `wf12` & `mo12`.
- `modules/auth/components/profile-shell.tsx`: Menambahkan tautan `Organisasi` (`/organisasi`) khusus untuk peran `company_admin` agar navigasi lintas halaman (`Dashboard` ↔ `Organisasi` ↔ `Profil Saya`) konsisten.

**2. Komponen & View PB-12 (`modules/dashboard/`)**
- `types/organization-management.ts` & `server/organization-management-service.ts`: Menambahkan tipe `OrganizationSettingsInitialState`, `InvitationInspectResult`, serta fungsi server `inspectCompanyAdminInvitationByToken()` untuk pemeriksaan token & kedaluwarsa undangan (EF-03) pada SSR tanpa mengonsumsi token.
- `components/organization-profile-card.tsx`: Kartu `Profil Organisasi` (mode lihat) dengan 2 field terkunci berikon `Lock` (`Nama Legal Perusahaan`, `Nomor Registrasi`), 3 field editable (`Alamat Badan Usaha`, `Email Kontak`, `Nomor Telepon`), serta tombol `Ubah Profil` (`min-h-[48px]`).
- `components/organization-profile-edit-form.tsx`: Formulir `Ubah Profil Organisasi` dengan validasi inline (`AF-04`), area sentuh minimum `48px`, fokus ring `#48CFCB`, 2 field terkunci `aria-readonly="true"`, serta tombol `Batal` & `Simpan Perubahan` (`Menyimpan...`).
- `components/organization-admin-list-card.tsx`: Kartu `Admin Perusahaan` menampilkan daftar admin aktif (penanda `(Anda)`, peran, pil `Aktif`, tombol `Cabut Akses` `min-h-[48px]` jika diizinkan oleh *last-active-admin guard* & hirarki `primary_admin`), daftar undangan admin (`Menunggu`, `Gagal Terkirim` + `Kirim Ulang` EF-02, `Kedaluwarsa` + `Kirim Ulang` EF-03, `Batalkan`), empty state dashed bila belum ada admin lain, tombol `Undang Admin`, serta riwayat akses yang dicabut (`Dicabut`).
- `components/organization-invite-admin-form.tsx`: Formulir `Undang Admin Perusahaan` (`Nama Calon Admin *`, `Email Calon Admin *`, pemilih peran khusus `Admin Utama`, callout masa berlaku `Clock`, tombol `Batal` & `Kirim Undangan` / `Mengirim Undangan...`).
- `components/organization-revoke-admin-modal.tsx`: Dialog modal konfirmasi destruktif `OrganizationRevokeAdminModal` (pencabutan kewenangan admin dengan alasan opsional) dan `OrganizationRevokeInvitationModal` (pembatalan undangan admin) berbasis `@/shared/components/ui/modal`.
- `components/organization-status-screen.tsx`: `OrganizationLoadingSkeleton` (`Memuat data organisasi...`) dan layar status penuh untuk AF-01 (`Sesi Berakhir`), AF-02 (`Akses Ditolak` non-admin), AF-03 (`Akses Ditolak` lintas organisasi), EF-03 (`Undangan Kedaluwarsa`), undangan tidak tersedia, dan EF-01 (`Coba Lagi`).
- `views/organization-settings-view.tsx`, `views/organization-invitation-accept-view.tsx`, `views/organization-settings-loading.tsx`, dan `index.ts`: Orkestrator client state PB-12 yang terhubung ke seluruh Server Actions (`loadOrganizationSettingsAction`, `updateOrganizationProfileAction`, `inviteCompanyAdminAction`, `resendCompanyAdminInvitationAction`, `revokeCompanyAdminInvitationAction`, `acceptCompanyAdminInvitationAction`, `revokeCompanyAdminAction`), pemilih organisasi bila admin memiliki >1 organisasi, banner status (`success`/`error`/`warning`/`info` + tombol `Coba Lagi`), dan barrel export client-safe.

**3. Thin Routes (`app/organisasi/`)**
- `app/organisasi/page.tsx`: Rute tipis utama PB-12 dengan validasi sesi JWT (`getCurrentSession()`), pembatasan khusus peran `company_admin` (AF-02), pemeriksaan query `?companyId`/`?orgId` (AF-03), dan delegasi penuh ke `<OrganizationSettingsView />`.
- `app/organisasi/[companyId]/page.tsx`: Rute tipis pelindung akses lintas organisasi berbasis path (AF-03) tanpa pernah membocorkan data organisasi lain.
- `app/organisasi/undangan/[token]/page.tsx`: Rute tipis penerimaan undangan admin berbatas masa berlaku (EF-03) yang mendelegasikan tampilan ke `<OrganizationInvitationAcceptView />`.

### 3. Status Verifikasi
- `npm run type-check`: ✅ Lolos (`tsc --noEmit` exit code 0).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 berhasil mengompilasi seluruh 19 rute termasuk `/organisasi`, `/organisasi/[companyId]`, dan `/organisasi/undangan/[token]` sebagai dynamic route).
- Uji HTTP End-to-End Skenario Tambah & Cabut Admin (`run-pb12-e2e.mjs` / `verify-pb12-e2e.mjs` terhadap `next start`): ✅ Seluruh 7 skenario lolos (`ALL_PB12_UI_ADD_REVOKE_ADMIN_E2E_TESTS_PASSED`):
  - **AF-01**: Tanpa sesi → HTTP `307` redirect ke `/login?reason=auth_required`.
  - **AF-02**: Pengguna non-admin (`employee`) → HTTP `200 OK` layar `Akses Ditolak` tanpa membocorkan data organisasi.
  - **AC-1 & Empty State**: Admin utama membuka `/organisasi` → menampilkan profil organisasinya saja, empty state belum ada admin lain, tanpa tombol `Cabut Akses` karena hanya 1 admin aktif, tanpa kebocoran organisasi lain.
  - **AF-03**: Akses lintas organisasi via `?companyId=<OrgB>` & `/organisasi/<OrgB>` → layar `Akses Ditolak` lintas organisasi tanpa kebocoran data target.
  - **Tambah Admin (AC-3, EF-02, EF-03, & Penerimaan Undangan)**: Undangan kedaluwarsa di `/organisasi/undangan/<token>` menampilkan layar `Undangan Kedaluwarsa`; undangan gagal kirim menampilkan badge `Gagal Terkirim` + tombol `Kirim Ulang`; undangan valid menampilkan tombol `Terima Undangan Admin`, dan setelah diterima, Admin 2 aktif (`2 admin aktif`) dan langsung dapat mengakses `/organisasi` serta `/dashboard/perusahaan` milik Organisasi A.
  - **Hapus / Cabut Admin (`revokeCompanyAdmin`)**: Setelah Admin 1 mencabut akses Admin 2, Admin 2 langsung ditolak (`Akses Ditolak`) di `/organisasi` maupun `/dashboard/perusahaan`, sementara `/organisasi` Admin 1 kembali ke `1 admin aktif` (tombol `Cabut Akses` tersembunyi oleh *last-active-admin guard*) dan menampilkan Admin 2 di `Riwayat Akses Dicabut` (`Dicabut`).
  - Seluruh data uji dibersihkan otomatis dari SQLite.

---

## Sesi 10A (Tahap 10A): 2026-11-23 — Skema Database, Validasi Zod, dan Server Actions Pengelolaan Organisasi & Admin Perusahaan (PB-12)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, serta spesifikasi bisnis dan alur di @product/dashboard/us12-pengelolaan-organisasi-admin-perusahaan.md dan @product/dashboard/uf12-pengelolaan-organisasi-admin-perusahaan.md.
>
> Tugas:
> Rancang pembaruan relasi tabel di db/schema.prisma untuk pengelolaan profil organisasi dan penetapan/pencabutan admin perusahaan yang berwenang (pastikan tidak merusak tabel eksisting) beserta perintah migrasi Prisma-nya.
>
> Rancang daftar server action dan validasi Zod di modules/dashboard/.
>
> Tampilkan rencana perubahan skema Prisma dan daftar file terlebih dahulu. Jangan baca file .html dulu agar konteks hemat.
>
> *(Dilanjutkan persetujuan eksekusi: "Go ahead")*

### 2. Perubahan yang Dilakukan

**1. Database Layer & Audit Bersama (`db/schema.prisma`, `shared/lib/audit-log.ts`)**
- Menambahkan 3 model baru tanpa mengubah kolom SQL pada tabel eksisting (`users`, `companies`, `company_profiles`, `company_invitations`, dll. tetap backward-compatible penuh):
  - `CompanyAdmin` (`company_admins`): relasi many-to-many ternormalisasi kewenangan admin perusahaan (`companyId`, `userId`, `adminRole` [`primary_admin | admin`], `status` [`active | revoked`], `assignedByUserId`, `assignedAt`, `revokedByUserId`, `revokedAt`, `revokeReason`, unique `[companyId, userId]`, indeks `[companyId, status]` & `[userId, status]`).
  - `CompanyAdminInvitation` (`company_admin_invitations`): undangan personal berbatas masa berlaku untuk calon admin (`companyId`, `invitedByUserId`, `inviteeName`, `inviteeEmail`, `adminRole`, `tokenHash` SHA-256 unik, `status` [`pending | accepted | expired | revoked`], `deliveryStatus` [`pending | sent | failed`], `deliveryError`, `expiresAt`, `lastSentAt`, `acceptedAt`, `acceptedByUserId`, `revokedAt`, `revokedByUserId`).
  - `AuditLog` (`audit_logs`): fondasi tabel pencatatan aktivitas audit bersama lintas fitur (PB-25) yang digunakan PB-12 tanpa membuat log audit duplikat.
- Menambahkan relasi balik virtual di model `User` dan `Company`.
- Menjalankan migrasi `npx prisma migrate dev --name add-organization-admin-management` → menerapkan `db/migrations/20261123075130_add_organization_admin_management/migration.sql` dan meng-generate Prisma Client v6.19.3.
- Membuat `shared/lib/audit-log.ts`: helper `recordAuditEvent()` dengan sanitasi metadata sensitif dan dukungan eksekusi atomik dalam Prisma TransactionClient (`tx`).

**2. Modul Pengelolaan Organisasi & Admin Perusahaan PB-12 (`modules/dashboard/`)**
- `types/organization-management.ts`: Definisi tipe domain `CompanyAdminRole`, `CompanyAdminStatus`, `CompanyAdminInvitationStatus`, `CompanyAdminDeliveryStatus`, `OrganizationProfileData`, `OrganizationAdminItem`, `OrganizationAdminInvitationItem`, `OrganizationSettingsData`, dan 8 kontrak hasil Server Action.
- `constants/organization-management.ts`: Konstanta rute (`/organisasi`, `/organisasi/undangan`), masa berlaku undangan 7 hari (`ADMIN_INVITATION_TTL_MS`), daftar field editable vs terkunci (`FORBIDDEN_ORGANIZATION_PROFILE_FIELDS`), regex email & nomor telepon kantor/seluler Indonesia + normalisasi E.164 (`normalizeOrganizationPhone` & `formatOrganizationPhoneForDisplay`), kode aksi audit (`AUDIT_ACTIONS`), serta seluruh microcopy Bahasa Indonesia baku selaras `wf12`.
- `schemas/organization-management-schema.ts`: 8 skema Zod (`organizationQuerySchema`, `updateOrganizationProfileSchema` dengan `.strict()`, `inviteCompanyAdminSchema`, `resendAdminInvitationSchema`, `revokeAdminInvitationSchema`, `acceptAdminInvitationSchema`, `assignCompanyAdminSchema`, `revokeCompanyAdminSchema`), detektor field terlarang `detectForbiddenOrganizationFields()` (AF-05), dan pemeta field errors.
- `server/company-admin-auth.ts` & sinkronisasi `server/company-dashboard-service.ts`: Menyatukan sumber otorisasi admin-organisasi PB-11 dan PB-12 pada `company_admins` (dengan blokir tegas saat status `revoked` dan kompatibilitas mundur + backfill idempotent `ensureExplicitCompanyAdminRecord()` untuk pendaftar awal PB-07).
- `server/organization-invitation-delivery.ts`: Adapter pengiriman undangan admin terisolasi untuk penanganan jujur status `sent`/`failed` (EF-02).
- `server/organization-management-service.ts`: Implementasi layanan `server-only` untuk 8 operasi bisnis PB-12 (load sesuai kewenangan AC-1/AF-01..AF-03, update profil atomik + audit AC-2/AF-04/AF-05/EF-01, undang & kirim ulang admin bertoken SHA-256 AC-3/AF-06/EF-02, pembatalan & penerimaan undangan bervalidasi kedaluwarsa EF-03, serta penetapan & pencabutan admin perusahaan dengan *last-active-admin guard* dan hirarki `primary_admin`).
- `actions/organization-management-action.ts`: 8 Server Actions Next.js terproteksi `getCurrentSession()`, ekstraksi IP/User-Agent, validasi Zod, dan `revalidatePath('/organisasi')` + `revalidatePath('/dashboard/perusahaan')`.
- `index.ts`: Menambahkan barrel export client-safe untuk tipe, konstanta, dan skema PB-12.

### 3. Status Verifikasi
- `npx prisma migrate dev --name add-organization-admin-management`: ✅ Sukses (migrasi `20261123075130_add_organization_admin_management` diterapkan, Prisma Client v6.19.3 ter-generate).
- `npx prisma migrate status`: ✅ Lolos (`7 migrations found`, `Database schema is up to date!`).
- `npm run type-check`: ✅ Lolos (`tsc --noEmit` exit code 0).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 berhasil mengompilasi seluruh 16 rute tanpa galat).
- Uji integrasi skema & relasi database (`verify-pb12-schema.mjs`): ✅ Lolos (`ALL_PB12_SCHEMA_AND_DB_RELATION_TESTS_PASSED`) — memverifikasi pembuatan `CompanyAdmin`, constraint unik `[companyId, userId]`, transaksi atomik pembaruan `CompanyProfile` + `Company.companyEmail` + `AuditLog`, siklus `CompanyAdminInvitation` (`failed` EF-02 → rotasi token `sent` → `accepted`), pencabutan admin (`revoked` + `AuditLog`), serta pembersihan data uji otomatis.

---

## Sesi 9B (Tahap 9B): 2026-11-23 — Implementasi Dashboard Perusahaan (PB-11)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, struktur kode di modules/dashboard/ sebagai referensi pola, serta dokumen dashboard perusahaan di @product/dashboard/ (us11-dashboard-perusahaan.md, uf11-dashboard-perusahaan.md, wf11-dashboard-perusahaan.md, mo11-dashboard-perusahaan.html).
>
> Bangun halaman dan komponen dashboard perusahaan di modules/dashboard/, hubungkan rutenya secara tipis di app/ dengan validasi sesi JWT khusus role perusahaan, lalu catat aktivitas tahap 9A dan 9B ke project/prompt-log.md

### 2. Perubahan yang Dilakukan

**1. Database Layer (Tanpa Migrasi Baru)**
- Sesuai `us11` dan `uf11`, Dashboard Perusahaan tidak membuat tabel baru ataupun menduplikasi data keanggotaan/transaksi. Otorisasi admin organisasi serta agregasi partisipasi karyawan dibaca langsung dari tabel eksisting di `db/schema.prisma` (`users`, `companies`, `company_profiles`, `company_registration_requests`, `employee_profiles`, dan `employee_registration_details`).

**2. Modul Dashboard Perusahaan PB-11 (`modules/dashboard/`)**
- `types/company-dashboard.ts`: Definisi tipe domain `CompanyVerificationStatus`, `CompanyDivisionStatus`, `CompanyOrganizationSummary`, `CompanyParticipationMetrics`, `CompanyDivisionParticipationItem`, `CompanyDivisionSummary`, `CompanyDashboardData`, `LoadCompanyDashboardResult`, `CompanyDashboardInitialState`, dan `ReloadCompanyDivisionsResult`.
- `constants/company-dashboard.ts`: Konstanta rute resmi (`/dashboard/perusahaan`, `/profil`), ambang minimum privasi kelompok kecil (`DEFAULT_MIN_DIVISION_PRIVACY_THRESHOLD = 5` & `resolvePrivacyThreshold`), label gabungan `Lainnya*`, daftar kueri terlarang untuk proteksi data individu (EF-02), pemetaan badge status program (`Aktif`, `Belum Tersedia`, `Ditangguhkan`), serta seluruh microcopy Bahasa Indonesia baku sesuai `wf11` & `mo11`.
- `schemas/company-dashboard-schema.ts`: Skema Zod (`companyDashboardQuerySchema`, `companyIndividualAccessProbeSchema`) dan helper `hasForbiddenIndividualDataRequest()` untuk mendeteksi upaya permintaan saldo/portofolio/data individu karyawan.
- `server/company-dashboard-service.ts`: Layanan data fetcher `server-only` (`getCompanyDashboardBySession`, `reloadCompanyDivisionsBySession`, `aggregateCompanyDivisionsWithPrivacy`, `fetchCompanyDivisionParticipation`):
  - Membaca identitas admin eksklusif dari sesi JWT terautentikasi (`sessionUser.id`) dan memvalidasi peran `company_admin`, status akun aktif, serta verifikasi organisasi dari DB (AF-02).
  - Menolak akses lintas organisasi secara independen dari parameter browser (EF-03 / AC-1).
  - Menghitung metrik agregat (`Peserta Aktif` & `Menunggu Verifikasi`) dengan deduplikasi per `userId` di sisi server tanpa pernah mengembalikan identitas, saldo, atau portofolio individu karyawan (AC-2 / AC-4 / EF-02), serta menangani keadaan kosong secara jujur (AF-04).
  - Menerapkan perlindungan kelompok kecil per divisi (`AC-3` / `AF-03`): menggabungkan divisi di bawah ambang privasi ke `Lainnya*` atau menyembunyikan rincian jika total kelompok kecil masih di bawah ambang agar tidak dapat diidentifikasi.
  - Mengisolasi kegagalan pemuatan divisi agar kartu `Status Program` dan metrik agregat tetap tersedia (EF-01).
- `actions/company-dashboard-action.ts`: Server Actions Next.js (`reloadCompanyDashboardAction`, `reloadCompanyDivisionsAction`, `rejectIndividualInvestmentAccessAction`) dengan verifikasi sesi `getCurrentSession()` dan validasi ulang Zod.
- `components/company-dashboard-shell.tsx`: Tata letak Pola B responsif (sidebar desktop `240px` `#0B192C` + navigasi aktif berbatas `#48CFCB` + `LogoutConfirmModal`; header mobile `64px` dengan `UserProfileMenu` + bottom nav `48px`; konten utama maks `1000px`).
- `components/company-program-status-card.tsx`: Kartu `Status Program` (nama perusahaan, pil status program, waktu pembaruan WIB via `formatWibDateTime()`, tombol `Muat Ulang` `min-h-[48px]`).
- `components/company-metrics-grid.tsx`: Grid kartu metrik `Peserta Aktif` dan `Menunggu Verifikasi` (`.tabular-nums`, `font-heading`) serta tampilan empty state AF-04 (`Data program belum tersedia`).
- `components/company-division-card.tsx`: Kartu `Partisipasi per Divisi` dengan bar proporsional, ikon `Lock` untuk kelompok gabungan `Lainnya*` (AF-03), tampilan privasi tersembunyi penuh (`suppressed_all`), dan alert kegagalan parsial + tombol `Muat Ulang` lokal (EF-01).
- `components/company-dashboard-status-screen.tsx`: `CompanyDashboardLoadingSkeleton` (`Memuat dashboard perusahaan...`) dan layar status penuh AF-01 (`Sesi Berakhir`), AF-02 (`Akses Ditolak` tidak terverifikasi/tidak berwenang), EF-03 (`Akses Ditolak` lintas organisasi), dan gangguan layanan.
- `views/company-dashboard-view.tsx`, `views/company-dashboard-loading.tsx`, dan `index.ts`: Orkestrator client view PB-11 (termasuk banner info AF-03, banner error EF-02, catatan privasi `ShieldCheck`) dan barrel export client-safe.

**3. Thin Routes & Sinkronisasi Rute (`app/` & `modules/auth/`)**
- `app/dashboard/perusahaan/page.tsx`: Rute tipis utama PB-11 dengan pengecekan sesi JWT (`getCurrentSession()`), pembatasan khusus peran `company_admin`, penolakan query lintas organisasi (`?companyId`/`?orgId`) dan data individu (`?view=portfolio|balance`, `?employeeId`/`?userId`), serta delegasi penuh ke `<CompanyDashboardView />`.
- `app/dashboard/perusahaan/[companyId]/page.tsx`: Rute tipis pelindung akses lintas organisasi berbasis path (EF-03) — mengarahkan `companyId` milik kewenangan sendiri ke `/dashboard/perusahaan` dan menolak organisasi lain tanpa membaca/membocorkan data target.
- `modules/auth/constants/login.ts`: Menyelaraskan `DASHBOARD_ROUTES.company_admin` ke `/dashboard/perusahaan` dengan dukungan slug `perusahaan` dan `company`.
- `app/dashboard/[role]/page.tsx`: Menambahkan redirect kompatibilitas mundur dari `/dashboard/company` ke `/dashboard/perusahaan`.

### 3. Status Verifikasi
- `npm run type-check`: ✅ Lolos (`tsc --noEmit` exit code 0).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 mengompilasi 16 rute termasuk `/dashboard/perusahaan` dan `/dashboard/perusahaan/[companyId]` sebagai dynamic route).
- Uji HTTP & Sesi JWT End-to-End (`verify-dashboard-perusahaan.mjs` terhadap `next start`): ✅ Seluruh 9 skenario lolos (`ALL_PB11_DASHBOARD_PERUSAHAAN_TESTS_PASSED`):
  - AF-01: Tanpa sesi, token JWT palsu, dan sesi yang dicabut (`revokedAt`) → HTTP `307` redirect ke `/login?reason=auth_required`.
  - Kompatibilitas: `/dashboard/company` → HTTP `307` redirect ke `/dashboard/perusahaan`.
  - AC-1, AC-2, AC-3, AF-03: Admin perusahaan terverifikasi → HTTP `200 OK`, menampilkan nama organisasinya saja, metrik agregat `Peserta Aktif` & `Menunggu Verifikasi`, divisi besar (`Operasional`), penggabungan kelompok kecil `< 5` ke `Lainnya*` + banner privasi, catatan privasi bawah, tanpa membocorkan nama divisi kecil, nama karyawan, maupun nama perusahaan lain.
  - AF-04: Perusahaan tanpa data partisipasi → HTTP `200 OK` menampilkan empty state jujur `Data program belum tersedia`.
  - AF-02: Admin perusahaan dengan organisasi berstatus `pending_verification` serta pengguna non-perusahaan (`employee` & `individual`) → HTTP `200 OK` layar `Akses Ditolak` tanpa membocorkan data organisasi.
  - EF-03: Percobaan akses lintas organisasi via `?companyId=<org-lain>` dan `/dashboard/perusahaan/<org-lain>` → layar `Akses Ditolak` lintas organisasi tanpa kebocoran data; `/dashboard/perusahaan/<org-sendiri>` diarahkan `307` ke `/dashboard/perusahaan`.
  - EF-02 / AC-4: Permintaan `?view=portfolio&employeeId=<id>` → ditolak dengan banner error `Informasi saldo dan portofolio karyawan tidak dapat diakses dari dashboard perusahaan.` tanpa membocorkan data karyawan.
  - Seluruh data uji dibersihkan otomatis dari database SQLite.

---

## Sesi 9A (Tahap 9A): 2026-11-23 — Implementasi Dashboard Karyawan (PB-10)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan dokumen dashboard karyawan di @product/dashboard/ (us10-dashboard-karyawan.md, uf10-dashboard-karyawan.md, wf10-dashboard-karyawan.md, mo10-dashboard-karyawan.html).
>
> Tugas:
> Bangun komponen UI dan data fetcher dashboard karyawan di modules/dashboard/ sesuai wireframe dan mockup.
> Buat rute tipis di app/dashboard/karyawan/page.tsx (atau rute yang ditentukan di uf10) dengan pengecekan sesi JWT agar hanya user ber-role karyawan yang dapat mengaksesnya.
> Tampilkan rencana struktur file dan rute terlebih dahulu sebelum menulis kode

### 2. Perubahan yang Dilakukan

**1. Database Layer (Tanpa Migrasi Baru)**
- Sesuai `us10` dan `uf10`, PB-10 tidak membuat master keanggotaan/perusahaan maupun ledger kontribusi baru; seluruh status keanggotaan & program dibaca dari tabel `users`, `employee_profiles`, `employee_registration_details`, dan `companies` yang sudah ada di `db/schema.prisma`.

**2. Modul Dashboard Karyawan PB-10 (`modules/dashboard/`)**
- `types/employee-dashboard.ts`: Definisi tipe domain `EmployeeMembershipStatus`, `CompanyProgramStatus`, `ContributionSummaryStatus`, `EmployeeMembershipSummary`, `EmployeeContributionSummary`, `DashboardShortcutItem`, `EmployeeDashboardData`, `EmployeeDashboardInitialState`, serta kontrak hasil data fetcher & server action.
- `constants/employee-dashboard.ts`: Konstanta rute (`/dashboard/karyawan`, `/daftar/karyawan`, `/profil`), 3 pintasan resmi (`Profil Saya`, `Riwayat Transaksi`, `Portofolio`), seluruh microcopy Bahasa Indonesia baku sesuai `wf10` & `mo10`, pemetaan lencana status, serta utilitas deterministik `formatWibDateTime()`, `extractFirstName()`, dan `getUserInitials()`.
- `schemas/employee-dashboard-schema.ts`: Skema validasi Zod `employeeShortcutCheckSchema` untuk verifikasi input pengecekan hak akses pintasan di server.
- `server/contribution-source.ts`: Adapter read-only `server-only` untuk sumber ringkasan kontribusi resmi (`fetchOfficialContributionSummary`, `normalizeContributionSnapshot`, `createEmptyContributionSummary`, `createUnavailableContributionSummary`) yang terisolasi guna mendukung empty state jujur (AF-02), penanda data belum diperbarui >24 jam (AF-03), dan kegagalan parsial tanpa menjatuhkan bagian lain (AF-04).
- `server/employee-dashboard-service.ts`: Layanan data fetcher `server-only` (`getEmployeeDashboardBySession`, `reloadEmployeeContributionBySession`, `verifyEmployeeShortcutAccess`) yang membaca identitas eksklusif dari sesi JWT terautentikasi (`sessionUser.id`), memvalidasi peran `employee` sebelum query (EF-02), menolak akses data karyawan lain (EF-03 / AC-4), memetakan status keanggotaan & program (AC-1 / AF-01), mengisolasi kegagalan sumber kontribusi (AF-04), serta menangani gangguan database secara aman (EF-04).
- `actions/employee-dashboard-action.ts`: Server Actions Next.js (`reloadEmployeeDashboardAction`, `reloadContributionSummaryAction`, `checkEmployeeShortcutAccessAction`) dengan verifikasi sesi `getCurrentSession()` dan validasi ulang Zod.
- `components/employee-dashboard-shell.tsx`: Tata letak Pola B responsif (sidebar desktop `240px` `#0B192C` + navigasi aktif berbatas `#48CFCB` + `LogoutConfirmModal`; header mobile `64px` dengan `UserProfileMenu` + bottom nav `48px`).
- `components/membership-status-card.tsx`: Kartu `Status Keanggotaan` dengan lencana semantik (`Aktif` / `Menunggu Verifikasi` / `Belum Tersedia` / `Ditolak`) dan callout AF-01 + tombol `Selesaikan Penghubungan` menuju `/daftar/karyawan`.
- `components/contribution-summary-card.tsx`: Kartu `Ringkasan Kontribusi` menggunakan `formatRupiah()` + `.tabular-nums`, waktu pembaruan WIB + pil `Belum diperbarui` (AF-03), empty state dashed + tombol `Lihat Langkah Awal` (AF-02), serta error parsial + tombol `Muat Ulang` dengan skeleton lokal (AF-04).
- `components/dashboard-shortcuts.tsx`: Grid 3 kartu pintasan (`min-h-[48px]`, focus/active border `#48CFCB`) dengan pengecekan hak akses sisi server.
- `components/dashboard-banner.tsx` & `components/dashboard-status-screen.tsx`: Banner status (AF-03, pintasan ditolak, langkah awal), `DashboardLoadingSkeleton`, dan layar penuh EF-01 (`Sesi Berakhir`), EF-02 (`Halaman Khusus Karyawan`), EF-03 (`Akses Ditolak`), dan EF-04 (`Dashboard Tidak Dapat Dimuat` + `Coba Lagi`).
- `views/employee-dashboard-view.tsx`, `views/employee-dashboard-loading.tsx`, dan `index.ts`: Orkestrator client view PB-10 dan barrel export client-safe.

**3. Thin Routes & Sinkronisasi Rute (`app/` & `modules/auth/`)**
- `app/dashboard/karyawan/page.tsx`: Rute tipis utama PB-10 dengan pengecekan sesi JWT (`getCurrentSession()`), pembatasan eksklusif peran `employee` (EF-02), penolakan query lintas akun `?userId` / `?employeeId` (EF-03), dan delegasi penuh ke `<EmployeeDashboardView />`.
- `app/dashboard/karyawan/[userId]/page.tsx`: Rute tipis pelindung akses berbasis path (EF-03) — mengarahkan ID sendiri ke `/dashboard/karyawan` dan menolak ID pengguna lain tanpa membaca data target.
- `modules/auth/constants/login.ts`: Menyelaraskan `DASHBOARD_ROUTES.employee` ke `/dashboard/karyawan` agar login (PB-02) dan navigasi profil (PB-09) menuju rute resmi `wf10`.
- `app/dashboard/[role]/page.tsx`: Menambahkan redirect kompatibilitas mundur dari `/dashboard/employee` ke `/dashboard/karyawan`.

### 3. Status Verifikasi
- `npm run type-check`: ✅ Lolos (`tsc --noEmit` exit code 0).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 mengompilasi 14 rute termasuk `/dashboard/karyawan` dan `/dashboard/karyawan/[userId]` sebagai dynamic route).
- Uji HTTP & Sesi JWT End-to-End (`verify-dashboard-karyawan.mjs` terhadap `next start`): ✅ Seluruh 9 skenario lolos (`ALL_PB10_DASHBOARD_KARYAWAN_TESTS_PASSED`):
  - EF-01: Tanpa sesi & token JWT palsu → HTTP `307` redirect ke `/login?reason=auth_required`.
  - EF-01: Setelah sesi dicabut (`revokedAt`) → HTTP `307` redirect ke `/login?reason=auth_required`.
  - Kompatibilitas: `/dashboard/employee` → HTTP `307` redirect ke `/dashboard/karyawan`.
  - AC-1 & AC-2: Karyawan aktif terhubung perusahaan → HTTP `200 OK`, menampilkan sapaan nama depan, nama perusahaan, `Status Keanggotaan`, `Ringkasan Kontribusi` empty state (`Belum ada kontribusi investasi`), dan 3 pintasan tanpa kebocoran data karyawan lain.
  - AF-01: Karyawan belum terhubung → HTTP `200 OK`, menampilkan `Menunggu Verifikasi`, `Belum Tersedia`, tombol `Selesaikan Penghubungan` ke `/daftar/karyawan`, tanpa kartu `Ringkasan Kontribusi` dan tanpa nama perusahaan lain.
  - EF-02: Peran `company_admin` & `individual` → HTTP `200 OK` menampilkan layar `Halaman Khusus Karyawan` dengan tombol `Lanjutkan` ke `/dashboard/company` / `/dashboard/individual` tanpa membocorkan data karyawan.
  - EF-03 / AC-4: Akses lintas akun via `?userId=<id-lain>` & `/dashboard/karyawan/<id-lain>` → layar `Akses Ditolak` tanpa kebocoran data; `/dashboard/karyawan/<id-sendiri>` diarahkan `307` ke `/dashboard/karyawan`.
  - Seluruh data uji dibersihkan otomatis dari database SQLite.

---

## Sesi 8: 2026-11-23 — Implementasi Profil dan Pengaturan Akun (PB-09)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan dokumen profil di @product/auth/ (us9-profil-pengaturan-akun.md, uf9-profil-pengaturan-akun.md, wf9-profil-dan-pengaturan-akun.md, mo9-profil-dan-pengaturan-akun.html).
>
> Bangun halaman dan server action untuk melihat serta memperbarui profil dan pengaturan akun sesuai jenis akun yang sedang login di modules/auth/, hubungkan rutenya di app/, uji skenario berhasil dan gagal, lalu catat ke project/prompt-log.md

### 2. Perubahan yang Dilakukan

**1. Database Layer (`db/schema.prisma`)**
- Menambahkan model baru `ProfileChangeRequest` (`profile_change_requests`) untuk mencatat permintaan perubahan field profil yang memerlukan verifikasi tambahan (seperti perubahan email pada AC-3/AF-03) tanpa langsung menimpa nilai aktif pada `users` (`id`, `userId` FK ke `users` dengan `onDelete: Cascade`, `fieldName`, `currentValue`, `requestedValue`, `status`, `verificationTokenHash`, `expiresAt`, `reviewedAt`, `createdAt`, `updatedAt`, dan indeks `[userId, fieldName, status]`).
- Menambahkan relasi balik opsional `profileChangeRequests ProfileChangeRequest[]` pada model `User` tanpa mengubah kolom SQL tabel yang dipakai fitur lain.
- Menjalankan migrasi `npx prisma migrate dev --name add-profile-change-request` (migrasi: `20261122202245_add_profile_change_request`) dan meng-generate Prisma Client v6.19.3.

**2. Modul Profil & Pengaturan Akun PB-09 (`modules/auth/`)**
- `types/profile.ts`: Definisi tipe domain profil lintas 3 peran (`EmployeeRoleProfileData`, `CompanyAdminRoleProfileData`, `IndividualRoleProfileData`), `PendingEmailChange`, `UserProfileData`, `ProfileFieldErrors`, serta kontrak hasil `LoadProfileResult`, `UpdateProfileResult`, dan `CancelEmailChangeResult`.
- `constants/profile.ts`: Microcopy Bahasa Indonesia baku sesuai `wf9` & `mo9`, regex validasi telepon/email, pemetaan label status akun/keanggotaan/perusahaan/individu, dan TTL pengajuan perubahan email (24 jam).
- `schemas/profile-schema.ts`: Skema Zod `profileUpdateSchema` dan `cancelEmailChangeSchema` dengan normalisasi telepon ke E.164 (`+628...`), normalisasi email (`trim + lowercase`), helper tampilan `formatPhoneForDisplay`, strip otomatis field terkunci (`accountType`, `role`, `accountStatus`, `companyId`, dll.), serta `toProfileFieldErrors`.
- `server/profile-service.ts`: Layanan `server-only` (`getUserProfileBySessionUser`, `updateUserProfileBySession`, `cancelPendingEmailChangeBySession`) untuk memuat data profil sesuai hak akses peran pengguna yang sedang login (AC-1), menolak akses profil orang lain tanpa membaca/mengubah data target (AC-4 / EF-04), menyimpan perubahan langsung secara atomik (AC-2 / AF-02), mencatat pengajuan perubahan email berstatus `pending_verification` tanpa mengubah `users.email` aktif (AC-3 / AF-03), menolak email duplikat (`EMAIL_TAKEN`), serta menangani gangguan database secara aman (EF-02 / EF-05).
- `actions/profile-action.ts`: Server Actions Next.js (`getProfileAction`, `updateProfileAction`, `cancelPendingEmailChangeAction`) dengan verifikasi sesi `getCurrentSession()`, validasi ulang Zod sisi server, proteksi kepemilikan data, dan `revalidatePath`.
- `components/profile-shell.tsx`: Tata letak Pola B (sidebar desktop `240px` `#0B192C` + mobile sticky header `64px` & bottom nav `48px`) dengan navigasi `Dashboard` dan `Profil Saya`.
- `components/profile-view-card.tsx`: Mode Lihat menampilkan kartu identitas + lencana peran & status, kartu `Informasi Akun` sesuai peran (`employee`: perusahaan/keanggotaan/NIP terkunci + departemen/jabatan opsional; `company_admin`: perusahaan/status/email perusahaan terkunci + jabatan perwakilan; `individual`: afiliasi/tier/status layanan terkunci tanpa kolom perusahaan), lencana `Menunggu Verifikasi` + tombol `Batalkan Pengajuan` saat ada perubahan email pending, tombol `Edit Profil`, info AF-01, serta kartu `Pengaturan Akun` (status verifikasi, tanggal akun, dan `LogoutButton`).
- `components/profile-edit-form.tsx`: Mode Edit dengan validasi inline (`EF-03`), tinggi sentuh minimum `48px`, fokus ring `#48CFCB`, badge `Perlu verifikasi` pada kolom Email, field terkunci `aria-readonly` dengan ikon `Lock`, serta tombol `Simpan Perubahan` (`Menyimpan...`) & `Batal`.
- `components/profile-status-screen.tsx`: Tampilan state Loading (skeleton `#E2E8F0`), EF-01 (`Sesi Berakhir`), EF-02 (`Profil Tidak Dapat Dimuat` + `Muat Ulang`), dan EF-04 (`Akses Ditolak` + `Kembali ke Profil Saya`).
- `views/profile-settings-view.tsx`: Orkestrator client state untuk mode Lihat/Edit, validasi klien & server, banner AF-02/AF-03/EF-05 (`Coba Lagi`), dan pemulihan sesi/pemuatan ulang.
- `components/user-profile-menu.tsx`, `views/dashboard-preview.tsx`, dan `index.ts`: Menambahkan navigasi `"Profil Saya"` menuju `/profil` serta ekspor client-safe modul profil.

**3. Thin Routes (`app/`)**
- `app/profil/page.tsx`: Rute tipis terproteksi sesi untuk melihat & memperbarui profil sendiri, sekaligus menolak query `?userId=<id-lain>` (EF-04) sebelum mengambil data target.
- `app/profil/[userId]/page.tsx`: Rute tipis pelindung akses berbasis ID — menolak akses ke `userId` milik pengguna lain dengan layar `Akses Ditolak` (EF-04) tanpa membocorkan data, serta mengarahkan ID milik sendiri ke `/profil`.

### 3. Status Verifikasi
- `npx prisma migrate dev --name add-profile-change-request`: ✅ Sukses (migrasi `20261122202245_add_profile_change_request` diterapkan, Prisma Client v6.19.3 ter-generate).
- `npm run type-check`: ✅ Lolos (`tsc --noEmit` exit code 0).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 mengompilasi seluruh rute termasuk `/profil` dan `/profil/[userId]`).
- Pengujian otomatis skenario berhasil & gagal (`verify-profile.mjs`): ✅ Lolos (`ALL_PB09_PROFILE_TESTS_PASSED`):
  - Validasi Zod (EF-03 format/kolom kosong, normalisasi E.164 & email, strip field terkunci).
  - Skenario berhasil melihat profil 3 peran (`employee`, `company_admin`, `individual`) sesuai hak akses (AC-1).
  - Skenario berhasil pembaruan langsung tanpa verifikasi untuk 3 peran (AC-2 / AF-02).
  - Skenario berhasil pengajuan perubahan email menunggu verifikasi tanpa menimpa email aktif + pembatalan pengajuan (AC-3 / AF-03).
  - Skenario gagal email duplikat (`EMAIL_TAKEN`), akun nonaktif/tidak ditemukan, serta akses profil orang lain via service & HTTP `/profil/[userId]` & `/profil?userId=...` (AC-4 / EF-04 tanpa kebocoran data).
  - Skenario gagal tanpa sesi & setelah sesi dicabut (`307` redirect ke `/login?reason=auth_required` — EF-01) dan HTTP `200 OK` untuk ketiga peran. Data uji dibersihkan otomatis.

---

## Sesi 7: 2026-11-23 — Implementasi Pendaftaran Customer Individu (PB-08)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, pola kode di modules/auth/, serta dokumen pendaftaran customer individu di @product/auth/ (us8-pendaftaran-customer-individu.md, uf8-pendaftaran-customer-individu.md, wf8-pendaftaran-customer-individu.md, mo8-pendaftaran-customer-individu.html).
>
> Tambahkan tabel/relasi customer individu di db/schema.prisma, jalankan npx prisma migrate dev --name add-customer-profile, lalu bangun form, validasi Zod, dan server action-nya di modules/auth/ beserta rute tipisnya di app/. Catat aktivitas ini di project/prompt-log.md

### 2. Perubahan yang Dilakukan

**1. Database Layer (`db/schema.prisma`)**
- Menambahkan model ternormalisasi `CustomerProfile` (`customer_profiles`) berelasi 1:1 dengan `User` (`id`, `userId` unik dengan `onDelete: Cascade`, `affiliationType`, `serviceAccessTier`, `serviceStatus`, `limitationAcknowledged`, `limitationAcknowledgedAt`, `createdAt`, `updatedAt`, beserta indeks `serviceStatus` dan `serviceAccessTier`) tanpa mengubah tabel yang digunakan fitur lain secara destruktif.
- Menambahkan relasi balik opsional `customerProfile CustomerProfile?` pada model `User`.
- Menjalankan migrasi `npx prisma migrate dev --name add-customer-profile` (migrasi: `20261122201449_add_customer_profile`) dan meng-generate Prisma Client v6.19.3.

**2. Modul Autentikasi PB-08 (`modules/auth/`)**
- `types/individu.ts`: Definisi tipe domain `CustomerAffiliationType`, `CustomerServiceAccessTier`, `CustomerServiceStatus`, `IndividuErrorCode`, `IndividuFieldName`, `IndividuFormValues`, `IndividuRegistrationResult`, `CustomerServiceScopeKey`, dan `ServiceAccessCheckResult`.
- `constants/individu.ts`: Status awal akun/layanan individu (`pending_verification`, `pending_completion`, `independent`, `individual_standard`), regex validasi email & telepon Indonesia, microcopy baku Bahasa Indonesia sesuai `wf8` & `mo8`, serta matriks kebijakan akses layanan individu vs mitra (`INDIVIDUAL_SERVICE_ACCESS_MAP`).
- `schemas/individu-schema.ts`: Skema validasi Zod (`individuRegistrationSchema` dan `serviceAccessCheckSchema`) dengan normalisasi email (`trim + lowercase`), normalisasi telepon Indonesia ke E.164 (`+628...`), validasi kata sandi minimal 8 karakter (maksimum 72 byte bcrypt-safe), pembuangan otomatis field tak dikenal seperti kode perusahaan (AC-01), dan helper `toIndividuFieldErrors`.
- `server/register-customer.ts`: Layanan `server-only` (`registerCustomerIndividu` dan `evaluateCustomerServiceAccess`) untuk pengecekan email duplikat pada `users` + penanganan race condition `P2002`, hashing kata sandi dengan `bcryptjs`, transaksi atomik pembuatan `User` (`accountType: 'individual'`, `role: 'individual'`, `accountStatus: 'pending_verification'`, `emailVerified: false`) + `RegistrationConsent` (`terms_of_use` & `privacy_notice`) + `IndividualRegistrationDetail` + `CustomerProfile`, penanganan error layanan/database aman tanpa konfirmasi palsu, serta evaluasi otorisasi layanan mitra di sisi server (AC-03 / EF-04).
- `actions/individu-action.ts`: Server Actions Next.js (`registerCustomerAction` & `checkIndividualServiceAccessAction`) untuk validasi ulang Zod sisi server, ekstraksi metadata IP/User-Agent, pendaftaran akun, dan verifikasi pembatasan layanan mitra.
- `components/individu-registration-form.tsx`: Komponen formulir Customer Individu tanpa kolom kode perusahaan (AF-01) dengan 4 input bertanda `*` (tinggi sentuh minimal `48px`, ikon `lucide-react` stroke 2px), toggle mata `48x48px` + indikator kekuatan sandi 4 segmen, callout tanpa kode perusahaan (`Ticket`), checkbox persetujuan wajib + pemahaman batasan layanan, info batasan layanan mitra (`Info`), state loading `"Membuat Akun..."`, serta tombol `Kembali`.
- `components/individu-success-view.tsx`: Layar konfirmasi sukses AC-02 (`Akun Berhasil Dibuat`, badge `Menunggu Verifikasi`, kartu `Ringkasan Akun`, tombol `Masuk`, dan tombol `Buka Layanan Mitra`) serta layar batasan akses layanan mitra EF-04 (`Layanan Dibatasi`, kartu peringatan `#F59E0B`) yang terverifikasi via server action.
- `views/individu-registration-view.tsx`: Tampilan PB-08 terpadu dalam `AuthShell`, validasi klien, banner dinamis (Empty, EF-02 email duplikat dengan tautan langsung `Masuk`, EF-05 gangguan layanan dengan tombol `Coba Lagi`), dan modal konfirmasi keluar AF-02 (`Keluar dari pendaftaran?` → `Tetap di Sini` / `Ya, Keluar`).
- `index.ts`: Menambahkan ekspor client-safe untuk `IndividuRegistrationView`, konstanta, skema, dan tipe pendaftaran individu.

**3. Thin Route Layer (`app/`)**
- `app/daftar/individu/page.tsx`: Mengganti placeholder `RegistrationStepPreview` menjadi rute tipis yang mendelegasikan langsung ke `<IndividuRegistrationView />`.

### 3. Status Verifikasi
- `npx prisma migrate dev --name add-customer-profile`: ✅ Sukses (migrasi `20261122201449_add_customer_profile` diterapkan, Prisma Client v6.19.3 ter-generate).
- `npm run type-check`: ✅ Lolos (`tsc --noEmit` exit code 0).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 berhasil mengompilasi 11 halaman termasuk `/daftar/individu`).
- Uji integrasi database & validasi (`verify-individu.mjs`): ✅ Lolos (`ALL_INDIVIDU_DB_AND_VALIDATION_TESTS_PASSED`) — normalisasi email/telepon & strip field tak dikenal tanpa kode perusahaan (AC-01), penolakan input tidak valid & persetujuan kosong (EF-01, EF-03), transaksi atomik `User` + `RegistrationConsent` + `IndividualRegistrationDetail` + `CustomerProfile` (AC-02), penolakan duplikasi email `P2002` (EF-02), kompatibilitas tabel PB-06/PB-07, dan pembersihan data uji otomatis.

---

## Sesi 6: 2026-11-23 — Implementasi Pendaftaran Perusahaan (PB-07)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, struktur kode pendaftaran karyawan di modules/auth/ sebagai referensi pola, serta dokumen pendaftaran perusahaan di @product/auth/ (us7-pendaftaran-perusahaan.md, uf7-pendaftaran-perusahaan.md, wf7-pendaftaran-perusahaan.md, mo7-pendaftaran-perusahaan.html).
>
> Tambahkan tabel/relasi perusahaan di db/schema.prisma, jalankan npx prisma migrate dev --name add-perusahaan-profile, lalu bangun form, validasi Zod, dan server action pendaftaran perusahaan di modules/auth/ beserta rute tipisnya di app/. Catat aktivitas ini di project/prompt-log.md

### 2. Perubahan yang Dilakukan

**1. Database Layer (`db/schema.prisma`)**
- Memperluas model `Company` (backward-compatible terhadap PB-04 dan PB-06) dengan kolom `companyEmail String? @unique`, `registrationStatus String @default("pending_verification")`, `programStatus String @default("pending_activation")`, `registeredByUserId String?`, relasi `registeredBy` ke `User`, serta relasi 1:1 `profile` ke `CompanyProfile`.
- Menambahkan model baru `CompanyProfile` (`company_profiles`) untuk menyimpan detail badan usaha dan kontak perwakilan secara ternormalisasi (`companyId`, `legalName`, `registrationNumber`, `businessAddress`, `contactName`, `contactEmail`, `contactPhone`, `authorizedRepresentative`, `registeredByUserId`, `createdAt`, `updatedAt`).
- Menambahkan relasi balik `registeredCompanies` dan `companyProfiles` pada model `User`.
- Menjalankan migrasi database: `npx prisma migrate dev --name add-perusahaan-profile` (migrasi: `20261122200408_add_perusahaan_profile`) dan `npx prisma generate`.

**2. Modul Autentikasi PB-07 (`modules/auth/`)**
- `types/perusahaan.ts`: Definisi tipe domain `CompanyRegistrationStatus`, `CompanyProgramStatus`, `PerusahaanErrorCode`, `PerusahaanFieldName`, `PerusahaanFormValues`, dan `PerusahaanRegistrationResult`.
- `constants/perusahaan.ts`: Konstanta status awal (`pending_verification` / `pending_activation`), pola regex email/telepon/nomor registrasi, nilai awal form, dan microcopy baku Bahasa Indonesia sesuai `wf7` & `mo7`.
- `schemas/perusahaan-schema.ts`: Skema validasi Zod (`perusahaanRegistrationSchema`) dengan normalisasi email (`trim + lowercase`), normalisasi telepon ke E.164 (`+628...`), validasi nomor registrasi badan usaha, kewajiban persetujuan kewenangan, dan helper `toPerusahaanFieldErrors`.
- `server/register-company.ts`: Layanan `server-only` (`registerCompanyProfile`) untuk pemeriksaan duplikasi email perusahaan (pada `companies` & `company_profiles` serta penanganan race condition `P2002`), penyimpanan atomik `Company` (`isProgramActive: false`, `registrationStatus: 'pending_verification'`, `programStatus: 'pending_activation'`) + `CompanyProfile` (+ `CompanyRegistrationRequest` & upsert `RegistrationConsent` apabila sesi pengguna aktif), serta pemetaan error layanan/database aman tanpa konfirmasi palsu.
- `actions/perusahaan-action.ts`: Server Action Next.js (`registerPerusahaanAction`) untuk validasi ulang Zod sisi server, ekstraksi metadata IP/User-Agent, dan pemanggilan `registerCompanyProfile`.
- `components/perusahaan-registration-form.tsx`: Komponen formulir 2 seksi bernomor (*1. Data Badan Usaha* & *2. Data Kontak Perwakilan*), seluruh input dan tombol dengan tinggi sentuh minimum `48px`, ikon `lucide-react` stroke 2px, kotak persetujuan kewenangan, info callout, dan state loading `"Mengirim Pengajuan..."`.
- `components/perusahaan-success-view.tsx`: Layar konfirmasi penerimaan pengajuan (AC-06) dengan lencana status `Menunggu Verifikasi` (`#F59E0B`), kartu `Ringkasan Pengajuan`, info aktivasi program, serta tombol navigasi lanjutan.
- `views/perusahaan-registration-view.tsx`: Tampilan PB-07 terpadu dalam `AuthShell`, validasi klien, banner dinamis (Empty, EF-02 email duplikat, EF-03 gangguan layanan dengan tombol `Coba Lagi`), dan modal dialog konfirmasi pembatalan `Keluar dari pendaftaran?` (EF-04).
- `index.ts`: Menambahkan ekspor client-safe untuk `PerusahaanRegistrationView`, konstanta, skema, dan tipe pendaftaran perusahaan.

**3. Thin Route Layer (`app/`)**
- `app/daftar/perusahaan/page.tsx`: Mengganti placeholder `RegistrationStepPreview` menjadi rute tipis yang mendelegasikan langsung ke `<PerusahaanRegistrationView />`.

### 3. Status Verifikasi
- `npx prisma migrate dev --name add-perusahaan-profile` & `npx prisma generate`: ✅ Sukses (migrasi `20261122200408_add_perusahaan_profile` diterapkan, Prisma Client v6.19.3 ter-generate).
- `npm run type-check`: ✅ Lolos (`tsc --noEmit` exit code 0).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 berhasil mengompilasi seluruh rute termasuk `/daftar/perusahaan`).
- Uji integrasi database & validasi (`verify-perusahaan.mjs`): ✅ Seluruh 5 skenario lolos (validasi & normalisasi Zod, penyimpanan `Company` + `CompanyProfile` berstatus menunggu, penolakan duplikasi `P2002`, relasi `registeredByUserId` + `CompanyRegistrationRequest`, serta kompatibilitas PB-04/PB-06). Data uji dibersihkan otomatis.

---

## Sesi 5: 2026-11-23 — Implementasi Pendaftaran & Verifikasi Karyawan (PB-06)

### 1. Perintah Pengguna
> /plan Baca @AGENTS.md, @db/schema.prisma, dan dokumen pendaftaran karyawan di @product/auth/ (us6-pendaftaran-verifikasi-karyawan.md, uf6-pendaftaran-verifikasi-karyawan.md, wf6-pendaftaran-dan-verifikasi-karyawan.md, mo6-pendaftaran-dan-verifikasi-karyawan.html).
> Tambahkan tabel/relasi profil karyawan di db/schema.prisma (tanpa merusak tabel yang sudah ada), jalankan npx prisma migrate dev --name add-karyawan-profile, lalu bangun form, validasi Zod, dan server action-nya di modules/auth/ beserta rute tipis di app/. Tampilkan rencana terlebih dahulu.

### 2. Perubahan yang Dilakukan

**1. Database Layer (`db/schema.prisma`)**
- Menambahkan kolom `companyCode String? @unique` dan `isProgramActive Boolean @default(true)` pada model `Company`.
- Menambahkan model `EmployeeProfile` untuk mencatat profil keanggotaan resmi karyawan (`userId`, `companyId`, `employeeNumber`, `department`, `jobPosition`, `verificationMethod`, `membershipStatus`, `verifiedAt`) dengan relasi ke `User` dan `Company`.
- Menambahkan model `CompanyInvitation` untuk validasi kode undangan berbatas waktu dan kuota secara aman (`codeHash`, `maxUses`, `usedCount`, `status`, `expiresAt`).
- Menjalankan migrasi database: `npx prisma migrate dev --name add-karyawan-profile` (migrasi: `20261122195304_add_karyawan_profile`).

**2. Modul Autentikasi (`modules/auth/`)**
- `types/karyawan.ts`: Definisi tipe domain metode verifikasi, status keanggotaan karyawan, dan struktur hasil server action.
- `constants/karyawan.ts`: Microcopy baku Bahasa Indonesia, regex format identifikasi perusahaan dan kode undangan, serta data tab navigasi.
- `schemas/karyawan-schema.ts`: Skema validasi Zod (`karyawanVerificationSchema`) dengan validasi regex format `^[A-Za-z0-9-]{4,}$` (identitas perusahaan) dan `^[A-Za-z0-9-]{6,}$` (kode undangan).
- `server/link-employee-company.ts`: Layanan server-side verifikasi perusahaan/undangan, pengecekan keaktifan program investasi, verifikasi batas pemakaian undangan via hash SHA-256, pengecekan keanggotaan ganda/eksisting, serta transaksi atomik Prisma untuk upsert `EmployeeProfile` dan `EmployeeRegistrationDetail`.
- `actions/karyawan-action.ts`: Server action Next.js (`verifyAndLinkKaryawanAction`) untuk validasi ulang payload dan pemanggilan layanan secara aman.
- `components/karyawan-verification-form.tsx`: Komponen formulir metode identifikasi (tab switcher, touch target $\ge 48\text{px}$, state loading `Memverifikasi...`, state selesai `Akun Terhubung`, dan tombol ubah jenis akun).
- `components/karyawan-membership-card.tsx`: Komponen kartu status keanggotaan (empty state dengan tombol "Isi Formulir", loading skeleton pulse, dan status badge `Aktif`, `Belum Tersedia`, `Menunggu Verifikasi`).
- `views/karyawan-registration-view.tsx`: Tampilan halaman PB-06 terpadu menggunakan layout Pola A `AuthShell`, banner notifikasi dinamis (EF-01 s/d EF-06, Sukses AC-09), serta modal dialog konfirmasi pencegahan kehilangan data saat kembali ke pemilihan jenis akun.
- `index.ts`: Ekspor `KaryawanRegistrationView` ke barrel file modul auth.

**3. Thin Route Layer (`app/`)**
- `app/daftar/karyawan/page.tsx`: Mengganti placeholder lama dengan adapter tipis yang mendelegasikan langsung ke `<KaryawanRegistrationView />`.

### 3. Status Verifikasi
- `npx prisma migrate dev --name add-karyawan-profile`: ✅ Sukses (migrasi `20261122195304_add_karyawan_profile` diterapkan, Prisma Client di-generate).
- `npm run type-check`: ✅ Lolos (`tsc --noEmit` exit code 0).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 berhasil melakukan kompilasi produksi seluruh rute, termasuk rute statis `/daftar/karyawan`).

---

## Sesi 5: 2026-11-23 — Implementasi Pemilihan & Validasi Jenis Akun (PB-05)

### 1. Perintah Pengguna
> /plan Baca @AGENTS.md, @db/schema.prisma, dan dokumen pemilihan jenis akun di @product/auth/ (us5-pemilihan-validasi-jenis-akun.md, uf5-pemilihan-validasi-jenis-akun.md, wf5-pemilihan-dan-validasi-jenis-akun.md, mo5-pemilihan-dan-validasi-jenis-akun.html).
> Tugas:
> - Sesuaikan enum/kolom role di db/schema.prisma jika diperlukan dan jalankan npx prisma migrate dev --name add-account-type.
> - Buat halaman dan logika pemilihan serta validasi jenis akun di modules/auth/ beserta rute tipisnya di app/ agar mengarahkan pengguna ke alur pendaftaran yang sesuai (Karyawan, Perusahaan, atau Customer Individu).
> - Tampilkan rencana perubahan skema dan rute terlebih dahulu.

### 2. Perubahan yang Dilakukan

**1. Database Layer (`db/`) & Migrasi Prisma**
- Menambahkan kolom `role String?` pada model `User` di `db/schema.prisma` yang merefleksikan peran pengguna secara eksplisit (`employee | company_admin | individual`) berdampingan dengan kolom `accountType` yang sudah ada.
- Menjalankan migrasi `npx prisma migrate dev --name add-account-type` menghasilkan migrasi `20261122194701_add_account_type` dan meng-generate Prisma Client terbaru.

**2. Modul Autentikasi PB-05 (`modules/auth/`)**
- `constants/account-types.ts`: Memperluas definisi `AccountTypeOption` dengan metadata lengkap (`requirement`, `redirectNotice`, `targetPath`) dan pesan galat standar `ACCOUNT_TYPE_ERRORS` (EF-01, EF-02, EF-03).
- `schemas/account-type-schema.ts`: Skema validasi Zod `accountTypeSelectionSchema` untuk validasi tipe akun yang diakui.
- `components/account-type-card.tsx`: Komponen kartu radio interaktif dengan aksesibilitas WAI-ARIA, keyboard arrow navigation, icon Lucide 48px, deskripsi, syarat awal, dan indikator terpilih.
- `components/account-type-summary.tsx`: Komponen ringkasan pilihan dinamis (nama akun terpilih, syarat awal, dan banner informatif *[i] Memilih jenis akun belum membuat akun Anda*).
- `views/account-type-selection-view.tsx`: Tampilan view utama PB-05 dengan layout `AuthShell`, state machine lengkap (default, active, EF-01 di bawah kartu, EF-02 banner alert di atas kartu, EF-03 error pemuatan dengan tombol *Coba Lagi*, serta alur sukses pengalihan rute ke PB-06, PB-07, atau PB-08).
- `views/registration-step-preview.tsx`: Tampilan tinjauan tahap lanjutan pendaftaran yang memuat informasi pratinjau PB-06, PB-07, atau PB-08.
- `index.ts`: Barrel export untuk komponen, skema, dan view baru.

**3. Rute Tipis (`app/`)**
- `app/daftar/jenis-akun/page.tsx`: Rute tipis utama PB-05 yang mendelegasikan render ke `<AccountTypeSelectionView />`.
- `app/daftar/page.tsx`: Rute tipis yang otomatis me-redirect ke `/daftar/jenis-akun`.
- `app/daftar/karyawan/page.tsx`: Rute tipis tujuan alur pendaftaran Karyawan (PB-06).
- `app/daftar/perusahaan/page.tsx`: Rute tipis tujuan alur pendaftaran Perusahaan (PB-07).
- `app/daftar/individu/page.tsx`: Rute tipis tujuan alur pendaftaran Customer Individu (PB-08).

### 3. Status Verifikasi
- `npx prisma migrate dev --name add-account-type`: ✅ Migrasi sukses diaplikasikan ke database SQLite `dev.db`.
- Pengujian unit & integrasi Prisma (`scratch/verify-account-type.cjs`): ✅ Semua lolos (pemetaan opsi ke rute tujuan, validasi Zod positif dan negatif, serta operasi create/query/delete `User` dengan kolom `role` dan `accountType`).
- `npm run type-check`: ✅ Lolos (`tsc --noEmit` exit code 0).
- `npm run build`: ✅ Lolos 100% tanpa galat webpack (berhasil mengompilasi rute statis & dinamis Next.js: `/`, `/daftar`, `/daftar/jenis-akun`, `/daftar/karyawan`, `/daftar/perusahaan`, `/daftar/individu`, `/dashboard/[role]`, `/login`, `/register`).

---

## Sesi 4: 2026-11-23 — Implementasi Alur Login & Logout (PB-02 & PB-03)

### 1. Perintah Pengguna
> Baca `AGENTS.md`, `db/schema.prisma`, dan dokumen login serta logout di `product/auth/` (`us2-login.md`, `wf2-login.md`, `mo2-login.html`, `dt2-login.md`, `us3-logout.md`, `uf3-logout.md`, `wf3-logout.md`, `mo3-logout.html`).
> Tugas:
> - Implementasikan alur login (verifikasi email & bcrypt, pembuatan token JWT di cookie httpOnly) serta alur logout (penghapusan cookie sesi dan redirect) di `modules/auth/`.
> - Buat rute tipis di `app/login/page.tsx` dan komponen tombol/aksi logout di `shared/` atau `modules/auth/`.
> - Tampilkan rencana implementasi terlebih dahulu sebelum menulis kode.

### 2. Perubahan yang Dilakukan

**1. Konfigurasi & Dependensi (Tanpa Migrasi Database Baru)**
- Pasang dependensi `jose` untuk penandatanganan & verifikasi JWT HS256 (memanfaatkan model `User` dan `UserSession` yang sudah tersedia pada `db/schema.prisma`).
- Tambahkan konfigurasi `JWT_SECRET` pada `.env` dan `.env.example`.

**2. Pembaruan Komponen UI Shared & Auth (Backward-Compatible)**
- `shared/components/ui/modal.tsx`: Menambahkan prop opsional `loadingText`, atribut aksesibilitas `role="dialog"` dan `aria-modal="true"`, serta proteksi penutupan dialog saat `isLoading === true`.
- `modules/auth/components/auth-shell.tsx`: Menambahkan props opsional (`heading`, `description`, `securityNote`, `cardClassName`) dengan nilai default tetap milik Register, sehingga Login dapat menampilkan ilustrasi & teks panel kiri sesuai `wf2-login.md` / `mo2-login.html` tanpa memengaruhi modul lain.
- `modules/auth/components/form-alert.tsx`: Menambahkan dukungan `tone="warning"` (ikon `Clock`), prop `pill` (*Menunggu Verifikasi*), serta `progressBar` untuk umpan balik visual saat redirect sukses.

**3. Modul Autentikasi PB-02 & PB-03 (`modules/auth/`)**
- `types/login.ts`: Definisi tipe domain login, logout, sesi aktif (`AuthenticatedSession`), dan query notice (`logged_out`, `session_expired`, `auth_required`).
- `constants/login.ts`: Peta tujuan dashboard 3 peran (`employee` → `/dashboard/employee`, `company_admin` → `/dashboard/company`, `individual` → `/dashboard/individual`), microcopy validasi form, banner status A1–A8 (`mo2-login.html`), serta teks dialog konfirmasi & galat Logout E1/E2 (`wf3-logout.md`).
- `schemas/login-schema.ts`: Skema validasi Zod `loginSchema` (normalisasi email trim + lowercase dan validasi field wajib).
- `server/session.ts`: Pengelolaan sesi Stateful JWT (penandatanganan JWT HS256, verifikasi JWT, SHA-256 `sessionTokenHash` pada `user_sessions`, cookie `orca_session` bertanda `httpOnly`, `sameSite: 'lax'`, `secure` di lingkungan produksi, masa berlaku 7 hari, validasi sesi `getCurrentSession()`, dan penjaga halaman privat `requireSession()`).
- `server/authenticate-user.ts`: Normalisasi email, verifikasi `bcryptjs` (dengan dummy compare konstan untuk mencegah kebocoran user via *timing enumeration*), evaluasi kelayakan akun (`disabled`, `pending_verification`, `emailVerified`) hanya setelah kata sandi cocok, pembuatan sesi + cookie `httpOnly`, dan pemetaan error aman.
- `server/revoke-session.ts`: Revokasi sesi idempotent (`revokedAt = now()`) pada `user_sessions` dengan pembersihan cookie hanya setelah server mengonfirmasi revokasi; penanganan aman untuk sesi kedaluwarsa/tidak valid (A1), permintaan berulang (A2), dan kegagalan layanan (E1/E2).
- `actions/login-action.ts` & `actions/logout-action.ts`: Server Actions validasi ulang & eksekusi login/logout.
- `components/login-form.tsx` & `views/login-page.tsx`: Antarmuka Login Pola A, area sentuh minimal 48px, toggle mata kata sandi 48×48px, validasi format email saat `blur`, pembersihan galat saat mengetik, penanganan seluruh state error/warning/loading/success, serta banner notifikasi pasca-logout.
- `components/logout-button.tsx` & `components/user-profile-menu.tsx`: Komponen tombol `LogoutButton`, `LogoutConfirmModal` (*"Keluar dari akun?"* → *"Ya, Keluar"* / *"Batal"* / *"Coba Lagi"*), dan `UserProfileMenu` dropdown header dashboard sesuai `wf3-logout.md`.
- `views/dashboard-preview.tsx`: Tampilan area privat Pola B (sidebar 240px `#0B192C` + header profil + ringkasan sesi aktif) untuk verifikasi end-to-end redirect berbasis peran dan alur logout.
- `index.ts`: Ekspor client-safe untuk komponen, view, dan tipe login/logout.

**4. Rute Tipis (`app/`)**
- `app/login/page.tsx`: Rute tipis Login (otomatis redirect ke dashboard peran jika sesi sudah aktif; meneruskan `searchParams.reason` ke `LoginPageView`).
- `app/dashboard/[role]/page.tsx`: Rute tipis dashboard terproteksi `requireSession([expectedRole])` untuk `employee`, `company`, dan `individual`.

### 3. Status Verifikasi
- `npm run type-check`: ✅ Lolos (`tsc --noEmit` exit code 0).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 sukses mengompilasi `/`, `/register`, `/login` sebagai dynamic route, dan `/dashboard/[role]` sebagai dynamic route).
- Uji unit & integrasi database (`verifyAndCreateSession`, `validateSessionToken`, `revokeSessionByToken`, `loginSchema`): ✅ Lolos (`ALL_AUTH_UNIT_AND_DB_TESTS_PASSED`) — validasi input & normalisasi email, keseragaman error kredensial salah, penolakan akun `pending_verification`/`emailVerified: false`/`disabled` tanpa membuat sesi, login sukses 3 peran dengan `sessionTokenHash` ter-hash, revokasi sesi + penolakan replay token, idempotensi logout berulang, dan penanganan token kosong/tidak valid.
- Uji HTTP end-to-end terhadap server Next.js (`next start`): ✅ Lolos (`ALL_HTTP_AND_SESSION_CHECKS_PASSED`) — render `/login` + 3 banner `reason`, redirect 307 halaman privat tanpa sesi, akses 200 OK dashboard 3 peran dengan cookie `orca_session`, proteksi lintas peran, redirect `/login` saat sudah login, penolakan akses (307) setelah sesi dicabut, serta keutuhan data akun. Seluruh data uji dibersihkan otomatis.

---

## Sesi 3: 2026-11-23 — Implementasi Skema Database & Modul Register (PB-04)

### 1. Perintah Pengguna
> Baca dokumen register (us4, uf4, wf4, mo4) dan dt2-login. Susun skema database awal di `db/schema.prisma`, jalankan migrasi `init-auth`, rancang modul register di `modules/auth/`, dan rute tipis `app/register/page.tsx`. Tampilkan rencana sebelum menulis kode.

### 2. Perubahan yang Dilakukan

**1. Infrastruktur & Database**
- Pasang dependensi: `@prisma/client@^6`, `zod@^4`, `bcryptjs@^3`, `server-only`, `prisma@^6` (dev).
- Buat `db/schema.prisma` (7 model): `User`, `UserSession`, `RegistrationConsent`, `EmployeeRegistrationDetail`, `IndividualRegistrationDetail`, `Company`, `CompanyRegistrationRequest`.
- Jalankan `npx prisma migrate dev --name init-auth` → migrasi `20261122183650_init_auth`.
- Buat `.env`, `.env.example`; tambahkan `db/*.db*` ke `.gitignore`.
- Tambahkan scripts `db:generate`, `db:migrate`, `db:studio`, `postinstall` di `package.json` + kunci `prisma.schema`.
- Buat `shared/lib/prisma.ts` (singleton PrismaClient, server-only).

**2. Pindahkan Logo & Perbarui Tautan**
- Pindahkan `modules/landing_page/components/orca-logo.tsx` → `shared/components/brand/orca-logo.tsx`.
- Perbarui import di `landing-header.tsx`, `landing-footer.tsx`.
- Ubah tautan `/auth/register` → `/register` dan `/auth/login` → `/login` di `hero-section.tsx`, `cta-section.tsx`, `landing-header.tsx`, `landing-footer.tsx`.
- Hapus re-export logo dari `modules/landing_page/index.ts`.

**3. Modul `modules/auth/`**
- `types/register.ts` — tipe domain: AccountType, AccountStatus, RegisterFormValues, RegisterResult.
- `constants/register.ts` — microcopy wf4, dokumen persetujuan, status awal, pesan sukses/error.
- `constants/account-types.ts` — opsi jenis akun (ikon, label, deskripsi, CTA).
- `schemas/register-schema.ts` — discriminatedUnion Zod (email, ponsel E.164, password bcrypt-safe, field perusahaan).
- `lib/password-strength.ts` — indikator Lemah/Sedang/Kuat (UI saja).
- `server/password.ts` — hashPassword / verifyPassword (bcryptjs, cost 12), server-only.
- `server/register-account.ts` — transaksi Prisma ($transaction) + pemetaan error (EMAIL_TAKEN, SERVICE_UNAVAILABLE, SAVE_FAILED).
- `actions/register-action.ts` — server action: validasi ulang + catat IP/user-agent + panggil registerAccount.
- `components/auth-shell.tsx` — layout Pola A (panel kiri #0B192C + kartu form kanan).
- `components/account-type-picker.tsx` — radiogroup 3 kartu, keyboard nav, galat E1.
- `components/register-form.tsx` — formulir dinamis per peran, grup Perusahaan, banner info, loading.
- `components/password-field.tsx` — toggle Eye/EyeOff 48×48 + indikator kekuatan.
- `components/consent-checkbox.tsx` — checkbox persetujuan wajib + tautan dokumen.
- `components/form-alert.tsx` — banner error/info/success (A2, E3, E4).
- `components/register-success.tsx` — Layar 3: banner sukses + badge Menunggu Verifikasi + ringkasan.
- `views/register-page.tsx` — state machine pick → form → done, modal A1 lewat shared Modal.
- `index.ts` — barrel export.

**4. Rute Tipis**
- `app/register/page.tsx` — metadata + `<RegisterPageView />`.

### 3. Status Verifikasi
- `npm run type-check`: ✅ lolos.
- `npm run build`: ✅ lolos (`/` statis, `/register` statis).
- Uji integrasi (9 skenario): ✅ semua lolos — ketiga peran, normalisasi email, email duplikat, race condition, isolasi field peran, validasi server 5 kasus, rollback transaksi.
- Data uji dibersihkan setelah selesai.

---

## Sesi 1: 2026-11-23 — Standarisasi Arsitektur & Ekstraksi Design System (Tahap 1)

### 1. Perintah Pengguna
> Baca @GEMINI.md, @AGENTS.md, @product/general/tech-stack.md, dan @product/general/brand_guideline_orca_wealthtech.md.
> Tugas tahap 1:
> - Perbarui AGENTS.md (tanpa menghapus blok nextjs-agent-rules) dan product/general/tech-stack.md agar sesuai standar: app/ hanya rute tipis, kode fitur di modules/<fitur>/ berpasangan dengan product/<fitur>/, satu db/schema.prisma untuk semua fitur (schema-first), dan wajib mencatat ringkasan sesi ke project/prompt-log.md.
> - Ekstrak seluruh palet warna, tipografi, dan aturan styling dari brand_guideline_orca_wealthtech.md ke dalam konfigurasi Tailwind / globals.css dan komponen dasar di shared/ agar ke depan kita tidak perlu membaca file markdown guideline tersebut lagi.
> - Tampilkan rencana perubahan terlebih dahulu sebelum mengedit file.

### 2. Tindakan yang Dilakukan
1. **Pembaruan Aturan Agen & Arsitektur:**
   - Memperbarui `AGENTS.md` dengan menyematkan blok `<!-- nextjs-agent-rules -->`: mengunci prinsip *thin routes* pada `app/`, pengelompokan kode modular di `modules/<fitur>/` yang berpasangan 1:1 dengan `product/<fitur>/`, satu `db/schema.prisma` terpusat (*schema-first*), serta kewajiban pencatatan ke `project/prompt-log.md`.
   - Memperbarui `product/general/tech-stack.md` untuk mencerminkan App Router tipis, spesifikasi Prisma schema-first, Tailwind CSS, Google Fonts, serta aturan ergonomi sentuh minimum 48px.
2. **Setup Konfigurasi Next.js & Tailwind CSS:**
   - Membuat `package.json` dengan dependensi Next.js 14, React 18, TypeScript, Tailwind CSS, Lucide React, clsx, dan tailwind-merge.
   - Membuat `tsconfig.json` dengan path alias `@/*`.
   - Membuat `tailwind.config.ts` mengekstrak seluruh palet warna Orca (Primary `#0B192C`, Secondary `#1A5F7A`, Accent `#48CFCB`, Surface, Border, Ink, dan Semantic Status), font `Plus Jakarta Sans` & `Inter`, bayangan kustom, serta radius sudut.
   - Membuat `postcss.config.mjs` dan `app/globals.css` dengan CSS variables `--orca-*`, utilitas `.tabular-nums`, dan `.touch-target`.
   - Membuat `app/layout.tsx` dengan konfigurasi Google Fonts teroptimasi Next.js.
3. **Penyediaan Design System & Komponen di `shared/`:**
   - `shared/constants/brand.ts`: Master token dictionary, kamus mikrocopy baku Bahasa Indonesia ("Masuk", "Daftar Gratis", "Keluar Akun", dll.), dan konstanta layout.
   - `shared/lib/utils.ts`: Helper `cn()`.
   - `shared/lib/format.ts`: Helper `formatRupiah()` dan `formatPercentage()`.
   - `shared/components/ui/button.tsx`: Tombol dengan standar min-height 48px, radius 12px, varian primary/secondary/destructive, dan status loading/disabled.
   - `shared/components/ui/input.tsx`: Input field min-height 48px, radius 8px, border 1.5px, focus ring teal, error state, dan helper text.
   - `shared/components/ui/card.tsx`: Komponen kartu konten, kartu peran dengan elevasi halus dan status terpilih.
   - `shared/components/ui/badge.tsx`: Lencana status dan aksen B2B2C.
   - `shared/components/ui/modal.tsx`: Dialog konfirmasi untuk aksi destruktif atau peringatan dengan backdrop scrim 55%.
   - `shared/components/ui/typography.tsx`: Komponen tipografi DisplayHero, H1-H3, BodyLarge, BodyDefault, dan Caption.
4. **Inisialisasi Berkas Log:**
   - Membuat `project/prompt-log.md` sebagai catatan riwayat proyek.

### 3. Status Verifikasi
- Struktur file telah lengkap dan tersinkronisasi.
- Pengujian kompilasi/typecheck akan divalidasi dengan `npm install` dan pemeriksaan tipe.


---

## Sesi 2: 2026-11-23 — Implementasi Komponen UI Landing Page (Tahap 2 / PB-01)

### 1. Perintah Pengguna
> Baca @AGENTS.md dan seluruh dokumen di @product/landing_page/ (us1-landing page.md, uf1-landing page.md, wf1-landing page.md, mo1-Landing Page.html).
> Bangun komponen UI landing page di modules/landing_page/ dan hubungkan ke app/page.tsx menggunakan styling yang sudah diekstrak di shared/. Pastikan tampilan responsif di layar HP. Setelah selesai, jalankan npm run dev untuk memastikan tidak ada error, lalu catat aktivitas tahap 1 dan 2 ke project/prompt-log.md

### 2. Tindakan yang Dilakukan
1. **Analisis Kebutuhan & Dokumen Fitur PB-01:**
   - Membaca dan menelaah spesifikasi dari `product/landing_page/us1-landing-page.md`, `uf1-landing-page.md`, `wf1-landing-page.md`, dan `mo1-landing-page.html`.
   - Mengidentifikasi struktur seksi: Header (Sticky dengan mobile toggle & B2B2C badge), Hero Section (CTA "Daftar Gratis" & "Pelajari Layanan" + ilustrasi isometrik 3D finansial), Manfaat 3 Peran (Karyawan, Perusahaan, Customer Individu), Mengapa Orca (4 pilar: Terpercaya, Mudah Dijangkau, Ringkas, Transparan), Accordion FAQ (Pertanyaan Umum interaktif), CTA Akhir (Panel `#0B192C`), serta Footer.
2. **Pembangunan Komponen Modular di `modules/landing_page/`:**
   - `modules/landing_page/types/index.ts`: Definisi tipe data domain navigasi, manfaat, pilar, dan FAQ.
   - `modules/landing_page/constants/landing-data.ts`: Data teks dan konten landing page sesuai dokumen spesifikasi.
   - `modules/landing_page/components/orca-logo.tsx`: Komponen SVG resmi Logomark (paus Orca dinamis + 3 garis gelombang) dan Logotype (`orca WEALTHTECH` + pill badge `B2B2C`), mendukung mode terang dan gelap.
   - `modules/landing_page/components/landing-header.tsx`: Header sticky dengan navigasi responsif, tombol "Masuk" dan "Daftar Gratis" touch target minimal 48px, serta drawer menu navigasi mobile (< 1024px).
   - `modules/landing_page/components/hero-section.tsx`: Banner display hero, badge kategori, tombol aksi ganda, teks panduan pendaftaran akun, dan ilustrasi grafik isometrik 3D bertema palet merek.
   - `modules/landing_page/components/benefit-section.tsx`: Kartu manfaat interaktif 3 peran pengguna (`Briefcase`, `Building2`, `UserCheck`) dengan tautan anchor halus.
   - `modules/landing_page/components/why-section.tsx`: 4 kartu pilar merek dengan ikon Lucide (`ShieldCheck`, `Users`, `Route`, `Eye`).
   - `modules/landing_page/components/faq-section.tsx`: Accordion interaktif pertanyaan umum dengan kontrol sentuh minimal 48px, ikon toggle, serta fokus keyboard aksesibel.
   - `modules/landing_page/components/cta-section.tsx`: Panel CTA kontras bertema `#0B192C` dengan tombol "Daftar Gratis" aksen `#48CFCB` dan "Masuk" border putih.
   - `modules/landing_page/components/landing-footer.tsx`: Footer lengkap dengan logo reverse, tautan cepat, dan hak cipta.
   - `modules/landing_page/views/landing-page.tsx`: Penggabung seluruh seksi menjadi satu view landing page yang padu.
   - `modules/landing_page/index.ts`: Barrel export untuk modul landing page.
3. **Penyambungan ke Thin Route `app/page.tsx`:**
   - Membuat `app/page.tsx` sebagai entrypoint tipis yang mendelegasikan render ke `LandingPageView` dari `@/modules/landing_page`.
4. **Optimalisasi Font & Layout:**
   - Menyesuaikan `app/layout.tsx` dan `tailwind.config.ts` untuk memuat font Google secara elegan via stylesheet `@import` di `app/globals.css` dengan fallback sans-serif sistem agar kompatibel penuh pada environment terisolasi / build offline.

### 3. Status Verifikasi
- `npm run type-check`: Lolos tanpa kesalahan TypeScript (`tsc --noEmit` exit code 0).
- `npm run build`: Lolos 100% dengan Next.js 14.2.24 (halaman `/` ter-prerender statis sempurna).
- `npm run dev`: Teruji berjalan mulus (`Ready in 1879ms`) pada port lokal tanpa galat runtime.
