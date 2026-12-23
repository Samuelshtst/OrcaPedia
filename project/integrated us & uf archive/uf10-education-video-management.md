# UF-10: User Flow — Education Video Management

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-10 |
| ID Product Backlog | PB-10 |
| ID User Story | US-10 |
| Nama fitur | Education Video Management |
| Urutan prioritas | 11 |
| Aktor utama | Pengguna OrcaPedia |
| Aktor pendukung | Content Manager, reviewer/petugas berwenang, PB-03, PB-08, PB-09, PB-11–PB-13, PB-12, PB-14, PB-30, video hosting/streaming provider, object storage |
| Trigger | Pengguna membuka Education Center, memilih topik/level/video, atau menjalankan video dari Learning Path; petugas membuat, memperbarui, memproses, mereview, mempublikasikan, atau mengarsipkan video |
| Kondisi awal | Education Center tersedia; video memiliki metadata dan versi; aset video berada pada storage/provider yang disetujui; access decision dikelola modul pemilik; workflow editorial memerlukan sesi dan permission petugas |
| Hasil akhir | Pengguna melihat katalog/detail dan memutar video sesuai hak akses, atau petugas menyelesaikan workflow editorial video sesuai permission, status processing, review, dan publikasi |

## 2. Tujuan

Menjelaskan alur penemuan, detail, dan pemutaran video edukasi berdasarkan topik dan level pembelajaran; pilihan melanjutkan atau mengulang video; validasi versi publikasi; pemeriksaan hak akses; pembuatan playback authorization; pemanfaatan subtitle/transkrip bila tersedia; serta integrasi resume position dan event pemutaran dengan PB-14.

UF-10 juga menjelaskan workflow editorial pendukung untuk membuat video, menyiapkan/mengunggah aset media, memantau processing, mengajukan review, menyetujui/menolak, mempublikasikan, merevisi, dan mengarsipkan video.

PB-10 bukan pemilik canonical learning unit, kuota, entitlement, learning progress, resume position, completion, atau assessment. PB-10 menggunakan taxonomy bersama dari PB-09 dan mengintegrasikan modul pemilik tanpa menggandakan data.

## 3. Aktor dan Sistem yang Terlibat

- **Pengguna:** menelusuri katalog, memilih video, mengatur player/subtitle, dan menonton video sesuai hak akses.
- **Content Manager:** membuat draft video, mengisi metadata, menyiapkan aset, memantau processing, mengelola revisi, dan mengajukan review.
- **Reviewer/petugas berwenang:** memeriksa isi, level, sumber, hak penggunaan aset, subtitle, disclaimer, dan disclosure; menyetujui atau menolak versi.
- **PB-03 Authentication & Session Management:** memvalidasi sesi pengguna/petugas saat fitur memerlukan autentikasi.
- **PB-08 Dashboard & Personalized Learning Path:** dapat menjadi entry point saat pengguna membuka video dari item learning path; PB-10 tidak menghitung relevansi profil atau menyusun urutan jalur.
- **PB-09 Education Article Management:** menyediakan master `education_topics` yang digunakan bersama oleh artikel dan video.
- **PB-11–PB-13 Learning Access & Curriculum:** menjadi pemilik canonical learning unit, pemetaan konten kurikulum, dan akses sesuai level.
- **PB-12 Level 2 Access:** memeriksa kuota Level 2 dan memastikan artikel-video pada satu learning unit tidak dihitung ganda.
- **PB-13/PB-16–PB-20 Entitlement:** memeriksa hak akses Level 3 dari pembelian/paket.
- **PB-14 Learning Progress & Assessment:** menerima event playback, menyimpan progress/resume position, dan menentukan completion berdasarkan aturan yang disetujui.
- **PB-30 Admin/RBAC/Audit/Compliance:** menyediakan permission petugas, audit log, dan referensi sponsorship disclosure.
- **Video hosting/streaming provider:** menyimpan atau menyajikan asset video dan memberikan metadata/status pemrosesan serta playback authorization sesuai kontrak provider.
- **Object storage:** menyimpan file video, thumbnail, subtitle/caption, dan transkrip bila digunakan.
- **Central database:** menyimpan metadata video, versi, mapping topik, sumber, dan referensi media.

## 4. Kondisi Awal (Preconditions)

1. Education Center tersedia pada environment aktif.
2. Taxonomy `education_topics` dari PB-09 tersedia dan dapat digunakan PB-10.
3. Video yang akan ditampilkan memiliki record induk yang tidak diarsipkan serta versi publikasi aktif berstatus `PUBLISHED`.
4. Aset pada versi publikasi berstatus siap disajikan (`READY`) atau memakai metode delivery eksternal yang telah disetujui dan tervalidasi.
5. Katalog umum tidak membutuhkan profil risiko atau assignment PB-08. Jika video dibuka dari Personalized Learning Path, reference video/unit dari PB-08 harus valid.
6. Canonical learning unit dan mapping video ke kurikulum ditetapkan oleh PB-11–PB-13. PB-10 tidak membuat mapping kurikulum secara mandiri.
7. Untuk Level 2/Level 3, service learning access/entitlement tersedia dan menerima referensi learning unit/content sesuai kontrak integrasi.
8. Playback penuh tidak diberikan hanya karena pengguna membuka katalog atau detail video.
9. Untuk aksi editorial, petugas mempunyai akun aktif, sesi valid, dan permission yang sesuai dari PB-30.
10. Provider callback/status processing dan playback authorization telah dikonfigurasi di environment apabila fitur upload/streaming provider digunakan.
11. Subtitle/transkrip hanya ditawarkan apabila track terkait tersedia, valid, dan dipublikasikan pada versi aktif.
12. Jika PB-14 belum tersedia pada tahap implementasi awal, playback dasar tetap dimulai dari awal; fitur Lanjutkan/resume dan penyimpanan progress tidak boleh digantikan tabel lokal PB-10.

