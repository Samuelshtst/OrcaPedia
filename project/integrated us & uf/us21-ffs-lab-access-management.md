# US-21: User Story — FFS Lab Access Management

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-21 |
| ID Product Backlog | PB-21 |
| Nama fitur | FFS Lab Access Management |
| Urutan prioritas | 22 dari 30 |
| Prioritas | Should |
| Fase | Phase 2 |
| Epic/Kelompok | Orca FFS Lab, Analysis & Simulation |
| Aktor utama | Registered User |
| Aktor pendukung | OrcaPedia System, Subscription Service PB-20, Package/Benefit Service PB-15, FFS Data/Workspace Service PB-22/PB-23, Admin berwenang PB-30 |
| Keputusan database | Perlu — 2 entitas baru |
| Dokumen terkait | PRD §5.6, §6.1–§6.2, §7.3, §8.4; BR-05, BR-22–BR-25; US/UF/DT-15, US/UF/DT-20, PB-22, PB-23, PB-30 |

## 2. User Story Utama

**Sebagai pengguna OrcaPedia yang telah login, saya ingin sistem memeriksa hak akses FFS Lab berdasarkan paket subscription aktif dan mengelola sesi serta kuota penggunaan saya, agar saya dapat menggunakan fitur FFS Lab sesuai benefit paket secara transparan dan konsisten.**

Satu PB ini direpresentasikan oleh satu User Story utama. Skenario akses, pemakaian kuota, session lifecycle, dan pengendalian admin merupakan Acceptance Criteria dari User Story yang sama, bukan User Story terpisah.

## 3. Deskripsi dan Tujuan

PB-21 menjadi access-control dan session-management layer untuk Orca FFS Lab. Fitur ini mengevaluasi entitlement `FFS_LAB` dari package benefit PB-15 terhadap subscription assignment dan periode aktif PB-20, lalu mengizinkan atau menolak pembukaan workspace. PB-21 juga mencatat lifecycle sesi dan pemakaian tiga sesi per periode untuk paket Plus.

PB-21 **tidak** membangun FFS Explorer, analisis, perbandingan, DCA Simulator, Sonar, maupun Advanced Simulation. Komponen tersebut berada pada PB-22 dan PB-23. PB-21 hanya memberi keputusan akses dan menyediakan session context yang dapat digunakan fitur-fitur tersebut.

## 4. Aturan Paket yang Harus Diterapkan

| Paket | Benefit FFS Lab | Perilaku PB-21 |
|---|---|---|
| Free | `NO_ACCESS` | Menolak pembukaan workspace interaktif dan menampilkan penjelasan paket. |
| Basic | `NO_ACCESS` | Menolak pembukaan workspace interaktif dan menampilkan penjelasan paket. |
| Plus | `LIMITED`, maksimal 3 sesi per periode subscription | Menghitung pemakaian dalam periode PB-20 yang sedang aktif; tidak ada rollover. |
| Premium | `FULL` selama subscription aktif | Mengizinkan akses tanpa kuota paket bulanan; tetap tunduk pada fair-use, capacity, security, dan anti-abuse. |

Sistem membaca `access_mode`, `limit_value`, `limit_unit`, `period_value`, `period_unit`, dan `rollover_allowed` dari benefit `FFS_LAB` pada package version yang berlaku. Nilai tiga sesi adalah konfigurasi baseline yang berasal dari PB-15, bukan angka yang boleh diubah oleh browser.

## 5. Definisi Sesi dan Kuota

1. Satu sesi adalah satu workspace analisis untuk satu produk FFS yang berhasil dimulai.
2. Sesi dimulai dan kuota Plus dikonsumsi hanya setelah FFS berhasil dimuat dan workspace dinyatakan `READY` oleh server.
3. Kegagalan memuat FFS atau menyiapkan workspace sebelum status `READY` tidak mengurangi kuota.
4. Sesi berakhir ketika pengguna menutup workspace atau tidak ada aktivitas selama 30 menit.
5. Memulai workspace analisis baru untuk sesi kerja/produk baru menggunakan satu sesi baru.
6. Refresh, retry request, reconnect, atau pengiriman event yang sama tidak boleh membuat debit sesi kedua untuk session yang sama.
7. Kuota Plus dihitung per `subscription_period_id` PB-20, bukan berdasarkan bulan kalender. Sisa kuota tidak berpindah ke periode berikutnya.
8. Premium tidak dibatasi kuota paket tiga sesi. Aktivitas sesi tetap dapat dicatat untuk keamanan, dukungan, dan audit.
9. Setelah kuota Plus habis, sistem menolak sesi baru sampai periode subscription berikutnya atau paket berubah melalui proses subscription resmi.
10. Sesi aktif tidak boleh terus dipakai ketika entitlement subscription sudah tidak berlaku; setiap operasi workspace yang memerlukan akses harus tunduk pada validasi server-side.

