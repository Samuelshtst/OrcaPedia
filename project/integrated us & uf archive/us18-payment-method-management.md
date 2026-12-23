# US-18: Payment Method Management

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID Product Backlog | PB-18 |
| ID User Story | US-18 |
| Nama fitur | Payment Method Management |
| Urutan prioritas | 19 dari 30 |
| Prioritas | Must |
| Fase | Phase 2; simulasi Phase 1 |
| Aktor utama | Pengguna OrcaPedia yang membayar subscription atau konten edukasi |
| Aktor pendukung | Admin berwenang, PB-03, PB-17, PB-19, PB-20, PB-30, payment gateway |
| Kebutuhan database | Perlu — 3 entitas baru: `payment_methods`, `payment_method_provider_mappings`, `payment_method_status_history` |
| Dokumen terkait | PRD §5.9, §6, §7.5, §8.4, §8.6; BR-28–BR-35; PB-17, PB-19, PB-20, PB-30 |

## 2. User Story

**Sebagai pengguna OrcaPedia, saya ingin melihat dan memilih metode pembayaran layanan OrcaPedia yang sedang aktif dan didukung oleh penyedia pembayaran, agar saya dapat membayar subscription atau konten edukasi melalui kanal yang tersedia dengan informasi dan instruksi yang jelas.**

## 3. Deskripsi Fitur

PB-18 mengelola katalog metode pembayaran, konfigurasi aktivasi/nonaktivasi, ketersediaan berdasarkan provider, lingkungan, jenis transaksi, dan currency, serta penyajian pilihan metode kepada pengguna pada checkout PB-17. PB-18 juga menyediakan pengelolaan administratif yang dibatasi RBAC PB-30 dan mencatat histori perubahan status konfigurasi.

Metode yang direncanakan PRD adalah QRIS; Virtual Account BCA, Mandiri, BRI, BNI, dan Bank Jago; serta e-wallet GoPay dan ShopeePay. Daftar tersebut adalah target katalog, bukan pernyataan bahwa semua kanal sudah terintegrasi atau aktif. Metode hanya boleh tampil bila status aktif, mapping provider valid, kanal didukung pada environment terkait, tersedia untuk order/currency tersebut, dan perjanjian/aktivasi provider sudah berlaku. Metode simulasi Phase 1 wajib diberi label DEMO/SIMULASI dan tidak boleh menghasilkan instruksi pembayaran riil.

PB-18 adalah source of truth konfigurasi metode pembayaran yang ditawarkan OrcaPedia. PB-18 bukan pemroses transaksi dan tidak memverifikasi pembayaran. PB-17 memiliki order dan checkout; PB-19 memiliki payment intent/attempt, instruksi pembayaran, callback/webhook, status pembayaran, validasi nominal/currency/order reference, serta rekonsiliasi. PB-18 hanya mengirimkan `payment_method_id` dan konfigurasi publik yang aman kepada PB-17/PB-19. Data rahasia provider disimpan pada secret manager/environment, bukan pada tabel konfigurasi atau client.

Pembayaran PB-18 hanya untuk layanan OrcaPedia (subscription dan konten edukasi), bukan pembelian unit penyertaan reksa dana. OrcaPedia tidak menerima atau menahan dana investasi, tidak menyimpan kredensial bank/e-wallet, PIN, password, OTP pembayaran, CVV, atau data autentikasi sensitif.

## 4. Ruang Lingkup Fitur

