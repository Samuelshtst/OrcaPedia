# UF-17: Subscription Checkout & Order Management

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-17 |
| ID Product Backlog | PB-17 |
| Nama fitur | Subscription Checkout & Order Management |
| Urutan prioritas | 18 dari 30 |
| Aktor utama | Pengguna OrcaPedia yang membeli subscription atau konten Level 3 satuan |
| Aktor pendukung | PB-03, PB-15, PB-16, PB-18, PB-19, PB-20, PB-30 |
| Trigger | Pengguna mengonfirmasi paket berbayar atau purchase intent Level 3 untuk melanjutkan checkout |
| Output utama | Order tersimpan, payment status dapat ditelusuri, dan order Completed setelah fulfillment entitlement terkonfirmasi |
| Database | 3 entitas baru: `orders`, `order_items`, `order_status_history` |
| Dokumen terkait | US-17, DT-17, PRD §5.5, §5.9, BR-21, BR-26, BR-28–BR-35; PB-15, PB-16, PB-18, PB-19, PB-20, PB-30 |

## 2. Tujuan User Flow

Menjelaskan proses checkout dari pemilihan sumber transaksi, validasi kelayakan dan harga, penyajian order summary, konfirmasi pengguna, pembuatan order/item snapshot dan invoice, pemilihan metode aktif, payment initiation PB-19, verified payment event, fulfillment ke PB-16/PB-20, hingga riwayat order dan receipt. Flow juga menjelaskan retry, cancellation, expiry, mismatch, late success, serta administrasi order.

PB-17 memiliki order lifecycle dan order snapshot. PB-18 memiliki metode pembayaran; PB-19 memiliki payment attempt/status serta provider callback; PB-16 dan PB-20 memiliki entitlement. `COMPLETED` hanya diberikan setelah fulfillment acknowledgement.

## 3. Aktor dan Tanggung Jawab

| Aktor/Sistem | Tanggung jawab |
|---|---|
| Pengguna | Memilih transaksi, meninjau order summary, menyetujui terms, memilih metode, membayar, dan memeriksa riwayat order. |
| PB-03 | Autentikasi dan session validation. |
| PB-15 | Menyediakan package version, harga, billing interval, benefit, dan terms. |
| PB-16 | Memvalidasi purchase intent konten Level 3 serta membuat purchased entitlement setelah payment success. |
| PB-17 | Membuat order, item, snapshot, order status, order history, checkout orchestration, dan receipt view. |
| PB-18 | Menyediakan metode pembayaran yang aktif dan dapat digunakan. |
| PB-19 | Membuat payment attempt/instruction, memverifikasi callback, serta mengirim payment event tepercaya. |
| PB-20 | Memvalidasi subscription action, mengaktifkan subscription dan mengelola lifecycle. |
| PB-30 | RBAC admin, audit, dan compliance control. |

## 4. Preconditions

1. User telah login dan sesi masih valid melalui PB-03.
2. Jika order subscription, package version PB-15 berstatus published/effective; PB-20 menyetujui subscription action `NEW`, `RENEWAL`, atau `UPGRADE`.
3. Jika order content purchase, purchase intent berasal dari PB-16; PB-16 memastikan unit Level 3 eligible, offer published, user Basic aktif, dan ownership belum aktif.
4. Harga, currency, terms, benefit dan nama item dapat diambil dari service sumber secara server-side.
5. Pengguna dapat melihat order summary sebelum order dikonfirmasi.
6. Untuk payment initiation, PB-18 memiliki minimal satu metode aktif dan PB-19 tersedia.
7. Idempotency key tersedia untuk request create order dan payment initiation.
8. Order belum expired/cancelled dan belum memiliki payment success terverifikasi yang sudah diproses.

## 5. Trigger

- Pengguna menekan **Lanjut ke Checkout** dari paket subscription berbayar.
- Pengguna Basic aktif menekan **Beli Satuan** pada satu learning unit Level 3 melalui PB-16.
- Pengguna menekan **Perpanjang Manual** pada subscription yang eligible.
- Pengguna mengonfirmasi upgrade segera setelah disclosure tanpa prorata ditampilkan.
- PB-19 mengirim verified payment event atau PB-16/PB-20 mengirim fulfillment acknowledgment.
- Pengguna membuka riwayat/detail order atau meminta receipt.

