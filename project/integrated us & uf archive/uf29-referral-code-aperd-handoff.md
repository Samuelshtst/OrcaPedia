# UF-29: User Flow — Referral Code & APERD Handoff

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-29 |
| ID Product Backlog | PB-29 |
| Nama fitur | Referral Code & APERD Handoff |
| Urutan prioritas | 30 dari 30 |
| Aktor utama | Visitor/Registered User |
| Aktor pendukung | PB-25 Product Detail, PB-28 Comparison, PB-24 Catalogue, PB-27 Availability, PB-30 Partner/Governance/RBAC/Audit, APERD partner, consent/policy service, provider callback integration |
| Trigger utama | Pengguna memilih “Lanjut ke APERD” dari product detail atau comparison; APERD mengirim conversion event jika integrasi didukung |
| Output utama | Handoff eligibility, authorization/disclosure state, handoff session, safe redirect, referral event dan conditional conversion status |
| Dokumen terkait | US-29, DT-29, PRD §5.7–§5.8, §7.6–§7.8; BR-36–BR-48, BR-54; PB-24, PB-27, PB-28, PB-30 |

## 2. Tujuan dan Batas Proses

User Flow ini menjelaskan transisi dari produk/APERD yang dipilih sampai pengguna diarahkan ke platform APERD. PB-29 mengelola eligibility revalidation, referral configuration, disclosure, data-forwarding authorization, handoff session, URL/deep-link resolution, dan conversion event bila tersedia.

PB-29 bukan sistem transaksi reksa dana. Handoff selesai pada penerbitan/pemakaian redirect ke APERD; hal ini tidak berarti registrasi, KYC, pembukaan rekening, pembayaran, atau transaksi investasi berhasil.

Konfigurasi referral harus berasal dari APERD/mitra dan sudah disetujui. Jika konfigurasi, kontrak/approval gate, atau regulatory-commercial gate tidak tersedia, sistem memblokir live handoff. PB-29 tidak boleh mengganti ketidaktersediaan informasi dengan asumsi atau referral link buatan sendiri.

Data pribadi tidak diteruskan sebagai default. Jika data-sharing diperlukan, sistem memeriksa approved purpose/legal basis, field allowlist, recipient, dan consent requirement. Persetujuan hanya diminta ketika memang menjadi dasar pemrosesan atau diwajibkan policy.

## 3. Aktor dan Tanggung Jawab

| Aktor/Komponen | Tanggung Jawab |
|---|---|
| Visitor/Registered User | Memilih APERD, membaca disclosure, membuat keputusan authorization bila diperlukan, dan menekan tindakan redirect secara eksplisit. |
| PB-25 Product Detail | Mengirim canonical product context dari halaman detail. |
| PB-28 Comparison | Mengirim selected APERD beserta mapping/terms reference yang dipilih. |
| PB-24 Catalogue Service | Memastikan canonical product dan publikasinya valid. |
| PB-27 Availability Service | Memastikan pasangan product–APERD effective status Available, verification, terms, dan freshness. |
| PB-30 Partner/Governance Service | Menyediakan master APERD, partner/contract approval, commercial-regulatory gate, disclosure/data policy, RBAC, dan audit sink. |
| PB-29 Referral/Handoff Service | Memilih konfigurasi approved, mengelola handoff/authorization, menerbitkan redirect, dan memproses event. |
| APERD | Menyediakan referral code/link/deep link resmi dan, jika disepakati, callback/report conversion. |
| Conversion Integration | Memverifikasi callback/report server-to-server; bukan event yang dikirim browser. |

## 4. Preconditions

