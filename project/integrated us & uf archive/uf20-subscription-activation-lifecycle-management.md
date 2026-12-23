# UF-20: Subscription Activation & Lifecycle Management

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID Product Backlog | PB-20 |
| ID User Flow | UF-20 |
| Nama fitur | Subscription Activation & Lifecycle Management |
| Urutan prioritas | 21 dari 30 |
| Aktor utama | Pengguna OrcaPedia |
| Sistem utama | Subscription Service PB-20, Subscription Lifecycle Worker |
| Aktor/sistem terkait | PB-02, PB-15, PB-16, PB-17, PB-19, PB-21, PB-23, PB-30 |
| Dokumen terkait | US-20, DT-20, PRD §5.5, §5.9, BR-05, BR-11–BR-18, BR-21–BR-27 |

## 2. Tujuan User Flow

Mendefinisikan alur penetapan paket Free, aktivasi paid subscription setelah fulfillment request PB-17 yang tervalidasi, pencatatan periode, renewal manual, perubahan paket yang disetujui, pemberian kredit Level 3 Plus, entitlement evaluation, expiration, suspend/reinstate, dan penyediaan histori.

## 3. Aktor dan Sistem

| Aktor/Sistem | Peran pada flow |
|---|---|
| Pengguna | Melihat paket dan status; melakukan renewal manual melalui PB-17; tidak dapat menetapkan subscription state. |
| PB-02 | Mengirim event account activated/verified. |
| PB-15 | Menyediakan package catalog, package version, benefit, interval, dan terms. |
| PB-17 | Mengirim fulfillment command setelah order/payment eligible dan menerima fulfillment acknowledgement. |
| PB-19 | Menjadi sumber payment verification yang digunakan PB-17; tidak berinteraksi langsung untuk aktivasi PB-20. |
| PB-20 | Mengelola subscription, period, lifecycle state, entitlement/credit grant dan event downstream. |
| PB-12/PB-13/PB-16/PB-21/PB-23 | Meminta entitlement/credit sesuai domain masing-masing. |
| Lifecycle Worker | Menangani reminder, expiry, grant expiry, retry, dan reconciliation. |
| Admin/Operations PB-30 | Melakukan tindakan suspend/reinstate/koreksi dengan permission dan audit. |

## 4. Preconditions

1. Pengguna telah memiliki akun yang statusnya eligible/ACTIVE untuk layanan personal.
2. `users` dan user identity dimiliki PB-02; PB-20 hanya memakai referensi user ID.
3. Paket dan versi paket tersedia/valid dari PB-15. Paket Free harus telah ditetapkan sebagai default yang disetujui.
4. Untuk paid activation, order PB-17 harus bertipe `SUBSCRIPTION`, memiliki item `SUBSCRIPTION_PACKAGE`, status eligible untuk fulfillment, dan payment success telah diverifikasi PB-19.
5. Fulfillment command PB-17 harus memuat event ID/idempotency key, order/item reference, user, subscription action, package version, environment, snapshot komersial/terms, dan correlation ID.
6. Untuk upgrade, policy effective date dan adjustment harus telah ditentukan dan disetujui; tanpa itu request tidak diproses otomatis.
7. PB-20 dan dependency downstream tersedia atau mekanisme retry/outbox aktif.
8. Admin action harus memiliki authentication, role, permission, dan reason yang valid melalui PB-30.

## 5. Trigger

- Event akun ACTIVE/verified dari PB-02 untuk assignment Free.
- Fulfillment command `NEW`, `RENEWAL`, atau `UPGRADE` dari PB-17 setelah payment verified dan order eligible.
- Waktu `ends_at` period subscription yang mendekat/tercapai.
- Permintaan entitlement dari PB-08/PB-12/PB-13/PB-16/PB-21/PB-23.
- Permintaan manual renewal yang dimulai pengguna melalui PB-17 (aktivasi tetap menunggu fulfillment).
- Perintah suspend, reinstate, atau koreksi yang berwenang melalui admin workflow PB-30.
- Scheduled reconciliation untuk memastikan state projection, period, ledger, dan downstream event sinkron.

