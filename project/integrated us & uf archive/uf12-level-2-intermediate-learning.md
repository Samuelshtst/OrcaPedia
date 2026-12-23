# UF-12: Level 2 — Intermediate Learning

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-12 |
| ID Product Backlog | PB-12 |
| ID User Story | US-12 |
| Nama fitur | Level 2 — Intermediate Learning |
| Aktor utama | Registered User (Free/Basic/Plus/Premium) |
| Aktor pendukung | Authentication, Learning Unit Service (PB-11), Content Service (PB-09/PB-10), Entitlement Service (PB-15/PB-20), Progress Service (PB-14), Audit (PB-30) |
| Trigger | Pengguna membuka katalog/detail Level 2 atau memilih unit untuk dipelajari. |
| Sumber utama | PRD OrcaPedia v1.0 BR-05, BR-12–BR-14, BR-19–BR-20, NFR 8.1/8.4; US-12 |

## 2. Tujuan User Flow

Memastikan setiap pengguna memperoleh hak akses Level 2 sesuai status akun dan entitlement: Free mendapatkan tiga unit dalam periode lima jam, sedangkan Basic, Plus, dan Premium dengan subscription aktif memperoleh akses unlimited. Setiap konsumsi dihitung per canonical `learning_unit_id`, sehingga artikel dan video dalam satu unit tidak menghabiskan kuota terpisah.

## 3. Aktor dan Tanggung Jawab

| Aktor/Komponen | Tanggung jawab |
|---|---|
| Registered User | Menjelajah, memilih, dan membuka unit Level 2. |
| Authentication (PB-03) | Memvalidasi sesi dan identitas pengguna. |
| Learning Unit Service (PB-11) | Menyediakan unit/versi Level 2 yang published beserta media mapping. |
| Entitlement Service (PB-15/PB-20) | Menentukan apakah subscription Basic/Plus/Premium aktif dan memberi Level 2 unlimited. |
| Quota Service (PB-12) | Menghitung window, sisa kuota, konsumsi unik, reset, dan keputusan akses Free. |
| Content Service (PB-09/PB-10) | Menyediakan versi artikel/video yang valid. |
| Progress Service (PB-14) | Menerima event aktivitas dan mengelola progress/completion. |
| Audit Service (PB-30) | Menyimpan catatan peristiwa yang relevan. |

## 4. Preconditions

1. Pengguna telah memiliki akun terdaftar dan sesi login valid.
2. Learning unit yang dipilih mempunyai `level_code = LEVEL_2`.
3. Versi learning unit berstatus `PUBLISHED` dan memiliki mapping media valid.
4. Service entitlement dapat memeriksa status paket atau memberi respons status yang eksplisit.
5. Quota service dan database dapat melakukan transaksi atomik untuk pengguna Free.
6. Server mempunyai waktu yang tersinkronisasi; perhitungan reset tidak menggunakan jam client.

## 5. Main Flow

1. Pengguna membuka halaman Level 2 dari dashboard atau Education Center.
2. Frontend meminta katalog Level 2 kepada backend.
3. Backend memvalidasi sesi melalui PB-03.
4. Backend mengambil daftar `learning_units` dengan `level_code = LEVEL_2`, master aktif, dan versi published aktif melalui PB-11.
5. Backend meminta status entitlement Level 2 kepada PB-15/PB-20.
6. Entitlement service memeriksa package, status subscription, dan masa berlaku.
7. Backend menentukan jalur akses:
   - Jika Basic/Plus/Premium aktif: tandai akses `UNLIMITED`.
   - Jika tidak ada entitlement unlimited aktif: gunakan jalur Free.