1. Canonical `product_id` tersedia dari PB-24 dan produk masih published/visible.
2. `aperd_id` tersedia dari APERD master PB-30 dan partner state valid.
3. PB-27 menyediakan mapping untuk pasangan product–APERD dengan effective status `AVAILABLE`, source/verification yang valid, dan freshness/validity yang belum expired.
4. `terms_version_id` (jika diteruskan dari PB-28) masih merupakan published/effective version pada environment yang sama.
5. PB-30 menyediakan partner/contract approval dan regulatory-commercial gate yang mengizinkan aktivitas handoff/referral pada scope terkait.
6. Tersedia referral configuration yang disediakan/disetujui APERD, approved oleh governance, active, dan sesuai produk/APERD/channel/environment/data mode.
7. Destination host/app scheme telah melewati allowlist dan redirect policy.
8. Disclosure, data policy, legal basis code/reference, notice version, dan field allowlist tersedia jika data forwarding direncanakan.
9. Jika conversion tracking diaktifkan, terdapat provider integration contract, authentication scheme, event mapping, callback endpoint, dan retention policy yang disetujui.
10. Environment/data mode ditetapkan server-side; client tidak dapat mengubah DEMO menjadi LIVE atau sebaliknya.
11. Shared identity/authentication tersedia bila flow membutuhkan user account; handoff anonim hanya diperbolehkan jika tidak ada data personal yang dikirim dan policy mengizinkan.

## 5. Trigger

- Pengguna menekan “Lanjut ke APERD” dari halaman detail PB-25.
- Pengguna menekan “Lanjut ke APERD” dari pilihan APERD di PB-28.
- Pengguna membuka ulang halaman konfirmasi handoff dari session yang belum expired.
- Pengguna menerima disclosure dan memberikan/menolak authorization bila diperlukan.
- Server menerbitkan redirect reference dan mencatat outbound event.
- APERD mengirim conversion callback/report melalui server-to-server integration yang disetujui.
- Scheduler/worker menandai session/authorization/configuration yang telah expired/revoked.

## 6. Main Flow

### MF-01 — Pengguna Memulai Handoff dari Detail Produk atau Comparison

1. Pengguna membuka detail produk pada PB-25 atau comparison APERD pada PB-28.
2. Pengguna memilih satu APERD tertentu dan menekan tindakan “Lanjut ke APERD”.
3. PB-25/PB-28 mengirim canonical `product_id`, `aperd_id`, optional `availability_mapping_id`, optional `terms_version_id`, source entry point, idempotency key, dan correlation context kepada PB-29.
4. PB-29 menerima request dan mengambil trusted environment/data mode dari server context, bukan dari field bebas browser.
5. PB-29 membuat request context sementara dan melakukan validasi awal format/authorization caller.
6. PB-29 mengembalikan loading/pending response sampai revalidation selesai.
7. Flow berlanjut ke MF-02.

### MF-02 — PB-29 Memeriksa Eligibility dan Referral Configuration

1. PB-29 meminta PB-24 memvalidasi canonical `product_id`, product publication status, dan environment.
2. PB-29 meminta PB-30 memvalidasi `aperd_id`, partner visibility/status, contract/approval state, serta regulatory-commercial gate untuk scope handoff.
3. PB-29 meminta PB-27 memeriksa mapping pasangan product–APERD dan effective status saat ini.
4. PB-27 mengembalikan status, mapping reference, current verification/source state, validity/freshness, dan current terms version yang masih efektif.
5. PB-29 memastikan status efektif `AVAILABLE`; mapping harus product/APerD/environment/data mode match dan belum expired/revoked.
6. PB-29 meminta konfigurasi referral aktif yang sesuai APERD, product scope, entry point/channel, environment, data mode, dan effective period.
7. PB-29 memvalidasi konfigurasi approved, destination allowlist, mechanism type, dan provider/contract reference.
8. Jika salah satu gate gagal, PB-29 mengembalikan blocked state + reason code dan tidak membuat redirect.
9. Jika semua gate lolos, PB-29 membuat/menemukan idempotent handoff session berstatus `INITIATED`/`AWAITING_AUTHORIZATION` sesuai policy.
10. Flow berlanjut ke MF-03.

### MF-03 — Disclosure dan Data-Forwarding Authorization

