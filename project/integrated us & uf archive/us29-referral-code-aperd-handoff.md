# US-29: User Story — Referral Code & APERD Handoff

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-29 |
| ID Product Backlog | PB-29 |
| Nama fitur | Referral Code & APERD Handoff |
| Urutan prioritas | 30 dari 30 |
| Prioritas | Must |
| Fase rekomendasi | Phase 3 — hanya setelah kesiapan sumber/mitra, persetujuan kontrak, governance, dan regulatory/commercial gate terpenuhi; DEMO/sandbox terisolasi dapat digunakan untuk demonstrasi |
| Kelompok | Mutual Fund Aggregation & Referral |
| Aktor utama | Visitor atau Registered User yang memilih APERD tujuan dari halaman detail PB-25 atau comparison PB-28 |
| Aktor pendukung | PB-24 Product Catalogue, PB-27 Availability Mapping, PB-28 Multi-APERD Comparison, PB-30 Admin/Partner Governance/RBAC/Audit, APERD mitra, layanan autentikasi dan notifikasi |
| Keputusan database | **Perlu — 4 entitas baru** untuk referral configuration, handoff session, data-forwarding authorization, dan handoff/conversion event |
| Entitas yang digunakan kembali | `mutual_fund_products` (PB-24), APERD master/partner contract & approval gate (PB-30), `product_aperd_availability` dan `product_aperd_terms_versions` (PB-27), identity/user (PB-02/platform), shared RBAC/audit (PB-30) |
| Dokumen terkait | PRD §1.5, §3.3, §5.7–§5.8, §5.10, §7.6–§7.8, §8.1–§8.2, §8.4–§8.7; BR-36–BR-48, BR-50, BR-53–BR-54; Master Product Backlog PB-29; US/UF/DT PB-27 dan PB-28; DT-24, DT-25, DT-30 |

## 2. User Story Utama

**Sebagai pengguna, saya ingin memilih APERD yang menyediakan produk reksa dana pilihan saya, melihat informasi referral atau tautan khusus yang berlaku, memahami informasi dan tujuan penerusan data serta menyetujuinya apabila persetujuan diperlukan, lalu diarahkan ke situs atau aplikasi APERD tersebut, agar saya dapat melanjutkan proses registrasi, KYC, dan transaksi secara langsung pada APERD; sebagai sistem, saya ingin mencatat aktivitas referral dan hasil konversi hanya apabila didukung mekanisme, integrasi, hak akses data, dan perjanjian mitra yang berlaku.**

Satu PB direpresentasikan oleh satu User Story utama. Variasi entry point, eligibility, mekanisme referral, authorization, tujuan redirect, kegagalan, dan conversion callback dijabarkan pada Acceptance Criteria.

## 3. Deskripsi Fitur

PB-29 mengelola tahap akhir perjalanan pra-transaksi OrcaPedia: pengguna memilih APERD yang memang menyediakan produk berdasarkan data PB-27, memeriksa informasi mitra/referral yang telah disetujui, menyelesaikan disclosure dan otorisasi penerusan data jika diperlukan, kemudian melakukan handoff ke situs atau aplikasi APERD.

PB-29 merupakan **referral and handoff orchestration layer**. PB-29 tidak menjual reksa dana, tidak membuka rekening investasi, tidak melaksanakan KYC/SID, tidak menerima dana investasi, dan tidak memproses subscription/redemption atau instruksi transaksi. Setelah redirect, registrasi, KYC, rekening investasi, pembayaran, dan transaksi menjadi tanggung jawab APERD.

Kode referral, URL, deep link, atau mekanisme tracking hanya boleh digunakan jika disediakan atau disetujui APERD/mitra dan terikat pada konfigurasi, scope, masa berlaku, environment, serta persetujuan governance yang sesuai. OrcaPedia tidak membuat kode referral sendiri lalu mengklaim kode itu valid pada APERD.

PB-29 membaca canonical `product_id` dari PB-24, availability/terms reference dari PB-27, serta APERD identity dan partner/commercial approval state dari PB-30. PB-28 dapat meneruskan pilihan comparison ke PB-29, tetapi PB-29 tetap melakukan validasi ulang pada saat handoff. Status `AVAILABLE` dari PB-27 merupakan prasyarat penting, bukan satu-satunya syarat handoff: status APERD, kontrak, referral configuration, data mode, freshness/validity, dan regulatory/commercial gate juga harus lolos.

### Prinsip penerusan data

