# US-20: Subscription Activation & Lifecycle Management

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID Product Backlog | PB-20 |
| ID User Story | US-20 |
| Nama fitur | Subscription Activation & Lifecycle Management |
| Urutan prioritas | 21 dari 30 |
| Prioritas | Must |
| Fase | Phase 2 |
| Aktor utama | Pengguna OrcaPedia yang memiliki akun dan membeli paket berbayar |
| Aktor pendukung | PB-02, PB-03, PB-15, PB-16, PB-17, PB-19, PB-21, PB-23, PB-30, subscription lifecycle worker |
| Kebutuhan database | Perlu — 4 entitas baru: `user_subscriptions`, `subscription_periods`, `subscription_status_history`, `subscription_benefit_ledger` |
| Dokumen terkait | PRD §5.5, §5.9, §7.3–§7.5, §8.4, §8.6; BR-05, BR-11–BR-18, BR-21–BR-27, BR-31–BR-35; PB-15–PB-19, PB-21, PB-23, PB-30 |

## 2. User Story

**Sebagai pengguna OrcaPedia, saya ingin subscription saya diaktifkan setelah pembayaran terverifikasi dan dikelola sesuai paket serta periode yang berlaku, agar saya memperoleh hak akses edukasi dan fasilitas berbayar secara akurat selama masa subscription tanpa kehilangan histori transaksi maupun hak atas konten yang dibeli secara terpisah.**

## 3. Deskripsi Fitur

PB-20 mengelola penetapan paket Free sebagai paket default akun, aktivasi subscription berbayar setelah proses order dan payment verification selesai, pencatatan periode subscription, perpanjangan manual, perubahan paket yang telah disetujui pada order, expiration, penghentian akses berbasis subscription, histori status, dan pemberian kredit benefit Level 3 untuk pelanggan Plus.

PB-20 tidak boleh mengaktifkan subscription hanya berdasarkan klik tombol, redirect browser, bukti transfer yang diunggah pengguna, atau status yang dikirim langsung oleh client. Untuk pembelian berbayar, sumber pemicu aktivasi adalah fulfillment request dari PB-17 setelah PB-19 menghasilkan pembayaran terverifikasi dan PB-17 menyatakan order eligible untuk fulfillment. PB-20 memvalidasi referensi order, pengguna, jenis item subscription, package version, aksi subscription, nominal/terms snapshot, environment, dan idempotency sebelum melakukan aktivasi.

Paket Free merupakan default package bagi akun yang memenuhi syarat. Paket berbayar Basic, Plus, dan Premium menggunakan masa akses satu bulan sebagai baseline PRD. Renewal dilakukan manual oleh pengguna; auto-renewal tidak aktif pada baseline dan tidak boleh diaktifkan tanpa persetujuan eksplisit yang dapat dibuktikan. Plus memperoleh tiga kredit Level 3 per periode subscription; kredit yang tidak digunakan tidak rollover. Premium memperoleh akses penuh Level 3 dan FFS Lab selama masa aktif. Hak akses FFS Lab/session ledger tetap dieksekusi dan dicatat oleh PB-21, sedangkan pemakaian Advanced Simulation dikelola PB-23.

Akses berdasarkan subscription dihitung dari status subscription, periode yang efektif, dan benefit pada `package_version_id` dari PB-15. Ketika periode berakhir, hak akses berbayar dinonaktifkan secara server-side. Konten Level 3 yang telah dibeli satuan tetap menjadi hak pengguna menurut kebijakan PB-16 dan tidak boleh dicabut hanya karena subscription expired. PB-20 tidak memproses transaksi unit penyertaan reksa dana dan tidak pernah menerima atau menyimpan dana investasi.

## 4. Ruang Lingkup Fitur