## 6. Acceptance Criteria

Acceptance Criteria menggunakan pola Given–When–Then. Semua keputusan entitlement, kuota, waktu, dan session state dihitung di server.

### A. Authentication dan Entitlement

**AC-01 — Pengguna wajib login**
- **Given** pengguna belum memiliki sesi login yang valid.
- **When** pengguna membuka FFS Lab atau meminta session access.
- **Then** sistem menolak permintaan dan mengarahkan pengguna ke proses login tanpa membuat sesi FFS Lab.

**AC-02 — Akun tidak aktif**
- **Given** pengguna login tetapi status akunnya bukan `ACTIVE`.
- **When** pengguna meminta akses FFS Lab.
- **Then** sistem menolak akses sesuai status akun dan tidak membuat session atau usage debit.

**AC-03 — Paket Free tidak memperoleh akses**
- **Given** subscription aktif pengguna memiliki package code `FREE` dan benefit `FFS_LAB` bernilai `NO_ACCESS`.
- **When** pengguna meminta pembukaan workspace.
- **Then** sistem menolak akses, tidak membuat sesi aktif, tidak mengurangi kuota lain, dan menampilkan informasi paket yang relevan.

**AC-04 — Paket Basic tidak memperoleh akses**
- **Given** subscription aktif pengguna memiliki package code `BASIC` dan benefit `FFS_LAB` bernilai `NO_ACCESS`.
- **When** pengguna meminta pembukaan workspace.
- **Then** sistem menolak akses dan tidak membuat session atau usage debit.

**AC-05 — Subscription Plus aktif**
- **Given** pengguna memiliki subscription Plus berstatus aktif, periode subscription saat ini berlaku, dan benefit `FFS_LAB` berstatus `LIMITED`.
- **When** pengguna meminta akses.
- **Then** sistem mengevaluasi sisa kuota Plus pada `subscription_period_id` aktif sebelum mengizinkan proses pembukaan workspace.

**AC-06 — Subscription Premium aktif**
- **Given** pengguna memiliki subscription Premium aktif dan benefit `FFS_LAB` bernilai `FULL`.
- **When** pengguna meminta akses.
- **Then** sistem mengizinkan pembukaan workspace tanpa menerapkan batas tiga sesi paket Plus.

**AC-07 — Masa subscription belum mulai atau sudah berakhir**
- **Given** status subscription tampak aktif tetapi waktu server berada di luar interval periode aktif `starts_at <= now < ends_at`.
- **When** pengguna meminta akses atau melakukan operasi workspace yang memerlukan entitlement.
- **Then** sistem menolak atau mencabut akses; status tampilan dari client tidak dapat memperpanjang periode.

**AC-08 — Subscription suspended/cancelled/expired**
- **Given** subscription tidak memenuhi status dan periode yang disyaratkan PB-20.
- **When** pengguna meminta pembukaan sesi baru.
- **Then** sistem menolak permintaan dan mencatat reason code yang sesuai tanpa mengubah status subscription PB-20.

**AC-09 — Benefit tidak ditemukan atau konfigurasi tidak valid**
- **Given** package version tidak memiliki benefit `FFS_LAB`, atau benefit berisi konfigurasi yang tidak valid/tidak dipublikasikan.
- **When** sistem mengevaluasi entitlement.
- **Then** sistem menerapkan fail-closed, menolak pembukaan sesi, dan menghasilkan error operasional yang dapat ditindaklanjuti; sistem tidak boleh mengasumsikan akses `FULL`.

### B. Kuota Plus dan Pemakaian Sesi

