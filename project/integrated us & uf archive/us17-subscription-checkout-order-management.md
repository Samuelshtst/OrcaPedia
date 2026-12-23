# US-17: Subscription Checkout & Order Management

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID Product Backlog | PB-17 |
| ID User Story | US-17 |
| Nama fitur | Subscription Checkout & Order Management |
| Urutan prioritas | 18 dari 30 |
| Prioritas | Must |
| Fase | Phase 2; simulasi checkout dapat digunakan pada Phase 1 |
| Aktor utama | Pengguna OrcaPedia yang membeli subscription atau konten Level 3 satuan |
| Aktor pendukung | PB-03, PB-15, PB-16, PB-18, PB-19, PB-20, PB-30 |
| Kebutuhan database | Perlu — 3 entitas baru: `orders`, `order_items`, dan `order_status_history` |
| Dokumen terkait | PRD §5.5, §5.9, §6, §7.5, §8.4, §8.6; BR-21, BR-26, BR-28–BR-35; PB-15, PB-16, PB-18, PB-19, PB-20, PB-30 |

## 2. User Story

**Sebagai pengguna OrcaPedia, saya ingin membuat dan menyelesaikan checkout subscription atau pembelian konten edukasi melalui order summary yang transparan serta dapat melihat riwayat status order, agar saya dapat melakukan pembayaran layanan OrcaPedia dengan jelas, aman, dan dapat ditelusuri.**

## 3. Deskripsi Fitur

PB-17 mengelola proses komersial dari konfirmasi order sampai penyelesaian order. Fitur ini menerima konteks pembelian yang sah dari PB-15 untuk subscription atau PB-16 untuk pembelian satuan Level 3, mengambil ulang sumber harga/benefit secara server-side, menyusun order summary, membuat order dan order item, meneruskan permintaan pembayaran ke PB-19 dengan referensi metode pembayaran aktif dari PB-18, serta menampilkan status dan riwayat order kepada pengguna.

PB-17 adalah pemilik tunggal data order dan snapshot komersial transaksi OrcaPedia. Satu order baseline hanya berisi satu order item: satu versi paket subscription atau satu canonical learning unit Level 3. Struktur `order_items` tetap dibuat terpisah agar relasi, snapshot, pelaporan, dan evolusi ke multi-item pada masa depan tidak memerlukan perubahan konsep transaksi. Cart, bundle, voucher, promo code, dan multi-item checkout tidak termasuk baseline.

PB-17 juga menerbitkan invoice/billing statement untuk order yang dibuat. Invoice satu order dibentuk dari order header dan order item snapshot, memiliki nomor dan waktu penerbitan sendiri, dan tidak membutuhkan tabel invoice terpisah pada baseline. Invoice bukan faktur pajak. PB-17 tidak menjadi pemilik katalog paket/benefit (PB-15), penawaran pembelian konten dan purchased entitlement (PB-16), katalog metode pembayaran (PB-18), status pembayaran/gateway callback (PB-19), subscription dan activation (PB-20), atau entitlement konten (PB-16/PB-20). PB-17 tidak menyimpan data kartu, PIN, password bank, wallet secret, raw webhook, maupun credential pembayaran.

Untuk order subscription, PB-17 mendukung pembelian baru, renewal manual, dan upgrade segera setelah validasi aturan oleh PB-20. Downgrade yang dijadwalkan untuk akhir periode berjalan dikelola PB-20 dan tidak membuat tagihan checkout baru pada saat permintaan downgrade. Renewal bersifat manual; auto-renewal tidak aktif tanpa persetujuan eksplisit. Upgrade pada baseline berlaku setelah pembayaran sukses dan fulfillment dikonfirmasi PB-20; masa lama berakhir ketika paket baru aktif dan tidak ada prorata otomatis. Informasi ini wajib ditampilkan sebelum konfirmasi order.

Untuk konten satuan, PB-17 hanya menerima purchase intent valid dari PB-16 bagi pengguna Basic dengan subscription aktif. Satu order item mewakili satu `learning_unit_id` Level 3, bukan satu artikel/video. Free hanya memperoleh preview, Plus menggunakan kredit PB-20, dan Premium memperoleh akses penuh dari subscription tanpa order pembelian satuan.

Status pembayaran dan status order dibedakan. PB-19 memiliki status pembayaran `Pending`, `Success`, `Failed`, `Expired`, dan `Canceled`. PB-17 memiliki status siklus order sendiri dan hanya memperbaruinya berdasarkan event terverifikasi serta respons fulfillment. Pembayaran `Failed` pada satu payment attempt tidak otomatis menggagalkan order selama masih ada waktu dan kesempatan untuk mencoba metode/attempt lain.

Checkout Phase 1 dapat menggunakan simulasi yang secara jelas diberi label DEMO/SIMULASI dan tidak menarik dana sungguhan. Phase 2 menggunakan payment gateway yang terhubung melalui PB-18/PB-19. Kedua mode harus menggunakan kontrak order dan aturan validasi yang sama; status simulasi tidak boleh disajikan sebagai pembayaran riil.

## 4. Ruang Lingkup Fitur

### 4.1. Termasuk (In Scope)