### 4.1 In Scope
1. Menetapkan paket Free sebagai paket default untuk akun pengguna yang telah aktif/terverifikasi sesuai event lifecycle akun.
2. Menyimpan relasi pengguna dengan paket subscription, termasuk referensi master package dan `package_version_id` milik PB-15.
3. Menerima fulfillment request subscription dari PB-17 setelah verified payment dan order validation selesai.
4. Mendukung aksi order `NEW`, `RENEWAL`, dan `UPGRADE` sesuai enum/action yang dikelola PB-17; tidak menambahkan aksi downgrade berbayar yang belum menjadi baseline PB-17.
5. Memvalidasi event/command secara idempotent agar pengiriman ulang tidak membuat subscription atau periode berulang.
6. Mengaktifkan subscription paid dan membuat periode subscription yang dapat ditelusuri.
7. Mengelola tanggal mulai dan berakhir periode satu bulan, termasuk renewal sebelum atau setelah expiry.
8. Menjalankan renewal secara manual; menyediakan status informasi masa aktif dan pemberitahuan sebelum expiration.
9. Mengubah status menjadi Expired dan menghentikan benefit berbayar ketika periode berakhir.
10. Menyediakan server-side entitlement evaluation kepada modul terkait berdasarkan subscription aktif dan benefit versi paket.
11. Menerbitkan tiga kredit Level 3 untuk paket Plus setiap periode aktif, menyimpan grant/redeem/expire/adjustment secara ledger, dan mencegah rollover.
12. Menyediakan status, tanggal periode, histori, ringkasan paket, dan status renewal kepada pengguna.
13. Menyediakan operasi terkontrol untuk pemeriksaan, koreksi yang disetujui, suspend/reinstate, dan audit sesuai RBAC PB-30.
14. Menyediakan lifecycle event/outbox untuk integrasi dengan PB-08, PB-12, PB-13, PB-16, PB-21, dan PB-23.
15. Mendukung simulasi pada demonstrator dalam environment terpisah dan melabeli seluruh hasil DEMO/SIMULASI.

### 4.2 Out of Scope
- Membuat atau mengubah master paket, harga, benefit katalog, dan versioning paket; pemiliknya PB-15.
- Membuat order, invoice, mengubah order status, atau menentukan apakah order telah selesai; pemiliknya PB-17.
- Membuat payment attempt, instruksi pembayaran, menerima webhook, dan memverifikasi status payment; pemiliknya PB-19.
- Mengaktifkan hak kepemilikan konten Level 3 yang dibeli satuan dan mengelola My Library; pemiliknya PB-16.
- Mengelola sesi FFS Lab, perhitungan pemakaian sesi Plus, atau akses workspace; pemiliknya PB-21.
- Menjalankan atau mencatat pemakaian Advanced Simulation; pemiliknya PB-23.
- Mengelola kuota Level 2 gratis yang reset setiap lima jam; pemiliknya PB-12.
- Mengelola pembelian, subscription, redemption, RDN, atau dana investasi reksa dana.
- Menagih otomatis, menyimpan kartu untuk recurring billing, atau mengaktifkan auto-renewal tanpa consent eksplisit.
- Menghitung prorata, refund, partial refund, chargeback, atau settlement tanpa kebijakan dan integrasi terpisah yang disetujui.
- Menentukan kebijakan upgrade segera vs akhir periode atau biaya prorata secara sepihak. PB-20 hanya menerapkan effective date dan adjustment yang secara eksplisit disahkan dan tercantum pada order/fulfillment contract.

## 5. Aktor dan Tanggung Jawab

| Aktor/Sistem | Tanggung jawab |
|---|---|
| Pengguna | Memilih paket, menyelesaikan pembayaran di alur PB-17–PB-19, melakukan renewal manual, dan melihat status/masa berlaku. Tidak dapat mengubah subscription state dari client. |
| PB-02 | Mengirim event akun aktif/terverifikasi untuk penetapan paket Free. |
| PB-15 | Source of truth master paket, package version, harga, interval, benefit, dan terms. |
| PB-17 | Pemilik order dan fulfillment orchestration; mengirim command aktivasi/renewal/upgrade setelah order eligible dan payment success diverifikasi PB-19. |
| PB-19 | Pemilik payment attempt dan verified payment facts; tidak mengaktifkan subscription secara langsung. |
| PB-20 | Pemilik user subscription, period, lifecycle status, histori, entitlement evaluation untuk paket, dan kredit Level 3 Plus. |
| PB-16 | Pemilik pembelian konten satuan, entitlement konten, dan My Library; menerima authorization/credit redemption contract yang disepakati untuk konten Level 3. |
| PB-12/PB-13 | Meminta entitlement untuk akses materi Level 2/Level 3; tetap menjalankan aturan akses konten masing-masing. |
| PB-21 | Pemilik FFS Lab access session dan penggunaan kuota sesi Plus; membaca plan entitlement dari PB-20. |
| PB-23 | Pemilik Advanced Simulation dan usage record; membaca benefit paket dari PB-15/PB-20. |
| PB-30 | Menyediakan RBAC, audit log, approval dan kontrol admin. |
| Lifecycle worker | Memeriksa periode mendekati/tepat expiry, memperbarui status, menerbitkan event dan menjalankan retry dengan idempotency. |

