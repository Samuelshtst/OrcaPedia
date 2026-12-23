# US-15: Subscription Package Management

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-15 |
| ID Product Backlog | PB-15 |
| Nama fitur | Subscription Package Management |
| Urutan prioritas | 16 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1–2 |
| Aktor utama | Pengguna OrcaPedia yang telah terdaftar dan pengunjung yang melihat katalog paket |
| Aktor pendukung | Subscription Package Manager/Admin, reviewer, PB-02 Registration, PB-03 Authentication, PB-08 Dashboard, PB-12 Level 2 Learning, PB-13 Level 3 Learning, PB-15 Package Catalog, PB-16 Content Purchase, PB-17 Checkout & Order, PB-18 Payment Method, PB-19 Payment Verification, PB-20 Subscription Lifecycle, PB-21 FFS Lab Access, PB-23 Advanced Simulation, PB-30 RBAC/Audit/Compliance |
| Kebutuhan database | Perlu — 3 entitas baru untuk master paket, versi paket, dan benefit paket; tidak menyimpan subscription atau transaksi pengguna |
| Sumber utama | PRD OrcaPedia v1.0 §4.2, §5.5, §5.6, §5.9, §6 PB-15–PB-23, §7.3–§7.5, §8 NFR, BR-11–BR-18, BR-21–BR-27, BR-28–BR-35; PB-12, PB-13, PB-14, PB-30 |

## 2. User Story

**Sebagai pengguna OrcaPedia, saya ingin melihat dan membandingkan paket Free, Basic, Plus, dan Premium beserta harga, masa akses, serta benefitnya, agar saya dapat memilih paket yang sesuai dengan kebutuhan pembelajaran dan fasilitas yang ingin saya gunakan.**

## 3. Deskripsi Fitur

PB-15 menjadi source of truth untuk katalog paket OrcaPedia, harga yang dipublikasikan, masa penagihan, benefit setiap paket, urutan penyajian, status ketersediaan, serta versi syarat dan ketentuan paket. Empat paket yang dikelola adalah Free, Basic, Plus, dan Premium. Harga awal sesuai PRD adalah Free Rp0, Basic Rp5.000/bulan, Plus Rp15.000/bulan, dan Premium Rp30.000/bulan. Harga tersebut merupakan rancangan awal yang dapat diubah melalui versi paket baru; perubahan tidak boleh mengubah harga atau benefit subscription yang sudah berjalan secara retroaktif tanpa dasar ketentuan yang jelas.

PB-15 menyediakan tampilan katalog paket bagi pengguna dan fungsi administrasi untuk membuat draft, meninjau, memublikasikan, menjadwalkan, serta menghentikan penawaran paket. Setiap paket memiliki identitas stabil (`package_code`), sedangkan harga dan benefit disimpan dalam versi paket yang immutable setelah dipublikasikan. Dengan demikian, order/subscription yang dibuat PB-17/PB-20 dapat menunjuk versi paket yang tepat dan tetap dapat ditelusuri ketika harga atau benefit berubah.

Benefit package disimpan sebagai konfigurasi terstruktur, bukan hard-coded di setiap halaman. Matriks baseline: seluruh paket memperoleh Level 1 full unlimited; Free memperoleh 3 unit Level 2 per periode 5 jam; Basic, Plus, dan Premium memperoleh Level 2 unlimited; Free hanya memperoleh preview Level 3; Basic dapat membeli Level 3 satuan melalui PB-16; Plus memperoleh 3 kredit Level 3 per periode subscription tanpa rollover; Premium memperoleh full access Level 3 selama subscription aktif. Basic tidak memperoleh FFS Lab; Plus maksimal 3 sesi FFS Lab per periode; Premium full access FFS Lab selama subscription aktif dengan batas penggunaan wajar. Advanced Simulation tidak tersedia untuk Free/Basic, tersedia terbatas untuk Plus, dan full access untuk Premium. Sonar Premium Insight hanya tersedia bagi Premium.