### 4.1 In Scope
1. Menampilkan katalog metode pembayaran yang direncanakan dengan status ketersediaan yang jujur.
2. Menampilkan hanya metode yang aktif, provider-mapped, didukung, berlaku untuk order type/currency/environment, dan telah diaktifkan secara operasional.
3. Menyediakan detail publik: nama kanal, tipe (QRIS/VA/e-wallet), logo/icon reference, instruksi umum, estimasi/expiry jika disediakan provider, serta biaya yang transparan bila ada.
4. Memfilter metode berdasarkan tipe order `SUBSCRIPTION` atau `CONTENT_PURCHASE`, currency IDR, dan environment checkout.
5. Mengirim pilihan metode terpilih sebagai reference ke PB-17/PB-19; keputusan final payment initiation tetap pada PB-19.
6. Menangani metode sementara tidak tersedia, maintenance, disabled, provider outage, dan konfigurasi kedaluwarsa.
7. Menyediakan admin CRUD terbatas untuk katalog, eligibility, display order, aktivasi, deaktivasi, dan maintenance state.
8. Menyimpan versi konfigurasi dan histori status/perubahan untuk audit.
9. Mendukung metode simulasi Phase 1 dengan penanda DEMO/SIMULASI dan isolasi dari transaksi LIVE.
10. Menampilkan metode yang tersedia secara konsisten pada desktop/mobile dan saat pengguna kembali ke checkout.

### 4.2 Out of Scope
- Membuat payment intent, VA number, QRIS payload, e-wallet redirect, atau instruksi pembayaran provider (PB-19).
- Menerima, memverifikasi, menandatangani, atau memproses webhook/callback pembayaran (PB-19).
- Mengubah payment status atau mengaktifkan subscription/purchased entitlement (PB-19/PB-20/PB-16).
- Menyimpan saldo, menerima dana, memegang dana, memproses investasi reksa dana, atau pembayaran RDN/APerD.
- Menyimpan nomor kartu, CVV, PIN, password bank, wallet secret, OTP pembayaran, atau credential sensitif.
- Mengelola refund/chargeback/dispute, kecuali menampilkan status yang disediakan PB-19.
- Menjamin bahwa seluruh metode rencana telah tersedia; aktivasi tergantung kontrak, gateway, dan environment.

## 5. Aktor dan Hak Akses

| Aktor | Hak/Tanggung jawab |
|---|---|
| Pengguna terautentikasi | Melihat dan memilih metode yang eligible pada checkout. |
| PB-17 | Meminta daftar metode eligible dan meneruskan pilihan method reference. |
| PB-19 | Memvalidasi kembali method reference dan meminta payment instruction ke provider. |
| Payment gateway/provider | Menyediakan capability, payment channel, dan payment instruction melalui PB-19. |
| Payment Operations Admin | Mengelola status/konfigurasi metode sesuai permission. |
| Compliance/Admin Reviewer | Meninjau bukti aktivasi, disclosure, dan audit sesuai RBAC. |
| PB-30 | Menyediakan RBAC, audit trail terpusat, dan policy controls. |

## 6. Business Rules

- **BR-28:** Pembayaran subscription atau konten OrcaPedia dipisahkan dari pembayaran pembelian unit penyertaan reksa dana.
- **BR-29:** Metode yang direncanakan: QRIS, VA BCA, Mandiri, BRI, BNI, Bank Jago, GoPay, dan ShopeePay.
- **BR-30:** Hanya metode yang aktif dan didukung payment gateway berdasarkan konfigurasi serta perjanjian yang berlaku yang boleh ditampilkan.
- **BR-31:** Status pembayaran minimum (Pending, Success, Failed, Expired, Canceled) dimiliki PB-19, bukan PB-18.
- **BR-32:** Akses berbayar hanya aktif setelah notifikasi pembayaran valid dan terverifikasi server-side.
- **BR-33:** Callback diproses idempotent oleh PB-19.
- **BR-34:** Nominal, mata uang, order reference, dan status harus cocok sebelum pembayaran dianggap berhasil.
- **BR-35:** Pengguna memperoleh bukti/riwayat transaksi dan status pembayaran yang dapat ditelusuri melalui PB-17/PB-19.
- Daftar metode target tidak boleh ditampilkan sebagai kanal live hanya karena tercantum pada katalog rencana.
- `SIMULATED` dan `LIVE` tidak boleh tercampur; metode demo tidak dapat dipakai pada order live dan sebaliknya.
- Metode harus memenuhi eligibility `order_type`, `currency_code`, `environment`, dan rentang nominal (jika provider mensyaratkan).
- Provider secret, merchant credential, signing key, dan API token tidak boleh disimpan di database aplikasi sebagai plaintext atau dikirim ke frontend.
- Admin tidak dapat mengaktifkan metode live tanpa bukti provider mapping, environment readiness, perjanjian/aktivasi, dan approval sesuai RBAC.
- Perubahan konfigurasi tidak mengubah payment attempt yang sudah dibuat; attempt memakai snapshot/reference konfigurasi pada saat inisiasi.
- Jika metode dipilih pengguna menjadi unavailable sebelum payment initiation, PB-19 harus menolak initiation dan PB-17 meminta pengguna memilih metode lain.
- Urutan tampilan metode tidak boleh disalahartikan sebagai rekomendasi kualitas atau biaya; biaya/ketentuan harus transparan.