## 6. Business Rules

| Kode | Aturan |
|---|---|
| PB20-BR-01 | Paket Free merupakan default package akun. Hanya satu assignment subscription aktif/current yang boleh berlaku untuk satu pengguna pada satu waktu. |
| PB20-BR-02 | Subscription berbayar hanya dibuat/diaktifkan berdasarkan fulfillment request PB-17 yang merujuk order bertipe `SUBSCRIPTION` dan item paket yang valid. |
| PB20-BR-03 | Untuk order berbayar, PB-17 harus telah memvalidasi payment success dari PB-19. PB-20 tidak menerima instruksi aktivasi dari browser/client. |
| PB20-BR-04 | `package_version_id` harus merujuk versi paket yang sama dengan snapshot order; harga/benefit tidak diambil dari input client dan tidak diubah retroaktif. |
| PB20-BR-05 | Paket Free tidak memiliki expiry dan tidak menghasilkan billing period berbayar. |
| PB20-BR-06 | Basic, Plus, dan Premium menggunakan interval satu bulan sebagai baseline PRD. Batas periode disimpan dalam UTC; tampilan dikonversi ke zona waktu pengguna. |
| PB20-BR-07 | Setiap periode subscription memiliki waktu mulai inklusif dan waktu akhir eksklusif (`starts_at <= now < ends_at`). Pada `ends_at`, benefit paket berbayar tidak lagi aktif. |
| PB20-BR-08 | Setiap renewal manual harus memiliki order baru dan fulfillment confirmation baru; tidak ada pemotongan saldo atau recurring charge otomatis pada baseline. |
| PB20-BR-09 | Renewal sebelum expiry melanjutkan periode setelah `ends_at` periode aktif sehingga sisa masa aktif tidak hilang. Renewal setelah expiry memulai periode baru pada effective time yang disepakati di contract PB-17/PB-20. |
| PB20-BR-10 | Perhitungan satu bulan kalender harus deterministik dan konsisten. Aturan akhir bulan (misalnya tanggal 29–31) harus menggunakan kalender dan diuji; tidak boleh menggunakan penambahan 30 hari secara diam-diam. |
| PB20-BR-11 | Aksi subscription yang diterima pada baseline mengikuti PB-17: `NEW`, `RENEWAL`, dan `UPGRADE`. Aksi yang tidak dikenal/unsupported ditolak atau diarahkan ke review. |
| PB20-BR-12 | Upgrade hanya dapat diterapkan bila effective date dan kebijakan penanganan sisa masa aktif/adjustment disertakan secara eksplisit dan telah disetujui. PB-20 tidak menghitung prorata secara asumtif. |
| PB20-BR-13 | Downgrade berbayar tidak termasuk action baseline order PB-17; tidak boleh dibuat sebagai transaksi/aksi terselubung. Kebijakan downgrade harus ditetapkan terpisah sebelum dikembangkan. |
| PB20-BR-14 | Auto-renewal bernilai nonaktif pada baseline. Perubahan ke auto-renewal mensyaratkan consent eksplisit, versi terms, timestamp, dan mekanisme pembatalan. |
| PB20-BR-15 | Perubahan status subscription, periode dan benefit harus tercatat dalam status history/event log; histori tidak dihapus atau ditimpa. |
| PB20-BR-16 | Perintah fulfillment yang sama tidak boleh membuat subscription, period, grant, atau event ganda. Gunakan verified event/order reference dan idempotency key yang unik. |
| PB20-BR-17 | Plus mendapat tiga kredit Level 3 untuk setiap periode berbayar yang eligible. Kredit dibuat satu kali per periode dan tidak rollover. |
| PB20-BR-18 | Kredit Level 3 yang tidak digunakan harus expired pada akhir periode; pembelian konten satuan atau redemption kredit harus diproses melalui kontrak dengan PB-16. |
| PB20-BR-19 | Basic mendapat Level 2 unlimited selama aktif, tetapi tidak mendapat FFS Lab. Plus mendapat Level 2 unlimited, tiga kredit Level 3, dan maksimal tiga sesi FFS Lab per periode. Premium mendapat akses penuh Level 1–3 dan FFS Lab selama aktif. |
| PB20-BR-20 | PB-20 tidak mencatat penggunaan sesi FFS Lab atau Advanced Simulation; penggunaan aktual dimiliki PB-21/PB-23. |
| PB20-BR-21 | Ketika subscription expired/suspended/terminated, benefit berbayar yang bergantung pada subscription dinonaktifkan server-side. Level 1 dan entitlement pembelian satuan PB-16 tidak dicabut. |
| PB20-BR-22 | Status periode dihitung berdasarkan timestamp server, bukan jam perangkat pengguna. Worker expiry adalah mekanisme sinkronisasi; authorization tetap memeriksa masa berlaku secara real-time. |
| PB20-BR-23 | Subscription yang disuspend tidak boleh memberikan akses paket berbayar sampai reinstatement disetujui dan status valid kembali. |
| PB20-BR-24 | Event DEMO/SIMULATED hanya boleh masuk ke ruang data demonstrasi/test. Production consumer wajib menolak event simulasi. |
| PB20-BR-25 | Koreksi manual terhadap periode, status, atau kredit wajib menggunakan role yang tepat, alasan, approval bila dipersyaratkan, dan audit. Tidak boleh mengedit ledger historis secara langsung. |
| PB20-BR-26 | PB-20 tidak menyimpan credential payment provider, PIN/password bank/e-wallet, payment OTP, CVV, atau dana pengguna. |