8. Untuk Free, Quota Service membaca window aktif jika sudah ada. Jika belum ada konsumsi sebelumnya, sistem menampilkan tiga slot tersedia dan status window belum dimulai.
9. Backend menghitung unit yang sudah dikonsumsi pada window aktif dan sisa dari maksimum tiga unit; window pertama dibuat atomik saat konsumsi unit pertama berhasil.
10. Sistem menampilkan katalog Level 2, status paket, sisa kuota atau label unlimited, serta waktu reset bila relevan.
11. Pengguna memilih satu learning unit.
12. Backend memvalidasi ulang status publikasi, level, dan entitlement/kuota sebelum memberikan akses.
13. Jika unlimited, backend memberikan access grant tanpa membuat konsumsi Free.
14. Jika Free, backend memeriksa apakah `learning_unit_id` sudah tercatat pada window aktif:
    - Jika sudah, berikan re-access tanpa konsumsi baru.
    - Jika belum dan slot tersedia, buat konsumsi unik secara atomik lalu berikan access grant.
    - Jika belum dan kuota habis, tolak akses unit baru dan kembalikan waktu reset.
15. Backend mengembalikan manifest media untuk versi unit yang valid.
16. Frontend menampilkan materi dan membuka artikel/video melalui PB-09/PB-10.
17. Saat aktivitas dimulai, sistem mengirim event ke PB-14 sesuai kontrak integrasi.
18. PB-14 mengelola progress, completion, kuis, dan assessment; PB-12 tidak mengubah status completion.
19. Setelah media selesai atau pengguna kembali ke katalog, frontend meminta status kuota terbaru dari server.
20. Sistem menampilkan sisa kuota atau akses unlimited.

## 6. Alternative Flow

### AF-01 — Basic Aktif
Pada langkah 7, entitlement valid menunjukkan Basic aktif. Sistem memberi akses unlimited Level 2 tanpa membuat atau mengurangi konsumsi Free.

### AF-02 — Plus Aktif
Pada langkah 7, entitlement valid menunjukkan Plus aktif. Sistem memberi akses unlimited Level 2. Kredit Level 3 dan kuota FFS Lab tidak diperiksa oleh PB-12.

### AF-03 — Premium Aktif
Pada langkah 7, entitlement valid menunjukkan Premium aktif. Sistem memberi akses unlimited Level 2. Hak Level 3 dan FFS Lab tetap dikelola modul pemiliknya.

### AF-04 — Pengguna Free Memiliki Tiga Slot
Pada langkah 9, tidak ada konsumsi dalam window atau jumlahnya masih di bawah tiga. Sistem menampilkan sisa kuota yang benar.

### AF-05 — Unit Sudah Pernah Dikonsumsi
Pada langkah 14, unit yang sama telah dikonsumsi pada window aktif. Sistem memberikan re-access tanpa mengurangi slot lagi.

### AF-06 — Unit Memiliki Artikel dan Video
Pengguna membuka artikel lalu video yang terhubung ke `learning_unit_id` sama. Sistem tidak mencatat konsumsi kedua.

### AF-07 — Pengguna Kembali Setelah Window Berakhir
Pada langkah 8, window sebelumnya sudah berakhir. Sistem menerapkan reset sesuai konfigurasi lima jam dan menampilkan kuota baru.

### AF-08 — Subscription Aktif Ditemukan Setelah Sebelumnya Free
Entitlement service mengembalikan subscription aktif. Sistem beralih ke akses unlimited dan tidak menggunakan counter Free selama entitlement berlaku.

### AF-09 — Subscription Berakhir
Entitlement service menyatakan subscription tidak aktif. Sistem menerapkan jalur Free dan membuat/menggunakan window Free sesuai aturan transisi yang disetujui.

### AF-10 — Learning Unit dari Personalized Learning Path
Pengguna membuka unit melalui assignment PB-08. PB-12 tetap melakukan validasi level, status publikasi, entitlement, dan kuota yang sama; assignment bukan bukti entitlement.

### AF-11 — Pengguna Membuka Unit dari Katalog Umum
Pengguna tidak memiliki assignment PB-08 tetapi memilih unit Level 2 dari katalog. Sistem tetap mengizinkan sesuai hak akses.

### AF-12 — Re-access dari Perangkat Lain
Pengguna membuka unit yang sama di perangkat kedua. Backend membaca konsumsi yang sama dari server dan tidak memotong kuota lagi.

