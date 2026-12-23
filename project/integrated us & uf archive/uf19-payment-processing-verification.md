# UF-19: Payment Processing & Verification

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-19 |
| ID Product Backlog | PB-19 |
| Nama fitur | Payment Processing & Verification |
| Urutan prioritas | 20 dari 30 |
| Aktor utama | Pengguna OrcaPedia yang membayar subscription atau konten edukasi |
| Aktor pendukung | PB-03, PB-17, PB-18, PB-16, PB-20, payment gateway/provider, Payment Operations, PB-30, secret manager |
| Trigger | PB-17 mengirim payment initiation setelah order dikonfirmasi dan pengguna memilih metode PB-18 |
| Output utama | Payment attempt dan instruksi terbentuk; status pembayaran diverifikasi server-side; verified event diteruskan ke PB-17; payment history/receipt dapat ditelusuri |
| Database | Perlu — 4 entitas baru: `payment_attempts`, `payment_instructions`, `payment_provider_events`, `payment_status_history` |
| Dokumen terkait | US-19, DT-19, PRD §5.9, §7.5, §8.4, §8.6; BR-28–BR-35; PB-17, PB-18, PB-20, PB-30 |

## 2. Tujuan User Flow

Menjelaskan proses pembayaran dari permintaan payment initiation PB-17, validasi order dan metode, pembuatan attempt, permintaan instruksi ke provider, penyajian instruksi kepada pengguna, penerimaan callback/webhook, autentikasi dan verifikasi transaksi, normalisasi status, penyimpanan riwayat, publikasi hasil tepercaya ke PB-17, hingga penanganan inquiry, retry, expiry, mismatch dan manual review.

PB-19 adalah source of truth untuk payment attempts, payment instructions per attempt, provider event intake, normalized payment status, verification result, dan payment status history. PB-17 tetap menjadi pemilik order/invoice/order lifecycle. PB-18 tetap pemilik katalog metode dan provider mapping. PB-16/PB-20 tetap pemilik entitlement/purchased content dan subscription. PB-19 tidak mengaktifkan akses secara langsung.

## 3. Aktor dan Tanggung Jawab

| Aktor/Sistem | Tanggung jawab |
|---|---|
| Pengguna | Melakukan pembayaran pada kanal provider dan memeriksa instruksi/status/riwayat. |
| PB-17 | Mengirim order reference dan menerima verified payment event; mengatur order status, invoice dan fulfillment. |
| PB-18 | Menyediakan payment method/provider mapping, capability dan configuration version. |
| PB-19 Payment Service | Validasi initiation, membuat attempt, request provider, menyimpan instruksi, menerima callback, verifikasi, status mapping, inquiry, history, reconciliation dan event publication. |
| Payment Provider | Memproses instruksi serta menyediakan callback/webhook dan status inquiry API. |
| Secret Manager | Menyediakan secret/credential bagi backend PB-19 berdasarkan environment dan secret reference. |
| PB-30 | Menyediakan RBAC, approval dan audit untuk Payment Operations/Admin. |
| PB-16 / PB-20 | Menerima fulfillment melalui PB-17; bukan dipanggil untuk entitlement oleh PB-19. |

## 4. Preconditions

1. Pengguna telah terautentikasi melalui PB-03; request payment initiation datang dari server PB-17, bukan langsung dari browser yang tidak tepercaya.
2. PB-17 telah membuat order valid dengan satu item, order type `SUBSCRIPTION` atau `CONTENT_PURCHASE`, immutable amount/currency snapshot, order number/reference, status yang dapat dibayar, dan expiry.
3. Pengguna telah menyetujui order summary/terms PB-17 dan memilih metode PB-18.
4. PB-18 memiliki method reference/provider mapping yang statusnya aktif, eligible, environment-matched, capability-ready dan masih fresh.
5. PB-19 memiliki provider adapter/configuration yang sesuai environment, dan secret reference dapat di-resolve melalui secret manager.
6. Payment initiation request memiliki unique idempotency key dan correlation ID.
7. Provider endpoint/credential sandbox tersedia untuk UAT atau provider production sudah diaktifkan berdasarkan kontrak/approval. Jika tidak, gunakan simulator DEMO yang terisolasi.
8. Contract event PB-19 → PB-17 tersedia dan memiliki unique event ID/idempotency handling.