Untuk memperjelas benefit Plus yang pada PRD hanya disebut “terbatas”, PB-15 menetapkan baseline konfigurasi 3 penggunaan Advanced Simulation per periode subscription dan tidak rollover. Ini merupakan keputusan produk/SA yang dapat dikonfigurasi dan harus ditampilkan pada katalog paket; PB-23 menjadi pemilik pelaksanaan serta pencatatan penggunaan. Untuk FFS Lab, satu sesi didefinisikan sebagai satu workspace analisis untuk satu produk FFS yang berhasil dimulai; sesi berakhir ketika pengguna menutup workspace atau setelah 30 menit tidak aktif. Pembukaan workspace baru untuk produk/sesi kerja baru menggunakan satu sesi lagi. Kegagalan memuat FFS sebelum workspace aktif tidak mengurangi kuota. PB-21 tetap menjadi pemilik pencatatan dan enforcement sesi.

PB-15 tidak mengelola langganan per pengguna, aktivasi entitlement, order, invoice, metode pembayaran, pembayaran, refund, kredit aktual, My Library, kuota pembelajaran, sesi Lab, ataupun hasil simulasi. PB-17/PB-18/PB-19/PB-20/PB-21/PB-23 adalah pemilik fungsi tersebut. PB-15 hanya menerbitkan package catalog dan benefit version yang menjadi referensi bagi modul pemilik. Paket Free ditandai sebagai paket default; PB-20 menerapkan status akses default ke akun sesuai lifecycle yang disepakati.

## 4. Ruang Lingkup Fitur

### 4.1. Termasuk (In Scope)

1. Menyediakan katalog empat paket: Free, Basic, Plus, dan Premium.
2. Menampilkan harga, mata uang, periode akses/penagihan, benefit, batas pemakaian, ketentuan rollover, serta status ketersediaan paket.
3. Menyediakan perbandingan benefit paket dalam format yang konsisten dan dapat dibaca pengguna.
4. Menandai Free sebagai paket default akun baru; assignment ke akun dilakukan melalui PB-20.
5. Mengelola master identitas paket dengan `package_code` stabil.
6. Mengelola versi harga dan benefit paket agar perubahan tidak menimpa versi yang sudah digunakan oleh order/subscription.
7. Mendukung lifecycle konfigurasi `DRAFT`, `IN_REVIEW`, `APPROVED`, `SCHEDULED`, `PUBLISHED`, dan `RETIRED`.
8. Menyediakan proses draft, validasi, review, approval, publish, jadwal efektif, dan retirement oleh petugas berwenang PB-30.
9. Menyimpan snapshot harga dan benefit pada versi paket yang direferensikan PB-17/PB-20.
10. Menyediakan benefit Level 1/2/3, quiz & progress, FFS Lab, Advanced Simulation, dan Sonar Premium Insight dalam bentuk data terstruktur.
11. Menyediakan kontrak read-only untuk PB-08, PB-12, PB-13, PB-16, PB-17, PB-20, PB-21, dan PB-23.
12. Menampilkan peringatan bahwa benefit subscriber aktif bergantung pada masa subscription dan verifikasi entitlement oleh PB-20.
13. Membedakan benefit “pembelian satuan” Basic dari hak akses Level 3 yang termasuk dalam paket.
14. Menjelaskan bahwa kredit Plus dan kuota sesi/perangkat Plus reset per periode subscription dan tidak rollover.
15. Mencatat audit perubahan harga, benefit, periode, status, serta publikasi melalui PB-30.
16. Menyediakan versi paket baru untuk perubahan komersial tanpa mengubah histori versi lama.
17. Menyediakan paket Free tanpa harga dan tanpa periode subscription berbayar.
18. Memastikan paket yang tidak lagi tersedia untuk pembelian tetap dapat dibaca sebagai histori oleh PB-17/PB-20 jika sudah direferensikan transaksi/subscription.

### 4.2. Tidak Termasuk (Out of Scope)