## 7. Acceptance Criteria

Setiap acceptance criterion menggunakan pola Given–When–Then dan merupakan bagian dari satu User Story PB-20.

### A. Default Free dan Identitas Subscription

#### AC-01 — Penetapan paket Free pada akun eligible
**Given** akun pengguna telah berubah menjadi ACTIVE/verified dan belum memiliki subscription assignment  
**When** event account activation diproses PB-20  
**Then** sistem membuat assignment paket Free menggunakan package version Free yang valid, tanpa membuat order, payment attempt, atau billing period berbayar.

#### AC-02 — Idempotency assignment Free
**Given** event account activation yang sama diterima lebih dari satu kali  
**When** PB-20 memproses event duplikat  
**Then** hanya satu assignment Free tetap berlaku dan event berikutnya dikenali sebagai duplikat tanpa menciptakan subscription tambahan.

#### AC-03 — Akun telah memiliki subscription
**Given** pengguna sudah memiliki assignment aktif  
**When** event account activation dikirim ulang atau worker melakukan reconciliation  
**Then** PB-20 tidak mengganti paket aktif menjadi Free dan tidak membuat assignment aktif kedua.

#### AC-04 — Referensi package version wajib valid
**Given** proses assignment Free atau aktivasi paid memerlukan package version  
**When** versi paket tidak ditemukan, tidak valid, tidak efektif, atau benefit catalog tidak lengkap  
**Then** proses tidak mengaktifkan subscription dan mencatat reason code untuk retry/review.

### B. Aktivasi Subscription Berbayar

#### AC-05 — Aktivasi setelah fulfillment request valid
**Given** PB-17 mengirim fulfillment request untuk order `SUBSCRIPTION` yang telah memenuhi persyaratan payment verification  
**When** PB-20 memvalidasi order reference, user, order item, package version, action, amount/terms snapshot, environment dan idempotency  
**Then** PB-20 membuat atau memperbarui subscription sesuai action dan mengembalikan fulfillment acknowledgement ke PB-17.

#### AC-06 — Tidak ada aktivasi dari client-side success
**Given** pengguna kembali ke browser dengan parameter `success=true` atau mengunggah bukti pembayaran  
**When** tidak ada fulfillment request tepercaya dari PB-17  
**Then** PB-20 tidak membuat subscription paid, period, benefit grant, atau entitlement.

#### AC-07 — Order bukan subscription
**Given** fulfillment request menunjuk order bertipe `CONTENT_PURCHASE`  
**When** PB-20 memvalidasi request  
**Then** request ditolak sebagai order type mismatch dan dialihkan ke PB-16 melalui orchestration PB-17.

#### AC-08 — Payment belum terverifikasi
**Given** order subscription masih menunggu payment, failed, expired, canceled, atau review  
**When** PB-17 belum menerbitkan fulfillment command eligible  
**Then** PB-20 tidak mengaktifkan subscription dan tidak menerbitkan benefit grant.

#### AC-09 — Snapshot harga dan benefit konsisten
**Given** order berisi `package_version_id` dan snapshot terms dari PB-17  
**When** PB-20 memproses aktivasi  
**Then** subscription dan period merujuk versi paket yang tepat; perbedaan terhadap order snapshot menyebabkan rejection/review dan tidak diam-diam mengambil harga versi terbaru.