## 6. Main Flow A — Subscription Checkout

1. Pengguna membuka katalog paket PB-15 dan memilih paket berbayar.
2. Pengguna menekan **Lanjut ke Checkout**.
3. PB-17 memvalidasi sesi user melalui PB-03; sesi tidak valid diarahkan ke AF-01.
4. PB-17 meminta PB-20 memvalidasi subscription action (`NEW`, `RENEWAL`, atau `UPGRADE`) dan eligibility user.
5. PB-20 mengembalikan action yang diperbolehkan serta subscription context yang relevan.
6. PB-17 mengambil ulang package version dari PB-15 menggunakan `packageVersionId`; PB-17 tidak menggunakan amount/benefit dari client sebagai nilai otoritatif.
7. PB-17 memvalidasi package version published, effective date, currency, billing interval, dan status tersedia untuk order baru.
8. PB-17 menyusun order summary berisi nama paket, harga, periode satu bulan kalender, snapshot benefit utama, tindakan subscription, total, dan terms.
9. Jika action `UPGRADE`, PB-17 menampilkan disclosure: paket baru aktif setelah verified payment dan activation PB-20; paket lama berakhir pada saat aktivasi baru dan tidak ada prorata otomatis pada baseline.
10. Jika action `RENEWAL`, PB-17 menampilkan bahwa perpanjangan manual dan masa baru akan dihitung PB-20.
11. Pengguna membaca order summary, menyetujui terms, dan mengonfirmasi order.
12. PB-17 membuat record `orders` dengan order type `SUBSCRIPTION`, status `CREATED`, nomor order unik, user, total, currency, expiry, idempotency key, terms accepted timestamp, dan subscription action.
13. PB-17 membuat satu `order_items` dengan quantity 1, package version reference, package snapshot, price, benefit snapshot, dan terms snapshot.
14. PB-17 menulis status awal pada `order_status_history` dalam transaksi database yang sama.
15. PB-17 menerbitkan satu invoice/billing statement dengan nomor unik, issue timestamp, due timestamp, dan isi berdasarkan order/item snapshot. Invoice bukan faktur pajak.
16. PB-17 mengambil daftar metode pembayaran yang aktif dari PB-18.
17. Sistem menampilkan metode pembayaran yang tersedia; metode tidak aktif/tidak didukung tidak ditampilkan.
18. Pengguna memilih metode pembayaran.
19. PB-17 meneruskan order ID, amount, currency, user ID, payment method reference, expiry, dan idempotency key ke PB-19.
20. PB-19 membuat payment attempt dan mengembalikan status serta instruksi pembayaran/redirect.
21. PB-17 memperbarui order menjadi `AWAITING_PAYMENT` dan menambahkan history event.
22. Sistem menampilkan invoice dan instruksi pembayaran dari PB-19 beserta nomor order, nominal, status, dan batas waktu.
23. Pengguna menyelesaikan pembayaran di kanal yang disediakan provider.
24. PB-19 menerima callback/webhook dan memverifikasi signature, order reference, amount, currency, serta status secara server-side.
25. PB-19 mengirim verified success event ke PB-17.
26. PB-17 memeriksa idempotency, order reference, user, nominal, currency, status, expiry, dan apakah order belum terminal.
27. Jika valid, PB-17 mengubah order menjadi `PAYMENT_CONFIRMED`, menambah status history, lalu mengubah menjadi `FULFILLMENT_PENDING` ketika dispatch ke PB-20 dilakukan.
28. PB-17 mengirim perintah fulfillment subscription ke PB-20 beserta order/item, package version, subscription action, snapshot terms/benefit, verified payment event, dan idempotency key.
29. PB-20 mengaktifkan subscription sesuai lifecycle/action dan mengembalikan fulfillment acknowledgment serta subscription reference.
30. PB-17 memvalidasi acknowledgment PB-20 dan mengubah order menjadi `COMPLETED`.
31. Sistem menyajikan detail order, invoice, dan receipt yang memuat snapshot transaksi serta status subscription yang dibaca dari PB-20.
32. Pengguna dapat membuka riwayat transaksi untuk menelusuri order tersebut.

