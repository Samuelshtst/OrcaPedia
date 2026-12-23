# Prompt Log

## 2026-12-18

- **Prompt pengguna:** Membaca dan memahami dokumen `prd.md`, `tech-stack.md`, `brand_guideline_orcapedia.md`, dan `AGENTS.md`.
- **Perubahan yang dilakukan:** Tidak ada perubahan kode atau struktur proyek. Membaca dokumen arsitektur, persyaratan produk, teknologi, dan identitas visual.
- **Status verifikasi:** Dokumen utama berhasil dibaca. Dokumen persona tersedia dengan nama [user_persona_orcapedia.md](/C:/OrcaPedia/product/general/user_persona_orcapedia.md) dan telah dibaca serta dipahami.

## 2026-12-18 — Implementasi Landing Page & Navigation

- **Prompt pengguna:** Membaca `@AGENTS.md` dan seluruh dokumen di `product/landing_page`, lalu mengerjakan fiturnya.
- **Perubahan yang dilakukan:** Menyiapkan fondasi Next.js App Router dengan TypeScript dan Tailwind; membuat rute tipis di `app/page.tsx`; mengimplementasikan landing page modular di `modules/landing_page/views/landing-page.tsx`; menambahkan komponen logo pada `modules/landing_page/components/brand-logo.tsx`; menerapkan state demo tamu/login, kuota, kesiapan finansial, filter tabel APERD, paket langganan, modal B2B, navigasi responsif, serta aset visual/brand.
- **Status verifikasi:** `npm run build` berhasil dan halaman utama mengembalikan HTTP 200 dari server pengembangan lokal.

## 2026-12-18 — Klasifikasi Tipe Produk PB

- **Prompt pengguna:** Menggolongkan PB-01 sampai PB-30 menjadi satu tipe produk berdasarkan `product/general/prd.md`, dengan contoh `PB-01 = landing_page`.
- **Perubahan yang dilakukan:** Menyusun pemetaan satu tipe produk snake_case untuk setiap PB, mengikuti nama fitur dan kelompok fitur pada PRD.
- **Status verifikasi:** Pemetaan 30 PB dicocokkan dengan Master Product Backlog dan deskripsi kelompok PB pada PRD.

## 2026-12-18 — Implementasi User Registration

- **Prompt pengguna:** Membaca `@prd.md` dan `@AGENTS.md`, lalu mengerjakan fitur `user_registration`.
- **Perubahan yang dilakukan:** Menambahkan rute tipis `/daftar` di `app/daftar/page.tsx` serta implementasi modular di `modules/user_registration/views/registration-page.tsx`. Fitur mencakup layout split desktop dan responsif mobile, data akun, deteksi Email/Nomor HP, aturan kata sandi live, persetujuan Syarat Penggunaan dan Privasi secara terpisah, validasi per field, OTP demo 6 digit dengan auto-advance/paste, timer, cooldown, batas percobaan, layar sukses, serta pembaruan tautan Daftar/Masuk pada landing page.
- **Status verifikasi:** `npm run build` berhasil dan menghasilkan rute `/daftar`; `curl.exe -I http://localhost:3000/daftar` mengembalikan HTTP 200. `npm run lint` tidak dapat dijalankan karena proyek belum memiliki `eslint.config.*` yang diperlukan ESLint 9; kegagalan ini merupakan konfigurasi linter, bukan galat build.

## 2026-12-18 — Implementasi User Login, Logout & Session Management

- **Prompt pengguna:** Membaca `@AGENTS.md` dan `@prd.md`, lalu mengerjakan fitur `user_login_logout_session_management`.
- **Perubahan yang dilakukan:** Menambahkan rute tipis `/masuk` dan `/dashboard`; mengimplementasikan halaman login modular, validasi identifier dan kata sandi, banner pending/suspended/perlu login/sesi berakhir/gagal sistem, pencatatan percobaan dan rate limit demo, toggle kata sandi, panel skenario demo, serta sesi browser demo lewat `sessionStorage` pada modul `modules/user_login_logout_session_management/views/`; menambahkan dashboard dengan countdown sesi, dialog konfirmasi logout, pencabutan sesi demo, dan toast keluar; memperbarui tautan Masuk pada landing page dan registrasi.
- **Status verifikasi:** `npm run build` berhasil dan menghasilkan rute `/masuk` serta `/dashboard`; server pengembangan mengembalikan HTTP 200 untuk `/masuk` dan `/dashboard`. `npm run lint` tidak dapat dijalankan karena proyek belum memiliki `eslint.config.*` yang diperlukan ESLint 9; kegagalan ini merupakan konfigurasi linter, bukan galat build.

## 2026-12-18 — Implementasi User Account Management

- **Prompt pengguna:** `Baca @AGENTS.md @prd.md , kerjakan fitur user_account_management`
- **Perubahan yang dilakukan:** Membaca aturan proyek, PRD, konteks umum, dan dokumen fitur yang tersedia; menambahkan rute tipis `/akun` dan halaman modular berisi profil, pengubahan kontak dengan OTP demo, preferensi komunikasi opt-in/opt-out beserta riwayat, serta guard sesi. Menautkan halaman akun dari menu dashboard dan menampilkan nama akun yang tersimpan di sesi. Semua perubahan akun dibatasi ke `sessionStorage` mode demo; integrasi database, pengiriman OTP, dan verifikasi benturan kontak produksi belum tersedia di proyek.
- **Status verifikasi:** `npm run build` berhasil, termasuk pemeriksaan TypeScript dan generasi rute `/akun`; `git diff --check` berhasil.

## 2026-12-18 — Implementasi Risk Profiling Assessment

- **Prompt pengguna:** Membaca `@AGENTS.md` dan `prd.md`, lalu mengerjakan fitur `risk_profiling_assessment`.
- **Perubahan yang dilakukan:** Menambahkan rute tipis `/asesmen` dan implementasi modular di `modules/risk_profiling_assessment/views/risk-profiling-assessment-page.tsx`. Fitur mencakup guard sesi, intro privasi dan versi kuesioner, enam pertanyaan pilihan tunggal, progres kelengkapan, indikator menyimpan dan gagal simpan, draft `IN_PROGRESS`, navigasi pertanyaan, tinjauan jawaban, dialog konfirmasi, submit atomik pada klien demo, serta status `SUBMITTED` read-only. Menautkan kartu profil risiko pada dashboard menuju `/asesmen`. Implementasi mengikuti bahasa Indonesia, palet brand, sentuhan minimum, keyboard radio, dan disclaimer PB-05; tidak menampilkan skor, kategori risiko, readiness, atau rekomendasi produk.
- **Status verifikasi:** `npm run build` berhasil dan menghasilkan rute `/asesmen`; `git diff --check` berhasil; server pengembangan lokal mengembalikan HTTP 200 untuk `/asesmen`.

## 2026-12-18 — Implementasi Risk Scoring & Classification

- **Prompt pengguna:** Membaca `@AGENTS.md` dan `prd.md`, lalu mengerjakan fitur `risk_scoring_classification`.
- **Perubahan yang dilakukan:** Membaca konteks umum, aturan Next.js, dan seluruh dokumen PB-06 yang tersedia; menambahkan rute tipis `/penilaian-risiko` serta implementasi modular di `modules/risk_scoring_classification/views/risk-scoring-classification-page.tsx`; membuat permukaan status pengguna tanpa skor atau kategori, stepper pemrosesan, state lambat/belum siap/gagal/draft, tombol retry idempoten, dan tautan ke pemrosesan dari layar submitted PB-05. Menambahkan konsol operator dengan tab Monitor Job, Ruleset, dan Detail Hasil; ruleset ditandai fixture/simulasi, band dapat divalidasi tanpa gap atau overlap, dan jawaban mentah tidak ditampilkan. Semua logika PB-06 pada implementasi ini memakai `sessionStorage` demo karena proyek belum memiliki Prisma/schema dan koneksi database yang terhubung.
- **Status verifikasi:** `npm run build` berhasil dengan pemeriksaan TypeScript dan rute `/penilaian-risiko`; server pengembangan lokal mengembalikan HTTP 200 untuk rute tersebut; `git diff --check` berhasil. `npm run lint` tidak dapat dijalankan karena proyek belum memiliki `eslint.config.*` yang diperlukan ESLint 9.

## 2026-12-18 — Implementasi Financial Readiness & Profile Result

- **Prompt pengguna:** `Baca @AGENTS.md @prd.md , kerjakan fitur financial_readiness_profile_result`.
- **Perubahan yang dilakukan:** Membaca PRD, aturan proyek, identitas visual, persona, serta seluruh dokumen yang tersedia untuk PB-07. Menambahkan rute tipis `/hasil-profil` dan implementasi modular di `modules/financial_readiness_profile_result/views/financial-readiness-profile-result-page.tsx`. Halaman menampilkan dua kartu terpisah untuk profil risiko dan kesiapan finansial, guard sesi/attempt, state pemrosesan dan penyelesaian asesmen, panduan belajar Level 1, ilustrasi alokasi aset interaktif berlabel edukatif, accordion transparansi hasil, disclaimer kepatuhan, footer, dan CTA belajar sticky mobile. Nilai kategori, readiness, serta persentase alokasi dibuat sebagai fixture simulasi dari jawaban demo dan diselaraskan dengan larangan dokumen bahwa kriteria final serta persentase belum ditetapkan PRD.
- **Status verifikasi:** `npm run build` berhasil dengan pemeriksaan TypeScript dan rute `/hasil-profil`; server pengembangan lokal mengembalikan HTTP 200 untuk rute tersebut; `git diff --check` berhasil. `npm run lint` tidak dapat dijalankan karena proyek belum memiliki `eslint.config.*` yang diperlukan ESLint 9.

## 2026-12-18 — Implementasi Dashboard & Personalized Learning Path

- **Prompt pengguna:** `Baca @AGENTS.md @prd.md , kerjakan fitur dashboard_personalized_learning_path`.
- **Perubahan yang dilakukan:** Membaca aturan proyek, PRD, persona, brand guideline, DT-08, WF-08, dan mockup PB-08. Mengubah rute tipis `/dashboard` agar memanggil view modular baru di `modules/dashboard_personalized_learning_path/views/dashboard-personalized-learning-path-page.tsx`. Implementasi menampilkan guard sesi, sapaan dan freshness, profil risiko serta kesiapan secara terpisah, progres belajar, kartu lanjut belajar, template learning path berversi, toggle jalur lengkap, kuota Level 2, paket/entitlement, state gagal muat, state belum asesmen, state belum siap, state kuota habis, varian Premium, disclaimer kepatuhan, navigasi desktop/sidebar, bottom nav mobile, dan panel skenario demo. Data tetap berbasis `sessionStorage` karena skema dan sumber PB-06/PB-07/PB-12/PB-14/PB-15/PB-20/PB-21 belum tersedia sebagai layanan database di proyek.
- **Status verifikasi:** `npm run build` berhasil dengan pemeriksaan TypeScript dan rute `/dashboard`; server pengembangan mengembalikan HTTP 200 untuk `/dashboard`; `git diff --check` berhasil.

## 2026-12-18 — Implementasi Education Article Management

- **Prompt pengguna:** `Baca @AGENTS.md @prd.md , kerjakan fitur education_article_management`
- **Perubahan yang dilakukan:** Membaca aturan proyek, PRD, brand guideline, tech stack, persona, dan seluruh artefak PB-09 yang tersedia (WF-09, DT-09, mockup, dan flowchart). Menambahkan katalog `/education`, detail artikel, serta editorial workflow modular untuk draft, review, publikasi berversi, revisi, riwayat, dan arsip; menambahkan fixture edukasi berlabel simulasi, filter topik/level, status gate akses, preview Level 3, disclosure sponsor, dan validasi klaim/sumber. Menghubungkan navigasi dashboard ke Education Center. RBAC, kuota/entitlement, progres, audit PB-30, dan penyimpanan database belum tersedia; perubahan konten disimpan sementara di `sessionStorage` sebagai demo dan tidak menggantikan layanan produksi. Dokumen US-09/UF-09 serta `db/schema.prisma` tidak tersedia di repo.
- **Status verifikasi:** `npm run build` berhasil dan menghasilkan `/education`, `/education/[slug]`, serta `/education/editorial`; smoke test browser memverifikasi gate akses tidak terverifikasi, preview Level 3 tanpa paragraf penuh di DOM, serta alur draft → review → publikasi sampai masuk katalog. `git diff --check` berhasil. `npm run lint` belum dapat berjalan karena ESLint 9 tidak menemukan `eslint.config.*`.

## 2026-12-18 — Implementasi Education Video Management

- **Prompt pengguna:** `Baca @AGENTS.md @prd.md , kerjakan fitur education_video_management`
- **Perubahan yang dilakukan:** Menambahkan katalog, detail/pemutar, dan workflow editorial video melalui rute tipis `/video`, `/video/[slug]`, dan `/video/editorial`; menyediakan fixture Level 1–3, subtitle/transkrip, gate akses demo, preview Level 3, validasi sumber/disclosure, status pemrosesan aset, riwayat versi, review, publikasi, dan arsip. Menambahkan tautan Video Edukasi dari Education Center serta penanda simulasi pemeriksaan hak penggunaan sumber eksternal. Seluruh state bersifat demo berbasis browser; backend, streaming, database, RBAC, kuota, progres tontonan, dan verifikasi hak produksi belum terintegrasi. Dokumen US-10/UF-10 dan `db/schema.prisma` tidak tersedia.
- **Status verifikasi:** `npm run build` berhasil dengan pemeriksaan TypeScript dan menghasilkan ketiga rute video; `/video` merespons HTTP 200; browser menguji pemutaran sampai posisi akhir 302 detik lalu replay berjalan kembali dari awal (posisi 5 detik setelah 800 ms); `git diff --check` berhasil. `npm run lint` tidak dijalankan karena konfigurasi ESLint proyek belum tersedia.

## 2026-12-18 — Tautan Logo Education Center

- **Prompt pengguna:** `/education logo orcapedia-nya jadi shortcut ke /#`
- **Perubahan yang dilakukan:** Membungkus logo OrcaPedia pada header Education Center dengan tautan Next.js menuju `/#`, tanpa mengubah penggunaan logo di halaman lain.
- **Status verifikasi:** `npm run build` dan `git diff --check` berhasil.

## 2026-12-18 — Implementasi Foundation Learning

- **Prompt pengguna:** `Baca @AGENTS.md @prd.md , kerjakan fitur foundation_learning`
- **Perubahan yang dilakukan:** Membaca aturan proyek, PRD, brand guideline, persona, tech stack, serta seluruh artefak PB-11 yang tersedia (WF-11, DT-11, dan mockup). Menambahkan rute tipis `/foundation`, `/foundation/[slug]`, dan `/foundation/editorial`; membuat tipe dan data 12 learning unit dalam 6 modul; mengimplementasikan katalog Foundation gratis-unlimited, filter format, toggle jalur belajar, banner konteks, kartu unit, halaman detail dengan akordeon artikel/video, navigasi unit, sidebar disclaimer, serta permukaan kurikulum/editorial dan modal susun unit. Implementasi mengikuti bahasa Indonesia, palet brand, font, minimum sentuh, akses keyboard dasar, dan larangan paywall/kuota pada Level 1.
- **Status verifikasi:** `npm run build` berhasil dengan pemeriksaan TypeScript dan menghasilkan rute `/foundation`, `/foundation/[slug]`, serta `/foundation/editorial`; smoke test mengembalikan HTTP 200 untuk `/foundation`, `/foundation/pengertian-dan-tujuan`, dan `/foundation/editorial`; `git diff --check` berhasil. `npm run lint` tidak dapat dijalankan karena proyek belum memiliki `eslint.config.*` yang diperlukan ESLint 9. Backend database, RBAC produksi, PB-14, dan penyimpanan kurikulum belum terhubung sehingga pengalaman PB-11 saat ini menggunakan data demo klien.

## 2026-12-18 — Implementasi Intermediate Learning

- **Prompt pengguna:** `Baca @AGENTS.md @prd.md , implement fitur intermediate_learning`
- **Perubahan yang dilakukan:** Membaca aturan proyek, konteks umum, PRD, serta artefak PB-12 yang tersedia; menambahkan rute tipis `/belajar/level-2` dan katalog/reader modular Level 2 dengan materi simulasi, filter topik/jalur belajar, dialog konfirmasi, artikel/video, re-access tanpa slot tambahan, kuota Free tiga unit unik, dan cooldown lima jam yang dimulai setelah unit ketiga. Menautkan dashboard dan Education Center ke Level 2, serta memperbarui WF-12/DT-12 untuk keputusan timer tersebut. Data kuota dan entitlement masih simulasi browser karena layanan backend dan skema database belum tersedia; tidak ada tabel database yang dibuat.
- **Status verifikasi:** Smoke test browser memverifikasi redirect saat belum login, konsumsi hanya setelah konfirmasi, perpindahan artikel/video dan re-access tanpa konsumsi ulang, cooldown setelah unit ketiga, reset demo yang dipercepat, serta akses unlimited subscriber saat layanan kuota gagal. `npm run build` dan `git diff --check` berhasil; `npm run lint` belum dapat dijalankan karena konfigurasi `eslint.config.*` belum tersedia. Backend database, RBAC produksi, PB-14, dan penyimpanan kurikulum belum terhubung sehingga pengalaman PB-11 saat ini menggunakan data demo klien.
## 2026-12-18 — Implementasi Advanced Learning

- **Prompt pengguna:** `Baca @AGENTS.md @prd.md , implementasikan fitur advanced_learning`
- **Perubahan yang dilakukan:** Membaca PRD, aturan proyek, konteks umum, serta dokumen PB-13 yang tersedia; menambahkan katalog dan detail Level 3 pada `/belajar/level-3` dengan delapan topik, filter akses/topik, preview terbatas, panel akses paket, disclaimer edukatif, serta tautan dari Education Center. Data unit hanya menyertakan fragmen preview; hak beli, kredit Plus, Premium, progres, media video, dan konfigurasi preview produksi tidak disimulasikan sebagai akses penuh karena layanan pemiliknya belum tersedia.
- **Status verifikasi:** `npm run build` berhasil dan menghasilkan rute katalog `/belajar/level-3` serta detail `/belajar/level-3/[slug]`; smoke test HTTP dan browser mengonfirmasi katalog, filter topik/akses, serta detail dengan preview terbatas; `git diff --check` berhasil.

## 2026-12-18 — Implementasi Learning Progress & Assessment

- **Prompt pengguna:** `Baca @AGENTS.md @prd.md , implementasikan fitur learning_progress_assessment`
- **Perubahan yang dilakukan:** Membaca aturan proyek, PRD, konteks umum, seluruh dokumen PB-14 yang tersedia (WF-14, DT-14, dan mockup), serta panduan App Router dan Client Components Next.js terpasang. Menambahkan rute `/belajar/progres/[slug]` dan modul PB-14 untuk progres artikel (baca ≥90% lalu konfirmasi), video (≥90% cakupan unik; lompatan dan tab latar tidak dihitung), kuis dua soal (lulus ≥70%), resume, riwayat/retake, expiry attempt idle 24 jam, state tamu/akses/versi, dan tautan dari Foundation/Dashboard. Penyimpanan dan grading di browser hanya simulasi lokal; `us14`/`uf14`, `db/schema.prisma`, serta backend belum tersedia, jadi belum ada tabel database atau sinkronisasi lintas perangkat.
- **Status verifikasi:** `npm run build` dan `git diff --check` berhasil; route dinamis PB-14 terbangun. Smoke test browser memverifikasi guest tidak menyimpan progres, completion artikel dan video pada ambang yang ditetapkan, seek tidak menambah coverage, hasil lulus/gagal dan retake kuis, reset versi dengan riwayat, state akses terkunci, serta navigasi dari Dashboard dan Foundation. `npm run lint` tidak dapat berjalan karena ESLint 9 tidak menemukan `eslint.config.*`.

## 2026-12-18 — Implementasi Subscription Package Management

- **Prompt pengguna:** `Baca @AGENTS.md @prd.md , implementasikan fitur subscription_package_management`
- **Perubahan yang dilakukan:** Membaca aturan proyek, PRD, dokumen umum, serta dokumen PB-15 yang tersedia (WF-15, DT-15, mockup, dan flowchart). Menambahkan rute tipis `/paket`, katalog simulasi berversi untuk Free/Basic/Plus/Premium beserta tujuh benefit, kartu dan tabel perbandingan responsif, detail aturan kuota/sesi, ketentuan renewal/upgrade/downgrade, dialog login/ringkasan/stale offer, state katalog gagal/tidak tersedia, serta handoff `packageVersionId` simulasi ke PB-17 melalui session storage. Menautkan katalog dari beranda dan dashboard. Skema Prisma, database, RBAC, katalog produksi, checkout, dan aktivasi entitlement belum tersedia di repo; halaman menandai harga dan alur sebagai simulasi dan tidak membuat order/pembayaran.
- **Status verifikasi:** `npm run build` dan `git diff --check` berhasil; rute `/paket` merespons HTTP 200. Uji browser memverifikasi katalog/matriks responsif, gate masuk untuk visitor, ringkasan upgrade, handoff versi simulasi tanpa membuat order atau pembayaran, detail FFS Lab, error katalog tanpa fallback harga dan retry, penawaran diperbarui, downgrade yang tidak mengklaim berhasil, serta paket berbayar nonaktif dengan Free tetap tersedia.

## 2026-12-18 — Ringkasan Chat Project OrcaPedia

- **Prompt pengguna:** `Buatlah ringkasan tiap chat project orcapedia ini kedalam dokumen .md`
- **Perubahan yang dilakukan:** Menyusun [ringkasan-chat-orcapedia.md](./ringkasan-chat-orcapedia.md) berisi ringkasan 19 sesi yang terdaftar untuk workspace OrcaPedia, termasuk tujuan, hasil utama, dan catatan verifikasi yang tercatat.
- **Status verifikasi:** Memeriksa daftar sesi workspace, membaca konteks chat, dan mencocokkan ringkasan fitur terhadap prompt log proyek. Dokumen Markdown ditinjau untuk memastikan tiap sesi terdaftar terwakili; tidak menjalankan build karena perubahan hanya dokumentasi.


## 2026-12-18 — Implementasi Premium Content Purchase (PB-16)

- **Prompt pengguna:** `Baca @[agents.md] dan @[product/general/prd.md] lalu implementasikan @[product/premium_content_purchase]`
- **Perubahan yang dilakukan:** Membaca `AGENTS.md`, `product/general/prd.md`, `tech-stack.md`, serta seluruh artefak `product/premium_content_purchase` (`dt16-premium-content-purchase.md`, `uf16-premium-content-purchase.md`, `wf16_Premium_Content_Purchase.md`). Membangun modul `modules/premium_content_purchase/` mencakup tipe domain DT-16 (`types/premium-content-purchase.ts`), katalog offer berversi (v1 Rp5.000, v2 Rp6.000 simulasi), handler fulfillment idempoten untuk event PB-19, dan penyimpanan state demo browser (`data/premium-content-purchase.ts`); komponen `AccessPanel` ("satu panel, banyak wajah" sesuai paket Visitor/Free/Basic aktif/Basic berakhir/Plus/Premium dan kondisi fail-closed/offer dijeda/materi ditahan/pending), `PurchaseDialogs` (konfirmasi pembelian, notice perubahan harga AF-07, handoff purchase intent PB-16→PB-17, skeleton verifikasi PB-19, hasil sukses + uji duplicate event idempotency AF-14, gagal/pending, dan konfirmasi kredit Plus PB-20), serta `PrototypeScenarioBar`; halaman `MyLibraryPage` (`views/my-library-page.tsx`) dengan rute tipis `/my-library` (`app/my-library/page.tsx`) yang menampilkan filter Semua/Aktif/Riwayat, status Aktif/Akses ditahan/Ditangguhkan/Dicabut, banner langganan berakhir, empty/error/skeleton state, dan navigasi bawah mobile. Mengintegrasikan PB-16 ke `/belajar/level-3` dan `/belajar/level-3/[slug]` (`modules/advanced_learning/views/advanced-learning-page.tsx`) termasuk bar harga sticky mobile serta tautan My Library pada Dashboard. Skema Prisma (`db/schema.prisma`), layanan produksi PB-17/PB-18/PB-19/PB-20, dan RBAC PB-30 belum tersedia di repo sehingga seluruh transaksi dan kepemilikan berjalan sebagai simulasi browser.
- **Status verifikasi:** `npm run build` berhasil (TypeScript lolos, rute `/my-library`, `/belajar/level-3`, dan `/belajar/level-3/[slug]` terbangun); `git diff --check` bersih; smoke test HTTP lokal mengembalikan HTTP 200 untuk `/my-library`, `/belajar/level-3`, dan `/belajar/level-3/analisis-fund-fact-sheet-lanjutan`.


## 2026-12-18 — Implementasi Subscription Checkout & Order Management (PB-17)

- **Prompt pengguna:** `Baca @[file:///c:/OrcaPedia/AGENTS.md] dan @[c:\OrcaPedia\product\general\prd.md] lalu implementasikan @[c:\OrcaPedia\product\subscription_checkout_order_management]`
- **Perubahan yang dilakukan:** Membaca `AGENTS.md`, `product/general/prd.md`, `brand_guideline_orcapedia.md`, `tech-stack.md`, serta seluruh artefak `product/subscription_checkout_order_management` (`dt17`, `wf17`, `mo17`, `fc17`). Membuat rute tipis `/checkout` (`app/checkout/page.tsx`) dan modul `modules/subscription_checkout_order_management/` meliputi: tipe domain DT-17 (`types/subscription-checkout.ts`) untuk `orders`, `order_items` (immutable snapshot 1 item/order), dan `order_status_history` (append-only); service layer simulasi (`data/subscription-checkout.ts`) dengan state transition matrix, idempotency create-order dan payment event, pemisahan Status Order (PB-17) dari Status Pembayaran (PB-19), serta dukungan handoff dari PB-15 dan PB-16; komponen UI (`components/order-status-badge.tsx`, `components/order-summary-sidebar.tsx`, `components/checkout-modals.tsx`) untuk chip status ganda, ringkasan order `tabular-nums`, Drawer Detail Order + timeline status, Modal Invoice & Receipt siap cetak ("Dokumen ini bukan faktur pajak"), Modal Batalkan Order, dan Modal Sesi Berakhir; serta halaman utama `views/subscription-checkout-page.tsx` dengan banner permanen `MODE DEMO / SIMULASI`, stepper 3 langkah, pemilih metode PB-18, instruksi QRIS/VA + countdown, simulasi hasil PB-19 (Sukses, Aktivasi Tertunda, Gagal, Kedaluwarsa, Mismatch/Late Payment → `REVIEW_REQUIRED`), dan tab Riwayat Order responsif. Menyambungkan tautan handoff ke `/checkout` dari dialog PB-15 (`/paket`) dan PB-16 (`purchase-dialogs.tsx`) serta menambahkan `@media print` di `app/globals.css`. Karena `db/schema.prisma` dan backend produksi PB-18/PB-19/PB-20 belum tersedia di repo, seluruh transaksi berjalan dalam mode simulasi berbasis `sessionStorage` tanpa memproses dana nyata.
- **Status verifikasi:** `npm run build` berhasil tanpa galat TypeScript dan menghasilkan rute `/checkout`; `git diff --check` bersih; smoke test `next start` + `curl.exe -I http://127.0.0.1:3017/checkout` mengembalikan `HTTP/1.1 200 OK`.


## 2026-12-18 — Implementasi Payment Method Management (PB-18)

- **Prompt pengguna:** `Baca @[file:///c:/OrcaPedia/AGENTS.md] dan @[c:\OrcaPedia\product\general\prd.md], lalu implementasikan @[c:\OrcaPedia\product\payment_method_management]`
- **Perubahan yang dilakukan:** Membaca `AGENTS.md`, `product/general/prd.md`, serta seluruh dokumen `product/payment_method_management` (`dt18-payment-method-management.md`, `wf18_payment_method_management.md`, `mo18_payment_method_management.html`). Membuat rute tipis `/metode-pembayaran` (`app/metode-pembayaran/page.tsx`) dan modul `modules/payment_method_management/` meliputi: tipe domain DT-18 (`types/payment-method.ts`) untuk `payment_methods`, `payment_method_provider_mappings`, dan `payment_method_status_history`; service layer katalog & mesin eligibility *fail-closed* (`data/payment-method-catalog.ts`) dengan seed 8 kanal target PRD berstatus `PLANNED`/`INACTIVE`, record `DEMO`/`SIMULATED` terpisah, filter order type/currency/environment/amount/effective window/capability/health freshness/approval, kontrak revalidasi TOCTOU PB-19, serta aksi Admin Console (RBAC Payment Ops / Compliance Reviewer / Tanpa izin → `PAYMENT_METHOD_PERMISSION_DENIED` + `SECURITY_EVENT`, 6 prasyarat aktivasi live, approval dua pihak, optimistic locking, pengubahan urutan tampil, dan riwayat append-only tanpa secret plaintext); komponen UI (`components/status-badges.tsx`, `components/payment-method-modals.tsx`, `components/user-payment-selector.tsx`, `components/admin-console-panel.tsx`); dan halaman utama `views/payment-method-management-page.tsx` dengan tab Checkout Pengguna (beserta sticky mobile bar dan kontrol prototipe Phase 1/Phase 2) dan Admin Console. Mengintegrasikan katalog & revalidasi PB-18 ke langkah Pembayaran di `/checkout` (`modules/subscription_checkout_order_management/views/subscription-checkout-page.tsx` & `data/subscription-checkout.ts`) disertai tautan ke `/metode-pembayaran`. Karena `db/schema.prisma`, secret manager, dan backend produksi PB-19/PB-30 belum tersedia di repo, penyimpanan menggunakan `sessionStorage` dengan label `DEMO / SIMULASI`.
- **Status verifikasi:** `npm run build` berhasil tanpa galat TypeScript dan menghasilkan rute `/metode-pembayaran` serta `/checkout`; `git diff --check` bersih; smoke test `next start` mengembalikan HTTP 200 untuk `/metode-pembayaran` dan `/checkout`.