## 7. Acceptance Criteria

### AC-01 — Menampilkan metode yang eligible
**Given** pengguna berada pada checkout PB-17 dengan order yang valid  
**When** PB-17 meminta metode pembayaran  
**Then** sistem hanya mengembalikan metode aktif yang didukung provider dan eligible untuk order type, currency, serta environment tersebut.

### AC-02 — Tidak menampilkan metode rencana yang belum aktif
**Given** metode tercatat dalam katalog rencana tetapi belum memiliki provider mapping atau aktivasi  
**When** daftar metode ditampilkan  
**Then** metode tersebut tidak muncul sebagai pilihan live dan dapat ditampilkan sebagai “Belum tersedia” hanya pada halaman informasi/administrasi yang sesuai.

### AC-03 — Mendukung kanal rencana PRD
**Given** kanal yang direncanakan tercatat dalam konfigurasi  
**When** admin menyiapkan integrasi  
**Then** katalog dapat merepresentasikan QRIS, VA BCA/Mandiri/BRI/BNI/Bank Jago, GoPay, dan ShopeePay tanpa menganggap semuanya sudah aktif.

### AC-04 — Pemilihan metode
**Given** ada minimal satu metode eligible  
**When** pengguna memilih salah satunya  
**Then** sistem menyimpan/meneruskan reference metode yang valid ke PB-17 tanpa meminta data rahasia pembayaran.

### AC-05 — Metode menjadi nonaktif sebelum inisiasi
**Given** pengguna memilih metode yang kemudian dinonaktifkan  
**When** PB-19 memvalidasi reference sebelum payment initiation  
**Then** initiation ditolak secara aman dan pengguna diminta memilih metode lain.

### AC-06 — Filter tipe transaksi
**Given** checkout untuk subscription atau content purchase  
**When** daftar metode diminta  
**Then** hanya metode yang diizinkan untuk tipe transaksi tersebut yang dikembalikan.

### AC-07 — Filter currency dan environment
**Given** order menggunakan currency/environment tertentu  
**When** sistem menyusun daftar metode  
**Then** metode yang tidak mendukung currency atau environment tersebut tidak ditampilkan.

### AC-08 — Metode simulasi
**Given** checkout berjalan dalam mode DEMO/SIMULATED  
**When** metode demo ditampilkan  
**Then** setiap metode diberi label simulasi dan tidak dapat digunakan untuk memulai transaksi live.

### AC-09 — Isolasi metode live
**Given** checkout berjalan dalam mode LIVE  
**When** daftar metode diminta  
**Then** metode simulasi tidak ditampilkan dan hanya metode live yang telah disetujui yang tersedia.

### AC-10 — Instruksi pembayaran berasal dari PB-19
**Given** pengguna telah memilih metode  
**When** pembayaran diinisiasi  
**Then** QR payload, VA number, e-wallet redirect, dan payment instruction dibuat/diberikan oleh PB-19/provider, bukan dibuat oleh PB-18.