1. Membuat atau mengelola subscription pengguna, tanggal mulai/berakhir, renewal, cancellation, dan status aktif — PB-20.
2. Membuat order, invoice, checkout, atau order summary — PB-17.
3. Mengelola metode pembayaran dan payment gateway — PB-18/PB-19.
4. Memverifikasi pembayaran atau mengaktifkan akses setelah pembayaran — PB-19/PB-20.
5. Menerbitkan, menyimpan, mengurangi, atau mengembalikan saldo kredit Level 3 — PB-20; pembelian satuan — PB-16.
6. Menyimpan ownership konten satuan dan My Library — PB-16.
7. Memutuskan kuota Level 2 Free atau konsumsi unit — PB-12.
8. Menjalankan access gate Level 3 — PB-13/PB-16/PB-20.
9. Mencatat dan mengurangi sesi FFS Lab — PB-21.
10. Menjalankan atau mencatat Advanced Simulation — PB-23.
11. Menyimpan Sonar Premium Insight atau isi konten premium — modul konten/analitik terkait.
12. Mengelola refund, dispute, chargeback, atau aturan kompensasi transaksi — PB-17–PB-20 sesuai kebijakan layanan.
13. Menawarkan auto-renewal pada tahap awal. Auto-renewal tidak aktif tanpa persetujuan eksplisit; mekanisme lifecycle dikelola PB-20.
14. Mengubah hak paket lama secara retroaktif atau mengubah benefit subscription berjalan tanpa ketentuan yang telah diinformasikan dan disetujui.
15. Menetapkan atau mengubah harga konten Level 3 satuan — PB-16.
16. Membuat data user, session, payment, purchase, subscription, credit ledger, quota ledger, Lab session, atau simulation run baru.

## 5. Acceptance Criteria

### AC-01 — Katalog Empat Paket Tersedia
**Given** katalog paket memiliki versi aktif yang dipublikasikan, **When** pengguna membuka halaman paket, **Then** sistem menampilkan Free, Basic, Plus, dan Premium sesuai status serta tanggal efektif versi paket.

### AC-02 — Harga Awal Sesuai PRD
**Given** versi awal paket dipublikasikan, **When** katalog ditampilkan, **Then** Free ditampilkan Rp0, Basic Rp5.000/bulan, Plus Rp15.000/bulan, dan Premium Rp30.000/bulan.

### AC-03 — Informasi Harga dan Periode Jelas
**Given** pengguna melihat paket berbayar, **When** informasi paket disajikan, **Then** harga IDR, periode satu bulan, masa akses, cara perpanjangan manual, dan syarat benefit ditampilkan sebelum pengguna melanjutkan ke checkout.

### AC-04 — Free Menjadi Paket Default
**Given** akun baru dibuat, **When** lifecycle akun menyiapkan hak akses awal, **Then** PB-20 menggunakan kode paket Free sebagai paket default tanpa mewajibkan pembayaran.

### AC-05 — Level 1 Unlimited untuk Semua Paket
**Given** pengguna melihat matriks paket, **When** benefit Level 1 ditampilkan, **Then** seluruh paket menunjukkan akses penuh dan unlimited Level 1.

### AC-06 — Kuota Level 2 Free
**Given** pengguna Free membuka benefit Level 2, **When** katalog menampilkan limit, **Then** benefit menunjukkan maksimum 3 learning unit per periode 5 jam sesuai BR-12 dan detail reset mengikuti PB-12.

### AC-07 — Level 2 Unlimited untuk Paket Berbayar
**Given** pengguna membandingkan Basic, Plus, dan Premium, **When** benefit Level 2 ditampilkan, **Then** ketiga paket menunjukkan akses unlimited selama subscription aktif.

### AC-08 — Level 3 Free Preview
**Given** pengguna melihat paket Free, **When** benefit Level 3 ditampilkan, **Then** sistem menyatakan preview saja dan tidak mengklaim full access.

### AC-09 — Level 3 Basic Pembelian Satuan
**Given** pengguna melihat paket Basic, **When** benefit Level 3 ditampilkan, **Then** sistem menyatakan materi Level 3 dapat dibeli secara satuan melalui PB-16 dan tidak termasuk dalam harga Basic.

### AC-10 — Kredit Level 3 Plus
**Given** pengguna melihat Plus, **When** benefit Level 3 ditampilkan, **Then** sistem menampilkan 3 kredit per periode subscription dan menyatakan kredit tidak rollover.

### AC-11 — Level 3 Premium Full Access
**Given** pengguna melihat Premium, **When** benefit Level 3 ditampilkan, **Then** sistem menyatakan full access selama subscription aktif.

### AC-12 — FFS Lab Free dan Basic Tidak Termasuk
**Given** pengguna membandingkan Free dan Basic, **When** benefit FFS Lab ditampilkan, **Then** kedua paket ditandai tidak memperoleh tools interaktif FFS Lab.