## 6. Main Flow

### 6.1 Main Flow A — Penetapan Paket Free Default

1. Pengguna menyelesaikan registrasi/verifikasi sampai status akun menjadi ACTIVE melalui PB-02.
2. PB-02 menerbitkan event `UserAccountActivated` dengan user ID, event ID, environment, dan timestamp.
3. PB-20 menerima event dan memeriksa signature/identity antar-service serta idempotency key.
4. PB-20 memeriksa apakah user telah memiliki subscription assignment current/active.
5. Jika assignment belum ada, PB-20 meminta package catalog PB-15 untuk package code `FREE` dan version yang berlaku.
6. PB-20 memvalidasi bahwa package version Free aktif, harga nol, access term `NO_EXPIRY`, dan benefit sesuai katalog.
7. PB-20 membuat record user subscription jenis FREE dengan status ACTIVE dan reference package version; tidak membuat paid period, order, payment, atau credit ledger.
8. PB-20 menulis subscription status history `CREATED/ASSIGNED_FREE` dan transactional outbox event.
9. Event subscription updated dikirim ke PB-08/dashboard dan entitlement consumers yang memerlukan status package.
10. Pengguna melihat paket Free pada halaman akun/subscription.

### 6.2 Main Flow B — Aktivasi Subscription Baru (NEW)

1. Pengguna memilih Basic, Plus, atau Premium melalui katalog PB-15 dan memulai checkout PB-17.
2. PB-17 membuat order dan item snapshot berdasarkan package version resmi PB-15.
3. PB-19 memproses pembayaran; PB-19 memverifikasi pembayaran secara server-side dan mengirim verified payment event ke PB-17.
4. PB-17 memvalidasi event payment dan mengubah order ke fulfillment pending sesuai order lifecycle.
5. PB-17 mengirim `FulfillSubscriptionOrder` ke PB-20 dengan action `NEW`, order/item reference, user, package version, verified payment reference, amount/currency/terms snapshot, environment dan idempotency key.
6. PB-20 memvalidasi caller/service identity, environment, idempotency, order type, subscription item, user ownership dan package version.
7. PB-20 memeriksa bahwa order telah dinyatakan eligible oleh PB-17 dan bahwa verified payment reference/source event tersedia untuk paid order.
8. PB-20 meminta PB-15 memeriksa package version dan benefits; package version harus sama dengan version pada order snapshot.
9. PB-20 memastikan tidak ada paid subscription aktif yang bertentangan dengan aksi NEW; jika ada, request ditolak atau masuk review sesuai aturan plan change.
10. PB-20 memeriksa waktu efektif, billing interval satu bulan, currency, dan terms snapshot.
11. PB-20 membuat atau mengubah user subscription dari Free ke paid package, dengan status ACTIVE dan renewal mode MANUAL.
12. PB-20 membuat subscription period pertama dengan `starts_at`, `ends_at`, sequence, package version dan source order/payment references.
13. Jika paket Plus, PB-20 membuat satu ledger grant Level 3 sebanyak tiga kredit untuk period tersebut; unique key mencegah grant duplikat.
14. Jika paket Basic, Plus, atau Premium, PB-20 menyusun entitlement snapshot/resolved benefits dari PB-15 untuk downstream consumer. FFS session count tidak dibuat di PB-20.
15. PB-20 menulis status history dan membuat lifecycle event/outbox secara atomik dengan perubahan subscription/period/ledger.
16. PB-20 mengembalikan `FulfillmentAcknowledged` ke PB-17 dengan result, subscription ID, period ID, effective dates dan event correlation.
17. PB-17 memvalidasi acknowledgement lalu menyelesaikan order menjadi COMPLETED.
18. PB-08/dashboard dan entitlement consumers memperbarui tampilan/status akses.
19. Pengguna melihat paket aktif, masa berlaku, benefit, serta renewal mode manual.

### 6.3 Main Flow C — Renewal Manual