- Default handoff hanya meneruskan konteks minimum yang diperlukan, seperti product reference, APERD reference, dan referral/correlation reference yang diizinkan.
- Data pribadi pengguna tidak diteruskan secara otomatis hanya karena pengguna menekan tombol “Lanjut ke APERD”.
- Jika data pribadi akan diteruskan, sistem harus menyajikan informasi tentang data yang dikirim, tujuan, penerima, serta dasar pemrosesan yang telah ditetapkan oleh governance/legal review. Persetujuan eksplisit diminta apabila persetujuan merupakan dasar yang digunakan atau memang diwajibkan policy.
- Otorisasi dicatat per handoff/penerima/tujuan dan versi disclosure. Penolakan atau pencabutan sebelum data dikirim harus menghentikan penerusan data tersebut.
- OrcaPedia tidak boleh meneruskan jawaban risk profiling, financial readiness, KYC/SID, nomor rekening investasi, kredensial, atau data portofolio sebagai data default referral.
- Jika tidak ada data pribadi yang diperlukan, handoff dapat dilakukan tanpa meminta persetujuan data-sharing yang tidak relevan, dengan tetap menampilkan disclosure perpindahan platform.

### Prinsip conversion tracking

Conversion tracking bersifat **opsional dan conditional**. Sistem hanya menerima event konversi apabila APERD menyediakan mekanisme dan field event yang disepakati, ada kontrak/hak akses yang mendukung, autentikasi sumber valid, serta mekanisme korelasi/idempotency. Klik keluar dari Orca bukan bukti bahwa pengguna telah mendaftar, menyelesaikan KYC, membeli produk, atau menghasilkan komisi. Tanpa integrasi dan perjanjian, status konversi harus `NOT_SUPPORTED/NOT_AVAILABLE` dan Orca tidak boleh mengklaim tracking atau pendapatan referral.

## 4. Tujuan Fitur

1. Memberikan jalur yang jelas dari detail/comparison produk menuju APERD yang benar-benar menyediakan produk tersebut.
2. Menggunakan referral code, URL, deep link, atau tracking mechanism yang berasal dari APERD/mitra dan telah disetujui.
3. Memvalidasi ulang availability produk, status partner, masa berlaku terms, referral configuration, serta gate governance sebelum handoff.
4. Menjelaskan identitas APERD, produk yang dipilih, konteks perpindahan platform, dan disclosure yang relevan sebelum redirect.
5. Menerapkan minimisasi data dan merekam otorisasi penerusan data secara spesifik jika data pribadi akan dikirim.
6. Menghasilkan tujuan redirect yang aman dari konfigurasi allowlisted, bukan dari URL bebas yang dikirim browser.
7. Mencatat lifecycle handoff dan event referral secara dapat ditelusuri tanpa menyimpan payload pribadi berlebihan.
8. Menyediakan conversion tracking hanya ketika dukungan integrasi, perjanjian, dan legal/governance gate benar-benar tersedia.
9. Memisahkan environment DEMO/sandbox dan LIVE serta mencegah penggunaan referral configuration yang salah environment.
10. Menegaskan bahwa proses registrasi, KYC, dan transaksi investasi dilaksanakan di APERD.

## 5. Ruang Lingkup Fitur

### 5.1 Termasuk (In Scope)