## 2026-12-18 — Normalisasi `db/schema.prisma` (PB-01 s.d. PB-18), Fondasi Backend/Auth, & Penutupan Gap Wireframe di `modules/`

- **Prompt pengguna:** Membaca `AGENTS.md`, `product/general/prd.md`, `product/general/tech-stack.md`, dan seluruh isi `product/`, lalu mengatur normalisasi `db/schema.prisma` dari seluruh `dt*.md` serta menulis/melengkapi kode di `modules/` sesuai wireframe.
- **Perubahan yang dilakukan:**
  - Memasang `prisma@6`, `@prisma/client@6`, `zod`, `bcryptjs`, `@types/bcryptjs`, `jose`, dan `tsx` di `package.json`, serta menyiapkan `.env` (SQLite lokal `file:./dev.db`) dan `.env.example`.
  - Merancang satu skema terpusat [db/schema.prisma](file:///c:/OrcaPedia/db/schema.prisma) berisi **62 model/tabel ter-normalisasi** dari `DT-01` s.d. `DT-18` + `audit_logs` terpusat tanpa duplikasi tabel dan bebas sintaks khusus SQLite (kompatibel PostgreSQL Neon/Vercel; nama constraint panjang diberi `map:` eksplisit agar tidak melewati batas 63 karakter PostgreSQL). Menjalankan 2 migrasi SQLite (`20261218163728_init_orcapedia_pb01_to_pb18` dan `20261218165114_fix_pg_unique_constraint_names`) serta membuat [db/seed.ts](file:///c:/OrcaPedia/db/seed.ts) idempoten.
  - Membangun utilitas lintas modul di `shared/lib/` (`prisma.ts`, `auth.ts` JWT cookie `httpOnly` + `user_sessions` + `bcryptjs`, `contact.ts`, `audit.ts`, `format.ts`).
  - Menambahkan lapisan Zod schemas, service/API database pada `modules/<fitur>/` (`PB-02` s.d. `PB-18`), serta 23 thin API routes di `app/api/**`.
  - Melengkapi gap wireframe pada `modules/`:
    - **PB-02 & PB-03:** integrasi form Daftar/OTP & Masuk ke API DB/JWT `httpOnly`, state sudah masuk, banner error sistem, masking kontak OTP, resume akun `PENDING_VERIFICATION` langsung ke OTP.
    - **PB-05 & PB-06:** ringkasan jawaban terkunci read-only di layar submitted, perbaikan link header, panel demo skenario status pemrosesan, filter status Monitor Job, dan footer kepatuhan.
    - **PB-07 & PB-08:** mengarahkan CTA Level 1 ke `/foundation`, memperbaiki donut progres `0%` pada skenario belum asesmen, serta menyinkronkan sesi/logout dengan cookie `httpOnly` server.
    - **PB-09 & PB-12:** mengarahkan tautan paket ke `/paket` dan memperbaiki highlight active nav Level 2.
    - **PB-11:** memfungsikan penuh [foundation-editorial-panel.tsx](file:///c:/OrcaPedia/modules/foundation_learning/components/foundation-editorial-panel.tsx) (filter status, susun & urutkan media dengan validasi Level 1/tayang/READY/duplikat, modal Tinjau 4 rubrik, Riwayat versi, transisi status atomik, log audit), state unit tidak ditemukan, serta player simulasi video.
    - **PB-13:** menambahkan [preview-video-player.tsx](file:///c:/OrcaPedia/modules/advanced_learning/components/preview-video-player.tsx) (batas durasi + blokir seek + overlay akhir), [catalog-access-banner.tsx](file:///c:/OrcaPedia/modules/advanced_learning/components/catalog-access-banner.tsx) (7 varian hak akses di katalog), dan halaman [preview-config-page.tsx](file:///c:/OrcaPedia/modules/advanced_learning/views/preview-config-page.tsx) beserta thin route `/belajar/level-3/preview-config`.
    - **PB-14:** menghapus `correctOption` dari data klien [assessment-content.ts](file:///c:/OrcaPedia/modules/learning_progress_assessment/data/assessment-content.ts), memindahkan kunci jawaban & grading ke Server Action `"use server"` ([grade-quiz.ts](file:///c:/OrcaPedia/modules/learning_progress_assessment/actions/grade-quiz.ts)), dan merender komponen pelengkap **C3 SupplementaryRow**.
- **Status verifikasi:**
  - `npx prisma validate` lolos untuk `sqlite` dan terverifikasi lolos untuk `postgresql` (via salinan uji PG).
  - `npx prisma migrate dev` (2 migrasi) & `npx tsx db/seed.ts` (uji 2× idempoten) berhasil.
  - `npx tsc --noEmit` & `npm run build` berhasil (`46/46` halaman + 23 API routes).
  - Smoke test `next start` lokal mengembalikan HTTP 200 untuk 10 rute halaman utama/baru dan memverifikasi alur end-to-end DB: login JWT `httpOnly` → session → dashboard (`LP-GENERAL v2`) → risk assessment (6 pertanyaan) → submit → profile result (`CONSERVATIVE` + `BELUM_SIAP_BERINVESTASI` terpisah) → dashboard otomatis beralih ke `LP-READINESS v1` → kuota L2 (`3/3`) → PB-14 tanpa kebocoran `isCorrect` → PB-18 (`3` kanal simulasi, `0` kanal live fail-closed) → logout mencabut sesi.


## 2026-12-18 — Penambahan Favicon / Logo Tab Browser OrcaPedia

- **Prompt pengguna:** `Masukkan logo OrcaPedia` (dengan tangkapan layar tab browser tanpa favicon).
- **Perubahan yang dilakukan:** Menyalin logomark resmi [public/embedded-logo-1.png](file:///c:/OrcaPedia/public/embedded-logo-1.png) ke [app/icon.png](file:///c:/OrcaPedia/app/icon.png) serta menambahkan properti `icons` (`icon`, `shortcut`, `apple`) pada `metadata` di [app/layout.tsx](file:///c:/OrcaPedia/app/layout.tsx).
- **Status verifikasi:** `npm run build` berhasil dan rute `/icon.png` terbangun otomatis oleh Next.js App Router.


## 2026-12-19 — Tautan Logo OrcaPedia ke Landing Page pada Halaman Daftar & Masuk

- **Prompt pengguna:** `buat logo orcapedia linkto landing_page` (dengan tangkapan layar halaman Buat Akun OrcaPedia).
- **Perubahan yang dilakukan:** Membungkus komponen `<BrandLogo />` (desktop & mobile) dengan `<Link href="/" aria-label="OrcaPedia, ke beranda">` pada [registration-page.tsx](file:///c:/OrcaPedia/modules/user_registration/views/registration-page.tsx) dan [login-page.tsx](file:///c:/OrcaPedia/modules/user_login_logout_session_management/views/login-page.tsx) agar logo OrcaPedia langsung mengarah ke landing page (`/`).
- **Status verifikasi:** Pemeriksaan TypeScript (`npx tsc --noEmit`) dijalankan.


## 2026-12-19 — Arah Tautan Logo OrcaPedia Berbasis Status Login

- **Prompt pengguna:** `Mengenai logo orcapedia, - Jika belum login, arahkan ke landing page, - Jika sudah login, arahkan ke dashboard.`
- **Perubahan yang dilakukan:**
  - Membuat hook bersama [use-auth-status.ts](file:///c:/OrcaPedia/shared/lib/use-auth-status.ts) yang memeriksa status autentikasi via `GET /api/auth/session` (dengan deduplikasi permintaan per rute, penyegaran saat ganti rute/fokus jendela, dan fallback sesi demo lokal).
  - Memperbarui [brand-logo.tsx](file:///c:/OrcaPedia/modules/landing_page/components/brand-logo.tsx) agar secara default (`asLink = true`) merender `<Link>` menuju `/` saat belum login dan menuju `/dashboard` saat sudah login, lengkap dengan `aria-label` dinamis dan target sentuh minimum `48px`.
  - Menghapus wrapper `<Link>`, `<a>`, atau `<button>` statis pada 18 halaman view modul agar seluruh logo di header, sidebar, dan footer mengikuti aturan yang sama tanpa tautan bersarang, serta menambahkan `asLink={false}` pada logo pratinjau dokumen invoice/receipt di [checkout-modals.tsx](file:///c:/OrcaPedia/modules/subscription_checkout_order_management/components/checkout-modals.tsx).
- **Status verifikasi:** `npx tsc --noEmit` lolos tanpa galat, `git diff --check` bersih, dan `npm run build` berhasil membangun seluruh `47/47` halaman serta 23 API routes.


## 2026-12-19 — Implementasi Payment Processing & Verification (PB-19)

- **Prompt pengguna:** `Baca @[AGENTS.md] dan @[product/general/prd.md] , implementasikan@[c:\OrcaPedia\product\payment_processing_verification]`
- **Perubahan yang dilakukan:**
  - **Skema Database (`db/schema.prisma`):** Menambahkan 4 entitas baru DT-19 (`payment_attempts`, `payment_instructions`, `payment_provider_events`, `payment_status_history`) beserta 6 enum PB-19 dan relasi balik pada `User`, `Order`, `PaymentMethod`, dan `PaymentMethodProviderMapping` (tetap kompatibel dual-provider SQLite ↔ PostgreSQL tanpa atribut khusus, serta `provider = "postgresql"` siap deploy Vercel/Neon). Menambahkan migrasi SQLite lokal `20261219154755_add_pb19_payment_processing_verification` dan melengkapi seed kanal DEMO di `db/seed.ts` (QRIS, VA BCA/Mandiri/BRI/BNI/Bank Jago, GoPay aktif + ShopeePay `MAINTENANCE`, sementara 8 kanal LIVE tetap `PLANNED`/fail-closed).
  - **Modul Backend & Domain (`modules/payment_processing_verification/`):**
    - `types/payment-processing.ts` & `schemas/payment-processing.ts` (Zod).
    - `lib/crypto.ts` (enkripsi AES-256-GCM at-rest untuk instruksi pembayaran, HMAC-SHA256 webhook signature verification timing-safe, SHA-256 `payloadHash` & `requestFingerprint`, sanitasi payload log tanpa secret/PIN/OTP/raw body).
    - `lib/state-machine.ts` (state machine DT-19 §6 dengan proteksi *no-downgrade* dari `SUCCESS`, deteksi *stale/out-of-order*, *late payment*, dan `REVIEW_REQUIRED`).
    - `api/payments.ts` meliputi `handleGetPaymentContext`, `handleInitiatePayment` (cek ownership PB-17, revalidasi TOCTOU PB-18, idempotency + fingerprint guard, transisi atomik + sinyal ke PB-17), `handleProviderWebhook` (6 cek verifikasi server-side, deduplikasi `eventDedupeKey`, transisi PB-17 `PAYMENT_CONFIRMED`/`REVIEW_REQUIRED` tanpa aktivasi entitlement langsung di PB-19), `handlePaymentInquiry` (cooldown 8 detik, tidak menandai kedaluwarsa sepihak), dan `handleSimulateProviderEvent` (khusus `DEMO`).
  - **UI & Thin Routes:**
    - Rute tipis `app/pembayaran/page.tsx` dan 5 thin API routes (`app/api/payments/route.ts`, `initiate`, `webhook`, `inquiry`, `simulate`).
    - Komponen modular (`payment-status-badge.tsx`, `instruction-panel.tsx`, `result-and-receipt-panel.tsx`, `attempt-history-list.tsx`, `simulator-drawer.tsx`) dan view utama `views/payment-processing-page.tsx` mengikuti WF-19 & MO-19 (Banner DEMO, stepper 3 langkah, S1–S4, countdown `tabular-nums`, lencana status Amber/Slate/Teal tanpa merah, Ringkasan Pesanan read-only terpisah dari status pembayaran, 3 kartu kepercayaan, Simulator Drawer 6 cek, sticky CTA mobile, footer kepatuhan).
    - Menambahkan helper `formatDateTimeId` di `shared/lib/format.ts` serta tautan `Buka Pembayaran PB-19 →` dari `/checkout` (PB-17).
- **Status verifikasi:**
  - Migrasi SQLite lokal (`20261219154755_add_pb19_payment_processing_verification`) dan `npx tsx db/seed.ts` berhasil.
  - Smoke test end-to-end pada `next start` lokal (`http://127.0.0.1:3019`) lulus 11/11 skenario: `GET /pembayaran` (200), `GET /api/payments` tanpa sesi (401), login Raka, buat order PB-17, 8 metode DEMO (QRIS eligible, ShopeePay `MAINTENANCE`), inisiasi + `idempotentHit`, simulasi `INVALID_SIGNATURE` (`REJECTED_SIGNATURE`), `AMOUNT_MISMATCH` (`REJECTED_MISMATCH`), `SUCCESS` (`attempt=SUCCESS`, `order=PAYMENT_CONFIRMED`), `DUPLICATE_SUCCESS` (`DUPLICATE`), dan `OUT_OF_ORDER_PENDING` (`STALE` tanpa downgrade).
  - Skema dikembalikan ke `provider = "postgresql"`, `npx prisma validate` dan `npx prisma generate` lolos, `git diff --check` bersih, `npx tsc --noEmit` dan `npm run build` berhasil (`53/53` halaman statis + 28 API routes).


## 2026-12-19 — Implementasi Subscription Activation & Lifecycle Management (PB-20)

- **Prompt pengguna:** `Baca @[AGENTS.md] dan @[product/general/prd.md] , implementasikan @[product/subscription_activation_lifecycle_management]`
- **Perubahan yang dilakukan:**
  - **Skema Database (`db/schema.prisma`) & Seed (`db/seed.ts`):**
    - Menambahkan 4 entitas baru DT-20 (`user_subscriptions`, `subscription_periods`, `subscription_status_history`, `subscription_benefit_ledger`) beserta 8 enum PB-20 dan relasi balik pada `User`, `SubscriptionPackage`, `SubscriptionPackageVersion`, `Order`, dan `OrderItem` (kompatibel dual-provider SQLite ↔ PostgreSQL, dengan `provider = "postgresql"` siap produksi Vercel/Neon).
    - Menjalankan migrasi SQLite lokal `20261219160518_add_pb20_subscription_activation_lifecycle` dan menambahkan `seedDefaultSubscriptions` idempoten pada `db/seed.ts` (Free default untuk Raka & Nadia, Plus aktif + ledger 3 kredit untuk Dimas).
  - **Engine Domain & API (`modules/subscription_activation_lifecycle_management/`):**
    - `types/subscription-lifecycle.ts`, `schemas/subscription-lifecycle.ts` (Zod), dan `lib/calendar-month.ts` (algoritma 1 bulan kalender deterministik untuk EOM & tahun kabisat, interval `startsAt <= now < endsAt`, format WIB dari UTC).
    - `lib/lifecycle-engine.ts` meliputi `assignFreeSubscription` (idempoten, no-expiry, tanpa period row), `fulfillSubscriptionOrder` (validasi PB-17/PB-19, isolasi lingkungan DEMO/LIVE, idempotency, renewal manual tanpa menimpa period lama, guard `UPGRADE` ditahan `REVIEW_REQUIRED`, grant 3 kredit Plus idempoten, ACK `COMPLETED` ke PB-17), `evaluateSubscriptionEntitlement` (fail-closed terhadap waktu server meski worker terlambat), `redeemSubscriptionCredit` (atomik & idempoten), `runExpiryReconciliation` (penutupan sisa kredit Plus non-rollover), dan `executeAdminLifecycleAction` (RBAC `ADMIN`/`PAYMENT_OPS`).
    - `api/subscriptions.ts` dan 5 thin API routes di `app/api/subscriptions/` (`route.ts`, `fulfill`, `entitlement`, `credits/redeem`, `lifecycle`).
  - **Antarmuka UI (`/akun/langganan`) & Integrasi:**
    - Rute tipis `app/akun/langganan/page.tsx`, view utama `views/subscription-lifecycle-page.tsx`, data pratinjau skenario demo `data/demo-scenarios.ts`, serta 6 komponen modular (`status-badge.tsx`, `period-bar.tsx`, `activation-stepper.tsx`, `benefit-matrix.tsx`, `credit-ledger-card.tsx`, `history-timeline.tsx`, `renew-modal.tsx`) mengikuti WF-20 & MO-20 (Banner DEMO + pemilih skenario, StatusBadge tanpa merah, PeriodBar inklusif/eksklusif WIB, RenewalModeBadge manual tanpa auto-renew, ActivationStepper yang mengabaikan `?success=true`, BenefitMatrix PB-15, CreditLedger Plus non-rollover, HistoryTimeline append-only, kartu My Library PB-16, fail-closed error state, dan footer kepatuhan OJK).
    - Menambahkan tautan `Langganan Saya` pada `/akun` dan tombol `Kelola & Aktifkan Langganan` pada bukti pembayaran terverifikasi `/pembayaran`.
- **Status verifikasi:**
  - Migrasi SQLite lokal (`20261219160518_add_pb20_subscription_activation_lifecycle`) dan `npx tsx db/seed.ts` berhasil.
  - Uji integrasi domain PB-20 (`verify-pb20.ts`) lulus 5/5 grup uji: kalender bulan EOM/kabisat & start-inclusive/end-exclusive, `AssignFreeSubscription` idempoten, `evaluateSubscriptionEntitlement` aktif & fail-closed saat expired, `RedeemSubscriptionCredit` atomik & idempoten, `FulfillSubscriptionOrder` + duplicate idempotency + ACK PB-17 `COMPLETED` + admin `SUSPEND`/`REINSTATE` + `runExpiryReconciliation` (penutupan sisa kredit Plus jadi 0 tanpa rollover).
  - Skema dikembalikan ke `provider = "postgresql"`, `npx prisma validate`, `npx prisma generate`, `npx tsc --noEmit`, dan `npm run build` berhasil tanpa galat.


## 2026-12-19 — Implementasi FFS Lab Access Management (PB-21)

- **Prompt pengguna:** `Baca @[AGENTS.md] dan @[product/general/prd.md] , implementasikan @[product/ffs_lab_access_management]`
- **Perubahan yang dilakukan:**
  - **Skema Database (`db/schema.prisma`) & Migrasi:**
    - Menambahkan 2 entitas baru DT-21 (`ffs_lab_sessions` dan `ffs_lab_usage_ledger`) beserta 2 enum baru (`FfsLabSessionStatus`, `FfsLabUsageEntryType`) dan relasi balik pada `User`, `SubscriptionPackageVersion`, `UserSubscription`, serta `SubscriptionPeriod` tanpa menduplikasi tabel milik PB-02/PB-15/PB-20/PB-22/PB-24.
    - Menjalankan migrasi SQLite lokal `20261219162041_add_pb21_ffs_lab_access_management`, lalu mengembalikan `provider = "postgresql"` agar siap produksi Vercel/Neon.
  - **Engine Domain & API (`modules/ffs_lab_access_management/`):**
    - `types/ffs-lab-access.ts`, `schemas/ffs-lab-access.ts` (Zod), `data/simulated-products.ts` (4 produk simulasi FFS stub PB-22/PB-24), dan `data/demo-scenarios.ts` (8 skenario pratinjau DEMO WF-21/MO-21).
    - `lib/access-engine.ts` meliputi `evaluateFfsLabAccess` (server-side fail-closed terhadap PB-15/PB-20 dan net usage ledger per `subscription_period_id` tanpa rollover), `expireIdleFfsLabSessions` (idle timeout 30 menit berbasis waktu server), `createFfsLabSession` (idempoten, status `INITIALIZING` tanpa debit kuota), `markFfsLabWorkspaceReady` (idempoten via `readyEventRef` + `debitDedupeKey`, transaksi atomik debit `+1` khusus Plus saat READY, guard race condition `QUOTA_EXHAUSTED`, dan aktivasi Premium `FULL` tanpa debit Plus), `markFfsLabSessionFailed` (tanpa debit), `touchFfsLabSession` (owner check, idle timeout 30 menit, revalidasi PB-20 → `REVOKED` `SUBSCRIPTION_EXPIRED` tanpa grace period), `closeFfsLabSession` (`COMPLETED` tanpa mengembalikan kuota), dan `adjustFfsLabUsage` (RBAC Admin/Payment Ops, append-only compensating entry + audit log PB-30).
    - `api/ffs-lab.ts` dan 7 thin API routes di `app/api/ffs-lab/` (`route.ts`, `sessions/route.ts`, `sessions/[id]/ready`, `fail`, `touch`, `close`, dan `usage/adjust`).
  - **Antarmuka UI (`/ffs-lab`) & Integrasi:**
    - Rute tipis `app/ffs-lab/page.tsx`, view utama `views/ffs-lab-access-page.tsx`, dan 5 komponen modular (`session-status-badge.tsx`, `access-gate-panel.tsx`, `quota-confirm-modal.tsx`, `workspace-panel.tsx`, `quota-and-history-sidebar.tsx`) mengikuti WF-21 & MO-21 (7 varian Access Gate, radio card 4 produk FFS `min-h-[48px]`, modal konfirmasi kuota Plus, workspace `INITIALIZING`/`ACTIVE` split-pane dengan countdown idle `mm:ss` `.tabular-nums`, simulator DEMO, meter kuota 3 segmen, accordion "Apa itu 1 sesi?" terbuka default, riwayat sesi + ledger append-only, dan footer kepatuhan Navy).
    - Menautkan `/ffs-lab` dari kartu Paket Langganan di Dashboard (`dashboard-personalized-learning-path-page.tsx`) dan matriks benefit di `/akun/langganan` (`benefit-matrix.tsx`).
- **Status verifikasi:**
  - Migrasi SQLite lokal (`20261219162041_add_pb21_ffs_lab_access_management`) berhasil.
  - Uji integrasi domain PB-21 (`verify-pb21.ts`) lulus 11/11 skenario DT-21 §14 (Free deny, Plus `INITIALIZING` + idempotency tanpa debit, Failed load tanpa debit, READY atomik + duplicate READY idempoten, Cross-user 403, Close manual tanpa kembalikan kuota, Idle timeout >30 menit `EXPIRED`, Race condition 1 slot tersisa + blokir 3/3, Subscription expiry `REVOKED` tanpa grace period, dan Admin adjustment append-only).
  - Skema dikembalikan ke `provider = "postgresql"`, `npx prisma validate`, `npx prisma generate`, `npx tsc --noEmit`, `git diff --check`, dan `npm run build` (`63/63` halaman + 7 API route PB-21) lulus tanpa galat.


## 2026-12-19 — Implementasi FFS Explorer & Interactive Breakdown (PB-22)

- **Prompt pengguna:** `Baca @[AGENTS.md] dan @[product/general/prd.md], implementasikan @[product/ffs_explorer_interactive_breakdown]`
- **Perubahan yang dilakukan:**
  - **Skema Database (`db/schema.prisma`) & Seed (`db/seed.ts`):**
    - Menambahkan 5 entitas baru sesuai DT-22 (`ffs_source_documents`, `ffs_snapshots`, `ffs_metric_values`, `ffs_asset_allocations`, `ffs_top_holdings`) beserta 6 enum baru (`FfsSourceType`, `FfsDocumentStatus`, `FfsSnapshotStatus`, `FfsQualityStatus`, `FfsComponentStatus`, `FfsEnvironment`) dan relasi balik pada `User`, tanpa menduplikasi master produk PB-24 maupun tabel sesi/kuota PB-21.
    - Menjalankan migrasi SQLite lokal `20261219163418_add_pb22_ffs_explorer_interactive_breakdown`, menambahkan fungsi seed idempoten `seedFfsExplorerData` pada `db/seed.ts` (mencakup 5 produk simulasi: snapshot normal multi-periode, 2 snapshot `DRAFT`/`REJECTED` tersembunyi, snapshot `PARTIAL`, alokasi berjumlah `99,8%`, snapshot `OUTDATED` > 60 hari, dokumen sumber gagal dibuka, dan produk tanpa snapshot), lalu mengembalikan `provider = "postgresql"` agar siap produksi Vercel/Neon.
  - **Engine Domain & Kontrak API (`modules/ffs_explorer_interactive_breakdown/`):**
    - `types/ffs-explorer.ts`, `schemas/ffs-explorer.ts` (Zod), `data/component-explanations.ts` (controlled explanation registry 3 lapis tanpa duplikasi tabel CMS), `data/product-catalog-ref.ts` (referensi read-only ke produk PB-24/PB-21), dan `data/demo-scenarios.ts`.
    - `lib/explorer-engine.ts` meliputi `validateActiveFfsLabSession` (validasi runtime sesi aktif PB-21, owner, idle 30 menit, dan langganan PB-20), `listPublishedFfsSnapshots` (khusus `PUBLISHED` + isolasi environment + hitung freshness 60 hari), `getFfsExplorerSnapshot` (konsistensi 1 `snapshot_id`, guard cross-product & cross-environment, tanpa auto-fill 0 maupun auto-normalisasi alokasi), `getFfsComponentDetail`, `resolveFfsSourceDocument` (validasi allowlist HTTPS anti-SSRF, tidak membocorkan `storageObjectKey`), `ingestAndValidateFfsSnapshot` (validasi semantik ketat RBAC Admin/Content Manager), `publishFfsSnapshot` (atomik + *immutability guard* + audit log PB-30 RBAC Admin/Reviewer), dan `getPublishedFfsDataForAnalysis` (kontrak input fakta murni untuk PB-23).
    - `api/ffs-explorer.ts` dan 6 *thin API routes* di `app/api/ffs-explorer/` (`route.ts`, `snapshots/[id]`, `snapshots/[id]/components/[code]`, `documents/[id]/resolve`, `admin/snapshots`, dan `admin/snapshots/[id]/publish`).
  - **Antarmuka UI (`/ffs-lab/explorer`) & Integrasi PB-21:**
    - *Thin route* `app/ffs-lab/explorer/page.tsx`, view utama `views/ffs-explorer-page.tsx`, dan 4 komponen modular (`explorer-badges.tsx`, `component-inspector.tsx`, `snapshot-tabs.tsx`, `explorer-modals.tsx`) mengikuti WF-22 & MO-22 (Banner DEMO + pemilih skenario, indikator sesi aktif & countdown idle `mm:ss` `.tabular-nums`, toolbar pilih Produk & Snapshot, strip metadata chip + alert Amber `OUTDATED`/`Parsial`, 5 tab komponen `Ringkasan`, `Alokasi aset`, `Top holdings`, `Kinerja (laporan FFS)`, `Sumber`, inspektur penjelasan 3 lapis di kanan / *bottom sheet* di mobile, modal dokumen sumber & modal batas fitur PB-23, *skeleton loader*, target sentuh `min-h-[48px]`, dan footer kepatuhan Navy).
    - Menambahkan tombol `Buka FFS Explorer Penuh →` pada *active workspace* PB-21 (`modules/ffs_lab_access_management/components/workspace-panel.tsx`).
- **Status verifikasi:**
  - Migrasi SQLite lokal (`20261219163418_add_pb22_ffs_explorer_interactive_breakdown`) dan `npx tsx db/seed.ts` berhasil.
  - Uji integrasi domain PB-22 (`verify-pb22.ts`) lulus 13/13 skenario DT-22 §14 (guard tanpa sesi PB-21, list `PUBLISHED` & sembunyikan `DRAFT`/`REJECTED`, snapshot normal + Expense Ratio `1,25%` exact, produk tanpa FFS, `PARTIAL` tanpa nilai 0, alokasi `99,8%` warning tanpa auto-normalize, `OUTDATED` > 60 hari, blokir akses langsung `DRAFT`/`REJECTED`, blokir cross-product, isolasi cross-environment `LIVE` vs `DEMO`, document resolver + unavailable doc + anti-SSRF allowlist, admin ingest validation + publish atomik + *immutability guard*, dan kontrak fakta murni PB-23).
  - Skema dikembalikan ke `provider = "postgresql"`, `npx prisma validate`, `npx prisma generate`, `npx tsc --noEmit`, dan `npm run build` (`66/66` halaman + 6 API route PB-22) lulus tanpa galat.


## 2026-12-19 — Implementasi FFS Analysis, Comparison & Simulation Tools (PB-23)

- **Prompt pengguna:** `Baca @[AGENTS.md] dan @[product/general/prd.md], implementasikan @[product/ffs_analysis_comparison_simulation_tools]`
- **Perubahan yang dilakukan:**
  - **Skema Database (`db/schema.prisma`) & Seed (`db/seed.ts`):**
    - Menambahkan 8 entitas baru sesuai DT-23 (`fund_nav_observations`, `ffs_analysis_runs`, `ffs_analysis_run_snapshots`, `ffs_analysis_metric_results`, `dca_simulations`, `dca_simulation_points`, `sonar_scenario_runs`, `sonar_scenario_results`) beserta 13 enum baru dan relasi balik pada `User`, `FfsLabSession`, dan `FfsSnapshot`, tanpa menduplikasi master produk PB-24, snapshot PB-22, sesi/kuota PB-21, maupun CMS PB-30.
    - Menjalankan migrasi SQLite lokal `20261219165206_add_pb23_ffs_analysis_comparison_simulation_tools`, menambahkan fungsi seed idempoten `seedFfsAnalysisNavData` (seri NAB historis `DEMO` terverifikasi untuk 4 produk PB-22 dan 1 produk tanpa seri NAB untuk skenario `NOT_CALCULABLE`), lalu mengembalikan `provider = "postgresql"` agar siap produksi Vercel/Neon.
  - **Engine Domain & API (`modules/ffs_analysis_comparison_simulation_tools/`):**
    - `types/ffs-analysis.ts`, `schemas/ffs-analysis.ts` (Zod), dan `data/sonar-insights.ts` (stub read-only PB-30 untuk Market Pulse, Monthly FFS & DCA Radar, dan Horizon Calibration).
    - `lib/analysis-engine.ts` meliputi `evaluateFfsLabToolAccess` (delegasi runtime PB-21 & cek benefit PB-15 `FFS_LAB`/`ADVANCED_SIMULATION`/`SONAR_PREMIUM_INSIGHT`), `queryHistoricalNavSeries` (isolasi environment & `VERIFIED`), `createPerformanceRiskRun` (Cumulative, Annualized ≥365 hari, Volatilitas harian × √252, Max Drawdown peak/trough, Sharpe selalu `NOT_CALCULABLE`, deteksi gap `PARTIAL`), `createFfsComparisonRun` (2–3 produk snapshot `PUBLISHED`, deteksi beda tanggal `⚑`, urutan netral), `createHistoricalTrackingRun` (delta absolut/relatif & `NOT_COMPARABLE`), `createDcaSimulation` (kebijakan hari bursa berikutnya maks. 5 hari, blokir tanpa seri NAB + opsi dataset DEMO ilustratif), `createSonarScenarioRun` (batas shock server-side, guard Premium untuk `ADVANCED_SIMULATION`), `getFfsAnalysisRunResult` (owner check & isolasi `DEMO`/`LIVE`), `listPublishedSonarInsights` (menyaring `WITHDRAWN`), dan `ingestHistoricalNavDataset` (RBAC Admin/Content Manager + proteksi duplikat).
    - `api/ffs-analysis.ts` dan 6 *thin API routes* di `app/api/ffs-analysis/` (`route.ts`, `runs`, `runs/[id]`, `dca`, `sonar`, `admin/nav-ingest`).
  - **Antarmuka UI (`/ffs-lab/analysis`) & Integrasi PB-21/PB-22:**
    - *Thin route* `app/ffs-lab/analysis/page.tsx`, view utama `views/ffs-analysis-page.tsx`, dan 6 komponen modular (`analysis-badges.tsx`, `nav-line-chart.tsx`, `methodology-inspector.tsx`, `tool-performance-risk.tsx`, `tool-comparison-tracking.tsx`, `tool-dca-simulator.tsx`, `tool-sonar-pulse.tsx`) mengikuti WF-23 & MO-23 (Banner DEMO, split-pane 3 kolom desktop + rail scroll & bottom sheet mobile, 6 alat + Riwayat Run, grafik SVG interaktif hover/touch, Inspektur Metodologi, `.tabular-nums`, `min-h-[48px]`, disclaimer edukatif, dan footer kepatuhan Navy).
    - Menghubungkan tautan dari workspace PB-21 (`modules/ffs_lab_access_management/components/workspace-panel.tsx`) dan modal PB-22 (`modules/ffs_explorer_interactive_breakdown/views/ffs-explorer-page.tsx`) menuju `/ffs-lab/analysis`.
- **Status verifikasi:**
  - Migrasi SQLite lokal (`20261219165206_add_pb23_ffs_analysis_comparison_simulation_tools`) dan `npx tsx db/seed.ts` berhasil.
  - Uji integrasi domain PB-23 (`verify-pb23.ts`) lulus 13/13 skenario DT-23 §14 (guard tanpa sesi PB-21, aktivasi sesi Plus & blokir Advanced Simulation, Performance/Risk `COMPLETED` + Sharpe `NOT_CALCULABLE`, periode <365 hari Annualized `NOT_CALCULABLE`, gap observasi `PARTIAL`, produk tanpa NAB + opsi DEMO ilustratif, DCA historis + pergeseran hari libur + idempotency retry, Comparison beda tanggal, Historical Tracking delta + `NOT_COMPARABLE`, Sonar Guard vs Advanced Simulation 403, owner check 403 & isolasi `DEMO`/`LIVE`, penyaringan konten `WITHDRAWN`, dan unique constraint ingest NAB 409).
  - Skema dikembalikan ke `provider = "postgresql"`, `npx prisma validate`, `npx prisma generate`, `npx tsc --noEmit`, dan `npm run build` (`72/72` halaman + 6 API route PB-23) lulus tanpa galat.


## 2026-12-20 — Implementasi Mutual Fund Product Catalogue (PB-24)

- **Prompt pengguna:** `Baca @[AGENTS.md] dan @[product/general/prd.md], implementasikan @[product/mutual_fund_product_catalogue]`
- **Perubahan yang dilakukan:**
  - **Skema Database (`db/schema.prisma`) & Seed (`db/seed.ts`):**
    - Menambahkan 3 entitas baru sesuai DT-24 (`investment_managers`, `mutual_fund_products`, `product_data_sources`) beserta 7 enum baru (`MutualFundCategoryCode`, `InvestmentManagerStatus`, `MutualFundCatalogueStatus`, `CatalogueDataMode`, `CatalogueEnvironment`, `ProductDataSourceType`, `ProductDataSourceReviewStatus`) dan relasi balik pada `User`, tanpa menduplikasi data FFS (PB-22), NAV historis (PB-23), availability APERD (PB-27), maupun audit log (PB-30).
    - Menjalankan migrasi SQLite lokal `20261219171157_add_pb24_mutual_fund_product_catalogue`, menambahkan fungsi seed idempoten `seedMutualFundCatalogueData` (4 MI simulasi aktif + 1 MI nonaktif + 12 produk `DEMO` terbit di 4 kategori `RDPU`, `RDPT`, `RD_CAMPURAN`, `RD_SAHAM` beserta provenance terverifikasi, serta fixture `DRAFT`, `INACTIVE`, `ARCHIVED`, sumber `EXPIRED`, dan isolasi `LIVE`), lalu mengembalikan `provider = "postgresql"` agar siap produksi Vercel/Neon.
  - **Engine Domain & API (`modules/mutual_fund_product_catalogue/`):**
    - `types/catalogue.ts`, `schemas/catalogue.ts` (Zod), dan `lib/catalogue-engine.ts` mencakup `listMutualFundProducts` (filter `PUBLISHED` + MI `ACTIVE` + source `VERIFIED` belum kedaluwarsa + isolasi `environment`/`dataMode` server-side + pencarian produk/MI + sort netral deterministik dengan tie-breaker `id` + pagination stabil), `getMutualFundProductCatalogueFilters` (hanya MI eligible), `getMutualFundProductReference` (kontrak read-only canonical UUID + revalidasi EF-14 + pemisahan tanggal `data_as_of`/`retrieved_at`/`verified_at`/`updated_at`), `createOrUpdateInvestmentManager` & `createOrUpdateMutualFundProduct` (RBAC, anti-SSRF HTTPS, deteksi duplikat tanpa auto-merge, canonical UUID immutable), `publishMutualFundProduct` (blokir tanpa source terverifikasi), serta `archiveMutualFundProduct` (lifecycle tanpa hard delete + audit log PB-30).
    - `api/catalogue.ts` dan 7 *thin API routes* di `app/api/catalogue/` (`route.ts`, `filters`, `[id]`, `admin/managers`, `admin/products`, `admin/products/[id]/publish`, `admin/products/[id]/archive`).
  - **Antarmuka UI (`/katalog`) & Integrasi Navigasi:**
    - *Thin route* `app/katalog/page.tsx`, view utama `views/mutual-fund-catalogue-page.tsx`, dan 4 komponen modular (`catalogue-badges.tsx`, `product-card.tsx`, `catalogue-states.tsx`, `catalogue-modals.tsx`) mengikuti WF-24 & MO-24 (akses publik Visitor/Registered, banner `DEMO / SIMULASI`, kontrol simulasi prototipe, tab 4 kategori + `Semua` dengan navigasi panah keyboard dan jumlah `.tabular-nums`, pencarian maks. 80 karakter, filter MI eligible, sort netral dengan catatan metodologi, chip filter aktif + Reset, kartu produk tanpa angka NAB/AUM/return karangan, modal handoff PB-25 dengan revalidasi visibilitas EF-14, modal info APERD PB-27, slot `Konten Sponsor` terpisah, CTA PB-26, skeleton/empty/error state terpisah, target sentuh `min-h-[48px]`, dan footer kepatuhan OJK).
    - Memperbarui tautan menu `Katalog Produk` (desktop) dan `Katalog` (mobile) pada Dashboard (`modules/dashboard_personalized_learning_path/views/dashboard-personalized-learning-path-page.tsx`) menuju `/katalog`.
- **Status verifikasi:**
  - Migrasi SQLite lokal (`20261219171157_add_pb24_mutual_fund_product_catalogue`) dan `npx tsx db/seed.ts` (uji 2× idempoten) berhasil.
  - Uji integrasi domain PB-24 (`verify-pb24.ts`) lulus 9/9 grup uji DT-24 §13 (isolasi `DEMO`/`LIVE`, penyaringan `DRAFT`/`INACTIVE`/`ARCHIVED`/`EXPIRED`, filter kategori & MI eligible, pencarian produk/MI & kombinasi AND, sort deterministik & pagination stabil tanpa duplikat, canonical reference & pemisahan tanggal provenance, RBAC 403, anti-SSRF & konflik external code 409, blokir publish tanpa source terverifikasi, rename immutable UUID, dan arsip tanpa hard delete).
  - Skema dikembalikan ke `provider = "postgresql"`, `npx prisma validate`, `npx prisma generate`, `npx tsc --noEmit`, dan `npm run build` (`77/77` halaman + 7 API route PB-24) lulus tanpa galat.


## 2026-12-20 — Implementasi Mutual Fund Product Detail & Information (PB-25)

- **Prompt pengguna:** `Baca @[AGENTS.md] dan @[product/general/prd.md], implementasikan @[product/mutual_fund_product_detail_information]`
- **Perubahan yang dilakukan:**
  - **Skema Database (`db/schema.prisma`):**
    - Menambahkan 2 entitas baru sesuai DT-25 (`product_detail_versions`, `product_detail_source_refs`) beserta 3 enum baru (`ProductDetailPublicationStatus`, `ProductDetailSourceOwnerDomain`, `ProductDetailVerificationStatus`) dan relasi balik pada `User` serta `MutualFundProduct`, tanpa menduplikasi data produk (PB-24), FFS snapshot/dokumen (PB-22), seri NAV/kinerja (PB-23), maupun availability APERD (PB-27).
    - Menjalankan migrasi SQLite lokal `20261219172639_add_pb25_mutual_fund_product_detail_information`, membiarkan tabel `product_detail_versions` dan `product_detail_source_refs` kosong sesuai DT-25 §13 #4 (tanpa seed Bank Kustodian atau label risiko fiktif), lalu mengembalikan `provider = "postgresql"` agar kompatibel dengan produksi Vercel/Neon.
  - **Engine Domain & API (`modules/mutual_fund_product_detail_information/`):**
    - `types/product-detail.ts`, `schemas/product-detail.ts` (Zod), dan `lib/mock-scenarios.ts` (3 skenario kontrol prototipe MO-25 berlabel `DEMO / SIMULASI` yang terisolasi dari DB).
    - `lib/product-detail-engine.ts` mencakup orchestrator `getProductDetail` (validasi PB-24 terlebih dahulu + parallel bounded-timeout ke PB-25, PB-22, PB-23, dan PB-27), `getProductDetailMetadataVersion` (temporal validity + isolasi `dataMode`), precedence & conflict suppression (`PB-22` menang bila cocok; `CONFLICT` ditahan bila berbeda; fallback `PB-25` hanya bila bukti `VERIFIED`), `listProductDetailDocuments` & `resolveProductDocument` (anti-SSRF HTTPS allowlist reuse dari PB-22, tanpa membocorkan `storageObjectKey`), `getProductPerformance` (reuse `queryHistoricalNavSeries` PB-23, `NOT_CALCULABLE` bila data kurang), adapter jujur `getProductAvailabilitySummary` (`UNCONFIRMED` hingga PB-27 aktif), serta lifecycle admin (`createProductDetailDraftVersion`, `addProductDetailSourceRef`, `publishProductDetailVersion`, `archiveProductDetailVersion`, `revokeProductDetailSourceRef`) dengan RBAC dan audit log PB-30.
    - `api/product-detail.ts` dan 10 *thin API routes* di `app/api/product-detail/` (`[id]`, `[id]/performance`, `[id]/documents`, `[id]/documents/[documentId]/resolve`, `[id]/availability`, `admin/versions`, `admin/versions/[versionId]/sources`, `admin/versions/[versionId]/publish`, `admin/versions/[versionId]/archive`, `admin/sources/[sourceRefId]/revoke`).
  - **Antarmuka UI (`/katalog/[id]`) & Integrasi PB-24:**
    - *Thin route* `app/katalog/[id]/page.tsx`, view utama `views/product-detail-page.tsx`, dan 4 komponen modular (`detail-badges.tsx`, `detail-sections.tsx`, `aperd-sidebar.tsx`, `handoff-modal.tsx`) sesuai WF-25 & MO-25 (akses publik read-only, sapaan baku "Anda", `Plus Jakarta Sans` + `Inter`, `.tabular-nums`, `min-h-[48px]`, sticky 6-tab bar + scroll-spy, glossary tooltip `.tip`, alokasi & top holdings satu snapshot, kinerja netral tanpa merah/hijau + disclaimer wajib, modal resolver dokumen aman, modal persetujuan handoff APERD BR-46/BR-47, tabel provenance 3 tanggal terpisah, partial error cards + retry, kontrol prototipe DEMO/SIMULASI, sticky bottom bar mobile, dan footer kepatuhan).
    - Memperbarui `modules/mutual_fund_product_catalogue/views/mutual-fund-catalogue-page.tsx` agar tombol `Lanjutkan ke Detail` mengarah ke `/katalog/[id]` dengan parameter `back` untuk mempertahankan filter katalog saat kembali (AC-07).
- **Status verifikasi:**
  - Migrasi SQLite lokal (`20261219172639_add_pb25_mutual_fund_product_detail_information`) berhasil.
  - Uji integrasi domain PB-25 (`verify-pb25.ts`) lulus seluruh skenario DT-25 §14 (`DB25-01` s.d. `DB25-15`), RBAC, anti-SSRF, keunikan primary verified source, dan resolver dokumen tanpa kebocoran `storageObjectKey`.
  - Skema dikembalikan ke `provider = "postgresql"`, validasi PostgreSQL (`npx prisma validate`), `npx prisma generate`, `npx tsc --noEmit`, dan `npm run build` (`78/78` halaman statis + `/katalog/[id]` + 10 API route PB-25) lulus tanpa galat.


## 2026-12-20 — Implementasi Risk-Based Product Filtering (PB-26)

- **Prompt pengguna:** `Baca @[file:///c:/OrcaPedia/AGENTS.md] dan @[product/general/prd.md], implementasikan risk_based_product_filtering`
- **Perubahan yang dilakukan:**
  - **Skema Database (`db/schema.prisma`) & Seed (`db/seed.ts`):**
    - Menambahkan 3 entitas baru sesuai DT-26 (`product_filter_rule_sets`, `product_filter_profile_rules`, `product_risk_label_mappings`) beserta 3 enum baru (`ProductFilterRuleSetStatus`, `RiskLabelSourceRefType`, `RiskLabelMappingReviewStatus`) dan relasi balik pada `User`, tanpa menduplikasi data profil risiko (PB-05/06/07), master produk (PB-24), fakta FFS/detail (PB-22/25), maupun audit log (PB-30).
    - Menjalankan migrasi SQLite lokal `20261219173916_add_pb26_risk_based_product_filtering`, menambahkan fungsi seed idempoten `seedRiskBasedProductFilterDraft` (1 ruleset `PRODUCT_FILTER_BASELINE` v1 `DEMO` berstatus `DRAFT` tanpa threshold atau mapping fiktif sesuai DT-26 §11), lalu mengembalikan `provider = "postgresql"` agar kompatibel dengan produksi Vercel/Neon.
  - **Engine Domain & API (`modules/risk_based_product_filtering/`):**
    - `types/risk-filter.ts`, `schemas/risk-filter.ts` (Zod, `limit` diselaraskan maks. `24` mengikuti kontrak PB-24), `lib/explanation-registry.ts`, dan `lib/mock-scenarios.ts` (skenario kontrol prototipe MO-26 berlabel `DEMO / SIMULASI` yang terisolasi dari database).
    - `lib/risk-filter-engine.ts` mencakup `getPersonalFilterContext` (tanpa mengembalikan skor/jawaban mentah; kesiapan finansial PB-07 terpisah dari `riskCategory`), `getEffectiveProductFilterRuleset` (isolasi `DEMO`/`LIVE`, deteksi konflik & fallback), `getProductRiskAttributes` (batch-fetch PB-22 + fallback PB-25 terverifikasi + deteksi stale >60 hari & konflik label), `evaluateRiskBasedProductFilter` (runtime-only tanpa menyimpan hasil personal, perbandingan exact scheme+label, sort deterministik, transparansi `includedItems`/`excludedItems`), `getFilterExplanation`, serta lifecycle governance RBAC PB-30 (`createDraftRuleSet`, `upsertProfileRule` dengan validasi PB-05, `upsertRiskLabelMapping`, `submitRuleSetForReview`, `approveRuleSet` dengan separation of duties, `publishRuleSet` atomik dengan *immutability guard*, proteksi overlap periode berlaku, dan audit log wajib, serta `retireRuleSet`).
    - `api/risk-filter.ts` dan 10 *thin API routes* di `app/api/risk-filter/` (`route.ts`, `context`, `explanation`, `admin/rulesets`, `admin/rulesets/[id]/profile-rules`, `admin/rulesets/[id]/mappings`, `admin/rulesets/[id]/submit`, `admin/rulesets/[id]/approve`, `admin/rulesets/[id]/publish`, `admin/rulesets/[id]/retire`).
  - **Antarmuka UI (`/katalog/filter-risiko`) & Integrasi PB-24:**
    - *Thin route* `app/katalog/filter-risiko/page.tsx`, view utama `views/risk-based-filter-page.tsx`, dan 4 komponen modular (`profile-context-panel.tsx`, `filter-cards.tsx`, `warning-modal.tsx`, `filter-states.tsx`) sesuai WF-26 & MO-26 (sapaan baku "Anda", `Plus Jakarta Sans` + `Inter`, `.tabular-nums`, `min-h-[48px]`, `lucide-react` strokeWidth 2, mode Runtime Database default + toggle `Kontrol prototipe (DEMO / SIMULASI)`, kartu profil mobile dapat dilipat, chip kesiapan finansial amber terpisah tanpa memblokir katalog, 4 status evaluasi risiko, accordion `Di luar kriteria saat ini`, modal `"Mengapa peringatan ini?"`, modal metodologi, skeleton/empty/error state, dan footer kepatuhan).
    - Memperbarui tombol `"Buka filter profil risiko"` pada `modules/mutual_fund_product_catalogue/views/mutual-fund-catalogue-page.tsx` agar menavigasi ke `/katalog/filter-risiko`.
- **Status verifikasi:**
  - Migrasi SQLite lokal (`20261219173916_add_pb26_risk_based_product_filtering`) dan `npx tsx db/seed.ts` berhasil.
  - Uji integrasi domain PB-26 (`verify-pb26.ts`) lulus **9/9** skenario (seed `DRAFT` DT-26 §11, visitor & katalog umum, registered tanpa profil, konteks aman tanpa `totalScore`/raw answers & readiness terpisah, fallback `RULESET_UNAVAILABLE`, RBAC + SoD + immutability + overlap + audit log, evaluasi `NO_WARNING`/`EDUCATIONAL_WARNING`/`LABEL_STALE`/`RISK_UNCLASSIFIED`/`EXCLUDED` + isolasi `LIVE`/`DEMO`, retire lifecycle, dan skenario prototipe MO-26).
  - Skema dikembalikan ke `provider = "postgresql"`, validasi PostgreSQL (`npx prisma validate`), `npx prisma generate`, `npx tsc --noEmit`, dan `npm run build` (`83/83` halaman statis + `/katalog/filter-risiko` + 10 API route PB-26) lulus tanpa galat.


## 2026-12-20 — Implementasi Product & APERD Availability Mapping (PB-27)

- **Prompt pengguna:** `Baca @[file:///c:/OrcaPedia/AGENTS.md] dan @[c:\OrcaPedia\product\general\prd.md], implementasikan @[product/product_aperd_availability_mapping]`
- **Perubahan yang dilakukan:**
  - **Skema Database (`db/schema.prisma`) & Seed (`db/seed.ts`):**
    - Menambahkan 4 entitas baru sesuai DT-27 (`product_aperd_availability`, `product_aperd_terms_versions`, `product_aperd_verification_records`, `product_aperd_source_refs`) beserta 10 enum baru (`AperdAvailabilityStatus`, `AperdPublicationStatus`, `AperdTermsFieldStatus`, `AperdTermsPublicationStatus`, `AperdVerificationType`, `AperdVerificationMethod`, `AperdVerificationResult`, `AperdApprovalStatus`, `AperdSourceType`, `AperdSourceStatus`) dan relasi balik pada `User` serta `MutualFundProduct`. Tidak membuat tabel duplikat `aperds`/`aperd_master` karena master APERD dimiliki PB-30 (`aperd_id` sebagai logical FK).
    - Menjalankan migrasi SQLite lokal `20261219175141_add_pb27_product_aperd_availability_mapping`, menambahkan fungsi seed idempoten `seedProductAperdAvailabilityData` (memetakan `PRD-0004-SIM` × 5 APERD untuk seluruh status UI, `PRD-0011-SIM` × 2 APERD, dan membiarkan `PRD-0001-SIM` tanpa mapping untuk menguji Empty State), lalu mengembalikan `provider = "postgresql"` agar kompatibel produksi Vercel/Neon.
  - **Modul Backend & Engine (`modules/product_aperd_availability_mapping/`):**
    - `types/aperd-availability.ts`, `schemas/aperd-availability.ts` (Zod, validasi nominal `0` vs `null`/`NOT_PROVIDED`, currency wajib, dan rentang tanggal berlaku), `lib/aperd-master-ref.ts` (adapter read-only APERD master stub `DEMO / SIMULASI` hingga PB-30 tersedia), dan `lib/mock-scenarios.ts` (data terisolasi untuk `Kontrol prototipe (DEMO / SIMULASI)`).
    - `lib/availability-engine.ts` mencakup `listProductAperdAvailability` (evaluasi status efektif & expiry `valid_until <= now` saat read, cek source aktif/revoked, urutan netral A–Z/Z–A, ringkasan hitungan), `getProductAperdTerms`, `getAvailabilityEligibilityForHandoff` (kontrak PB-29 tanpa mengembalikan referral code), `validateSafeSourceUrl` (anti-SSRF HTTPS tanpa kredensial/token), `listAdminProductAperdMappings`, `getAdminMappingDetail`, `createProductAperdMapping` (status awal wajib `PENDING_VERIFICATION`, blokir set `AVAILABLE` dari client, unique pair 409), `attachProductAperdSourceRef`, `submitProductAperdVerification` (RBAC Reviewer/Admin + SoD, wajib bukti `EVIDENCE_REQUIRED`, atomik + append-only + idempotency key + audit log), `markMappingOutdated`, `publishProductAperdTermsVersion` (immutable versioning + `termsFingerprint`), `revokeProductAperdSourceRef`, dan `refreshProductAperdAvailability`.
    - `api/aperd-availability.ts` dan 10 *thin API routes* di `app/api/aperd-availability/**` (`[productId]`, `[productId]/[aperdId]/terms`, `[productId]/[aperdId]/eligibility`, `admin/mappings`, `admin/mappings/[mappingId]`, `sources`, `verify`, `outdated`, `terms`, `admin/sources/[sourceRefId]/revoke`).
  - **Antarmuka UI (`/katalog/[id]/aperd`) & Integrasi PB-25:**
    - *Thin route* `app/katalog/[id]/aperd/page.tsx`, view utama `views/aperd-availability-page.tsx`, dan 4 komponen modular (`status-badge.tsx`, `aperd-card.tsx`, `handoff-consent-modal.tsx`, `admin-mapping-console.tsx`) sesuai WF-27 & MO-27 (sapaan baku "Anda", `.tabular-nums`, `min-h-[48px]`, `lucide-react` strokeWidth 2, mode Runtime Database default + toggle `Kontrol prototipe (DEMO / SIMULASI)`, tab Tampilan Pengguna & Admin Console, 4 lencana status + ikon, pemisahan tegas `Rp0` / `Tidak berlaku` / `Tidak disediakan sumber`, provenance 4 tanggal terpisah, modal persetujuan handoff APERD, skeleton/empty/error state, dan footer kepatuhan).
    - Mengganti adapter `getProductAvailabilitySummary` di `modules/mutual_fund_product_detail_information/lib/product-detail-engine.ts` agar membaca data nyata dari PB-27, menambahkan status `OUTDATED_NEEDS_UPDATE` di `types/product-detail.ts` & `components/aperd-sidebar.tsx`, serta menambahkan tautan `Lihat semua ketersediaan APERD` di sidebar PB-25 (`product-detail-page.tsx` mengirim `productId={detail.productIdentity.id}`).
- **Status verifikasi:**
  - Migrasi SQLite lokal (`20261219175141_add_pb27_product_aperd_availability_mapping`) dan `npx tsx db/seed.ts` (2× idempoten) berhasil.
  - Uji integrasi domain PB-27 (`verify-pb27.ts`) lulus **12/12** grup uji DT-27 §13 (evaluasi expiry saat read, urutan A–Z netral, `Rp0` vs `null`/`NOT_PROVIDED`, empty state, blokir produk draft, isolasi `DEMO`/`LIVE`, integrasi adapter PB-25, kontrak PB-29 tanpa referral code, anti-SSRF, RBAC & SoD, bukti wajib `EVIDENCE_REQUIRED` + idempotency, immutability terms v1/v2, refresh gagal tidak memperpanjang validity, dan source revocation).
  - Skema dikembalikan ke `provider = "postgresql"`, validasi PostgreSQL (`npx prisma validate`), `npx prisma generate`, `npx tsc --noEmit`, dan `npm run build` (Turbopack, `84/84` halaman statis + `/katalog/[id]/aperd` + 10 API route PB-27) lulus tanpa galat.


## 2026-12-20 — Implementasi Multi-APERD Product Comparison (PB-28)

- **Prompt pengguna:** `Baca @[file:///c:/OrcaPedia/AGENTS.md] dan @[c:\OrcaPedia\product\general\prd.md], implementasikan @[product/multi_aperd_product_comparison]`
- **Perubahan yang dilakukan:**
  - **Basis Data (Tanpa Perubahan Skema):** Sesuai DT-28 §3 & §13, PB-28 bersifat *read-only comparison/presentation layer* sehingga **tidak menambah tabel atau model baru** di `db/schema.prisma` dan tidak menjalankan migrasi. Seluruh data dibaca secara *batch* dari entitas existing PB-24 (`mutual_fund_products`), PB-27 (`product_aperd_availability`, `product_aperd_terms_versions`, `product_aperd_verification_records`, `product_aperd_source_refs`), dan adapter read-only APERD master stub PB-30 (`aperd-master-ref.ts`). `db/schema.prisma` tetap `provider = "postgresql"` tanpa diff.
  - **Domain, Validasi, Service & API (`modules/multi_aperd_product_comparison/`):**
    - `types/comparison.ts` & `schemas/comparison.ts` (Zod allow-list filter/sort/query; parameter `environment`/`dataMode` diabaikan dari client dan selalu diturunkan sisi server).
    - `lib/comparability-engine.ts` (pengurutan netral default `APERD_NAME_ASC` dengan tie-breaker `aperdId`, validasi komparabilitas minimum pembelian awal vs berikutnya & mata uang, penolakan sort biaya bila `%` vs nominal tetap atau beda mata uang/basis dengan fallback A–Z disertai `activeSortWarning`, dan pemisahan baris non-comparable di akhir).
    - `lib/comparison-service.ts` mencakup `getMultiAperdComparison` (batch read tanpa N+1, deduplikasi guard per `aperdId`, semantik 8 *field state* termasuk `EXPLICIT_ZERO` vs `NOT_PROVIDED`, metadata sumber terpisah per kelompok data, dan daftar `unmappedProviders`), `listComparisonProviders`, `getComparableTerms`, serta `checkAperdHandoffEligibility` (mendelegasikan ke PB-27 tanpa membuat/mengembalikan referral code, URL, maupun consent milik PB-29).
    - `lib/mock-scenarios.ts` (6 skenario MO-28 terisolasi: `normal`, `single`, `partial`, `down`, `unpub`, `load`).
    - `api/multi-aperd-comparison.ts` dan 4 *thin API routes* di `app/api/multi-aperd-comparison/[productId]/` (`route.ts`, `providers`, `terms`, `eligibility`).
  - **Antarmuka UI (`/katalog/[id]/bandingkan`) & Integrasi PB-25/PB-27:**
    - *Thin route* `app/katalog/[id]/bandingkan/page.tsx`, view utama `views/multi-aperd-comparison-page.tsx`, dan 5 komponen modular (`comparison-badges.tsx`, `comparison-table.tsx`, `comparison-cards.tsx`, `handoff-summary-modal.tsx`, `comparison-states.tsx`) mengikuti WF-28 & MO-28 (banner `DATA DEMO / SIMULASI` permanen, header dengan `<BrandLogo />`, breadcrumb, disclosure netralitas + accordion `"Cara kami membandingkan"`, panel kontrol prototipe DEMO/SIMULASI dengan default Runtime Database, filter chip status + `.tabular-nums`, sort dropdown dengan opsi non-comparable dinonaktifkan + banner peringatan, toggle `Detail sumber`, toggle `Tabel / Kartu` dengan kartu otomatis di mobile, legenda status & APERD belum terpetakan, modal ringkasan pra-PB-29 dengan revalidasi kelayakan, `min-h-[48px]`, `lucide-react` strokeWidth 2, serta footer kepatuhan Navy).
    - Menghubungkan tombol **Bandingkan APERD** dari sidebar PB-25 (`modules/mutual_fund_product_detail_information/components/aperd-sidebar.tsx`) dan halaman PB-27 (`modules/product_aperd_availability_mapping/views/aperd-availability-page.tsx`) menuju `/katalog/[id]/bandingkan`.
- **Status verifikasi:**
  - `npx tsc --noEmit` lulus tanpa galat.
  - Uji integrasi domain PB-28 (`verify-pb28.ts`) terhadap database SQLite lokal (`db/dev.db`) lulus **10/10** skenario (Zod allow-list & tolak override client, mixed fee units `%` vs nominal tetap, sort minimum awal + pemisahan non-comparable, partial failure isolation + `EXPLICIT_ZERO` vs `NOT_PROVIDED`, DB runtime `PRD-0004-SIM` 5 APERD & `MINIMUM_INITIAL_ASC`, `PRD-0011-SIM` & `PRD-0001-SIM` + unmapped list, isolasi `DEMO`/`LIVE` + 404, `getComparableTerms`, serta `checkAperdHandoffEligibility` + stale terms + mixed currency).
  - `db/schema.prisma` diverifikasi tetap `provider = "postgresql"` tanpa perubahan, `npx prisma validate` (dengan URL PostgreSQL uji) dan `npx prisma generate` lulus.
  - `npm run build` (Turbopack) lulus (`84/84` halaman statis + `/katalog/[id]/bandingkan` + 4 API route PB-28); `git diff --check` bersih.


## 2026-12-20 — Implementasi Referral Code & APERD Handoff (PB-29)

- **Prompt pengguna:** `Baca @[file:///c:/OrcaPedia/AGENTS.md] dan @[c:\OrcaPedia\product\general\prd.md], implementasikan @[product/referral_code_aperd_handoff]`
- **Perubahan yang dilakukan:**
  - **Skema Database (`db/schema.prisma`) & Seed (`db/seed.ts`):**
    - Menambahkan 4 entitas baru sesuai DT-29 (`aperd_referral_configurations`, `aperd_handoff_sessions`, `aperd_data_forwarding_authorizations`, `aperd_handoff_events`) beserta 11 enum PB-29 (`ReferralMechanismType`, `ReferralConfigApprovalStatus`, `ReferralEntryPointScope`, `ReferralChannelScope`, `HandoffSourceEntryPoint`, `HandoffSessionStatus`, `DataForwardingAuthorizationStatus`, `DataForwardingDecisionChannel`, `HandoffEventType`, `HandoffEventSource`, `HandoffEventProcessingStatus`) dan relasi balik pada `User`, `MutualFundProduct`, `ProductAperdAvailability`, serta `ProductAperdTermsVersion`. Skema tetap `provider = "postgresql"` tanpa sintaks khusus SQLite.
    - Menambahkan fungsi seed idempoten `seedReferralConfigurations` di `db/seed.ts` (khusus data `DEMO`/`SIMULASI` untuk APERD Contoh A–E mencakup varian `PARTNER_CODE` terenkripsi AES-256-GCM, `PARTNER_URL`, `DEEP_LINK` + fallback HTTPS, `TRACKED_REDIRECT`, serta `PENDING_APPROVAL`; tanpa seed kode/URL `LIVE` palsu).
  - **Modul Domain, Keamanan & API (`modules/referral_code_aperd_handoff/`):**
    - `types/handoff.ts` & `schemas/handoff.ts` (Zod allow-list; mengabaikan `redirect_uri`/`next` dari client).
    - `lib/security.ts` (opaque `publicReference`, hash nonce one-time SHA-256, `idempotencyScopeKey` null-safe, dekripsi AES-256-GCM kode referral DEMO, validator template URL/host HTTPS & app scheme allowlist anti open-redirect/injection, verifikasi HMAC-SHA256 webhook timing-safe + timestamp skew).
    - `lib/policy-ref.ts` (adapter policy disclosure & partner gate stub PB-30 untuk `DEMO`/`SANDBOX`, isolasi ketat terhadap `LIVE`, serta larangan kategori data sensitif KYC/SID/risk profile).
    - `lib/handoff-service.ts` mencakup `checkAperdHandoffEligibility` (4 cek ulang PB-24, PB-30, PB-27, PB-29), `createAperdHandoffSession` (idempoten, TTL server 15 menit), `getAperdHandoffStatus`, `getHandoffDisclosureAndDataPolicy`, `recordAperdDataForwardingDecision` (accept/decline/revoke, menolak consent tetap lanjut tanpa data pribadi), `cancelAperdHandoffSession`, `resolveAperdRedirect` (revalidasi ulang, konsumsi nonce sekali pakai, `REDIRECT_ISSUED` ≠ konversi, audit log PB-30), dan `receiveAperdConversionEvent` (feature-gated `APERD_CONVERSION_CALLBACK_ENABLED`, dedup `providerEventId`, karantina unmatched event tanpa raw payload).
    - `lib/mock-scenarios.ts` (9 skenario simulasi WF-29: `normal`, `consent`, `basis`, `no-referral`, `deep-link`, `blocked-unverified`, `blocked-partner`, `failed`, `expired`).
    - `api/handoff.ts` dan 8 *thin API routes* di `app/api/aperd-handoff/` (`eligibility`, `sessions`, `sessions/[ref]`, `sessions/[ref]/disclosure`, `sessions/[ref]/authorization`, `sessions/[ref]/cancel`, `sessions/[ref]/redirect`, `callbacks/conversion`).
  - **Antarmuka UI (`/katalog/[id]/lanjut`) & Integrasi PB-28:**
    - *Thin route* `app/katalog/[id]/lanjut/page.tsx`, view utama `views/aperd-handoff-page.tsx`, dan 4 komponen modular (`handoff-badges.tsx`, `handoff-stepper.tsx`, `handoff-sidebar.tsx`, `handoff-review-panel.tsx`, `handoff-result-panel.tsx`) mengikuti WF-29 & MO-29 (banner `MODE DEMO / SANDBOX` permanen, stepper 3 langkah, 4 cek berurutan, 3 poin perpindahan, 4 varian mekanisme referral + tombol Salin kode, 3 varian blok data pribadi dengan tombol setuju/tolak setara tanpa default tercentang, catatan amber, CTA eksplisit tanpa auto-redirect, panel hasil status tracking jujur, countdown `.tabular-nums`, `min-h-[48px]`, `lucide-react` strokeWidth 2, panel simulasi skenario WF-29, dan footer kepatuhan Navy).
    - Memperbarui `modules/multi_aperd_product_comparison/views/multi-aperd-comparison-page.tsx` (PB-28) agar tombol `Lanjutkan` pada modal konfirmasi kelayakan langsung mengarahkan pengguna ke `/katalog/[id]/lanjut`.
- **Status verifikasi:**
  - `npx prisma validate --schema db/schema.prisma` (dengan `DATABASE_URL` PostgreSQL uji) lulus (`The schema at db\schema.prisma is valid`).
  - `npm run db:generate` lulus (`Generated Prisma Client v6.19.3`).
  - `npx tsc --noEmit` dan `git diff --check` lulus tanpa galat (exit code 0).
  - ESLint (`npx eslint`) tidak dapat dijalankan karena proyek belum memiliki `eslint.config.*` yang diperlukan ESLint 9.
  - Migrasi database lokal tidak dijalankan karena `db/schema.prisma` berada pada `provider = "postgresql"` sesuai aturan produksi Vercel/Neon (`AGENTS.md`); gunakan `prisma db push` saat terhubung ke PostgreSQL atau sesuaikan sementara untuk SQLite lokal.


## 2026-12-20 — Implementasi Admin, Partnership, Compliance & System Management (PB-30)

- **Prompt pengguna:** `Baca @[file:///c:/OrcaPedia/AGENTS.md] dan @[c:\OrcaPedia\product\general\prd.md], implementasikan @[product/admin_partnership_compliance_system_management]`
- **Perubahan yang dilakukan:**
  - **Skema Database (`db/schema.prisma`) & Seed (`db/seed.ts`):**
    - Menambahkan 12 entitas baru sesuai DT-30: fondasi Phase 1 (`admin_roles`, `admin_permissions`, `admin_role_permissions`, `admin_user_roles`, `system_configuration_versions`, `policy_documents`, `policy_document_versions`) dan B2B Phase 3 (`b2b_partners`, `b2b_partner_agreements`, `b2b_education_programs`, `b2b_program_materials`, `b2b_program_sponsor_disclosures`) beserta 13 enum PB-30.
    - Menggunakan kembali tabel existing `audit_logs` (hanya menambah 3 kolom opsional nullable `request_id`, `reason_code`, `change_summary` + indeks `correlation_id`) dan `user_consents` (menambah FK opsional `policy_document_version_id`) agar tetap 100% *backward-compatible* dengan PB-02–PB-29. Skema tetap `provider = "postgresql"` tanpa sintaks khusus SQLite.
    - Memperbarui `shared/lib/audit.ts` dengan dukungan `requestId`, `reasonCode`, `changeSummary`, status `DENIED`/`PENDING`, serta penyaringan metadata sensitif yang diperluas.
    - Menambahkan fungsi seed idempoten `seedAdminComplianceData` di `db/seed.ts` (6 role sistem, 18 permission + matriks, assignment awal petugas internal, 4 versi konfigurasi non-secret, 4 dokumen kebijakan/disclaimer, dan contoh mitra/perjanjian/program/disclosure B2B Phase 3 simulasi).
  - **Modul Domain, RBAC, Keamanan & Service (`modules/admin_partnership_compliance_system_management/`):**
    - `types/admin.ts`, `schemas/admin.ts` (Zod allow-list kunci konfigurasi, validasi referensi dokumen internal, alasan wajib RBAC), `lib/security.ts` (correlation ID `REQ-XXXXXX`, masking kontak/PII, pendeteksi secret `CONFIG_SECRET_REJECTED`, sanitizer audit metadata), `lib/rbac.ts` (default deny, matriks 6 peran, anti eskalasi diri `SELF_ESCALATION_BLOCKED`), `lib/mock-demo.ts` (fallback data fiktif jelas berlabel `Sumber: Simulasi Demo` bila DB belum di-push/di-seed), `lib/admin-service.ts`, dan `api/admin.ts`.
  - **Thin API Routes (`app/api/admin/`):**
    - 15 *thin route handlers* yang mendelegasikan penuh ke modul PB-30 (`dashboard`, `rbac/roles`, `rbac/assignments`, `rbac/assignments/[id]/revoke`, `operational`, `operational/guard`, `policies`, `policies/[id]/versions`, `policies/versions/[versionId]/status`, `consents`, `audit`, `monitoring-config`, `monitoring-config/versions`, `monitoring-config/versions/[id]/activate`, `b2b`, `b2b/partners`, `gates`, `gates/activate`).
  - **Antarmuka Konsol Admin (`/admin`):**
    - *Thin route* `app/admin/page.tsx`, view utama `views/admin-console-page.tsx`, serta komponen modular (`admin-badges.tsx`, `admin-sidebar.tsx`, `admin-modals.tsx`, dan 8 section view: `dashboard`, `rbac`, `operational`, `policies`, `audit`, `monitoring-config`, `b2b`, `gate`).
    - Mengikuti WF-30 & MO-30: banner `LINGKUNGAN DEMO` permanen, header `<BrandLogo />` + toggle simulasi `Fase B2B aktif (sim)` + pemilih peran (simulasi RBAC), sidebar 8 menu dengan ikon gembok di luar peran (drawer mobile), state 403 tercatat, modal penolakan kode alasan + correlation ID, drawer detail audit append-only, kontrol `min-h-[48px]`, angka `.tabular-nums`, ikon `lucide-react` strokeWidth 2, toast dengan Ref correlation ID, dan footer kepatuhan Navy.
- **Status verifikasi:**
  - `npx prisma validate --schema db/schema.prisma` (dengan `DATABASE_URL` PostgreSQL uji) lulus (`The schema at db\schema.prisma is valid`).
  - `npm run db:generate` lulus (`Generated Prisma Client v6.19.3`).
  - `npx tsc --noEmit` lulus tanpa galat (exit code 0) setelah perbaikan nama field query `Order`, `PaymentAttempt`, dan `UserSubscription` serta tipe parameter `seedAdminComplianceData`.
  - `git diff --check` lulus tanpa error whitespace/conflict.
  - Migrasi database lokal tidak dijalankan karena `db/schema.prisma` berada pada `provider = "postgresql"` sesuai aturan produksi Vercel/Neon (`AGENTS.md`); gunakan `npx prisma db push` saat terhubung ke PostgreSQL atau sesuaikan sementara untuk SQLite lokal.


## 2026-12-20 — Audit Pengelolaan Environment Variable & Sterilitas Rahasia Satu Proyek

- **Prompt pengguna:** `Cek pengelolaan environment variable tanpa rahasia yang terekspos satu proyek`
- **Perubahan yang dilakukan:**
  - Audit menyeluruh (*read-only*, tanpa perubahan kode aplikasi) terhadap pengelolaan environment variable, file `.env*`, `.gitignore`, 548 file terlacak Git, seluruh 69 commit riwayat Git, 112 komponen `"use client"`, 121 route API, konfigurasi Prisma, serta folder arsip/dokumentasi proyek.
  - Menginventarisasi seluruh **14 environment variable** yang digunakan kode (`DATABASE_URL`, `JWT_SECRET`, `ORCAPEDIA_CHECKOUT_MODE`, `PAYMENT_INSTRUCTION_KEY`, `PAYMENT_WEBHOOK_SECRET_PROD`, `PAYMENT_WEBHOOK_SECRET_DEMO`, `REFERRAL_CODE_ENC_KEY`, `APERD_CONVERSION_CALLBACK_ENABLED`, `APERD_CONVERSION_WEBHOOK_SECRET`, `ORCA_HANDOFF_ENV`, `ORCAPEDIA_CATALOGUE_MODE`, `COOKIE_SECURE`, `NODE_ENV`, `VERCEL`) dan membandingkannya dengan `.env.example` (baru mendokumentasikan 3 variabel).
  - Mengidentifikasi temuan risiko utama (tanpa kebocoran kredensial nyata di Git/client): hardcoded fallback secret pada `shared/lib/auth.ts`, `modules/payment_processing_verification/lib/crypto.ts`, `modules/referral_code_aperd_handoff/lib/security.ts`, dan `db/seed.ts`; `.env.example` belum lengkap; aturan `.env*` di `.gitignore` belum memiliki pengecualian `!.env.example`; konflik `.env` (SQLite) vs `.env.development.local` (PostgreSQL remote); serta mekanisme demo (`DEMO_OTP_CODE`, `x-orcapedia-demo-role`, kredensial seed di UI login) yang belum di-gate environment produksi.
- **Status verifikasi:**
  - Audit `.gitignore` & `git check-ignore -v`: `.env`, `.env.local`, `.env.development.local`, `.vercel`, dan `db/dev.db` seluruhnya terabaikan (`untracked`/`ignored`).
  - Pemindaian pola kredensial pada 548 file terlacak & 69 commit Git: **0 rahasia produksi terekspos** (kecocokan hanya pola regex detektor rahasia di PB-30 & placeholder `.env.example`).
  - Audit 112 komponen `"use client"`: **0 referensi** ke `process.env` atau secret server.
  - Audit `git remote -v` & `console.*`: bersih tanpa token atau kebocoran env.


## 2026-12-20 — Perbaikan Pengelolaan Environment Variable & Penghapusan Fallback Secret Produksi

- **Prompt pengguna:** `Lakukan rencanakan perbaikan`
- **Perubahan yang dilakukan:**
  - **Validator Env Terpusat (`shared/lib/env.ts`):** Membuat modul konfigurasi server terpusat berbasis Zod (`getServerEnv`, `EnvConfigurationError`) dengan proteksi runtime server-only, normalisasi enum mode (`ORCAPEDIA_CHECKOUT_MODE`, `ORCAPEDIA_CATALOGUE_MODE`, `ORCA_HANDOFF_ENV`), deteksi nilai placeholder, serta kebijakan *fail-closed* minimal 32 karakter di produksi.
  - **Penghapusan *Hardcoded Fallback Secret* Produksi & Penyatuan Pembacaan Env:**
    - `shared/lib/auth.ts`: Menggunakan `getJwtSecretValue()` dan `shouldUseSecureCookie()`; `createUserSession()` memvalidasi `JWT_SECRET` sebelum transaksi DB.
    - `modules/payment_processing_verification/lib/crypto.ts` & `api/payments.ts`: Menghapus literal fallback `"orcapedia-unconfigured-prod-secret"` dan kunci instruksi hardcoded; `PAYMENT_WEBHOOK_SECRET_PROD` kini *fail-closed* (HTTP 503 `WEBHOOK_SECRET_NOT_CONFIGURED` & `verifyWebhookSignature` -> `false`), `PAYMENT_INSTRUCTION_KEY` wajib terpisah pada mode `LIVE`, serta mode produksi `SIMULATED` menggunakan derivasi HMAC berdomain terpisah dari `JWT_SECRET` tervalidasi.
    - `modules/referral_code_aperd_handoff/lib/security.ts`, `lib/handoff-service.ts`, & `db/seed.ts`: Menggunakan `getReferralEncKeyMaterial()`, `getHandoffEnv()`, `isAperdConversionCallbackEnabled()`, dan `getAperdConversionWebhookSecret()` (*fail-closed* pada mode `LIVE` tanpa fallback literal).
    - `modules/mutual_fund_product_catalogue/lib/catalogue-engine.ts`, `modules/subscription_activation_lifecycle_management/lib/lifecycle-engine.ts`, & `modules/subscription_checkout_order_management/api/orders.ts`: Menyatukan pembacaan mode runtime melalui `shared/lib/env.ts`.
  - **Dokumentasi & Hygiene Git (`.env.example` & `.gitignore`):** Melengkapi `.env.example` untuk seluruh 12 variabel aplikasi kustom dengan placeholder aman; merapikan `.gitignore` menjadi `.env*` + `!.env.example` serta menambahkan `*.key`, `*.p12`, `*.pfx`.
- **Status verifikasi:**
  - `npx tsc --noEmit`: lulus tanpa galat (exit code 0).
  - Uji otomatis *fail-closed* (`verify-env-guard.ts`): lulus (`ALL_ENV_SECURITY_TESTS_PASSED` — menolak `JWT_SECRET` kosong/pendek/placeholder di produksi, menolak signature webhook palsu `"orcapedia-unconfigured-prod-secret"`, mewajibkan `PAYMENT_INSTRUCTION_KEY` & `REFERRAL_CODE_ENC_KEY` pada mode `LIVE`, dan menjaga kompatibilitas mode `development`).
  - `npm run build` (Next.js 16.5.3 Turbopack): lulus (`102/102` halaman statis & seluruh route API terkompilasi, exit code 0).
  - Audit pasca-perubahan: 0 referensi env kustom di luar `shared/lib/env.ts`, 0 komponen `"use client"` mengimpor `shared/lib/env.ts`, `git check-ignore -v` memverifikasi `.env*` & `*.key/*.pem/*.p12/*.pfx` diabaikan sementara `.env.example` tetap terlacak, dan `git diff --check` bersih.


## 2026-12-20 — Panduan Penyesuaian Deployment Vercel Pasca Perbaikan Env

- **Prompt pengguna:** `Apakah ada yang perlu disesuaikan di vercel ketika di deploy?`
- **Perubahan yang dilakukan:**
  - Tidak ada perubahan kode aplikasi; menyusun daftar penyesuaian konfigurasi Vercel (Environment Variables wajib `JWT_SECRET` minimal 32 karakter non-placeholder + `DATABASE_URL` Neon, variabel opsional/mode `LIVE`, Build Command `npx prisma generate && npx prisma db push && npm run build`, serta langkah redeploy & verifikasi pasca-deploy).
- **Status verifikasi:**
  - Diverifikasi terhadap `shared/lib/env.ts`, `package.json`, `db/schema.prisma`, dan `AGENTS.md`.


## 2026-12-20 — Audit Inkonsistensi Layout & Design System Website

- **Prompt pengguna:** `Cek inkonsistensi layout website`
- **Perubahan yang dilakukan:**
  - Tidak ada perubahan kode UI atau struktur rute (*read-only audit*); meninjau seluruh 32 file view pada `modules/*/views/*.tsx` (31 rute aktif di `app/` + 1 view yatim `modules/user_login_logout_session_management/views/dashboard-page.tsx`), komponen layout terkait di `modules/*/components/`, `app/layout.tsx`, `app/globals.css`, `shared/`, `AGENTS.md`, dan `product/general/brand_guideline_orcapedia.md`.
  - Mengidentifikasi temuan utama: absennya komponen layout bersama di `shared/components/` dan `tailwind.config.ts`; bug nested `<a>` pada `<BrandLogo />` di `ffs-analysis-page.tsx` dan `risk-based-filter-page.tsx`; class `.otp` tanpa definisi CSS pada `registration-page.tsx`; nav header salah arah pada `hasil-profil`; overlap footer vs sticky bottom CTA pada `hasil-profil`, `pembayaran`, dan `my-library`; modal bottom-sheet menempel atas pada `learning-progress-assessment-page.tsx`; tabel tanpa `overflow-x-auto` di `snapshot-tabs.tsx`; inkonsistensi lebar kontainer (`max-w-5xl`/`max-w-6xl`/`max-w-[1200px]`/`max-w-7xl`/`max-w-[1400px]`/tanpa batas), header sticky vs non-sticky, absennya menu mobile di 12+ halaman, 5 variasi footer + halaman tanpa footer, warna `rose-*`/`emerald-*` yang bertentangan dengan palet brand, variasi ukuran `<h1>`/`<h2>` & `.tabular-nums`, kontrol interaktif `< 48px`, `strokeWidth={2.5}` pada 5 titik, serta sapaan informal `"kamu"`/`"-mu"`.
- **Status verifikasi:**
  - Diverifikasi langsung melalui pembacaan source file di `app/`, `modules/`, `shared/`, dan pemindaian skrip Node terhadap seluruh `.tsx` di `modules/` serta `.next/static/chunks/*.css` (exit code 0).
  - Rincian temuan dan rencana standardisasi layout disiapkan untuk ditinjau pengguna sebelum perubahan multi-file.


## 2026-12-20 — Standardisasi Layout, Komponen Bersama, dan Design System Website (Tahap 1–3)

- **Prompt pengguna:** `Seluruh tahap, mulai dari bug kritis` (dilanjutkan: `Lanjutkan`, `Lanjut`)
- **Perubahan yang dilakukan:**
  - **Tahap 1 — Bug Layout & Navigasi Kritis:**
    - Menambahkan token brand `@theme` (Tailwind v4) serta definisi class `.otp` (`min-height: 48px`, `height: 52px`, `tabular-nums`, focus ring) di `app/globals.css`.
    - Menghapus nested `<Link>` / `<a>` di sekitar `<BrandLogo />` pada `modules/ffs_analysis_comparison_simulation_tools/views/ffs-analysis-page.tsx` dan `modules/risk_based_product_filtering/views/risk-based-filter-page.tsx`.
    - Membungkus 3 tabel pada `modules/ffs_explorer_interactive_breakdown/components/snapshot-tabs.tsx` dengan `<div className="overflow-x-auto">` dan memindahkan `flex` dari `<td>` ke `<span>` dalam sel.
    - Memperbaiki posisi bottom-sheet mobile `<dialog>` dengan `mt-auto` pada `modules/learning_progress_assessment/views/learning-progress-assessment-page.tsx`.
    - Menghapus view yatim legacy `modules/user_login_logout_session_management/views/dashboard-page.tsx`.
  - **Tahap 2 — Komponen Layout Bersama (`shared/components/`):**
    - Membuat `shared/components/site-header.tsx` (`SiteHeader` sticky `z-40`, drawer menu seluler `h-12 w-12`, dukungan `maxWidth` `6xl`/`7xl`/`1400`, `badge`, `centerSlot`, `rightSlot`, `mobileExtraSlot`).
    - Membuat `shared/components/compliance-footer.tsx` (`ComplianceFooter` full-bleed `#0F172A`, `<BrandLogo reverse />`, disclaimer kepatuhan OJK, `bottomClearanceClass` agar bar CTA mobile tidak menutupi footer atau menyisakan celah terang).
    - Membuat `shared/components/demo-banner.tsx` (`DemoBanner` bernuansa `#FEF3C7` / `#92400E` dengan `FlaskConical` `strokeWidth={2}`).
  - **Tahap 3 — Standarisasi Modul PB-01 s.d. PB-30 (62 file termodifikasi, 1 file yatim dihapus, 3 komponen bersama baru):**
    - Menyelaraskan header/navigasi, banner demo, footer kepatuhan, skala `<h1>` (`font-heading text-[28px] font-bold leading-tight md:text-4xl`), `font-heading` pada heading/badge, `.tabular-nums` pada angka/tanggal/kode referensi, target sentuh minimal `48px` (`min-h-12` / `h-12 w-12`), `lucide-react` `strokeWidth={2}`, palet warna brand (menghapus `rose-*`/`red-*`/`emerald-*`/`green-*`), serta microcopy Bahasa Indonesia baku (`"Anda"`, `"Masuk"`, `"Daftar Gratis"`, `"Keluar Akun"`, `"Menunggu Verifikasi"`, `"Lanjutkan"`).
    - Memperbaiki struktur `<button role="switch">` yang sebelumnya berada di dalam `<label>` pada `modules/risk_based_product_filtering/components/profile-context-panel.tsx`.
    - Memperbaiki hierarki heading (`h1 -> h2 -> h3`) pada katalog (`mutual-fund-catalogue-page.tsx`) dan panel handoff APERD (`aperd-handoff-page.tsx`, `handoff-review-panel.tsx`, `handoff-result-panel.tsx`), serta menambahkan `max-h-[calc(100dvh-4rem)] overflow-y-auto` pada drawer mobile Konsol Admin (`admin-console-page.tsx`).
    - Memperbaiki tautan navigasi `/ffs-lab/analisis` menjadi `/ffs-lab/analysis` di `modules/ffs_analysis_comparison_simulation_tools/views/ffs-analysis-page.tsx`.
    - Seluruh kontrol spesifik fitur, mode tab (`Pengguna`/`Admin Console`/`Editorial`/`Operator`), stepper, dan simulator demo dipertahankan.
- **Status verifikasi:**
  - Audit otomatis Node pada seluruh `modules/**/*.tsx` dan `shared/**/*.tsx`: `nestedLogo: 0`, `badColor: 0`, `stroke != 2: 0`, `kamu/informal: 0`, `min-h-[30..47px]: 0`.
  - Validasi `href` statis terhadap 38 rute `app/`: seluruh tautan valid (0 tautan mati). Catatan: `dashboard-personalized-learning-path-page.tsx` sengaja memakai app-shell sidebar sticky + top bar mobile sesuai wireframe.
  - `npx tsc --noEmit`: lulus tanpa galat (`EXIT:0`).
  - `npm run build` (Next.js 16.5.3 Turbopack): lulus (`EXIT:0`, seluruh rute statis & dinamis termasuk `/ffs-lab/analysis` terkompilasi).
  - `db/schema.prisma` tidak diubah (`git status --short db` bersih; `datasource db.provider = "postgresql"` tetap terjaga).


## 2026-12-20 — Perbaikan Bug Sesi Logout & Peringatan Login di Laman Paket Belajar (`/paket`)

- **Prompt pengguna:** `Ditemukan bug. Ketika sudah login, masuk dashboard, lihat paket, ketika masuk laman paket belajar tiba-tiba log-out dan ketika mau langganan keluar peringatan "masuk untuk melanjutkan"`
- **Akar masalah:**
  - `modules/subscription_package_management/views/subscription-package-management-page.tsx` menginisialisasi `userScenario` secara *hardcoded* ke `"visitor"` tanpa menyinkronkan sesi aktif dari `/api/auth/session` (atau fallback `sessionStorage` `orcapedia-demo-session`) maupun paket aktif pengguna dari `/api/subscriptions`. Akibatnya, `SiteHeader` menampilkan tombol `Masuk` / `Daftar Gratis` seolah pengguna logout, dan `choosePackage()` memicu dialog `"Masuk untuk melanjutkan"` saat memilih paket berbayar.
  - `modules/subscription_checkout_order_management/data/subscription-checkout.ts` (`resolveHandoffScenario`) hanya mencocokkan substring `"basic"`/`"plus"`/`"premium"` pada `packageVersionId`, padahal ID versi dari katalog PB-15 berbentuk UUID (`15000000-0000-4000-8000-000000000002` s.d. `...0104`), sehingga pilihan paket dari `/paket` tidak terbawa akurat ke `/checkout`.
- **Perubahan yang dilakukan:**
  - **`modules/subscription_package_management/views/subscription-package-management-page.tsx`:**
    - Menambahkan sinkronisasi sesi otomatis saat mount melalui `GET /api/auth/session` (dengan fallback `sessionStorage` `orcapedia-demo-session` saat jaringan/API gagal) serta pembacaan paket aktif pengguna dari `GET /api/subscriptions` (default aman ke `FREE`).
    - Menjaga `hasManualScenarioOverrideRef` agar perubahan manual pada dropdown simulasi tetap berfungsi, sekaligus menampilkan header autentikasi yang konsisten (badge paket, tombol `Dashboard`, dan `Akun`) serta placeholder loading singkat agar tidak terjadi *flash* tombol `Masuk` / `Daftar Gratis`.
    - Menambahkan guard `if (sessionLoading && !currentPlan) return;` pada `choosePackage()` untuk mencegah dialog login muncul sebelum pengecekan sesi selesai.
    - Memperkaya payload handoff `orcapedia-demo-package-handoff` dengan `packageCode`, `packageName`, `priceAmount`, `versionNumber`, dan `currentUserPlan`.
  - **`modules/subscription_checkout_order_management/data/subscription-checkout.ts`:**
    - Memperbarui `resolveHandoffScenario()` agar membaca `packageCode` (beserta `packageName`, `priceAmount`, `versionNumber`, `currentUserPlan`) serta mendukung pemetaan UUID demo PB-15 (`...0002`/`...0102`, `...0003`/`...0103`, `...0004`/`...0104`) selain pencocokan substring lama.
- **Status verifikasi:**
  - `npx tsc --noEmit`: lulus tanpa galat (`EXIT:0`).
  - `npm run build` (Next.js 16.5.3 Turbopack): lulus (`EXIT:0`, `102/102` halaman statis & seluruh route API terkompilasi). Catatan: percobaan pertama di sandbox gagal karena pembatasan NTFS junction point Windows (`os error 5`), dan rerun di luar sandbox berhasil penuh.


## 2026-12-21 — Implementasi Mode Live-Like Demo di Seluruh Aplikasi (PB-01 s.d. PB-30)

- **Prompt pengguna:** `/grill-me Buat mode live-like demo` (dilanjutkan konfirmasi rencana: `Sesuai`)
- **Perubahan yang dilakukan:**
  - **Fondasi Mode Terpusat & Utilitas `shared/`:**
    - Menambahkan `shared/lib/app-mode.ts` (`getAppMode`, `isLiveLikeDemoMode`, `isPrototypeMode`) dikendalikan env publik `NEXT_PUBLIC_APP_MODE` (default `"live_like_demo"`, opsi `"prototype"` untuk memunculkan kembali banner/panel QA).
    - Mendokumentasikan `NEXT_PUBLIC_APP_MODE="live_like_demo"` di `.env.example`.
    - Memperbarui `shared/lib/use-auth-status.ts` dengan hook `useAuthSession()` (menyertakan `role` dan `isStaff`) tanpa memutus kompatibilitas `useAuthStatus()`.
    - Memperbarui `shared/components/demo-banner.tsx` agar `return null` pada mode `live_like_demo`.
    - Memperbarui `shared/components/compliance-footer.tsx` untuk menampilkan catatan halus tahap pengembangan dan mode demo interaktif di bawah disclaimer kepatuhan OJK.
    - Membuat `shared/components/otp-inbox-toast.tsx` untuk notifikasi pesan masuk SMS/Email dengan kode verifikasi dan tombol **"Isi Otomatis"**.
  - **Auth, Akun, Profil Risiko & Dashboard (PB-01 s.d. PB-08):**
    - Membersihkan prefiks `"Simulasi "` produk, badge `MODE DEMO`, dan kontrol `Demo state` di `landing-page.tsx`.
    - Mengganti `Panel Demo` & teks OTP simulasi di `registration-page.tsx` dan `account-management-page.tsx` dengan `<OtpInboxToast />` serta catatan footer pengembangan/demo.
    - Memperbarui `login-page.tsx` agar menampilkan `<details>` rapi **"Masuk Cepat Akun Contoh"** (hanya Pengguna & Admin valid) dan menyembunyikan badge `MODE DEMO` serta akun uji QA saat `!isPrototypeMode()`.
    - Membersihkan badge/panel simulasi di `risk-scoring-classification-page.tsx`, `financial-readiness-profile-result-page.tsx`, dan `dashboard-personalized-learning-path-page.tsx` (plus menambahkan tautan `"Konsol Admin"` untuk staf).
  - **Edukasi, Level 1–3, Progress, Paket & My Library (PB-09 s.d. PB-16):**
    - Membatasi kontrol editorial/staf (`education-article-management-page.tsx`, `education-video-management-page.tsx`, `foundation-learning-page.tsx`, `advanced-learning-page.tsx`, `preview-config-page.tsx`) berdasarkan `useAuthSession().isStaff`.
    - Menyembunyikan panel simulasi & `PrototypeScenarioBar` saat `!isPrototypeMode()` di `intermediate-learning-page.tsx`, `learning-progress-assessment-page.tsx`, `subscription-package-management-page.tsx`, `my-library-page.tsx`, dan `prototype-scenario-bar.tsx`.
    - Mengganti tombol QA di `purchase-dialogs.tsx` dengan tombol natural **"Saya Sudah Bayar · Konfirmasi Pembayaran"** saat `!isPrototypeMode()` dan membersihkan kode internal (`PB-xx`, `AF-xx`, `DT-xx`).
  - **Checkout, Metode Pembayaran, Verifikasi Pembayaran & Langganan (PB-17 s.d. PB-20):**
    - Di `payment-processing-page.tsx` (`/pembayaran`), menyembunyikan `SimulatorDrawer` teknis & tombol buat order demo pada mode `live_like_demo`; menambahkan `handleLiveLikeConfirmPayment()` (jeda verifikasi ~1,5 detik lalu panggil `/api/payments/simulate` `SUCCESS`).
    - Di `instruction-panel.tsx` & `result-and-receipt-panel.tsx`, menampilkan tombol **"Saya Sudah Bayar · Cek Status"**, **"Bayar dengan {method}"**, serta membersihkan pill `DEMO` dan kode `PB-17`/`PB-19`.
    - Di `subscription-checkout-page.tsx`, menambahkan tombol natural **"Saya Sudah Bayar · Cek Status"** pada sub-view instruksi saat `!isPrototypeMode()` dan membersihkan badge/kode internal di komponen PB-17/18/19/20 (`status-badges.tsx`, `payment-method-modals.tsx`, `checkout-modals.tsx`, `order-summary-sidebar.tsx`, `payment-status-badge.tsx`, `activation-stepper.tsx`, `benefit-matrix.tsx`, `history-timeline.tsx`).
    - Membatasi tab Admin di `payment-method-management-page.tsx` untuk `isStaff` serta men-gate `applyDemoScenarioPreview` di `subscription-lifecycle-page.tsx`.
  - **FFS Lab, Explorer & Analysis Tools (PB-21 s.d. PB-23):**
    - Menyembunyikan simulator/badge demo QA dan membersihkan kode `PB-21`/`PB-22`/`PB-23` di `ffs-lab-access-page.tsx`, `access-gate-panel.tsx`, `workspace-panel.tsx`, `ffs-explorer-page.tsx`, `explorer-modals.tsx`, `snapshot-tabs.tsx`, `ffs-analysis-page.tsx`, dan `analysis-badges.tsx` sambil mempertahankan nama fitur asli (DCA Simulator, Sonar).
  - **Katalog, Detail Produk, Filter Risiko, APERD & Handoff (PB-24 s.d. PB-29):**
    - Menyembunyikan panel simulasi QA, badge `DEMO / SIMULASI`, dan membersihkan kode `PB-xx` di `mutual-fund-catalogue-page.tsx`, `catalogue-badges.tsx`, `catalogue-modals.tsx`, `product-card.tsx`, `product-detail-page.tsx`, `detail-badges.tsx`, `risk-based-filter-page.tsx`, `aperd-availability-page.tsx`, `admin-mapping-console.tsx`, `multi-aperd-comparison-page.tsx`, dan `aperd-handoff-page.tsx`.
    - Membatasi tab Admin Console di `aperd-availability-page.tsx` untuk `isStaff`.
    - Di `handoff-result-panel.tsx`, mengganti teks `"(Simulasi — tidak ada perpindahan nyata ke situs eksternal.)"` dengan konfirmasi natural bahwa tautan rujukan telah disiapkan (tetap di halaman OrcaPedia tanpa tab eksternal).
  - **Konsol Admin & RBAC Sesi Nyata (PB-30):**
    - Membuat helper server-only `modules/admin_partnership_compliance_system_management/lib/admin-auth.ts` (`resolveAdminRoleForRequest`) agar tidak membocorkan import server-only ke client component `admin-console-page.tsx`.
    - Memperbarui seluruh 18 route di `app/api/admin/**/route.ts` untuk memvalidasi sesi & peran staf di mode `live_like_demo` (401 jika belum login, 403 jika non-staf) dan memperbaiki duplikasi import `hasPermission` pada 8 route GET.
    - Memperbarui `admin-console-page.tsx` (guard akses khusus staf, badge peran statis menggantikan dropdown pemilih peran simulasi, menyembunyikan checkbox `Fase B2B aktif (sim)`) serta membersihkan `section-b2b.tsx`, `section-operational.tsx`, dan `section-policies.tsx`.
- **Status verifikasi:**
  - `npm ci` (di luar sandbox): lulus (`EXIT: 0`, 403 paket terpasang di worktree).
  - `npx prisma generate --schema db/schema.prisma`: lulus (`EXIT: 0`, Prisma Client v6.19.3).
  - `npx tsc --noEmit`: lulus tanpa galat (`EXIT: 0`).
  - `npm run build` (Next.js 16.5.3 Turbopack): lulus (`EXIT: 0`, `102/102` halaman statis & seluruh route API terkompilasi). Catatan: percobaan pertama di sandbox gagal karena pembatasan NTFS junction Windows (`os error 5`), rerun di luar sandbox berhasil penuh.

## 2026-12-21 — Penyelarasan Penyimpanan Langganan ke Single Source of Truth (PB-20)

- **Prompt pengguna:** `/grill-me Cek inkonsistensi penyimpanan subscription/langganan. Karena ketika saya baru berlangganan dan masuk ke ffs lab kembali jadi free, begitu juga jika kembali ke dashboard. Cek di lokal dahulu alurnya`
- **Akar masalah yang ditemukan:**
  1. `/paket` memakai katalog statis hardcoded (`15000000-...`) bukan UUID `SubscriptionPackageVersion` dari DB.
  2. `/checkout` berjalan murni di `sessionStorage` (`orcapedia-pb17-orders-v1`) dan tidak pernah memanggil API DB (`/api/orders`, `/api/payments/*`, `/api/subscriptions/fulfill`).
  3. `/pembayaran` (`payments.ts`) berhenti di `PAYMENT_CONFIRMED` tanpa auto-fulfill ke PB-20/PB-16, dan `fulfillSubscriptionOrder` menahan `UPGRADE` ke `REVIEW_REQUIRED`.
  4. UI `/dashboard`, `/belajar/level-2`, dan `/belajar/level-3` masih membaca state lokal/`sessionStorage`; sementara backend pembaca (`dashboard.ts`, `level2-quota.ts`, `level3.ts`) mengecek `Order.COMPLETED` alih-alih `UserSubscription` aktif (PB-20), dan `payments.ts` meng-hardcode `tierLabel: "Free Tier"`.
- **Perubahan yang dilakukan:**
  - `modules/subscription_activation_lifecycle_management/lib/lifecycle-engine.ts`: menambahkan helper terpusat `getActiveSubscriptionSnapshot` (PB-20 single source of truth), mengizinkan aktivasi `UPGRADE` secara default (`approvedUpgradePolicy === false` tetap menahan ke `REVIEW_REQUIRED`), serta menutup periode aktif/terjadwal lama secara atomik saat paket diganti.
  - `modules/premium_content_purchase/api/purchases.ts`: mengekstrak `fulfillContentPurchaseOrder` yang juga menutup order menjadi `COMPLETED` secara atomik.
  - `modules/payment_processing_verification/`: menambahkan `skipAutoFulfill` opsional di skema simulasi, auto-dispatch ke PB-20 (`SUBSCRIPTION`) / PB-16 (`CONTENT_PURCHASE`) setelah verifikasi pembayaran sukses di `payments.ts`, mengganti `tierLabel` dengan snapshot PB-20, dan memperbarui copy/CTA `result-and-receipt-panel.tsx` serta `payment-processing-page.tsx`.
  - `modules/dashboard_personalized_learning_path/api/dashboard.ts`, `modules/intermediate_learning/api/level2-quota.ts`, `modules/advanced_learning/api/level3.ts`: mengganti pembacaan `Order.COMPLETED` ke `getActiveSubscriptionSnapshot` dan memperkaya payload langganan/kuota/kredit Plus.
  - `modules/subscription_package_management/views/subscription-package-management-page.tsx`: menyinkronkan harga & UUID versi paket dari `GET /api/packages`, membaca `effectiveStatus` dari `/api/subscriptions`, dan meneruskan `?package=...&packageVersionId=...` ke `/checkout`.
  - `app/checkout/page.tsx` & `modules/subscription_checkout_order_management/views/subscription-checkout-page.tsx`: membungkus dengan `<Suspense>` dan menyambungkan seluruh alur `/checkout` (sesi, katalog, buat order, metode bayar DB, inisiasi instruksi, konfirmasi/simulasi, aktivasi, batal, dan riwayat order) ke API DB.
  - `modules/dashboard_personalized_learning_path/views/dashboard-personalized-learning-path-page.tsx`, `modules/intermediate_learning/views/intermediate-learning-page.tsx`, `modules/advanced_learning/views/advanced-learning-page.tsx`: menjadikan API DB sebagai sumber data default (`LIVE_DB`) dengan dropdown skenario khusus mode prototype; memperbaiki pemanggilan `/api/level-3/units` dan tipe `UserLearningUnitPurchase` / `BASIC_EXPIRED`.
  - Tidak ada perubahan skema tabel (`db/schema.prisma` dikembalikan ke `provider = "postgresql"` setelah uji lokal SQLite sementara; `.env` dan `db/dev.db` sementara sudah dihapus).
- **Status verifikasi:**
  - Uji alur lokal E2E di SQLite sementara (`dev.db` + seed, `next dev --webpack -p 3010`): seluruh 27 assertion lulus (`FREE` → `POST /api/orders` `NEW PLUS` → `initiate` → `simulate SUCCESS` auto-fulfill → `/api/subscriptions`, `/api/ffs-lab`, `/api/dashboard`, `/api/level-2/quota`, `/api/level-3/units`, `/api/payments` seluruhnya `PLUS` → `UPGRADE PREMIUM` → seluruhnya `PREMIUM`).
  - `db/schema.prisma` terverifikasi kembali ke `provider = "postgresql"`, `.env` dan `db/dev.db` terhapus, `npx prisma generate --schema db/schema.prisma` lulus.
  - `npx tsc --noEmit`: lulus (`EXIT: 0`).
  - `npx next build --webpack`: lulus (`EXIT: 0`, `102/102` halaman statis & seluruh route API terkompilasi). Catatan: di sandbox, build pertama gagal mengunduh Google Fonts (`ENOTFOUND`); rerun di luar sandbox berhasil penuh.


## 2026-12-21 — Perbaikan Katalog Reksa Dana (`/katalog`) Kosong (0 Produk)

- **Prompt pengguna:** `Ke mana perginya katalog reksa dana?` (dilanjutkan memilih opsi `2` — daftar produk kosong `0 produk` di `/katalog`).
- **Akar masalah:**
  - Build produksi Vercel (`npx prisma generate && npx prisma db push && npm run build`) tidak menjalankan `npm run db:seed`, sehingga tabel `mutual_fund_products`, `investment_managers`, `product_data_sources`, dan `product_aperd_availability` bisa kosong pada database baru atau database yang terakhir di-seed sebelum PB-24 ditambahkan.
  - `/katalog` membaca 100% dari DB melalui `/api/catalogue` dan `/api/catalogue/filters` tanpa auto-bootstrap mode `DEMO`, serta ketiga route katalog belum menetapkan `export const dynamic = "force-dynamic"` dan fetch klien belum memakai `cache: "no-store"`.
- **Perubahan yang dilakukan:**
  - **Helper auto-bootstrap idempoten:** Membuat [demo-bootstrap.ts](file:///C:/Users/user/.gemini/antigravity/worktrees/OrcaPedia/katalog_reksa_dana_hilang/modules/mutual_fund_product_catalogue/lib/demo-bootstrap.ts) (`ensureDemoCatalogueDataSeeded`) yang hanya aktif ketika `environment === "DEMO" && dataMode === "DEMO"` (isolasi DT-24 `DB-24-12` terjaga ketat terhadap `LIVE`/`SANDBOX`), menggunakan single-flight + cache per proses, toleran terhadap race condition serverless (`upsert`, cek source eksisting, tangkap `P2002`), dan tidak mengembalikan produk yang sengaja diarsipkan admin. Mengisi 4 MI aktif (`MI-SIM-001` s.d. `MI-SIM-004`), 12 produk `PUBLISHED` (`PRD-0001-SIM` s.d. `PRD-0012-SIM`, 3 per kategori), `product_data_sources` terverifikasi, serta mapping APERD PB-27 awal untuk `PRD-0004-SIM` (5 APERD) dan `PRD-0011-SIM` (2 APERD: `APERD_A` dan `APERD_C`).
  - **Integrasi engine:** Menghubungkan `await ensureDemoCatalogueDataSeeded(ctx)` pada `listMutualFundProducts`, `getMutualFundProductCatalogueFilters`, dan `getMutualFundProductReference` di [catalogue-engine.ts](file:///C:/Users/user/.gemini/antigravity/worktrees/OrcaPedia/katalog_reksa_dana_hilang/modules/mutual_fund_product_catalogue/lib/catalogue-engine.ts).
  - **Pencegahan cache API & sinkronisasi UI:** Menambahkan `export const dynamic = "force-dynamic";` pada `app/api/catalogue/route.ts`, `app/api/catalogue/filters/route.ts`, dan `app/api/catalogue/[id]/route.ts`; menambahkan `cache: "no-store"` pada fetch klien dan penyegaran ulang `fetchFilters()` sekali saat cold-start bootstrap di [mutual-fund-catalogue-page.tsx](file:///C:/Users/user/.gemini/antigravity/worktrees/OrcaPedia/katalog_reksa_dana_hilang/modules/mutual_fund_product_catalogue/views/mutual-fund-catalogue-page.tsx).
  - **Skema database:** Tidak ada perubahan pada `db/schema.prisma` (`provider = "postgresql"` tetap terjaga).
- **Status verifikasi:**
  - `npm ci`: lulus (`EXIT: 0`, 403 paket).
  - Uji integrasi pada database SQLite kosong sementara (`db/dev-katalog-test.db`, `0` baris awal di semua tabel): seluruh **7/7** check lulus (DB kosong, mode `LIVE` tidak memicu seed `DEMO`, parallel cold-start menghasilkan 12 produk / 4 MI / 3 per kategori, referensi `PRD-0004-SIM` + 5 mapping APERD, isolasi `LIVE` pasca-bootstrap tetap 0, idempotensi bootstrap tanpa duplikasi, serta `npx tsx db/seed.ts` pasca-bootstrap tanpa duplikasi: 12 produk `PUBLISHED`, 4 MI aktif, 16 source, 7 mapping APERD). Seluruh file uji sementara telah dihapus bersih.
  - `db/schema.prisma` terverifikasi `provider = "postgresql"`, `npx prisma generate --schema db/schema.prisma` lulus, dan `npx tsc --noEmit` lulus (`EXIT: 0`).
  - `npm run build`: percobaan pertama di sandbox gagal karena pembatasan NTFS junction Windows pada Turbopack (`os error 5`); rerun di luar sandbox lulus penuh (`EXIT: 0`, `100/100` halaman statis & seluruh route API katalog ter-render dinamis `ƒ`).


## 2026-12-21 — Perbaikan Hak Akses & Badge Paket di `/education` dan `/video`

- **Prompt pengguna:** `Di */education khususnya artikel masih free padahal sudah level 3` (disertai tangkapan layar `/education` yang menampilkan badge `Free` di header dan label `Berbayar · ada preview` pada artikel Level 3).
- **Akar masalah:**
  - `modules/education_article_management/views/education-article-management-page.tsx` dan `modules/education_video_management/views/education-video-management-page.tsx` meng-hardcode `const isPremium = scenario === "premium";` berbasis `sessionStorage` demo (yang hanya bisa diubah dari `DemoBanner`, tersembunyi pada mode default `live_like_demo`) tanpa menyinkronkan status langganan/entitlement nyata dari PB-20, kuota Level 2 (PB-12), maupun pembelian satuan My Library (PB-16).
  - Pada backend `modules/education_article_management/api/articles.ts` (`handleListArticles`), `bodyContent` artikel `LEVEL_3` selalu di-set `null` tanpa memeriksa sesi/entitlement, dan `app/api/education/articles/route.ts` serta `app/api/education/videos/route.ts` belum menetapkan `export const dynamic = "force-dynamic"`.
- **Perubahan yang dilakukan:**
  - Membuat `modules/education_article_management/types/education-access.ts` (DTO client-safe & helper `resolveLevel3UnlockReason` beserta alias slug/kode unit Level 3).
  - Membuat `modules/education_article_management/lib/education-access.ts` (`resolveEducationAccessContext` berbasis PB-20 `getActiveSubscriptionSnapshot`, PB-12 quota window, PB-16 `userLearningUnitPurchase`, dan PB-08 learning path, dengan fallback aman untuk `FREE_PACKAGE_VERSION_NOT_AVAILABLE`).
  - Memperbarui `app/api/education/articles/route.ts` & `app/api/education/videos/route.ts` (`export const dynamic = "force-dynamic"`).
  - Memperbarui `modules/education_article_management/api/articles.ts` & `modules/education_video_management/api/videos.ts` agar mengevaluasi `hasFullAccess` dan meng-gate `bodyContent` di sisi server serta mengembalikan `accessContext`.
  - Memperbarui `modules/education_article_management/views/education-article-management-page.tsx` & `modules/education_video_management/views/education-video-management-page.tsx` untuk menyinkronkan `accessContext` saat mount dan `window` focus, memperbarui badge paket di header (`Free`/`Basic`/`Plus`/`Premium` + peran staf), label/ikon kartu katalog Level 2 & Level 3 (`Termasuk Premium`, `Dimiliki · My Library`, `Terbuka · Kredit Plus`, `Kredit Plus tersedia · ada preview`), filter/badge jalur belajar, banner kuota Level 2, gate preview Level 3 & tombol coba lagi `unverified`, serta tombol review berbasis `isReviewer`.
  - Tidak ada perubahan skema database (`db/schema.prisma` tetap `provider = "postgresql"`).
- **Status verifikasi:**
  - Uji API E2E lokal pada database SQLite sementara (`db/dev-edu-test.db` + `db push` + `npm run db:seed`, `next dev --webpack -p 3011`): seluruh **40/40** assertion lulus (anonim → `FREE`/terkunci, `raka@orcapedia.id` → `FREE`/terkunci, `dimas@orcapedia.id` → `PLUS`/`level2Unlimited=true`/`redeemedUnitCodes=["SEED-L3-UNIT-01"]`, lalu upgrade ke `PREMIUM` lewat `POST /api/orders` → `/api/payments/initiate` → `/api/payments/simulate` `SUCCESS` → seluruh artikel & video Level 3 terbuka dengan `bodyContent` tidak `null`).
  - `db/schema.prisma` telah dikembalikan ke `provider = "postgresql"`; `.env` dan `db/dev-edu-test.db*` sementara sudah dihapus.
  - `npx prisma generate --schema db/schema.prisma`: lulus (`EXIT: 0`).
  - `npx tsc --noEmit`: lulus (`EXIT: 0`).
  - `npm run build` (Next.js 16.5.3 Turbopack, dijalankan di luar sandbox karena pembatasan NTFS junction Windows pada sandbox): lulus (`EXIT: 0`, `98/98` halaman statis & seluruh route API dinamis termasuk `/api/education/articles` dan `/api/education/videos`).


## 2026-12-21 — Pengujian E2E Live Deployment (`https://orca-pedia.vercel.app/`)

- **Prompt pengguna:** `https://orca-pedia.vercel.app/ Tes websitenya dengan akun baru, beri tahu saya kredensialnya. Lalu, tes websitenya sampai selesai proses pembelajaran` (disertai alamat remote debugging Chrome `127.0.0.1:9222`).
- **Perubahan yang dilakukan:** Tidak ada perubahan kode aplikasi. Melakukan pengujian end-to-end melalui browser Chrome terisolasi (`test_orca_pedia`) dengan akun uji baru (`budi.orca.test20261221@example.com` / `OrcaTest2026!`) dari landing page, registrasi & OTP demo (`123456`), login, asesmen profil risiko (`RPA-482910`), hingga penyelesaian penuh unit pembelajaran **LU-01: Pengertian dan tujuan reksa dana** (`/belajar/progres/pengertian-dan-tujuan`), serta pengecekan sinkronisasi di `/dashboard`, `/foundation`, dan `/my-library`.
- **Status verifikasi:**
  - Registrasi, OTP demo, login (`POST /api/auth/login` 200), dan 1 unit penuh **LU-01** berhasil diselesaikan 100% (3/3 komponen wajib: Artikel 100%, Video 216/240 detik = 90%, Kuis mini 2/2 benar / Attempt #1; status `Unit selesai pada 21 Des 2026`). Tidak ada error 404/500 atau JS console error.
  - Ditemukan 5 temuan bug/kendala: (1) **[Tinggi]** progres LU-01 (`localStorage`) & hasil asesmen tidak tersinkronisasi ke `/dashboard` (tetap `0% / 0 dari 5 materi` dan `Asesmen profil risiko belum selesai` setelah reload); (2) **[Sedang]** `/hasil-profil` menampilkan hasil profil **Konservatif** & **Belum Siap Berinvestasi** yang tidak sesuai jawaban (*hardcoded*); (3) **[Sedang]** inkonsistensi akun baru di `/foundation` (`LU-01`/`LU-02` sudah `Sudah dibuka`) dan `/my-library` (badge `Basic` & 4 pembelian demo *hardcoded*); (4) **[Minor UI]** lingkaran progres unit menampilkan `100%` sebelum `Tandai Selesai` diklik pada artikel; (5) **[Minor Aksesibilitas]** 4 form field tanpa `id`/`name` di `/` dan elemen `radio` bersarang di `/asesmen`.


## 2026-12-21 — Penyusunan Rencana Perbaikan 5 Temuan Bug & Kendala Uji E2E

- **Prompt pengguna:** `Berdasarkan temuan bug dan kendala, buat rencana perbaikannya`
- **Perubahan yang dilakukan:**
  - Tidak ada perubahan kode aplikasi maupun skema database (`db/schema.prisma` tetap `provider = "postgresql"`).
  - Melakukan audit kode sumber lintas modul (`PB-01`, `PB-05`, `PB-06`, `PB-07`, `PB-08`, `PB-11`, `PB-13`, `PB-14`, `PB-16`) terhadap 5 temuan bug/kendala hasil pengujian E2E live deployment (`https://orca-pedia.vercel.app/`).
  - Menyusun rencana perbaikan terstruktur (4 fase implementasi + strategi verifikasi E2E & aksesibilitas) pada artefak `implementation_plan.md` mencakup:
    1. Penyambungan penuh pipeline `/asesmen` → `/penilaian-risiko` → `/hasil-profil` → `/dashboard` ke API DB (`PB-05`..`PB-08`) dan penghapusan bug pencocokan ID vs kode opsi pada `/hasil-profil`.
    2. Penyambungan `/belajar/progres/[slug]` ke API DB (`PB-14`), perbaikan agregasi komponen wajib (Artikel + Video + Kuis) & pencegahan auto-complete artikel sebelum `Tandai Selesai`, lookup DB-first untuk slug unit jalur belajar, serta pembatasan pembulatan progres UI maksimal `99%` selama unit belum selesai.
    3. Penghapusan status `opened: true` *hardcoded* di `/foundation` dan fixture `initialSimulatedPurchases` / badge `Basic` *hardcoded* di `/my-library` (serta `/belajar/level-3`) dengan sinkronisasi penuh ke API DB.
    4. Perbaikan aksesibilitas 4 kontrol form tanpa `id`/`name` di `/` dan penghapusan elemen `radio` bersarang (`<label role="radio">` membungkus `<input type="radio">`) di `/asesmen`.
- **Status verifikasi:** Rencana selesai disusun dan menunggu persetujuan pengguna sebelum eksekusi perubahan kode.


## 2026-12-21 — Pembaruan Rencana Perbaikan dengan Laporan QA Manual (4 Halaman)

- **Prompt pengguna:** `cocokkan juga dengan laporan QA manual` (disertai 4 halaman tangkapan layar & catatan QA manual akun Premium `Kurniawan Aji`).
- **Perubahan yang dilakukan:**
  - Tidak ada perubahan kode aplikasi maupun skema database (`db/schema.prisma` tetap `provider = "postgresql"`).
  - Mencocokkan seluruh catatan QA manual dengan kode sumber dan memperbarui artefak `implementation_plan.md` dari 4 fase menjadi **6 fase** untuk mencakup 4 temuan tambahan dari QA manual:
    1. **[Tinggi / Blocker] `/ffs-lab` macet di `"Menyiapkan workspace..."`**: `ffs-lab-access-page.tsx` menyembunyikan tombol simulator `Workspace READY` pada mode `live_like_demo` tanpa *auto-ready* ke `POST /api/ffs-lab/sessions/[id]/ready` (plus perbaikan typo kalimat terpotong di `workspace-panel.tsx`).
    2. **[Tinggi/Sedang] Cek ketersediaan APERD buntu & kosong**: `AperdAvailabilityModal` di `catalogue-modals.tsx` hanya menampilkan modal disclaimer tanpa tautan ke `/katalog/[id]/aperd`, dan hanya 2 dari 12 produk (`PRD-0004-SIM`, `PRD-0011-SIM`) yang memiliki mapping APERD di `demo-bootstrap.ts` & `db/seed.ts` (produk pertama `PRD-0001-SIM` kosong).
    3. **[Sedang] Kuis Level 3 non-interaktif & panel `LU-37` "Akses ditahan" bagi akun Premium**: `advanced-learning-page.tsx` hanya menampilkan teks mati berisi `PB-14` tanpa CTA ke `/belajar/progres/[slug]`, serta tidak menimpa `initialSimulatedPurchases` ketika `/api/my-library` mengembalikan 0 item.
    4. **[Sedang] Video Level 2 tidak bisa diputar & sisa copy demo `/video`**: `intermediate-learning-page.tsx` memakai placeholder statis *"Pemutar video belum terhubung ke layanan media."* & teks *"pada skenario simulasi ini"*; `education-video-management-page.tsx` masih memiliki badge *hardcoded* `Jalur belajar demo`, teks `PB-10`/`PB-14`, dan panel debug event pada mode `live_like_demo`.
- **Status verifikasi:** Rencana perbaikan terpadu selesai diperbarui dan menunggu konfirmasi pengguna sebelum eksekusi.


## 2026-12-21 — Audit Cakupan & Validasi Penyatuan Rencana Perbaikan

- **Prompt pengguna:** `Apakah kedua implementation plan sudah disatukan dan dicek cakupannya?`
- **Perubahan yang dilakukan:**
  - Memverifikasi bahwa hanya ada satu dokumen rencana perbaikan terpadu (`implementation_plan.md`) tanpa duplikasi file di direktori artefak maupun repositori.
  - Melakukan audit ulang item per item terhadap seluruh 5 temuan uji E2E dan 4 halaman laporan QA manual, dan melengkapi 3 celah tambahan ke `implementation_plan.md`: (1) navigasi `handleConfirmHandoff()` di `aperd-availability-page.tsx` menuju `/katalog/[id]/lanjut` (PB-29) agar alur APERD tidak berhenti di toast; (2) pemetaan `slug` unit Level 2 (`LU-21`, `LU-22`) dan sinkronisasi `POST /api/level-2/quota` pada `intermediate-learning-page.tsx` agar pengguna dapat menyelesaikan hingga 5/5 materi (100%) di Dashboard; (3) gating kalimat simulasi di `education-article-management-page.tsx` baris 1275 pada mode `live_like_demo`.
- **Status verifikasi:** Seluruh 9 temuan (5 E2E + 4 QA manual) + 3 celah lanjutan terkonfirmasi tercakup penuh dalam 1 rencana terpadu 6 fase.


## 2026-12-21 — Konsolidasi, Merge & Pembersihan Seluruh Branch ke `main`

- **Prompt pengguna:** `- Commit dan push semua branch lalu selesaikan semua branch-nya` & `- Untuk selanjutnya langsung di push/commit di main`
- **Perubahan yang dilakukan:**
  - Commit & push perubahan tertunda pada branch `test_learning_process` (`25b13fe`) dan `rencana_perbaikan_bug` (`be74df0`).
  - Menggabungkan `test_learning_process` dan `rencana_perbaikan_bug` ke `main` (menyelesaikan konflik append pada `project/prompt-log.md` dengan mempertahankan seluruh entri kronologis) lalu push `main` ke `origin/main`.
  - Menghapus seluruh branch remote yang sudah ter-merge (`fix_education_article_access`, `fix_subscription_storage_flow`, `tambah_video_kelas`, `test_learning_process`, `rencana_perbaikan_bug`), menghapus worktree selesai (`fix_education_article_access`, `katalog_reksa_dana_hilang`, `teliti_env_var`, `test_learning_process`), serta menghapus seluruh branch lokal selain `main` (`delet`, `status`, `fix_education_article_access`, `katalog_reksa_dana_hilang`, `teliti_env_var`, `test_learning_process`, `rencana_perbaikan_bug`).
  - Memverifikasi `db/schema.prisma` tetap menggunakan `provider = "postgresql"`.
  - Mencatat kebijakan kerja baru pengguna: seluruh commit & push berikutnya dilakukan langsung ke branch `main`.
- **Status verifikasi:** Seluruh branch selesai di-merge ke `main`, `origin/main` tersinkronisasi, hanya tersisa branch `main` di lokal dan remote.


## 2026-12-21 — Eksekusi Rencana Perbaikan Bug Terpadu (6 Fase)

- **Prompt pengguna:** Menyetujui artefak `implementation_plan.md` untuk mengeksekusi rencana perbaikan bug terpadu dari 5 temuan E2E live deployment + 4 temuan QA manual (akun Premium `Kurniawan Aji`) + 3 celah lanjutan hasil audit cakupan, dengan commit & push langsung ke branch `main`.
- **Perubahan yang dilakukan (45 file kode di `C:\OrcaPedia`, tanpa perubahan `db/schema.prisma`):**
  1. **Fase 1 — Pipeline Asesmen, Penilaian & Hasil Profil (`PB-05`, `PB-06`, `PB-07`):**
     - Menambahkan `export const dynamic = "force-dynamic";` pada `/api/risk-assessment`, `/api/risk-assessment/submit`, `/api/risk-scoring`, dan `/api/profile-result`.
     - Menyambungkan `risk-profiling-assessment-page.tsx`, `risk-scoring-classification-page.tsx`, dan `financial-readiness-profile-result-page.tsx` ke API database (menghapus bug pencocokan `option.id` vs `option.code`, menghapus fallback `Konservatif` / `Belum Siap Berinvestasi` dan ID *hardcoded* `RPA-482910`).
     - Memperbarui `modules/risk_scoring_classification/api/scoring.ts` (`handleRetryRiskScoring`) agar idempoten menjalankan `evaluateFinancialReadiness` + `assignLearningPathForUser`.
     - Menghapus `role="radio"` bersarang pada `<label>` di `/asesmen` dengan memakai native `<input id="risk-opt-..." type="radio" />` + `htmlFor` + `focus-within:ring-2`.
  2. **Fase 2 — Progres Unit, Guardrail 99%, & Sinkronisasi Dashboard (`PB-14`, `PB-08`):**
     - Menambahkan `export const dynamic = "force-dynamic";` pada `/api/learning-progress/[slug]`, `/api/learning-progress/[slug]/quiz`, dan `/api/dashboard`.
     - Memperbarui `progress-assessment.ts` (`recalculateUnitProgress`, pencegahan auto-complete artikel sebelum `ARTICLE_COMPLETED`, pembatasan `<= 99%` saat unit belum selesai, evaluasi akses Level 2/3, dan sinkronisasi `readingProgressPercent`/`watchedSegments`/`lastActivityAt`/`bodyContent`).
     - Memperbarui `grade-quiz.ts`, `progress-storage.ts`, dan `app/belajar/progres/[slug]/page.tsx` (`force-dynamic`, lookup unit **DB-first** untuk Level 1–3).
     - Menyambungkan `learning-progress-assessment-page.tsx` ke API DB (membatasi tampilan progres maksimal `99%` sebelum `unitComplete`, breadcrumb/nav dinamis per level, dan atribut `id`/`name` pada slider video) serta memperbarui `dashboard-personalized-learning-path-page.tsx` untuk navigasi langsung ke `/belajar/progres/${unit.slug}` dan refresh saat `focus`/`visibilitychange`.
  3. **Fase 3 — Auto-Ready FFS Lab (`PB-21`):**
     - Menambahkan `export const dynamic = "force-dynamic";` pada `/api/ffs-lab`.
     - Menambahkan `useEffect` ber-guard `autoReadyRef` di `ffs-lab-access-page.tsx` untuk memanggil `POST /api/ffs-lab/sessions/${id}/ready` (`auto-ready-${id}`) pada mode `live_like_demo` saat status `INITIALIZING` agar tidak macet di spinner, serta memperbaiki kalimat terpotong di `workspace-panel.tsx`.
  4. **Fase 4 — Pemetaan APERD, Cold-Start Bootstrap & Handoff (`PB-24`, `PB-27`, `PB-25`):**
     - Menambahkan `export const dynamic = "force-dynamic";` pada `/api/aperd-availability/[productId]`, `/api/product-detail/[id]`, dan `/api/multi-aperd-comparison/[productId]`.
     - Mengarahkan tombol `"Cek ketersediaan APERD"` di `mutual-fund-catalogue-page.tsx` langsung ke `/katalog/[id]/aperd`, menambahkan tautan APERD & perbandingan pada `catalogue-modals.tsx`, serta menavigasi `handleConfirmHandoff()` di `aperd-availability-page.tsx` menuju `/katalog/[id]/lanjut?aperdId=...&entry=PRODUCT_DETAIL`.
     - Memperluas mapping APERD terverifikasi di `demo-bootstrap.ts` & `db/seed.ts` untuk 11/12 produk (`PRD-0001-SIM` s.d. `PRD-0011-SIM`; `PRD-0012-SIM` tetap kosong untuk uji empty state) dan memanggil `ensureDemoCatalogueDataSeeded(ctx)` pada `availability-engine.ts`.
  5. **Fase 5 — Konsistensi Akun Baru & Premium, Video Level 2, & Pembersihan Copy Demo (`PB-11`, `PB-12`, `PB-13`, `PB-16`, `PB-10`, `PB-09`):**
     - Menambahkan `export const dynamic = "force-dynamic";` pada `/api/foundation/units`, `/api/my-library`, dan `/api/level-2/quota`.
     - Menghapus `opened: true` *hardcoded* pada `LU-01`/`LU-02` di `foundation-learning.ts` serta menyinkronkan `foundation.ts` & `foundation-learning-page.tsx` ke progres dan paket DB.
     - Menyinkronkan `purchases.ts` & `my-library-page.tsx` ke DB (menghapus fixture `initialSimulatedPurchases` & badge `Basic` default pada `live_like_demo`, menambahkan state `unauthenticated` dan allowlist `PurchaseStatusReasonCode`).
     - Memperbaiki `advanced-learning-page.tsx` agar membersihkan data demo saat `/api/my-library` mengembalikan `0` item (menghilangkan panel `LU-37` `"Akses ditahan"` dan `My Library (2)` palsu bagi akun Premium) serta mengganti teks mati `PB-14` menjadi CTA `"Kerjakan kuis & catat progres"` → `/belajar/progres/${selectedUnit.slug}`.
     - Menambahkan `slug` pada unit Level 2 (`intermediate-learning.ts`), mengembalikan `units` & `consumedUnitSlugs` dari `level2-quota.ts`, mengganti placeholder statis video Level 2 dengan `PreviewVideoPlayer`, menyambungkan `confirmOpen()` ke `POST /api/level-2/quota`, dan menambahkan CTA ke `/belajar/progres/[slug]`.
     - Meng-gate copy simulasi, badge `Jalur belajar demo`, teks `PB-10`/`PB-14`, dan panel debug event pada `education-video-management-page.tsx` serta kalimat simulasi footer pada `education-article-management-page.tsx` ke mode prototipe.
  6. **Fase 6 — Aksesibilitas Landing Page (`PB-01`):**
     - Menambahkan `id`, `name`, `htmlFor`, dan `autoComplete` pada 4 field form (`#landing-product-sort`, `#b2b-institution-name`, `#b2b-pic-email`, `#b2b-participant-count`) di `modules/landing_page/views/landing-page.tsx`.
- **Skema database (`db/schema.prisma`):** Tidak ada perubahan (`git diff --stat db/schema.prisma` kosong, tetap `provider = "postgresql"`).
- **Status verifikasi:**
  - Uji E2E end-to-end pada database SQLite sementara terisolasi (`run-e2e.ps1` + `e2e-bugfix-verify.mjs`, `next dev --webpack -p 3015`): **40/40 pemeriksaan lulus** (`EXIT: 0`), mencakup akun baru `FREE` kosong, asesmen Moderat+ADEQUATE & Agresif+NO_EMERGENCY (`LP-READINESS v1`), progres LU-01 + guardrail `ARTICLE_PROGRESS_UPDATED 100%` (tetap `<= 99%`) → `ARTICLE_COMPLETED` (`3/3` / `100%`), sinkronisasi Dashboard (`20%`) & Foundation, SSR `/belajar/progres/kesiapan-finansial-dan-dana-darurat` (`200 OK`), upgrade `PREMIUM` + Level 3 `OPEN` + `/api/my-library` tetap `items=[]`, FFS Lab `INITIALIZING` → `ACTIVE` idempoten, katalog 12 produk + `PRD-0001-SIM` (`>= 2` APERD) + `PRD-0012-SIM` (empty state), serta `/api/level-2/quota` (`units` & `consumedUnitSlugs`). File sementara dibersihkan dan Prisma Client PostgreSQL dipulihkan.
  - `npx prisma generate --schema db/schema.prisma`: lulus (`EXIT: 0`, Prisma v6.19.3).
  - `npx tsc --noEmit`: lulus (`EXIT: 0`).
  - `npm run build` (Next.js 16.5.3 Turbopack): lulus (`EXIT: 0`, `89/89` halaman statis & seluruh route API yang diubah tercatat dinamis `ƒ`).
  - Audit statis pada view yang diubah: bersih (0 teks `PB-14`/`PB-10`/`skenario simulasi`/`Jalur belajar demo` tanpa gating, 4/4 field landing memiliki `id`/`name`, 0 `role="radio"` pada `<label>`).


## 2026-12-21 — Pengujian Komprehensif Live Deployment (`https://orca-pedia.vercel.app/`)

- **Prompt pengguna:** `Tes https://orca-pedia.vercel.app/ secara komprehensif` (dilanjutkan pemberian alamat remote debugging Chrome `127.0.0.1:9222`).
- **Perubahan yang dilakukan:** Tidak ada perubahan kode aplikasi maupun `db/schema.prisma`. Melakukan audit QA end-to-end 5 batch pada **seluruh 38/38 rute halaman (`app/**/page.tsx`, `PB-01` s.d. `PB-30`)** melalui Chrome terisolasi (`isolatedContext=orcapedia-qa`, desktop `1280×800` & spot-check mobile `375×812`) menggunakan akun uji baru (`qa.orca.20261221.1415@example.com` / `OrcaQA2026!`, melewati siklus penuh `Free → Plus → Premium` + `LU-01` selesai), akun uji negatif (`pending@orcapedia.id`, `suspended@orcapedia.id`), dan akun `admin@orcapedia.id` (read-only pada `/admin` dan halaman editorial).
- **Status verifikasi:**
  - Seluruh **38/38 rute** dapat diakses (`HTTP 200`, `0` uncaught JS exception, `0` gambar rusak, `0` horizontal overflow mobile `375×812`).
  - **Regresi commit `4d0b280`:** Seluruh 12 pemeriksaan regresi lulus (termasuk hasil profil **Moderat + Siap Mengevaluasi Produk** & ID attempt UUID asli, `0` `<label role="radio">`, guardrail progres `≤99%` → `100%` & sinkronisasi Dashboard `20%`, Foundation & My Library akun baru/Premium bersih, `/paket` tetap login & sinkronisasi `Free → Plus → Premium`, FFS Lab auto-ready `INITIALIZING → ACTIVE`, `PRD-0001-SIM` langsung ke `/aperd` dengan 3 APERD `Tersedia`, navigasi langsung `/lanjut` tanpa sisa copy simulasi, pemutar video Level 2 aktif, `/video` bersih dari badge/debug demo, logo dinamis `/` ↔ `/dashboard`, dan 4 form field `/` ber-`id`/`name`).
  - **Temuan baru:** (1) **[Kritis/RBAC]** `/foundation/editorial` tidak memiliki guard peran staf (dapat diakses oleh `USER`); (2) **[Tinggi/Seed DB Produksi]** `ffs_snapshots` (`PUBLISHED`) & `nab_series` kosong (5 produk FFS → `/ffs-lab/explorer` kosong, Kinerja/Risiko/Pelacakan/Perbandingan/Sonar terblokir, `/katalog/[id]` tanpa data FFS), ruleset `/katalog/filter-risiko` kosong (`RULESET_UNAVAILABLE`), dan `aperd_referral_configs` kosong (`REFERRAL_CONFIG_UNAVAILABLE` di `/katalog/[id]/lanjut`); (3) **[Sedang]** `/akun` hanya menyimpan edit nama & preferensi ke `sessionStorage` tanpa API DB (tanggal `Dibuat`=`Belum tersedia`), 6/8 kartu Level 2 & sebagian Level 3 belum ter-seed di DB (`404 UNIT_NOT_FOUND` pada `/api/learning-progress/[slug]`), dan tautan `#syarat-penggunaan`/`#pemberitahuan-privasi` mati di `/daftar`; (4) **[Minor]** kebocoran kode internal `PB-xx`, beberapa copy usang & reason redirect `/masuk`, `SUBSCRIPTION_EXPIRED` saat upgrade FFS Lab, serta atribut `id`/`name`/`aria-expanded`/`aria-label`/`autocomplete` di beberapa kontrol form.
  - Laporan lengkap disimpan di artefak percakapan `qa-report-orca-pedia.md`.


## 2026-12-21 — Penggabungan Laporan QA Otomatis & QA Manual (5 Halaman) ke Rencana Perbaikan Terpadu

- **Prompt pengguna:** `Hubungkan dengan laporan dari QA, gabungkan, lalu buat rencana perbaikannya` (disertai 5 halaman laporan QA manual akun Premium `Kurniawan Aji`).
- **Perubahan yang dilakukan:** Tidak ada perubahan kode aplikasi maupun `db/schema.prisma`. Mengaudit kode sumber terkait seluruh temuan QA otomatis (38 rute) dan 5 halaman laporan QA manual, mengidentifikasi akar masalah terpadu (bypass RBAC `/foundation/editorial`, konflik kode/slug kurikulum & unit belum ter-seed, keterputusan produk Katalog ↔ FFS Lab + absennya auto-bootstrap snapshot FFS/NAB/Filter Risiko/Referral di DB produksi, dead-end toast `/katalog/[id]`, persistensi `/akun`, link legal `/daftar`, serta isu copy/UX/a11y), lalu menyusun artefak rencana perbaikan terpadu 6 fase pada `implementation_plan.md`.
- **Status verifikasi:** Rencana perbaikan terpadu selesai disusun dan menunggu persetujuan pengguna sebelum eksekusi perubahan kode.



## 2026-12-21 — Implementasi Fase 1 (RBAC `/foundation/editorial`) & Fase 2 (Penyelarasan Kurikulum & Auto-Bootstrap 28 Unit)

- **Prompt pengguna:** `Implementasikan fase satu dan dua`
- **Perubahan yang dilakukan:**
  1. **Fase 1 — Penutupan Bypass RBAC Editorial (`P0`):**
     - `modules/foundation_learning/views/foundation-learning-page.tsx`: menambahkan state loading saat `!isPrototype && auth.loading` dan memblokir render `<FoundationEditorialPanel />` untuk non-staf (`!isStaff`), menggantinya dengan panel `"Akses Khusus Staf"` lengkap dengan ikon `LockKeyhole` dan tombol navigasi `min-h-12` ke `/foundation`, `/dashboard`, serta `/masuk?reason=required`.
     - `modules/education_article_management/views/education-article-management-page.tsx`: menambahkan state loading saat `!isPrototype && auth.loading`, menghapus kalimat usang `"RBAC PB-30 belum terhubung..."`, serta menambahkan pemetaan kode `LU-06`/`LU-12` di `mapLearningPathUnitCode`.
     - `modules/education_video_management/views/education-video-management-page.tsx`: menambahkan state loading saat `!isPrototype && auth.loading` dan menghapus kalimat usang `"RBAC PB-30 belum terhubung..."`.
  2. **Fase 2 — Auto-Bootstrap Idempoten & Penyelarasan 28 Unit Kurikulum (`P1`):**
     - Membuat `shared/lib/demo-curriculum-bootstrap.ts` sebagai single source of truth untuk 5 topik edukasi, 28 unit kanonis (12 Level 1 `LU-01`..`LU-12`, 8 Level 2 `LU-21`..`LU-28`, 8 Level 3 `LU-31`..`LU-38` sesuai kebijakan preview `DT-13`), 28 kuis `PUBLISHED`, 8 offer Level 3 (`L3-LU-31`..`L3-LU-38`, Rp5.000), dan 2 template jalur belajar (`LP-READINESS v1`, `LP-GENERAL v2`). Dilengkapi guard isolasi mode `DEMO`, single-flight per proses, retry `P2002`, resolver aktor staf saat cold-start DB kosong, `CANONICAL_SLUG_ALIASES`/`resolveCanonicalCurriculumSlug`, serta rekonsiliasi atomik legacy zero-data-loss (`LU-02` → `LU-12`, `LU-03` → `LU-06`, `LU-32` → `LU-36` + rename slug `dampak-makroekonomi-terhadap-rdpt` → `dampak-makroekonomi-pada-reksa-dana`).
     - `db/seed.ts`: memanggil `seedCurriculumAndPathsWithPrisma` dari helper terpusat (menghapus duplikasi `seedEducationAndCurriculum` & `seedLearningPaths`) dan memperluas loop offer Level 3 menjadi `LU-31`..`LU-38`.
     - Menyambungkan `ensureDemoCurriculumSeeded()` ke `modules/foundation_learning/api/foundation.ts`, `modules/intermediate_learning/api/level2-quota.ts`, `modules/advanced_learning/api/level3.ts`, `modules/learning_progress_assessment/api/progress-assessment.ts`, `modules/dashboard_personalized_learning_path/api/dashboard.ts`, dan `app/belajar/progres/[slug]/page.tsx`; menambahkan `export const dynamic = "force-dynamic"` pada `app/api/level-3/units/route.ts`; serta menormalisasi slug kanonis pada `modules/learning_progress_assessment/actions/grade-quiz.ts`.
     - `modules/foundation_learning/data/foundation-learning.ts` & `modules/foundation_learning/views/foundation-learning-page.tsx`: menyelaraskan `LU-06` (`jenis-dan-karakteristik-reksa-dana`) dan `LU-12` (`kesiapan-finansial-dan-dana-darurat`), mendukung alias slug lama, menghitung total menit hero secara dinamis, memperjelas mikro-copy banner `"TERHUBUNG KE DASHBOARD"` beserta counter progres Foundation (`X dari 12 unit selesai`), serta menampilkan badge status `Selesai`/`Sudah dibuka` di desktop maupun mobile.
- **Skema database (`db/schema.prisma`):** Tidak ada perubahan (`git diff --stat db/schema.prisma` kosong, tetap `provider = "postgresql"`).
- **Status verifikasi:**
  - Uji integrasi SQLite terisolasi (`verify-phase1-2.ts` dengan skema sementara di luar `db/schema.prisma`, dibersihkan otomatis & Prisma Client PG dipulihkan): **10/10 lulus** (`EXIT: 0`), mencakup isolasi `LIVE`/`SANDBOX`, cold-start `DEMO` paralel (bebas `P2002`), idempotensi & hitungan DB (`12` L1, `8` L2, `8` L3, `28` kuis, `8` offers, `2` templates), kecocokan `28/28` slug terhadap UI, verifikasi preview `DT-13` (`LU-33`, `LU-35`, `LU-38`), `handleListFoundationUnits()` (`200`, `12` unit), `handleGetLearningProgress()` (`200` untuk `28/28` slug + `3/3` alias legacy, tanpa kebocoran `isCorrect`), `handleListLevel3Units()` (`200`, `8` unit @ Rp5.000), idempotensi `seedCurriculumAndPathsWithPrisma()`, dan rekonsiliasi legacy (UUID lama, `3/3` progres `COMPLETED`, `LP-GENERAL v2`, dan `L3-LU-36` utuh 100%).
  - Audit statis: `RBAC_OLD_COPY_HITS=0`, `db/schema.prisma` tetap `provider = "postgresql"` tanpa diff.
  - `npx prisma generate --schema db/schema.prisma`: lulus (`EXIT: 0`, Prisma v6.19.3).
  - `npx tsc --noEmit`: lulus (`EXIT: 0`).
  - `npm run build` (Next.js 16.5.3 Turbopack, dijalankan di luar sandbox karena kendala junction point symlink sandbox Windows): lulus (`EXIT: 0`, `88/88` halaman statis & seluruh API route yang diubah tercatat dinamis `ƒ`).


### 2026-12-21 — Implementasi Perbaikan QA Terpadu (Fase 3 sampai Fase 6)
- **Prompt Pengguna**: `Lanjutkan kasus tiga sampai enam`
- **Perubahan yang Dilakukan**:
  - **Tidak ada perubahan pada `db/schema.prisma`** (`datasource db.provider = "postgresql"` tetap utuh; `git diff db/schema.prisma` kosong).
  - **Fase 3 — Penyatuan Produk Katalog ↔ FFS Lab & Auto-Bootstrap FFS/NAB (`PB-21`, `PB-22`, `PB-23`, `PB-25`)**:
    - Membuat [demo-ffs-bootstrap.ts](file:///c:/OrcaPedia/modules/ffs_explorer_interactive_breakdown/lib/demo-ffs-bootstrap.ts): auto-bootstrap idempoten khusus mode `DEMO` (isolasi ketat `LIVE`/`SANDBOX` = 0 baris, single-flight, tahan `P2002`, tanpa `skipDuplicates`) yang memastikan 12 produk katalog `PUBLISHED` memiliki 2 `FfsSourceDocument` (`ACCEPTED`, `OFFICIAL_MI_DOCUMENT`, URL allowlisted), 2 `FfsSnapshot` (`PUBLISHED`, Okt & Nov 2026), metrik lengkap termasuk `PRODUCT_RISK_LABEL` (`unitCode: "ORCA_RISK_SCHEME_V1"`), alokasi aset tepat `100%`, top holdings, serta seri harian `FundNavObservation` (`VERIFIED`, >= 700 titik per produk sejak Nov 2023). Juga mengekspor `resolveFfsProductCatalog`, `resolveFfsProductById`, `resolveCanonicalFfsProductId`, dan `LEGACY_SIM_TO_EXTERNAL_CODE` untuk kompatibilitas alias `prod-sim-*`.
    - Mengintegrasikan katalog terpadu & bootstrap ke [access-engine.ts](file:///c:/OrcaPedia/modules/ffs_lab_access_management/lib/access-engine.ts), [workspace-panel.tsx](file:///c:/OrcaPedia/modules/ffs_lab_access_management/components/workspace-panel.tsx), [ffs-lab-access-page.tsx](file:///c:/OrcaPedia/modules/ffs_lab_access_management/views/ffs-lab-access-page.tsx) (baca `?productId=` dari URL, banner mismatch produk dengan aksi cepat, sinkronisasi `selectedProductId`), [explorer-engine.ts](file:///c:/OrcaPedia/modules/ffs_explorer_interactive_breakdown/lib/explorer-engine.ts), [ffs-explorer-page.tsx](file:///c:/OrcaPedia/modules/ffs_explorer_interactive_breakdown/views/ffs-explorer-page.tsx), [analysis-engine.ts](file:///c:/OrcaPedia/modules/ffs_analysis_comparison_simulation_tools/lib/analysis-engine.ts) (11 callsite memakai DB catalog + resolusi alias legacy kanonis di seluruh tool), [ffs-analysis-page.tsx](file:///c:/OrcaPedia/modules/ffs_analysis_comparison_simulation_tools/views/ffs-analysis-page.tsx) (sinkronisasi default `cmpIds`/`dcaProductId`/`sngProductId` dan reset `inspectorDetail` saat pindah tab), [aperd-sidebar.tsx](file:///c:/OrcaPedia/modules/mutual_fund_product_detail_information/components/aperd-sidebar.tsx) (tautan `/ffs-lab?productId=...`), serta [product-detail-engine.ts](file:///c:/OrcaPedia/modules/mutual_fund_product_detail_information/lib/product-detail-engine.ts).
  - **Fase 4 — Handoff APERD, Auto-Bootstrap Referral (`PB-29`) & Filter Risiko (`PB-26`)**:
    - Memperbarui [product-detail-page.tsx](file:///c:/OrcaPedia/modules/mutual_fund_product_detail_information/views/product-detail-page.tsx) agar `handleConfirmHandoff` menavigasi ke `/katalog/[id]/lanjut` (`router.push`), `handleCompareAperd` ke `/katalog/[id]/bandingkan`, breadcrumb memakai `productName` (hilangkan duplikasi pill kategori), dan meneruskan `productId` ke `FfsLabCtaCard`.
    - Memperbarui [lanjut/page.tsx](file:///c:/OrcaPedia/app/katalog/%5Bid%5D/lanjut/page.tsx) (dukung `sp.source ?? sp.entry`) dan [aperd-handoff-page.tsx](file:///c:/OrcaPedia/modules/referral_code_aperd_handoff/views/aperd-handoff-page.tsx) (pakai `useAuthSession()` untuk menampilkan nama user).
    - Membuat [demo-referral-bootstrap.ts](file:///c:/OrcaPedia/modules/referral_code_aperd_handoff/lib/demo-referral-bootstrap.ts) (`APPROVED` untuk `APERD_A..E`, AES-256-GCM cocok dengan `decryptReferralCode`, host `simulasi.orcapedia.id`) dan mengintegrasikannya ke [handoff-service.ts](file:///c:/OrcaPedia/modules/referral_code_aperd_handoff/lib/handoff-service.ts).
    - Membuat [demo-risk-filter-bootstrap.ts](file:///c:/OrcaPedia/modules/risk_based_product_filtering/lib/demo-risk-filter-bootstrap.ts) (`PRODUCT_FILTER_DEMO_V1` `PUBLISHED`, `allowWildcard: true` untuk `CONSERVATIVE`/`MODERATE`/`AGGRESSIVE`, 4 mapping `ORCA_RISK_SCHEME_V1` `APPROVED`, guard anti-`CONFLICT`) dan mengintegrasikannya ke [risk-filter-engine.ts](file:///c:/OrcaPedia/modules/risk_based_product_filtering/lib/risk-filter-engine.ts).
    - Menyembunyikan badge `DEMO / SIMULASI` pada [filter-cards.tsx](file:///c:/OrcaPedia/modules/risk_based_product_filtering/components/filter-cards.tsx) saat `!isPrototypeMode()`.
  - **Fase 5 — Persistensi DB `/akun` (`PB-04`) & Modal Legal `/daftar` (`PB-02`)**:
    - Menambahkan `updatedAt` pada `SessionUserDTO`/`toSessionUserDTO` di [auth.ts](file:///c:/OrcaPedia/shared/lib/auth.ts), `invalidateAuthSessionCache()` + event `"orcapedia:auth-updated"` di [use-auth-status.ts](file:///c:/OrcaPedia/shared/lib/use-auth-status.ts), serta menyelaraskan regex validasi nama di [account.ts](file:///c:/OrcaPedia/modules/user_account_management/schemas/account.ts).
    - Menyambungkan [account-management-page.tsx](file:///c:/OrcaPedia/modules/user_account_management/views/account-management-page.tsx) penuh ke `/api/account` (`GET`, `PATCH`), `/api/account/consent` (`POST`), dan `/api/account/contact-change` (`POST`, `PUT`, `DELETE`) saat `!isPrototype`, menampilkan `createdAt`/`updatedAt`/`contactVerifiedAt` asli dari DB.
    - Menambahkan modal aksesibel **Syarat Penggunaan v1.0** & **Pemberitahuan Privasi v1.0** (tutup via `Escape`/tombol `"Tutup"`), `autoComplete="name"`/`"new-password"`, serta `id`/`name` pada checkbox dan 6 input OTP di [registration-page.tsx](file:///c:/OrcaPedia/modules/user_registration/views/registration-page.tsx).
  - **Fase 6 — Pembersihan Kode `PB-xx`, Copy Usang, UX Edge Case & Aksesibilitas**:
    - Membersihkan kode internal `PB-xx` dan copy usang pada [app/metode-pembayaran/page.tsx](file:///c:/OrcaPedia/app/metode-pembayaran/page.tsx), [app/admin/page.tsx](file:///c:/OrcaPedia/app/admin/page.tsx), [payment-method-management-page.tsx](file:///c:/OrcaPedia/modules/payment_method_management/views/payment-method-management-page.tsx), [admin-console-panel.tsx](file:///c:/OrcaPedia/modules/payment_method_management/components/admin-console-panel.tsx), [subscription-lifecycle-page.tsx](file:///c:/OrcaPedia/modules/subscription_activation_lifecycle_management/views/subscription-lifecycle-page.tsx), [tool-sonar-pulse.tsx](file:///c:/OrcaPedia/modules/ffs_analysis_comparison_simulation_tools/components/tool-sonar-pulse.tsx), [sonar-insights.ts](file:///c:/OrcaPedia/modules/ffs_analysis_comparison_simulation_tools/data/sonar-insights.ts), [detail-sections.tsx](file:///c:/OrcaPedia/modules/mutual_fund_product_detail_information/components/detail-sections.tsx), [product-detail-engine.ts](file:///c:/OrcaPedia/modules/mutual_fund_product_detail_information/lib/product-detail-engine.ts), dan [education-video-management-page.tsx](file:///c:/OrcaPedia/modules/education_video_management/views/education-video-management-page.tsx) (tambah `import Link`, `href: "/video"` di `SiteHeader`, CTA `/paket` & `/belajar/level-3`).
    - Memperbaiki `?reason=required` vs `?reason=level2` pada [app/masuk/page.tsx](file:///c:/OrcaPedia/app/masuk/page.tsx) & [login-page.tsx](file:///c:/OrcaPedia/modules/user_login_logout_session_management/views/login-page.tsx).
    - Menambahkan dialog konfirmasi `"Keluar Akun"` / `"Ya, Keluar"` (dengan `Escape`-to-close) pada [dashboard-personalized-learning-path-page.tsx](file:///c:/OrcaPedia/modules/dashboard_personalized_learning_path/views/dashboard-personalized-learning-path-page.tsx).
    - Menambahkan penutupan sesi FFS Lab berstatus `COMPLETED` dengan `endReasonCode: "PLAN_UPGRADED"` saat upgrade `Plus → Premium` pada [lifecycle-engine.ts](file:///c:/OrcaPedia/modules/subscription_activation_lifecycle_management/lib/lifecycle-engine.ts), [access-engine.ts](file:///c:/OrcaPedia/modules/ffs_lab_access_management/lib/access-engine.ts), [explorer-engine.ts](file:///c:/OrcaPedia/modules/ffs_explorer_interactive_breakdown/lib/explorer-engine.ts), [session-status-badge.tsx](file:///c:/OrcaPedia/modules/ffs_lab_access_management/components/session-status-badge.tsx), dan [ffs-lab-access-page.tsx](file:///c:/OrcaPedia/modules/ffs_lab_access_management/views/ffs-lab-access-page.tsx).
    - Memperbaiki `aria-label` hamburger dinamis di [landing-page.tsx](file:///c:/OrcaPedia/modules/landing_page/views/landing-page.tsx), `type="button"` + `aria-expanded={isOpen}` akordeon di [foundation-learning-page.tsx](file:///c:/OrcaPedia/modules/foundation_learning/views/foundation-learning-page.tsx), dan melengkapi `id`/`name` pada seluruh `<input>`/`<select>`/`<textarea>` di 7 modul (`mutual_fund_product_catalogue`, `risk_based_product_filtering`, `product_aperd_availability_mapping`, `multi_aperd_product_comparison`, `ffs_explorer_interactive_breakdown`, `admin_partnership_compliance_system_management`, `payment_method_management`).
- **Status Verifikasi**:
  - `git diff db/schema.prisma`: **kosong** (`provider = "postgresql"` tidak berubah).
  - Audit regex `<input|select|textarea` tanpa `id`/`name` pada 7 modul: **`TOTAL_MISSING_ID_OR_NAME:0`**.
  - Uji E2E cold-start DB kosong SQLite terisolasi (`verify-phase3-6.ts`, temp schema dihapus & Prisma Client PG dipulihkan `PG_RESTORE_EXIT:0`): **`=== ALL T1-T8 CHECKS PASSED ===`** (`E2E_EXIT:0`):
    - T1 Isolasi `LIVE` = 0 baris (FFS, NAV, Filter, Referral) — PASS
    - T2 Idempotensi `DEMO` (12 produk, 24 snapshot, 24 `PRODUCT_RISK_LABEL`, alokasi 100%, >=700 NAV/produk, 1 ruleset `PUBLISHED`, 5 referral `APPROVED`) — PASS
    - T3 Detail Produk (`Sim Pasar Uang Harian`: `NAV=Rp1.544,40`, `docs=2`, `sourceLabels` bersih) — PASS
    - T4 Filter Risiko (`PRODUCT_FILTER_DEMO_V1`, `CONS=3ok/9warn`, `MOD=9ok/3warn`, `AGG=12ok/0warn`, 12/12 `VERIFIED`) — PASS
    - T5 Handoff APERD (`PRD-0001-SIM` + `APERD_A` `eligible=true`) — PASS
    - T6 FFS Lab + Explorer + Analysis (12 produk, 2 snapshot, 5/5 tools + legacy alias OK) — PASS
    - T7 Persistensi `/api/account` (`GET`, `PATCH` nama, `POST` consent, `createdAt` & `updatedAt` terisi) — PASS
    - T8 Upgrade `Plus → Premium` menghasilkan `COMPLETED` + `PLAN_UPGRADED` — PASS
  - `npx tsc --noEmit`: lulus (`TSC_EXIT:0`).
  - `npm run build` (Next.js 16.5.3 Turbopack, dijalankan di luar sandbox karena junction point Windows): lulus (`BUILD_EXIT:0`, `88/88` halaman statis & seluruh API route dinamis).


### 2026-12-21 — Integrasi Dokumen Legal & FAQ Resmi OrcaPedia pada Modal Legal
- **Prompt Pengguna**: `Untuk modal legal (fase 5), sudah saya sediakan file baru di @[c:\OrcaPedia\product\general]: FAQ-OrcaPedia-Brand-Guidelines.md, Kebijakan-Privasi-OrcaPedia.md, dan Syarat-dan-Ketentuan-OrcaPedia.md.`
- **Perubahan yang Dilakukan**:
  - Tidak mengubah `db/schema.prisma` maupun ketiga file Markdown di `product/general/` (menjadi sumber tunggal saat build).
  - Membuat [legal-documents.ts](file:///c:/OrcaPedia/shared/lib/legal-documents.ts) untuk membaca `Syarat-dan-Ketentuan-OrcaPedia.md`, `Kebijakan-Privasi-OrcaPedia.md`, dan `FAQ-OrcaPedia-Brand-Guidelines.md` menggunakan path literal serta mengekstrak tanggal `Terakhir diperbarui`.
  - Membuat thin static route [route.ts](file:///c:/OrcaPedia/app/api/legal/%5Bdoc%5D/route.ts) (`dynamic = "force-static"`, `generateStaticParams` untuk `terms`, `privacy`, `faq`).
  - Membuat komponen reusable [legal-document-modal.tsx](file:///c:/OrcaPedia/shared/components/legal-document-modal.tsx) dengan tab switcher 3 dokumen (**Syarat & Ketentuan**, **Kebijakan Privasi**, **FAQ**), cache klien, `Escape`-to-close, body scroll lock, serta renderer Markdown murni React (tanpa `dangerouslySetInnerHTML`) yang mendukung heading + anchor TOC FAQ, callout Teal/Warm Amber, tabel responsif `.tabular-nums`, daftar bersarang, dan perpindahan tab otomatis dari link silang antar-dokumen.
  - Mengintegrasikan `<LegalDocumentModal />` ke:
    - [registration-page.tsx](file:///c:/OrcaPedia/modules/user_registration/views/registration-page.tsx) (mengganti modal placeholder, memperbarui label **Syarat dan Ketentuan v1.0** & **Kebijakan Privasi v1.0**, serta menambahkan tautan **Baca FAQ OrcaPedia**).
    - [compliance-footer.tsx](file:///c:/OrcaPedia/shared/components/compliance-footer.tsx) (menambahkan tombol **Syarat & Ketentuan**, **Kebijakan Privasi**, dan **FAQ**).
    - [payment-method-management-page.tsx](file:///c:/OrcaPedia/modules/payment_method_management/views/payment-method-management-page.tsx) (tautan **Syarat & Ketentuan** pada checkbox persetujuan).
    - [subscription-checkout-page.tsx](file:///c:/OrcaPedia/modules/subscription_checkout_order_management/views/subscription-checkout-page.tsx) (tautan **Syarat & Ketentuan** + `id`/`name` pada checkbox persetujuan).
- **Status Verifikasi**:
  - `git diff db/schema.prisma product/general`: kosong (tidak ada perubahan).
  - Uji loader `readLegalDocument` (`terms`, `privacy`, `faq`, `unknown`): lulus (`LOADER_EXIT:0`).
  - `npx tsc --noEmit`: lulus (`TSC_EXIT:0`).
  - `npm run build` (`BypassSandbox: true`): lulus (`BUILD_EXIT:0`, `91/91` halaman statis; `/api/legal/terms`, `/api/legal/privacy`, `/api/legal/faq` ter-prerender sebagai `●` SSG).


## 2026-12-21 — Pembuatan README.md

- **Prompt pengguna:** `Buat readme dengan singkat, padat, jelas, dan informatif`
- **Perubahan yang dilakukan:** Membuat [README.md](file:///c:/OrcaPedia/README.md) pada root repositori yang merangkum gambaran produk, catatan kepatuhan, 30 fitur utama (PB-01 – PB-30), tech stack dengan versi aktual repo, struktur direktori modular, panduan menjalankan secara lokal (PostgreSQL & SQLite), skrip utama, variabel lingkungan utama, akun demo seed, deployment Vercel + Neon PostgreSQL, serta tautan dokumentasi referensi.
- **Status verifikasi:** Seluruh tautan relatif di `README.md` terverifikasi ada, `git diff --check` bersih, dan hanya `README.md` serta `project/prompt-log.md` yang berubah (tanpa menyentuh `db/schema.prisma` maupun kode aplikasi).

## 2026-12-21 — Penghapusan Bagian Akun Demo dari README.md

- **Prompt pengguna:** `Hapus bagian akun demo saja dari readme`
- **Perubahan yang dilakukan:** Menghapus seluruh bagian `## Akun Demo (Hasil \`npm run db:seed\`)` beserta tabel kredensial akun demo dari [README.md](file:///c:/OrcaPedia/README.md) tanpa mengubah bagian lain atau file kode apa pun.
- **Status verifikasi:** `README.md` terverifikasi tidak lagi memuat kredensial akun demo, `git diff --check` bersih, dan `git status --short` hanya menampilkan `README.md` serta `project/prompt-log.md`.


## 2026-12-21 — Klarifikasi Laporan QA (5 Halaman)

- **Prompt pengguna:** `Klarifikasi laporan QA ini` (dokumen QA 5 halaman berisi 9 tangkapan layar & pertanyaan terkait handoff APERD, ketersediaan APERD, dan tampilan progres Level 2–3).
- **Perubahan yang dilakukan:** Tidak ada perubahan kode aplikasi maupun `db/schema.prisma`. Mengaudit spesifikasi (`wf27`, `wf29`, `wf12`, `wf13`) dan implementasi (`policy-ref.ts`, `demo-referral-bootstrap.ts`, `demo-bootstrap.ts`, `availability-engine.ts`, `foundation.ts`, `level2-quota.ts`, `level3.ts`, beserta view terkait) untuk mengklarifikasi seluruh 9 poin QA: 7 poin terkonfirmasi sesuai rancangan & data skenario DEMO (bukan bug), sedangkan 2 poin terkait ketiadaan badge "Selesai" di kartu luar Level 2 & Level 3 terkonfirmasi sebagai masukan UX yang valid karena API & kartu Level 2/3 belum menyertakan `progressBySlug` seperti Level 1.
- **Status verifikasi:** Seluruh 9 poin dicocokkan langsung ke kode sumber dan dokumen fitur terkait; hanya `project/prompt-log.md` yang diperbarui dan `git diff --check` bersih.


## 2026-12-21 — Indikator Progres & Badge "Selesai" di Katalog Level 2 & Level 3 (Poin 7 & 8 QA)

- **Prompt pengguna:** `Tindaklanjuti` (menindaklanjuti Poin 7 & 8 dari klarifikasi laporan QA terkait ketiadaan badge "Selesai" di kartu luar Level 2 dan Level 3).
- **Perubahan yang dilakukan:**
  - Tidak mengubah `db/schema.prisma` (`provider = "postgresql"` tetap utuh) maupun route di `app/`.
  - Membuat [learning-progress.ts](file:///c:/OrcaPedia/shared/lib/learning-progress.ts) berisi `buildUnitProgressBySlug()` yang memprioritaskan `currentPublishedVersionId` agar versi lama tidak menimpa progres aktif.
  - Memperbarui [level2-quota.ts](file:///c:/OrcaPedia/modules/intermediate_learning/api/level2-quota.ts) dan [level3.ts](file:///c:/OrcaPedia/modules/advanced_learning/api/level3.ts) untuk mengembalikan `progressBySlug` dari `UserLearningUnitProgress` (dengan urutan `lastActivityAt: "desc"`).
  - Memperbarui [intermediate-learning-page.tsx](file:///c:/OrcaPedia/modules/intermediate_learning/views/intermediate-learning-page.tsx) untuk menampilkan pil ringkasan progres Level 2, badge `Selesai` / `Progres · XX%` (`.tabular-nums`) di kartu katalog dan dialog reader, label tombol kontekstual (`Buka lagi` / `Lanjutkan belajar`, tetap menjaga `Menunggu reset` / `Coba lagi nanti` saat kuota/layanan tertunda), label CTA kuis (`Lihat progres & hasil kuis`), serta auto-refresh saat `focus` / `visibilitychange`.
  - Memperbarui [advanced-learning-page.tsx](file:///c:/OrcaPedia/modules/advanced_learning/views/advanced-learning-page.tsx) untuk menampilkan pil ringkasan progres Level 3 (disembunyikan saat `visitor`), badge `Selesai` / `Progres · XX%` (`.tabular-nums`) di kartu katalog dan halaman detail unit, judul blok kuis `Kuis unit · Selesai`, label tombol kontekstual (`Buka lagi` / `Lanjutkan belajar` / `Lihat unit`), label CTA kuis (`Lihat progres & hasil kuis`), reset `progressBySlug` saat unauthenticated, serta auto-refresh saat `focus` / `visibilitychange`.
- **Status verifikasi:**
  - Uji unit `buildUnitProgressBySlug` (`npx tsx`): **lulus** (`UNIT_TESTS_PASSED`).
  - `git diff --stat db/schema.prisma`: kosong (tidak ada perubahan skema).
  - `npx tsc --noEmit`: **lulus** (`exit 0`).
  - `npm run build` (Next.js 16.5.3 Turbopack, dijalankan di luar sandbox karena kendala junction point Windows di sandbox): **lulus** (`exit 0`, `91/91` halaman statis; `/api/level-2/quota` dan `/api/level-3/units` dinamis `ƒ`).


## 2026-12-21 — Audit End-to-End Website & Penyusunan Rencana Perbaikan (6 Fase)

- **Prompt pengguna:** `Lakukan audit end-to-end website, temukan inkonsistensi dan bug, lalu susun langkah perbaikan.` (disertai alamat remote debugging Chrome `127.0.0.1:9222`).
- **Perubahan yang dilakukan:** Tidak ada perubahan kode aplikasi maupun `db/schema.prisma` (`provider = "postgresql"` tetap utuh). Menjalankan audit E2E penuh pada `https://orca-pedia.vercel.app/` (alur A–I, akun uji baru `audit.orca.20261221.01@example.com`, siklus `Visitor → Free → Premium`, viewport desktop & mobile `375×812`) serta audit statis/keamanan pada seluruh 38 halaman, 105 rute API, dan 30 modul. Menyusun artefak laporan & rencana perbaikan 6 fase (`audit-e2e-dan-rencana-perbaikan.md`) yang mencakup 24 temuan terverifikasi (6 Tinggi, 11 Sedang, 7 Rendah).
- **Status verifikasi:** `npx tsc --noEmit` lulus (`EXIT 0`); `npm run lint` gagal karena ketiadaan `eslint.config.*` (tercatat sebagai T-06); seluruh endpoint API sensitif terkonfirmasi memiliki guard server-side; live browser 0 console error & 0 unexpected 4xx/5xx; `git status --short` & `git diff --check` bersih (hanya `project/prompt-log.md` yang berubah).


## 2026-12-22 — Eksekusi Menyeluruh Perbaikan Audit E2E (Fase 1–6, 24 Temuan)

- **Prompt pengguna:** `/grill-me Saya jawab pertanyaan 1 dan 2, setelah itu implementasikan keseluruhan fase` (dilanjutkan `Lanjut` / `Lanjutkan`).
- **Keputusan hasil wawancara `/grill-me`:**
  - Dokumen legal (`T-03`): Entitas **Tim Pengelola OrcaPedia**, email dukungan & privasi `samuelsitompul107@gmail.com`, situs `https://orca-pedia.vercel.app`, alamat `Depok, Indonesia · Senin–Jumat, 09.00–17.00 WIB`, usia min. **17 tahun**, sengketa via **Pengadilan Negeri Depok** / **LAPS SJK**, SLA hak subjek data UU PDP maks. **3×24 jam**, pengaduan maks. **14 hari kerja**, retensi pasca tutup akun **30 hari kalender**, infrastruktur **Vercel** & **Neon PostgreSQL**.
  - FAQ pengguna (`T-03`): Membuat dokumen baru `product/general/FAQ-OrcaPedia-Pengguna.md` dan mengarahkan tab FAQ modal ke dokumen tersebut (dokumen `FAQ-OrcaPedia-Brand-Guidelines.md` dibiarkan utuh sebagai panduan internal).
  - B2B di `/` (`S-06`): Mengganti modal form mock client-side menjadi tautan langsung `mailto:samuelsitompul107@gmail.com`.
  - Sinkronisasi produk landing & tab baru mode demo (`S-02`, `S-03`, `S-08`): Menyinkronkan tabel produk `/` dari `/api/catalogue?limit=12` + `/api/aperd-availability/[id]`, dan menampilkan pratinjau simulasi jujur di halaman untuk mode demo Handoff APERD & modal Dokumen Sumber FFS.
- **Perubahan yang dilakukan (tanpa perubahan `db/schema.prisma`, `provider = "postgresql"` tetap utuh):**
  1. **Fase 1 (P0):** Menambahkan `AdminConsoleGate` & `Level3PreviewConfigGate` SSR RBAC guard (`force-dynamic` di `app/admin/page.tsx` & `app/belajar/level-3/preview-config/page.tsx`), menyambungkan `preview-config-page.tsx` ke `GET`/`PATCH /api/level-3/units` dengan peran sesi nyata, merefaktor `app/belajar/progres/[slug]/page.tsx` menjadi thin route (`16` baris via `load-learning-unit.ts`), menambahkan `export const dynamic = "force-dynamic"` pada seluruh 36 route `GET` API (termasuk perbaikan posisi di 10 file), dan menambahkan `eslint.config.mjs` (ESLint v9) serta memperbaiki 2 error `prefer-const` di `dashboard.ts` & `availability-engine.ts`.
  2. **Fase 2 (P1):** Memperbaiki kalkulasi progres artikel (`<=99%` & kontribusi `0%` ke meteran unit sebelum `Tandai Selesai`, baik UI maupun `progress-assessment.ts`), mendeteksi scrollbar drag mouse, mengizinkan putar ulang video pasca-90%, menghapus titik ganda & duplikasi `Video · Video:`, menambah `min-w-0` di `/belajar/level-2` (atasi overflow `375px`), menyinkronkan `learningPathUnitSlugs` dari `/api/level-2/quota` (`LP-GENERAL v2`), menyinkronkan badge `Selesai` & `PreviewVideoPlayer` di `/foundation/[slug]`, memperbaiki rute mati `risiko-likuiditas-dan-horizon` di `/dashboard`, menyertakan `progressBySlug` di `/api/education/articles` & `/api/education/videos`, membatasi toast/status aset editorial hanya untuk `editorial`/`prototype` di `/video`, dan menjadikan `"Kurikulum Level 1–3"` sebagai `<Link>`.
  3. **Fase 3 (P1):** Membuat `FAQ-OrcaPedia-Pengguna.md`, membersihkan seluruh 24 placeholder `[Sesuaikan: ...]` & catatan draf di `Syarat-dan-Ketentuan-OrcaPedia.md` & `Kebijakan-Privasi-OrcaPedia.md`, memperbarui `legal-documents.ts` (hilangkan duplikasi judul & `Terakhir diperbarui`), menyambungkan `/metode-pembayaran` ke `/api/payment-methods`, `/api/orders`, & `/api/subscriptions` (biaya VA demo `Rp0`, tanpa ringkasan palsu `Basic Rp5.000`), menyederhanakan modal `/paket` menjadi 1 modal tanpa UUID & memperbaiki spasi `efektif`, serta menyelaraskan `S&K-ORCA-v1.0` dan `/ 1 bulan kalender`.
  4. **Fase 4 (P1):** Memundurkan preset `1T` ke `2025-11-28` (`367 >= 365` hari), meng-clamp sumbu Y `nav-line-chart.tsx` ke `>= 0` untuk data non-negatif, menyelaraskan `sonar-insights.ts` & default `cmpIds`/`sngProductId` dengan produk katalog kanonis, mengurutkan `topHoldings` menurun berdasarkan bobot & menyelaraskan `sourcePageNumber` (`1`/`2`/`3`), menghapus tombol palsu `"Buka di tab baru"` pada modal Explorer mode demo, dan membedakan perilaku Handoff mode demo vs live.
  5. **Fase 5 (P2):** Membersihkan kode internal `PB-xx`/`DT-13`/`BR-51` di UI/pesan pengguna, menghumanisasi enum (`EQUITY`/`GOV_BOND`/`SIMPLE_NAV_RETURN`/`PROVIDER_CONFIRMED`/`ORDER_FULFILLMENT`/`ACCOUNT_ACTIVATED_DEFAULT_FREE`/`PRODUCT_FILTER_DEMO_V1`/`ORCA_RISK_SCHEME_V1`/`LP-GENERAL v2`/`RISK_PROFILE · v1`/`Environment DEMO` & label kesiapan `Siap Mengevaluasi Produk`), mencegah duplikasi `"Dashboard"` di `SiteHeader`, menambahkan `"Daftar Gratis"` di `/katalog`, dan menyeragamkan tautan `"Belajar"` ke `/education`.
  6. **Fase 6 (P2):** Memperbarui `landing-page.tsx` (sync `/api/catalogue` + `/api/aperd-availability/[id]`, B2B `mailto:`, kuota demo `3/3`, sapaan `Anda`), menghapus duplikasi `"Kontak saat ini"` & menambahkan tombol `"Keluar Akun"` (`"Ya, Keluar"`) di `/akun`, menambahkan `name="contact"` & `autoComplete="username"` di `/daftar`, mencegah fallback `sessionStorage` demo pada `!isPrototype` di Dashboard/Level 2, dan memperbaiki typo `brand_guideline_orcapedia.md` di `AGENTS.md`.
- **Status verifikasi:**
  - `git diff --stat db/schema.prisma`: **kosong** (`provider = "postgresql"` utuh).
  - Thin route `app/belajar/progres/[slug]/page.tsx`: `16` baris, `HAS_PRISMA=False`.
  - Loader dokumen legal (`terms`, `privacy`, `faq`): **lulus** (`0` `[Sesuaikan:`, `0` duplikasi `Terakhir diperbarui`, `faq.title = "FAQ Pengguna OrcaPedia"`), selisih preset `1T` = `367` hari.
  - `npx prisma generate --schema db/schema.prisma`: **lulus** (`exit 0`, Prisma v6.19.3).
  - `npx tsc --noEmit`: **lulus** (`exit 0`).
  - `npm run lint`: **lulus** (`exit 0`, `0 errors, 118 warnings` dari rule migrasi React 19 Compiler yang diatur ke `warn`).
  - `npm run build` (Next.js 16.5.3 Turbopack; percobaan sandbox gagal junction point Windows `os error 5`, rerun di luar sandbox lulus penuh): **lulus** (`exit 0`, `69/69` halaman statis; `/admin`, `/belajar/level-3/preview-config`, `/belajar/progres/[slug]` & seluruh route API dinamis `ƒ`; `/api/legal/terms|privacy|faq` `●`).


## 2026-12-22 — Pembuatan Panduan QA dan Pengujian Manual

- **Prompt pengguna:** `Buat dokumen panduan untuk QA dan tester manual (seperti akun dan langkah-langkahnya)`
- **Perubahan yang dilakukan:**
  - Membuat dokumen [`project/panduan-qa-manual.md`](../project/panduan-qa-manual.md) dalam Bahasa Indonesia baku yang mencakup informasi lingkungan (`https://orca-pedia.vercel.app` & `http://localhost:3000`, status sinkronisasi commit `7029b36`, mode `NEXT_PUBLIC_APP_MODE`, OTP demo `123456` TTL 5 menit), tabel lengkap akun bawaan (`db/seed.ts`) dan panduan registrasi mandiri, peta akurat 38 rute halaman & 5 rute RBAC staf, langkah uji end-to-end Modul 1–9 beserta kriteria lulus, checklist smoke test 15 menit, dan template laporan bug.
  - Tidak mengubah kode aplikasi, `README.md`, maupun `db/schema.prisma`.
- **Status verifikasi:**
  - Daftar rute halaman dicocokkan langsung dengan `app/**/page.tsx` (38 rute).
  - `git diff --stat db/schema.prisma`: kosong (`provider = "postgresql"` utuh).
  - `git diff --check`: lulus (bersih).


## 2026-12-23 — Evaluasi dan Perbaikan Laporan QA Manual Lanjutan 1

- **Prompt pengguna:** Mengevaluasi `laporan/Pengujian dan Evaluasi oleh Quality Assurance lanjutan 1.docx`, lalu menindaklanjuti sesuai pilihan: **Temuan 1 Opsi A**, **Temuan 2 Opsi A**, dan **Temuan 3 tetap 1 kontak + perbaiki UX/bug minor**.
- **Perubahan yang dilakukan (tanpa perubahan `db/schema.prisma`, `provider = "postgresql"` tetap utuh):**
  1. **Temuan 1 (Opsi A — Handoff `APERD Contoh E`):**
     - `modules/referral_code_aperd_handoff/lib/policy-ref.ts`: Mengubah kebijakan `CONTOH_E` agar konsisten dengan status mitra `ACTIVE` (`partnerGateApproved: true`, `partnerGateReasonCode: null`, `trackingCapability: "SUPPORTED"`, `mode: "NO_PERSONAL_DATA"`, `allowedConversionEventTypes: ["LEAD_RECEIVED"]`).
     - `modules/referral_code_aperd_handoff/lib/handoff-service.ts`: Membedakan pesan `detail` untuk `PARTNER_INACTIVE` vs `PARTNER_GATE_NOT_APPROVED`.
     - `db/seed.ts`: Menyelaraskan seed `APERD_E` dengan `demo-referral-bootstrap.ts` (`DEMO-REF-APERD-E-CODE`, `PARTNER_CODE`, `ORCA-DEMO-E5M2`, `UNIVERSAL`, `APPROVED`).
  2. **Temuan 2 (Opsi A — UX & Copywriting Turun Paket di `/paket`):**
     - `modules/subscription_package_management/views/subscription-package-management-page.tsx`: Membaca `activePeriod.endsAt` dari `/api/subscriptions` (direset saat mengganti skenario simulasi), mengubah CTA turun paket menjadi tombol sekunder netral berikon `Info` (`"Cara kembali ke Free"` / `"Cara pindah ke <Paket>"`), memperjelas butir `"Turun paket"`, serta mengubah modal menjadi panduan perpanjangan manual tanpa tagihan otomatis dengan tanggal berakhir periode aktif (bila ada), catatan My Library, dan tombol `"Lihat Langganan Saya"` ke `/akun/langganan`.
  3. **Temuan 3 (Tetap 1 Kontak Utama + Perbaikan UX & 2 Bug Minor):**
     - `modules/user_account_management/schemas/account.ts`, `modules/user_account_management/api/account.ts`, dan `app/api/account/contact-change/route.ts`: Menambahkan skema `resendContactChangeSchema`, handler `handleResendContactChange` (validasi sesi, cek kepemilikan `PENDING_VERIFICATION`, cooldown 60 detik, invalidasi challenge lama, perpanjangan `expiresAt`, buat challenge baru, audit log `RESEND`), dan mengekspor `PATCH` pada thin route.
     - `modules/user_account_management/views/account-management-page.tsx`: Memperbaiki bug *double-masking* melalui flag `isMasked` dan helper `formatPendingContact`, menghubungkan `resendOtp` ke `PATCH /api/account/contact-change` dengan guard `resendingOtp`, serta memperjelas microcopy bahwa akun hanya menyimpan 1 kontak utama (label jenis kontak saat ini, judul `"Ganti kontak utama"`, keterangan saat OTP pending, dan info penggantian jenis kontak bila berbeda).
- **Status verifikasi:**
  - `git diff --stat db/schema.prisma`: kosong (`provider = "postgresql"` utuh).
  - `git diff --check`: lulus (tanpa error whitespace/conflict).
  - `npx tsc --noEmit`: lulus (`exit 0`).
  - `npm run lint`: lulus (`exit 0`, `0 errors, 118 warnings` — tidak ada warning baru).
  - `npm run build` (percobaan sandbox terkena junction point Windows `os error 5`, rerun di luar sandbox berhasil penuh): lulus (`exit 0`, `69/69` halaman statis; TypeScript selesai `19.4s`).


## 2026-12-23 — Penyusunan Kerangka Lengkap Bab 6 Pengujian & Evaluasi QA beserta Triase 2 Dokumen `.docx`

- **Prompt pengguna:** `Susun kerangka lengkap termasuk mentriase seluruh temua di kedua file .docx terhadap US/AC dan template proyek Test Plan, Test Case, RTM, Bug Log, dan skenario UAT`
- **Perubahan yang dilakukan:**
  - Mengisi [Kerangka Bab 6 Pengujian dan Evaluasi QA.md](../laporan/Kerangka%20Bab%206%20Pengujian%20dan%20Evaluasi%20QA.md) dengan kerangka operasional lengkap Bab 6 (bobot 16/100 poin, target Level 4 sesuai rubrik UAS KIKD) yang mencakup:
    1. Metadata proyek, peta kepatuhan rubrik Bab 6 (6.1–6.7), dan catatan sinkronisasi versi laporan antara baseline `v2.docx` (`BUG01–BUG20`, 108 TC) vs temuan tambahan `lanjutan 1.docx` (`BUG21–BUG23`, +3 TC regresi).
    2. **Triase menyeluruh `QA-01` s.d. `QA-20`** dari kedua dokumen QA (17 butir file utama + 3 butir file lanjutan 1) terhadap `US1–US30`, `AC01–AC03`, dan riwayat perbaikan aktual di `project/prompt-log.md`.
    3. Kerangka & template siap pakai untuk **6.1 Test Plan**, **6.2 Test Case** (21 contoh terisi), **6.3 RTM** (rumus + tabel ringkasan 30 US/90 AC + template rinci per AC), **6.4 Hasil Eksekusi & Bug Log** (tabel gelombang, definisi *severity*, siklus status, template detail bug, `BUG01–BUG20` + `BUG21–BUG23` + 5 catatan *by design*), **6.5 UAT** (`R1–R5` sesuai 5 persona, `UAT01–UAT10`, template lembar kerja per responden, tindak lanjut), **6.6 Keputusan Rilis**, **6.7 Checklist Kepatuhan & Keamanan**, dan checklist *self-assessment* anti-penalti UAS.
  - Tidak mengubah kode aplikasi, berkas `.docx`, maupun `db/schema.prisma`.
- **Status verifikasi:**
  - Dokumen bebas kredensial/kata sandi demo dan *secret*.
  - `git status --short` dan `git diff --check` dijalankan untuk memastikan hanya file dokumentasi yang berubah tanpa galat whitespace.


## 2026-12-23 — Pengujian QA Live Komprehensif via Swarm CDP (`https://orca-pedia.vercel.app/`)

- **Prompt pengguna:** Menjalankan pengujian QA *live* menyeluruh atas 9 modul `panduan-qa-manual.md`, 21 *test case* representatif, status `BUG01–BUG23`, 5 perilaku *by design* (`QA-12–QA-16`), pemeriksaan statis, dan Checklist Keamanan & Kepatuhan 6.7 melalui Chrome CDP (`127.0.0.1:9222`, context terisolasi) tanpa mengubah kode aplikasi maupun `db/schema.prisma`.
- **Perubahan yang dilakukan:**
  - Menyusun laporan gabungan akhir yang telah diverifikasi independen di [Hasil Pengujian QA Live OrcaPedia.md](../laporan/Hasil%20Pengujian%20QA%20Live%20OrcaPedia.md) (bebas kata sandi/secret/data pribadi nyata).
  - Tidak mengubah kode aplikasi, konfigurasi, maupun `db/schema.prisma` (`provider = "postgresql"` utuh).
- **Ringkasan hasil & status verifikasi:**
  - Pemeriksaan statis: `npx tsc --noEmit` lulus (`0 error`), `npm run lint` lulus (`0 error`, `118 warning`), `db/schema.prisma` kompatibel PostgreSQL (`0` sintaks khusus SQLite).
  - Checklist Keamanan & Kepatuhan 6.7: **10/10 PASS**.
  - Uji live 9 modul & 21 TC representatif: **21/21 alur inti PASS**, `0` console error, `0` HTTP `500`, `0` *overflow* mobile `375×812`, `5/5` raw SSR rute staf bersih (termasuk 3 rute editorial), `46/47` API admin mengembalikan `403`.
  - Temuan baru/regresi yang direproduksi independen: `NEW-01` (Sedang — kebocoran `ORCA_RISK_SCHEME_V1` & `PRODUCT_FILTER_DEMO_V1` di `/katalog/filter-risiko`), `NEW-02` (Sedang — duplikasi tautan `Dashboard` di header `/paket`), `NEW-05` (Rendah–Sedang — `POST /api/ffs-analysis/admin/nav-ingest` memvalidasi Zod `400` sebelum cek RBAC `403`), `NEW-06` (Sedang — status seed DB live `raka`=`Premium` & `dimas`=`Free`), serta 4 temuan rendah (`NEW-03`, `NEW-04`, `NEW-07`, `NEW-08`).
  - `git status --short` dan `git diff --check` dijalankan setelah penulisan laporan.


## 2026-12-23 — Perbaikan Temuan QA Live (`NEW-01`–`NEW-05`, `NEW-07`, `NEW-08` & A11y Minor)

- **Prompt pengguna:** `Lanjutkan` (menindaklanjuti perbaikan kode atas temuan `NEW-01` s.d. `NEW-05`, `NEW-07`, `NEW-08`, serta catatan aksesibilitas minor `/paket` & `/masuk`).
- **Perubahan yang dilakukan (tanpa perubahan `db/schema.prisma` maupun `app/`):**
  1. **`NEW-01` (Humanisasi kode internal `/katalog/filter-risiko`):**
     - `modules/risk_based_product_filtering/components/filter-cards.tsx`: Memetakan tampilan `ORCA_RISK_SCHEME_V1` → `"Penilaian Risiko OrcaPedia"`.
     - `modules/risk_based_product_filtering/lib/risk-filter-engine.ts`: Memetakan tampilan `ORCA_RISK_SCHEME_V1` → `"Penilaian Risiko OrcaPedia"` dan `PRODUCT_FILTER_DEMO_V1` → `"Aturan Filter Profil Risiko"` pada `warningDetail.message` dan `criteriaSummary` (kontrak field DTO tetap utuh).
  2. **`NEW-02` + A11y modal (`/paket`):**
     - `modules/subscription_package_management/views/subscription-package-management-page.tsx`: Menghapus duplikasi tautan `Dashboard` (dan import `LayoutDashboard` yang tidak lagi terpakai) di `rightSlot` header, serta menambahkan `role="dialog"` dan `aria-modal="true"` pada `<dialog>`.
  3. **`NEW-03` (Navigasi & *touch target* `/`):**
     - `modules/landing_page/views/landing-page.tsx`: Mengubah tautan header `"Belajar"` dari `#belajar` ke `/education` dan menaikkan tinggi sentuh `"Lihat seluruh katalog →"` menjadi `min-h-[48px]`.
  4. **`NEW-04` (Humanisasi `RISK_PROFILE · v1` di `/asesmen`):**
     - `modules/risk_profiling_assessment/views/risk-profiling-assessment-page.tsx`: Memetakan tampilan `RISK_PROFILE` → `"Profil Risiko"`.
  5. **`NEW-05` (*Security hardening* urutan RBAC API):**
     - `modules/ffs_analysis_comparison_simulation_tools/api/ffs-analysis.ts`: Memindahkan cek peran `ADMIN` / `CONTENT_MANAGER` pada `handleAdminIngestNavDataset` ke sebelum parsing JSON dan validasi Zod (`403 FORBIDDEN_ROLE` sebelum `400 VALIDATION_ERROR`).
  6. **`NEW-07` (Ikon *play* bertumpuk `/video/[slug]`):**
     - `modules/education_video_management/views/education-video-management-page.tsx`: Menambahkan prop `showPlayBadge = true` pada `VideoPoster` dan mengirim `showPlayBadge={false}` pada latar pemutar detail agar tidak menumpuk dengan tombol `"Putar video demo"`.
  7. **`NEW-08` (Typo spasi `/akun/langganan`):**
     - `modules/subscription_activation_lifecycle_management/components/history-timeline.tsx`: Menambahkan spasi (`{" "}`) setelah `·` sebelum label `reasonCode`.
  8. **A11y minor (`/masuk`):**
     - `modules/user_login_logout_session_management/views/login-page.tsx`: Menambahkan `name="identifier"` dan `name="password"` pada input formulir login.
  - **`NEW-06` (Data seed live DB):** Tidak diubah otomatis karena menyangkut data akun demo di DB Neon live (`raka@orcapedia.id` & `dimas@orcapedia.id`).
- **Status verifikasi:**
  - `git diff --stat db/schema.prisma`: kosong (`provider = "postgresql"` utuh).
  - `git diff --check`: bersih tanpa error whitespace.
  - `npx tsc --noEmit`: lulus (`exit 0`, `0 error`).
  - `npm run lint`: lulus (`exit 0`, `0 error`, `118 warnings` — tidak ada warning baru).
  - `npm run build` (Next.js 16.5.3 Turbopack): lulus (`exit 0`, `69/69` halaman statis).

## 2026-12-23 — Revisi Laporan UAS KIKD Kelompok 7 (v2)

- **Prompt pengguna:** Membuat revisi v2 dari `laporan/Draft/UAS KIKD KELOMPOK 7_23122026_0125.docx` berdasarkan seluruh berkas proyek OrcaPedia, rubrik penilaian UAS, `Kerangka Bab 6 Pengujian dan Evaluasi QA.md`, `Hasil Pengujian QA Live OrcaPedia.md`, dan rumusan user story di `project/integrated us & uf/`.
- **Perubahan yang dilakukan:**
  - Menghasilkan dokumen baru `laporan/Draft/UAS KIKD KELOMPOK 7_23122026_0125_v2.docx` tanpa menimpa draf sumber.
  - Mengonversi `Logo Vokasi UI.png` (asli WebP) menjadi PNG murni dan menata ulang halaman sampul dengan tabel logo 3 kolom (`Logo Makara UI`, `Logo Vokasi UI`, `Logo DFC`), `logo_orcapedia_horizontal.png`, garis aksen Teal Emerald (`#0D9488`), dan tabel penulis rata kiri-kanan (`numPr = 0`). Menyeragamkan seluruh penyebutan institusi menjadi `Sekolah Vokasi Universitas Indonesia` (`Program Pendidikan Vokasi = 0`).
  - Meregenerasi 20 grafik dan diagram non-screenshot (260 DPI) menggunakan palet resmi `brand_guideline_orcapedia.md` (`#0F172A`, `#0D9488`, `#80CBC4`, `#F59E0B`, `#475569`, `#E2E8F0`), termasuk visual baru **Gambar 48** (Rekapitulasi Audit QA Live 9 Modul), **Gambar 47** (4 gelombang, 111 TC), **Gambar 49** (23 bug), **Gambar 50** (UAT `n = 5`), **Gambar 51** (penelusuran `US14`/`US27`), dan **Gambar 52** (akar masalah 23 bug).
  - Menulis ulang **Bab 6 Pengujian dan Evaluasi** (6.1–6.7) secara komprehensif: 4 gelombang pengujian (`108 → 108 → 108 → 111 TC`), 21 contoh test case representatif, RTM `100,00%` (`90/90 AC`, `111/111 TC`), audit live Chrome DevTools Protocol 9 modul (`0` console/page error, `0` HTTP 500), `23 bug (BUG01–BUG23)` seluruhnya `Closed`, 5 perilaku *by design* (`QA-12–QA-16`), tindak lanjut temuan minor (`NEW-01–NEW-08`), UAT `96,0%` (`4,6/5,0`), matriks keputusan rilis (*Conditional Go*), dan checklist kepatuhan keamanan 10/10. Menyelaraskan seluruh angka lintas bab (`Abstrak`, `Abstract`, Bab 5, Bab 7, Bab 8, Lampiran 5–8 dan 10).
  - Memperbarui **Lampiran 2** dengan **30/30 rumusan User Story resmi** dari `project/integrated us & uf/`, **Lampiran 7** menjadi tepat **111 TC**, dan **Lampiran 8** menjadi tepat **23 bug**.
  - Menghapus seluruh bold di luar cover/heading/caption/header tabel, membersihkan `em-dash`, `Courier New`, `numPr`, kebocoran dokumen internal proyek, serta menyusun ulang **Daftar Referensi** menjadi satu daftar alfabetis murni **APA 7th Edition** (64 entri terverifikasi termasuk 5 tambahan jurnal bereputasi dan pemisahan `Otoritas Jasa Keuangan 2025a/2025b`).
  - Memperbarui seluruh field `SEQ Tabel` (45 tabel), `SEQ Gambar` (52 gambar), Daftar Isi, Daftar Tabel, dan Daftar Gambar melalui Microsoft Word COM Automation serta mengekspor PDF pratinjau.
- **Status verifikasi:**
  - Audit XML/Python lulus: `Courier New = 0`, `em-dash = 0`, `numPr = 0`, `Program Pendidikan Vokasi = 0`, `bold violations = 0`, `internal doc/prompt leaks = 0`, `User Story exact match = 30/30`, `RTM = 111 TC`, `Lampiran 7 = 111 TC`, `Lampiran 8 = 23 bug`, `SEQ Tabel = 45`, `SEQ Gambar = 52`.
  - Final visual & layout verification pada `UAS KIKD KELOMPOK 7_23122026_0125_v2_final.docx` (ekspor PDF via Microsoft Word, TOC/TOF diperbarui otomatis): halaman sampul muat utuh 1 halaman (3 logo resmi + OrcaPedia + tabel penulis tanpa header navy + 5 baris institusi), halaman 2 langsung `LEMBAR PERNYATAAN ORISINALITAS`, kartu KPI **Gambar 48** rapi tanpa *overflow*, caption **Gambar 52** sudah `23 bug`, **Bab 1–Bab 8 = 79 halaman** (sesuai rentang rubrik 70–100 halaman), total keseluruhan dokumen termasuk bagian awal/daftar pustaka/lampiran = **122 halaman**.


## 2026-12-23 — Finalisasi Laporan Akhir UAS KIKD Kelompok 7 (`UAS KIKD KELOMPOK 7_FINAL.docx`)

- **Prompt pengguna:** Memfinalisasi laporan UAS akhir `laporan/UAS KIKD KELOMPOK 7_FINAL.docx` berbasis `laporan/Draft/UAS KIKD KELOMPOK 7_21122026_1053.docx`, dokumen proyek OrcaPedia (`us1`–`us30`, `brand_guideline_orcapedia.md`, `Kerangka Bab 6 Pengujian dan Evaluasi QA.md`, `Hasil Pengujian QA Live OrcaPedia.md`), rubrik penilaian UAS, serta tangkapan layar aplikasi *live* `https://orca-pedia.vercel.app/`, tanpa mengubah berkas basis maupun `db/schema.prisma`.
- **Perubahan yang dilakukan:**
  - Menghasilkan dokumen final baru `laporan/UAS KIKD KELOMPOK 7_FINAL.docx` dengan mempertahankan 100% utuh Halaman Judul (`Section 0`, 6 nama/NPM, `numId="3"`), memperbarui tanggal seluruh 6 Lembar Pernyataan Orisinalitas menjadi `"Depok, 23 Desember 2026"`, serta merapikan lembar ke-4 agar seluruh 6 lembar orisinalitas muat berurutan 1 halaman per anggota (halaman ii–vii).
  - Menetapkan format akademik & XML konsisten: kertas A4, margin 4/3/3/3 cm, *docDefaults* & `Normal` Times New Roman 11 pt spasi 1,25, penomoran halaman pojok kanan bawah (Romawi bagian awal & Arab mulai 1 pada Bab 1), style otomatis (`Judul Halaman Awal`, `Heading 1/2/3`, `Judul Lampiran` tanpa `outlineLvl`, `Subjudul Referensi`, `Caption`), field otomatis `DAFTAR ISI`, `DAFTAR GAMBAR`, `DAFTAR TABEL`, dan `DAFTAR LAMPIRAN`, `cantSplit` pada seluruh baris tabel, `tblHeader` pada seluruh tabel data multi-baris, serta `keepNext` pada heading, caption, dan gambar.
  - Melakukan pembersihan menyeluruh: `0` *em dash*, `0` bullet list di narasi, `0` bold di luar cover/heading/caption/header tabel, `0` `Courier New` di luar pohon folder Bab 5.2, `0` catatan editorial maupun path internal pada `Sumber:`, Lampiran, dan Daftar Referensi (menjaga `AGENTS.md` hanya pada Bab 5.2), serta bebas kata sandi, token, API key, *connection string*, dan data pribadi nyata.
  - Menyelaraskan rumusan verbatim `"Sebagai..., saya ingin..., agar..."` untuk seluruh 30 User Story (`US1–US30`) terhadap `project/integrated us & uf/us1-*.md` s.d. `us30-*.md` pada Bab 3.3.1, Bab 5.4, dan Lampiran 2 sambil mempertahankan seluruh 90 Acceptance Criteria (`AC01-US1`–`AC03-US30`).
  - Memutakhirkan **Bab 6 Pengujian dan Evaluasi** (6.1–6.7) beserta sinkronisasi lintas bab (**Abstrak**, **Abstract**, Bab 1.4/1.6 tanpa mengubah angka statistik Bab 1, Bab 3.6, Bab 5.3, Bab 7, Bab 8, dan Lampiran 5–10): 4 gelombang pengujian, **111 test case** (`108` dasar + `3` regresi Lanjutan 1), RTM **100,00%** (`90/90 AC`), *pass rate* `74,07% → 100,00%`, **23 bug (`BUG01–BUG23`) seluruhnya `Closed`**, 5 perilaku *by design* (`QA-12–QA-16`), UAT 5 responden anonim (`48/50` = `96,0%`, skor `4,6/5,0`), **Audit QA Live 23 Desember 2026** pada **9 modul** (`21/21` TC representatif `PASS`, `10/10` Checklist Keamanan & Kepatuhan 6.7, `tsc/lint/schema` `0 error`, serta pelaporan jujur 8 temuan minor non-bloker `NEW-01–NEW-08`), dan keputusan rilis **`Conditional Go - Mode Demo Edukasi`**. Melengkapi Lampiran 7 menjadi tepat **111 baris TC**, Lampiran 8 menjadi **23 baris bug** + catatan `QA-12–16` & `NEW-01–08`, serta Lampiran 10 (tautan aplikasi/GitHub, pengungkapan AI, dan slot Turnitin `<15%` & AI Detector `<20%`).
  - Mengganti seluruh **30 tangkapan layar aplikasi *live*** (`1280×800 px`) untuk `US1–US30` (`Gambar 16–45`), meregenerasi **21 grafik/diagram eksisting** (`Gambar 1–15`, `46–47`, `49–52`) dengan palet merek OrcaPedia (300 DPI), serta menyisipkan **Gambar 48** baru (Rekapitulasi Audit QA Live 9 Modul & 8 Temuan Minor).
  - Menyusun ulang **Daftar Referensi** dalam gaya **APA 7th Edition** pada tepat 4 kategori (`Buku` 19 entri, `Artikel Jurnal dan Prosiding` 24 entri dengan 21 jurnal terindeks murni, `Peraturan Perundang-undangan` 4 entri, dan `Laporan, Data, Standar, dan Sumber Daring` 20 entri), memisahkan `IEEE Std 829-2008` dari `Bourque & Fairley (2014)` dan `OWASP Top 10:2021` dari `OWASP ASVS 5.0 (2025)`, memindahkan *working paper*/*preprint* dari kelompok jurnal, serta menyinkronkan 100% sitasi dua arah teks–bibliografi.
- **Status verifikasi:**
  - `verify_final.py` (Gate 1 XML/Konten/Sitasi/Keamanan): **11/11 check (`C01–C11`) PASS**; berkas basis `UAS KIKD KELOMPOK 7_21122026_1053.docx` utuh tidak berubah; `git diff --stat db/schema.prisma` kosong.
  - `WINWORD.EXE` COM Automation (`verify_word_pdf.ps1`) + audit PDF `verify_pdf.py` (Gate 2): **PASS** (`0` *broken references*, `6/6` lembar orisinalitas berturut-turut di halaman ii–vii, `DAFTAR ISI` memuat halaman awal & Bab 1–8 tanpa duplikasi `Lampiran 1–10`, `DAFTAR GAMBAR`/`DAFTAR TABEL`/`DAFTAR LAMPIRAN` terisi otomatis dengan nomor halaman akurat, `56` gambar tersemat termasuk logo & tanda tangan serta 52 gambar bernomor Bab 1–7, **Bab 1–Bab 8 = 85 halaman** dalam rentang 70–100 halaman, Bagian Awal `22 halaman`, total keseluruhan dokumen = **128 halaman**).


## 2026-12-23 — Desain Sampul Buku Full-Wrap Siap Cetak (CMYK) Laporan UAS KIKD

- **Prompt pengguna:** Buat cover depan, belakang, beserta punggung buku ilustratif yang sesuai dengan `product/general/brand_guideline_orcapedia.md` dan `laporan/KRITERIA PENILAIAN, LEMBAR SKOR, DAN RUBRIK UAS.md` untuk `laporan/UAS KIKD KELOMPOK 7_FINAL.docx` yang akan dicetak (CMYK).
- **Perubahan yang dilakukan:** Membuat generator vektor CMYK `laporan/cover/generate_cover_cmyk.py` dan menghasilkan paket sampul buku siap cetak di `laporan/cover/` untuk naskah 127 halaman A4 (cetak 1 sisi, punggung buku 14 mm, total trim 434 × 297 mm + bleed 3 mm + crop/fold marks): `Cover_UAS_KIKD_OrcaPedia_FullWrap_CMYK_PrintReady.pdf` (PDF vektor `DeviceCMYK` dengan TrimBox & BleedBox), `Cover_UAS_KIKD_OrcaPedia_FullWrap_CMYK_300DPI.tif` (CMYK 300 DPI LZW lossless), `Cover_Depan_A4_CMYK.pdf`, `Cover_Belakang_A4_CMYK.pdf`, pratinjau RGB, serta `SPESIFIKASI_CETAK_COVER.md`. Desain menerapkan palet CMYK resmi OrcaPedia (kombinasi Deep Ocean Navy di depan & punggung, Soft Off-White di belakang), ilustrasi flat-vector minimalist (paus Orca, gelombang sonar, kartu Fund Fact Sheet + kaca pembesar, perisai Sonar Guard, kompas navigasi, node Multi-APERD), logo UI, DFC, dan OrcaPedia, daftar 6 penulis + NPM, abstrak + kata kunci + metrik capaian, serta penafian kepatuhan.
- **Status verifikasi:** Script `python c:\OrcaPedia\laporan\cover\generate_cover_cmyk.py` berhasil dijalankan tanpa error; file TIFF terverifikasi `CMYK` 300 DPI (`5197 × 3579 px`); seluruh preview visual sampul depan, punggung, belakang, dan Print-Ready PDF telah diinspeksi langsung dan dipoles hingga rapi tanpa tumpang tindih.


## 2026-12-23 — Ekspor Sampul Buku ke Microsoft Word (.docx) & PNG 300 DPI Pas Trim

- **Prompt pengguna:** Saya ingin memasukkannya ke docx (pilihan: file Word `.docx` khusus sampul 3 halaman + gambar PNG 300 DPI siap sisip).
- **Perubahan yang dilakukan:** Membuat script `laporan/cover/export_cover_docx.py` untuk merender 4 gambar PNG 300 DPI tepat pada TrimBox tanpa bleed (`Cover_Depan_A4_300DPI.png`, `Cover_Belakang_A4_300DPI.png`, `Cover_Punggung_14x297mm_300DPI.png`, `Cover_FullWrap_434x297mm_300DPI.png`) di `laporan/cover/png_300dpi_siap_word/` serta membangun `laporan/cover/Cover_UAS_KIKD_OrcaPedia.docx` (3 section margin 0 mm: Halaman 1 Cover Depan A4 Portrait, Halaman 2 Cover Belakang A4 Portrait, Halaman 3 Full-Wrap `434 × 297 mm` Landscape).
- **Status verifikasi:** Script berjalan sukses tanpa error; `Cover_UAS_KIKD_OrcaPedia.docx` (2.2 MB) diverifikasi secara visual per halaman dengan hasil tepat 3 halaman penuh tanpa halaman kosong tambahan.