1. Menerima checkout intent subscription dari PB-15/PB-20 dengan referensi versi paket yang dipublikasikan dan konteks tindakan subscription.
2. Menerima purchase intent konten Level 3 dari PB-16 dengan referensi versi offer yang dipublikasikan.
3. Memvalidasi ulang user, eligibility, status penawaran, item, harga, currency, terms, dan status entitlement melalui service pemilik.
4. Membuat order unik dengan nomor order, tipe order, user, total tagihan, currency, expiry, dan idempotency key.
5. Membuat satu order item dengan snapshot identitas produk, versi harga/benefit, jenis akses, kuantitas, harga satuan, dan nilai baris.
6. Menampilkan order summary sebelum pengguna mengonfirmasi pembuatan order.
7. Memastikan seluruh komponen harga, diskon, biaya layanan, pajak (jika berlaku), dan total ditampilkan secara transparan; nilai yang tidak berlaku disimpan nol.
8. Menyediakan alur pemilihan metode pembayaran aktif dari PB-18.
9. Meminta PB-19 membuat payment intent dan menyajikan instruksi/redirect pembayaran kepada pengguna.
10. Menampilkan status order dan status pembayaran yang bersumber dari modul pemilik masing-masing.
11. Mengelola lifecycle order `CREATED`, `AWAITING_PAYMENT`, `PAYMENT_CONFIRMED`, `FULFILLMENT_PENDING`, `COMPLETED`, `CANCELLED`, `EXPIRED`, dan `REVIEW_REQUIRED`.
12. Memproses event pembayaran terverifikasi dari PB-19 secara idempotent.
13. Meneruskan perintah fulfillment kepada PB-16 untuk konten satuan atau PB-20 untuk subscription.
14. Menandai order `COMPLETED` hanya setelah konfirmasi fulfillment dari service pemilik entitlement diterima.
15. Menangani payment attempt gagal, expired, dibatalkan, atau retry tanpa menciptakan order ganda secara tidak sengaja.
16. Menangani order yang dibatalkan atau expired tetapi menerima notifikasi sukses terlambat melalui status `REVIEW_REQUIRED` dan proses rekonsiliasi; tidak langsung memberikan entitlement.
17. Menampilkan daftar riwayat order, detail order, status terbaru, waktu perubahan status, dan bukti transaksi/receipt yang disusun dari snapshot order dan data pembayaran PB-19.
18. Menerbitkan nomor invoice/billing statement unik untuk setiap order dan menyediakan tampilan invoice yang dibentuk dari order header serta item snapshot.
19. Menyediakan tampilan receipt/printable order confirmation setelah payment success berdasarkan data order snapshot dan informasi pembayaran PB-19. Tidak membuat tabel invoice/payment baru pada baseline.
20. Mendukung checkout simulasi Phase 1 dan integrasi pembayaran nyata Phase 2 dengan penanda lingkungan yang jelas.
21. Menerapkan idempotency pada pembuatan order, pembuatan item, event pembayaran, dan permintaan fulfillment.
22. Mencatat perubahan status order secara append-only pada `order_status_history`.
23. Menggunakan RBAC PB-30 untuk operasi admin dan audit trail terpusat.
24. Menyediakan informasi masa berlaku order/invoice/payment instruction serta arahan untuk melanjutkan, mengulang, atau membuat order baru.

### 4.2. Tidak Termasuk (Out of Scope)

1. Mengelola master paket, harga, benefit, dan package version — PB-15.
2. Mengelola purchase offer konten, harga satuan, purchased entitlement, dan My Library — PB-16.
3. Mengelola subscription lifecycle, entitlement paket, renewal status, upgrade/downgrade scheduling, expiry, dan kredit Plus — PB-20.
4. Mengelola metode pembayaran, aktivasi channel, konfigurasi provider, dan daftar metode yang tersedia — PB-18.
5. Mengelola payment intent provider, payment attempt, callback/webhook mentah, signature verification, settlement, dan payment status — PB-19.
6. Memegang dana, membuka RDN, menerima pembayaran pembelian unit penyertaan reksa dana, atau memproses subscription/redemption reksa dana.
7. Menyimpan nomor kartu, CVV, PIN, password bank, wallet credentials, API key, raw provider payload, atau data rahasia pembayaran.
8. Mengaktifkan subscription atau purchased content entitlement secara langsung tanpa konfirmasi fulfillment dari PB-20/PB-16.
9. Menentukan benefit atau hak akses berdasarkan client state.
10. Mengubah harga setelah order dibuat; perubahan harga hanya berlaku pada order baru dan versi sumber yang baru.
11. Multi-item cart, bundle, kupon, voucher, campaign discount, referral discount, dan dynamic pricing pada baseline.
12. Multi-currency; mata uang baseline adalah IDR.
13. Auto-renewal dan recurring charge otomatis tanpa persetujuan eksplisit — PB-20.
14. Menentukan kebijakan refund, chargeback, kompensasi, dan dispute; PB-17 menyediakan referensi order serta lifecycle yang dapat direkonsiliasi bersama PB-19/PB-20/PB-16.
15. Membuat subscription, payment, payment method, purchase ownership, credit ledger, atau user table yang duplikatif.
16. Mengubah status transaksi menjadi sukses berdasarkan redirect browser, screenshot, upload bukti transfer, atau callback dari client.
17. Menerbitkan faktur pajak. Jika kewajiban dokumen pajak berlaku, bentuk dokumen dan prosesnya mengikuti ketentuan finance/legal terpisah; receipt order bukan otomatis faktur pajak.

## 5. Acceptance Criteria

### AC-01 — Checkout Subscription Dapat Dimulai
**Given** pengguna memilih paket berbayar yang tersedia, **When** ia melanjutkan ke checkout, **Then** PB-17 menerima referensi package version dan memvalidasi versi tersebut ke PB-15.

### AC-02 — Checkout Konten Hanya dari Purchase Intent Valid
**Given** pengguna meminta pembelian satuan, **When** PB-17 menerima purchase intent, **Then** intent harus berasal dari PB-16 dan mengacu pada satu learning unit Level 3 serta offer version yang valid.

### AC-03 — Sesi Pengguna Wajib Valid
**Given** pengguna belum login atau sesi berakhir, **When** ia mencoba membuat order, **Then** sistem meminta autentikasi melalui PB-03 dan tidak membuat order sebelum autentikasi berhasil.

### AC-04 — Eligibility Subscription Diperiksa Ulang
**Given** pengguna membuat order subscription baru, renewal, atau upgrade, **When** PB-17 memproses intent, **Then** PB-20 memvalidasi tindakan dan keadaan subscription agar tidak ada checkout yang bertentangan dengan lifecycle aktif.

