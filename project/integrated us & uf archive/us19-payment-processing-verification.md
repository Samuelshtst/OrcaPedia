# US-19: Payment Processing & Verification

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID Product Backlog | PB-19 |
| ID User Story | US-19 |
| Nama fitur | Payment Processing & Verification |
| Urutan prioritas | 20 dari 30 |
| Prioritas | Must |
| Fase | Phase 2; simulasi terkontrol pada Phase 1 |
| Aktor utama | Pengguna OrcaPedia yang membayar subscription atau konten edukasi |
| Aktor pendukung | PB-03, PB-17, PB-18, PB-20, PB-16, payment gateway/provider, Payment Operations, PB-30 |
| Kebutuhan database | Perlu — 4 entitas baru: `payment_attempts`, `payment_instructions`, `payment_provider_events`, `payment_status_history` |
| Dokumen terkait | PRD §5.9, §7.5, §8.4, §8.6; BR-28–BR-35; PB-17, PB-18, PB-20, PB-30 |

## 2. User Story

**Sebagai pengguna OrcaPedia, saya ingin sistem memproses dan memverifikasi pembayaran layanan saya melalui penyedia pembayaran serta menampilkan status dan bukti transaksi yang akurat, agar saya mengetahui apakah pembayaran subscription atau konten edukasi saya berhasil tanpa risiko pencatatan ganda atau pemberian akses yang tidak sah.**

## 3. Deskripsi Fitur

PB-19 menangani siklus pembayaran setelah pengguna memilih metode yang tersedia dari PB-18 dan memiliki order yang valid dari PB-17. PB-19 melakukan validasi ulang order dan metode, membuat payment attempt, meminta instruksi pembayaran ke provider, menyimpan instruksi per attempt secara terkendali, menerima notifikasi server-side, memverifikasi keaslian dan kesesuaian transaksi, menetapkan status pembayaran internal, serta menyediakan riwayat dan data receipt yang dapat ditelusuri.

Status pembayaran minimum mengikuti PRD: `PENDING`, `SUCCESS`, `FAILED`, `EXPIRED`, dan `CANCELED`. Status internal tidak boleh ditetapkan berdasarkan redirect browser, query string, screenshot, input pengguna, atau callback client. Status `SUCCESS` hanya boleh dicapai setelah verifikasi server-side berhasil. Pengulangan event harus idempotent. Payment status tetap terpisah dari order lifecycle PB-17 dan entitlement/subscription PB-16/PB-20.

Pembayaran hanya mencakup biaya layanan OrcaPedia, yaitu subscription dan pembelian konten edukasi. PB-19 tidak memproses pembelian unit penyertaan reksa dana, tidak mengelola RDN, tidak menerima atau menahan dana investasi, dan tidak menyimpan PIN, password bank/e-wallet, OTP pembayaran, CVV, API secret plaintext, atau credential provider.

## 4. Ruang Lingkup Fitur

### 4.1 In Scope
1. Menerima permintaan payment initiation dari PB-17 untuk order `SUBSCRIPTION` atau `CONTENT_PURCHASE` yang masih valid.
2. Memvalidasi ulang order reference, pemilik order, amount, currency, order status, expiry, idempotency key, serta metode dan provider mapping dari PB-18.
3. Membuat payment attempt unik untuk setiap percobaan pembayaran, dengan relasi ke order dan snapshot metode/provider/environment/configuration version.
4. Mengirim permintaan pembuatan transaksi ke provider melalui backend menggunakan secret reference dari secret manager.
5. Menerima dan menyajikan instruksi pembayaran per attempt, seperti QRIS payload/image reference, VA number, payment code, redirect URL, atau instruksi lain yang disediakan provider.
6. Menampilkan status pembayaran dan instruksi kepada pengguna serta menyediakan polling/refresh/status inquiry yang aman.
7. Menerima callback/webhook server-side dari provider dan memverifikasi signature/authenticity, merchant/account mapping, provider reference, order reference, amount, currency, environment, dan status.
8. Memetakan status provider menjadi status internal yang terstandar.
9. Memproses callback secara idempotent, termasuk duplicate event, out-of-order event, retry delivery, dan event yang datang terlambat.
10. Menyimpan safe event metadata, hash, processing result, normalized status, dan append-only payment status history untuk audit.
11. Mengirim verified payment event ke PB-17 melalui contract/event outbox yang andal; PB-17 tetap menjadi pemilik order transition dan mengorkestrasi fulfillment ke PB-16/PB-20.
12. Menyediakan payment history, detail status, dan data receipt yang relevan bagi pengguna berdasarkan ownership.
13. Menyediakan payment operations view dan mekanisme reconciliation/manual review yang dibatasi RBAC PB-30.
14. Mendukung Phase 1 simulated payment dengan label DEMO/SIMULASI, event source terpisah, dan isolasi dari LIVE.
15. Mengelola expiry, inquiry, retry, provider unavailable, dan status mismatch tanpa memberi akses sebelum success valid.

