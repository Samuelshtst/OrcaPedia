# Laporan Hasil Pengujian QA Live OrcaPedia

> **Catatan Keamanan:** Laporan ini bebas dari kata sandi akun demo, kode rahasia (*secret*), *token*, API key, *connection string*, maupun data pribadi nyata. Seluruh kredensial uji hanya disimpan di panduan internal dan lingkungan produksi menggunakan data simulasi (`PRD-0001-SIM` s.d. `PRD-0012-SIM`).

---

## Metadata Eksekusi

| Item | Keterangan |
| :--- | :--- |
| **Aplikasi Target** | **OrcaPedia** (`https://orca-pedia.vercel.app/`, mode `live_like_demo`, Vercel + Neon PostgreSQL) |
| **Tanggal Pengujian** | 23 Desember 2026 |
| **Metode Uji** | Pengujian *live end-to-end* terdistribusi via **Chrome DevTools Protocol (`127.0.0.1:9222`)** menggunakan `BrowserContext` terisolasi per peran (`desktop 1280×800` & `mobile 375×812`), audit statis kode sumber, serta reproduksi ulang independen oleh verifier (`@qa-verifier`). |
| **Tim Swarm QA** | `qa-public-auth` (Modul 1–3), `qa-learning` (Modul 4), `qa-payment-ffs` (Modul 5–6), `qa-catalog-aperd` (Modul 7), `qa-rbac-a11y-sec` (Modul 8–9), `qa-verifier` (Audit statis, Checklist 6.7 & verifikasi independen). |
| **Dokumen Acuan** | [panduan-qa-manual.md](../project/panduan-qa-manual.md) (9 modul), [Kerangka Bab 6 Pengujian dan Evaluasi QA.md](Kerangka%20Bab%206%20Pengujian%20dan%20Evaluasi%20QA.md) (21 TC representatif, `BUG01–BUG23`, `QA-12–QA-16`, Checklist 6.7). |
| **Kesehatan Runtime Umum** | **0** *console error*, **0** *page error*, **0** respons HTTP `500` pada seluruh 9 modul yang diuji. |

---

## (a) Ringkasan Eksekutif & Hasil per 9 Modul `panduan-qa-manual.md`

Pengujian *live* pada `https://orca-pedia.vercel.app/` mengonfirmasi bahwa **seluruh alur inti aplikasi berjalan stabil**, seluruh **bug Kritis & Tinggi (`BUG01–BUG23`) pada kode aplikasi telah tertutup (*Closed*)**, **0 error TypeScript**, **0 error ESLint**, **0 kebocoran HTML SSR** pada 5 rute staf, dan **10/10 butir Checklist Keamanan & Kepatuhan 6.7 terpenuhi**.

Ditemukan beberapa penyimpangan **non-kritis** (regresi minor UI/microcopy, 1 temuan *hardening* urutan validasi vs otorisasi API admin, serta ketidaksinkronan data seed langganan dua akun demo di DB Neon live) yang seluruhnya telah **direproduksi secara independen** oleh `@qa-verifier`.

### Rekap Hasil per 9 Modul