1. PB-29 menyiapkan ringkasan produk, APERD, referral mechanism, disclosure perpindahan platform, dan status tujuan redirect.
2. PB-29 meminta policy service PB-30 menentukan apakah data pribadi diperlukan, tujuan/purpose yang disetujui, kategori field yang diizinkan, legal basis reference, dan apakah consent eksplisit wajib.
3. Jika tidak ada data pribadi yang dikirim, PB-29 menyatakan data-sharing authorization `NOT_REQUIRED` dan tetap menampilkan disclosure perpindahan platform.
4. Jika data pribadi diperlukan, PB-29 menampilkan recipient APERD, purpose, field/data category, notice version, legal-basis context, dan informasi relevan kepada pengguna.
5. Jika policy menyatakan consent diperlukan, UI menampilkan pilihan setuju/tolak tanpa preselection.
6. Jika pengguna setuju, PB-29 menyimpan `ACCEPTED` authorization terikat ke handoff session, recipient, purpose, field scope, dan versi disclosure.
7. Jika policy menggunakan basis non-consent yang telah disetujui PB-30, PB-29 merekam basis/policy reference dan disclosure state sesuai policy tanpa merekayasa consent.
8. Jika user menolak atau authorization tidak memenuhi persyaratan, PB-29 menghentikan data forwarding; session hanya dapat lanjut melalui mode tanpa data pribadi jika policy mengizinkan.
9. PB-29 membentuk payload minimum dari field allowlist. Payload tidak boleh mencakup risk answers, readiness, SID/KYC, rekening, credential, atau portfolio.
10. PB-29 mengubah status session ke `READY` bila syarat redirect sudah terpenuhi.
11. Flow berlanjut ke MF-04.

### MF-04 — Server Menerbitkan Redirect dan Pengguna Berpindah ke APERD

1. Pengguna membaca ringkasan dan disclosure akhir, kemudian menekan “Lanjut ke APERD”.
2. PB-29 melakukan revalidation terakhir terhadap product, APERD, mapping/availability, terms, referral configuration, partner gate, authorization, serta expiry.
3. Jika hasil tidak lagi valid, session diubah menjadi `BLOCKED/EXPIRED` dan redirect tidak diterbitkan.
4. Jika valid, server membentuk target URI dari approved configuration dan field allowlist; browser tidak mengirim target URL bebas.
5. Server memeriksa scheme, host, path template, parameter, dan fallback deep link sesuai allowlist.
6. Jika mekanisme membutuhkan nonce/token, server membuat token opaque/short-lived dan menyimpan hash/reference yang diperlukan untuk one-time use.
7. PB-29 mencatat `REDIRECT_ISSUED` dan mengirim event metadata ke PB-30 audit/analytics sink sesuai policy.
8. Server mengirim redirect/launch instruction kepada browser atau device.
9. Jika deep link tidak tersedia di perangkat, fallback HTTPS hanya digunakan jika disediakan dalam approved configuration; selain itu user melihat error yang aman.
10. Pengguna berpindah ke situs/aplikasi APERD.
11. UI Orca menjelaskan bahwa proses registrasi, KYC, rekening investasi, pembayaran, dan transaksi terjadi pada APERD.
12. Session handoff berakhir pada status redirect; status tersebut tidak berarti conversion telah terjadi.

### MF-05 — PB-29 Menerima Conversion Event (Jika Didukung)

1. APERD mengirim conversion callback/report melalui server-to-server integration yang disetujui.
2. PB-29 menerima event pada endpoint provider-specific dan mengidentifikasi partner, provider event ID, correlation/referral reference, serta received timestamp.
3. PB-29 memeriksa integrasi masih active, signature/token/mTLS valid, event type termasuk allowlist kontrak, dan payload sesuai schema.
4. PB-29 mengecek provider event ID/idempotency key untuk mencegah duplicate/replay.
5. PB-29 mencocokkan event dengan referral configuration dan handoff session yang valid; event yang tidak dapat dikorelasikan tidak boleh menjadi conversion verified.
6. PB-29 memeriksa event timestamp, environment/data mode, serta status contract/configuration pada waktu event.
7. PB-29 menyimpan event minimal dan hash payload; raw payload, credential, dan PII yang tidak diperlukan tidak disimpan.
8. Jika lolos, event ditandai `VERIFIED/ACCEPTED` sesuai event schema; jika gagal, `REJECTED` dengan reason code.
9. Event metadata dikirim ke audit/analytics sink PB-30 sesuai kontrak dan retention policy.
10. Status yang ditampilkan kepada pengguna/operasional mencerminkan hanya informasi yang benar-benar dilaporkan partner. PB-29 tidak menyimpulkan transaksi atau komisi dari click event.