## 5. Pemicu (Trigger)

- Pengguna membuka menu Education Center atau daftar video.
- Pengguna memilih topik atau level pembelajaran.
- Pengguna memilih video dari katalog, halaman detail, atau Personalized Learning Path.
- Pengguna menekan tombol Play, Pause, Resume, memilih subtitle, atau mengakhiri pemutaran.
- Content Manager membuat/memperbarui draft atau mengunggah/menautkan aset video.
- Provider mengirim callback status pemrosesan media.
- Content Manager mengajukan versi video untuk review.
- Reviewer menyetujui/menolak versi video.
- Petugas berwenang mempublikasikan atau mengarsipkan video.

## 6. Main Flow — Menemukan, Menonton, Melanjutkan, atau Mengulang Video

1. Pengguna membuka menu Education Center.
2. Frontend mengirim permintaan katalog video beserta filter topik/level jika ada.
3. Backend PB-10 memvalidasi parameter dan mengambil video induk yang tidak diarsipkan, versi publikasi aktif, metadata topik, serta status asset delivery.
4. Backend hanya memasukkan video dengan versi `PUBLISHED` dan aset/metode delivery yang layak ditampilkan.
5. Backend menerapkan filter topik/level menggunakan metadata versi aktif dan taxonomy bersama `education_topics` dari PB-09. Katalog umum tidak mensyaratkan profil atau assignment PB-08.
6. Backend menyusun katalog sesuai kebijakan sorting yang disetujui; jika belum ditentukan, gunakan urutan publikasi terbaru secara konsisten.
7. Frontend menampilkan kartu video dengan judul, excerpt, thumbnail, topik, level, durasi, dan tanggal publikasi/pembaruan.
8. Pengguna memilih video dari katalog atau membuka video melalui referensi yang diberikan PB-08 apabila pengguna masuk dari Personalized Learning Path.
9. Frontend meminta detail video berdasarkan ID/slug atau reference yang diterima.
10. Backend mengambil versi `PUBLISHED` aktif beserta metadata, sumber, disclosure, dan track teks yang valid.
11. Backend memeriksa klasifikasi level dan mapping canonical learning unit yang berlaku. Jika video dibuka melalui PB-08, referensi asal harus sesuai dengan mapping yang sama.
12. Untuk playback penuh/preview, backend meminta keputusan akses kepada service pemilik PB-11–PB-13/entitlement. Level 2 diperiksa melalui PB-12; Level 3 melalui entitlement resmi.
13. Jika akses tidak dapat diverifikasi, backend tidak memberikan playback authorization dan mengembalikan status akses belum terverifikasi/terkunci.
14. Jika pengguna berhak atas playback penuh, backend meminta/menerbitkan playback authorization kepada provider. URL/token bersifat sementara dan sesuai cakupan akses.
15. Jika pengguna hanya memperoleh preview Level 3, backend hanya meminta/menerbitkan aset atau segmen preview yang secara eksplisit diizinkan; jika preview video tidak tersedia, sistem hanya menampilkan metadata/thumbnail/excerpt yang diizinkan.
16. Frontend merender detail video dan player dengan metadata, disclaimer, sumber, disclosure sponsor, serta subtitle/caption/transkrip jika tersedia.
17. Jika pengguna memilih **Lanjutkan**, player meminta resume position kepada PB-14. Jika pengguna memilih **Ulangi**, player menetapkan posisi awal ke 0 tanpa mengubah histori progres yang dimiliki PB-14.
18. Jika PB-14 belum tersedia atau tidak mempunyai resume position valid, player memulai dari awal; fitur Lanjutkan ditampilkan hanya jika layanan PB-14 memberi posisi yang valid.
19. Pengguna menekan Play; player meminta stream/manifest melalui playback authorization yang sah.
20. Player memulai playback melalui metode streaming/hosting yang sesuai, tanpa memaksa seluruh file diunduh terlebih dahulu.
21. Player mengirim event pemutaran sesuai kontrak, misalnya `VIDEO_STARTED`, `VIDEO_PROGRESS`, `VIDEO_PAUSED`, atau `VIDEO_PLAYBACK_ENDED`.
22. PB-10 meneruskan event playback ke PB-14 dengan reference video/version dan learning unit bila tersedia. Jika PB-14 belum siap, event dapat ditahan/retry sesuai integration contract; PB-10 tidak menyatakan unit selesai dan tidak mengurangi kuota lokal.
23. Jika pengguna memilih subtitle/caption, player memuat track yang tersedia dan valid pada versi aktif.
24. Pengguna melanjutkan, menjeda, mengakhiri video, atau kembali ke katalog.
25. Flow selesai.