| Modul | Fokus & Rute Utama | Status | Ringkasan Hasil & Bukti Utama |
| :---: | :--- | :---: | :--- |
| **Modul 1** | Halaman Utama (`/`), Legal, FAQ & Kesiapan | **PASS (9/9)** | Sapaan `"Anda"` (4×), 0 `[Sesuaikan:...]`, modal FAQ `FAQ Pengguna OrcaPedia`, header `Terakhir diperbarui` 1×, kuota L2 `3/3 → 0/3`, 3 pertanyaan kesiapan interaktif, 4 produk unggulan sinkron `/api/catalogue?limit=12`, tautan B2B `mailto:samuelsitompul107@gmail.com`. *(Catatan minor di Modul 9: tautan `Belajar` di `/` mengarah ke `#belajar` dan tautan `Lihat seluruh katalog →` tinggi `16px` di `375px`.)* |
| **Modul 2** | Registrasi, Auth & Akun (`/daftar`, `/masuk`, `/akun`) | **PASS (8/8)** | `/daftar` `name="contact"` & `autocomplete="username"`; registrasi + OTP `123456` aktif; negatif `pending@orcapedia.id` (403, `Menunggu Verifikasi`) & `suspended@orcapedia.id` (403); edit nama & consent `/akun` persist pasca-`F5`; ganti kontak Email→HP tanpa *double-masking* (`0812****999`), *resend* OTP `PATCH /api/account/contact-change` (200) cooldown 60 dtk, verifikasi OTP `PUT` (200) & login ulang HP sukses; logout `Keluar Akun` → `Ya, Keluar`. *(Catatan kosmetik: `#identifier` di `/masuk` atribut `name=""` kosong.)* |
| **Modul 3** | Asesmen, Profil Risiko & Dashboard (`/asesmen`, `/hasil-profil`, `/dashboard`) | **PASS dengan Catatan (4/5)** | `0` radio bersarang + navigasi keyboard `ArrowDown`; Skenario A (`Moderat` / `Siap Mengevaluasi Produk` / `Jalur Belajar Umum`) & Skenario B (`Konservatif` / `Belum Siap Berinvestasi` / `Jalur Kesiapan Finansial`) konsisten; **5/5** kartu jalur belajar 0 `404` & 0 `risiko-likuiditas-dan-horizon`. **Temuan minor (`NEW-04`):** kartu `Tentang kuesioner` di `/asesmen` masih menampilkan kode teknis `RISK_PROFILE · v1`. |
| **Modul 4** | Ekosistem Pembelajaran (L1, L2, L3, `/my-library`, `/education`, `/video`) | **PASS dengan Catatan Seed (15/16)** | Level 1: scroll tanpa **Tandai Selesai** tertahan `99%` / ring `0%`; **Tandai Selesai** → `33%`; video `≥ 90%` & *replay* aktif; kuis `100%`; `/dashboard` sinkron (`20%` / `1 dari 5`); `/foundation` badge `Selesai` + `PreviewVideoPlayer`. Level 2: 3 unit → `0/3` cooldown `5 jam`, *re-access* unit #1 gratis, video L2 dapat diputar, `375×812` 0 *overflow*. Level 3 Free & `/my-library`: bersih tanpa `LU-33..37` palsu. `/education` & `/video` publik: 0 kebocoran status editorial. **Temuan (`NEW-06`):** akun seed `dimas@orcapedia.id` berstatus `Free` di DB live (sehingga kredit L3 Plus & `SEED-L3-UNIT-01` tidak dapat diuji *read-only*). **Temuan visual (`NEW-07`):** dua ikon *play* bertumpuk di `/video/mengenal-reksa-dana`. **Temuan microcopy (`NEW-08`):** typo `·Paket Free` di `/akun/langganan`. |
| **Modul 5** | Paket, Checkout, Pembayaran & Langganan | **PASS (12/12)** | Registrasi baru + OTP `123456` → `/paket` tepat 1 modal konfirmasi tanpa UUID & spasi `efektif 1 Des 2026` benar → `/checkout` (`/ 1 bulan kalender`, `S&K-ORCA-v1.0`, `perpanjangan manual`, biaya `Rp0`) → negatif `INVALID_SIGNATURE`, `AMOUNT_MISMATCH`, & `FAILED` menjaga akses tetap `Free` → positif `SUCCESS` tersinkron `Premium` di **7 rute** (`/dashboard`, `/paket`, `/akun/langganan`, `/metode-pembayaran` biaya `Rp0` tanpa `Basic Rp5.000`, `/ffs-lab`, `/my-library`, `/belajar/level-3`) → modal `Cara kembali ke Free` lengkap (akhir periode `23 Jan 2027`, catatan My Library, tautan `/akun/langganan`) → webhook `POST /api/payments/webhook` menolak payload invalid (`400`) & HMAC salah (`REJECTED_SIGNATURE`). *(Catatan minor a11y: modal `/paket` belum memakai `role="dialog"` / `aria-modal="true"`.)* |
| **Modul 6** | Orca FFS Lab (Explorer & Analysis) | **PASS dengan Catatan Seed (7/10)** | Akun `Premium` baru langsung `Aktif` (`FL-5822FF`) tanpa spinner macet; Explorer Top Holdings urut menurun (`9,4% → 6,7%`), modal pratinjau tanpa tombol palsu `Buka di tab baru`; Analysis **7/7 tab** 0 *console error*, preset `1T` (`28 Nov 2025 – 30 Nov 2026`) → `Return tahunan 4,98%`, DCA sumbu Y mulai `Rp0,0 jt`. **Temuan (`NEW-06`):** `raka@orcapedia.id` berstatus `Premium` & `dimas@orcapedia.id` berstatus `Free` di DB live (sehingga kuota 3 sesi/bln `Plus` tidak dapat diuji *read-only*). **Catatan minor:** selisih penulisan `hal. 2` vs `hal. 3` di tab `Sumber` Explorer, serta `Monthly Radar` tidak menampilkan kode `PRD-xxxx-SIM`. |
| **Modul 7** | Katalog Produk, Filter Risiko & Multi-APERD | **PASS dengan Catatan (4/5)** | Tamu `/katalog`: CTA `Daftar Gratis`, `12/12` produk (`PRD-0001-SIM` s.d. `PRD-0012-SIM`), filter kategori & MI akurat. Detail & Cross-Nav: tautan FFS Lab memuat `?productId=<uuid>`, CTA `Lanjut ke APERD` bernavigasi nyata ke `/katalog/[id]/lanjut?aperdId=...`. Ketersediaan APERD: `PRD-0001-SIM` (3 Tersedia + 1 Menunggu verifikasi), `PRD-0004-SIM` (lengkap 4 status), `PRD-0012-SIM` (*empty state* jujur). Bandingkan & Handoff: 0 `PB-27`/`PB-29`, header tampil nama akun, `APERD Contoh E` lolos tanpa `PARTNER_GATE_NOT_APPROVED`, `APERD Contoh B` `Tidak didukung mitra ini`. **Temuan (`NEW-01`):** `/katalog/filter-risiko` masih membocorkan `ORCA_RISK_SCHEME_V1` (12×) dan (saat login pasca-asesmen) `PRODUCT_FILTER_DEMO_V1` (1×). |
| **Modul 8** | RBAC Negatif/Positif (5 rute staf, SSR & 47 API Admin) | **PASS dengan 1 Hardening API** | UI negatif `USER` 5/5 ditolak bersih; raw HTTP HTML SSR negatif `USER` **5/5 bersih** (termasuk 3 rute editorial `/foundation/editorial`, `/education/editorial`, `/video/editorial` yang diverifikasi ulang `@qa-verifier`: `has_draft_action_markers: false`, `has_email_leak: false`). API admin: **46/47** mengembalikan `403`. RBAC positif `ADMIN`, `REVIEWER`, `CONTENT_MANAGER` seluruhnya PASS; persistensi `/belajar/level-3/preview-config` (`20% → 19% → F5 → 20% → F5`) PASS & state dipulihkan. **Temuan (`NEW-05`):** `POST /api/ffs-analysis/admin/nav-ingest` mengembalikan `400 VALIDATION_ERROR` (bukan `403`) saat dipanggil `USER` dengan body kosong karena Zod berjalan sebelum cek peran. |
| **Modul 9** | Mobile `375×812`, A11y & Microcopy | **PASS dengan 2 Regresi/Minor UI** | `375/375` (**0 *overflow***) pada seluruh 6 rute + `/` tamu; keyboard `Tab` fokus jelas & `Esc` menutup modal FAQ (`role="dialog"`); 0 *console error*, 0 HTTP `500`, 0 kebocoran enum/kode internal (`PB-`, `DT-13`, `BR-51`, `EQUITY`, `GOV_BOND`, `SIMPLE_NAV_RETURN`, `PROVIDER_CONFIRMED`, `ORDER_FULFILLMENT`, `ACCOUNT_ACTIVATED_DEFAULT_FREE`). **Temuan (`NEW-02`):** duplikasi tautan `Dashboard` 2× di header desktop `/paket` (`x=398` & `x=1132`). **Temuan (`NEW-03`):** tautan `Belajar` di `/` mengarah ke `#belajar` (bukan `/education`) dan `Lihat seluruh katalog →` tinggi `16px` di `375px`. |