### MF-06 — Session Expiration, Cancellation, atau Revocation

1. Session berada pada `INITIATED`, `AWAITING_AUTHORIZATION`, atau `READY` tetapi belum redirect.
2. User membatalkan flow, expiry tercapai, partner/configuration disuspend, mapping menjadi outdated, atau authorization dicabut sebelum data dikirim.
3. PB-29 memeriksa status server-side dan menetapkan `CANCELED`, `EXPIRED`, atau `BLOCKED` beserta reason code.
4. Redirect token/nonce yang belum digunakan menjadi tidak valid.
5. Data forwarding yang belum dilakukan dibatalkan.
6. PB-29 menambahkan event lifecycle append-only dan mengirim metadata audit ke PB-30.
7. Pengguna dapat memulai handoff baru setelah eligibility/approval kembali valid.

## 7. Alternative Flow

### AF-01 — Entry Point dari Product Detail
1. Pengguna membuka PB-25.
2. Pengguna memilih APERD dari daftar availability yang valid.
3. PB-25 meneruskan product dan APERD context ke PB-29.
4. Lanjut ke MF-01 langkah 4.

### AF-02 — Entry Point dari Multi-APERD Comparison
1. Pengguna memilih satu provider row pada PB-28.
2. PB-28 meneruskan mapping/terms references yang dipilih.
3. PB-29 memvalidasi ulang references; data presentation PB-28 tidak dianggap sebagai bukti eligibility yang final.
4. Lanjut ke MF-01 langkah 4.

### AF-03 — Anonymous Handoff Tanpa Data Pribadi
1. Pengguna adalah visitor dan belum login.
2. Handoff configuration hanya membutuhkan product/APerD/referral context.
3. PB-30 policy menyatakan tidak ada data pribadi yang perlu diteruskan.
4. PB-29 menandai authorization `NOT_REQUIRED`.
5. Proses berlanjut ke MF-04.

### AF-04 — Registered User, tetapi Identitas Tidak Diperlukan
1. Pengguna login.
2. Referral configuration tidak meminta data identitas.
3. PB-29 tidak menambahkan user identity ke payload hanya karena tersedia.
4. Handoff menggunakan context minimum dan lanjut ke MF-04.

### AF-05 — Consent Eksplisit Diperlukan dan Disetujui
1. Policy PB-30 menyatakan consent eksplisit diperlukan untuk data categories tertentu.
2. Pengguna membaca disclosure dan memilih setuju secara aktif.
3. PB-29 menyimpan authorization `ACCEPTED` beserta notice/policy version.
4. Payload allowlisted dapat disiapkan; lanjut ke MF-04.

### AF-06 — Basis Pemrosesan Approved Tidak Memerlukan Consent
1. PB-30 mengembalikan legal-basis policy yang disetujui dan `consent_required=false`.
2. PB-29 menampilkan notice/disclosure yang diwajibkan.
3. PB-29 merekam basis/policy reference serta authorization `NOT_REQUIRED` untuk consent.
4. Handoff berlanjut hanya untuk data yang memang diizinkan policy.

### AF-07 — Pengguna Menolak Consent, Handoff Tanpa Data Pribadi Diperbolehkan
1. Pengguna menolak penerusan data pribadi.
2. PB-29 memastikan tersedia approved no-personal-data redirect mode.
3. PB-29 menghapus seluruh field personal dari payload dan mencatat keputusan.
4. Pengguna dapat tetap melanjutkan menggunakan context produk/APERD minimum.

### AF-08 — Partner Menyediakan Direct URL Tanpa Referral Code
1. Configuration approved memiliki mechanism `PARTNER_URL`.
2. Tidak ada referral code yang berlaku.
3. PB-29 memakai direct URL yang disetujui dan tidak memberi label referral/affiliate.
4. Lanjut ke MF-04.

### AF-09 — Partner Menyediakan Deep Link dengan HTTPS Fallback
1. Configuration approved memuat app deep link dan universal/HTTPS fallback.
2. PB-29 membuat URI sesuai channel perangkat.
3. Jika OS tidak membuka app scheme, approved fallback HTTPS digunakan.
4. Jika fallback tidak valid, redirect diblokir dan error aman ditampilkan.