#### AC-10 — Perintah fulfillment duplikat
**Given** verified fulfillment command yang sama terkirim ulang karena timeout atau retry  
**When** PB-20 menerima command dengan source event/order idempotency key yang telah diproses  
**Then** PB-20 mengembalikan hasil aktivasi terdahulu tanpa membuat period, status history, credit grant, atau event baru yang berdampak ganda.

#### AC-11 — Aktivasi dengan environment DEMO
**Given** command memiliki environment `SIMULATED/DEMO`  
**When** diterima pada demo environment  
**Then** hasil aktivasi ditandai DEMO/SIMULASI dan tidak dapat dibaca sebagai subscription live.

#### AC-12 — Penolakan simulated event pada LIVE
**Given** production environment menerima command dengan source/environment simulasi  
**When** PB-20 melakukan environment validation  
**Then** command ditolak, tidak membuat subscription/period/credit dan security/operations event dicatat.

### C. Periode, Renewal, dan Plan Change

#### AC-13 — Periode paid pertama
**Given** order NEW valid untuk Basic, Plus, atau Premium  
**When** fulfillment diterima setelah payment verified  
**Then** PB-20 membuat periode berbayar dengan `starts_at`, `ends_at`, package version, sequence, dan source order yang dapat ditelusuri.

#### AC-14 — Renewal manual sebelum expiry
**Given** pengguna memiliki subscription paid aktif dan melakukan renewal manual untuk paket yang sama sebelum period berakhir  
**When** order RENEWAL telah diverifikasi dan PB-17 meminta fulfillment  
**Then** periode baru dijadwalkan mulai tepat setelah akhir periode aktif sehingga sisa hari periode lama tidak hilang.

#### AC-15 — Renewal setelah expiry
**Given** periode subscription sebelumnya telah berakhir dan tidak ada periode aktif berikutnya  
**When** renewal manual baru berhasil dan fulfillment eligible diterima  
**Then** periode baru dimulai berdasarkan effective time yang tervalidasi pada fulfillment contract dan akses aktif kembali setelah aktivasi berhasil.

#### AC-16 — Renewal paket berbeda tanpa action yang sah
**Given** order RENEWAL menunjuk package version berbeda dari kebijakan renewal yang diizinkan  
**When** PB-20 memvalidasi request  
**Then** sistem menolak request atau meminta review; perubahan paket tidak dilakukan hanya karena client memilih paket berbeda.

#### AC-17 — Upgrade dengan effective date yang ditentukan
**Given** order action `UPGRADE` memiliki policy/effective date dan adjustment snapshot yang telah disetujui  
**When** PB-20 menerima fulfillment request valid  
**Then** sistem menerapkan perubahan sesuai effective date dan adjustment tersebut serta mencatat package version sebelum/sesudah perubahan.

#### AC-18 — Upgrade tanpa aturan adjustment
**Given** order action `UPGRADE` tidak menyediakan effective date atau policy adjustment yang disetujui  
**When** PB-20 memproses request  
**Then** sistem tidak menebak prorata atau periode sisa; request ditolak atau masuk `REVIEW_REQUIRED` dengan reason yang dapat ditelusuri.

#### AC-19 — Aksi downgrade belum didukung
**Given** command meminta action `DOWNGRADE` sementara baseline PB-17 hanya mendukung `NEW`, `RENEWAL`, dan `UPGRADE`  
**When** PB-20 memvalidasi action  
**Then** command tidak diproses sebagai perubahan paket dan tidak ada periode/benefit baru yang dibuat.

#### AC-20 — Periode bulanan tidak disamakan dengan 30 hari
**Given** periode subscription dimulai pada tanggal akhir bulan atau bulan dengan jumlah hari berbeda  
**When** sistem menghitung `ends_at` untuk interval MONTH 1  
**Then** sistem mengikuti aturan satu bulan kalender yang terkonfigurasi dan deterministik, bukan menambahkan 30 hari secara implisit.

#### AC-21 — Periode dengan start/end boundary
**Given** periode memiliki `starts_at` dan `ends_at`  
**When** entitlement diperiksa tepat pada `starts_at`, sebelum `ends_at`, dan tepat pada `ends_at`  
**Then** akses aktif pada interval `starts_at <= now < ends_at` dan tidak aktif pada/ setelah `ends_at`.

#### AC-22 — Auto-renewal nonaktif pada baseline
**Given** pengguna membeli paket paid pada baseline manual renewal  
**When** subscription dibuat  
**Then** `renewal_mode` ditetapkan MANUAL dan tidak ada recurring payment schedule/charge yang dibuat.