1. Pengguna membuka halaman subscription dan melihat paket serta `ends_at` periode aktif.
2. Pengguna memilih renewal manual melalui jalur PB-17; pengguna dapat memilih renewal paket yang diizinkan pada kebijakan produk.
3. PB-17 membuat order baru dengan action `RENEWAL`, package version dan terms snapshot.
4. PB-19 memproses dan memverifikasi pembayaran.
5. Setelah payment verified, PB-17 mengirim fulfillment command `RENEWAL` ke PB-20.
6. PB-20 memvalidasi order, user, package version, action, verified payment reference, idempotency dan renewal eligibility.
7. Jika subscription masih aktif dan versi paket sama, PB-20 menetapkan awal period baru tepat setelah akhir period berjalan.
8. Jika subscription telah expired, PB-20 menggunakan effective time yang dinyatakan contract PB-17/PB-20 sebagai awal period baru; akses baru aktif setelah fulfillment sukses.
9. PB-20 membuat period sequence berikutnya dan menghubungkannya ke source order.
10. Untuk Plus, PB-20 memberikan grant baru tiga kredit untuk period baru; saldo dari period sebelumnya tidak dibawa.
11. PB-20 mempertahankan renewal mode MANUAL; tidak membuat auto charge/schedule.
12. PB-20 mencatat history, menerbitkan event renewal, dan mengirim acknowledgement ke PB-17.
13. PB-17 menandai order COMPLETED setelah fulfillment acknowledgement valid.
14. Pengguna melihat periode baru dan benefit yang berlaku.

### 6.4 Main Flow D — Expiration dan Pencabutan Benefit

1. Lifecycle worker mengambil subscription paid yang period-nya mendekati `ends_at` atau telah melewati `ends_at`.
2. Worker memeriksa state subscription, period aktif, timezone/UTC timestamp dan keberadaan period berikutnya yang valid.
3. Jika mendekati expiry, sistem mengirim reminder berdasarkan jadwal yang dikonfigurasi; reminder tidak membuat order/payment.
4. Jika `now >= ends_at` dan tidak ada period lanjutan yang eligible, entitlement service langsung menganggap subscription tidak aktif.
5. Lifecycle worker mengubah subscription/period projection menjadi EXPIRED secara idempotent.
6. Sisa kredit Level 3 Plus pada period tersebut ditutup/ditandai EXPIRED; tidak ada rollover.
7. PB-20 menerbitkan event `SubscriptionExpired` melalui outbox.
8. PB-08 memperbarui dashboard, PB-12/PB-13 memeriksa entitlement terbaru, PB-21 menonaktifkan akses FFS Lab berbasis paket, dan PB-23 melakukan hal serupa untuk benefit Advanced Simulation sesuai kontrak.
9. Entitlement konten satuan/My Library PB-16 tidak dihapus atau dicabut.
10. Pengguna melihat status expired dan dapat memulai renewal manual melalui PB-17.

### 6.5 Main Flow E — Pemeriksaan Entitlement dan Kredit Plus

1. Modul terkait menerima permintaan akses atau redemption untuk user tertentu.
2. Modul memanggil PB-20 dengan user ID, benefit code, resource/learning unit reference, context, dan idempotency key bila ada redemption.
3. PB-20 memeriksa subscription current, status ACTIVE, period yang berlaku, package version, dan waktu server.
4. PB-20 meminta/mengevaluasi benefit version dari PB-15 atau cache versioned yang valid.
5. Untuk Basic, Plus, Premium, PB-20 mengembalikan akses Level 2 unlimited selama subscription aktif sesuai package benefit.
6. Untuk Premium, PB-20 mengembalikan hak Level 3/FFS Lab full sesuai benefit; PB-21 tetap menegakkan session/workspace policy.
7. Untuk Plus, PB-20 mengembalikan Level 2 unlimited dan limit FFS Lab; PB-21 menghitung sesi aktual.
8. Untuk Plus Level 3, PB-20 membaca ledger period aktif dan menghitung saldo kredit secara konsisten.
9. Jika PB-16 meminta redemption, PB-20 mengunci saldo/ledger pada transaksi yang sesuai, memeriksa kredit tersedia, lalu menambah ledger debit secara idempotent.
10. PB-20 mengembalikan entitlement/credit decision; PB-16 tetap membuat purchased-content ownership jika redemption berhasil.
11. Pengguna memperoleh akses hanya setelah modul pemilik resource menyelesaikan authorization/fulfillment.