- Menerima entry point dari halaman detail PB-25 atau comparison PB-28.
- Menerima canonical `product_id`, `aperd_id`, `availability_mapping_id`, dan optional `terms_version_id` sebagai context; tidak mempercayai identifier dari browser sebelum validasi server-side.
- Memastikan produk masih published/visible melalui PB-24.
- Memastikan mapping pasangan produk–APERD berstatus effective `AVAILABLE`, verified, belum outdated, valid pada waktu server, dan cocok dengan environment melalui PB-27.
- Memastikan APERD aktif/visible dan partner approval/commercial/regulatory gate mengizinkan referral/handoff melalui PB-30 policy/service.
- Memilih referral configuration yang approved, active, sesuai APERD, product scope (jika ada), entry point/channel, data mode, environment, dan effective period.
- Mendukung mekanisme `PARTNER_CODE`, `PARTNER_URL`, `DEEP_LINK`, atau `TRACKED_REDIRECT` jika secara nyata disediakan dan disetujui mitra.
- Menampilkan ringkasan produk, APERD tujuan, jenis link/referral yang berlaku, disclosure perpindahan platform, dan keterangan bahwa proses selanjutnya terjadi pada APERD.
- Menampilkan tujuan penggunaan, kategori data, recipient, dan versi disclosure ketika data pribadi akan diteruskan.
- Memeriksa approved legal-basis/policy reference yang dikelola oleh PB-30; meminta tindakan persetujuan pengguna hanya bila `consent_required=true` atau policy mewajibkannya.
- Merekam keputusan `ACCEPTED`, `DECLINED`, `REVOKED`, atau `NOT_REQUIRED` untuk data-forwarding authorization per handoff sesuai konfigurasi yang disetujui.
- Meneruskan data hanya sesuai allowlisted field/category, purpose, recipient, dan authorization record yang valid.
- Mengizinkan anonymous/visitor handoff apabila tidak ada data pribadi yang diteruskan dan policy mengizinkan.
- Membuat handoff session dengan expiry, idempotency, correlation reference, dan status lifecycle.
- Membuat redirect di server dari referral configuration yang disetujui; hanya domain HTTPS atau app scheme yang masuk allowlist.
- Menggunakan one-time/short-lived redirect token atau mekanisme setara bila dibutuhkan, dengan pencegahan replay dan open redirect.
- Menangani fallback dari deep link aplikasi ke HTTPS universal link hanya jika fallback tersebut disediakan/disetujui konfigurasi mitra.
- Mencatat event domain `HANDOFF_REQUESTED`, `ELIGIBILITY_PASSED`, `DISCLOSURE_PRESENTED`, `AUTHORIZATION_RECORDED`, `REDIRECT_ISSUED`, `REDIRECT_FAILED`, dan event lain yang relevan.
- Mencatat referral click/outbound event hanya jika mekanisme pengukuran dan dasar pemrosesannya disetujui.
- Menerima conversion event dari provider melalui server-to-server integration yang terautentikasi jika tersedia; melakukan signature/authentication validation, event deduplication, correlation, dan status processing.
- Menampilkan status tracking secara akurat, termasuk `NOT_SUPPORTED`, `PENDING`, atau `REPORTED/VERIFIED` sesuai kemampuan provider; tidak menyimpulkan keberhasilan hanya dari redirect.
- Mempertahankan referensi sumber, waktu, data mode, dan correlation ID untuk audit/troubleshooting.
- Menyediakan loading, eligibility blocked, disclosure, authorization, redirect success/failure, expired, dan unavailable states.
- Memisahkan data DEMO dari LIVE dan memberikan label “SIMULASI/DEMO” yang jelas.
- Menggunakan RBAC/approval, audit sink, partner master, dan policy dari PB-30.

### 5.2 Tidak Termasuk (Out of Scope)

- Membuat atau mengubah master produk/MI; pemilik PB-24.
- Membuat atau mengubah master APERD, legal/partner approval, atau RBAC; pemilik PB-30.
- Membuat atau mengubah availability mapping, verification, minimum purchase, fee, dan terms; pemilik PB-27.
- Menampilkan perbandingan side-by-side atau menentukan APERD terbaik; pemilik PB-28.
- Menetapkan eligibility berdasarkan asumsi ketika PB-27/PB-30 tidak memberikan hasil yang valid.
- Menghasilkan referral code sendiri, menebak kode, membentuk URL berdasarkan pola yang tidak disediakan, atau menggunakan link yang belum disetujui APERD.
- Mengarahkan pengguna ke URL bebas dari query parameter/browser payload.
- Mengirim data personal tanpa basis dan policy yang valid, atau tanpa consent bila consent merupakan basis/keharusan.
- Meneruskan jawaban risk assessment, financial readiness, SID/KYC, account number, portfolio, atau credential.
- Melakukan registrasi investor, KYC, verifikasi SID, pembukaan rekening investasi, pembayaran investasi, subscription/redemption, order execution, settlement, atau custody.
- Menyatakan bahwa redirect berhasil berarti akun berhasil dibuka, KYC selesai, transaksi terjadi, atau komisi diperoleh.
- Menjalankan conversion tracking apabila partner tidak memiliki endpoint/feed/reporting yang disepakati.
- Menghitung atau mengklaim besaran komisi/referral revenue tanpa kontrak dan data resmi.
- Membuat ledger komisi, payout, settlement, atau perhitungan pendapatan mitra.
- Mengelola isi kontrak legal secara penuh atau menentukan interpretasi hukum sendiri; PB-30 dan reviewer/legal yang berwenang mengelola approval gate.
- Menyimpan raw webhook payload, API secret, private key, signed URL secret, atau kredensial mitra di plaintext.
- Menggunakan data DEMO untuk handoff ke tujuan produksi atau mengirim data pribadi nyata ke sandbox tanpa persetujuan/policy khusus.

## 6. Aktor dan Sistem yang Terlibat