## 7. Alternative Flow — Alur Alternatif

### AF-01 — Pengguna Membuka Katalog Umum Secara Langsung

1. Pengguna membuka Education Center secara langsung tanpa melalui Personalized Learning Path.
2. PB-10 mengambil video published dan asset-ready.
3. Katalog umum ditampilkan berdasarkan topik dan level tanpa memerlukan profil risiko/readiness.
4. Pengguna dapat memilih video yang aksesnya diizinkan.

### AF-02 — Pengguna Membuka Referensi Video dari PB-08 yang Tidak Lagi Tersedia

1. Pengguna memilih item video dari Personalized Learning Path PB-08.
2. PB-08 tidak tersedia atau reference item tidak dapat dimuat.
3. PB-10 tidak mengarang reference video atau learning unit.
4. Pengguna diarahkan kembali ke katalog umum berdasarkan topik dan level, atau melihat status item tidak tersedia sesuai konteks navigasi.
5. Katalog umum tetap tersedia selama layanan konten PB-10 berfungsi.

### AF-03 — Pengguna Memfilter Berdasarkan Topik

1. Pengguna memilih topik aktif.
2. PB-10 memvalidasi topic ID/code pada `education_topics` PB-09.
3. Backend mengambil versi video published yang mempunyai relasi ke topik tersebut.
4. Frontend menampilkan hasil atau empty state.

### AF-04 — Pengguna Memfilter Berdasarkan Level Pembelajaran

1. Pengguna memilih `LEVEL_1`, `LEVEL_2`, atau `LEVEL_3`.
2. PB-10 memvalidasi kode level.
3. Backend memfilter berdasarkan metadata versi publikasi aktif.
4. Pengguna melihat hasil filter. Filter level tidak menerbitkan entitlement.

### AF-05 — Video Dibuka dari Personalized Learning Path

1. Pengguna memilih item video dari jalur belajar PB-08.
2. PB-10 menerima video reference dan/atau canonical learning unit reference sesuai kontrak.
3. Backend memvalidasi versi publikasi aktif dan relasi kurikulum.
4. Jika valid, detail video ditampilkan dan pemeriksaan akses dilakukan seperti Main Flow.
5. Jika mapping tidak valid, sistem mengarahkan ke katalog umum atau menampilkan status materi tidak tersedia tanpa mengarang relasi.

### AF-06 — Video Level 1 Diakses

1. Pengguna memilih video Level 1.
2. PB-10 meminta keputusan akses kepada PB-11/learning access.
3. PB-11 mengonfirmasi akses gratis unlimited sesuai BR-11.
4. PB-10 meminta playback authorization dan player memulai video.
5. Tidak ada subscription berbayar yang diminta untuk akses Level 1.

### AF-07 — Video Level 2 Diakses oleh Pengguna Free dengan Kuota Tersedia

1. Pengguna Free memilih video Level 2.
2. PB-10 mengirim referensi canonical learning unit ke PB-12.
3. PB-12 memeriksa kuota tiga unit dalam periode lima jam dan status consumption.
4. Jika unit belum dikonsumsi dan kuota tersedia, PB-12 menjalankan consumption sesuai mekanisme idempotent yang disepakati.
5. PB-10 memperoleh keputusan akses dan meminta playback authorization.
6. Jika video merupakan bagian dari learning unit yang sama dengan artikel PB-09, PB-12 tetap menghitung satu unit sesuai BR-20.

### AF-08 — Video Level 2 Diakses oleh Subscriber Aktif

1. Pengguna memilih video Level 2.
2. PB-12 memeriksa subscription/entitlement dari domain pemilik.
3. Jika paket Basic, Plus, atau Premium aktif, akses Level 2 unlimited diberikan sesuai BR-14.
4. PB-10 meminta playback authorization tanpa mengurangi kuota Free.

### AF-09 — Video Level 3 Ditampilkan sebagai Preview

1. Pengguna memilih video Level 3 tanpa entitlement penuh.
2. PB-10 meminta keputusan preview kepada modul entitlement/PB-13.
3. Jika preview diizinkan, PB-10 mengembalikan metadata, thumbnail, excerpt, atau aset/segmen preview yang telah dikonfigurasi.
4. Backend tidak mengembalikan manifest/URL stream penuh.
5. Frontend menampilkan penjelasan bahwa akses penuh memerlukan hak akses yang sah sesuai kebijakan produk.

### AF-10 — Video Level 3 Diakses Penuh

1. Pengguna mempunyai pembelian satuan yang valid atau entitlement paket yang memenuhi kebijakan Level 3.
2. PB-13/entitlement memverifikasi hak akses tersebut.
3. PB-10 meminta playback authorization untuk aset penuh.
4. Provider mengembalikan token/manifest sementara.
5. Player memulai playback.