## 7. Main Flow B — Single Content Purchase Checkout

1. Pengguna membuka detail learning unit Level 3 di PB-13.
2. PB-13/PB-16 memeriksa eligibility; hanya pengguna Basic dengan subscription aktif yang mendapat CTA pembelian satuan.
3. Pengguna memilih **Beli Satuan**.
4. PB-16 membuat purchase intent dan meneruskannya ke PB-17 dengan `userId`, `learningUnitId`, `purchaseOfferVersionId`, dan idempotency key.
5. PB-17 meminta PB-16 memvalidasi ulang user, Level 3 unit, offer version, harga, terms, purchase availability, serta belum adanya purchased ownership aktif.
6. PB-17 mengambil data offer dan price snapshot dari PB-16; client tidak memasok harga final.
7. PB-17 menyusun order summary dengan nama learning unit, semua media yang termasuk dalam unit, one-time purchase scope, harga, IDR, dan ketentuan My Library.
8. Pengguna menyetujui terms dan mengonfirmasi order.
9. PB-17 membuat satu order `CONTENT_PURCHASE` dan satu order item dengan quantity 1, `learningUnitId`, purchase offer version reference, snapshot harga/terms, serta nomor order.
10. PB-17 mencatat status awal `CREATED` dan menerbitkan invoice/billing statement unik dari order snapshot.
11. PB-17 mengambil metode pembayaran aktif dari PB-18.
12. Pengguna memilih metode; PB-17 meminta payment initiation ke PB-19.
13. PB-19 mengembalikan payment attempt/instruction dan PB-17 mengubah order menjadi `AWAITING_PAYMENT`.
14. Pengguna membayar; PB-19 memverifikasi callback server-side.
15. PB-19 mengirim verified success event ke PB-17.
16. PB-17 memvalidasi event dan mencatat status `PAYMENT_CONFIRMED`.
17. PB-17 mengubah status menjadi `FULFILLMENT_PENDING` dan mengirim purchase fulfillment command ke PB-16.
18. PB-16 membuat purchased entitlement untuk pasangan user dan canonical `learningUnitId` dan mengembalikan acknowledgment.
19. PB-17 mengubah order menjadi `COMPLETED` setelah acknowledgment valid.
20. My Library PB-16 menampilkan purchased entitlement aktif; PB-13 membuka seluruh media yang dipetakan pada satu learning unit.
21. PB-17 menyajikan invoice dan receipt dari snapshot order serta data payment PB-19.

## 8. Main Flow C — Riwayat Order, Invoice, dan Receipt

1. Pengguna login dan membuka menu **Riwayat Transaksi**.
2. PB-17 mengambil daftar order berdasarkan `userId` dari sesi aktif; order user lain tidak dapat dibaca.
3. Sistem menampilkan order number, tanggal, tipe transaksi, item, total, currency, dan order status.
4. Sistem meminta PB-19 untuk payment status/payment reference terkait dan menampilkan status pembayaran tanpa menyimpannya sebagai status order PB-17.
5. Pengguna memilih satu order.
6. PB-17 menampilkan item dan snapshot historis yang tidak berubah meskipun harga/benefit saat ini sudah berbeda.
7. Pengguna dapat membuka invoice/billing statement yang diterbitkan saat order dibuat; invoice menggunakan snapshot order dan bukan faktur pajak.
8. Jika receipt tersedia, sistem membentuk tampilan printable/downloadable menggunakan order snapshot dan informasi pembayaran aman dari PB-19.
9. Pengguna dapat kembali ke daftar order atau membuka status fulfillment/subscription/My Library melalui tautan modul pemilik.

## 9. Alternative Flow