## 5. Trigger

- PB-17 mengirim perintah membuat payment attempt untuk order baru atau retry pada order yang masih valid.
- Provider mengirim callback/webhook atas payment attempt yang telah dibuat.
- Pengguna membuka payment detail/riwayat atau menekan refresh status.
- Scheduled job menjalankan expiry/inquiry untuk attempt Pending.
- Payment Operations menjalankan inquiry atau review case sesuai permission.

## 6. Main Flow A — Membuat Payment Attempt dan Instruksi

1. Pengguna mengonfirmasi checkout pada PB-17, memilih metode pembayaran dari katalog PB-18, lalu PB-17 mengirim `CreatePaymentAttempt` ke PB-19 melalui backend service-to-service.
2. PB-19 memvalidasi service identity, authorization, schema request, correlation ID, idempotency key dan environment.
3. PB-19 meminta/validasi order dari PB-17 menggunakan `orderId`/`orderNumber` yang otoritatif; PB-19 tidak menggunakan total dari browser.
4. PB-19 memeriksa bahwa order dimiliki user terkait, order type hanya `SUBSCRIPTION` atau `CONTENT_PURCHASE`, status masih dapat dibayar, belum expired/cancelled/completed, dan belum memiliki success terverifikasi.
5. PB-19 mengambil order amount/currency, user reference, order number, order expiry, order item type dan order snapshot reference dari PB-17.
6. PB-19 meminta PB-18 memvalidasi ulang method reference/provider mapping untuk `orderType`, IDR/currency, amount range, environment, effective period, capability readiness, maintenance state dan availability freshness.
7. Jika metode tidak memenuhi syarat, PB-19 menolak initiation dengan reason code yang dapat ditangani PB-17; tidak ada provider request.
8. PB-19 memeriksa idempotency key. Jika key sama telah digunakan pada request yang identik oleh order yang sama, sistem mengembalikan attempt existing.
9. Jika ini retry yang sah, PB-19 mempertahankan attempt terdahulu dan membuat attempt baru dengan ID/idempotency key baru; tidak meng-overwrite histori attempt lama.
10. PB-19 membuat `payment_attempts` dalam state awal `INITIATING` atau status transisional internal yang sesuai, dengan snapshot method/provider/config/environment, amount/currency, order reference, user reference, expiry policy dan idempotency key.
11. PB-19 mengambil secret dari secret manager berdasarkan secret reference provider/environment; secret tidak disimpan pada DB atau dikirim ke client.
12. PB-19 membuat provider request dengan merchant reference unik, order reference yang disepakati, amount, currency, channel/provider code, expiry dan callback URL server-side.
13. PB-19 mengirim request ke provider melalui backend adapter dan mencatat correlation/trace metadata.
14. Jika provider mengembalikan response valid, PB-19 menyimpan provider payment reference, raw provider status yang disanitasi, normalized status `PENDING`, timestamp dan instruction metadata.
15. PB-19 menyimpan instruksi per-attempt pada `payment_instructions`, termasuk tipe instruksi (misalnya QRIS, VA, redirect, payment code), display data yang diizinkan, expiry dan secure storage reference.
16. PB-19 mengubah attempt ke `PENDING` dan menambah `payment_status_history`.
17. PB-19 mengembalikan kepada PB-17 payment attempt ID, payment status, method label, instruksi/redirect, expiry, dan data presentasi aman.
18. PB-17 memperbarui order lifecycle sesuai state checkout miliknya dan menyajikan instruksi kepada pengguna.
19. Pengguna menyelesaikan pembayaran pada kanal provider. OrcaPedia tidak meminta PIN/password/OTP pembayaran di halaman sendiri.

## 7. Main Flow B — Menerima dan Memverifikasi Provider Callback/Webhook