### AF-10 — Konfigurasi Bersifat Product-Specific
1. APERD memiliki beberapa konfigurasi referral.
2. PB-29 mencocokkan product scope dan effective period.
3. Hanya konfigurasi yang cocok yang dipilih; tidak ada fallback ke kode produk lain.
4. Lanjut ke MF-03.

### AF-11 — Beberapa Konfigurasi Approved untuk Satu APERD
1. Resolver menemukan lebih dari satu konfigurasi yang valid.
2. Sistem menerapkan selection rule yang disetujui (scope, channel, campaign, priority/explicit mapping).
3. Jika pemilihan tetap ambigu, sistem memblokir redirect dan meminta konfigurasi diselesaikan admin; tidak memilih secara acak.

### AF-12 — Existing Session dan Retry dengan Idempotency Key Sama
1. Client mengirim ulang request karena timeout jaringan.
2. PB-29 menemukan session dengan idempotency key, user/anonymous context, dan selection scope yang sama.
3. PB-29 mengembalikan session state yang telah ada dan tidak membuat session/redirect event duplikat.

### AF-13 — Provider Conversion Tracking Didukung
1. Kontrak dan integrasi APERD telah aktif.
2. PB-29 menerima callback sesuai schema provider.
3. Signature dan event ID tervalidasi.
4. Lanjut ke MF-05.

### AF-14 — Provider Hanya Melaporkan Lead, Bukan Transaction
1. Provider contract hanya mengizinkan event lead/account-registration tertentu.
2. PB-29 menyimpan hanya event type yang disetujui.
3. UI tidak mengubah status menjadi transaksi/reksa dana berhasil.

### AF-15 — Provider Tidak Mendukung Conversion Tracking
1. Tidak ada callback/report/integration yang disetujui.
2. PB-29 menonaktifkan conversion ingestion untuk provider tersebut.
3. UI menampilkan `NOT_SUPPORTED`; outbound redirect dapat tetap tersedia jika handoff legal/approved.

### AF-16 — Demo/Sandbox Handoff
1. Request terjadi pada environment DEMO.
2. PB-29 mengambil konfigurasi `DEMO` yang terpisah.
3. UI menampilkan label SIMULASI/DEMO.
4. Redirect hanya ke tujuan sandbox approved; tidak ada referral LIVE yang dapat dipakai.

### AF-17 — User Membatalkan Sebelum Redirect
1. User menekan “Kembali/Batalkan” pada disclosure atau authorization screen.
2. PB-29 mengubah session menjadi `CANCELED`.
3. Data tidak diteruskan dan token redirect belum diterbitkan/dibatalkan.

### AF-18 — Provider Menarik Referral Configuration
1. PB-30 menerima perubahan approval atau provider menyatakan konfigurasi tidak berlaku.
2. PB-29 menandai configuration suspended/revoked atau membaca state terbaru dari source owner.
3. Handoff baru dan redirect session yang belum digunakan diblokir.
4. Session lama tidak dapat menghidupkan kembali link yang dicabut.

## 8. Exception Flow

### EX-01 — Product Tidak Ada atau Tidak Published
1. PB-24 tidak menemukan produk atau statusnya tidak visible.
2. PB-29 menghentikan proses dan mengembalikan `PRODUCT_NOT_ELIGIBLE`.
3. Tidak ada handoff session siap redirect.

### EX-02 — APERD Tidak Valid/Inactive
1. PB-30 tidak menemukan partner atau statusnya suspended/archived/blocked.
2. PB-29 mengembalikan `APERD_NOT_ELIGIBLE`.
3. Tidak ada referral link yang diterbitkan.

### EX-03 — Availability Not Available
1. PB-27 mengembalikan effective state `NOT_AVAILABLE`.
2. PB-29 memblokir handoff dan menampilkan reason yang sesuai.

### EX-04 — Availability Pending Verification
1. PB-27 mengembalikan `PENDING_VERIFICATION`.
2. PB-29 tidak menganggap produk tersedia dan tidak menerbitkan redirect.