---

## (b) Pemetaan 21 Test Case Representatif, Status `BUG01–BUG23` & 5 Perilaku *By Design*

### 1. Hasil Live 21 Test Case Representatif

| Kode TC | Dari AC | Rute / Fokus | Hasil Live | Keterangan / Bukti |
| :---: | :---: | :--- | :---: | :--- |
| `TC03-US1` | `AC03-US1` | `/` (modal S&K, Privasi, FAQ) | **PASS** | 0 `[Sesuaikan:...]`; `FAQ Pengguna OrcaPedia`; header `Terakhir diperbarui` 1×. |
| `TC01-US2` | `AC03-US2` | `/daftar` (registrasi + OTP `123456`) | **PASS** | 4 akun uji baru berhasil aktif & membentuk sesi `httpOnly`. |
| `TC02-US3` | `AC02-US3` | `/masuk` (`pending` & `suspended`) | **PASS** | Keduanya ditolak HTTP `403` dengan pesan jelas. |
| `TC01-US4` | `AC01-US4` | `/akun` (edit nama & consent) | **PASS** | Tersimpan permanen pasca-`F5`. |
| `TC04-US4` | `AC02-US4` | `/akun` (ganti kontak & resend OTP) | **PASS** | 0 *double-masking* (`0812****999`); `PATCH /api/account/contact-change` `200` + cooldown 60 dtk. |
| `TC01-US5` | `AC01-US5` | `/asesmen` (a11y radio & keyboard) | **PASS** *(catatan `NEW-04`)* | 0 radio bersarang, `ArrowDown` normal; catatan minor label `RISK_PROFILE · v1`. |
| `TC02-US7` | `AC01-US7` | `/hasil-profil` (konsistensi profil) | **PASS** | Skenario A & B akurat dan terpisah antara risiko & kesiapan. |
| `TC03-US8` | `AC03-US8` | `/dashboard` (tautan kartu unit) | **PASS** | 5/5 kartu valid menuju `/belajar/progres/[slug]`, 0 `404`. |
| `TC03-US11` | `AC03-US11` | `/foundation/editorial` (RBAC negatif) | **PASS** | Ditolak bersih di UI & raw SSR bersih. |
| `TC01-US12` | `AC01-US12` | `/belajar/level-2` (kuota 3/3 & cooldown) | **PASS** | `3/3 → 0/3`, cooldown `04:59:55`, *re-access* unit #1 gratis. |
| `TC04-US12` | `AC03-US12` | `/belajar/level-2` (mobile `375×812`) | **PASS** | `scrollWidth <= innerWidth` (`375/375`). |
| `TC01-US14` | `AC01-US14` | `/belajar/progres/...` (artikel `≤ 99%`) | **PASS** | Tertahan `99%` / ring `0%` sebelum klik **Tandai Selesai**. |
| `TC02-US14` | `AC02-US14` | `/belajar/progres/...` (video `≥ 90%` & replay) | **PASS** | Selesai di `95–98%`, *replay* `00:10/04:00` berjalan. |
| `TC04-US15` | `AC02-US15` | `/paket` (`Cara kembali ke Free`) | **PASS** | Modal panduan manual renewal, tanggal berakhir, catatan My Library, tautan `/akun/langganan`. |
| `TC01-US19` | `AC01-US19` | `POST /api/payments/webhook` | **PASS** | Payload invalid `400`; HMAC salah & mismatch `REJECTED_SIGNATURE`. |
| `TC02-US20` | `AC01-US20` | `/akun/langganan` (sync 7 rute) | **PASS** | Sinkron `Premium` di 7 rute pasca-pembayaran sukses. |
| `TC02-US21` | `AC02-US21` | `/ffs-lab` (auto `ACTIVE`) | **PASS** | Workspace Premium baru langsung `Aktif` (`FL-5822FF`). |
| `TC02-US23` | `AC01-US23` | `/ffs-lab/analysis` (preset `1T`) | **PASS** | `28 Nov 2025 – 30 Nov 2026`, `Return tahunan 4,98%`. |
| `TC01-US27` | `AC01-US27` | `/katalog/[id]/aperd` | **PASS** | `PRD-0001-SIM` 3 Tersedia; `PRD-0004-SIM` 4 status; `PRD-0012-SIM` *empty state*. |
| `TC05-US29` | `AC02-US29` | `/katalog/[id]/lanjut` (`APERD Contoh E`) | **PASS** | Tidak terblokir `PARTNER_GATE_NOT_APPROVED`, wajib centang persetujuan eksplisit. |
| `TC01-US30` | `AC01-US30` | `/admin` (RBAC negatif & raw SSR) | **PASS** | 0 kebocoran HTML konsol admin pada respons SSR `USER`. |