### AC-11 — Admin mengubah status metode
**Given** admin memiliki permission yang sesuai  
**When** admin mengaktifkan, menonaktifkan, atau mengubah status maintenance metode  
**Then** sistem memvalidasi prasyarat dan menyimpan perubahan beserta actor, waktu, alasan, dan versi konfigurasi.

### AC-12 — Admin tanpa permission
**Given** admin tidak memiliki permission untuk mengelola metode live  
**When** admin mencoba perubahan  
**Then** sistem menolak tindakan dan mencatat security/audit event.

### AC-13 — Approval aktivasi live
**Given** metode live belum memenuhi provider mapping, bukti aktivasi, atau approval  
**When** admin meminta status Active  
**Then** sistem menolak aktivasi atau mempertahankan status Pending Approval.

### AC-14 — Provider outage/maintenance
**Given** provider/channel sedang maintenance atau tidak sehat  
**When** availability diperbarui  
**Then** metode tidak ditawarkan untuk initiation baru dan alasan/status ditampilkan secara wajar.

### AC-15 — Perubahan tidak memengaruhi attempt berjalan
**Given** payment attempt telah dibuat oleh PB-19  
**When** admin mengubah atau menonaktifkan metode  
**Then** attempt yang telah dibuat tetap ditangani PB-19 sesuai snapshot dan aturan provider; perubahan berlaku untuk initiation baru.

### AC-16 — Tidak menyimpan credential sensitif
**Given** admin mengonfigurasi provider  
**When** konfigurasi disimpan  
**Then** database hanya menyimpan reference secret/credential, bukan secret plaintext, PIN, password, OTP, atau CVV.

### AC-17 — Tidak mengelola payment status
**Given** provider mengirim callback pembayaran  
**When** callback diterima  
**Then** PB-18 tidak mengubah status pembayaran; PB-19 yang memverifikasi dan menerbitkan event pembayaran tepercaya.

### AC-18 — Pemisahan dari investasi reksa dana
**Given** pengguna melakukan transaksi layanan OrcaPedia  
**When** metode pembayaran ditampilkan  
**Then** UI menyatakan pembayaran hanya untuk layanan OrcaPedia dan tidak untuk pembelian unit reksa dana.

### AC-19 — Disclosure biaya
**Given** metode memiliki biaya yang dibebankan kepada pengguna  
**When** metode ditampilkan pada checkout  
**Then** biaya dan pihak yang membebankannya ditampilkan sebelum pengguna mengonfirmasi pembayaran.

### AC-20 — Riwayat konfigurasi
**Given** status atau konfigurasi metode berubah  
**When** perubahan berhasil  
**Then** histori perubahan dapat ditelusuri dan tidak menghapus histori sebelumnya.

### AC-21 — No eligible method
**Given** tidak ada metode yang memenuhi eligibility  
**When** pengguna membuka pilihan pembayaran  
**Then** sistem menampilkan kondisi tidak tersedia, mempertahankan order selama belum expired, dan tidak membuat payment attempt.

### AC-22 — Retry pilihan metode
**Given** payment attempt sebelumnya gagal atau pengguna kembali ke checkout sementara order masih valid  
**When** pengguna memilih metode lain yang eligible  
**Then** PB-17/PB-19 dapat memulai attempt baru dengan idempotency reference yang sesuai tanpa menduplikasi order.

### AC-23 — Consistent display
**Given** metode eligible sama pada desktop dan mobile  
**When** checkout dibuka pada kedua perangkat  
**Then** informasi nama, tipe, status, biaya, dan label simulasi konsisten.

### AC-24 — Audit perubahan
**Given** admin melakukan perubahan konfigurasi  
**When** perubahan diproses  
**Then** audit mencatat actor, action, target, timestamp, reason, dan correlation/reference ID tanpa merekam secret.