### 4.2 Out of Scope
- Membuat, mengubah, atau membatalkan order/order item; pemiliknya PB-17.
- Mengelola katalog metode pembayaran, display order, eligibility master, atau aktivasi kanal; pemiliknya PB-18.
- Mengaktifkan subscription atau purchased content; pemiliknya PB-20/PB-16 setelah alur order PB-17.
- Mengelola package price, content offer, quota, entitlement, dan My Library.
- Memproses pembayaran investasi, subscription reksa dana, redemption, RDN, atau transaksi sekuritas/APerD.
- Menyimpan atau memproses saldo rekening, password/PIN bank, password wallet, OTP pembayaran, CVV, atau card PAN secara langsung.
- Mengelola refund, partial refund, chargeback, dispute, split settlement, payout, atau settlement ledger penuh pada baseline ini. Status refund dapat ditambahkan hanya setelah kebijakan dan provider capability ditetapkan.
- Menganggap provider mendukung semua metode pada katalog PB-18; kemampuan aktual wajib berasal dari mapping dan kontrak provider.
- Menetapkan status Success hanya berdasarkan respons frontend/redirect.

## 5. Aktor dan Tanggung Jawab

| Aktor/Sistem | Tanggung jawab |
|---|---|
| Pengguna | Memilih metode pada PB-17, mengikuti instruksi provider, melihat status, dan membuka riwayat/receipt. Tidak memiliki kewenangan mengubah status pembayaran. |
| PB-17 | Pemilik order, order amount/currency snapshot, order lifecycle, invoice, dan receipt orchestration. Mengirim payment initiation dan menerima verified payment event. |
| PB-18 | Pemilik katalog metode dan provider mapping. Menyediakan reference metode/configuration; PB-19 melakukan revalidation akhir. |
| PB-19 | Pemilik payment attempts, per-order instructions, provider event intake, verification, normalized payment status, status history, inquiry, reconciliation dan verified event. |
| Payment gateway/provider | Membuat payment instruction, memproses pembayaran dan mengirim notifikasi/status transaksi melalui kanal provider. |
| Secret manager | Menyimpan API key, signing secret, merchant credential dan private key; aplikasi hanya memakai reference. |
| PB-16 | Menerima fulfillment command melalui PB-17 untuk pembelian konten setelah payment success valid. |
| PB-20 | Menerima fulfillment command melalui PB-17 untuk aktivasi subscription setelah payment success valid. |
| Payment Operations | Memantau transaksi, memeriksa mismatch, menjalankan inquiry/reconciliation dan mengeskalasi kasus sesuai permission. Tidak dapat mengubah data transaksi historis tanpa audit. |
| PB-30 | Menyediakan RBAC, approval, audit log, dan policy access untuk admin/operations. |

## 6. Business Rules