**Ringkasan:** **21/21 (100%)** Test Case representatif berstatus **PASS** pada alur utamanya *(dengan catatan minor `NEW-04` pada `TC01-US5`)*.

### 2. Status Verifikasi Live `BUG01–BUG23`

| Kode | Ringkasan | Status Live (23 Des 2026) | Catatan |
| :---: | :--- | :---: | :--- |
| `BUG01` | RBAC `/foundation/editorial` & flash HTML `/admin` | **Closed — Terverifikasi** | 5/5 rute staf & SSR bersih. |
| `BUG02` | Inkonsistensi paket langganan lintas modul | **Closed — Terverifikasi** | Sinkron `Premium` di 7 rute. |
| `BUG03` | Asesmen & hasil profil tidak sinkron | **Closed — Terverifikasi** | Skenario A & B akurat. |
| `BUG04` | Progres `LU-01` 100% sebelum **Tandai Selesai** | **Closed — Terverifikasi** | Tertahan `99%` / ring `0%`. |
| `BUG05` | Placeholder draf & FAQ internal di modal legal | **Closed — Terverifikasi** | 0 `[Sesuaikan:...]`, `FAQ Pengguna OrcaPedia`. |
| `BUG06` | *Horizontal overflow* `/belajar/level-2` `375px` | **Closed — Terverifikasi** | `375/375` tanpa *overflow*. |
| `BUG07` | FFS Lab macet spinner *"Menyiapkan workspace..."* | **Closed — Terverifikasi** | Langsung `Aktif` (`FL-5822FF`). |
| `BUG08` | Katalog `/katalog` kosong (0 produk) | **Closed — Terverifikasi** | 12/12 produk tampil. |
| `BUG09` | Snapshot FFS, seri NAB & Filter Risiko kosong | **Closed — Terverifikasi** | Seluruh tab & filter aktif. |
| `BUG10` | Cek ketersediaan APERD buntu & mapping kurang | **Closed — Terverifikasi** | Handoff & 11/12 mapping berjalan. |
| `BUG11` | Video Level 2 placeholder statis | **Closed — Terverifikasi** | Pemutar interaktif aktif (`00:25/04:00`). |
| `BUG12` | Kuis L3 non-interaktif & `LU-37` palsu | **Closed — Terverifikasi (Free)** | 0 kartu palsu `LU-33..37`; akun Plus `dimas` di live DB ter-reset `Free` (`NEW-06`). |
| `BUG13` | Edit nama & preferensi `/akun` tidak persist | **Closed — Terverifikasi** | Persist pasca-`F5`. |
| `BUG14` | Preset `1T` FFS Analysis `< 365 hari` | **Closed — Terverifikasi** | `Return tahunan 4,98%` valid. |
| `BUG15` | Video tidak bisa di-*replay* pasca `≥ 90%` | **Closed — Terverifikasi** | *Replay* aktif dari `00:10/04:00`. |
| `BUG16` | Kartu luar L2/L3 tanpa badge `Selesai` | **Closed — Terverifikasi** | Counter & badge tampil lengkap. |
| `BUG17` | Tautan `risiko-likuiditas-dan-horizon` 404 | **Closed — Terverifikasi** | 5/5 kartu Dashboard valid, 0 `404`. |
| `BUG18` | Kebocoran kode internal di UI pengguna | **Partial / Reopened (Minor)** | Mayoritas bersih (`PB-*`, `DT-*`, `BR-*`, enum), namun masih tersisa `ORCA_RISK_SCHEME_V1` & `PRODUCT_FILTER_DEMO_V1` (`NEW-01`) dan `RISK_PROFILE · v1` (`NEW-04`). |
| `BUG19` | Input `/` tanpa `id`/`name` & radio bersarang `/asesmen` | **Closed — Terverifikasi** | `/daftar` & `/asesmen` bersih; catatan kecil `name=""` di `/masuk`. |
| `BUG20` | Menu Dashboard ganda & modal `/paket` UUID mentah | **Partial / Regressed (`NEW-02`)** | Modal `/paket` & `/metode-pembayaran` bersih (0 UUID, biaya `Rp0`), tetapi **duplikasi menu `Dashboard` 2× kembali muncul** di header desktop `/paket`. |
| `BUG21` | `APERD Contoh E` terblokir `PARTNER_GATE_NOT_APPROVED` | **Closed — Terverifikasi** | Handoff `APERD Contoh E` lolos penuh. |
| `BUG22` | UX turun paket di `/paket` kurang jelas | **Closed — Terverifikasi** | Modal `Cara kembali ke Free` lengkap. |
| `BUG23` | *Double-masking* kontak pending & `resendOtp` belum terhubung | **Closed — Terverifikasi** | `0812****999`, `PATCH` `200`, cooldown 60 dtk. |