### AC-25 — Safe fallback
**Given** service availability PB-18 gagal atau timeout  
**When** PB-17 meminta metode  
**Then** sistem tidak menampilkan cache stale sebagai metode aktif tanpa validasi masa berlaku; pengguna menerima pesan gangguan dan dapat mencoba kembali.

### AC-26 — Configuration version
**Given** metode memiliki konfigurasi baru  
**When** versi baru dipublikasikan  
**Then** versi lama tetap dapat ditelusuri dan payment attempt baru menggunakan versi efektif terbaru.

### AC-27 — Prevent direct client activation
**Given** client mengirim request mengubah status metode  
**When** backend memproses request  
**Then** backend memverifikasi role, permission, approval, dan bukti provider; nilai status dari client tidak dipercaya.

### AC-28 — Eligibility amount limits
**Given** provider menetapkan minimum/maximum nominal  
**When** order amount berada di luar rentang  
**Then** metode tidak ditampilkan atau ditandai tidak eligible untuk order tersebut.

### AC-29 — Provider mapping uniqueness
**Given** metode dipetakan ke provider/channel tertentu  
**When** mapping disimpan  
**Then** kombinasi provider, channel code, environment, dan currency tidak menghasilkan mapping aktif ganda yang ambigu.

### AC-30 — Deactivation safety
**Given** metode akan dinonaktifkan  
**When** admin mengonfirmasi perubahan  
**Then** metode tidak tersedia untuk attempt baru setelah effective time, sedangkan transaksi yang sudah diinisiasi tetap dipantau oleh PB-19.

### AC-31 — Public display data only
**Given** PB-17 meminta daftar metode  
**When** response dikirim  
**Then** response hanya memuat data presentasi dan identifier aman; provider credentials, internal risk flags, dan konfigurasi rahasia tidak disertakan.

### AC-32 — Payment status ownership
**Given** UI menampilkan status pembayaran  
**When** pengguna membuka detail order  
**Then** status tersebut diambil dari PB-19 melalui PB-17 dan bukan disimpulkan dari status aktif/nonaktif metode.

### AC-33 — Accessibility and error clarity
**Given** metode tidak eligible atau tidak tersedia  
**When** pesan ditampilkan  
**Then** alasan disampaikan secara ringkas, tidak membocorkan detail internal provider, dan menyediakan tindakan lanjut yang relevan.

### AC-34 — Acceptance of terms
**Given** pengguna akan melanjutkan pembayaran  
**When** metode dipilih  
**Then** pengguna tetap melihat total order, biaya, masa berlaku instruksi, serta persetujuan terms dari PB-17 sebelum PB-19 memulai pembayaran.

## 8. Data dan Integrasi

| Data | Sumber/pemilik | Perlakuan PB-18 |
|---|---|---|
| Order ID/type/amount/currency | PB-17 | Read-only untuk eligibility. |
| Payment method catalog | PB-18 | Source of truth. |
| Provider/channel capability | Provider/PB-19 | Mapping terverifikasi dan capability status. |
| Payment intent/instruction | PB-19 | Tidak disimpan sebagai data PB-18. |
| Payment status | PB-19 | Read-only untuk tampilan terintegrasi. |
| Admin role/permission | PB-30 | Wajib divalidasi server-side. |
| Provider secret | Secret manager | Hanya reference; tidak pernah dikirim ke client. |

## 9. Non-Functional Requirements

1. **Security:** RBAC backend, least privilege, secret manager, encrypted transport, audit, no sensitive credential storage.
2. **Availability:** Availability data memiliki `checked_at` dan freshness threshold; data stale tidak dianggap aktif.
3. **Consistency:** Eligibility diperiksa ulang oleh PB-19 saat payment initiation untuk mencegah time-of-check/time-of-use issue.
4. **Reliability:** Perubahan status menggunakan transaction/versioning dan idempotent admin command.
5. **Performance:** Daftar metode eligible ditargetkan responsif; cache hanya untuk data publik dengan TTL pendek dan validasi freshness.
6. **Privacy:** Tidak mengumpulkan data pembayaran sensitif yang tidak diperlukan.
7. **Auditability:** Semua perubahan konfigurasi dan aktivasi live dapat ditelusuri.
8. **Environment isolation:** Demo, staging, dan production memiliki mapping serta credentials terpisah.