| Aktor/Komponen | Tanggung Jawab |
|---|---|
| Visitor/Registered User | Memilih APERD tujuan, membaca disclosure, memberi/menolak persetujuan jika diperlukan, dan secara eksplisit melanjutkan ke APERD. |
| PB-25 Product Detail | Menyediakan canonical product context dan entry point “Lanjut ke APERD”. |
| PB-28 Multi-APERD Comparison | Meneruskan APERD yang dipilih beserta mapping/terms references; tidak membuat referral link. |
| PB-24 Catalogue Service | Memvalidasi product identity, publication status, dan environment. |
| PB-27 Availability Service | Mengembalikan effective availability, current verification/terms reference, freshness, serta eligibility input. |
| PB-30 Partner/Governance Service | Memvalidasi APERD master, status partner, kontrak/approval, regulatory-commercial gate, disclosure/data policy reference, RBAC, dan audit sink. |
| PB-29 Referral/Handoff Service | Memilih configuration, membuat handoff session, memproses authorization, membangun redirect aman, dan menangani event tracking. |
| APERD | Menyediakan kode/link/deep link, ketentuan referral, tujuan handoff, serta conversion integration/report jika disepakati. Seluruh proses investor dan transaksi berlangsung pada APERD. |
| Identity/Consent Context | Memastikan identitas pengguna bila diperlukan dan menyediakan referensi consent/policy; tidak mengirimkan kredensial ke APERD. |
| Server-to-Server Integration | Menerima callback/report terautentikasi dari APERD jika conversion tracking didukung. |

## 7. Acceptance Criteria (Given–When–Then)

### AC-01 — Entry Point dari Detail Produk

**Given** pengguna sedang membuka detail produk PB-25 yang published, **When** pengguna memilih tindakan melanjutkan ke APERD, **Then** PB-25 meneruskan canonical `product_id` dan pilihan `aperd_id` (jika sudah dipilih) ke PB-29 tanpa mengirim data personal secara otomatis.

### AC-02 — Entry Point dari Comparison

**Given** pengguna memilih satu baris APERD dari comparison PB-28, **When** pengguna menekan “Lanjut ke APERD”, **Then** PB-28 meneruskan `product_id`, `aperd_id`, `availability_mapping_id`, optional `terms_version_id`, dan correlation context yang valid kepada PB-29.

### AC-03 — Validasi Canonical Product

**Given** PB-29 menerima product reference, **When** sistem memvalidasi melalui PB-24, **Then** produk harus ada, published/visible, dan berada pada environment/data mode yang sama; identifier yang tidak valid ditolak.

### AC-04 — Validasi APERD Master

**Given** PB-29 menerima APERD reference, **When** sistem memeriksa PB-30, **Then** APERD harus merupakan entitas master yang valid, visible, dan tidak berstatus suspended/archived/blocked untuk fungsi terkait.

### AC-05 — Availability Harus Available

**Given** pasangan produk–APERD memiliki mapping PB-27, **When** eligibility diperiksa, **Then** status efektif harus `AVAILABLE`, evidence/verification masih valid, serta `valid_until` dan freshness policy belum terlampaui.

### AC-06 — Status Selain Available Memblokir Handoff

**Given** mapping berstatus `NOT_AVAILABLE`, `PENDING_VERIFICATION`, atau `OUTDATED_NEEDS_UPDATE`, **When** pengguna mencoba melanjutkan, **Then** PB-29 tidak menerbitkan redirect dan menampilkan reason yang sesuai tanpa menyamakan status-status tersebut.

### AC-07 — Mapping Tidak Ada

**Given** PB-27 tidak mempunyai mapping untuk pasangan product–APERD, **When** PB-29 memeriksa eligibility, **Then** sistem mengembalikan `NO_VERIFIED_MAPPING`/reason setara dan tidak menyimpulkan status `NOT_AVAILABLE` atau `AVAILABLE`.

### AC-08 — Partner/Commercial Gate

**Given** APERD master valid tetapi partner contract, approval, atau regulatory-commercial gate belum approved/aktif, **When** handoff eligibility diminta, **Then** tindakan handoff diblokir. PB-29 harus menggunakan keputusan/policy reference dari PB-30, bukan menetapkan legal status sendiri.

### AC-09 — Referral Configuration Harus Disetujui

**Given** APERD menyediakan beberapa konfigurasi referral, **When** PB-29 mencari konfigurasi yang berlaku, **Then** hanya konfigurasi berstatus approved, aktif, sesuai partner, product scope, channel, environment, data mode, dan effective period yang dapat dipakai.

### AC-10 — Tidak Mengarang Referral Code atau Link

**Given** tidak ada referral configuration yang disetujui atau APERD hanya memberikan informasi umum tanpa referral mechanism, **When** pengguna meminta handoff, **Then** sistem tidak membuat kode/link sendiri dan tidak menampilkan klaim referral; tindakan hanya dapat memakai direct destination lain jika secara terpisah disediakan dan disetujui.

