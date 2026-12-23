# US-12: Level 2 — Intermediate Learning

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-12 |
| ID Product Backlog | PB-12 |
| Nama fitur | Level 2 — Intermediate Learning |
| Urutan prioritas | 13 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 |
| Aktor utama | Registered User: Free User, Basic Subscriber, Plus Subscriber, Premium Subscriber |
| Aktor pendukung | PB-03 Authentication & Session Management, PB-08 Dashboard & Personalized Learning Path, PB-09 Education Article Management, PB-10 Education Video Management, PB-11 Canonical Learning Unit, PB-14 Learning Progress & Assessment, PB-15 Subscription Package Management, PB-20 Subscription Activation & Lifecycle Management, PB-30 Admin/RBAC/Audit |
| Kebutuhan database | Perlu |
| Sumber utama | PRD OrcaPedia v1.0 §4–§8; Master Product Backlog 30 PB; PB-08, PB-09, PB-10, PB-11, PB-15, PB-20 |

## 2. User Story

**Sebagai pengguna OrcaPedia, saya ingin mengakses materi pembelajaran Level 2 sesuai hak akses akun saya, dengan kuota tiga unit materi dalam periode lima jam untuk pengguna Free dan akses unlimited bagi pelanggan Basic, Plus, serta Premium yang subscription-nya aktif, agar saya dapat memperdalam pemahaman reksa dana secara bertahap sesuai paket yang saya miliki.**

## 3. Deskripsi Fitur

PB-12 mengatur discovery, pemeriksaan entitlement, pemberian akses, dan konsumsi kuota untuk learning unit dengan `level_code = LEVEL_2`. Konten Level 2 disajikan melalui canonical `learning_units` dan `learning_unit_versions` yang dimiliki PB-11, dengan media artikel PB-09 dan video PB-10. PB-12 tidak membuat katalog media, master learning unit, atau salinan status subscription.

Pengguna Free memperoleh tiga unit materi Level 2 dalam satu periode akses lima jam (BR-12). Setelah kuota habis, sistem menampilkan waktu reset dan mengizinkan akses kembali setelah periode lima jam sesuai mekanisme reset yang disetujui (BR-13). Pengguna Basic, Plus, dan Premium dengan subscription aktif memperoleh Level 2 unlimited (BR-14). Pengguna tanpa subscription aktif diperlakukan sesuai hak Free. Pemeriksaan entitlement harus dilakukan di backend dan konsisten lintas sesi/perangkat.

Satu learning unit merupakan satu unit konsumsi. Jika satu unit berisi artikel dan video, membuka media kedua di dalam unit yang sama tidak mengurangi kuota kedua kalinya (BR-20). Kuota dikaitkan dengan `learning_unit_id`, bukan jumlah media, jumlah klik, atau jumlah halaman. PB-12 mencatat keputusan akses/konsumsi, sedangkan progres, completion, kuis, dan assessment tetap menjadi tanggung jawab PB-14.

## 4. Ruang Lingkup Fitur

### 4.1 Termasuk (In Scope)
1. Menampilkan katalog dan detail learning unit Level 2 yang versi aktifnya berstatus `PUBLISHED`.
2. Memvalidasi autentikasi pengguna untuk fitur personal dan entitlement dari sumber subscription PB-15/PB-20.
3. Memberikan akses unlimited kepada Basic, Plus, dan Premium selama subscription masing-masing aktif.
4. Memberikan tiga unit materi Level 2 kepada pengguna Free dalam periode akses lima jam.
5. Memeriksa dan mencatat konsumsi berdasarkan `learning_unit_id` agar artikel dan video dalam unit yang sama dihitung satu kali.
6. Menampilkan sisa kuota, jumlah unit yang telah digunakan, dan waktu reset yang relevan kepada pengguna Free.
7. Menolak akses unit baru ketika kuota Free habis, tanpa menghalangi akses ke unit yang sudah termasuk konsumsi pada window yang sama sesuai kebijakan akses yang disetujui.
8. Mengizinkan pengguna Free mengakses kembali kuota setelah periode lima jam berakhir sesuai mekanisme reset terkonfigurasi.
9. Memastikan konsumsi kuota bersifat atomik dan idempotent untuk mencegah dua permintaan paralel menghabiskan kuota secara tidak konsisten.
10. Mengirim event aktivitas pembelajaran ke PB-14 tanpa membuat tabel progress atau completion sendiri.
11. Menyediakan fallback yang aman ketika layanan subscription, quota, atau content tidak tersedia.
12. Menyediakan audit/event log teknis untuk perubahan status konsumsi dan keputusan akses sesuai kebijakan PB-30.