### AF-11 — Pengguna Memilih Subtitle/Caption/Transkrip

1. Pengguna membuka kontrol track pada player.
2. Player meminta daftar track dari versi publikasi aktif.
3. PB-10 hanya mengembalikan track dengan status valid/published.
4. Pengguna memilih bahasa/format yang tersedia.
5. Player memuat track tersebut. Jika tidak ada track yang cocok, player tetap berjalan tanpa menampilkan error yang menghalangi video.

### AF-12 — Content Manager Membuat Draft Video

1. Content Manager membuka dashboard editorial.
2. Backend memvalidasi sesi PB-03 dan permission PB-30, misalnya `VIDEO_CREATE`.
3. Content Manager mengisi metadata awal: judul, ringkasan, level, topik, owner, author, sumber, dan informasi sponsorship bila relevan.
4. PB-10 memvalidasi metadata dan topik aktif dari PB-09.
5. Sistem membuat record video induk dan versi awal `DRAFT`.
6. Video belum terlihat pada katalog publik.

### AF-13 — Content Manager Menyiapkan dan Memproses Aset Video

1. Content Manager mengunggah aset melalui alur upload/provider yang disetujui atau memilih metode embed eksternal yang telah di-allowlist.
2. PB-10 memvalidasi tipe/ukuran file atau domain/provider sesuai konfigurasi.
3. File disimpan di object storage atau dikirim ke video hosting provider; relational database hanya menyimpan asset reference dan metadata.
4. Jika provider melakukan transcoding/processing, PB-10 menyimpan status `PENDING`/`PROCESSING`.
5. Provider menjalankan processing dan mengirim callback/status update.
6. Backend memvalidasi callback, event ID, asset reference, version reference, dan transisi status.
7. Jika berhasil, status media menjadi `READY`; durasi dan metadata teknis disinkronkan dari provider bila tersedia.
8. Jika gagal, status menjadi `FAILED`; Content Manager menerima pesan dan dapat melakukan retry sesuai policy provider.

### AF-14 — Content Manager Mengajukan Versi untuk Review

1. Content Manager melengkapi judul, ringkasan, level, topik, aset yang siap, durasi, subtitle/transkrip, sumber/hak penggunaan, disclosure, dan metadata wajib.
2. Content Manager menekan submit review.
3. Backend memvalidasi permission dan seluruh metadata wajib.
4. Sistem mengubah status versi dari `DRAFT` menjadi `IN_REVIEW` dan merekam timestamp.
5. Reviewer menerima item dalam antrean review.

### AF-15 — Reviewer Menolak Versi Video

1. Reviewer membuka versi berstatus `IN_REVIEW`.
2. Sistem memvalidasi permission `VIDEO_REVIEW`.
3. Reviewer meninjau kualitas materi, hak penggunaan media, level, sumber, subtitle, disclaimer, dan disclosure sponsor.
4. Reviewer memilih reject serta mengisi catatan.
5. Sistem mengubah status menjadi `REJECTED` dan menyimpan reviewer/timestamp/catatan.
6. Content Manager dapat memperbaiki draft dan membuat pengajuan review baru sesuai aturan versioning.

### AF-16 — Reviewer Menyetujui dan Petugas Mempublikasikan

1. Reviewer menyelesaikan pemeriksaan versi dan memilih approve.
2. Sistem memvalidasi konten, metadata, processing status, sumber/hak penggunaan, dan disclosure.
3. Versi berubah menjadi `APPROVED` dan merekam reviewer/timestamp.
4. Petugas dengan permission `VIDEO_PUBLISH` memilih publish.
5. Backend memvalidasi ulang bahwa asset ready atau delivery mode approved, tidak ada review blocking, dan belum ada konflik publish.
6. Sistem mempublikasikan versi baru secara atomik, menandai versi lama `SUPERSEDED` bila ada, serta memperbarui `last_published_at` pada video induk.
7. Audit event dikirim ke PB-30.

### AF-17 — Revisi atas Video yang Telah Dipublikasikan

1. Content Manager memilih video published dan membuat versi baru.
2. Sistem membuat `version_number` berikutnya dengan status `DRAFT`.
3. Versi lama tetap published dan tetap disajikan kepada pengguna.
4. Content Manager mengganti metadata/asset pada versi baru tanpa mengubah versi lama.
5. Versi baru menjalani processing, review, approval, dan publish seperti alur normal.
6. Hanya setelah publish berhasil versi lama menjadi `SUPERSEDED`.

### AF-18 — Petugas Mengarsipkan Video

1. Petugas dengan permission `VIDEO_ARCHIVE` memilih video.
2. Sistem meminta konfirmasi sesuai kebijakan UI.
3. Backend memvalidasi dampak terhadap konten kurikulum aktif dan referensi learning unit.
4. Jika boleh diarsipkan, status video induk menjadi `ARCHIVED`.
5. Video tidak muncul pada katalog publik; histori versi, sumber, dan audit tetap dipertahankan.
6. Penghapusan aset fisik mengikuti retention policy, legal hold, dan proses storage terpisah.