### AF-01 — Sesi Tidak Valid

1. PB-17 mendeteksi sesi tidak ada/kedaluwarsa.
2. Sistem tidak membuat order.
3. Pengguna diarahkan ke PB-03 untuk Login/Register dengan return path ke item checkout.
4. Setelah login, user mengulangi validasi dan summary; tidak menggunakan harga dari state lama tanpa refresh server-side.

### AF-02 — Harga atau Versi Penawaran Berubah sebelum Order Dibuat

1. PB-17 menemukan package/offer version yang dilihat sebelumnya tidak lagi effective atau harganya berubah.
2. PB-17 tidak memakai harga lama dari client.
3. Sistem mengambil versi terbaru dari PB-15/PB-16.
4. Pengguna menerima order summary terbaru dan harus menyetujui ulang.

### AF-03 — Metode Pembayaran Tidak Tersedia

1. PB-18 mengembalikan daftar aktif kosong atau metode pilihan pengguna tidak aktif.
2. PB-17 tidak membuat payment attempt dengan metode tersebut.
3. Sistem menampilkan pesan dan metode aktif lain jika tersedia.
4. Order tetap `CREATED` selama masih valid; jika tidak ada metode sampai expiry, order dapat dibatalkan/expired.

### AF-04 — Payment Attempt Failed dan Retry

1. PB-19 memberi tahu bahwa satu payment attempt Failed.
2. PB-17 tetap menampilkan order `AWAITING_PAYMENT` selama order belum expired/cancelled dan belum ada success event.
3. Pengguna memilih metode aktif lain atau mengulang attempt sesuai kebijakan PB-19.
4. PB-19 membuat payment attempt baru dalam order yang sama.
5. Payment status setiap attempt tetap dicatat PB-19; PB-17 tidak membuat payment record kedua.

### AF-05 — Payment Attempt Expired tetapi Order Masih Eligible untuk Retry

1. PB-19 mengonfirmasi payment instruction expired.
2. PB-17 meminta PB-19 mengecek apakah masih ada attempt/payment success lain untuk order yang sama.
3. Jika tidak ada success dan order belum melewati order expiry, pengguna dapat memulai payment attempt baru.
4. Jika order expiry telah lewat, sistem menjalankan AF-11 untuk membuat order baru.

### AF-06 — Payment Canceled oleh Pengguna

1. PB-19 mengirim status Canceled untuk attempt terkait.
2. PB-17 menampilkan status pembayaran Canceled pada riwayat attempt dari PB-19.
3. Order tetap AWAITING_PAYMENT jika masih dapat dicoba ulang.
4. Tidak ada entitlement yang diaktifkan.

### AF-07 — Manual Renewal Subscription

1. Pengguna membuka subscription aktif/akan berakhir melalui PB-20.
2. Pengguna menekan **Perpanjang Manual**.
3. PB-20 memvalidasi bahwa renewal diperbolehkan dan mengembalikan package version/action renewal.
4. PB-17 membuat checkout subscription dengan `subscriptionAction=RENEWAL`.
5. Setelah payment success dan fulfillment ack PB-20, order menjadi COMPLETED dan masa baru dihitung PB-20.
6. Tidak ada auto-renewal yang dilakukan oleh PB-17.

### AF-08 — Upgrade Subscription

1. Pengguna memilih paket yang lebih tinggi.
2. PB-20 menyatakan upgrade eligible dan immediate.
3. PB-17 menampilkan package lama, package baru, harga penuh, tanpa prorata, dan efek bahwa paket lama berakhir saat paket baru aktif.
4. Pengguna menyetujui disclosure.
5. PB-17 membuat order UPGRADE.
6. Pembayaran diverifikasi PB-19 dan PB-20 mengaktifkan paket baru.

### AF-09 — Downgrade Subscription

1. Pengguna memilih paket lebih rendah.
2. PB-20 menjelaskan downgrade berlaku pada akhir periode berjalan.
3. PB-17 tidak membuat paid order baru.
4. PB-20 menjadwalkan perubahan dan menyediakan status/konfirmasi jadwal kepada user.