#### AC-23 — Auto-renewal memerlukan consent eksplisit
**Given** fitur auto-renewal belum diaktifkan atau consent pengguna tidak tersedia  
**When** pengguna/admin meminta auto-renewal  
**Then** sistem tetap MANUAL; perubahan hanya dapat dilakukan setelah fitur, terms, consent evidence, dan mekanisme pembatalan disetujui.

### D. Entitlement dan Benefit Paket

#### AC-24 — Basic entitlement
**Given** subscription Basic aktif pada periode berjalan  
**When** modul edukasi meminta entitlement  
**Then** sistem mengembalikan Level 2 unlimited dan tidak memberikan hak akses interaktif FFS Lab.

#### AC-25 — Plus entitlement dan kredit Level 3
**Given** subscription Plus aktif pada periode berjalan  
**When** PB-20 mengaktifkan periode  
**Then** sistem memberikan Level 2 unlimited dan satu grant kredit Level 3 sebanyak tiga kredit untuk period tersebut; FFS Lab entitlement dibatasi tiga sesi dan pemakaian sesi dicatat PB-21.

#### AC-26 — Premium entitlement
**Given** subscription Premium aktif pada periode berjalan  
**When** modul terkait meminta entitlement  
**Then** sistem mengembalikan full access Level 1–3 dan FFS Lab sesuai benefit version; session usage dan workspace tetap dikelola PB-21.

#### AC-27 — Kredit Plus tidak digandakan
**Given** period Plus yang sama diproses ulang oleh worker atau duplicate fulfillment event  
**When** sistem menerbitkan grant Level 3  
**Then** hanya satu grant tiga kredit dibuat berdasarkan unique period/benefit/source key.

#### AC-28 — Kredit Level 3 tidak rollover
**Given** periode Plus berakhir dengan saldo kredit Level 3 yang belum digunakan  
**When** periode ditutup  
**Then** saldo sisa tidak dipindahkan ke periode berikutnya dan dicatat sebagai expired/unused sesuai ledger.

#### AC-29 — Redemption kredit divalidasi
**Given** PB-16 meminta redemption kredit Level 3 atas nama pengguna dan learning unit yang eligible  
**When** PB-20 memproses redemption request  
**Then** sistem memverifikasi subscription Plus aktif, period yang benar, saldo tersedia, dan idempotency; hanya satu debit kredit dilakukan untuk satu fulfillment.

#### AC-30 — Saldo kredit tidak boleh negatif
**Given** saldo kredit Level 3 pengguna kurang dari jumlah redemption yang diminta  
**When** request redemption diproses  
**Then** request ditolak tanpa mengubah ledger atau memberikan konten.

#### AC-31 — Premium access tidak memerlukan kredit Level 3
**Given** pengguna memiliki Premium aktif  
**When** meminta akses materi Level 3  
**Then** entitlement Premium berlaku tanpa mengurangi ledger kredit Plus; konten satuan tetap mengikuti PB-16.

#### AC-32 — Konten yang dibeli satuan tetap dimiliki
**Given** pengguna memiliki entitlement konten Level 3 dari pembelian satuan PB-16  
**When** subscription pengguna expired/downgraded/terminated  
**Then** PB-20 tidak mencabut entitlement pembelian satuan; keputusan akses konten tersebut tetap menjadi milik PB-16.

#### AC-33 — Kuota Level 2 Free bukan milik PB-20
**Given** pengguna berada pada paket Free  
**When** modul Level 2 menghitung kuota tiga unit per lima jam  
**Then** PB-12 tetap menjadi pemilik quota window; PB-20 hanya menyediakan status package/entitlement Free yang diperlukan.

#### AC-34 — FFS Lab usage bukan milik PB-20
**Given** pengguna Plus menggunakan satu sesi FFS Lab atau Premium membuka workspace  
**When** sesi dimulai atau berakhir  
**Then** PB-21 mencatat dan menegakkan penggunaan sesi; PB-20 hanya memberikan plan entitlement/benefit limit.

### E. Expiration, Suspend, dan Lifecycle

#### AC-35 — Expiration tepat waktu
**Given** periode subscription paid mencapai `ends_at` dan tidak ada periode berikutnya yang valid  
**When** entitlement diperiksa atau lifecycle worker berjalan  
**Then** akses berbasis subscription dinonaktifkan dan subscription ditandai EXPIRED secara idempotent.

#### AC-36 — Worker terlambat tidak memperpanjang akses
**Given** expiry worker terlambat berjalan  
**When** pengguna meminta akses setelah `ends_at`  
**Then** authorization menolak benefit paid berdasarkan timestamp server walaupun status projection belum diperbarui oleh worker.