| Kode | Aturan |
|---|---|
| PB19-BR-01 | Pembayaran PB-19 hanya untuk layanan OrcaPedia: subscription dan konten edukasi. Tidak untuk pembelian unit penyertaan reksa dana. |
| PB19-BR-02 | Satu payment attempt terkait dengan tepat satu order PB-17 dan satu pilihan metode PB-18 pada satu environment. |
| PB19-BR-03 | Nominal dan currency harus diperoleh dari order PB-17 yang tersimpan; nilai dari browser tidak otoritatif. |
| PB19-BR-04 | Sebelum provider dipanggil, PB-19 memvalidasi order, owner, order status, due/expiry, amount, currency, order type, dan payment method eligibility. |
| PB19-BR-05 | Metode harus masih aktif, provider mapping ready, environment cocok, dan capability masih berlaku saat payment initiation. |
| PB19-BR-06 | Payment status internal minimum adalah `PENDING`, `SUCCESS`, `FAILED`, `EXPIRED`, dan `CANCELED`. |
| PB19-BR-07 | `SUCCESS` hanya dapat ditetapkan berdasarkan bukti server-side provider yang lolos verifikasi, bukan redirect/browser response. |
| PB19-BR-08 | Signature/authenticity, merchant/account, environment, provider reference, order reference, amount, currency dan status harus divalidasi sebelum success. |
| PB19-BR-09 | Callback yang sama tidak boleh menghasilkan perubahan status, transaksi, atau downstream event ganda. Idempotency berlaku pada event ingestion dan verified event publication. |
| PB19-BR-10 | Event duplicate, out-of-order, replay, atau late event harus diproses secara aman dan tidak menurunkan final state yang telah tervalidasi. Konflik masuk review. |
| PB19-BR-11 | Payment status berbeda dari order status PB-17. PB-19 tidak mengubah order menjadi Completed. |
| PB19-BR-12 | PB-19 tidak membuat entitlement dan tidak memanggil PB-16/PB-20 secara langsung untuk aktivasi. Verified event diteruskan ke PB-17. |
| PB19-BR-13 | Setiap attempt memiliki identitas unik, idempotency key, provider reference (setelah tersedia), expiry dan audit trail. |
| PB19-BR-14 | Retry pembayaran membuat attempt baru pada order yang sama hanya jika order masih eligible dan tidak ada success terverifikasi. Attempt lama tetap tersimpan. |
| PB19-BR-15 | Attempt berstatus terminal tidak boleh diubah secara sewenang-wenang. Perubahan kontradiktif dari provider memerlukan inquiry/reconciliation dan manual review bila tidak dapat dipastikan otomatis. |
| PB19-BR-16 | Instruksi pembayaran bersifat per-attempt, memiliki expiry, hanya dapat dilihat pemilik order, dan tidak boleh digunakan ulang untuk order lain. |
| PB19-BR-17 | Instruksi sensitif seperti VA number/payment token harus dienkripsi saat tersimpan, tidak dicatat ke log, dan dihapus/diarsipkan sesuai retention policy setelah tidak diperlukan. |
| PB19-BR-18 | Raw webhook body tidak disimpan secara default. Hanya allowlisted metadata, payload hash, signature validation result, dan sanitized summary yang dipertahankan. |
| PB19-BR-19 | Provider credentials/signing secrets disimpan pada secret manager; database hanya menyimpan secret reference dan metadata non-rahasia. |
| PB19-BR-20 | DEMO/SIMULATED dan LIVE terisolasi pada data, key, endpoint, provider mapping dan downstream event. Event DEMO tidak boleh menghasilkan entitlement production. |
| PB19-BR-21 | Provider outage, timeout, atau status belum diketahui tidak boleh otomatis dianggap Failed atau Success. Status tetap Pending/Review sesuai hasil inquiry. |
| PB19-BR-22 | Payment history/receipt harus dapat ditelusuri ke order, payment attempt, provider reference, amount, currency, waktu dan status tanpa mengekspos secret. |
| PB19-BR-23 | Aksi admin, manual inquiry, review resolution dan exception handling harus melalui RBAC PB-30 dan dicatat pada audit log. |
| PB19-BR-24 | Refund, chargeback, partial settlement dan dispute berada di luar baseline kecuali ada keputusan produk, kebijakan, dan dukungan provider yang terdokumentasi. |

## 7. Acceptance Criteria

### AC-01 — Payment initiation membutuhkan order valid
**Given** PB-17 mengirim permintaan payment initiation untuk suatu order  
**When** PB-19 menerima permintaan  
**Then** PB-19 memvalidasi order ID/reference, owner, tipe order, status, expiry, amount dan currency sebelum membuat attempt.

### AC-02 — Hanya order layanan OrcaPedia yang dapat dibayar
**Given** request memuat tipe order  
**When** tipe order bukan `SUBSCRIPTION` atau `CONTENT_PURCHASE`  
**Then** PB-19 menolak request dan tidak meneruskan transaksi ke provider.

### AC-03 — Amount dan currency bersumber dari PB-17
**Given** client mengirim nilai amount atau currency yang berbeda dari order tersimpan  
**When** PB-19 melakukan validasi  
**Then** PB-19 mengabaikan nilai client dan menggunakan nilai otoritatif dari PB-17; mismatch request dicatat sebagai validation error.

### AC-04 — Validasi order yang sudah terminal
**Given** order berstatus `COMPLETED`, `CANCELLED`, `EXPIRED`, atau `REVIEW_REQUIRED`  
**When** payment attempt baru diminta  
**Then** PB-19 menolak initiation kecuali ada workflow review/retry eksplisit yang disetujui dan masih sesuai policy.