### AF-13 — Kuota Habis
Pengguna Free telah memakai tiga unit berbeda. Sistem menampilkan pesan kuota habis, waktu reset, dan informasi paket berbayar tanpa memaksa pembelian.

### AF-14 — Konten Unit Memiliki Satu Media
Unit hanya memiliki artikel atau video. Sistem tetap memperlakukannya sebagai satu unit konsumsi.

### AF-15 — PB-14 Tidak Tersedia
Akses materi tetap diberikan setelah entitlement/kuota valid. Event progress ditunda/retry sesuai mekanisme integrasi dan tidak membuat konsumsi ganda.

### AF-16 — Pengguna Membuka Level 1
Request mengarah ke unit Level 1. Sistem meneruskan ke PB-11; kuota Level 2 tidak diperiksa atau dikurangi.

## 7. Exception Flow

### EF-01 — Sesi Tidak Valid
Backend menolak request dan meminta pengguna login kembali. Tidak ada window atau konsumsi dibuat.

### EF-02 — Unit Tidak Ditemukan
Backend mengembalikan not found; tidak ada konsumsi dibuat.

### EF-03 — Unit Bukan Level 2
Backend menolak pemrosesan oleh PB-12 atau mengarahkan ke pemilik level yang sesuai. Tidak ada kuota Level 2 terpakai.

### EF-04 — Unit Belum Published/Archived
Backend menolak akses dan tidak mengembalikan media manifest.

### EF-05 — Mapping Media Tidak Valid
Backend tidak memberikan access grant; kesalahan dicatat untuk ditangani Content/Curriculum Manager.

### EF-06 — Entitlement Service Timeout
Backend tidak boleh menganggap subscription aktif berdasarkan klaim client. Terapkan fallback aman sesuai kebijakan operasional; jika status Free juga tidak dapat dipastikan, minta pengguna mencoba kembali.

### EF-07 — Quota Database Tidak Tersedia
Sistem fail-closed untuk akses unit Free baru. Tidak ada konsumsi sementara di client.

### EF-08 — Dua Request Bersamaan pada Slot Terakhir
Quota Service melakukan lock/atomic conditional insert. Satu request menang; request lain ditolak karena kuota habis.

### EF-09 — Duplikasi Request/Retry
Idempotency key dan unique constraint mencegah catatan konsumsi ganda. Backend mengembalikan hasil request awal.

### EF-10 — Jam Client Dimanipulasi
Server mengabaikan waktu client dan menggunakan timestamp server untuk window serta reset.

### EF-11 — Media Provider Gagal Sebelum Akses Tersedia
Sistem menampilkan error. Jika konsumsi telah tercatat, sistem mengikuti aturan kompensasi slot yang ditentukan PO; tidak boleh menghapus konsumsi tanpa audit.

### EF-12 — Status Subscription Tidak Konsisten
Jika data entitlement saling bertentangan, sistem tidak memberikan unlimited sampai sumber otoritatif mengonfirmasi. Tampilkan pesan pemeriksaan status paket.

### EF-13 — Window Expired saat Request Berjalan
Backend mengunci/mengecek window dalam transaksi dan menggunakan window valid pada waktu keputusan. Tidak boleh menggunakan window yang telah kedaluwarsa.

### EF-14 — Progress Event Gagal
Kegagalan event PB-14 tidak membatalkan akses yang sudah sah; event disimpan pada mekanisme retry/outbox jika tersedia.

### EF-15 — Manipulasi Request untuk Mengakses Paket Unlimited
Backend mengabaikan package/status dari payload client dan memvalidasi entitlement dari PB-15/PB-20.

### EF-16 — Kegagalan Audit/Event Logging
Untuk keputusan akses/kuota yang wajib diaudit, sistem mengikuti kebijakan reliability; jika audit merupakan bagian transaksi kritis, transaksi tidak boleh dianggap selesai tanpa catatan minimum.

## 8. Postconditions