#### AC-37 — Tidak auto-renew saat expiry
**Given** subscription berakhir dan renewal manual tidak dilakukan  
**When** lifecycle worker memproses expiry  
**Then** subscription expired dan tidak ada charge/order baru yang dibuat otomatis.

#### AC-38 — Suspend oleh operasi berwenang
**Given** petugas dengan permission PB-30 yang sesuai dan alasan suspend valid  
**When** melakukan suspend melalui fungsi administrasi  
**Then** subscription berstatus SUSPENDED, akses paid dihentikan, reason dan actor dicatat di status history/audit.

#### AC-39 — Reinstatement melalui approval
**Given** subscription berstatus SUSPENDED dan kasus telah ditinjau serta disetujui  
**When** petugas berwenang melakukan reinstate  
**Then** PB-20 memulihkan status hanya jika period masih valid; jika period sudah berakhir, sistem tidak menghidupkan kembali masa akses tanpa order/approval yang sesuai.

#### AC-40 — Pembatalan tidak membuat refund otomatis
**Given** pengguna meminta pembatalan atau penghentian layanan  
**When** request diproses  
**Then** sistem mengikuti kebijakan cancellation yang berlaku, mencatat keputusan/effective time, dan tidak menyimpulkan refund/prorata tanpa proses resmi.

#### AC-41 — Pemberitahuan sebelum expiry
**Given** subscription paid mendekati akhir periode sesuai konfigurasi reminder  
**When** reminder worker menjalankan jadwal  
**Then** pengguna menerima informasi tanggal akhir dan instruksi renewal manual; reminder tidak membuat order/payment.

#### AC-42 — Status dan histori dapat dilihat pemilik
**Given** pengguna telah login  
**When** membuka halaman subscription  
**Then** sistem menampilkan paket, status, periode, sisa waktu/expiry, renewal mode, riwayat relevan, dan benefit dari source package version dengan pemeriksaan ownership.

### F. Integrasi, Keamanan, dan Audit

#### AC-43 — Fulfillment acknowledgement ke PB-17
**Given** aktivasi berhasil atau gagal diproses  
**When** PB-20 menyelesaikan command  
**Then** acknowledgement menyertakan subscription ID, source order/item, result, effective period, idempotency key, environment, dan error/review code bila ada agar PB-17 dapat menyelesaikan order lifecycle.

#### AC-44 — Lifecycle event ke modul downstream
**Given** subscription/period/entitlement berubah  
**When** database transaction berhasil  
**Then** event dibuat melalui transactional outbox atau mekanisme andal setara dan dapat dikirim ulang tanpa efek ganda.

#### AC-45 — Perubahan histori bersifat append-only
**Given** status subscription berubah karena activation, renewal, expiry, suspend, reinstate, atau termination  
**When** perubahan disimpan  
**Then** status history baru ditambahkan dan record history sebelumnya tidak diubah/dihapus.

#### AC-46 — Data pribadi dan pembayaran diminimalkan
**Given** PB-20 menyimpan subscription  
**When** data subscription dipersistenkan  
**Then** sistem hanya menyimpan identitas referensi, status, periode, package version, order/payment references yang dibutuhkan dan tidak menyimpan credential payment atau data keuangan sensitif yang tidak relevan.

#### AC-47 — Otorisasi server-side
**Given** pengguna mencoba mengubah package code, expiry, credit balance, atau subscription status melalui API/client payload  
**When** request diterima tanpa otorisasi backend  
**Then** sistem mengabaikan field yang tidak dipercaya atau menolak request; entitlement hanya berasal dari source PB-20/PB-15 yang tervalidasi.

#### AC-48 — Audit untuk perubahan admin
**Given** admin mengubah status, effective date, atau credit ledger melalui jalur koreksi yang diizinkan  
**When** tindakan dijalankan  
**Then** actor, role, reason, before/after safe metadata, approval/correlation ID, dan timestamp tercatat pada audit trail PB-30 serta subscription history yang relevan.

## 8. Dependensi dan Kontrak Antar-PB