### AF-19 — Video Bersponsor

1. Content Manager menandai versi sebagai sponsored.
2. Content Manager memasukkan disclosure reference dari PB-30.
3. Backend memeriksa bahwa disclosure berstatus approved/valid.
4. Jika valid, versi dapat dilanjutkan ke review dan publikasi.
5. Frontend menampilkan label sponsor secara jelas dan tidak mengubah ranking organik karena sponsor.

### AF-20 — Provider Tidak Mengirim Subtitle/Transkrip

1. Video dipublikasikan tanpa track teks yang tersedia.
2. PB-10 mengembalikan daftar track kosong.
3. Player menyembunyikan atau menonaktifkan kontrol track sesuai desain.
4. Pemutaran video tetap dapat dilakukan apabila seluruh syarat akses dan media terpenuhi.

### AF-21 — Pengguna Melanjutkan atau Mengulang Video

1. Pengguna membuka video yang pernah ditonton.
2. Player meminta ringkasan/resume position ke PB-14 sesuai identitas pengguna dan video/learning unit reference.
3. Jika pengguna memilih Lanjutkan dan resume position valid, player mulai dari posisi terakhir tersebut.
4. Jika pengguna memilih Ulangi, player mulai dari detik 0; histori sebelumnya tidak dihapus oleh PB-10.
5. Event playback baru diteruskan ke PB-14 dan aturan progress tetap mengikuti PB-14.

## 8. Exception Flow — Kondisi Pengecualian

### EF-01 — Sesi Petugas Tidak Valid atau Kedaluwarsa

1. Content Manager/reviewer menjalankan aksi editorial.
2. PB-03 menyatakan sesi invalid/expired.
3. Backend menolak aksi mutasi dan meminta petugas login ulang.
4. Tidak ada perubahan record video/versi.

### EF-02 — Permission Editorial Tidak Memadai

1. Petugas mengakses aksi yang tidak tercakup role/permission-nya.
2. PB-30 menolak aksi.
3. Backend mengembalikan forbidden dan mencatat security/audit event sesuai kebijakan.
4. Tidak ada perubahan data editorial.

### EF-03 — Video Tidak Ditemukan atau Sudah Diarsipkan

1. Pengguna meminta detail video.
2. Backend tidak menemukan video aktif atau video berstatus archive.
3. Backend tidak meminta playback authorization.
4. Frontend menampilkan not found/unavailable state.

### EF-04 — Video Belum Memiliki Versi Publikasi

1. Pengguna meminta detail video yang hanya memiliki draft/review/rejected.
2. Backend mendeteksi tidak ada versi `PUBLISHED` aktif.
3. Body metadata internal dan asset reference tidak dikirim kepada pengguna.
4. Frontend menampilkan konten belum tersedia.

### EF-05 — Asset Masih Pending/Processing atau Gagal

1. Versi video mempunyai processing status `PENDING`, `PROCESSING`, atau `FAILED`.
2. Backend tidak menerbitkan playback authorization penuh.
3. Jika video sudah mempunyai versi published lama yang valid, versi lama tetap ditampilkan; jika tidak, video belum dapat dipublikasikan.
4. Content Manager menerima status untuk perbaikan/retry.

### EF-06 — Service Learning Access/Entitlement Tidak Tersedia

1. PB-10 meminta access decision untuk video.
2. Service pemilik mengalami timeout/error.
3. PB-10 menerapkan fail-closed untuk playback penuh/preview yang memerlukan verifikasi.
4. Frontend menampilkan status akses belum dapat diverifikasi.
5. Tidak ada URL/manifest stream penuh yang diterbitkan.

### EF-07 — Video Level 2/3 Belum Terhubung ke Canonical Learning Unit

1. Pengguna meminta video Level 2/3 yang belum mempunyai mapping unit valid.
2. PB-10 tidak membuat ID learning unit sendiri.
3. Backend menolak proses konsumsi kuota/entitlement yang membutuhkan unit atau meminta pemetaan diperbaiki melalui pemilik kurikulum.
4. Materi tidak diberi label relevansi yang tidak didukung mapping.

### EF-08 — Playback Authorization Gagal

1. Access decision mengizinkan playback.
2. Provider tidak dapat membuat signed URL/token/manifest atau respons tidak valid.
3. PB-10 tidak mengembalikan URL publik permanen sebagai fallback.
4. Frontend menampilkan playback error dan opsi retry sesuai kebijakan.
5. Hak akses/kuota tidak boleh terkonsumsi berulang akibat retry; idempotency dan timing consumption mengikuti kontrak PB-12/entitlement.

### EF-09 — Stream Provider Tidak Tersedia atau Playback Terputus

1. Player gagal memuat stream atau koneksi terputus.
2. Player menampilkan status buffering/error.
3. Pengguna dapat retry atau keluar dari player.
4. Event error dapat diteruskan untuk monitoring; tidak otomatis menandai completion.
5. Tidak ada perubahan entitlement atau kuota selain yang telah diproses secara sah oleh modul pemilik.

### EF-10 — Signed URL/Playback Token Kedaluwarsa