1. Provider mengirim webhook/callback ke endpoint server-side PB-19 setelah status transaksi berubah.
2. PB-19 membuat correlation ID dan memeriksa endpoint/provider mapping/environment yang menerima request.
3. PB-19 memvalidasi signature, HMAC, certificate, IP allowlist, token atau metode authenticity lain sesuai spesifikasi provider; mekanisme spesifik bergantung provider.
4. Jika authenticity gagal, request ditolak. Tidak ada payment status update atau verified event.
5. Jika lolos, PB-19 mengekstrak event ID, merchant/account ID, provider transaction/payment reference, merchant order reference, amount, currency, raw provider state, event timestamp dan environment.
6. PB-19 menyusun dedupe key. Jika provider menyediakan event ID stabil, gunakan kombinasi provider/account/environment/event ID; jika tidak, gunakan deterministic key dari reference, event type dan sanitized payload hash sesuai policy adapter.
7. PB-19 memeriksa apakah event sudah pernah diproses. Jika duplicate, sistem mengembalikan response yang sesuai provider protocol dan tidak menjalankan efek samping kembali.
8. PB-19 menyimpan safe event metadata, sanitized field summary, payload hash, signature result, received timestamp dan processing state pada `payment_provider_events`. Raw body tidak dipersist secara default.
9. PB-19 mencocokkan merchant account, provider environment, provider mapping, provider payment reference dan attempt ID/reference.
10. PB-19 mencocokkan merchant order reference/order number dengan order yang terhubung ke attempt.
11. PB-19 mencocokkan amount dan currency dengan snapshot attempt/order secara exact. Jika ada mismatch, event ditandai `REJECTED_MISMATCH`/`REVIEW_REQUIRED` dan tidak dianggap Success.
12. PB-19 memeriksa event timestamp serta status transition yang diizinkan untuk attempt tersebut.
13. Adapter memetakan raw provider state ke salah satu status internal: `PENDING`, `SUCCESS`, `FAILED`, `EXPIRED`, atau `CANCELED`.
14. Jika status raw provider tidak dikenal atau belum final, PB-19 mempertahankan Pending/unknown dan menjalankan inquiry bila diperlukan; status unknown tidak boleh ditafsirkan sebagai Success.
15. Jika hasil valid `SUCCESS`, PB-19 menyimpan verification result, verified timestamp, provider reference, payment method snapshot, amount, currency dan status pada attempt; status history ditambah secara append-only.
16. Jika attempt sudah Success dan event yang masuk merupakan Pending/Failed lebih lama, PB-19 tidak menurunkan status; event dicatat stale/out-of-order.
17. Jika success datang setelah order expired/canceled, PB-19 tetap mencatat bahwa provider payment terverifikasi berhasil, tetapi menandai `late_payment=true` dan mengirim flagged event ke PB-17. PB-19 tidak melakukan fulfillment.
18. PB-19 membuat verified payment event/outbox message dengan unique event ID, order/attempt reference, amount, currency, status, verification timestamp, environment, source dan idempotency key.
19. Outbox publisher mengirim event ke PB-17 dan retry delivery jika downstream belum mengakui penerimaan. Unique event ID mencegah double effect.
20. PB-17 memvalidasi event dan memutuskan order transition. Jika order eligible, PB-17 melanjutkan fulfillment ke PB-16/PB-20; jika late/mismatch, order masuk review sesuai policy.
21. Pengguna melihat status terbaru melalui payment detail/riwayat. PB-19 menyediakan metadata receipt; PB-17 menggabungkannya dengan order snapshot dan invoice.

## 8. Main Flow C — Status Inquiry, Expiry, dan Riwayat