### AF-10 — Pembatalan Order Sebelum Pembayaran

1. Pengguna meminta cancel order saat status CREATED atau AWAITING_PAYMENT.
2. PB-17 memeriksa ulang PB-19 untuk memastikan belum ada payment success.
3. Jika belum ada success dan tidak ada state provider yang menunggu rekonsiliasi, order menjadi CANCELLED.
4. Sistem mencatat reason code dan status history, lalu instruksi payment terkait dibatalkan melalui PB-19 jika didukung.

### AF-11 — Order Expired dan Pengguna Memulai Ulang

1. Order lama berstatus EXPIRED dan tidak ada verified success.
2. Sistem menolak payment attempt baru untuk order lama.
3. Pengguna kembali ke paket/learning unit dan memulai checkout baru.
4. PB-17 mengambil ulang harga/terms sumber dan membuat order baru dengan ID serta idempotency key baru.

### AF-12 — Subscription Purchase Pertama

1. Pengguna Free memilih Basic/Plus/Premium.
2. PB-20 memvalidasi bahwa paid subscription baru dapat dimulai.
3. PB-17 membuat order `NEW`; default Free tidak memerlukan checkout berbayar.
4. Setelah verified success, PB-20 mengaktifkan subscription.

### AF-13 — Receipt untuk Order Historis

1. Pengguna memilih order lama dari riwayat.
2. PB-17 mengambil snapshot order yang tersimpan saat transaksi.
3. Payment reference/status diambil dari PB-19 jika tersedia.
4. Receipt dibentuk tanpa menggunakan harga katalog saat ini.

### AF-14 — Phase 1 Simulated Checkout

1. Environment memiliki flag simulasi yang ditentukan server/admin.
2. PB-17 membuat order dengan `checkout_mode=SIMULATED` atau environment marker setara.
3. Sistem menampilkan label DEMO/SIMULASI pada order summary dan halaman hasil.
4. Payment result disediakan simulator terotorisasi, bukan parameter bebas dari browser user.
5. Event simulasi ditandai sebagai simulated dan tidak dikirim ke production fulfillment/payment gateway.
6. Data simulasi dipisahkan dari transaksi produksi.

### AF-15 — Konten Sudah Dibeli/Entitlement Sudah Ada

1. PB-16 menolak purchase intent karena user telah memiliki ownership aktif.
2. PB-17 tidak membuat order.
3. Sistem mengarahkan pengguna ke My Library.

### AF-16 — Payment Success tetapi Fulfillment Belum Dikonfirmasi

1. PB-19 mengirim verified success event yang valid.
2. PB-17 mengubah order menjadi PAYMENT_CONFIRMED dan FULFILLMENT_PENDING.
3. PB-16/PB-20 belum mengirim acknowledgment.
4. UI menampilkan **Pembayaran terverifikasi — hak akses sedang diproses**.
5. Background retry mengirim ulang fulfillment command dengan idempotency key yang sama; order belum COMPLETED.

### AF-17 — Receipt/Order History setelah Subscription Berakhir

1. Pengguna membuka order subscription yang sebelumnya Completed.
2. PB-17 tetap menampilkan snapshot order sebagai histori.
3. Status subscription terkini diambil dari PB-20 dan ditampilkan terpisah dari order status.
4. Expiry subscription tidak mengubah order Completed menjadi Failed.

### AF-18 — Order Ditemukan melalui Idempotency Key

1. Client mengirim request create order ulang karena timeout.
2. PB-17 menemukan order dengan user dan idempotency key sama.
3. Jika payload intent sama, PB-17 mengembalikan order existing.
4. Jika payload berbeda, request ditolak dengan `ORDER_IDEMPOTENCY_CONFLICT`.

## 10. Exception Flow

### EF-01 — Package Version Tidak Ditemukan/Tidak Efektif

1. PB-15 mengembalikan not found, retired, paused, atau effective date tidak valid.
2. PB-17 membatalkan create order sebelum menyimpan order.
3. Sistem menampilkan paket tidak tersedia dan meminta pengguna kembali ke katalog.