### 3. Konfirmasi 5 Perilaku *By Design* (`QA-12` s.d. `QA-16`)

| ID Triase | Perilaku yang Dikonfirmasi Live | Status |
| :---: | :--- | :---: |
| **`QA-12`** | `APERD Contoh B` (`PRD-0001-SIM`) menampilkan pelacakan konversi **`Tidak didukung mitra ini`** saat handoff (`PRD §5.8`). | **Confirmed By Design** |
| **`QA-13`** | `APERD Contoh A` (pada produk belum terverifikasi) menampilkan status jujur **`Menunggu verifikasi`** (`BR-38`). | **Confirmed By Design** |
| **`QA-14`** | `PRD-0012-SIM` (*Sim Saham Sektor Konsumsi*) menampilkan *empty state* jujur tanpa tombol lanjut APERD. | **Confirmed By Design** |
| **`QA-15`** | `PRD-0004-SIM` (*Sim Pendapatan Tetap Stabil*) menampilkan 4 status verifikasi sekaligus (`Tersedia`, `Tidak tersedia`, `Menunggu verifikasi`, `Perlu pembaruan` per `20 Nov 2026`). | **Confirmed By Design** |
| **`QA-16`** | Tidak semua pasangan produk–APERD tersedia (`APERD Contoh B` `Tidak tersedia`, `APERD Contoh C` `Menunggu verifikasi`). | **Confirmed By Design** |