### 6.6 Main Flow F — Suspend/Reinstate dan Admin Review

1. Admin/Operations membuka subscription case melalui admin console.
2. PB-30 memeriksa role, permission, maker-checker requirement, dan scope user/subscription.
3. Admin memasukkan action, reason code, evidence/reference, effective time, serta approval bila diwajibkan.
4. PB-20 memvalidasi bahwa subscription dapat di-suspend/reinstate dan tidak melanggar period/transaction integrity.
5. PB-20 menerapkan perubahan state secara atomik, menulis status history dan transactional outbox.
6. Entitlement service langsung menerapkan state baru untuk keputusan akses.
7. Audit trail PB-30 menyimpan actor, permission, reason dan correlation ID.
8. Pengguna menerima informasi status sesuai kebijakan komunikasi produk.

## 7. Alternative Flow

### AF-01 — Event akun ACTIVE diterima ulang
Event yang telah diproses dikenali dari event ID/idempotency key. Sistem mengembalikan acknowledgement tanpa membuat Free assignment kedua.

### AF-02 — Akun telah mempunyai subscription current
PB-20 tidak menimpa paid subscription menjadi Free. Sistem memeriksa state existing dan menutup event sebagai no-op/reconciliation.

### AF-03 — Package version Free belum tersedia
PB-20 gagal membuat assignment dan menandai retryable configuration error. User tidak diberi package version yang tidak valid secara default.

### AF-04 — Akun eligible dibuat saat package version Free berganti
PB-20 memakai versi Free yang efektif pada waktu assignment. Assignment existing tidak diubah retroaktif.

### AF-05 — Payment Success verified, tetapi PB-17 belum mengirim fulfillment
Subscription belum aktif sampai PB-17 menjalankan orchestration. PB-20 tidak membaca callback PB-19 langsung untuk aktivasi.

### AF-06 — PB-17 mengirim fulfillment request ulang
Idempotency berdasarkan source order/item/verified event memastikan hasil yang sama dikembalikan. Tidak ada period atau credit grant ganda.

### AF-07 — Order eligible tetapi package version sudah retired
Jika version masih sah untuk memenuhi order snapshot historis, PB-20 dapat memproses berdasarkan validasi PB-15 dan approved policy; jika tidak, masuk review. Version terbaru tidak menggantikan snapshot order.

### AF-08 — Pengguna sudah memiliki Free dan membeli Basic
PB-20 menutup/menggantikan Free assignment sesuai model current subscription dan membuat paid period; histori Free tetap disimpan.

### AF-09 — Pengguna mencoba membeli NEW ketika paid subscription masih aktif
Sistem menolak atau mengarahkan ke plan-change action yang didukung. Tidak membuat dua subscription aktif untuk user yang sama.

### AF-10 — Renewal dibayar sebelum masa aktif habis
Period baru disusun berurutan setelah `ends_at` period berjalan; akses current period tetap berlaku hingga boundary.

### AF-11 — Renewal dibayar setelah masa aktif habis
Subscription aktif kembali saat fulfillment berhasil pada effective time baru; tidak ada backdate kecuali ada instruksi koreksi yang disetujui.

### AF-12 — Renewal memakai package version berbeda
Request hanya diterima apabila PB-17 mengirim action dan perubahan paket yang diizinkan. Aksi Renewal yang tidak sesuai policy diarahkan ke review.

### AF-13 — Upgrade memiliki adjustment yang valid
PB-20 menerapkan action sesuai policy dan effective date/adjustment snapshot yang disetujui, menyimpan version transition di history.

### AF-14 — Upgrade tidak memiliki aturan prorata
PB-20 tidak menebak biaya, refund atau sisa masa aktif. Request ditolak/ditahan dan PB-17 menerima reason code.