### AC-05 — Eligibility Pembelian Konten Diperiksa Ulang
**Given** pengguna meminta order Level 3, **When** PB-17 memvalidasi intent, **Then** PB-16 mengonfirmasi pengguna berpaket Basic aktif dan belum memiliki purchased entitlement aktif untuk unit tersebut.

### AC-06 — Harga Tidak Dipercaya dari Client
**Given** client mengirim harga atau total berbeda dari sumber resmi, **When** order dibuat, **Then** PB-17 mengabaikan nilai client dan mengambil ulang harga server-side dari PB-15 atau PB-16.

### AC-07 — Versi Harga Dipertahankan
**Given** harga/benefit/terms suatu penawaran berubah setelah order dibuat, **When** pengguna membuka riwayat order, **Then** order tetap menampilkan snapshot versi dan nominal yang disetujui saat order dibuat.

### AC-08 — Order Summary Lengkap
**Given** sumber penawaran valid, **When** sistem menampilkan order summary, **Then** nama item, jenis akses, periode/ketentuan, harga, currency, diskon, biaya, pajak jika berlaku, dan total harus dapat dibaca sebelum konfirmasi.

### AC-09 — Konfirmasi Pengguna Terekam
**Given** order summary ditampilkan, **When** pengguna menyetujui dan mengonfirmasi order, **Then** server menyimpan timestamp persetujuan, versi terms, dan ringkasan yang disetujui.

### AC-10 — Satu Order Memiliki Satu Item pada Baseline
**Given** pengguna membuat checkout, **When** PB-17 membuat order, **Then** satu order hanya mempunyai satu order item pada baseline MVP.

### AC-11 — Kuantitas Selalu Satu
**Given** order untuk subscription atau satu learning unit dibuat, **When** item disimpan, **Then** quantity bernilai 1 dan client tidak dapat mengubahnya.

### AC-12 — Subscription Item Menyimpan Snapshot Paket
**Given** order bertipe subscription, **When** order item dibuat, **Then** item menyimpan referensi package version dan snapshot package code, nama paket, harga, periode, benefit, serta terms yang relevan.

### AC-13 — Content Item Menyimpan Snapshot Learning Unit
**Given** order bertipe content purchase, **When** order item dibuat, **Then** item menyimpan referensi purchase offer version dan canonical learning unit beserta nama, harga, currency, serta access scope.

### AC-14 — Total Dihitung Server-Side
**Given** order item dan komponen biaya sudah divalidasi, **When** total order dihitung, **Then** server menghitung subtotal, discount, fee, tax, dan grand total menggunakan integer minor unit/IDR tanpa floating-point.

### AC-15 — Tidak Ada Biaya Tersembunyi
**Given** ada biaya tambahan yang berlaku, **When** pengguna mengonfirmasi order summary, **Then** seluruh biaya tersebut ditampilkan dan termasuk dalam total sebelum persetujuan.

### AC-16 — Metode Pembayaran Berasal dari PB-18
**Given** order siap dibayar, **When** daftar metode ditampilkan, **Then** hanya metode aktif dan didukung yang dikembalikan PB-18 yang dapat dipilih.

### AC-17 — Payment Initiation Berasal dari PB-19
**Given** pengguna memilih metode pembayaran, **When** sistem membuat instruksi pembayaran, **Then** PB-17 meneruskan order reference, nominal, currency, dan payment method reference ke PB-19.

### AC-18 — Order Tidak Menyimpan Payment Status Duplikat
**Given** PB-19 memiliki payment attempt dengan status tertentu, **When** detail order ditampilkan, **Then** status pembayaran ditampilkan dari PB-19 dan tidak menjadi sumber kebenaran pembayaran kedua di PB-17.

### AC-19 — Status Order Berbeda dari Status Pembayaran
**Given** status pembayaran berubah, **When** PB-17 menerima event valid, **Then** PB-17 memperbarui status lifecycle order sesuai transisi yang diizinkan tanpa menyamakan seluruh status pembayaran dengan status order.

### AC-20 — Payment Pending Tidak Memberi Entitlement
**Given** PB-19 menyatakan payment attempt Pending, **When** order diperiksa, **Then** order tetap menunggu pembayaran dan tidak ada subscription atau content entitlement yang diaktifkan.

### AC-21 — Payment Failed Dapat Dicoba Kembali
**Given** satu payment attempt berstatus Failed tetapi order masih berlaku, **When** pengguna memilih metode/attempt lain yang aktif, **Then** PB-17 dapat memulai payment attempt baru pada order yang sama tanpa membuat order duplikat.

### AC-22 — Payment Expired Memperbarui Order Sesuai Konteks
**Given** payment instruction telah expired dan tidak ada payment success terverifikasi, **When** expiry dikonfirmasi PB-19, **Then** order dapat ditandai EXPIRED dan instruksi membuat order baru ditampilkan.

### AC-23 — Payment Canceled Tidak Memberi Akses
**Given** payment attempt dibatalkan, **When** event valid diterima, **Then** tidak ada entitlement yang diberikan dan order tetap dapat menunggu attempt lain selama masih valid.

### AC-24 — Verified Success Harus Cocok dengan Order
**Given** PB-19 mengirim verified success event, **When** PB-17 memproses event, **Then** order ID/reference, user, amount, currency, dan order status harus cocok sebelum order bergerak ke PAYMENT_CONFIRMED.

### AC-25 — Event Pembayaran Idempotent
**Given** event pembayaran yang sama diterima lebih dari sekali, **When** event diproses, **Then** hanya satu perubahan status order dan satu perintah fulfillment yang tercatat.

### AC-26 — Fulfillment Konten Dikirim ke PB-16
**Given** order content purchase telah PAYMENT_CONFIRMED, **When** order masuk fulfillment, **Then** PB-17 mengirim order item reference dan payment event reference ke PB-16 untuk membuat purchased entitlement.