| Integrasi | Kontrak yang dibutuhkan | Pemilik keputusan |
|---|---|---|
| PB-02 → PB-20 | `UserAccountActivated` untuk default Free; event memiliki user ID, status, environment, event ID, occurred_at. | PB-02/PB-20 |
| PB-15 → PB-20 | Read API/package version contract: package ID/version, interval, effective dates, benefits, terms dan status publikasi. | PB-15 |
| PB-17 → PB-20 | `FulfillSubscriptionOrder` hanya setelah order eligible; order/item ID, order action (`NEW`, `RENEWAL`, `UPGRADE`), user, package version, snapshot/terms, source verified event/payment ref, environment, idempotency key, serta effective/adjustment policy bila upgrade. | PB-17 |
| PB-20 → PB-17 | `FulfillmentAcknowledged` berisi hasil sukses/gagal/review, subscription ID, period ID, effective dates dan correlation ID. | PB-20 |
| PB-20 → PB-08 | Subscription summary dan benefit state untuk dashboard, bukan salinan master paket. | PB-08/PB-20 |
| PB-20 ↔ PB-12/PB-13 | Server-side entitlement decision berdasarkan user, learning unit, package benefit dan active period. | PB-12/PB-13 |
| PB-16 ↔ PB-20 | Request/check/redeem kredit Plus secara atomik dan idempotent; ownership konten tetap PB-16. | PB-16/PB-20 |
| PB-20 → PB-21 | Plan entitlement + limit FFS Lab; session count/ledger tetap PB-21. | PB-21 |
| PB-20/PB-15 → PB-23 | Benefit limit Advanced Simulation; penggunaan/run ledger tetap PB-23. | PB-23 |
| PB-30 → PB-20 | RBAC, audit, maker-checker, admin action context. | PB-30 |

## 9. Kondisi yang Belum Diputuskan / Open Decisions

1. **Aturan kalender bulanan:** PRD menetapkan satu bulan, tetapi aturan teknis tanggal 29–31, leap year, dan timezone perlu disepakati dan dikunci sebagai konfigurasi/domain rule.
2. **Renewal timing:** baseline dalam dokumen ini memperpanjang setelah `ends_at` jika renewal berhasil sebelum expiry; perlu persetujuan product owner atas grace period bila ada.
3. **Upgrade dan sisa masa aktif:** PB-17 mendukung action `UPGRADE`, tetapi perhitungan prorata, credit sisa, effective time, dan refund belum ditentukan. Production activation upgrade harus menunggu kebijakan tertulis.
4. **Cancellation/refund:** PRD meminta mengikuti kebijakan layanan; hak refund, penghentian segera atau sampai akhir periode, serta penanganan pembatalan setelah payment success belum diputuskan.
5. **Reminder schedule:** jumlah hari/jam sebelum expiry dan kanal pengiriman perlu ditentukan bersama PB-30/notification capability.
6. **Grace period/recovery:** apakah ada periode toleransi setelah expiry untuk pembayaran provider yang terlambat perlu menjadi keputusan bisnis. Akses tidak diperpanjang otomatis tanpa verifikasi.
7. **Retention:** retensi subscription, period, ledger, status history, serta audit perlu disepakati dengan privacy/compliance sebelum produksi.

## 10. Definition of Done

- [ ] Satu user hanya memiliki satu assignment subscription current/active pada saat yang sama.
- [ ] Default Free diberikan melalui event akun eligible dan idempotent.
- [ ] Paid activation hanya terjadi dari fulfillment request PB-17 yang tervalidasi setelah payment success PB-19.
- [ ] Package version/order snapshot tervalidasi dan tidak berubah retroaktif.
- [ ] `NEW`, `RENEWAL`, dan `UPGRADE` diproses sesuai kontrak dan kebijakan; downgrade unsupported ditolak.
- [ ] Periode satu bulan menggunakan start inclusive/end exclusive dan aturan kalender yang deterministik.
- [ ] Renewal manual tidak membuat recurring charge dan tidak menghilangkan sisa masa aktif.
- [ ] Auto-renewal nonaktif tanpa consent eksplisit.
- [ ] Expiration mematikan entitlement paid secara server-side, termasuk ketika worker terlambat.
- [ ] Level 1 dan purchased content PB-16 tetap terpisah dari paid subscription expiry.
- [ ] Plus mendapat maksimal tiga kredit Level 3 per periode tanpa rollover dan tanpa duplicate grant.
- [ ] FFS Lab usage dikelola PB-21; Advanced Simulation usage dikelola PB-23; Level 2 quota dikelola PB-12.
- [ ] Status history/benefit ledger append-only, unik, idempotent, dan dapat diaudit.
- [ ] Fulfillment acknowledgement dan lifecycle event tersedia untuk PB-17/downstream dengan retry aman.
- [ ] Demo/simulated activation terisolasi dari production/live.
- [ ] RBAC, audit, privacy, failure handling, dan migration tests selesai.