### AC-13 — FFS Lab Plus Maksimal Tiga Sesi
**Given** pengguna melihat Plus, **When** benefit FFS Lab ditampilkan, **Then** katalog menyebut maksimal 3 sesi per periode subscription.

### AC-14 — Definisi Sesi FFS Lab Ditampilkan
**Given** katalog atau ketentuan Plus menampilkan batas sesi, **When** pengguna membuka detail benefit, **Then** definisi sesi, pemicu konsumsi, akhir sesi, dan kondisi kegagalan pemuatan ditampilkan sesuai BR-25 dan kontrak PB-21.

### AC-15 — FFS Lab Premium Full Access
**Given** pengguna melihat Premium, **When** benefit FFS Lab ditampilkan, **Then** katalog menyatakan full access selama subscription aktif dengan batas penggunaan wajar dan perlindungan kapasitas sistem.

### AC-16 — Advanced Simulation Plus Terbatas
**Given** pengguna melihat Plus, **When** benefit Advanced Simulation ditampilkan, **Then** katalog menyatakan maksimum 3 penggunaan per periode subscription sebagai baseline kebijakan produk dan menyatakan tidak rollover.

### AC-17 — Advanced Simulation Premium Full Access
**Given** pengguna melihat Premium, **When** benefit Advanced Simulation ditampilkan, **Then** katalog menyatakan full access selama subscription aktif dengan fair-use policy.

### AC-18 — Advanced Simulation Tidak Tersedia pada Free/Basic
**Given** pengguna melihat paket Free atau Basic, **When** benefit Advanced Simulation ditampilkan, **Then** katalog menyatakan fitur tidak termasuk dalam paket.

### AC-19 — Sonar Premium Insight Hanya Premium
**Given** pengguna membandingkan paket, **When** benefit Sonar Premium Insight ditampilkan, **Then** hanya Premium yang menunjukkan full access dan Free/Basic/Plus menunjukkan tidak termasuk.

### AC-20 — Kuis dan Progress Mengikuti Hak Paket
**Given** pengguna melihat benefit kuis dan progress, **When** matriks paket ditampilkan, **Then** Free menunjukkan fitur dasar, Basic menunjukkan Level 1–2, Plus menunjukkan Level 1–3 sesuai hak akses, dan Premium menunjukkan akses penuh.

### AC-21 — Paket Gratis Tidak Memerlukan Checkout
**Given** pengguna memilih Free, **When** melanjutkan dari katalog, **Then** sistem tidak membuat order berbayar dan mengarahkan assignment default/aktivasi ke PB-20.

### AC-22 — Paket Berbayar Mengarah ke PB-17
**Given** pengguna memilih Basic, Plus, atau Premium, **When** menekan tombol berlangganan, **Then** PB-15 meneruskan `package_version_id` aktif ke PB-17 tanpa membuat order sendiri.

### AC-23 — Harga dan Benefit dari Versi yang Sama
**Given** sebuah paket memiliki beberapa versi, **When** katalog atau PB-17 meminta data penawaran, **Then** harga, periode, dan seluruh benefit berasal dari satu `package_version_id` yang sama.

### AC-24 — Versi Published Immutable
**Given** versi paket sudah dipublikasikan, **When** admin mengubah harga atau benefit, **Then** sistem membuat versi baru dan tidak mengubah baris versi published secara in-place.

### AC-25 — Perubahan Harga Tidak Retroaktif
**Given** subscription aktif menggunakan versi paket lama, **When** versi harga baru dipublikasikan, **Then** perubahan berlaku untuk penawaran/order baru sesuai tanggal efektif dan tidak mengubah snapshot subscription berjalan.

### AC-26 — Perubahan Benefit Tidak Retroaktif
**Given** subscription aktif mereferensikan versi benefit lama, **When** versi benefit baru dipublikasikan, **Then** entitlement subscription tersebut tetap mengikuti snapshot/versi yang disepakati saat pembelian sampai kebijakan perubahan yang sah berlaku.

### AC-27 — Masa Paket Berbayar Satu Bulan
**Given** pengguna memilih paket berbayar, **When** periode ditampilkan dan dikirim ke PB-17, **Then** billing interval ditunjukkan sebagai satu bulan kalender dan PB-20 menghitung tanggal mulai/akhir aktual.