### 4.2 Tidak Termasuk (Out of Scope)
1. Membuat/mengedit body artikel, video, subtitle, transkrip, atau file media — PB-09/PB-10.
2. Membuat master `learning_units`, versi kurikulum, dan mapping media — PB-11.
3. Menentukan personalized learning path — PB-08.
4. Menyimpan progress baca/tonton, resume position, completion, kuis, atau assessment — PB-14.
5. Mengelola paket, harga, checkout, pembayaran, aktivasi, renewal, dan expiration subscription — PB-15/PB-17–PB-20.
6. Memberikan akses Level 3, kredit Plus, pembelian konten, atau My Library — PB-13/PB-16/PB-20.
7. Mengelola FFS Lab dan sesi — PB-21.
8. Menentukan formula profil risiko, financial readiness, atau nasihat investasi personal — PB-05–PB-07.
9. Mengubah kuota Level 2 secara manual oleh pengguna atau menerima manipulasi client-side.

## 5. Acceptance Criteria

### AC-01 — Katalog Level 2
**Given** terdapat learning unit dengan `level_code = LEVEL_2`, versi aktif `PUBLISHED`, dan minimal satu mapping media valid, **When** pengguna membuka katalog Level 2, **Then** sistem menampilkan unit beserta metadata kurikulum yang boleh ditampilkan.

### AC-02 — Konten Non-Published Tidak Dapat Diakses
**Given** unit masih draft, review, rejected, archived, atau tidak memiliki versi published aktif, **When** pengguna meminta detail atau akses konten, **Then** sistem tidak memberikan akses ke materi tersebut.

### AC-03 — Pengguna Wajib Terautentikasi
**Given** visitor belum login, **When** visitor mencoba memulai unit Level 2, **Then** sistem meminta login/registrasi dan tidak membuat konsumsi kuota anonim.

### AC-04 — Free Mendapat Tiga Unit
**Given** pengguna terautentikasi berstatus Free dan memiliki window kuota aktif dengan tiga slot tersedia, **When** pengguna meminta akses ke unit Level 2 baru, **Then** sistem memberikan akses dan mencatat satu konsumsi untuk `learning_unit_id` tersebut.

### AC-05 — Unit Sama Tidak Mengurangi Kuota Dua Kali
**Given** pengguna Free telah memperoleh akses ke suatu learning unit pada window yang sama, **When** pengguna membuka artikel dan/atau video lain yang terhubung ke learning unit tersebut, **Then** sistem tidak membuat konsumsi kedua dan tidak mengurangi sisa kuota lagi.

### AC-06 — Batas Tiga Unit Ditegakkan Server-Side
**Given** tiga unit berbeda telah dikonsumsi dalam window Free yang masih aktif, **When** pengguna meminta akses ke unit Level 2 keempat yang belum pernah dikonsumsi pada window tersebut, **Then** sistem menolak pemberian akses baru dan menampilkan informasi kuota habis serta waktu reset.

### AC-07 — Sisa Kuota Ditampilkan Akurat
**Given** pengguna Free meminta status kuota, baik sebelum konsumsi pertama maupun saat window aktif, **When** dashboard atau katalog meminta status kuota, **Then** sistem menampilkan jumlah konsumsi, sisa dari tiga unit, serta status/waktu reset berdasarkan data server; sebelum konsumsi pertama, window ditampilkan belum dimulai.