1. Playback token kedaluwarsa saat user mencoba memulai/melanjutkan pemutaran.
2. Player meminta authorization baru.
3. Backend mengulang access check jika diwajibkan policy.
4. Jika masih valid, token baru diterbitkan; jika tidak, playback ditolak.

### EF-11 — Metadata Editorial Wajib Tidak Lengkap

1. Content Manager mengajukan review/publish dengan field wajib kosong/tidak valid.
2. Backend menunjukkan field yang belum memenuhi validasi.
3. Status tetap `DRAFT` atau `APPROVED` sesuai state sebelumnya; tidak ada publish.
4. Content Manager memperbaiki metadata.

### EF-12 — Slug atau Video Code Duplikat

1. Content Manager menyimpan record/slug baru yang sudah digunakan.
2. Database unique constraint menolak transaksi.
3. Backend mengembalikan validasi field dan tidak membuat record duplikat.

### EF-13 — Subtitle/Caption/Transcript Tidak Valid

1. Track teks tidak memenuhi format, bahasa, storage reference, atau status yang disyaratkan.
2. Backend menolak track atau menandainya invalid.
3. Track tidak dikirim kepada player.
4. Publikasi video hanya diblokir apabila PO menetapkan track tertentu wajib; keputusan tersebut harus tercatat dalam editorial policy.

### EF-14 — Sumber atau Hak Penggunaan Media Tidak Valid

1. Video menggunakan asset pihak ketiga tetapi sumber, attribution, atau basis hak penggunaan wajib tidak dapat diverifikasi.
2. Reviewer menolak versi atau backend memblokir publish.
3. Status dan catatan penolakan disimpan.
4. Video tidak ditayangkan sampai persoalan hak penggunaan selesai.

### EF-15 — Sponsorship Disclosure Tidak Valid atau Tidak Tersedia

1. Versi ditandai sponsored.
2. PB-30 tidak menemukan disclosure reference yang valid/approved.
3. Backend memblokir submit/publish sesuai tahap proses.
4. Versi tidak dapat dipublikasikan tanpa disclosure yang disetujui.

### EF-16 — Konten Memuat Script, Embed, atau Link Berbahaya

1. Metadata, transcript, embed, atau content description mengandung script/markup/link berbahaya atau provider yang tidak diizinkan.
2. Sanitizer/allowlist validation menolak atau membersihkan elemen berbahaya.
3. Konten tidak dapat dipublikasikan sampai valid.
4. Tidak ada executable markup dikirim ke frontend.

### EF-17 — Konten Mengandung Klaim Return Pasti atau Nasihat Investasi Personal

1. Reviewer menemukan klaim return pasti atau instruksi transaksi personal.
2. Versi ditolak atau dikembalikan untuk revisi sesuai editorial policy.
3. Catatan review disimpan.
4. Versi tidak dapat dipublikasikan sebelum memenuhi BR-51/BR-52.

### EF-18 — Konflik Perubahan atau Publikasi Bersamaan

1. Dua petugas mengubah atau mempublikasikan versi video yang sama secara bersamaan.
2. Backend mendeteksi optimistic-lock/version conflict atau unique active publication conflict.
3. Hanya satu transaksi publish yang berhasil.
4. Petugas lain diminta refresh dan meninjau state terbaru.
5. Tidak boleh terjadi dua versi active `PUBLISHED` untuk video yang sama.

### EF-19 — Provider Callback Tidak Sah atau Duplikat

1. Endpoint menerima callback processing dari provider.
2. Signature, provider identity, asset reference, version reference, atau event ID tidak valid/duplikat.
3. Backend menolak callback atau mengabaikan event duplikat secara idempotent.
4. Status versi tidak berubah karena callback yang tidak sah.
5. Security event dicatat sesuai kebijakan tanpa menyimpan secret.

### EF-20 — Database atau Object Storage Gagal

1. Penyimpanan metadata/asset reference gagal atau object storage/provider tidak dapat diakses.
2. Backend menghentikan transaksi atau menandai kegagalan sesuai kemampuan kompensasi.
3. Tidak ada status published yang tercatat ketika metadata dan aset tidak konsisten.
4. Error dicatat dengan correlation ID untuk investigasi.

### EF-21 — Playback Event Gagal Dikirim ke PB-14

1. Player/PB-10 menghasilkan event playback.
2. PB-14 tidak tersedia atau event delivery gagal.
3. PB-10 melakukan retry/outbox sesuai kontrak integrasi yang disepakati.
4. Event tidak menyebabkan playback berhenti kecuali kebijakan teknis menyatakan lain.
5. PB-10 tidak menetapkan completion secara lokal; status konsistensi event dimonitor.

### EF-22 — Referensi Video dari PB-08 Tidak Dapat Diverifikasi

1. Pengguna membuka item video melalui referensi dari PB-08.
2. PB-10 tidak dapat memvalidasi reference video/unit terhadap kurikulum aktif.
3. PB-10 menolak navigasi ke reference yang tidak valid dan tidak mengarang mapping.
4. Pengguna diarahkan ke katalog umum berdasarkan topik dan level.