### AC-27 — Fulfillment Subscription Dikirim ke PB-20
**Given** order subscription telah PAYMENT_CONFIRMED, **When** order masuk fulfillment, **Then** PB-17 mengirim package version, subscription action, order item, dan payment event reference ke PB-20.

### AC-28 — Order Completed Menunggu Fulfillment Ack
**Given** pembayaran telah sukses, **When** entitlement belum dikonfirmasi PB-16/PB-20, **Then** order tetap FULFILLMENT_PENDING dan tidak ditampilkan sebagai Completed.

### AC-29 — Konfirmasi Fulfillment Mengakhiri Order
**Given** PB-16/PB-20 mengonfirmasi entitlement berhasil dibuat/diaktifkan, **When** PB-17 memvalidasi acknowledgment, **Then** order berubah menjadi COMPLETED.

### AC-30 — Fulfillment Gagal Ditangani dengan Aman
**Given** pembayaran sudah sukses tetapi service entitlement gagal/timeout, **When** acknowledgment belum diterima, **Then** order tetap FULFILLMENT_PENDING atau REVIEW_REQUIRED sesuai hasil rekonsiliasi, dan retry fulfillment harus idempotent.

### AC-31 — Order Expired Tidak Dapat Dibayar untuk Fulfillment Normal
**Given** order telah EXPIRED, **When** payment success terlambat diterima, **Then** PB-17 tidak langsung mengirim fulfillment dan mengubah order menjadi REVIEW_REQUIRED untuk rekonsiliasi.

### AC-32 — Order Canceled Tidak Dapat Diaktifkan Otomatis
**Given** order telah CANCELLED, **When** late payment success diterima, **Then** sistem menempatkan transaksi pada REVIEW_REQUIRED dan tidak mengaktifkan entitlement otomatis.

### AC-33 — Cancellation Hanya Sebelum Pembayaran Sukses
**Given** order belum memiliki verified payment success, **When** pengguna meminta pembatalan dan tidak ada payment instruction yang sedang diproses secara irreversibel, **Then** sistem dapat membatalkan order dan mencatat alasan serta timestamp.

### AC-34 — Order Completed Tidak Dapat Dibatalkan dari Tombol Pengguna
**Given** order sudah COMPLETED, **When** pengguna mencoba cancel order biasa, **Then** sistem menolak tindakan dan mengarahkan ke kanal bantuan/refund policy jika tersedia.

### AC-35 — Upgrade Tanpa Prorata Ditampilkan
**Given** PB-20 mengonfirmasi pengguna mengajukan upgrade paket yang eligible, **When** PB-17 menampilkan order summary, **Then** pengguna diberi tahu bahwa paket baru aktif setelah verified payment, masa paket lama berakhir saat aktivasi baru, dan tidak ada prorata otomatis pada baseline.

### AC-36 — Renewal Manual
**Given** subscription akan atau telah berakhir, **When** pengguna memilih perpanjangan, **Then** pengguna harus mengonfirmasi renewal secara manual dan tidak ada recurring order/auto-charge otomatis.

### AC-37 — Downgrade Bukan Checkout Berbayar Langsung
**Given** pengguna menjadwalkan downgrade, **When** permintaan diproses, **Then** PB-17 tidak membuat order pembayaran langsung; PB-20 menjadwalkan perubahan pada akhir periode berjalan.

### AC-38 — Riwayat Order Dapat Ditelusuri
**Given** pengguna memiliki order sebelumnya, **When** ia membuka riwayat transaksi, **Then** sistem menampilkan nomor order, tanggal, item, total, order status, payment status dari PB-19, dan referensi receipt.

### AC-39 — Order Detail Menampilkan Snapshot Historis
**Given** harga paket atau konten telah berubah, **When** pengguna membuka order lama, **Then** nama, harga, currency, terms, dan item detail tetap menunjukkan snapshot transaksi.

### AC-40 — Invoice Diterbitkan untuk Setiap Order
**Given** order berhasil dibuat setelah pengguna menyetujui order summary, **When** PB-17 menyimpan order, **Then** sistem menerbitkan invoice/billing statement dengan nomor unik, tanggal penerbitan, detail item, nominal, currency, dan batas pembayaran; invoice dibentuk dari snapshot order dan bukan faktur pajak.

### AC-41 — Receipt Dibentuk dari Data Order dan Payment
**Given** pembayaran telah berhasil atau receipt order perlu dilihat, **When** pengguna membuka detail transaksi, **Then** sistem menyajikan receipt/printable confirmation dari order snapshot dan informasi pembayaran PB-19 tanpa menyimpan payment data duplikat.

### AC-42 — Purchase dan Subscription Tidak Mencampur Pembelian Reksa Dana
**Given** pengguna membayar layanan OrcaPedia, **When** order dibuat, **Then** tipe item hanya subscription atau konten edukasi dan tidak dapat mewakili pembelian unit penyertaan reksa dana.

### AC-43 — Mode Simulasi Diberi Label
**Given** lingkungan Phase 1 menggunakan simulated checkout/payment, **When** order dan receipt ditampilkan, **Then** semua halaman dan status terkait diberi label DEMO/SIMULASI dan tidak mengklaim pembayaran uang nyata.

### AC-44 — Idempotency Pembuatan Order
**Given** permintaan membuat order dikirim ulang dengan idempotency key sama oleh user yang sama, **When** server menerima request ulang, **Then** order sebelumnya dikembalikan dan tidak dibuat order baru.

### AC-45 — Snapshot Order Tidak Dapat Diubah Client
**Given** order sudah dibuat, **When** client mencoba mengubah item, quantity, price, terms, currency, atau total, **Then** server menolak perubahan dan mempertahankan snapshot yang telah disetujui.