### AC-11 — Jenis Mekanisme Sesuai Sumber Mitra

**Given** konfigurasi menyatakan `PARTNER_CODE`, `PARTNER_URL`, `DEEP_LINK`, atau `TRACKED_REDIRECT`, **When** redirect diproses, **Then** sistem hanya menggunakan mekanisme dan placeholder yang tercantum pada konfigurasi approved tersebut.

### AC-12 — Ringkasan dan Disclosure Sebelum Redirect

**Given** eligibility dan konfigurasi lolos, **When** pengguna masuk ke tahap konfirmasi, **Then** sistem menampilkan produk, APERD tujuan, disclosure perpindahan platform, dan informasi referral yang relevan sebelum redirect.

### AC-13 — Tidak Ada Auto Redirect

**Given** halaman konfirmasi handoff telah tampil, **When** halaman dimuat tanpa aksi pengguna, **Then** sistem tidak langsung mengalihkan pengguna. Redirect hanya dibuat setelah tindakan eksplisit “Lanjut ke APERD”.

### AC-14 — Transparansi Registrasi, KYC, dan Transaksi

**Given** pengguna akan diarahkan ke APERD, **When** disclosure ditampilkan, **Then** pengguna diberi tahu bahwa registrasi, KYC/SID, rekening investasi, pembayaran pembelian reksa dana, dan transaksi dilakukan di platform APERD.

### AC-15 — Data Minimization sebagai Default

**Given** handoff hanya membutuhkan product reference, APERD reference, dan referral/correlation reference, **When** context disusun, **Then** hanya identifier dan metadata minimum yang diizinkan dikirim; data personal, risk answer, readiness, KYC/SID, rekening, credential, dan portfolio tidak ikut dikirim.

### AC-16 — Disclosure Data Sharing

**Given** suatu konfigurasi meminta penerusan data pribadi, **When** pengguna akan melanjutkan, **Then** sistem menampilkan recipient, purpose, kategori data, dasar pemrosesan yang disetujui, dan disclosure/notice version sebelum data dikirim.

### AC-17 — Consent Diminta Hanya Jika Diperlukan

**Given** policy/legal-basis reference menyatakan persetujuan eksplisit diperlukan, **When** pengguna mencapai tahap authorization, **Then** sistem meminta affirmative action yang jelas dan tidak menganggap checkbox tercentang secara default sebagai persetujuan.

### AC-18 — Legal Basis Non-Consent yang Disetujui

**Given** PB-30 menyediakan basis pemrosesan approved yang tidak mensyaratkan consent untuk alur tersebut, **When** data-forwarding authorization diproses, **Then** sistem mencatat basis/policy reference dan disclosure yang diperlukan tanpa memaksa atau merekayasa consent sebagai dasar yang berbeda.

### AC-19 — Penolakan Otorisasi Menghentikan Data Forwarding

**Given** persetujuan diperlukan dan pengguna memilih menolak, **When** sistem memproses keputusan, **Then** data pribadi tidak diteruskan dan handoff hanya boleh dilanjutkan apabila ada jalur tanpa data pribadi yang sah dan masih sesuai policy; jika tidak, session diblokir.

### AC-20 — Data Scope Harus Allowlisted

**Given** konfigurasi mengizinkan kategori data tertentu, **When** payload disusun, **Then** sistem hanya dapat mengirim kategori/field yang terdapat pada allowlist versi policy dan kontrak, bukan seluruh profil pengguna.

### AC-21 — Authorization Terikat ke Recipient dan Purpose

**Given** pengguna menyetujui data sharing untuk satu APERD dan tujuan tertentu, **When** authorization disimpan, **Then** catatan terikat pada handoff session, APERD recipient, purpose, data categories, policy version, disclosure version, dan waktu keputusan; tidak dapat digunakan ulang untuk APERD/tujuan lain.

### AC-22 — Pencabutan Sebelum Data Dikirim

**Given** authorization masih berlaku tetapi pengguna menarik persetujuan sebelum payload dikirim, **When** PB-29 memproses pencabutan, **Then** data forwarding dibatalkan dan session tidak boleh melanjutkan payload tersebut.

### AC-23 — Anonymous Handoff Tanpa Data Personal

**Given** visitor tidak login dan link mitra tidak memerlukan data pribadi, **When** seluruh eligibility dan configuration check lolos, **Then** sistem dapat membuat handoff anonim sesuai policy tanpa meminta login atau consent yang tidak relevan.

### AC-24 — Handoff Session Persisten