**AC-10 — Kuota Plus masih tersedia**
- **Given** Plus memiliki kurang dari tiga debit sesi bersih pada periode aktif.
- **When** pengguna menginisiasi sesi baru.
- **Then** sistem mengizinkan proses inisialisasi workspace, tetapi belum mendebit kuota sebelum workspace siap.

**AC-11 — Kuota dipotong setelah workspace READY**
- **Given** pengguna Plus telah lolos entitlement dan workspace berhasil dimuat.
- **When** server menerima dan memvalidasi transisi workspace ke `READY`.
- **Then** sistem membuat satu debit usage ledger dan mengubah sesi menjadi `ACTIVE` secara atomik.

**AC-12 — Gagal sebelum READY tidak memotong kuota**
- **Given** sesi Plus masih dalam status inisialisasi.
- **When** pemuatan FFS gagal sebelum workspace berstatus `READY`.
- **Then** sesi ditandai `FAILED` dan tidak ada debit kuota.

**AC-13 — Batas tiga sesi tercapai**
- **Given** net usage Plus pada periode aktif telah mencapai limit benefit.
- **When** pengguna meminta sesi baru.
- **Then** sistem menolak sesi baru dan menampilkan sisa kuota nol serta waktu/periode reset berdasarkan PB-20.

**AC-14 — Reset kuota mengikuti periode subscription**
- **Given** periode subscription Plus lama telah berakhir dan periode baru yang sah telah aktif.
- **When** pengguna meminta akses pada periode baru.
- **Then** sistem menghitung kuota dari ledger periode baru dan tidak membawa sisa kuota periode lama.

**AC-15 — Tidak ada rollover**
- **Given** pengguna masih memiliki sisa sesi Plus saat periode lama berakhir.
- **When** periode baru dimulai.
- **Then** sisa sesi periode lama tidak ditambahkan ke limit periode baru.

**AC-16 — Satu session hanya satu kali debit**
- **Given** sebuah sesi Plus sudah memiliki debit usage ledger.
- **When** event READY yang sama, request retry, reconnect, atau webhook internal dikirim ulang.
- **Then** sistem mengembalikan hasil idempotent dan tidak menambah debit kedua.

**AC-17 — Permintaan bersamaan tidak melewati limit**
- **Given** sisa kuota Plus hanya satu sesi dan pengguna mengirim dua permintaan inisialisasi bersamaan.
- **When** kedua workspace mencapai tahap READY.
- **Then** sistem mengunci/mengatur transaksi penggunaan kuota sehingga hanya satu sesi yang berhasil aktif dan satu sesi lainnya ditolak tanpa membuat net usage melebihi limit.

**AC-18 — Premium tidak memakai limit Plus**
- **Given** pengguna Premium memiliki benefit `FULL`.
- **When** jumlah sesi historisnya telah melebihi tiga dalam periode berjalan.
- **Then** sistem tidak menolak karena limit tiga sesi Plus; pembatasan teknis/fair-use tetap dapat berlaku dengan alasan yang transparan.

**AC-19 — Sesi Premium tetap dicatat**
- **Given** pengguna Premium berhasil membuka workspace.
- **When** workspace mencapai status `READY`.
- **Then** sistem menyimpan session record untuk lifecycle, keamanan, dan audit, tetapi tidak membuat debit kuota Plus.

**AC-20 — Sesi baru untuk workspace baru**
- **Given** pengguna telah menyelesaikan/menutup sesi sebelumnya.
- **When** pengguna memulai workspace baru untuk produk atau pekerjaan analisis baru.
- **Then** sistem membuat session ID baru dan mengevaluasi kuota sesuai paket aktif.

### C. Session Lifecycle

**AC-21 — Penutupan manual**
- **Given** sesi berstatus `ACTIVE`.
- **When** pengguna menutup workspace secara normal.
- **Then** sistem mengubah status menjadi `COMPLETED`, mencatat waktu dan reason penutupan, dan tidak mengembalikan kuota Plus secara otomatis.

**AC-22 — Timeout 30 menit**
- **Given** sesi berstatus `ACTIVE` dan tidak menerima aktivitas valid selama 30 menit.
- **When** inactivity timeout dievaluasi oleh server/worker.
- **Then** sistem mengubah status menjadi `EXPIRED` dan menolak operasi workspace berikutnya.