### AC-46 — Status History Append-Only
**Given** status order berubah, **When** perubahan tersimpan, **Then** status sebelumnya tidak dihapus dan satu record history baru mencatat status asal, status tujuan, actor/source, timestamp, serta reason code.

### AC-47 — Order Unpaid yang Ditelantarkan Expired
**Given** order tidak dibayar hingga batas waktu yang disepakati provider atau batas checkout, **When** expiry dijalankan, **Then** order menjadi EXPIRED setelah validasi bahwa tidak ada payment success terverifikasi.

### AC-48 — Order Mismatch Masuk Review
**Given** event payment memiliki perbedaan order reference, user, amount, atau currency, **When** PB-17 menerima event, **Then** event ditolak dari jalur fulfillment, dicatat untuk investigasi, dan order terkait dapat ditandai REVIEW_REQUIRED.

### AC-49 — Audit dan Akses Admin
**Given** petugas melihat atau melakukan tindakan administratif atas order, **When** aksi diproses, **Then** RBAC PB-30 memvalidasi permission dan tindakan penting dicatat pada audit log tanpa menyimpan credential atau raw payment secret.

## 6. Business Rules

| Kode | Aturan |
|---|---|
| PB17-BR-01 | PB-17 adalah source of truth untuk order dan order item OrcaPedia. |
| PB17-BR-02 | Satu order baseline berisi tepat satu order item dengan quantity 1. |
| PB17-BR-03 | Tipe order yang diperbolehkan hanya `SUBSCRIPTION` dan `CONTENT_PURCHASE`. |
| PB17-BR-04 | Order subscription harus mereferensikan package version aktif dari PB-15 dan tindakan subscription yang divalidasi PB-20. |
| PB17-BR-05 | Order content purchase harus berasal dari PB-16 dan mereferensikan satu Level 3 learning unit serta purchase offer version. |
| PB17-BR-06 | PB-17 mengambil ulang harga, terms, benefit, dan kelayakan dari server-side owner service; nilai client tidak otoritatif. |
| PB17-BR-07 | Harga, nama, benefit, periode, dan terms disimpan sebagai immutable snapshot pada order item. |
| PB17-BR-08 | Currency baseline adalah IDR. Nilai uang menggunakan integer rupiah penuh dan tidak menggunakan floating-point. |
| PB17-BR-09 | Discount, fee, dan tax pada baseline bernilai nol kecuali komponen tersebut telah disetujui dan ditampilkan eksplisit. |
| PB17-BR-10 | Checkout order dibuat hanya setelah pengguna menyetujui order summary dan terms yang berlaku. |
| PB17-BR-11 | Metode pembayaran aktif berasal dari PB-18; payment attempt dan payment status berasal dari PB-19. |
| PB17-BR-12 | Status pembayaran PB-19 dan order lifecycle PB-17 adalah dua status terpisah dan tidak boleh digabungkan. |
| PB17-BR-13 | Status pembayaran minimum PB-19 adalah Pending, Success, Failed, Expired, dan Canceled. |
| PB17-BR-14 | Payment success hanya valid jika signature/provider notification, order reference, amount, currency, user/order mapping, dan status diverifikasi PB-19. |
| PB17-BR-15 | Payment event dan order transition harus idempotent. |
| PB17-BR-16 | Order lifecycle adalah CREATED, AWAITING_PAYMENT, PAYMENT_CONFIRMED, FULFILLMENT_PENDING, COMPLETED, CANCELLED, EXPIRED, REVIEW_REQUIRED. |
| PB17-BR-17 | Payment Failed pada suatu attempt tidak otomatis mengakhiri order jika order masih aktif dan dapat dicoba ulang. |
| PB17-BR-18 | PB-17 tidak memberi akses subscription/content; PB-20 atau PB-16 harus mengonfirmasi fulfillment. |
| PB17-BR-19 | Order berubah COMPLETED hanya setelah fulfillment acknowledgment berhasil dari PB-16/PB-20. |
| PB17-BR-20 | Late payment success untuk order EXPIRED/CANCELLED masuk REVIEW_REQUIRED; tidak auto-fulfill. |
| PB17-BR-21 | Cancellation biasa hanya diperbolehkan sebelum verified payment success dan sebelum fulfillment. |
| PB17-BR-22 | Manual renewal adalah default; auto-renewal tidak aktif tanpa explicit consent. |
| PB17-BR-23 | Upgrade berlaku setelah payment verified dan activation PB-20; tidak ada prorata otomatis pada baseline dan pengguna harus diberi tahu. |
| PB17-BR-24 | Downgrade terjadwal diproses PB-20 pada akhir periode berjalan dan tidak membentuk paid order saat permintaan downgrade. |
| PB17-BR-25 | Pembayaran OrcaPedia terpisah dari pembelian unit reksa dana; tidak ada fund custody atau subscription/redemption reksa dana. |
| PB17-BR-26 | Receipt dibangun dari order snapshots dan data payment PB-19; PB-17 tidak membuat payment ledger atau invoice tax table sendiri. |
| PB17-BR-27 | Riwayat order dan status history dapat ditelusuri serta tidak dihapus fisik ketika status berubah. |
| PB17-BR-28 | Simulated checkout Phase 1 harus diberi label DEMO/SIMULASI dan tidak boleh direpresentasikan sebagai pembayaran nyata. |
| PB17-BR-29 | Order unpaid memiliki expiration; expiration harus mempertimbangkan expiry payment instruction PB-19. |
| PB17-BR-30 | Cart multi-item, promo, voucher, bundle, multi-currency, dan guest checkout bukan baseline MVP. |
| PB17-BR-31 | Setiap order yang berhasil dibuat menerbitkan satu invoice/billing statement dengan nomor unik; invoice diturunkan dari order snapshot dan bukan faktur pajak. |

## 7. Dependensi dan Kontrak Antar-PB