1. Pengguna membuka detail pembayaran dari halaman order/riwayat PB-17.
2. PB-17 meminta payment detail PB-19 berdasarkan order/attempt reference dan user session.
3. PB-19 memeriksa ownership dari order PB-17; user hanya dapat membaca transaksi sendiri.
4. PB-19 menampilkan attempt list, method label, amount, currency, status, paid timestamp jika verified, expiry dan safe provider reference.
5. Jika status masih Pending, sistem dapat menampilkan tombol **Perbarui Status** atau menjalankan scheduled inquiry sesuai rate limit/provider policy.
6. PB-19 melakukan status inquiry server-to-server, bukan menerima status dari client.
7. Respons inquiry melewati validasi reference, amount, currency, merchant/environment dan transition rules yang sama seperti webhook.
8. Jika provider menyatakan final status, PB-19 menambah status history dan menerbitkan verified/normalized status event sesuai kebutuhan.
9. Jika provider belum memberi kepastian, status tetap Pending dan pesan menjelaskan bahwa pembayaran sedang menunggu konfirmasi provider.
10. Jika expiry telah lewat dan provider mengonfirmasi expired/tidak ada pembayaran, attempt menjadi Expired. Jika provider belum dapat memastikan pembayaran, sistem tidak menandai expired secara spekulatif; lanjut inquiry/review.
11. PB-19 menyediakan payment metadata untuk receipt: attempt reference, method label, payment reference, amount, currency, paid timestamp dan status. PB-17 memasok order number, item, invoice dan order snapshot.

## 9. Main Flow D — Payment Operations dan Reconciliation

1. Payment Operations membuka dashboard transaksi melalui role PB-30 yang sesuai.
2. PB-19 menampilkan daftar attempt berdasarkan status, provider, environment, order number, nominal, aging, last event dan exception flags.
3. Operator memilih transaksi Pending lama, mismatch, duplicate event, provider timeout, late success atau status conflict.
4. Sistem memvalidasi permission, mencatat actor, reason dan correlation ID.
5. Operator menjalankan server-side inquiry atau meminta provider reconciliation berdasarkan reference yang tersedia.
6. Hasil inquiry dibandingkan dengan attempt, order reference, amount, currency, merchant account dan event history.
7. Jika hasil konsisten, PB-19 menerapkan normalized status sesuai transition rule dan menambahkan status history/review resolution.
8. Jika hasil masih tidak pasti, attempt tetap pada state aman dan kasus di-escalate; operator tidak boleh memaksa status Success tanpa bukti provider.
9. Jika late success atau mismatch ditemukan, PB-19 memberi flagged event ke PB-17 agar order masuk workflow review; entitlement tidak diaktifkan otomatis.
10. Semua tindakan operator, hasil inquiry dan resolusi dicatat pada audit PB-30/PB-19.

## 10. Alternative Flow

### AF-01 — Request initiation dikirim ulang dengan idempotency key sama
1. PB-19 menemukan idempotency key sama dengan request sebelumnya dan request payload inti identik.
2. PB-19 mengembalikan attempt existing dan instruction yang masih valid.
3. Tidak ada attempt atau provider transaction baru.

### AF-02 — Provider method berubah menjadi unavailable setelah dipilih
1. Revalidation PB-18 gagal karena method/provider mapping tidak aktif atau tidak ready.
2. PB-19 mengembalikan reason code `PAYMENT_METHOD_UNAVAILABLE`.
3. PB-17 meminta pengguna memilih metode lain. Order tetap berada pada lifecycle PB-17 selama masih valid.

### AF-03 — Provider mengembalikan Pending dengan instruksi valid
1. Payment request sukses dibuat pada provider, tetapi dana belum diterima.
2. PB-19 membuat attempt Pending dan menyimpan instruction.
3. Pengguna melanjutkan pembayaran pada kanal provider.

### AF-04 — Provider request timeout setelah request mungkin diterima
1. PB-19 tidak dapat mengetahui apakah provider telah membuat payment request.
2. Attempt tetap `PENDING` atau `INITIATION_UNKNOWN` sesuai internal state model.
3. PB-19 melakukan provider inquiry menggunakan merchant reference/idempotency key.
4. Provider request tidak diulang sampai hasil inquiry memastikan aman untuk retry.