### AC-28 — Renewal Manual
**Given** subscription pengguna akan berakhir, **When** informasi perpanjangan ditampilkan, **Then** renewal dilakukan melalui tindakan manual pengguna dan tidak ada auto-renewal aktif secara default.

### AC-29 — Benefit Reset Per Periode
**Given** Plus memperoleh kredit Level 3 dan tiga sesi FFS Lab per periode, **When** periode subscription berganti, **Then** benefit period baru disediakan oleh PB-20/PB-21 dan sisa kredit/sesi periode lama tidak rollover.

### AC-30 — Pembelian Satuan Tidak Dihapus oleh Expiration Subscription
**Given** pengguna membeli unit Level 3 melalui PB-16 dan subscription berakhir, **When** katalog menunjukkan hak akses, **Then** katalog menjelaskan bahwa purchase entitlement yang valid tetap tersedia di My Library sesuai kebijakan pembelian.

### AC-31 — Package Tidak Aktif Tidak Ditawarkan
**Given** versi paket berstatus draft, retired, atau belum masuk tanggal efektif, **When** katalog ditampilkan, **Then** versi tersebut tidak ditawarkan sebagai paket yang dapat dibeli.

### AC-32 — Histori Paket Tetap Dapat Direferensikan
**Given** order/subscription lama mereferensikan versi paket yang telah retired, **When** PB-17/PB-20 membaca referensi historis, **Then** metadata versi tersebut tetap tersedia untuk penelusuran dan rekonsiliasi.

### AC-33 — Validasi Benefit Tidak Duplikatif
**Given** admin menyusun versi paket baru, **When** benefit disimpan, **Then** hanya ada satu record untuk setiap `benefit_code` pada `package_version_id` yang sama.

### AC-34 — Validasi Kombinasi Paket dan Harga
**Given** admin menyimpan versi paket, **When** sistem memvalidasi konfigurasi, **Then** Free harus berharga Rp0 tanpa billing period berbayar dan Basic/Plus/Premium harus memiliki harga non-negatif dan interval satu bulan.

### AC-35 — Approval Paket Menggunakan RBAC
**Given** admin membuat atau mengubah paket, **When** menyimpan, menyetujui, atau memublikasikan versi, **Then** sistem memeriksa permission dari PB-30 dan memisahkan pembuat dengan approver untuk perubahan harga/benefit komersial.

### AC-36 — Audit Perubahan Paket
**Given** terjadi perubahan harga, benefit, status, atau jadwal efektif, **When** perubahan disimpan atau dipublikasikan, **Then** audit event dicatat melalui PB-30 tanpa menyimpan credential atau payment data rahasia.

### AC-37 — Perubahan Benefit Tidak Mengubah Modul Pemilik
**Given** benefit Level 2, Level 3, FFS Lab, atau Advanced Simulation diubah pada versi baru, **When** modul konsumen membaca katalog, **Then** enforcement tetap dilakukan oleh PB-12, PB-13/PB-16/PB-20, PB-21, atau PB-23 sesuai ownership masing-masing.

### AC-38 — Harga Konten Satuan Bukan Harga Paket
**Given** Basic menunjukkan pembelian satuan Level 3, **When** informasi benefit dibaca, **Then** PB-15 tidak menyimpan atau menampilkan harga pembelian konten satuan sebagai bagian harga subscription.

### AC-39 — Upgrade/Downgrade Dijelaskan Sebelum Konfirmasi
**Given** pengguna aktif ingin berpindah paket, **When** memilih penawaran paket lain, **Then** PB-15 menyediakan deskripsi benefit versi tujuan dan PB-17/PB-20 menampilkan waktu efektif, sisa masa akses, dan perlakuan saldo/biaya sebelum pengguna menyetujui.

### AC-40 — Kegagalan Package Catalog
**Given** layanan paket tidak dapat mengambil versi published yang valid, **When** katalog diminta, **Then** sistem menampilkan pesan kegagalan dan tidak mengarang harga atau benefit dari data cache yang tidak tervalidasi.