| Modul | Data/layanan yang digunakan | Ownership yang tidak boleh diduplikasi |
|---|---|---|
| PB-02 | `users.id` | User, identitas akun, contact credential |
| PB-03 | Authentication/session context | Login, logout, session, auth token |
| PB-15 | `package_version_id`, package snapshot, price, period, benefit, terms | Package catalog, package version, benefit matrix |
| PB-16 | Purchase intent, `purchase_offer_version_id`, `learning_unit_id`, content offer snapshot | Content offer, purchase entitlement, My Library |
| PB-18 | Active payment method reference and display metadata | Payment method catalog/configuration |
| PB-19 | Payment intent, payment attempt, provider instruction, verified payment event, payment status | Gateway, callback, payment verification, settlement |
| PB-20 | Subscription eligibility/action, activation acknowledgment, subscription lifecycle | Subscription record, Premium entitlement, Plus credits, renewal/upgrade/downgrade/expiry |
| PB-30 | RBAC, audit event | Roles, permissions, central audit log |

### 7.1. Kontrak Checkout Subscription

PB-17 menerima intent konseptual dari UI atau service PB-20 yang memuat `userId`, `packageVersionId`, `subscriptionAction` (`NEW`, `RENEWAL`, `UPGRADE`), dan `idempotencyKey`. PB-17 meminta PB-20 memvalidasi action dan eligibility, lalu mengambil ulang package version dan data snapshot dari PB-15. Client tidak dapat memasok harga atau benefit otoritatif.

### 7.2. Kontrak Purchase Content

PB-17 menerima `purchaseIntentId`/intent reference dari PB-16 yang merujuk pada user, `learningUnitId`, `purchaseOfferVersionId`, dan idempotency key. PB-17 meminta PB-16 memvalidasi ulang eligibility Basic aktif, unit Level 3, offer published, ownership belum aktif, serta harga server-side.

### 7.3. Kontrak Payment Initiation PB-17 ke PB-19

```json
{
  "orderId": "<pb17-order-id>",
  "orderNumber": "<public-order-number>",
  "userId": "<authenticated-user-id>",
  "paymentMethodId": "<pb18-active-method-id>",
  "amount": 15000,
  "currency": "IDR",
  "idempotencyKey": "<payment-initiation-key>",
  "expiresAt": "<server-order-expiry>"
}
```

PB-19 mengembalikan payment attempt reference, payment status, instruksi pembayaran/redirect, dan `providerExpiresAt`. Detail provider sensitif tidak diteruskan ke client bila tidak diperlukan. Nama endpoint dan schema final mengikuti API standard project.

### 7.4. Kontrak Verified Payment Event PB-19 ke PB-17

```json
{
  "eventId": "<verified-payment-event-id>",
  "eventType": "PAYMENT_SUCCEEDED",
  "orderId": "<pb17-order-id>",
  "orderNumber": "<public-order-number>",
  "userId": "<user-id>",
  "verifiedAmount": 15000,
  "currency": "IDR",
  "paymentReference": "<provider-reference>",
  "verifiedAt": "<server-timestamp>"
}
```

PB-17 hanya menerima event server-to-server tepercaya dari PB-19. PB-19 bertanggung jawab memvalidasi signature/provider notification dan menyimpan detail payment attempt. PB-17 mencocokkan order reference, user, nominal, currency, dan status order sebelum fulfillment.

### 7.5. Kontrak Fulfillment PB-17 ke PB-16/PB-20

- Untuk `CONTENT_PURCHASE`, PB-17 mengirim `orderId`, `orderItemId`, `userId`, `learningUnitId`, `purchaseOfferVersionId`, snapshot harga/currency, `verifiedPaymentEventId`, dan idempotency key ke PB-16.
- Untuk `SUBSCRIPTION`, PB-17 mengirim `orderId`, `orderItemId`, `userId`, `packageVersionId`, `subscriptionAction`, snapshot terms/benefit, `verifiedPaymentEventId`, dan idempotency key ke PB-20.
- PB-16/PB-20 mengembalikan fulfillment status dan entitlement/subscription reference. PB-17 mengubah order menjadi `COMPLETED` hanya setelah konfirmasi sukses.

## 8. Order Lifecycle dan Keputusan Baseline

| Order status | Makna | Pemicu utama |
|---|---|---|
| `CREATED` | Order tersimpan setelah konfirmasi order summary; payment belum diinisiasi | PB-17 create order |
| `AWAITING_PAYMENT` | Payment initiation berhasil dan order menunggu pembayaran | PB-19 mengembalikan instruksi/attempt |
| `PAYMENT_CONFIRMED` | PB-19 memverifikasi payment success dan data cocok | Verified event PB-19 |
| `FULFILLMENT_PENDING` | Perintah aktivasi/purchase entitlement sedang diproses | PB-17 dispatch ke PB-16/PB-20 |
| `COMPLETED` | Entitlement/subscription sudah aktif dan diakui modul pemilik | Fulfillment ack PB-16/PB-20 |
| `CANCELLED` | Order dibatalkan sebelum payment success | User/system cancellation valid |
| `EXPIRED` | Batas order/payment instructions lewat tanpa verified success | Expiry job/provider expiry confirmation |
| `REVIEW_REQUIRED` | Mismatch, late success, atau fulfillment/payment state tidak konsisten | Reconciliation/manual review |

**Aturan transisi:**