### AF-05 — Pengguna membatalkan halaman/redirect pembayaran
1. Pengguna kembali ke OrcaPedia atau menutup halaman provider.
2. Tidak ada perubahan status hanya karena pengguna menutup browser.
3. PB-19 menunggu webhook atau melakukan inquiry. Status tetap Pending sampai provider menyatakan final state.

### AF-06 — Attempt gagal dan pengguna mencoba ulang
1. Provider menyatakan attempt Failed secara valid.
2. PB-19 mencatat status Failed dan history.
3. Jika order masih valid, PB-17 memperbolehkan pengguna memilih metode atau mencoba kembali.
4. PB-19 membuat attempt baru tanpa menghapus attempt lama.

### AF-07 — Instruksi payment expired, order masih aktif
1. Provider menyatakan instruction/attempt Expired.
2. PB-19 mencatat Expired.
3. Jika order PB-17 belum expired dan tidak ada payment success, PB-17 dapat meminta attempt baru pada order yang sama.
4. Attempt baru memiliki instruction dan expiry sendiri.

### AF-08 — Duplicate webhook
1. PB-19 menemukan dedupe key sudah diproses.
2. Event tidak menjalankan status transition atau outbox event baru.
3. Endpoint merespons sesuai protokol provider agar retry tidak terus berulang.

### AF-09 — Event datang tidak berurutan
1. Event dengan timestamp lebih lama diterima setelah status yang lebih baru.
2. PB-19 membandingkan provider sequence/timestamp dan state transition policy.
3. Status final tidak diturunkan; event ditandai stale/out-of-order.

### AF-10 — Provider tidak menyediakan event ID
1. Adapter membuat deterministic dedupe key dari stable reference, event type, merchant/environment dan sanitized payload hash.
2. Key disimpan dengan unique constraint.
3. Bila kombinasi tidak cukup untuk menjamin idempotency, event diarahkan ke review dan tidak memicu success event otomatis.

### AF-11 — Callback Pending diterima sebelum callback Success
1. PB-19 memverifikasi callback Pending dan menyimpan history.
2. Status tetap Pending.
3. Callback Success berikutnya diverifikasi sebagai transition yang diizinkan.

### AF-12 — Late Success untuk order yang expired/canceled
1. Provider callback Success valid diterima setelah order PB-17 terminal.
2. PB-19 menyimpan status payment yang faktual sebagai Success dan menandai `late_payment`.
3. PB-19 mengirim event flagged ke PB-17.
4. PB-17 menempatkan order dalam `REVIEW_REQUIRED`; tidak ada auto-fulfillment/refund dari PB-19.

### AF-13 — Payment receipt diminta sebelum status final
1. Pengguna membuka receipt saat status Pending.
2. PB-19 hanya menyajikan payment confirmation/status sementara, bukan bukti lunas.
3. Label “Belum dibayar/menunggu konfirmasi” ditampilkan; paid timestamp tidak diisi.

### AF-14 — Manual inquiry menemukan status final
1. Operator menjalankan inquiry dengan permission sah.
2. Provider mengembalikan status dan reference yang konsisten.
3. PB-19 memproses hasil melalui validator yang sama seperti callback dan menambah history.

### AF-15 — Sandbox/DEMO simulation
1. Environment telah dikonfigurasi sebagai SIMULATED.
2. Simulator menghasilkan event dengan source `SIMULATOR` dan environment `DEMO`.
3. PB-19 menandai seluruh response/riwayat DEMO.
4. Event tidak dapat dikonsumsi oleh production fulfillment subscriber.

### AF-16 — Provider mengirim status yang tidak dikenal
1. Adapter tidak mengenali raw provider status.
2. Event disimpan sebagai unknown/unmapped dan attempt tidak menjadi Success.
3. PB-19 menjalankan inquiry atau mengeskalasi ke operations untuk pemetaan status.

### AF-17 — Pengguna memiliki beberapa attempt untuk satu order
1. PB-19 menampilkan attempt terbaru dan histori attempt sebelumnya.
2. Jika satu attempt telah Success, initiation attempt lain untuk order yang sama ditolak.
3. Attempt lain yang masih Pending ditandai untuk cancellation/inquiry sesuai kemampuan provider; jika ada hasil pembayaran ganda, kasus masuk review.