**AC-23 — Heartbeat/activity memperbarui aktivitas**
- **Given** sesi masih `ACTIVE` dan belum kedaluwarsa.
- **When** server menerima heartbeat atau aktivitas workspace yang sah.
- **Then** `last_activity_at` diperbarui menggunakan waktu server dan batas inactivity dihitung ulang.

**AC-24 — Request dari sesi yang telah berakhir**
- **Given** session berstatus `COMPLETED`, `EXPIRED`, `FAILED`, atau `REVOKED`.
- **When** client mengirim request penggunaan workspace.
- **Then** sistem menolak operasi dan meminta pengguna memulai sesi baru bila entitlement masih tersedia.

**AC-25 — Subscription habis saat sesi berjalan**
- **Given** entitlement subscription tidak lagi berlaku ketika sesi masih terbuka.
- **When** pengguna melakukan operasi workspace yang membutuhkan akses.
- **Then** sistem memvalidasi ulang entitlement dan menolak operasi; tidak ada grace period akses yang dibuat oleh PB-21.

**AC-26 — Kegagalan setelah sesi READY**
- **Given** sesi Plus sudah aktif dan debit telah tercatat.
- **When** terjadi gangguan setelah workspace berhasil siap.
- **Then** sesi ditutup/ditandai sesuai reason; kuota tidak otomatis dikembalikan. Koreksi hanya melalui proses adjustment terotorisasi dan ledger kompensasi.

**AC-27 — Reconnect ke sesi aktif**
- **Given** pengguna memiliki sesi `ACTIVE` yang belum melewati inactivity timeout.
- **When** pengguna reconnect dari browser/tab yang sama dan memenuhi session ownership.
- **Then** sistem mengembalikan konteks sesi yang sama, bukan membuat sesi baru atau debit baru.

### D. Keamanan, Audit, dan Integrasi

**AC-28 — Kepemilikan sesi**
- **Given** sebuah session ID dimiliki oleh user A.
- **When** user B mencoba membaca, mengubah, menutup, atau menggunakan session tersebut.
- **Then** sistem menolak akses tanpa membocorkan detail session user A.

**AC-29 — Manipulasi client tidak memengaruhi entitlement**
- **Given** pengguna mengubah local storage, request payload, package code, quota, atau timestamp pada browser.
- **When** request diproses.
- **Then** sistem mengabaikan nilai entitlement dari client dan membaca sumber data PB-15/PB-20 serta waktu server.

**AC-30 — Integrasi PB-22/PB-23 memakai session context**
- **Given** session `ACTIVE` berhasil dibuat.
- **When** pengguna membuka komponen FFS Explorer atau tool analisis.
- **Then** PB-21 menyediakan context/session reference yang dapat diverifikasi oleh PB-22/PB-23; modul tersebut tetap memvalidasi akses server-side sesuai benefit fiturnya.

**AC-31 — Admin adjustment harus terotorisasi**
- **Given** terdapat permintaan koreksi usage Plus yang dapat dibuktikan.
- **When** admin dengan permission khusus melakukan adjustment setelah alasan dan approval terpenuhi.
- **Then** sistem menambah entry kompensasi pada ledger tanpa menghapus/mengubah entry historis.

**AC-32 — Audit lifecycle dan akses sensitif**
- **Given** terjadi grant/deny access, session READY, close, timeout, revoke, atau adjustment.
- **When** event diproses.
- **Then** sistem menyediakan audit event terstruktur bagi PB-30 tanpa menyimpan password, token, atau data pembayaran.

**AC-33 — Isolasi environment**
- **Given** terdapat data sesi DEMO/SANDBOX dan LIVE.
- **When** akses atau kuota dievaluasi.
- **Then** sistem hanya menggunakan subscription, period, product data, dan ledger dalam environment yang sama.

**AC-34 — Gangguan dependency**
- **Given** subscription/benefit service PB-15 atau PB-20 tidak dapat diverifikasi.
- **When** pengguna meminta sesi baru atau melakukan operasi yang memerlukan revalidasi.
- **Then** sistem fail-closed untuk sesi baru dan operasi yang membutuhkan entitlement; status kuota tidak boleh diasumsikan tersedia.