### AC-08 — Reset Setelah Lima Jam
**Given** window kuota Free telah mencapai waktu berakhir yang ditentukan oleh mekanisme reset aktif, **When** pengguna meminta akses unit baru, **Then** sistem memulai/menggunakan window berikutnya dan menyediakan kembali kuota sesuai konfigurasi lima jam.

### AC-09 — Basic Unlimited
**Given** pengguna memiliki entitlement Basic aktif dan valid, **When** pengguna meminta akses ke unit Level 2 yang dipublikasikan, **Then** sistem memberikan akses tanpa memeriksa atau memotong kuota Free.

### AC-10 — Plus Unlimited
**Given** pengguna memiliki entitlement Plus aktif dan valid, **When** pengguna meminta akses ke unit Level 2 yang dipublikasikan, **Then** sistem memberikan akses tanpa memeriksa atau memotong kuota Free.

### AC-11 — Premium Unlimited
**Given** pengguna memiliki entitlement Premium aktif dan valid, **When** pengguna meminta akses ke unit Level 2 yang dipublikasikan, **Then** sistem memberikan akses tanpa memeriksa atau memotong kuota Free.

### AC-12 — Subscription Tidak Aktif
**Given** subscription pengguna telah expired, canceled, atau tidak lagi memberikan entitlement aktif, **When** pengguna meminta akses Level 2, **Then** sistem menerapkan hak Free dan tidak menganggap status subscription lama sebagai akses unlimited.

### AC-13 — Status Paket Tidak Dapat Dipalsukan
**Given** pengguna mengubah state, parameter, atau request dari client untuk mengklaim paket Basic/Plus/Premium, **When** backend memeriksa akses, **Then** backend hanya menerima entitlement dari sumber resmi PB-15/PB-20.

### AC-14 — Konten Harus Level 2
**Given** pengguna meminta unit dengan level selain `LEVEL_2`, **When** request diproses oleh PB-12, **Then** request dialihkan/ditolak sesuai pemilik level dan PB-12 tidak menerapkan kuota Level 2 pada unit tersebut.

### AC-15 — Akses Unit Lama dalam Window
**Given** pengguna Free sudah mengonsumsi unit tertentu pada window aktif, **When** pengguna membuka kembali unit tersebut selama window yang sama, **Then** sistem menerapkan kebijakan re-access untuk unit yang sudah dikonsumsi tanpa membuat konsumsi baru.

### AC-16 — Konsumsi Atomik pada Request Paralel
**Given** pengguna Free hanya memiliki satu slot tersisa dan mengirim dua request untuk dua unit berbeda secara bersamaan, **When** kedua request diproses, **Then** hanya satu request yang berhasil memperoleh slot terakhir dan request lainnya menerima status kuota habis.

### AC-17 — Idempotensi Request
**Given** client mengulang request yang sama akibat timeout dengan idempotency key yang sama, **When** backend menerima pengulangan, **Then** sistem mengembalikan keputusan konsumsi yang sama tanpa membuat catatan penggunaan ganda.

### AC-18 — Kegagalan Content Provider
**Given** entitlement dan kuota valid tetapi media provider gagal memuat konten, **When** pengguna membuka unit, **Then** sistem menampilkan pesan kegagalan dan mengikuti kebijakan kompensasi konsumsi yang disetujui; sistem tidak boleh diam-diam menghabiskan kuota tanpa kebijakan yang jelas.

### AC-19 — Subscription Service Tidak Tersedia
**Given** layanan entitlement PB-15/PB-20 tidak dapat diverifikasi, **When** pengguna meminta akses Level 2, **Then** sistem tidak boleh mengasumsikan subscription aktif; sistem menggunakan fallback aman yang telah ditentukan dan menampilkan pesan sementara.