### AC-41 — Responsif dan Konsisten
**Given** katalog dibuka dari desktop atau mobile, **When** pengguna membandingkan paket, **Then** nama, harga, periode, benefit, batas penggunaan, dan CTA tetap konsisten dan dapat dibaca.

## 6. Business Rules

| ID | Aturan |
|---|---|
| BR-11 | Seluruh materi Level 1 gratis dan unlimited untuk semua paket. |
| BR-12 | Free memperoleh 3 unit Level 2 per periode 5 jam; aturan window dimiliki PB-12. |
| BR-14 | Basic, Plus, dan Premium memperoleh Level 2 unlimited selama subscription aktif. |
| BR-15 | Seluruh materi Level 3 berbayar melalui pembelian satuan atau akses Premium; Plus mendapat kredit sesuai BR-17. |
| BR-16 | Pembelian satuan Level 3 tetap tersedia di My Library sesuai kebijakan pembelian. |
| BR-17 | Plus memperoleh 3 kredit Level 3 per periode subscription dan kredit tidak rollover. |
| BR-18 | Premium memperoleh full access Level 1, Level 2, Level 3, dan fasilitas premium selama subscription aktif. |
| BR-21 | Harga awal: Free Rp0, Basic Rp5.000/bulan, Plus Rp15.000/bulan, Premium Rp30.000/bulan. |
| BR-22 | Basic memiliki Level 2 unlimited dan tidak memiliki akses interaktif FFS Lab. |
| BR-23 | Plus memperoleh maksimal 3 sesi FFS Lab per periode subscription. |
| BR-24 | Premium memperoleh full access FFS Lab selama subscription aktif. |
| BR-25 | Definisi sesi FFS Lab, batas kredit, masa berlaku, dan kondisi penggunaan harus disampaikan secara jelas. |
| BR-26 | Perpanjangan awal manual; auto-renewal tidak aktif tanpa persetujuan eksplisit. |
| BR-27 | Subscription expiry mengunci kembali akses berbasis paket; pembelian satuan tetap mengikuti purchase policy. |

## 7. Ketergantungan dan Kontrak Antar-PB

| PB | Data/layanan dari PB tersebut | Peran PB-15 |
|---|---|---|
| PB-02 | Akun baru | Menandai Free sebagai default package; tidak mengubah tabel user. |
| PB-08 | Dashboard | Menyediakan data paket/benefit untuk ringkasan akun. |
| PB-12 | Level 2 quota | Mendefinisikan nilai Free 3 unit/5 jam dan akses unlimited bagi paket berbayar; PB-12 yang enforce quota. |
| PB-13 | Level 3 | Mendefinisikan preview, pembelian satuan Basic, tiga kredit Plus, dan full Premium; PB-13 memeriksa access service. |
| PB-16 | Content purchase | Basic dapat membeli satuan; ownership dan My Library dikelola PB-16. |
| PB-17 | Checkout/order | Menerima package version aktif yang dipilih dan snapshot harga/benefit. |
| PB-18/PB-19 | Payment | Tidak diakses langsung untuk menyimpan atau memverifikasi pembayaran. |
| PB-20 | Subscription lifecycle | Menerapkan default Free, aktivasi, renewal manual, expiry, dan entitlement subscription. |
| PB-21 | FFS Lab access | Menegakkan 3 sesi Plus dan full Premium; PB-15 hanya mendefinisikan benefit. |
| PB-23 | Advanced Simulation | Menegakkan 3 penggunaan Plus per periode dan full Premium; PB-15 hanya mendefinisikan benefit. |
| PB-30 | RBAC/audit/compliance | Mengelola permission dan audit perubahan package configuration. |

## 8. Non-Functional Requirements

1. Harga disimpan sebagai integer IDR tanpa floating-point rounding; currency code wajib `IDR` untuk penawaran awal.
2. Semua versi published immutable; perubahan harga/benefit menggunakan version number baru.
3. Package version yang direferensikan order/subscription tidak boleh dihapus secara fisik.
4. Catalog API harus mengembalikan harga dan benefit dari versi paket yang sama.
5. Perubahan harga/benefit memerlukan autentikasi, RBAC, approval, dan audit trail.
6. Client tidak boleh mengirim `isPremium`, `hasUnlimitedAccess`, `creditBalance`, atau harga final sebagai bukti entitlement; modul backend pemilik harus melakukan validasi.
7. Informasi katalog dapat di-cache hanya jika cache membawa versi, effective date, dan invalidation yang benar; checkout harus mengambil versi published aktif dari server.
8. Package catalog harus tersedia untuk tampilan responsive; kegagalan layanan tidak boleh menghasilkan nilai harga/benefit hasil tebakan.
9. Tidak menyimpan data pembayaran, credential, atau data personal subscription pada PB-15.
10. Setiap benefit limit memiliki unit dan period yang eksplisit sehingga tidak ambigu antara unit pembelajaran, kredit, sesi, dan simulation run.