**AC-35 — User interface menampilkan aturan yang jelas**
- **Given** pengguna melihat halaman FFS Lab atau kuota paket.
- **When** sistem menampilkan eligibility.
- **Then** pengguna melihat status akses, jumlah sesi yang tersedia/terpakai untuk Plus, definisi sesi, waktu/periode reset, dan alasan penolakan dalam bahasa yang mudah dipahami.

## 7. Business Rules

| Kode | Aturan |
|---|---|
| BR-05 | Fitur personal memerlukan pengguna terautentikasi dan akun yang memenuhi status aktif. |
| BR-22 | Basic mendapat Level 2 unlimited tetapi tidak mendapat akses interaktif FFS Lab. |
| BR-23 | Plus mendapat maksimal tiga sesi FFS Lab per periode subscription. |
| BR-24 | Premium mendapat full access FFS Lab selama subscription aktif. |
| BR-25 | Definisi sesi, batas kuota, masa berlaku, serta kondisi penggunaan wajib ditampilkan dengan jelas. |
| BR-26/27 | Renewal manual pada baseline; subscription expired mengunci akses subscription-derived. PB-21 tidak membuat masa tenggang. |

Ketentuan tambahan yang diturunkan dari definisi PB-15: sesi dihitung ketika workspace READY; gagal sebelum READY tidak mengurangi kuota; close atau 30 menit tidak aktif mengakhiri sesi; satu workspace baru menggunakan satu sesi; kuota Plus berbasis subscription period dan tidak rollover.

## 8. Preconditions, Trigger, dan Postconditions

### Preconditions
- User telah terdaftar dan login.
- Status akun user memenuhi syarat akses.
- Package version dan benefit `FFS_LAB` telah tersedia serta dipublikasikan di PB-15.
- Subscription assignment dan periode user dapat diverifikasi melalui PB-20.
- Product/FFS data dan workspace runtime tersedia dari modul pemiliknya.
- Feature flag dan environment sesuai konfigurasi PB-30/platform.

### Trigger
- User memilih menu FFS Lab, membuka produk FFS, meminta workspace baru, reconnect, atau mengirim aktivitas/close pada session aktif.

### Postconditions — jika berhasil
- Sistem mengembalikan access decision dan session context.
- Session record disimpan dengan state dan referensi subscription/period/package version.
- Untuk Plus, satu debit dibuat tepat ketika workspace READY; Premium tidak memakai debit kuota Plus.
- Session end/timeout dicatat.
- PB-22/PB-23 dapat memvalidasi session context untuk fitur terkait.

### Postconditions — jika ditolak/gagal
- Tidak ada session aktif baru.
- Tidak ada debit usage untuk kegagalan sebelum READY.
- Alasan penolakan dicatat secara aman dan dapat dijelaskan kepada pengguna.

## 9. Non-Goals / Out of Scope

1. Pembuatan FFS Explorer, interactive breakdown, chart, dan data FFS — PB-22.
2. Pembuatan FFS Comparison, Performance Analyzer, Risk Indicator, Historical FFS Tracking, DCA Simulator, Sonar, dan Advanced Simulation — PB-23.
3. Master paket, harga, benefit definition — PB-15.
4. Subscription assignment, masa aktif, renewal, expiration — PB-20.
5. Payment processing, refund, atau invoice — PB-17/PB-19 sesuai domain.
6. Analisis produk atau rekomendasi personal buy/sell; PB-21 bukan layanan penasihat investasi.
7. Perhitungan return/NAB/risiko FFS dan penyediaan data sumber.
8. Pengaturan RBAC dan master admin; PB-30.

## 10. Definition of Done

- Seluruh AC-01 sampai AC-35 lulus pengujian.
- Entitlement dievaluasi server-side dari PB-15/PB-20 dan fail-closed bila dependency tidak tersedia.
- Plus tidak pernah melewati limit per periode pada request concurrent.
- Usage debit hanya terjadi satu kali setelah workspace READY.
- Timeout 30 menit dan reconnect bekerja sesuai aturan sesi.
- Free/Basic ditolak; Plus dan Premium mendapat hak sesuai benefit yang dipublikasikan.
- Session ownership, environment isolation, RBAC adjustment, audit, dan idempotency teruji.
- Tidak ada duplicate subscription, package benefit, payment, atau FFS content table.
- Kontrak integrasi PB-21 ke PB-22/PB-23 terdokumentasi.