1. `CREATED` → `AWAITING_PAYMENT` setelah payment initiation berhasil.
2. `CREATED` → `CANCELLED` bila pengguna membatalkan sebelum payment initiation.
3. `AWAITING_PAYMENT` → `PAYMENT_CONFIRMED` hanya dari verified payment success.
4. `AWAITING_PAYMENT` → `CANCELLED` atau `EXPIRED` bila belum ada verified success dan syaratnya terpenuhi.
5. `PAYMENT_CONFIRMED` → `FULFILLMENT_PENDING` setelah validasi dan dispatch event fulfillment.
6. `FULFILLMENT_PENDING` → `COMPLETED` setelah acknowledgment PB-16/PB-20.
7. State yang tidak konsisten, late success, duplicate conflict, atau failure yang belum dapat direkonsiliasi → `REVIEW_REQUIRED`.
8. `COMPLETED`, `CANCELLED`, dan `EXPIRED` merupakan terminal untuk alur normal. Koreksi dilakukan melalui event rekonsiliasi/kompensasi yang tercatat, bukan menghapus histori.

**Pemisahan payment status:** PB-19 mencatat status setiap payment attempt. Jika attempt berstatus `Failed`, order tetap `AWAITING_PAYMENT` selama masih eligible untuk retry. Jika satu attempt `Expired` tetapi order belum expired dan provider mengizinkan retry, payment attempt baru dapat dibuat. Jika order `Expired`, pengguna membuat order baru. `Success` PB-19 tidak otomatis menjadikan order `COMPLETED` karena fulfillment masih harus dilakukan oleh PB-16/PB-20.

**Expiration baseline:** expiry order mengikuti batas waktu checkout yang ditetapkan server dan tidak boleh melampaui expiry payment instruction dari PB-19. Jika tidak ada instruksi provider, konfigurasi checkout default adalah 24 jam sejak order dibuat. Payment provider dapat memberi expiry lebih singkat. Expiry job wajib memeriksa ulang status pembayaran ke PB-19 sebelum menutup order agar race condition tidak menimpa pembayaran sukses yang sudah terverifikasi.

**Subscription action baseline:**

- `NEW`: pengguna memilih paket berbayar saat tidak memiliki paid subscription aktif.
- `RENEWAL`: manual renewal atas package yang sama atau versi paket yang valid; masa baru dihitung PB-20.
- `UPGRADE`: immediate upgrade ke paket lebih tinggi setelah payment success/fulfillment; tidak ada prorata otomatis, dan informasi masa paket lama berakhir saat aktivasi baru ditampilkan sebelum pengguna menyetujui.
- `DOWNGRADE`: scheduled change yang dimiliki PB-20 dan efektif pada akhir periode berjalan; bukan jenis checkout PB-17.

**Order retry baseline:** payment attempt Failed tidak membuat order baru; metode pembayaran dapat dicoba ulang pada order yang sama selama masih aktif. Order Expired/Canceled harus membuat order baru dengan order number dan idempotency key baru. Satu idempotency key yang sama pada user dan request intent yang sama mengembalikan order yang sama.

Invoice baseline adalah billing statement satu-per-order yang diterbitkan setelah order tersimpan. Invoice ditampilkan bersama order number, issue timestamp, item snapshot, subtotal, discount, fee, tax jika berlaku, total, currency, dan payment due timestamp. Invoice tidak mengubah ownership/payment status; payment status tetap dibaca dari PB-19.

## 9. Non-Functional Requirements

### 9.1. Security

- Order creation dan setiap perubahan order memerlukan authentication serta authorization server-side.
- Harga, versi penawaran, user ID, eligibility, item, total, expiry, dan fulfillment tidak boleh dipercaya dari client state.
- Payment event hanya diterima melalui kanal service-to-service yang terautentikasi dari PB-19.
- RBAC admin menggunakan PB-30; pengguna hanya dapat membaca order miliknya.
- Jangan menyimpan password, OTP, session token, card PAN/CVV, PIN, password bank, wallet secret, provider API key, atau raw webhook payload.
- Receipt hanya menampilkan data transaksi yang aman dan tidak membocorkan payment credentials.

### 9.2. Data Integrity & Reliability

- `order_number`, order ID, `idempotency_key`, order item ID, dan payment reference harus unik sesuai scope.
- Pembuatan order dan item dilakukan dalam satu database transaction.
- Total order dihitung ulang dari snapshot item dan seluruh komponen biaya di server.
- Status order history append-only dan berubah dalam transaksi yang sama dengan update status order.
- Payment success event, fulfillment dispatch, dan fulfillment acknowledgment harus idempotent.
- Callback terlambat, duplicate, atau mismatch harus masuk jalur rekonsiliasi.
- Order dan item yang telah dirujuk oleh PB-19/PB-20/PB-16 tidak boleh dihapus fisik.
- Status order/payment harus dapat direkonsiliasi tanpa mengandalkan state browser.

### 9.3. Usability & Accessibility

- Order summary menampilkan produk, benefit/jenis akses, harga, periode, biaya, total, dan terms sebelum konfirmasi.
- Status checkout ditampilkan dengan bahasa sederhana dan langkah selanjutnya yang jelas.
- Tombol bayar dinonaktifkan ketika request sedang diproses untuk mengurangi submit ganda.
- Riwayat order dapat difilter berdasarkan tanggal, tipe, dan status.
- Label DEMO/SIMULASI selalu terlihat pada checkout simulasi.
- Checkout responsif pada desktop dan mobile serta dapat digunakan dengan keyboard.

### 9.4. Auditability

- Setiap order mempunyai nomor unik dan payment reference yang dapat ditelusuri.
- Setiap status transition mencatat actor/source, timestamp, reason code, serta correlation/event reference.
- Setiap tindakan admin/order correction diaudit melalui PB-30.
- Audit tidak menyimpan secret, token, atau raw payment payload.

## 10. Asumsi dan Keputusan Baseline Implementasi