### AC-05 — Validasi metode pembayaran terakhir
**Given** pengguna telah memilih metode di checkout  
**When** PB-19 menerima payment initiation  
**Then** sistem memeriksa kembali status metode, provider mapping, capability, environment, currency, amount limit, order type, effective period dan readiness PB-18.

### AC-06 — Metode nonaktif atau mapping tidak siap ditolak
**Given** metode nonaktif, maintenance, revoked, provider mapping belum ready, atau availability kedaluwarsa  
**When** initiation diminta  
**Then** PB-19 menolak attempt dan meminta PB-17 menampilkan metode aktif lain.

### AC-07 — Idempotent payment initiation
**Given** PB-17 mengirim request initiation yang sama dengan idempotency key yang sama  
**When** request diterima ulang  
**Then** PB-19 mengembalikan attempt yang sama dan tidak membuat attempt/provider charge baru.

### AC-08 — Retry membuat attempt baru
**Given** attempt sebelumnya Failed/Expired/Canceled dan order masih eligible  
**When** pengguna memilih metode dan mencoba kembali  
**Then** PB-19 membuat attempt baru dengan ID/idempotency key baru serta tetap menyimpan attempt terdahulu.

### AC-09 — Provider request memakai secret manager
**Given** payment attempt akan dikirim ke provider  
**When** PB-19 membangun request backend  
**Then** credential diperoleh melalui secret reference pada secret manager, bukan dari frontend atau plaintext database.

### AC-10 — Provider timeout tidak otomatis gagal
**Given** request provider timeout atau respons tidak dapat dipastikan  
**When** PB-19 menangani hasil  
**Then** attempt tidak ditetapkan Success/Failed secara spekulatif; status menjadi Pending/unknown sesuai mapping dan dilakukan inquiry/retry aman tanpa membuat charge ganda.

### AC-11 — Instruksi pembayaran disimpan per-attempt
**Given** provider mengembalikan payment instruction  
**When** PB-19 menyimpan hasil  
**Then** instruksi ditautkan ke attempt terkait, memiliki expiry/format/type, dan tidak dapat digunakan untuk order lain.

### AC-12 — Instruksi hanya dapat dilihat pemilik transaksi
**Given** pengguna meminta detail instruksi  
**When** sistem memeriksa hak akses  
**Then** hanya user pemilik order yang terautentikasi yang dapat melihat instruksi yang masih valid.

### AC-13 — Instruksi kedaluwarsa tidak dapat digunakan ulang
**Given** instruksi melewati expiry atau provider menyatakan invalid  
**When** pengguna membuka detail attempt  
**Then** sistem menampilkan status expired dan tidak menyajikan instruksi seolah masih dapat dibayar.

### AC-14 — Status awal attempt Pending
**Given** provider berhasil membuat payment request tetapi belum mengonfirmasi penyelesaian  
**When** attempt dibuat  
**Then** status internal awal adalah `PENDING` dan pengguna belum memperoleh entitlement.

### AC-15 — Callback wajib lolos autentikasi/signature
**Given** provider mengirim callback/webhook  
**When** endpoint menerima request  
**Then** sistem memverifikasi signature/authenticity berdasarkan spesifikasi provider sebelum mempercayai isi event.

### AC-16 — Callback tidak valid ditolak
**Given** signature salah, merchant account tidak dikenal, environment tidak cocok, atau request berasal dari sumber yang tidak terotorisasi  
**When** verifikasi dilakukan  
**Then** event tidak mengubah payment status dan dicatat sebagai rejected security event tanpa menyimpan secret/raw payload ke log.

### AC-17 — Event provider dideduplikasi
**Given** provider mengirim event ID yang sama lebih dari sekali  
**When** PB-19 menerima event berikutnya  
**Then** event duplicate dikenali dan tidak menghasilkan status transition atau verified event kedua.

### AC-18 — Fallback idempotency untuk event tanpa ID stabil
**Given** provider tidak menyediakan event ID unik yang dapat dipercaya  
**When** PB-19 menerima event  
**Then** sistem membuat deterministic dedupe key dari provider/account/environment/reference/event type dan payload hash yang telah disanitasi sesuai adapter policy.

### AC-19 — Mencocokkan provider reference dan attempt
**Given** event lolos authenticity verification  
**When** PB-19 mencari attempt  
**Then** provider payment reference dan merchant/environment mapping harus cocok dengan attempt yang tersimpan.