### EX-05 — Availability Outdated/Needs Update
1. PB-27 menyatakan mapping expired/outdated atau sumber invalid.
2. PB-29 meminta refresh/review pada owner; user tidak dapat melanjutkan sampai state valid.

### EX-06 — Tidak Ada Mapping
1. PB-27 mengembalikan no mapping.
2. PB-29 mencatat reason `NO_VERIFIED_MAPPING`, bukan mengubahnya menjadi `NOT_AVAILABLE`.

### EX-07 — Partner Agreement/Regulatory Gate Belum Lolos
1. PB-30 tidak memberikan approved gate untuk handoff/referral.
2. PB-29 memblokir action dan hanya menampilkan status yang aman.

### EX-08 — Referral Configuration Tidak Ada
1. Resolver tidak menemukan configuration approved.
2. PB-29 tidak membuat URL/kode sendiri dan mengembalikan `REFERRAL_NOT_CONFIGURED`.

### EX-09 — Configuration Expired/Suspended/Revoked
1. Configuration gagal validasi status/effective period.
2. PB-29 menghentikan sesi; redirect token tidak diterbitkan.

### EX-10 — Destination Host/Scheme Tidak Diizinkan
1. URI tidak cocok dengan host/app-scheme allowlist atau menggunakan HTTP yang tidak diizinkan.
2. PB-29 menolak redirect dan mencatat security event.

### EX-11 — Data Policy atau Legal Basis Tidak Tersedia
1. Konfigurasi meminta penerusan data personal tetapi PB-30 tidak menyediakan approved policy/legal-basis reference.
2. PB-29 tidak mengirim data dan memblokir mode handoff yang membutuhkan data tersebut.

### EX-12 — Consent Required tetapi Belum Diberikan/Ditolak
1. Policy mensyaratkan consent.
2. User belum memilih atau memilih menolak.
3. Session tetap `AWAITING_AUTHORIZATION` atau `BLOCKED`; personal data tidak boleh diteruskan.

### EX-13 — Authorization Dicabut Sebelum Transmission
1. Authorization sebelumnya accepted tetapi dicabut sebelum data dikirim.
2. PB-29 membatalkan payload dan mengubah session menjadi blocked/canceled.

### EX-14 — Data Category/Field Tidak Termasuk Allowlist
1. Mapping payload menemukan field yang tidak tercantum pada scope approved.
2. PB-29 menghapus/menolak field dan menghentikan forwarding bila tujuan tidak dapat dipenuhi dengan data minimum.

### EX-15 — Session Expired
1. `expires_at` telah terlampaui.
2. PB-29 mengubah session menjadi `EXPIRED` dan menolak redirect.

### EX-16 — Redirect Token/Nonce Invalid atau Replay
1. Token tidak valid, sudah consumed, atau expired.
2. PB-29 menolak request dan tidak membuat event outbound kedua.

### EX-17 — Provider Callback Signature/Authentication Invalid
1. Callback tidak lulus signature/token/mTLS validation.
2. PB-29 tidak memproses conversion status dan menulis security event/reason code.

### EX-18 — Duplicate atau Out-of-Order Conversion Event
1. Provider mengirim event ID berulang atau urutan event tidak dapat diterapkan.
2. PB-29 melakukan deduplication dan state transition validation; event yang tidak valid tidak menimpa state final.

### EX-19 — Callback Tidak Dapat Dihubungkan ke Session
1. Provider event tidak mempunyai referral/correlation reference yang valid.
2. PB-29 menolak atau mengarantina event untuk review; tidak ada conversion attribution yang dinyatakan sukses.

### EX-20 — Environment/Integration/Network Mismatch
1. Request DEMO menggunakan config LIVE, integration provider inactive, atau service timeout.
2. PB-29 fail-closed: tidak menerbitkan redirect atau conversion status dan menyediakan retry aman hanya setelah layanan/policy valid.

## 9. Postconditions

### 9.1 Berhasil