### EF-02 — Purchase Offer atau Learning Unit Tidak Valid

1. PB-16/PB-11 menyatakan unit/offer tidak valid, bukan Level 3, atau unpublished/unavailable.
2. PB-17 menolak create order.
3. Tidak ada order/item/payment attempt yang dibuat.

### EF-03 — User Tidak Eligible untuk Subscription Action

1. PB-20 menolak NEW/RENEWAL/UPGRADE karena state subscription atau action tidak sesuai.
2. PB-17 tidak membuat order.
3. Sistem menampilkan pesan eligibility dan tautan kembali ke pengelolaan subscription.

### EF-04 — Purchase Intent Tidak Eligible

1. PB-16 menyatakan user bukan Basic aktif, entitlement sudah dimiliki, atau offer tidak tersedia.
2. PB-17 tidak membuat order content purchase.
3. Sistem menawarkan jalur yang sesuai: preview, redeem kredit Plus, Premium access, atau My Library.

### EF-05 — Harga/Total Mismatch dari Client

1. Client mengirim price/total/benefit yang tidak sesuai server-side source.
2. PB-17 mengabaikan field client dan menghitung ulang.
3. Jika total summary yang sudah disetujui berubah, PB-17 meminta konfirmasi ulang dan tidak membuat order dari persetujuan lama.

### EF-06 — PB-18 Tidak Tersedia

1. PB-17 tidak dapat mengambil active payment methods.
2. Sistem mempertahankan order CREATED jika masih berlaku.
3. Pengguna diberi informasi untuk mencoba kembali; payment attempt tidak dibuat.

### EF-07 — PB-19 Payment Initiation Timeout/Failure

1. PB-19 tidak mengembalikan payment attempt yang dapat dipastikan.
2. PB-17 tidak menganggap pembayaran dimulai/sukses.
3. PB-17 melakukan query status berdasarkan idempotency key sebelum mencoba ulang.
4. Jika attempt tidak ada, pengguna dapat retry; jika status belum pasti, order ditahan untuk reconciliation.

### EF-08 — Payment Event Signature atau Source Tidak Valid

1. PB-17 menerima event yang bukan berasal dari kanal tepercaya PB-19 atau verifikasi asal tidak valid.
2. Event ditolak dan dicatat sebagai security/audit event.
3. Order dan entitlement tidak diubah.

### EF-09 — Payment Amount/Currency/Order Reference Mismatch

1. PB-19 verified event tidak cocok dengan order snapshot, atau PB-17 menemukan mismatch pada kontrak.
2. PB-17 tidak meneruskan fulfillment.
3. Event masuk REVIEW_REQUIRED dan reconciliation queue dengan reason code yang jelas.

### EF-10 — Payment Success Datang setelah Order Expired/Canceled

1. PB-17 menemukan state terminal ketika success event diterima.
2. PB-17 tidak melakukan auto fulfillment.
3. Order ditandai REVIEW_REQUIRED (status history mempertahankan status sebelumnya).
4. PB-19/operational workflow diminta melakukan rekonsiliasi/payment reversal jika perlu.

### EF-11 — Duplicate Payment Success Event

1. PB-17 menerima eventId yang sudah pernah diproses.
2. Unique event/correlation reference dan idempotency mencegah transisi ulang.
3. PB-17 mengembalikan hasil pemrosesan sebelumnya tanpa membuat order/fulfillment baru.

### EF-12 — Fulfillment PB-16/PB-20 Gagal atau Timeout

1. PB-19 telah memverifikasi payment success.
2. PB-17 mencatat PAYMENT_CONFIRMED/FULFILLMENT_PENDING.
3. PB-16/PB-20 gagal atau timeout.
4. PB-17 tidak menandai COMPLETED.
5. Retry dilakukan dengan idempotency key sama; jika tetap gagal, masuk REVIEW_REQUIRED/reconciliation sesuai hasil pengecekan.

### EF-13 — User Mengakses Order Milik Pengguna Lain