### AC-20 — Quota Service Tidak Tersedia
**Given** status kuota Free tidak dapat dibaca atau ditulis secara andal, **When** pengguna meminta unit baru, **Then** sistem tidak boleh memberikan akses yang berpotensi melewati batas kuota; sistem menampilkan pesan coba kembali.

### AC-21 — Window dan Konsumsi Lintas Perangkat
**Given** pengguna login pada dua perangkat, **When** unit dikonsumsi pada perangkat pertama, **Then** status sisa kuota dan konsumsi pada perangkat kedua mencerminkan catatan server yang sama.

### AC-22 — Waktu Reset Berbasis Server
**Given** jam perangkat pengguna berbeda dari waktu server, **When** sistem menghitung sisa waktu reset, **Then** keputusan akses menggunakan waktu server dan UI menampilkan waktu reset yang konsisten.

### AC-23 — Pengguna Tidak Dapat Menghapus Riwayat Kuota
**Given** pengguna mencoba mengubah atau menghapus data konsumsi melalui client, **When** backend menerima request, **Then** perubahan ditolak dan data kuota tetap menjadi kewenangan server.

### AC-24 — Perubahan Level/Versi Tidak Menggandakan Unit
**Given** learning unit memiliki versi kurikulum baru tetapi identitas `learning_unit_id` tetap sama, **When** pengguna membuka versi aktif unit tersebut pada window yang sama, **Then** konsumsi tetap mengacu pada identitas unit kanonis dan tidak dihitung sebagai unit baru hanya karena versi berubah.

### AC-25 — PB-14 Menerima Event Aktivitas
**Given** akses materi berhasil diberikan, **When** pengguna mulai membaca/menonton konten, **Then** PB-12 mengirim referensi user, learning unit, versi, dan media ke PB-14 sesuai kontrak event tanpa menulis progress sendiri.

### AC-26 — PB-14 Tidak Tersedia
**Given** PB-14 sedang tidak tersedia, **When** akses Level 2 telah tervalidasi, **Then** PB-12 tetap menyajikan konten dan menunda/retry event progress sesuai mekanisme integrasi tanpa menggandakan konsumsi kuota.

### AC-27 — Informasi Paket dan Kuota Transparan
**Given** pengguna melihat katalog Level 2, **When** sistem menampilkan hak akses, **Then** Free ditampilkan dengan tiga unit per lima jam dan Basic/Plus/Premium dengan akses unlimited selama subscription aktif.

### AC-28 — Audit Keputusan Akses
**Given** terjadi pemberian/penolakan akses, konsumsi, reset window, atau perubahan entitlement yang berdampak, **When** sistem memproses peristiwa tersebut, **Then** metadata audit yang relevan dapat ditelusuri tanpa menyimpan password, OTP, atau token rahasia.

### AC-29 — Data Historis Tidak Dihapus saat Reset
**Given** window lima jam berakhir, **When** window berikutnya dimulai, **Then** catatan konsumsi historis tetap tersedia sesuai retensi dan tidak dihapus hanya untuk mengembalikan kuota.

### AC-30 — Pembelian/Subscription Tidak Memotong Kuota Free
**Given** pengguna memiliki entitlement unlimited yang valid, **When** pengguna mengakses Level 2, **Then** tidak ada konsumsi kuota Free yang dicatat selama entitlement unlimited berlaku.

### AC-31 — Akses Gratis Level 1 Tidak Terpengaruh
**Given** kuota Level 2 pengguna Free habis, **When** pengguna membuka unit Level 1, **Then** akses Level 1 tetap gratis dan unlimited sesuai BR-11.

### AC-32 — Data Kuota Tidak Mengatur Progress
**Given** pengguna mengakses Level 2, **When** sistem mencatat konsumsi, **Then** konsumsi kuota tidak otomatis menandai materi selesai atau lulus assessment; completion ditentukan PB-14.