### AF-15 — Plus period baru dimulai
Ledger grant tiga kredit Level 3 dibuat untuk period baru dengan unique period-benefit key.

### AF-16 — Kredit Plus period sebelumnya masih tersisa
Sisa kredit ditandai expired dan tidak dipindahkan ke period berikutnya.

### AF-17 — Premium mengakses Level 3
Entitlement Premium dievaluasi dari package benefit tanpa mengurangi credit ledger Plus.

### AF-18 — Pengguna Free mengakses Level 2
PB-20 tidak menghitung quota lima jam; status Free diberikan ke PB-12, yang menegakkan tiga unit per lima jam.

### AF-19 — FFS Lab dibuka pelanggan Plus
PB-20 memberikan limit entitlement tiga sesi; PB-21 memutuskan apakah session baru dapat dimulai dan mengurangi usage ledger-nya.

### AF-20 — FFS Lab dibuka pelanggan Premium
PB-20 memberikan full entitlement selama periode aktif; PB-21 tetap memberlakukan fair-use dan capacity guard.

### AF-21 — Lifecycle worker terlambat
Authorization tetap menggunakan timestamp server dan `ends_at`; worker hanya memperbarui projection/history/event ketika berjalan.

### AF-22 — Event expiry diproses dua kali
Worker memakai unique period/event key; status history dan expiry event tidak dibuat berulang.

### AF-23 — User tidak melakukan renewal
Pada expiry, subscription berakhir otomatis sesuai period end tanpa menciptakan order atau payment.

### AF-24 — Suspend sementara
Akses paid dinonaktifkan selama status SUSPENDED; period dates tidak diperpanjang otomatis sebagai kompensasi.

### AF-25 — Reinstate sebelum period berakhir
Admin berwenang melakukan reinstate; entitlement kembali mengikuti sisa periode yang valid.

### AF-26 — Reinstate setelah period berakhir
Status tidak diaktifkan kembali sebagai paid tanpa order/perpanjangan/approval yang berlaku.

### AF-27 — Reminder expiry gagal terkirim
Subscription state tidak berubah. Reminder dapat retry sesuai notification policy; kegagalan tidak memperpanjang period.

### AF-28 — Downstream consumer sedang unavailable
Outbox mempertahankan event dan mengulangi delivery. PB-20 tidak menggandakan activation/period.

### AF-29 — PB-16 meminta redemption kredit Plus
PB-20 memeriksa period, saldo, unit eligible dan idempotency sebelum debit; PB-16 tetap membuat ownership record.

### AF-30 — Pengguna mencoba redemption simultan di dua device
Transaksi ledger/locking/optimistic concurrency memastikan saldo tidak dapat dipakai dua kali melebihi tiga kredit.

### AF-31 — Admin melakukan koreksi kredit
Koreksi hanya menggunakan adjustment entry baru, reason dan approval; ledger lama tetap utuh.

### AF-32 — Pengguna membuka subscription history di perangkat lain
PB-20 mengambil status dari backend; data tidak bergantung pada local storage/device state.

## 8. Exception Flow

### EF-01 — User ID/event tidak valid
Event account activation ditolak dan security/operations log dibuat; tidak ada Free assignment.

### EF-02 — Event duplicate dengan payload berbeda
Jika idempotency key sama tetapi fingerprint berbeda, request ditolak sebagai conflict dan tidak mengubah subscription.

### EF-03 — Package version tidak ditemukan
Aktivasi dihentikan dengan `PACKAGE_VERSION_NOT_FOUND`; PB-17 menerima error/review acknowledgement.

### EF-04 — Package version tidak approved/published atau belum efektif
Tidak ada paid period/entitlement yang dibuat. Request masuk retry atau review berdasarkan status version.

### EF-05 — Order bukan milik user yang dikirim
PB-20 menolak fulfillment karena ownership mismatch.

### EF-06 — Order status tidak eligible
PB-20 menolak command bila PB-17 belum menandai order fulfillment pending/eligible.