---

## (c) Hasil Pemeriksaan Statis & Checklist Keamanan/Kepatuhan 6.7

### 1. Pemeriksaan Statis Repositori (`c:\OrcaPedia`)

| Pemeriksaan | Hasil | Status |
| :--- | :--- | :---: |
| `npx tsc --noEmit` | Exit `0`, **0 error**. | **PASS** |
| `npm run lint` (`eslint .`) | Exit `0`, **0 error**, **118 warning** (mayoritas `react-hooks/set-state-in-effect` & `react-hooks/exhaustive-deps` — *technical debt* non-bloker). | **PASS** |
| `db/schema.prisma` | `provider = "postgresql"` (baris 16), **0 sintaks khusus SQLite** dan **0 atribut `@db.*` khusus PG** (6 kecocokan hanya komentar portabilitas). | **PASS** |

### 2. Audit Checklist Keamanan & Kepatuhan 6.7 (Butir 1–10)

| No | Butir Pemeriksaan | Status | Bukti Teknis |
| :---: | :--- | :---: | :--- |
| 1 | Data produk & pengguna dummy/simulasi | **PASS** | `db/seed.ts` memuat 12 produk `PRD-0001-SIM` s.d. `PRD-0012-SIM`; responden anonim. |
| 2 | Tidak ada API key, token, atau kata sandi di repo/`README.md`/`Kerangka Bab 6` | **PASS** | `git ls-files ".env*"` hanya melacak `.env.example`; `README.md` & `Kerangka Bab 6` bebas nilai rahasia; 3 kecocokan pola secret di `modules/admin_partnership_compliance_system_management/lib/security.ts` hanyalah regex `SECRET_VALUE_PATTERNS` untuk *memblokir* secret. |
| 3 | Kata sandi di-*hash* `bcryptjs` | **PASS** | `shared/lib/auth.ts` memakai `bcryptjs` `^3.0.3` (`bcrypt.hash(plaintext, 10)` & `bcrypt.compare`). |
| 4 | Sesi JWT `httpOnly` di `/api/auth/login` & `/logout` | **PASS** | `handleLogin`/`handleLogout` memakai `jose` `^6.3.1` HS256 dengan cookie `orcapedia_session` (`httpOnly: true`, `sameSite: "lax"`, `secure: shouldUseSecureCookie()`). |
| 5 | `AdminConsoleGate`, `Level3PreviewConfigGate`, 5 rute staf & API admin menolak `USER` | **PASS** *(catatan `NEW-05`)* | UI & raw SSR 5/5 rute staf bersih tanpa kebocoran data; **46/47** API admin mengembalikan `403` (1 endpoint `nav-ingest` mengembalikan `400` sebelum cek peran). |
| 6 | Validasi server-side Zod v4 di `modules/*/schemas/` | **PASS** | `"zod": "^4.6.7"` dengan **16 berkas skema** pada 16 modul domain. |
| 7 | HMAC-SHA256 *timing-safe* & AES-256-GCM | **PASS** | Diterapkan pada `modules/payment_processing_verification/lib/crypto.ts` dan `modules/referral_code_aperd_handoff/lib/security.ts` (`crypto.timingSafeEqual` + `aes-256-gcm`). |
| 8 | Mode `LIVE` pembayaran & referral *fail-closed* | **PASS** | 8 kanal target PRD berstatus `PLANNED` (`checkoutMode: "LIVE"`); `handoff-service.ts` memisahkan `DEMO`/`LIVE` dan *fail-closed* pada `REFERRAL_CONFIG_UNAVAILABLE` / `PARTNER_GATE_NOT_APPROVED`. |
| 9 | Dokumen legal S&K, Privasi & FAQ bebas `[Sesuaikan: ...]` | **PASS** | Ketiga berkas tersedia di `product/general/`; **0** kecocokan `[Sesuaikan:` di seluruh `.ts`, `.tsx`, `.md`. |
| 10 | `ComplianceFooter` & disclaimer edukasi konsisten | **PASS** | `shared/components/compliance-footer.tsx` dipakai di 25+ view termasuk gate admin & preview config, dengan tombol legal `min-h-[48px]`. |