**Given** eligibility lolos dan pengguna memulai handoff, **When** session dibuat, **Then** sistem menyimpan session reference, product/APERD/mapping/terms/config references, entry point, environment/data mode, state, idempotency/correlation key, dan expiry.

### AC-25 — Idempotency Pembuatan Session

**Given** request pembuatan handoff dikirim ulang dengan idempotency key yang sama dalam scope yang sama, **When** server memproses request, **Then** sistem mengembalikan session yang sama atau hasil yang ekuivalen dan tidak membuat redirect/referral event ganda.

### AC-26 — Redirect Destination Berasal dari Server Configuration

**Given** handoff session berstatus READY, **When** redirect disusun, **Then** target dibuat dari approved configuration yang disimpan/dirujuk server dan bukan dari URL bebas yang dikirim client.

### AC-27 — Host dan Scheme Allowlist

**Given** configuration memiliki destination host/app scheme, **When** redirect URL dibuat, **Then** host harus cocok dengan allowlist dan web URL menggunakan HTTPS; app scheme hanya boleh digunakan jika secara eksplisit disetujui dengan fallback yang valid bila tersedia.

### AC-28 — Open Redirect Dicegah

**Given** browser mengirim parameter return URL, `next`, `redirect_uri`, atau host yang tidak terdaftar, **When** PB-29 memproses redirect, **Then** nilai tersebut diabaikan/ditolak dan tidak dapat mengubah tujuan yang telah disetujui.

### AC-29 — One-Time atau Short-Lived Redirect Reference

**Given** redirect membutuhkan nonce/token, **When** token diterbitkan, **Then** token bersifat opaque, memiliki expiry singkat, disimpan dalam bentuk hash/reference aman bila perlu, serta tidak dapat dipakai ulang setelah consumed/expired.

### AC-30 — Handoff State Tidak Sama dengan Conversion

**Given** pengguna berhasil diarahkan ke situs/aplikasi APERD, **When** PB-29 mencatat `REDIRECT_ISSUED` atau outbound click, **Then** status tersebut tidak boleh ditampilkan sebagai registrasi berhasil, KYC selesai, transaksi berhasil, atau conversion.

### AC-31 — Referral Click Tracking Conditional

**Given** partner contract dan privacy/governance policy mengizinkan click tracking serta mekanisme tersedia, **When** redirect/click event terjadi, **Then** sistem dapat mencatat event minimum yang disetujui; jika tidak, tracking dinonaktifkan dan tidak diklaim.

### AC-32 — Conversion Tracking Conditional

**Given** APERD menyediakan server-to-server callback/report yang diatur kontrak dan approved gate, **When** conversion event diterima, **Then** PB-29 memproses event sesuai field/type yang diizinkan dan menghubungkannya dengan referral/handoff reference yang valid.

### AC-33 — Callback Harus Terautentikasi

**Given** provider mengirim conversion event, **When** endpoint menerima event, **Then** signature/token/mTLS atau mekanisme autentikasi yang ditetapkan integrasi harus diverifikasi sebelum event diproses.

### AC-34 — Callback Idempotent dan Anti-Replay

**Given** provider mengirim event ID yang sama lebih dari sekali atau event lama di-replay, **When** PB-29 memproses event, **Then** sistem tidak membuat conversion record/event sukses ganda dan menandai duplikasi/replay sesuai policy.

### AC-35 — Callback Tidak Boleh Berasal dari Browser

**Given** client/browser mengirim parameter `conversion=success` atau status setara, **When** PB-29 memproses request, **Then** parameter client tidak dianggap sebagai bukti conversion dan tidak dapat mengubah status tracking.

### AC-36 — Payload Provider Tidak Disimpan Mentah

**Given** callback/provider report memuat payload tambahan, **When** event diproses, **Then** sistem menyimpan field allowlisted, event identifier, correlation reference, timestamp, dan payload hash bila diperlukan; raw payload/credential/PII yang tidak diperlukan tidak disimpan.

### AC-37 — Conversion Tidak Didukung

**Given** APERD tidak menyediakan integrasi, report, atau hak akses conversion data, **When** pengguna melihat status tracking, **Then** sistem menampilkan `NOT_SUPPORTED`/keterangan setara dan tidak mengklaim dapat mengetahui hasil pendaftaran atau transaksi.

### AC-38 — Tidak Mengklaim Komisi

**Given** tidak terdapat kontrak dan mekanisme fee yang valid, **When** sistem menampilkan informasi referral, **Then** sistem tidak menyatakan klik menghasilkan komisi, komisi telah diperoleh, atau nilai pendapatan tertentu.

### AC-39 — Demo/LIVE Isolation