### AF-18 — Receipt diakses dari riwayat order
1. PB-17 memvalidasi pemilik order.
2. PB-19 mengembalikan payment status dan reference yang aman.
3. PB-17 menyatukan payment data dengan order item/invoice snapshot dan menampilkan receipt.

## 11. Exception Flow

### EF-01 — Order tidak ditemukan atau tidak dapat diverifikasi
1. PB-19 tidak dapat memperoleh order otoritatif dari PB-17.
2. Initiation ditolak; tidak ada provider request.
3. Exception dicatat dengan correlation ID.

### EF-02 — Order bukan milik pengguna yang diminta
1. User reference tidak cocok dengan owner order.
2. Initiation/detail request ditolak tanpa mengungkap data order pihak lain.
3. Security event dicatat.

### EF-03 — Order sudah completed/canceled/expired
1. PB-19 mendeteksi order terminal.
2. Attempt baru ditolak.
3. Jika event lama masih datang, jalankan AF-12/reconciliation sesuai hasil verifikasi.

### EF-04 — Amount atau currency mismatch pada initiation
1. Amount/currency dari request berbeda dari order snapshot.
2. PB-19 menolak request dan tidak memanggil provider.
3. PB-17 diminta menyegarkan order context bila relevan.

### EF-05 — Payment method/configuration tidak valid
1. PB-18 menyatakan method inactive, mapping revoked, unsupported atau stale.
2. PB-19 menolak initiation dengan reason code.
3. Tidak ada attempt provider aktif yang dibuat.

### EF-06 — Secret manager tidak tersedia atau secret tidak ditemukan
1. PB-19 gagal memperoleh provider credential.
2. Provider request tidak dikirim.
3. Error dicatat tanpa credential; operations diberi alert.

### EF-07 — Provider menolak create payment request
1. Provider mengembalikan error yang terverifikasi.
2. PB-19 menyimpan safe error code/category dan status Failed jika provider memastikan transaksi tidak dibuat.
3. Jika hasil tidak pasti, status tetap Pending/unknown dan dilakukan inquiry.

### EF-08 — Provider timeout tanpa status pasti
1. Response provider timeout dan tidak dapat dipastikan apakah request berhasil diterima.
2. Attempt tidak ditandai Failed secara spekulatif.
3. Inquiry dijalankan sebelum retry untuk menghindari duplicate payment.

### EF-09 — Callback signature/authenticity invalid
1. Validasi security gagal.
2. Event tidak diproses dan tidak mengubah payment attempt.
3. Rejection tercatat dalam security monitoring tanpa raw secret/payload sensitif.

### EF-10 — Merchant/provider/environment mismatch
1. Callback berasal dari merchant account atau environment yang tidak terhubung ke attempt.
2. PB-19 menolak event dan memberi alert/review flag.
3. Tidak ada status Success atau verified event.

### EF-11 — Provider reference tidak ditemukan
1. Event terautentikasi tetapi provider reference tidak cocok dengan attempt mana pun.
2. Event masuk unmatched-event queue/review.
3. Tidak ada payment success yang dikirim ke PB-17.

### EF-12 — Order reference, amount atau currency mismatch pada callback
1. Event gagal business matching.
2. PB-19 menyimpan event sebagai mismatch/rejected dan mengaitkan reference yang tersedia.
3. Attempt tidak menjadi Success; operations melakukan inquiry/reconciliation.

### EF-13 — Duplicate payment pada beberapa attempt
1. Dua provider transaction pada order yang sama menunjukkan pembayaran berhasil.
2. PB-19 tidak mengirim fulfillment event ganda; semua bukti dicatat.
3. Order dikirim ke PB-17 sebagai exception/review untuk penanganan sesuai kebijakan refund/duplicate charge yang akan ditetapkan.