---

## (d) Temuan Regresi & Penyimpangan Baru (Terverifikasi Independen via CDP)

Seluruh temuan di bawah telah direproduksi secara independen oleh `@qa-verifier` dalam 1 koneksi CDP tunggal terisolasi pada `https://orca-pedia.vercel.app/`:

| Kode | Severity | Kategori | Rute / Endpoint | Ringkasan & Bukti Reproduksi Independen |
| :---: | :---: | :--- | :--- | :--- |
| **`NEW-01`** | **Sedang** | Kebocoran Kode Internal *(terkait `BUG18`)* | `/katalog/filter-risiko` | **Reproduksi:** Buka `/katalog/filter-risiko` sebagai tamu (dan pasca-asesmen). **Aktual:** `ORCA_RISK_SCHEME_V1` tampil **12×** di seluruh kartu produk (tamu & login), dan `PRODUCT_FILTER_DEMO_V1` tampil **1×** di banner aturan saat penyaringan personal aktif pasca-asesmen. **Perbaikan:** Petakan ke label ramah pengguna (mis. `"Aturan Filter Profil Risiko v1"` dan `"skema penilaian risiko OrcaPedia"`). |
| **`NEW-02`** | **Sedang** | Regresi UI Header *(terkait `BUG20`)* | `/paket` | **Reproduksi:** Login sebagai `USER`, buka `/paket` di desktop `1280×800`. **Aktual:** Terdapat **2 tautan `Dashboard` terlihat** di `<header>` (`x=398, y=8` dan `x=1132, y=8`). **Bukti:** `paket_duplicate_dashboard_header.png`. **Perbaikan:** Hapus salah satu duplikasi tautan `Dashboard` pada konfigurasi header `/paket`. |
| **`NEW-03`** | **Rendah** | Navigasi & *Touch Target* | `/` | **Reproduksi:** Buka `/` (tamu/login) di desktop & mobile `375×812`. **Aktual:** (1) Tautan `Belajar` di header mengarah ke `#belajar`, bukan `/education` seperti `/katalog`, `/ffs-lab`, dan `/paket`. (2) Tautan `Lihat seluruh katalog →` berukuran **`137×16 px`** (di bawah ambang sentuh `44–48 px`). |
| **`NEW-04`** | **Rendah** | Kebocoran Kode Teknis *(terkait `BUG18`)* | `/asesmen` | **Reproduksi:** Login sebagai `USER`, buka `/asesmen`. **Aktual:** Kartu `Tentang kuesioner` menampilkan teks **`RISK_PROFILE · v1`**. **Perbaikan:** Ganti menjadi label ramah manusia (mis. `"Versi 1 (Aktif)"`). |
| **`NEW-05`** | **Rendah–Sedang** | *Security Hardening* API | `POST /api/ffs-analysis/admin/nav-ingest` | **Reproduksi:** Login sebagai `USER`, kirim `POST` body `{}` ke `/api/ffs-analysis/admin/nav-ingest`. **Aktual:** Mengembalikan HTTP **`400 VALIDATION_ERROR`** (`"Invalid input: expected string, received undefined"`), bukan `403`, karena validasi Zod berjalan sebelum cek peran `ADMIN`/`CONTENT_MANAGER` di `analysis-engine.ts` (mutasi tetap diblokir bila payload valid). **Perbaikan:** Pindahkan pengecekan peran ke atas di `handleAdminIngestNavDataset` sebelum `req.json()` & `safeParse`. |
| **`NEW-06`** | **Sedang** | Sinkronisasi Data Seed Live DB *(bukan bug kode)* | DB Neon Live (`raka@orcapedia.id`, `dimas@orcapedia.id`) | **Reproduksi:** Cek `/akun/langganan` & `/api/level-3/units`. **Aktual:** `raka@orcapedia.id` tercatat **`Paket Premium`** (`SUB-PREMIUM-20261221-81CFFE-DEMO · Versi v1`) dan `dimas@orcapedia.id` tercatat **`Paket Free`** (`SUB-FREE-20261222-7FA044-DEMO · Versi v1`, `plusCreditsRemaining: null`, `redeemedUnitCodes: []`). **Dampak:** Tidak sesuai tabel akun di `panduan-qa-manual.md` sehingga skenario `Plus` (`3 sesi FFS Lab/bln` & `SEED-L3-UNIT-01`) tidak dapat diuji *read-only* via `dimas`. |
| **`NEW-07`** | **Rendah** | Visual Pemutar Video | `/video/mengenal-reksa-dana` | **Reproduksi:** Buka `/video/mengenal-reksa-dana`. **Aktual:** Terdeteksi tombol `BUTTON[aria-label="Putar video demo"]` (`56×56` di `x=596, y=321`) dengan `<svg>` (`24×24` di `613, 337`) **bertumpuk** dengan `<svg>` ikon play lain (`20×20` di `616, 365`). **Bukti:** `vid_actual_detail.png`. |
| **`NEW-08`** | **Rendah** | Microcopy / Spasi | `/akun/langganan` | **Reproduksi:** Buka `/akun/langganan` (terkonfirmasi di Raka & Dimas). **Aktual:** Riwayat langganan tertulis `"Sumber: Aktivasi Akun ·Paket Free Aktif Awal"` (kurang spasi setelah karakter `·`). |