1. Satu order hanya mempunyai satu order item dan kuantitas 1 pada MVP.
2. Tipe item hanya subscription package dan Level 3 learning unit purchase.
3. Currency hanya IDR dan uang disimpan sebagai integer rupiah penuh.
4. Harga sumber subscription diambil dari PB-15; harga content dari PB-16. Client tidak mengirim nilai harga sebagai otoritas.
5. Discount, voucher, promo, bundle, cart, multi-currency, dan guest checkout tidak tersedia pada baseline.
6. Checkout order memerlukan login.
7. Subscription dibayar satu periode satu bulan kalender di muka, dengan renewal manual. Perhitungan masa subscription aktual adalah milik PB-20.
8. Upgrade berlaku segera setelah pembayaran terverifikasi dan PB-20 menyelesaikan aktivasi; tidak ada prorata otomatis pada baseline, serta pengguna melihat disclosure sebelum checkout.
9. Downgrade dijadwalkan melalui PB-20 pada akhir periode dan tidak membuat paid order pada waktu permintaan downgrade.
10. Basic aktif dapat membeli satuan Level 3 melalui PB-16; Plus menggunakan kredit; Premium memiliki full access; Free preview only.
11. Satu pembelian konten memiliki satu canonical learning unit dan mencakup semua content mapping dalam unit tersebut.
12. Payment status dan provider instruction adalah milik PB-19; metode aktif adalah milik PB-18.
13. `COMPLETED` memerlukan fulfillment acknowledgment PB-16/PB-20; payment success saja belum cukup.
14. Order expiry default 24 jam jika provider tidak memberi expiry, tetapi tidak boleh melewati expiry instruksi provider.
15. Payment attempt Failed dapat diulang pada order aktif; order yang Expired atau Canceled harus dibuat ulang.
16. Status late success setelah order Expired/Canceled menjadi REVIEW_REQUIRED dan memerlukan rekonsiliasi.
17. Invoice/receipt pada baseline adalah dokumen billing/konfirmasi transaksi dan bukan otomatis faktur pajak; kewajiban pajak serta dokumen resminya ditentukan finance/legal.
18. Phase 1 dapat memakai simulated payment mode dengan label jelas. Phase 2 menggunakan payment gateway riil setelah konfigurasi provider/merchant siap.
19. Kebijakan refund/chargeback dimiliki kebijakan layanan dan workflow PB-17/PB-19/PB-20/PB-16; status reversal tidak diubah langsung oleh client.

## 11. Error Codes

| Code | Arti | Tindakan |
|---|---|---|
| `ORDER_AUTH_REQUIRED` | Sesi pengguna tidak valid | Login ulang melalui PB-03 |
| `ORDER_SOURCE_INVALID` | Intent bukan dari PB-15/PB-16 atau referensi tidak valid | Tolak create order |
| `ORDER_ITEM_UNAVAILABLE` | Paket/learning unit tidak aktif atau tidak tersedia | Kembali ke katalog sumber |
| `ORDER_ELIGIBILITY_FAILED` | User tidak memenuhi aturan subscription/content purchase | Tampilkan jalur yang sesuai |
| `ORDER_PRICE_CHANGED` | Harga/version berubah sebelum konfirmasi | Tampilkan summary terbaru dan minta persetujuan baru |
| `ORDER_TERMS_NOT_ACCEPTED` | Terms belum disetujui | Minta konfirmasi terms |
| `ORDER_IDEMPOTENCY_CONFLICT` | Idempotency key dipakai untuk intent berbeda | Tolak dan minta request baru |
| `ORDER_NOT_PAYABLE` | Order bukan dalam status yang dapat dibayar | Tampilkan status dan instruksi |
| `PAYMENT_METHOD_UNAVAILABLE` | Metode tidak aktif di PB-18 | Pilih metode lain |
| `PAYMENT_INITIATION_FAILED` | PB-19 gagal membuat payment attempt | Coba ulang jika order masih aktif |
| `PAYMENT_EVENT_MISMATCH` | Event tidak cocok dengan order | Tolak fulfillment, masuk review |
| `ORDER_ALREADY_PAID` | Order sudah memiliki verified success | Jangan buat payment attempt baru |
| `ORDER_EXPIRED` | Order melewati expiry | Buat order baru |
| `ORDER_CANCEL_NOT_ALLOWED` | Order tidak dapat dibatalkan pada status sekarang | Tampilkan alasan |
| `FULFILLMENT_PENDING` | Payment success menunggu PB-16/PB-20 | Tampilkan status sedang diproses |
| `FULFILLMENT_RECONCILIATION_REQUIRED` | Fulfillment gagal/mismatch | Masuk review; jangan beri akses dari client |
| `ORDER_ACCESS_DENIED` | User mencoba membuka order milik orang lain | Tolak akses dan catat security event |

## 12. Definition of Done

- [ ] Satu User Story utama sesuai Master Product Backlog dan format US yang disepakati.
- [ ] Semua 48 Acceptance Criteria dapat diuji dengan Given-When-Then.
- [ ] Checkout subscription dan content purchase menggunakan source validation terpisah.
- [ ] Satu order/one item/quantity 1 konsisten di UI, service, dan schema.
- [ ] Harga dan terms diambil server-side dan snapshot immutable tersimpan.
- [ ] Order status dan payment status dipisahkan sesuai ownership.
- [ ] PB-18 memberi active payment method; PB-19 membuat payment attempt dan mengirim verified event.
- [ ] PB-16/PB-20 mengonfirmasi entitlement/activation sebelum order Completed.
- [ ] Idempotency, expiry, cancellation, retry, late payment success, dan mismatch diuji.
- [ ] Riwayat order, status history, dan receipt dapat ditampilkan dengan snapshot historis.
- [ ] Phase 1 simulated checkout memiliki label DEMO/SIMULASI; Phase 2 real gateway tidak menggunakan simulasi.
- [ ] Tidak ada payment credential/secret/raw webhook yang disimpan di PB-17.
- [ ] Tidak ada tabel payment, subscription, purchase entitlement, atau payment method yang diduplikasi.
- [ ] Flowchart PNG sesuai Mermaid yang tertanam pada UF-17.
- [ ] Dokumentasi US-17, UF-17, dan DT-17 konsisten satu sama lain dan dengan PRD/PB-15/PB-16.