### EF-23 — PB-14 Tidak Tersedia untuk Resume Position

1. Pengguna memilih Lanjutkan pada video yang pernah ditonton.
2. PB-10 meminta resume position kepada PB-14 tetapi layanan tidak tersedia atau timeout.
3. PB-10 tidak mengarang atau menggunakan posisi lokal yang tidak terverifikasi.
4. Player menampilkan bahwa posisi terakhir belum dapat dimuat dan menonaktifkan pilihan Lanjutkan untuk sesi tersebut.
5. Jika kebijakan produk mengizinkan, pengguna tetap dapat memilih Ulangi dari awal; playback dimulai dari detik 0 dan event dikirim/retry ke PB-14 sesuai kontrak integrasi.

## 9. Kondisi Akhir (Postconditions)

### 9.1. Katalog/Detail/Playback Berhasil

1. Pengguna hanya melihat versi video yang layak ditampilkan secara publik.
2. Topik dan level berasal dari metadata versi aktif serta taxonomy bersama PB-09.
3. Jika video dibuka dari Personalized Learning Path PB-08, referensi video/unit divalidasi terhadap mapping kurikulum; PB-10 tidak membuat relevansi atau urutan learning path.
4. Playback penuh/preview mengikuti access decision server-side dari modul pemilik.
5. Stream/manifest/token yang diterbitkan mempunyai cakupan dan masa berlaku sesuai provider/policy.
6. Subtitle/caption/transkrip yang ditawarkan berasal dari track valid pada versi publikasi aktif.
7. Sumber, disclaimer, update date, dan sponsor disclosure (bila ada) ditampilkan sesuai versi aktif.
8. Event playback dan permintaan resume diintegrasikan dengan PB-14 jika tersedia; PB-10 tidak menetapkan completion atau menyimpan resume position sebagai source of truth. Jika PB-14 belum tersedia, playback dari awal tetap berfungsi.

### 9.2. Workflow Editorial Berhasil

1. Video dan versi mempunyai status yang dapat ditelusuri.
2. Owner, author, reviewer, timestamp, processing status, source/right reference, dan disclosure tercatat sesuai kebutuhan.
3. Hanya versi approved dan asset ready/delivery mode validated yang dapat dipublikasikan.
4. Revisi tidak menimpa versi publikasi sampai versi baru lolos proses dan berhasil dipublikasikan.
5. Aset dan track teks dihubungkan melalui reference, bukan disimpan sebagai binary dalam database relasional.
6. Perubahan editorial/processing menghasilkan audit event PB-30.

### 9.3. Proses Ditolak/Gagal

1. Tidak ada playback URL/manifest penuh yang dikirim saat entitlement atau asset readiness tidak dapat diverifikasi.
2. Tidak ada perubahan editorial tidak sah yang disimpan.
3. Tidak ada publikasi ganda atau versi aktif ganda.
4. Status/error reason dan correlation ID tersedia untuk pemeriksaan sesuai permission.
5. Kegagalan PB-08 tidak menghilangkan katalog umum; kegagalan provider/access service tidak membuka akses media.

## 10. Business Rules Terkait

- **BR-05:** Aksi personal memerlukan identitas/autentikasi sesuai kebijakan.
- **BR-11–BR-18:** Akses level pembelajaran, kuota, pembelian satuan, kredit Plus, dan Premium dikendalikan modul pemilik.
- **BR-19:** Progress belajar dan resume position disimpan/dikelola pada PB-14.
- **BR-20:** Artikel dan video dalam satu learning unit dapat dihitung sebagai satu unit jika dikonfigurasi demikian.
- **BR-27:** Akses paket berbayar mengikuti lifecycle subscription; konten satuan yang dibeli mengikuti kebijakan pembelian.
- **BR-49:** Konten memiliki owner/reviewer, status publikasi, tanggal pembaruan, dan sumber eksternal bila menggunakan data eksternal.
- **BR-50:** Sponsorship harus dilabeli jelas dan tidak memengaruhi ranking organik.
- **BR-51:** Tidak boleh ada klaim atau implikasi keuntungan pasti.
- **BR-52:** Konten premium/analisis tidak boleh menjadi nasihat investasi yang memerlukan izin.
- **BR-53:** Data untuk personalisasi/progress diproses sesuai dasar dan tujuan.