### AC-33 — Konten Sponsor dan Disclosure
**Given** unit Level 2 memuat materi sponsor atau disclosure, **When** konten ditampilkan, **Then** label sponsor/disclosure yang dikonfigurasi tetap terlihat dan tidak memengaruhi kuota atau urutan organik.

## 6. Business Rules dan Validasi

| Rule | Ketentuan |
|---|---|
| BR-05 | Fitur personal dan kuota akun membutuhkan autentikasi. |
| BR-12 | Free memperoleh tiga unit Level 2 per periode lima jam. |
| BR-13 | Setelah kuota habis, sistem menampilkan reset; kuota kembali setelah lima jam sesuai mekanisme reset yang disetujui. |
| BR-14 | Basic, Plus, Premium dengan subscription aktif memperoleh Level 2 unlimited. |
| BR-19 | Progress tersimpan oleh PB-14 dan tidak hilang karena logout/perangkat. |
| BR-20 | Artikel dan video dalam satu learning unit dihitung sebagai satu unit kuota. |
| NFR-01 | Otorisasi dan quota enforcement dilakukan server-side. |
| NFR-02 | Kuota konsisten lintas sesi/perangkat dan tahan terhadap request paralel. |
| NFR-03 | Keputusan konsumsi idempotent dan menggunakan waktu server. |

## 7. Kondisi Selesai (Definition of Done)

1. Katalog Level 2 hanya memuat canonical learning unit yang published dan valid.
2. Hak Free tiga unit per lima jam ditegakkan di backend.
3. Basic, Plus, Premium memperoleh akses unlimited hanya selama entitlement aktif.
4. Satu learning unit yang berisi artikel dan video dihitung satu kali.
5. Reset window, sisa kuota, dan countdown konsisten lintas perangkat.
6. Pengujian concurrency, retry, expired subscription, provider failure, dan service failure lulus.
7. Progress, completion, dan assessment tidak diduplikasi dari PB-14.
8. Audit trail dan error handling tersedia.
9. Tidak ada akses Level 2 melalui manipulasi client-side.
10. Dokumentasi US, UF, DT, dan flowchart konsisten.

## 8. Dependensi dan Keputusan yang Memerlukan Persetujuan

1. **Mekanisme lima jam:** PRD menyatakan periode lima jam tetapi tidak menetapkan apakah rolling window sejak konsumsi pertama, fixed interval, atau mekanisme lain. Rekomendasi SA: rolling window yang dimulai pada konsumsi valid pertama; wajib disetujui PO sebelum implementasi.
2. **Titik konsumsi kuota:** PRD tidak menentukan apakah kuota terpakai saat akses diberikan, saat media mulai dibuka, atau setelah durasi tertentu. Rekomendasi SA: konsumsi ketika backend memberikan access grant pertama untuk unit baru; kegagalan provider sebelum konten dapat diakses mengikuti kebijakan refund slot yang disetujui.
3. **Re-access dalam window:** Rekomendasi SA: unit yang telah dikonsumsi dapat dibuka ulang tanpa slot baru selama window terkait; validasi policy dan abuse prevention diperlukan.
4. **Subscription expiry di tengah window:** tentukan apakah window Free dimulai pada saat entitlement unlimited berakhir atau mengikuti window Free sebelumnya. Rekomendasi SA: mulai window Free baru saat pengguna pertama kali meminta unit setelah entitlement berakhir.
5. **Entitlement source:** PB-15/PB-20 harus menyediakan API/contract read-only yang memuat user, package, status, valid_from, valid_until, dan entitlement Level 2.
6. **Learning unit source:** PB-11 menyediakan `learning_units`, `learning_unit_versions`, dan `learning_unit_version_contents` sebagai sumber kanonis.
7. **Progress integration:** PB-14 menerima event aktivitas; PB-12 tidak menyimpan progress/completion.
8. **Quota service availability:** tentukan retry, timeout, dan fallback; sistem tidak boleh fail-open untuk pengguna Free.