### EF-07 — Payment reference/verified proof tidak tersedia untuk paid order
Aktivasi tidak dilakukan. PB-20 mengembalikan `PAYMENT_VERIFICATION_REQUIRED` ke PB-17.

### EF-08 — Source environment mismatch
DEMO event pada LIVE atau LIVE event pada sandbox yang tidak sesuai ditolak dan dicatat.

### EF-09 — Package version berbeda dengan order snapshot
Aktivasi dihentikan; PB-20 tidak memilih version terbaru sebagai fallback.

### EF-10 — NEW request bertabrakan dengan subscription aktif
Unique constraint/concurrency guard mencegah dua active assignments; command masuk conflict/review.

### EF-11 — Renewal period overlap
Jika period yang dihitung overlap atau sequence bertentangan, transaction rollback dan request direview; tidak mengubah start/end diam-diam.

### EF-12 — Calendar month calculation gagal/tidak terkonfigurasi
Period tidak dibuat sampai calendar rule dikonfigurasi; jangan fallback ke 30 hari.

### EF-13 — Upgrade policy tidak lengkap
Request tidak dieksekusi otomatis; tidak ada prorata/refund/adjustment asumtif.

### EF-14 — Unsupported DOWNGRADE action
Command ditolak sebagai `UNSUPPORTED_SUBSCRIPTION_ACTION`.

### EF-15 — Duplicate credit grant terdeteksi
Unique ledger key membuat insert kedua gagal sebagai duplicate yang aman; balance tetap satu grant.

### EF-16 — Kredit tidak cukup
Redemption ditolak tanpa debit ledger atau content entitlement.

### EF-17 — Concurrent redemption menyebabkan saldo berubah
Salah satu transaksi berhasil; transaksi lain mengulang baca saldo atau ditolak dengan insufficient/transaction conflict.

### EF-18 — Subscription expired saat request entitlement berlangsung
Entitlement diputus menggunakan server time; akses paid ditolak walaupun UI masih menampilkan status lama.

### EF-19 — Expiry worker gagal update database
Retry dilakukan; authorization tetap deny setelah `ends_at`; alert operations dibuat setelah ambang error.

### EF-20 — Outbox/database transaction gagal
Subscription/period/ledger tidak boleh terlihat setengah jadi. Seluruh write dalam transaction rollback atau dipulihkan lewat mekanisme transactional outbox.

### EF-21 — Downstream event terus gagal dikirim
Event tetap pending/retry/dead-letter sesuai kebijakan; subscription state tidak diduplikasi ketika delivery diulang.

### EF-22 — Admin tidak memiliki permission
Aksi suspend, reinstate, period correction atau credit adjustment ditolak dan dicatat.

### EF-23 — Maker-checker tidak terpenuhi
Perubahan berisiko tinggi tidak diterapkan sampai approval pihak berbeda tersedia.

### EF-24 — Cancellation/refund request belum memiliki policy
PB-20 tidak melakukan refund/prorata otomatis. Request diarahkan ke customer support/operations workflow sesuai kebijakan yang berlaku.

### EF-25 — Lifetime event/period tidak cocok dengan user/subscription
Request ditolak karena referential/ownership mismatch dan dikirim ke reconciliation queue.

### EF-26 — Provider payment success terlambat atau order telah ditandai review
PB-20 menunggu PB-17 mengonfirmasi order fulfillment eligible; late payment tidak mengaktifkan subscription secara langsung.

### EF-27 — Database/entitlement service unavailable
Read decision gagal tertutup untuk protected benefit (fail closed); event/command ditahan untuk retry, bukan diasumsikan aktif.

## 9. Postconditions

### 9.1 Jika berhasil
- Subscription assignment dan status tersimpan dengan ID yang unik.
- Paid period tercatat dengan start/end, sequence, package version dan source order reference.
- Status history dan benefit ledger (jika Plus) tersimpan secara konsisten.
- Subscription entitlement dapat dibaca oleh modul downstream melalui kontrak server-side.
- PB-17 menerima fulfillment acknowledgement untuk menyelesaikan order lifecycle.
- Lifecycle event/outbox tersedia untuk dashboard, learning modules, FFS Lab, dan simulation consumers.