## 9. Keputusan Desain yang Ditetapkan untuk Baseline

1. Harga tetap menggunakan nilai awal PRD: Free Rp0, Basic Rp5.000/bulan, Plus Rp15.000/bulan, Premium Rp30.000/bulan.
2. Masa subscription paid adalah satu bulan kalender; tanggal aktual dihitung PB-20.
3. Renewal manual; auto-renewal tidak aktif secara default.
4. Perubahan harga/benefit diterapkan pada versi baru dan penawaran baru. Order/subscription lama menyimpan referensi versi paket yang dipilih.
5. Upgrade berlaku segera setelah pembayaran tervalidasi dan PB-20 mengaktifkan paket baru. Masa paket lama berakhir saat itu; tidak ada prorata otomatis pada baseline. Informasi ini wajib ditampilkan sebelum konfirmasi checkout.
6. Downgrade dijadwalkan efektif pada akhir periode subscription berjalan; benefit paket lama tetap berlaku hingga waktu expiry. Pengguna dapat membatalkan rencana downgrade sebelum tanggal efektif melalui PB-20.
7. Refund/cancel order bukan kewenangan PB-15. Pengajuan refund ditangani melalui kebijakan layanan dan PB-17–PB-20; tidak ada pengembalian otomatis atas sisa waktu pada baseline.
8. Plus memiliki 3 kredit Level 3 per periode subscription dan 3 sesi FFS Lab per periode; kedua kuota terpisah.
9. Plus Advanced Simulation ditetapkan 3 penggunaan per periode sebagai interpretasi operasional benefit “terbatas” pada PRD; konfigurasi dapat diubah pada versi paket baru.
10. Kredit, sesi, dan penggunaan simulasi yang tidak terpakai tidak rollover.
11. Satu FFS Lab session adalah satu workspace analisis untuk satu produk FFS yang berhasil dimulai; berakhir saat user menutup workspace atau 30 menit idle. Gagal load sebelum workspace aktif tidak memakan sesi. PB-21 enforce definisi ini.
12. Premium full access berlaku selama subscription aktif dan tunduk pada fair-use/capacity policy; bukan akses tanpa batas teknis atau janji ketersediaan tanpa gangguan.
13. Paket Free adalah default akun. PB-20 menerapkan default assignment; PB-15 tidak membuat user-package subscription record.
14. Basic Level 3 “pembelian satuan” bukan benefit konten gratis; harga item dan entitlement tetap milik PB-16.

## 10. Definition of Done

- [ ] Katalog menampilkan empat paket dengan harga/benefit sesuai versi published.
- [ ] Seluruh benefit Level 1, Level 2, Level 3, FFS Lab, Advanced Simulation, dan Sonar Premium Insight terkonfigurasi.
- [ ] Basic L3 purchase separately, Plus 3 credits, Premium full access tidak tertukar.
- [ ] Free 3 Level 2 units/5 hours; paid packages Level 2 unlimited.
- [ ] Plus FFS Lab 3 sessions/period dan Advanced Simulation 3 uses/period ditampilkan eksplisit.
- [ ] Package version dan benefit version immutable setelah publish.
- [ ] Order PB-17 menerima package version yang sama dengan harga/benefit yang ditampilkan.
- [ ] Tidak ada tabel order, payment, subscription user, entitlement, credit ledger, quota, atau usage session duplikat.
- [ ] Role/permission dan audit memakai PB-30.
- [ ] Upgrade/downgrade/renewal/expiry ditangani PB-20 dan dijelaskan sebelum checkout.
- [ ] Unit/integration test, mobile layout, error state, effective date, retirement, and historic reference tests lulus.