### AC-20 — Mencocokkan order reference
**Given** event membawa order reference  
**When** PB-19 memverifikasi attempt  
**Then** order reference harus cocok dengan order yang terhubung ke attempt dan tidak boleh menunjuk order lain.

### AC-21 — Mencocokkan nominal dan currency
**Given** event membawa amount/currency  
**When** PB-19 memverifikasi keberhasilan  
**Then** amount dan currency harus sama persis dengan order/payment attempt; mismatch tidak boleh ditetapkan Success.

### AC-22 — Memetakan provider status ke internal status
**Given** provider mengirim status transaksi  
**When** adapter memproses event  
**Then** status dipetakan ke salah satu status internal yang didukung dan raw provider state hanya disimpan sebagai metadata aman.

### AC-23 — Success hanya setelah seluruh verifikasi
**Given** provider mengirim status pembayaran berhasil  
**When** signature, merchant, environment, payment reference, order reference, amount, currency dan state transition semuanya valid  
**Then** attempt berubah menjadi `SUCCESS` dan sistem menerbitkan verified payment event ke PB-17.

### AC-24 — Browser redirect bukan bukti pembayaran
**Given** pengguna kembali ke OrcaPedia dengan parameter URL sukses atau halaman provider menampilkan success  
**When** server belum menerima bukti provider yang terverifikasi  
**Then** status tetap Pending/menunggu verifikasi dan tidak ada verified event.

### AC-25 — Status Failed tidak memberi akses
**Given** provider menyatakan attempt Failed dan event valid  
**When** status diproses  
**Then** attempt menjadi `FAILED`, history tercatat, dan tidak ada verified success event atau entitlement.

### AC-26 — Status Expired tidak memberi akses
**Given** provider menyatakan instruksi/attempt Expired dan event valid  
**When** status diproses  
**Then** attempt menjadi `EXPIRED`, instruksi tidak lagi dapat digunakan, dan tidak ada verified success event.

### AC-27 — Status Canceled tidak memberi akses
**Given** provider menyatakan attempt Canceled dan event valid  
**When** status diproses  
**Then** attempt menjadi `CANCELED`, history dicatat, dan tidak ada verified success event.

### AC-28 — Out-of-order event tidak menurunkan status final
**Given** attempt telah mencapai Success terverifikasi  
**When** event Pending/Failed yang lebih lama diterima kemudian  
**Then** status Success tidak diturunkan; event dicatat sebagai stale/out-of-order dan diproses sesuai policy reconciliation.

### AC-29 — Konflik status masuk review
**Given** event baru bertentangan dengan status terminal atau provider reference menunjukkan state yang tidak konsisten  
**When** sistem tidak dapat menyelesaikan konflik secara deterministik  
**Then** attempt ditandai membutuhkan review/reconciliation tanpa membuat entitlement baru.

### AC-30 — Late success untuk order expired/canceled
**Given** payment success terverifikasi diterima setelah order PB-17 telah Expired/Canceled  
**When** PB-19 memproses event  
**Then** bukti payment success tetap dicatat secara akurat dan PB-17 menerima event dengan late-payment flag agar order masuk `REVIEW_REQUIRED`; tidak ada auto-fulfillment oleh PB-19.

### AC-31 — Event publication ke PB-17 andal dan idempotent
**Given** attempt berhasil diverifikasi  
**When** PB-19 menerbitkan verified event  
**Then** event memiliki unique event ID, payment attempt reference, order reference, amount, currency, status, verified timestamp, environment dan idempotency key; delivery dapat diulang tanpa duplikasi efek.

### AC-32 — Payment history dapat ditelusuri
**Given** pengguna membuka detail order/riwayat transaksi  
**When** PB-17 meminta data payment PB-19  
**Then** sistem menampilkan attempt reference, metode, nominal, mata uang, waktu, status, expiry dan provider reference yang aman.

### AC-33 — Receipt menghindari duplikasi data order
**Given** receipt dibutuhkan untuk transaksi  
**When** PB-17 membentuk receipt  
**Then** PB-19 menyediakan payment reference, status, paid timestamp, method label dan provider reference yang aman; identitas item, harga order, invoice number dan order snapshot tetap bersumber dari PB-17.

### AC-34 — Inquiry status dilakukan server-side
**Given** status attempt masih Pending atau provider response sebelumnya tidak pasti  
**When** pengguna refresh atau job inquiry berjalan  
**Then** PB-19 melakukan status inquiry server-to-server sesuai capability provider dan tidak mempercayai status yang dikirim browser.