1. User mengirim order ID yang bukan miliknya.
2. PB-17 membandingkan owner user dengan sesi aktif.
3. Request ditolak tanpa mengungkap detail order dan security event dapat dicatat.

### EF-14 — Database Transaction Create Order Gagal

1. Pembuatan order/item/history tidak dapat commit seluruhnya.
2. Seluruh transaksi database di-rollback.
3. Tidak ada order setengah jadi atau item orphan.
4. Client menerima error dan dapat mengulang menggunakan idempotency key yang sama.

### EF-15 — Expiry Race Condition

1. Expiry job akan mengubah order menjadi EXPIRED pada saat payment success event mungkin sedang diproses.
2. PB-17 mengunci/serialisasi perubahan order dan memeriksa payment status latest ke PB-19.
3. Jika success verified lebih dulu, order bergerak ke PAYMENT_CONFIRMED.
4. Jika expiry valid lebih dulu, late success masuk REVIEW_REQUIRED.
5. Dua transisi yang berlawanan tidak boleh commit bersamaan.

### EF-16 — Refund/Reversal setelah Order Completed

1. PB-19 mengirim refund/chargeback/reversal event terverifikasi.
2. PB-17 mempertahankan histori order dan mencatat event/adjustment melalui status history atau reference yang ditentukan.
3. PB-17 berkoordinasi dengan PB-16/PB-20 untuk suspension/revocation sesuai pemilik entitlement dan kebijakan yang disetujui.
4. Receipt/history menampilkan status koreksi yang dapat ditelusuri; order/payment tidak dihapus fisik.

### AF-19 — Invoice Ditampilkan Kembali

1. Pengguna membuka order detail atau invoice dari riwayat transaksi.
2. PB-17 memeriksa bahwa order dimiliki pengguna yang sedang login.
3. PB-17 membentuk kembali invoice dari header dan item snapshot yang tersimpan.
4. Payment status/informasi pembayaran aman diambil dari PB-19; invoice historis tidak mengikuti harga katalog terbaru.
5. Invoice dapat ditampilkan atau dicetak kembali.

## 11. Postconditions

### 11.1. Jika Order Completed

1. Order dan satu order item tersimpan dengan snapshot komersial immutable.
2. Payment success telah diverifikasi PB-19.
3. Fulfillment berhasil dikonfirmasi PB-16 atau PB-20.
4. Order status `COMPLETED` dan status history lengkap.
5. Receipt/riwayat transaksi dapat ditampilkan.
6. Hak akses aktual dibaca dari PB-16/PB-20, bukan dari client atau `orders`.

### 11.2. Jika Pending/Failed/Expired/Canceled

1. Payment status berasal dari PB-19.
2. Entitlement belum diberikan kecuali terdapat sumber akses lain yang sah (misalnya purchase/Subscription existing).
3. Order tetap dapat ditelusuri melalui riwayat status.
4. Instruksi retry/order baru diberikan sesuai state dan expiry.

### 11.3. Jika Review Required

1. Tidak ada auto fulfillment.
2. Bukti referensi order/payment dan alasan mismatch tetap tersimpan.
3. Kasus tersedia bagi petugas dengan permission PB-30 untuk rekonsiliasi.
4. Seluruh tindakan koreksi dicatat.

## 12. Business Rules