### 9.2 Jika gagal
- Tidak ada subscription/period/credit grant yang aktif sebagian.
- Error/reason code dan correlation reference tersedia untuk retry, reconciliation atau review.
- Status order tetap dikelola PB-17; status payment tetap dikelola PB-19.
- Tidak ada konten satuan atau entitlement investasi yang berubah.

## 10. Business Rules yang Berlaku

- PRD BR-05: subscription memerlukan akun terdaftar dan autentikasi sesuai.
- PRD BR-11–BR-18: hak akses Level 1, Level 2, Level 3, kredit Plus dan Premium.
- PRD BR-21–BR-27: paket, FFS Lab, manual renewal, expiry, dan pemisahan paid subscription dari purchased content.
- PRD BR-28–BR-35: pembayaran layanan OrcaPedia dan server-side verified payment sebelum fulfillment.
- PB20-BR-01 sampai PB20-BR-26 pada US-20 menjadi aturan operasional rinci.

## 11. Flowchart (Mermaid)

```mermaid
flowchart TD
    A([Start]) --> B{Trigger?}
    B -->|Akun aktif| C[Terima UserAccountActivated]
    C --> D{Sudah ada assignment aktif?}
    D -->|Ya| E[No-op / reconciliation]
    D -->|Tidak| F[Ambil & validasi Free package version]
    F --> G[Buat Free assignment + history]
    G --> H[Publish subscription event]
    H --> Z([End])

    B -->|Fulfillment PB-17| I[Terima FulfillSubscriptionOrder]
    I --> J[Validasi caller, idempotency, order, user, environment]
    J --> K{Order eligible & payment verified?}
    K -->|Tidak| X[Reject / review]
    K -->|Ya| L[Validasi package version & order snapshot PB-15]
    L --> M{Action?}
    M -->|NEW| N[Validasi tidak ada paid active subscription]
    M -->|RENEWAL| O[Validasi renewal & hitung next period]
    M -->|UPGRADE| P{Upgrade policy & effective date approved?}
    M -->|Lainnya| X
    P -->|Tidak| X
    P -->|Ya| Q[Apply approved plan change]
    N --> R[Buat / update subscription]
    O --> R
    Q --> R
    R --> S[Buat subscription period]
    S --> T{Paket Plus?}
    T -->|Ya| U[Grant 3 Level 3 credits idempotently]
    T -->|Tidak| V[Skip credit grant]
    U --> W[Write history + outbox]
    V --> W
    W --> Y[ACK fulfillment ke PB-17]
    Y --> Z

    B -->|Entitlement request| AA[Validasi user & subscription period]
    AA --> AB{Paid subscription aktif?}
    AB -->|Tidak| AC[Return Free / deny paid benefit]
    AB -->|Ya| AD[Resolve benefit via PB-15]
    AD --> AE{Benefit credit?}
    AE -->|Ya| AF[Check / redeem Plus ledger]
    AE -->|Tidak| AG[Return package entitlement]
    AF --> AH[Return decision ke owner module]
    AG --> AH
    AC --> Z
    AH --> Z

    B -->|Expiry worker| AI[Load periods nearing/past ends_at]
    AI --> AJ{Period ended & no valid successor?}
    AJ -->|Tidak| AK[Reminder / no state change]
    AJ -->|Ya| AL[Deny paid entitlement; mark expired]
    AL --> AM[Expire unused Plus credits]
    AM --> AN[Write history + outbox]
    AN --> AO[Notify downstream consumers]
    AK --> Z
    AO --> Z

    B -->|Admin action| AP[RBAC + approval + reason check]
    AP --> AQ{Authorized?}
    AQ -->|Tidak| X
    AQ -->|Ya| AR[Apply suspend / reinstate / adjustment]
    AR --> AS[Write history + audit + outbox]
    AS --> Z
    X --> AT[Record reason / return error]
    E --> Z
    AT --> Z
```