- Handoff session memiliki status `REDIRECT_ISSUED`/status redirect yang ekuivalen.
- Product, APERD, mapping, terms, referral configuration, environment, serta correlation references tersimpan.
- Authorization record tersedia bila data-forwarding/policy membutuhkan pencatatan.
- Redirect dibuat dari approved allowlisted configuration dan hanya dapat dipakai sesuai expiry/one-time rules.
- Event lifecycle tercatat dan audit metadata dikirim ke PB-30.
- Pengguna diarahkan ke APERD; proses selanjutnya berlangsung di luar OrcaPedia.
- Conversion status tetap `PENDING/NOT_SUPPORTED` sampai ada provider report/callback yang valid.

### 9.2 Gagal/Diblokir

- Tidak ada redirect yang diterbitkan.
- Tidak ada data personal yang diteruskan di luar authorization/policy.
- Session menyimpan blocked/failed/expired/canceled state dan reason code.
- Event domain/security dicatat sesuai retention policy.

### 9.3 Conversion Event Terverifikasi

- Event provider yang sah disimpan secara idempotent dan terhubung dengan handoff/configuration yang valid.
- Event type ditampilkan sesuai yang benar-benar dilaporkan provider; bukan diasumsikan sebagai transaksi atau komisi.

## 10. Business Rules

1. Handoff membutuhkan canonical `product_id` PB-24, partner APERD PB-30, dan mapping `AVAILABLE` PB-27 yang masih valid.
2. Eligibility harus dicek ulang ketika redirect akan diterbitkan; hasil check lama tidak boleh dipakai melewati validity.
3. Referral mechanism hanya berasal dari APERD/mitra dan harus approved; tidak boleh generate/guess kode atau link.
4. Partner agreement dan regulatory-commercial gate berasal dari PB-30. PB-29 fail-closed jika status tidak tersedia.
5. User harus melakukan tindakan eksplisit sebelum redirect.
6. Destination disusun server-side dan dibatasi allowlist HTTPS/app scheme; tidak menerima arbitrary redirect URL dari browser.
7. Data personal default tidak dikirim. Bila dikirim, harus sesuai purpose, recipient, data category, lawful basis, dan authorization policy.
8. Consent diminta hanya jika consent adalah dasar pemrosesan atau wajib policy; keputusan harus spesifik per APERD/purpose/handoff.
9. Penolakan/pencabutan sebelum data dikirim menghentikan forwarding.
10. KYC/SID, rekening investasi, credential, jawaban profil risiko, readiness, dan portfolio tidak dikirim pada baseline.
11. Redirect/click bukan conversion. Conversion hanya dari event provider terautentikasi jika tersedia kontrak/integrasi.
12. Tidak boleh menyatakan referral menghasilkan komisi jika tidak ada mekanisme dan perjanjian pendukung.
13. Provider callback harus authenticated, idempotent, correlated, replay-protected, dan payload-minimized.
14. DEMO/LIVE isolation diterapkan di seluruh session/configuration/event.
15. Handoff tidak memproses transaksi investasi atau menerima/mengelola dana pengguna.
16. PB-30 generic audit/RBAC/policy dipakai ulang; PB-29 menyimpan event bisnis handoff yang spesifik.

## 11. Integrasi Antar-Product Backlog

| PB | Integrasi | Kontrak/Tanggung Jawab |
|---|---|---|
| PB-24 | Product Catalogue | Menyediakan canonical product ID, product identity, publication state, environment. Read-only. |
| PB-25 | Product Detail | Entry point dari detail produk dan konteks produk/APerD yang dipilih. |
| PB-27 | Availability Mapping | Menyediakan effective availability, mapping ID, terms version, verification/freshness, source state; PB-29 revalidates. |
| PB-28 | Multi-APERD Comparison | Meneruskan product/APerD/mapping/terms context; tidak membuat referral code/link. |
| PB-30 | APERD Master/Governance | Partner identity/status, contract approval, commercial-regulatory gate, data policy, RBAC, audit, analytics infrastructure. |
| APERD | Provider Integration | Memberi referral code/link/deep link dan optional conversion callback/report menurut kontrak. |
| PB-29 | Referral/Handoff | Memiliki configuration, handoff session, data-forwarding authorization, redirect, dan conditional conversion events. |

## 12. Data Ownership dan Kontrak Integrasi