### EF-14 — Verified event tidak dapat dikirim ke PB-17
1. Outbox publisher gagal mengirim event karena PB-17/downstream unavailable.
2. Outbox message tetap tersimpan sebagai pending delivery dan dicoba ulang dengan backoff.
3. Unique event ID memastikan delivery berulang tidak menghasilkan double fulfillment.

### EF-15 — Status provider bertentangan dengan terminal status internal
1. Event menunjukkan status yang bertentangan dengan terminal state.
2. PB-19 tidak melakukan downgrade atau overwrite.
3. Attempt ditandai reconciliation required; payment operations memeriksa provider status resmi.

### EF-16 — Provider status tidak dapat dipetakan
1. Raw status baru/tidak dikenal diterima.
2. Adapter tidak mengasumsikan Success/Failed.
3. Attempt tetap aman dan event masuk review/status mapping backlog.

### EF-17 — Permission admin tidak cukup
1. Operator mencoba melihat detail terbatas atau menjalankan manual resolution tanpa permission.
2. Sistem menolak aksi dan mencatat access denial.
3. Tidak ada perubahan pada payment status/history.

## 12. Postconditions

### 12.1 Jika initiation berhasil
- Payment attempt tersimpan dengan unique reference, order linkage, amount/currency, method/provider snapshot, environment, status dan expiry.
- Payment instruction tersedia untuk attempt tersebut dengan akses terbatas dan expiry jelas.
- PB-17 menerima data attempt/instruction untuk menampilkan kepada pengguna.

### 12.2 Jika provider payment terverifikasi Success
- Payment attempt memiliki status Success, verification timestamp, provider reference dan hasil validasi.
- Provider event dan status history tercatat serta deduplikasi.
- Satu verified event diterbitkan ke PB-17 secara idempotent.
- PB-19 tidak mengubah order lifecycle dan tidak mengaktifkan entitlement.

### 12.3 Jika pembayaran belum berhasil/final
- Status tetap Pending, Failed, Expired atau Canceled sesuai bukti provider.
- Tidak ada entitlement yang diberikan.
- User dapat melihat status dan langkah berikutnya sesuai policy.

### 12.4 Jika terjadi mismatch/exception
- Event dan exception metadata tersimpan untuk investigasi.
- Status tidak dipaksa menjadi Success.
- Kasus dapat masuk manual review/reconciliation dengan audit trail.

## 13. Business Rules yang Berlaku

- **BR-28:** Pembayaran subscription atau konten OrcaPedia dipisahkan dari pembayaran pembelian unit penyertaan reksa dana.
- **BR-29:** Metode pembayaran direncanakan QRIS, VA BCA, Mandiri, BRI, BNI, Bank Jago, GoPay dan ShopeePay; kanal yang aktif mengikuti provider dan konfigurasi PB-18.
- **BR-30:** Hanya metode aktif dan didukung payment gateway sesuai konfigurasi/perjanjian yang boleh digunakan.
- **BR-31:** Status pembayaran minimum Pending, Success, Failed, Expired, Canceled.
- **BR-32:** Subscription/konten hanya dapat diaktifkan setelah notifikasi pembayaran valid dan terverifikasi server-side.
- **BR-33:** Notifikasi payment harus idempotent.
- **BR-34:** Amount, currency, order reference dan status harus cocok sebelum pembayaran ditetapkan berhasil.
- **BR-35:** Pengguna memperoleh bukti/riwayat transaksi yang dapat ditelusuri.
- PB-17 memiliki order lifecycle; PB-19 memiliki payment status; dua lifecycle tidak boleh digabungkan.
- PB-19 menerbitkan verified event ke PB-17; PB-17 memutuskan order transition dan fulfillment orchestration.
- DEMO/SIMULATED tidak boleh tercampur dengan LIVE.

## 14. Mermaid Flowchart