| Kode | Aturan |
|---|---|
| PB17-BR-01 | Satu order baseline memiliki satu order item dengan quantity 1. |
| PB17-BR-02 | Order type hanya SUBSCRIPTION atau CONTENT_PURCHASE. |
| PB17-BR-03 | Harga/benefit/terms divalidasi ulang dari PB-15/PB-16 dan disimpan sebagai snapshot. |
| PB17-BR-04 | Order/payment/entitlement memiliki ownership terpisah; PB-17 tidak menyimpan payment status sebagai sumber kebenaran. |
| PB17-BR-05 | Payment status minimum milik PB-19: Pending, Success, Failed, Expired, Canceled. |
| PB17-BR-06 | Verified success harus cocok order/user/amount/currency/order reference sebelum fulfillment. |
| PB17-BR-07 | Payment success tidak sama dengan order Completed; Completed menunggu PB-16/PB-20 ack. |
| PB17-BR-08 | Payment attempt Failed boleh retry pada order yang belum expired/canceled. |
| PB17-BR-09 | Event/fulfillment/idempotency mencegah duplikasi. |
| PB17-BR-10 | Late success untuk order terminal masuk REVIEW_REQUIRED dan tidak auto-fulfill. |
| PB17-BR-11 | Renewal manual; auto-renew tidak aktif tanpa consent. |
| PB17-BR-12 | Upgrade immediate setelah verified payment dan activation, no prorata baseline; downgrade scheduled PB-20. |
| PB17-BR-13 | Checkout layanan OrcaPedia bukan transaksi subscription/redemption unit reksa dana. |
| PB17-BR-14 | Phase 1 simulation harus diberi label DEMO/SIMULASI. |
| PB17-BR-15 | Order expiry mengikuti provider instruction expiry atau default order expiry yang dikonfigurasi. |
| PB17-BR-16 | Order history, invoice, dan receipt mempertahankan snapshot historis. |

## 13. Mermaid Flowchart

```mermaid
flowchart TD
    A([Mulai: pengguna pilih paket/konten]) --> B{Sesi valid?}
    B -- Tidak --> C[Login/Register via PB-03]
    C --> B
    B -- Ya --> D{Jenis order?}
    D -- Subscription --> E[Validasi action PB-20 dan package version PB-15]
    D -- Content purchase --> F[Validasi purchase intent dan offer PB-16]
    E --> G{Eligibility dan offer valid?}
    F --> G
    G -- Tidak --> X[Order ditolak; tampilkan alasan]
    G -- Ya --> H[Susun order summary dari sumber server-side]
    H --> I{Pengguna setuju?}
    I -- Tidak --> J([Checkout dihentikan; tidak ada order])
    I -- Ya --> K[Buat order + satu order item + snapshot + history + invoice]
    K --> L[Ambil metode aktif PB-18]
    L --> M{Metode tersedia?}
    M -- Tidak --> N[Order CREATED; coba kembali sebelum expiry]
    M -- Ya --> O[PB-19 membuat payment attempt/instruction]
    O --> P{Payment event terverifikasi?}
    P -- Pending/Failed/Canceled --> Q{Order masih dapat dicoba?}
    Q -- Ya --> L
    Q -- Tidak --> R[Order EXPIRED/CANCELLED; tanpa entitlement]
    P -- Mismatch/late success --> S[REVIEW_REQUIRED; rekonsiliasi]
    P -- Success cocok --> T[Order PAYMENT_CONFIRMED]
    T --> U[Order FULFILLMENT_PENDING]
    U --> V{Order type?}
    V -- Subscription --> W[PB-20 aktivasi subscription]
    V -- Content --> Y[PB-16 aktivasi purchased entitlement]
    W --> Z{Fulfillment ACK sukses?}
    Y --> Z
    Z -- Tidak --> AA[Retry idempotent / REVIEW_REQUIRED]
    Z -- Ya --> AB[Order COMPLETED; invoice, receipt & history tersedia]
    AB --> AC([Selesai])
    X --> AC
    J --> AC
    R --> AC
    S --> AC
    AA --> AC
```

## 14. Catatan Konsistensi Antardokumen

1. Nama dan jumlah entitas harus sama dengan DT-17: `orders`, `order_items`, `order_status_history`.
2. Flow memakai satu order item baseline, IDR, dan order status terpisah dari payment status.
3. Payment method aktif berasal dari PB-18; payment attempt/status/verified event berasal dari PB-19.
4. Content purchase intent dan entitlement milik PB-16; subscription activation/lifecycle milik PB-20.
5. Order `COMPLETED` hanya setelah fulfillment acknowledgment, bukan sekadar payment success.
6. Flowchart ini adalah diagram Mermaid utama; PNG pendamping harus merupakan render visual dari alur yang sama.