### AC-35 — Provider outage ditangani aman
**Given** provider/API tidak tersedia  
**When** request initiation atau inquiry gagal  
**Then** sistem menampilkan gangguan sementara, mempertahankan status yang diketahui, menerapkan retry/backoff, dan mencegah duplicate charge.

### AC-36 — Phase 1 simulation diberi label
**Given** environment disetel SIMULATED  
**When** attempt dan result ditampilkan  
**Then** layar, receipt, event dan riwayat diberi label DEMO/SIMULASI serta tidak ada klaim dana nyata telah berpindah.

### AC-37 — Event simulasi tidak dapat memicu entitlement production
**Given** event berasal dari simulator  
**When** event diterbitkan  
**Then** environment/source ditandai SIMULATED dan production consumer PB-17/PB-20 menolak event tersebut.

### AC-38 — Data sensitif tidak masuk log
**Given** request/response provider berisi payment instruction, token atau informasi sensitif  
**When** sistem melakukan logging/monitoring  
**Then** nilai sensitif di-redact; log hanya berisi safe metadata dan correlation ID.

### AC-39 — Admin access dibatasi RBAC
**Given** staf membuka detail transaksi, melakukan inquiry atau menangani exception  
**When** permission diperiksa  
**Then** hanya role PB-30 yang sesuai dapat menjalankan aksi; seluruh aksi dicatat pada audit log.

### AC-40 — Manual review tidak menghapus bukti historis
**Given** operator menyelesaikan kasus mismatch melalui workflow resmi  
**When** hasil review dicatat  
**Then** sistem menambah resolution/audit record dan status history tanpa menghapus provider event atau status history terdahulu.

### AC-41 — Status transaksi dan status order dipisahkan
**Given** payment attempt telah Success  
**When** PB-19 mengirim event ke PB-17  
**Then** PB-19 hanya menyampaikan hasil verifikasi; PB-17 tetap menentukan order lifecycle dan menunggu fulfillment acknowledgement PB-16/PB-20.

### AC-42 — Tidak ada proses pembayaran investasi
**Given** request mencoba memakai payment endpoint OrcaPedia untuk pembelian unit reksa dana, RDN, redemption atau transaksi APERD  
**When** request divalidasi  
**Then** PB-19 menolak proses tersebut dan mengarahkan pengguna ke kanal APERD terkait bila relevan.

### AC-43 — Retention dan penghapusan instruksi mengikuti policy
**Given** payment instruction tidak lagi diperlukan setelah expiry/retention period  
**When** scheduled cleanup berjalan  
**Then** instruksi sensitif dihapus atau diarsipkan secara aman sesuai retention policy tanpa menghapus minimum audit/payment history yang wajib dipertahankan.

### AC-44 — Pengguna hanya melihat transaksi miliknya
**Given** pengguna meminta payment detail berdasarkan attempt ID  
**When** PB-19 memeriksa owner melalui order/session reference  
**Then** permintaan lintas pengguna ditolak dan tidak membocorkan apakah attempt milik user lain tersedia.

## 8. Definition of Done

- [ ] Payment initiation hanya menerima order PB-17 yang eligible dan tipe order yang diizinkan.
- [ ] Metode dan provider mapping PB-18 divalidasi ulang di server sebelum request provider.
- [ ] Payment attempt memiliki idempotency key dan provider reference yang dapat ditelusuri.
- [ ] Instruksi pembayaran disimpan per-attempt, terenkripsi/terkontrol, memiliki expiry dan authorization check.
- [ ] Provider callback/webhook melewati signature/authenticity, merchant, environment, provider reference, order reference, amount, currency dan state validation.
- [ ] Status internal minimum Pending, Success, Failed, Expired, Canceled tersedia dan konsisten.
- [ ] Duplicate, replay, out-of-order, timeout, late success dan mismatch ditangani tanpa duplicate charge/entitlement.
- [ ] Success hanya berasal dari verifikasi server-side.
- [ ] Verified payment event diterbitkan ke PB-17 melalui mekanisme andal/idempotent.
- [ ] PB-19 tidak mengubah order lifecycle dan tidak mengaktifkan entitlement.
- [ ] Riwayat/receipt menyediakan metadata transaksi yang aman.
- [ ] Mode SIMULATED terisolasi dari LIVE.
- [ ] Tidak ada credential/PIN/password/OTP/CVV atau raw secret tersimpan/logged.
- [ ] Admin/operations dilindungi RBAC PB-30 dan aksi penting diaudit.
- [ ] Semua Acceptance Criteria US-19 lulus.