**Catatan Tambahan (Info / Kosmetik Non-Bloker):**
- `/masuk`: input `#identifier` sudah memakai `autocomplete="username"`, namun atribut `name=""` masih kosong.
- `/paket`: modal `Ringkasan pilihan` & `Pindah ke Free` belum memiliki atribut `role="dialog"` / `aria-modal="true"`.
- `/ffs-lab/explorer`: selisih minor penulisan `hal. 2` pada tab `Top holdings`/`Kinerja` vs ringkasan tab `Sumber` (`Holdings & kinerja hal. 3`).
- `Monthly FFS & DCA Radar` (`/ffs-lab/analysis`): tidak menampilkan kode `PRD-xxxx-SIM` di teks layar.

---

## (e) Keputusan Kesiapan Rilis & Rekomendasi Tindak Lanjut

| Kriteria Lulus (*Exit Criteria*) | Ambang | Capaian Live (23 Des 2026) | Status |
| :--- | :---: | :---: | :---: |
| **Bug Kritis / Tinggi Terbuka pada Kode** | `0` | **`0`** | **LULUS** |
| **Test Case Representatif Utama** | `≥ 95%` | **`21/21` (100% alur inti)** | **LULUS** |
| **Keamanan SSR & RBAC (5 rute staf + 47 API)** | `0` kebocoran SSR | **5/5 SSR bersih; 46/47 API `403` + 1 hardening `NEW-05`** | **LULUS (dengan catatan)** |
| **Checklist Kepatuhan & Keamanan 6.7** | `10/10` | **`10/10` PASS** | **LULUS** |
| **Pemeriksaan Statis (`tsc` / `lint` / schema PG)** | `0 error` | **`0 error` (`118` ESLint warning)** | **LULUS** |
| **Responsivitas Mobile `375×812`** | `0 overflow` | **6/6 rute + `/` tamu (`375/375`)** | **LULUS** |

### Keputusan Rilis
**SIAP RILIS DENGAN CATATAN (*Conditional Go — Mode Demo Edukasi / `live_like_demo`*)**.

### Prioritas Tindak Lanjut Sebelum Presentasi / Evaluasi Akhir
1. **Prioritas 1 (Cepat & berdampak visual/audit):** Perbaiki `NEW-01` (humanisasi `ORCA_RISK_SCHEME_V1` & `PRODUCT_FILTER_DEMO_V1`), `NEW-02` (hapus duplikasi tautan `Dashboard` di header `/paket`), dan `NEW-05` (cek RBAC sebelum validasi Zod pada `POST /api/ffs-analysis/admin/nav-ingest`).
2. **Prioritas 2 (Konsistensi demo QA):** Reset/re-seed status langganan live DB untuk `raka@orcapedia.id` → `Free` dan `dimas@orcapedia.id` → `Plus` (`NEW-06`) agar konsisten dengan `panduan-qa-manual.md`.
3. **Prioritas 3 (Polish UI/A11y):** Rapikan `NEW-03` (tautan `Belajar` di `/` → `/education` & *touch target* `Lihat seluruh katalog →`), `NEW-04` (`RISK_PROFILE · v1`), `NEW-07` (ikon play ganda di `/video/[slug]`), `NEW-08` (spasi `· Paket Free`), serta atribut `role="dialog"` pada modal `/paket`.