## 11. Mermaid Flowchart

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna membuka Education Center]
    B --> C[PB-10 mengambil video published dan metadata]
    C --> D{Versi published dan asset siap?}
    D -- Tidak --> X[Video tidak ditampilkan]
    D -- Ya --> E[Filter katalog berdasarkan topik dan level]
    E --> F[Tampilkan katalog video]
    F --> G[Pengguna memilih video]
    G --> H[Ambil versi published aktif]
    H --> I{Versi dan mapping konten valid?}
    I -- Tidak --> Y[Konten tidak tersedia]
    I -- Ya --> J[Request access decision ke PB-11 sampai PB-13]
    J --> K{Playback penuh diizinkan?}
    K -- Ya --> L[Request playback authorization ke provider]
    K -- Tidak --> M{Preview Level 3 diizinkan?}
    M -- Ya --> N[Request aset atau segmen preview]
    M -- Tidak --> O[Tampilkan locked atau access unverified]
    L --> P{Authorization valid?}
    N --> P
    P -- Tidak --> Q[Tampilkan playback error]
    P -- Ya --> R[Player memuat stream atau preview]
    R --> S{Lanjutkan atau ulangi?}
    S -- Lanjutkan --> T[Ambil resume position dari PB-14]
    S -- Ulangi --> U[Mulai dari detik 0]
    T --> V[Putar video]
    U --> V
    V --> W{Track subtitle tersedia?}
    W -- Ya --> Z[Muat subtitle atau transcript]
    W -- Tidak --> AA[Putar tanpa track teks]
    Z --> AB[Kirim playback event ke PB-14]
    AA --> AB
    AB --> AC[PB-14 mengelola progress dan completion]
    AC --> AD([Selesai])
    O --> AD
    Q --> AD
    X --> AD
    Y --> AD
```


## 12. Referensi dan Traceability

| Referensi | Kaitan pada flow |
|---|---|
| Master Product Backlog PB-10 | Menyediakan video edukasi sebagai fitur utama. |
| PRD §5.4 | Level 1–3, akses, dan artikel-video sebagai satu learning unit bila dikonfigurasi. |
| PRD §6.1–§6.2 | Video edukasi dan Education Center Phase 1. |
| PRD §7.8 / BR-11–BR-20 | Akses pembelajaran, kuota, entitlement, unit, dan progress. |
| PRD §7.8 / BR-49–BR-53 | Editorial metadata, sponsorship, content safety, dan privacy. |
| PRD §8.3 | Streaming/hosting tanpa mewajibkan unduh seluruh file sebelum playback. |
| PRD §8.5 | Subtitle/transkrip direkomendasikan jika tersedia. |
| PB-08 | Menjadi entry point untuk membuka video dari item jalur belajar; PB-10 memvalidasi reference tanpa menyusun ranking/personalization katalog. |
| PB-09 | Master `education_topics` dan pola editorial/versioning yang digunakan bersama. |
| PB-11–PB-13 | Canonical learning unit, kurikulum, dan access decisions. |
| PB-12 | Kuota Level 2 dan konsumsi unit. |
| PB-14 | Playback event, resume position, progress, assessment, completion; integrasi Continue diaktifkan setelah kontrak tersedia. |
| PB-30 | RBAC, audit log, compliance, sponsorship disclosure. |

## 13. Catatan Implementasi untuk Role Terkait

### Frontend Developer

- Pisahkan komponen katalog, kartu, detail, video player, subtitle selector, dan state full/preview/locked.
- Jangan menampilkan permanent public playback URL atau mengandalkan validasi entitlement di frontend.
- Tampilkan loading, buffering, error, retry, subtitle availability, sumber, disclaimer, dan sponsor label secara konsisten.
- Gunakan katalog umum jika PB-08 tidak tersedia.
- Ambil resume position dari kontrak PB-14; jangan membuat penyimpanan progres paralel.

### Backend Developer

- Ambil versi `PUBLISHED` aktif dan cek asset readiness sebelum playback.
- Minta access decision dari modul pemilik; fail-closed jika hasil tidak dapat diverifikasi.
- Gunakan abstraction untuk video provider sampai vendor final disetujui.
- Validasi provider callback, event ID, identity asset/version, status transition, dan idempotency.
- Terbitkan token/URL playback sementara dengan masa berlaku terbatas.
- Teruskan event playback ke PB-14; jangan menyelesaikan unit atau mengurangi kuota secara lokal.
- Periksa permission editorial melalui PB-30 untuk setiap operasi mutasi.

### Database Developer

- Reuse `education_topics` milik PB-09; jangan membuat master topik/video kategori terpisah.
- Simpan metadata dan asset reference pada relational DB; file video/track teks tetap pada storage/provider.
- Terapkan unique version, status enum/code set, satu publikasi aktif, immutable published version, dan FK `RESTRICT`.
- Jangan membuat tabel learning unit, quota, entitlement, progress, user session, atau audit baru.

### QA / Tester

- Uji katalog/video version, asset readiness, taxonomy bersama, level filter, dan fallback personalisasi.
- Uji access decision Level 1/2/3, preview, full access, dan satu learning unit artikel-video.
- Uji tidak adanya kebocoran URL/manifest/token/asset penuh melalui API, HTML, cache, atau frontend.
- Uji processing callback invalid/duplicate, signed URL expiry, provider outage, subtitle, source/right validation, sponsorship, dan version publishing.
- Pastikan playback events tidak otomatis menyatakan completion.

### Product Owner / Domain Reviewer / Compliance

- Menetapkan vendor/provider, upload/processing policy, supported file format, preview rule, subtitle/transcript policy, dan retention.
- Menyetujui pemetaan video ke canonical learning unit bersama PB-11–PB-13.
- Menyetujui reviewer policy, hak penggunaan media, attribution, sumber, disclaimer, dan editorial checklist.
- Menentukan akses anonim Level 1 dan integrasi telemetry PB-14.