## 10. Asumsi dan Keputusan Baseline Implementasi

1. Currency baseline adalah IDR.
2. Daftar metode PRD adalah target katalog, bukan status integrasi.
3. Phase 1 menggunakan metode demo yang diberi label jelas; tidak ada uang sungguhan berpindah.
4. Phase 2 mengaktifkan kanal live secara bertahap sesuai kontrak provider dan hasil UAT.
5. Satu atau lebih provider dapat dipakai, tetapi routing dan pemilihan provider teknis dimiliki PB-19; PB-18 hanya mengelola katalog/mapping capability.
6. Default daftar metode: QRIS, VA BCA, Mandiri, BRI, BNI, Bank Jago, GoPay, ShopeePay. Status awal `INACTIVE/PLANNED` sampai bukti aktivasi tersedia.
7. Tidak ada fallback otomatis ke metode lain tanpa persetujuan pengguna.
8. Biaya provider yang dibebankan ke pengguna harus ditampilkan sebelum payment initiation; biaya yang ditanggung OrcaPedia tidak perlu ditambahkan pada total user.
9. Perubahan konfigurasi live membutuhkan alasan dan approval kedua pihak/role yang ditentukan PB-30.
10. PB-18 tidak melakukan refund, settlement, reconciliation, atau webhook verification.

## 11. Error Codes

| Kode | Makna | Penanganan |
|---|---|---|
| `PAYMENT_METHOD_NOT_FOUND` | Reference tidak dikenal | Refresh pilihan metode. |
| `PAYMENT_METHOD_INACTIVE` | Metode tidak aktif | Pilih metode lain. |
| `PAYMENT_METHOD_UNAVAILABLE` | Provider/channel tidak tersedia | Tampilkan status gangguan. |
| `PAYMENT_METHOD_NOT_ELIGIBLE` | Tidak sesuai order/currency/environment/amount | Jelaskan kanal tidak tersedia untuk transaksi tersebut. |
| `PAYMENT_METHOD_STALE` | Availability melewati freshness threshold | Refresh status sebelum menampilkan. |
| `PAYMENT_METHOD_MAPPING_INVALID` | Provider mapping tidak valid | Blokir aktivasi dan eskalasi admin. |
| `PAYMENT_METHOD_DEMO_LIVE_MISMATCH` | Metode demo dipakai pada live atau sebaliknya | Tolak request. |
| `PAYMENT_METHOD_PERMISSION_DENIED` | Admin tidak berwenang | Tolak dan audit. |
| `PAYMENT_METHOD_APPROVAL_REQUIRED` | Aktivasi live belum disetujui | Pertahankan pending approval. |
| `PAYMENT_METHOD_PROVIDER_UNHEALTHY` | Provider/channel gagal health check | Jangan tawarkan initiation baru. |

## 12. Definition of Done

- [ ] Katalog target metode sesuai PRD dan status awal tidak diklaim live.
- [ ] Filter active/provider mapping/order type/currency/environment/amount berjalan.
- [ ] Demo dan live terisolasi serta memiliki label jelas.
- [ ] Admin management dilindungi RBAC PB-30.
- [ ] Perubahan status dan konfigurasi memiliki history/audit.
- [ ] PB-17 dapat mengambil daftar eligible methods.
- [ ] PB-19 melakukan revalidation sebelum payment initiation.
- [ ] Tidak ada credential pembayaran sensitif pada DB/frontend/log.
- [ ] Tidak ada payment status atau entitlement yang dikelola PB-18.
- [ ] AC-01 sampai AC-34 lulus pengujian.
- [ ] Flowchart dan implementasi sesuai UF-18.