**Given** konfigurasi handoff berstatus DEMO, **When** request terjadi dari environment LIVE atau tujuan produksi, **Then** konfigurasi ditolak; data mode dan environment harus cocok pada seluruh context.

### AC-40 — DEMO Label dan Sandbox Destination

**Given** handoff dijalankan pada environment DEMO, **When** user mengakses informasi referral atau redirect, **Then** UI menampilkan label “SIMULASI/DEMO” dan hanya boleh redirect ke sandbox destination approved; jika tidak tersedia, redirect dinonaktifkan.

### AC-41 — Configuration Expired atau Suspended

**Given** referral configuration atau partner approval sudah expired/suspended/revoked, **When** handoff dimulai atau redirect akan diterbitkan, **Then** PB-29 memblokir proses walaupun session lama pernah READY.

### AC-42 — Availability/Terms Direvalidasi saat Redirect

**Given** pengguna telah berada pada halaman konfirmasi tetapi mapping/terms berubah atau expired, **When** pengguna menekan “Lanjut ke APERD”, **Then** PB-29 melakukan revalidation dan membatalkan handoff jika eligibility tidak lagi valid.

### AC-43 — Tidak Ada Proses Investasi di Orca

**Given** redirect telah terjadi, **When** pengguna melanjutkan proses di APERD, **Then** Orca tidak meminta KYC/SID, rekening investasi, pembayaran pembelian reksa dana, atau instruksi transaksi melalui PB-29.

### AC-44 — Audit dan Traceability

**Given** handoff, authorization, configuration, atau conversion event mengalami perubahan status, **When** tindakan selesai, **Then** sistem menyimpan domain event/correlation reference yang cukup dan mengirim audit metadata ke PB-30 sesuai retention/access policy.

### AC-45 — Partial Failure dan Retry Aman

**Given** service PB-27/PB-30/APerD integration mengalami timeout atau gangguan, **When** handoff diproses, **Then** sistem tidak mengasumsikan eligibility/authorization sukses, tidak membuat redirect yang tidak tervalidasi, dan hanya mengizinkan retry dengan idempotency/correlation yang aman.

### AC-46 — Data Retention dan Minimization

**Given** handoff, authorization, dan event tracking tersimpan, **When** retention policy diterapkan, **Then** sistem hanya mempertahankan metadata minimum sesuai purpose/contract/legal retention PB-30 dan tidak menyimpan PII/provider payload lebih lama dari kebutuhan yang disetujui.

## 8. Business Rules Khusus PB-29

| Kode | Business Rule |
|---|---|
| BR-29-01 | Handoff harus dimulai dari canonical `product_id` PB-24 dan APERD master PB-30 yang valid. |
| BR-29-02 | Handoff aktual mensyaratkan effective availability `AVAILABLE` dari PB-27; status lain atau mapping yang tidak ada tidak memenuhi eligibility. |
| BR-29-03 | APERD harus aktif/visible dan lolos partner/contract/commercial-regulatory gate yang disediakan PB-30. PB-29 tidak melakukan interpretasi hukum sendiri. |
| BR-29-04 | Referral code/URL/deep link/tracking hanya boleh memakai konfigurasi yang disediakan/disetujui APERD/mitra dan approved melalui governance. |
| BR-29-05 | Link tujuan dibentuk server-side dari configuration allowlist; browser tidak boleh menentukan arbitrary redirect target. |
| BR-29-06 | Pengguna harus melakukan tindakan eksplisit sebelum redirect; page load tidak boleh menyebabkan auto-forward. |
| BR-29-07 | Data yang diteruskan dibatasi pada minimum yang diperlukan, purpose-bound, recipient-bound, dan allowlisted. |
| BR-29-08 | Data pribadi hanya diteruskan bila ada basis pemrosesan yang disetujui; consent diminta jika consent merupakan basis atau diwajibkan policy. |
| BR-29-09 | Penolakan/pencabutan authorization sebelum pengiriman menghentikan data forwarding terkait. |
| BR-29-10 | Jawaban profil risiko, readiness, KYC/SID, nomor rekening, credential, dan portfolio tidak menjadi data referral default dan dilarang dikirim pada baseline. |
| BR-29-11 | Registrasi, KYC, rekening investasi, pembayaran dan transaksi reksa dana berlangsung di APERD, bukan OrcaPedia. |
| BR-29-12 | Redirect/click event bukan bukti conversion. Conversion hanya berasal dari provider report/callback terautentikasi jika didukung kontrak dan integrasi. |
| BR-29-13 | Orca tidak mengklaim conversion tracking atau referral commission jika mekanisme, akses data, dan perjanjian belum tersedia. |
| BR-29-14 | Handoff events/callback diproses idempotent, correlated, anti-replay, dan menyimpan payload minimum. |
| BR-29-15 | DEMO dan LIVE diisolasi; referral configuration tidak dapat dipakai lintas data mode/environment. |
| BR-29-16 | Semua konfigurasi referral yang dapat digunakan harus approved, active, dalam effective period, dan tidak suspended/revoked. |
| BR-29-17 | Sponsorship/komisi tidak boleh mengubah secara tersembunyi objektivitas comparison PB-28 atau status availability PB-27. |
| BR-29-18 | Referral/aggregation yang termasuk kegiatan berizin tidak boleh dioperasikan komersial sebelum persyaratan yang berlaku dipenuhi sebagaimana gate PB-30/PRD BR-54. |