```mermaid
flowchart TD
    A([Mulai: PB-17 meminta payment initiation]) --> B[Validasi request, identity, idempotency]
    B --> C{Order valid dan eligible?}
    C -- Tidak --> X1[Tolak initiation; kirim reason ke PB-17]
    C -- Ya --> D[Ambil amount/currency dari PB-17]
    D --> E[Revalidasi method dan provider mapping PB-18]
    E --> F{Metode siap dan cocok?}
    F -- Tidak --> X2[Tolak; minta pilih metode lain]
    F -- Ya --> G{Idempotency key sudah ada?}
    G -- Ya --> H[Kembalikan attempt existing]
    G -- Tidak --> I[Buat payment attempt]
    I --> J[Ambil secret dari secret manager]
    J --> K[Kirim create-payment request ke provider]
    K --> L{Respons provider pasti?}
    L -- Timeout/unknown --> M[Set Pending/unknown; jalankan inquiry]
    L -- Error pasti --> N[Catat Failed/error aman]
    L -- Berhasil --> O[Simpan instruction dan provider reference]
    O --> P[Set Pending; kirim instruction ke PB-17]
    P --> Q([Pengguna membayar di kanal provider])
    Q --> R[Provider mengirim webhook/callback]
    R --> S[Verifikasi signature, merchant dan environment]
    S --> T{Authenticity valid?}
    T -- Tidak --> X3[Reject event; security log]
    T -- Ya --> U[Dedupe event dan cocokkan attempt/reference]
    U --> V[Validasi order reference, amount, currency, status]
    V --> W{Semua cocok?}
    W -- Tidak --> X4[Flag mismatch; manual review]
    W -- Ya --> Y[Map status provider ke status internal]
    Y --> Z{Status internal?}
    Z -- Pending --> ZA[Catat Pending; tunggu event/inquiry]
    Z -- Failed/Expired/Canceled --> ZB[Catat status; tidak ada entitlement]
    Z -- Success --> ZC[Catat verified Success dan history]
    ZC --> ZD{Order masih eligible?}
    ZD -- Tidak --> ZE[Flag late payment; kirim review event PB-17]
    ZD -- Ya --> ZF[Publikasikan verified event secara idempotent]
    ZF --> ZG[PB-17 evaluasi order dan fulfillment PB-16/PB-20]
    ZA --> ZH[User melihat status/refresh]
    ZB --> ZH
    ZE --> ZH
    ZG --> ZH
    ZH --> ZI([Selesai])
```

## 15. Catatan Implementasi untuk Vibe Coder

1. Payment provider harus diintegrasikan melalui adapter/interface; jangan hard-code asumsi satu provider atau seluruh channel tersedia.
2. Buat contract internal `CreatePaymentAttempt`, `PaymentAttemptCreated`, `ProviderPaymentEventReceived`, `PaymentVerified`, dan `PaymentStatusChanged` yang versioned.
3. Gunakan server-to-server communication; browser hanya menerima display instruction dan status read model.
4. Signature verification dilakukan pada raw request bytes sesuai dokumentasi provider sebelum parsing/normalisasi payload bila spesifikasi provider mengharuskan demikian.
5. Idempotency perlu unique constraint pada initiation key dan provider event dedupe key; publication ke PB-17 menggunakan transactional outbox.
6. Jangan menganggap timeout sama dengan Failed. Lakukan inquiry menggunakan merchant reference sebelum retry create request.
7. Simpan sanitized allowlist payload summary/hash, bukan raw provider webhook body secara default.
8. Payment instruction yang memuat VA number/token/QR payload disimpan terpisah, terenkripsi, dan hanya dapat dibaca pemilik transaksi selama valid.
9. Provider status mapping harus dapat dikonfigurasi/versioned per adapter. Status baru yang tidak dikenal harus fail-safe, bukan dianggap Success.
10. Jangan panggil PB-16/PB-20 langsung dari PB-19. Verified event → PB-17 → fulfillment owner.
11. Jangan mengubah order menjadi Completed pada PB-19. Order Completed memerlukan fulfillment acknowledgement PB-16/PB-20 sesuai PB-17.
12. Refund/chargeback belum termasuk baseline; siapkan extensibility tanpa mengklaim fitur tersebut tersedia.
13. Pisahkan sandbox/live endpoint, credentials, merchant ID, webhook signing key, databases/records, dan downstream consumer policies.