| Data/Fungsi | Source of Truth | Perlakuan PB-29 |
|---|---|---|
| Product identity | PB-24 | Read-only canonical reference. |
| APERD identity/legal/partner status | PB-30 | Read-only; tidak membuat master APERD baru. |
| Availability/terms/verification | PB-27 | Read-only; validasi ulang sebelum redirect. |
| Comparison selection context | PB-28 | Input reference saja; jangan percaya tanpa revalidation. |
| Partner-supplied referral code/URL/deep link | APERD + approved PB-30 governance | PB-29 stores secure/versioned configuration reference. |
| Contract and regulatory/commercial approval | PB-30 | Read-only gate; PB-29 does not make legal interpretation. |
| User identity | PB-02/platform | Optional; use only when necessary and permitted. |
| Handoff session | PB-29 | Owned. |
| Purpose-specific data forwarding authorization | PB-29 with PB-30 policy reference | Owned per handoff/recipient/purpose. |
| Handoff/referral/conversion event | PB-29 | Owned domain event; generic audit/analytics sink is PB-30. |
| Investor onboarding/KYC/transactions | APERD | Outside OrcaPedia. |

## 13. Mermaid Flowchart

```mermaid
flowchart TD
    A([Mulai: user memilih Lanjut ke APERD]) --> B[Terima product_id, aperd_id, mapping/terms reference]
    B --> C[Ambil trusted environment dan correlation context]
    C --> D[Validasi canonical product melalui PB-24]
    D --> E{Produk published dan valid?}
    E -- Tidak --> X1[Block: product not eligible]
    E -- Ya --> F[Validasi APERD, partner agreement, dan gate PB-30]
    F --> G{Partner dan gate approved?}
    G -- Tidak --> X2[Block: partner/compliance gate]
    G -- Ya --> H[Revalidate availability dan terms melalui PB-27]
    H --> I{Status efektif Available dan fresh?}
    I -- Tidak --> X3[Block: availability tidak eligible]
    I -- Ya --> J[Resolve referral configuration approved]
    J --> K{Config aktif, scope dan environment cocok?}
    K -- Tidak --> X4[Block: referral tidak configured]
    K -- Ya --> L[Siapkan disclosure dan data policy PB-30]
    L --> M{Data pribadi diteruskan?}
    M -- Tidak --> N[Authorization NOT_REQUIRED; lanjut tanpa PII]
    M -- Ya --> O[Periksa legal basis, scope, recipient, dan consent requirement]
    O --> P{Consent wajib?}
    P -- Ya --> Q[Tampilkan disclosure dan minta pilihan user]
    Q --> R{User setuju?}
    R -- Tidak --> X5[Block personal data; cek mode tanpa PII]
    R -- Ya --> S[Simpan authorization ACCEPTED]
    P -- Tidak --> T[Simpan approved basis dan disclosure state]
    S --> U[Create/resolve handoff session idempotent]
    T --> U
    N --> U
    X5 --> V{No-PII handoff diizinkan?}
    V -- Tidak --> X6[Block handoff]
    V -- Ya --> U
    U --> W[Tampilkan ringkasan dan konfirmasi eksplisit]
    W --> Y{User menekan Lanjut?}
    Y -- Tidak --> Z1[Cancel/expire session]
    Y -- Ya --> Z2[Revalidate product, APERD, availability, config, authorization]
    Z2 --> Z3{Semua valid?}
    Z3 -- Tidak --> Z4[Block redirect]
    Z3 -- Ya --> Z5[Build allowlisted server-side URL/deep link]
    Z5 --> Z6{Host, scheme, token valid?}
    Z6 -- Tidak --> Z7[Reject redirect dan security event]
    Z6 -- Ya --> Z8[Record REDIRECT_ISSUED; dispatch minimal event]
    Z8 --> Z9[Redirect ke APERD]
    Z9 --> AA([Handoff berakhir; KYC/transaksi di APERD])
    Z9 -. Jika provider callback didukung .-> AB[Terima server-to-server conversion event]
    AB --> AC[Authenticate, deduplicate, correlate, validate]
    AC --> AD{Event valid?}
    AD -- Ya --> AE[Record verified provider event]
    AD -- Tidak --> AF[Reject/quarantine event]
    AE --> AG([Conversion status sesuai laporan provider])
    AF --> AG
```