## 9. Data dan Output Fitur

### 9.1 Input dari Domain Lain

| Data | Owner | Penggunaan PB-29 |
|---|---|---|
| Canonical `product_id`, product status, product name | PB-24 | Validasi produk dan display context. |
| `aperd_id`, partner name/status | PB-30 | Validasi recipient dan disclosure. |
| Availability mapping ID/effective status/verification/validity | PB-27 | Eligibility utama; wajib `AVAILABLE` dan masih valid. |
| Terms version reference (optional) | PB-27 | Menjaga context ketentuan yang dilihat pengguna; bukan sumber referral code. |
| Partner agreement/approval/commercial gate reference | PB-30 | Memastikan penggunaan referral/handoff diperbolehkan dalam ruang lingkup yang disetujui. |
| Approved data policy/legal basis/disclosure version | PB-30 | Mengatur apakah dan bagaimana data dapat diteruskan. |
| Approved referral mechanism/partner reference | APERD/PB-30 governance | Digunakan untuk konfigurasi PB-29. |
| User identity (optional) | PB-02/platform | Hanya bila diperlukan dan diizinkan untuk tujuan yang dinyatakan. |

### 9.2 Output

- Handoff eligibility state dan reason code.
- Ringkasan APERD, produk, referral mechanism, disclosure, serta data-sharing requirement.
- Handoff session reference, lifecycle status, expiry, correlation reference.
- Data-forwarding authorization status dan versi policy/disclosure.
- Server-generated redirect instruction/URL reference yang aman.
- Handoff/referral event status.
- Conversion tracking status/event hanya jika provider integration tersedia dan tervalidasi.
- `NOT_SUPPORTED` state jika tracking tidak didukung; bukan error yang boleh disamarkan sebagai conversion success.

## 10. Catatan Open Decisions untuk Product Owner / PB-30

1. Canonical APERD partner/contract record dan bentuk approval/commercial-regulatory gate yang disediakan PB-30.
2. Daftar provider-approved referral mechanism, product scope, entry point, channel, domain, deep link, dan fallback per APERD.
3. Apakah kode/link referral dapat berlaku global per APERD atau harus spesifik per produk/kampanye.
4. Field/data categories yang benar-benar dibutuhkan tiap APERD dan dasar pemrosesan yang disetujui.
5. Versi privacy notice/disclosure dan kapan persetujuan eksplisit dibutuhkan.
6. Apakah ada callback/report conversion, event vocabulary yang boleh diterima, SLA, signature/auth scheme, dan retention.
7. Apakah click tracking diizinkan, dan apakah event attribution diperlakukan sebagai data pribadi dalam konteks implementasi.
8. Ketentuan pengalihan ke app deep link dan fallback web untuk tiap provider.
9. Kebijakan handoff untuk visitor anonim vs registered user.
10. Syarat commercial launch sesuai izin, kontrak, dan compliance review. Tanpa keputusan ini, Phase 3 live handoff tetap feature-gated.

## 11. Definition of Done

- Seluruh Acceptance Criteria telah dipetakan ke skenario pengujian.
- Tidak ada redirect tanpa product/APerD/mapping/configuration/policy validation.
- Link hanya menuju domain/app scheme allowlisted dari konfigurasi approved.
- Data pribadi tidak diteruskan tanpa basis/authorization yang berlaku.
- Penolakan/pencabutan sebelum transmission menghentikan data forwarding.
- Event callback diuji dengan valid signature, invalid signature, duplicate, replay, out-of-order, dan unmapped session.
- Conversion tracking disabled dan UI menyatakan `NOT_SUPPORTED` bila integrasi belum tersedia.
- Demo/live isolation lulus uji.
- Seluruh transaksi KYC dan investasi tetap di APERD.
- Audit dan event metadata dapat ditelusuri tanpa menyimpan data sensitif yang tidak diperlukan.