### 8.1 Berhasil
1. Pengguna memperoleh access grant sesuai status entitlement.
2. Jika pengguna Free mengakses unit baru, satu konsumsi unik tercatat pada window yang valid.
3. Re-access unit yang sama tidak menambah konsumsi.
4. Pengguna unlimited tidak memakai counter Free.
5. Media manifest mengacu ke versi artikel/video yang published.
6. Event aktivitas dikirim ke PB-14 sesuai kontrak; progress/completion tetap milik PB-14.
7. Status kuota dan reset dapat ditampilkan kembali dari server.

### 8.2 Gagal
1. Tidak ada access grant baru.
2. Tidak ada konsumsi baru kecuali transaksi konsumsi berhasil secara atomik.
3. Pengguna menerima pesan yang menjelaskan alasan dan langkah berikutnya.
4. Kegagalan dicatat sesuai kebijakan audit/observability.

## 9. Business Rules

- BR-05: fitur personal dan kuota memerlukan akun serta autentikasi.
- BR-12: Free memperoleh tiga unit Level 2 per periode lima jam.
- BR-13: tampilkan reset setelah kuota habis dan kembalikan kuota setelah periode lima jam sesuai mekanisme yang disetujui.
- BR-14: Basic, Plus, Premium aktif memperoleh Level 2 unlimited.
- BR-19: progress yang disimpan akun ditangani PB-14 dan bertahan lintas logout/perangkat.
- BR-20: artikel/video dalam satu learning unit dihitung satu unit konsumsi.
- NFR: server-side entitlement, atomic quota, idempotency, server time, dan konsistensi lintas perangkat.

## 10. Open Decisions / Konfigurasi yang Harus Disetujui

1. Jenis window lima jam: rolling sejak konsumsi pertama (rekomendasi SA), fixed interval, atau mekanisme lain.
2. Momen konsumsi: access grant pertama (rekomendasi SA), media start, atau aturan lain.
3. Kompensasi slot saat media provider gagal setelah konsumsi dicatat.
4. Re-access unit setelah subscription expired dan transisi dari unlimited ke Free.
5. Apakah satu unit yang telah dikonsumsi tetap dapat dibuka ulang tanpa batas dalam window aktif (rekomendasi SA).
6. Batas durasi/idle untuk access grant dan proteksi abuse; tidak ditentukan PRD.

## 11. Mermaid Flowchart

```mermaid
flowchart TD
    A([Pengguna membuka Level 2]) --> B[Validasi sesi PB-03]
    B --> C{Sesi valid?}
    C -- Tidak --> X[Meminta login kembali]
    C -- Ya --> D[Ambil katalog unit LEVEL_2 published dari PB-11]
    D --> E[Pemeriksaan entitlement PB-15/PB-20]
    E --> F{Basic/Plus/Premium aktif?}
    F -- Ya --> G[Set akses UNLIMITED]
    F -- Tidak --> H[Ambil / buat quota window Free 5 jam]
    H --> I[Jika belum ada window: tampilkan 3 slot; buat window saat konsumsi pertama]
    I --> J[Hitung konsumsi unik per learning_unit_id]
    J --> J2[Tampilkan katalog, sisa kuota, reset]
    G --> J2
    J2 --> K[Pengguna memilih learning unit]
    K --> L[Validasi ulang level, publikasi, entitlement/kuota]
    L --> M{Unlimited?}
    M -- Ya --> N[Berikan access grant tanpa konsumsi Free]
    M -- Tidak --> O{Unit sudah dikonsumsi pada window?}
    O -- Ya --> P[Re-access tanpa konsumsi baru]
    O -- Tidak --> Q{Sisa kuota > 0?}
    Q -- Tidak --> R[Tolak unit baru dan tampilkan waktu reset]
    Q -- Ya --> S[Catat konsumsi atomik dan idempotent]
    S --> T[Berikan access grant]
    N --> U[Ambil media manifest dari PB-09/PB-10]
    P --> U
    T --> U
    U --> V[Pengguna membaca / menonton]
    V --> W[Kirim aktivitas ke PB-14]
    W --> Y[Refresh status kuota dari server]
    Y --> Z([Selesai])
```
