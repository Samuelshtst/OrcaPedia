# US-10: Education Video Management

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-10 |
| ID Product Backlog | PB-10 |
| Nama fitur | Education Video Management |
| Urutan prioritas | 11 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 |
| Aktor utama | Pengguna OrcaPedia |
| Aktor pendukung | Content Manager, reviewer/petugas yang berwenang, PB-03 Authentication & Session Management, PB-08 Dashboard & Personalized Learning Path, PB-09 Education Article Management, PB-11–PB-13 Learning Access & Curriculum, PB-12 Level 2 Access, PB-14 Learning Progress & Assessment, PB-30 Admin/RBAC/Audit/Compliance, video hosting/streaming provider, object storage |
| Kebutuhan database | Perlu |
| Sumber utama | PRD OrcaPedia v1.0 §5.4, §6, §7.8, §8.3, §8.5; Master Product Backlog OrcaPedia 30 PB; PB-08; PB-09; PB-30 |

## 2. User Story

**Sebagai pengguna, saya ingin menemukan dan menonton video edukasi reksa dana yang dikelompokkan berdasarkan topik dan level pembelajaran, serta dapat melanjutkan atau mengulang video, agar saya dapat memahami materi melalui penjelasan audiovisual yang melengkapi artikel edukasi.**

## 3. Deskripsi Fitur

PB-10 menyediakan katalog, detail, dan pemutaran video edukasi reksa dana. Pengguna dapat menemukan video berdasarkan topik dan level pembelajaran, lalu menonton, melanjutkan dari posisi terakhir, atau mengulang video dari awal sesuai data playback yang dikelola PB-14. Video juga dapat dibuka melalui referensi materi pada Personalized Learning Path PB-08 apabila mapping konten terhadap canonical learning unit telah tersedia dan valid. PB-10 tidak menghitung relevansi profil atau menyusun jalur belajar. Video yang tersedia dapat berupa materi Level 1, Level 2, atau Level 3 sesuai metadata versi video.

Video ditayangkan melalui mekanisme hosting/streaming yang sesuai. Sistem tidak memaksa pengguna mengunduh seluruh file sebelum video dapat diputar. Metadata video, status aset media, versi editorial, durasi, thumbnail, subtitle/transkrip jika tersedia, referensi sumber, dan informasi publikasi dikelola secara terstruktur. Provider video hosting/streaming belum ditentukan dalam PRD sehingga implementasi harus menggunakan abstraksi provider dan tidak mengunci desain pada vendor tertentu.

PB-10 juga menjadi pemilik workflow editorial video, meliputi pembuatan draft, pengelolaan metadata, penyiapan aset video, pemantauan pemrosesan media, pengajuan review, approval, publikasi, revisi, dan pengarsipan. Akses petugas diperiksa melalui RBAC PB-30. Perubahan konten dilakukan melalui layanan PB-10, bukan direct database write dari PB-30.

PB-10 tidak menentukan hak akses Level 1, kuota Level 2, atau entitlement Level 3 secara mandiri. Pemeriksaan hak akses didelegasikan kepada modul learning access/entitlement yang berwenang. Satu video tidak otomatis sama dengan satu learning unit. Kurikulum PB-11–PB-13 menentukan apakah video berdiri sebagai unit tersendiri atau terintegrasi bersama artikel PB-09 sebagai satu learning unit. Penghitungan kuota Level 2 tetap berdasarkan learning unit, bukan jumlah media yang dibuka.

PB-10 juga tidak menjadi source of truth untuk watch progress, resume position, assessment, atau completion. Event pemutaran dapat diteruskan kepada PB-14, sedangkan definisi progres dan ambang penyelesaian video ditetapkan oleh PB-14/kurikulum.

## 4. Ruang Lingkup Fitur

### 4.1. Termasuk (In Scope)

1. Menampilkan katalog video edukasi yang mempunyai versi publikasi aktif dan aset media yang siap diputar atau metode penyajian eksternal yang telah disetujui.
2. Mengelompokkan dan memfilter video berdasarkan taxonomy topik bersama `education_topics` milik PB-09.
3. Mengelompokkan dan memfilter video berdasarkan metadata level `LEVEL_1`, `LEVEL_2`, atau `LEVEL_3`.
4. Mendukung pembukaan video dari Personalized Learning Path PB-08 melalui referensi video/canonical learning unit yang valid; PB-10 tidak menghitung relevansi profil atau menyusun personalisasi jalur.
5. Menampilkan kartu video dengan judul, ringkasan, thumbnail, topik, level, durasi, tanggal publikasi/pembaruan, dan metadata lain yang telah disetujui.
6. Menampilkan halaman detail dan pemutar video yang responsif pada desktop, tablet, dan mobile.
7. Mendukung pilihan melanjutkan video dari posisi terakhir yang tersedia pada PB-14 atau mengulang video dari awal. Resume position tetap dimiliki PB-14; PB-10 hanya mengintegrasikan player dengan layanan tersebut.
8. Memutar video melalui mekanisme streaming/hosting yang sesuai dan tidak mewajibkan pengunduhan seluruh file sebelum pemutaran.
9. Menghasilkan atau meminta playback authorization/token melalui backend/provider yang disetujui; URL/token playback sementara tidak menjadi tautan publik permanen.
10. Mendukung track subtitle, caption, atau transkrip apabila tersedia dan sesuai format yang disepakati.
11. Memeriksa hak akses video melalui modul pemilik learning access/entitlement sebelum memberikan akses playback penuh.
12. Mendukung preview Level 3 sesuai kebijakan PB-13 tanpa membocorkan aset atau stream penuh.
13. Mengelola workflow editorial video: draft, penyiapan aset, processing, review, approval, publish, revision, dan archive.
14. Menyimpan metadata owner, author, reviewer, status publikasi, status pemrosesan media, durasi, tanggal publikasi/pembaruan, dan referensi sumber/izin penggunaan bila diperlukan.
15. Mendukung versioning agar revisi baru tidak menggantikan video yang sedang dipublikasikan sebelum versi baru siap, disetujui, dan dipublikasikan.
16. Mendukung label/disclosure sponsorship apabila video disponsori dan disclosure telah disetujui melalui mekanisme PB-30.
17. Mengirim event pemutaran seperti `VIDEO_STARTED`, `VIDEO_PROGRESS`, dan `VIDEO_PLAYBACK_ENDED` kepada PB-14 sesuai kontrak integrasi; event ini bukan penetapan completion oleh PB-10.
18. Menyediakan status pemutaran yang jelas, termasuk loading, buffering, unavailable, playback error, dan retry yang aman.
19. Menjaga aset video, subtitle, dan transkrip melalui object storage/video hosting provider; database relasional hanya menyimpan metadata dan referensi aset.

### 4.2. Tidak Termasuk (Out of Scope)

1. Pengelolaan artikel, body artikel, dan versi artikel teks — PB-09.
2. Pembuatan canonical learning unit, kurikulum, atau penggabungan artikel-video sebagai satu learning unit — PB-11–PB-13.
3. Penetapan hak akses gratis unlimited Level 1, kuota Level 2, kredit Level 3, atau paket Premium — PB-11–PB-13, PB-15, dan PB-20.
4. Pengurangan kuota Level 2, penerbitan entitlement Level 3, subscription, pembelian satuan, order, atau pembayaran — PB-12, PB-13, PB-15–PB-20.
5. Penentuan watch progress, resume position, aturan persentase completion, kuis, assessment, atau status selesai belajar — PB-14.
6. Penyusunan algoritma personalisasi/learning path dan assignment jalur belajar — PB-08.
7. Pengelolaan taxonomy topik paralel — PB-10 menggunakan kembali `education_topics` dari PB-09.
8. Pengelolaan akun, sesi pengguna, role, permission, audit log, dokumen kebijakan, dan master disclosure terpusat — PB-02/PB-03/PB-30.
9. Pemilihan final vendor video hosting/streaming, CDN, codec, bitrate, format encoding, atau teknologi player; keputusan teknis ditetapkan pada technical specification/tech-stack setelah evaluasi.
10. Sistem DRM, watermarking tingkat lanjut, live streaming, webinar interaktif, komentar, rating video, forum, rekomendasi machine learning, atau fitur sosial yang belum ditetapkan pada PRD/Master Product Backlog.
11. Penyimpanan file video biner di database relasional.
12. Pemberian rekomendasi investasi personal, instruksi transaksi, atau nasihat investasi yang termasuk aktivitas berizin.

## 5. Acceptance Criteria

### AC-01 — Katalog Hanya Menampilkan Video yang Dipublikasikan dan Siap Disajikan

**Given** pengguna membuka Education Center, **When** sistem mengambil katalog video, **Then** sistem hanya menampilkan video yang mempunyai versi aktif berstatus `PUBLISHED` dan video induknya tidak berstatus `ARCHIVED`, dan aset atau metode penyajiannya berstatus layak digunakan.

### AC-02 — Video Menggunakan Taxonomy Topik Bersama

**Given** video terpublikasi telah dikaitkan dengan topik aktif, **When** katalog ditampilkan, **Then** video menggunakan master `education_topics` milik PB-09 dan PB-10 tidak membuat daftar topik atau taxonomy paralel.

### AC-03 — Pengguna Dapat Memfilter Berdasarkan Topik

**Given** katalog memiliki beberapa topik aktif, **When** pengguna memilih suatu topik, **Then** sistem hanya menampilkan video terpublikasi yang terhubung dengan topik tersebut dan menyediakan empty state apabila tidak ada hasil.

### AC-04 — Pengguna Dapat Memfilter Berdasarkan Level Pembelajaran

**Given** video terpublikasi memiliki klasifikasi level, **When** pengguna memilih `LEVEL_1`, `LEVEL_2`, atau `LEVEL_3`, **Then** sistem menampilkan video dengan klasifikasi yang sesuai dan tidak menganggap metadata level sebagai pemberian hak akses.

### AC-05 — Video Dapat Dibuka dari Personalized Learning Path

**Given** pengguna memilih video dari Personalized Learning Path PB-08, **When** PB-10 menerima referensi video atau canonical learning unit, **Then** sistem memvalidasi referensi tersebut terhadap versi video yang dipublikasikan dan mapping kurikulum yang sah tanpa menghitung ulang profil atau menyusun jalur belajar.

### AC-06 — Katalog Umum Tidak Bergantung pada Profil Pengguna

**Given** pengguna membuka Education Center secara langsung tanpa melalui Personalized Learning Path, **When** katalog dimuat, **Then** sistem tetap menampilkan video berdasarkan topik dan level pembelajaran tanpa mensyaratkan data profil untuk menyajikan katalog umum.

### AC-07 — Detail Menggunakan Versi Publikasi Aktif

**Given** video mempunyai versi yang sedang dipublikasikan, **When** pengguna membuka detail video, **Then** sistem menampilkan metadata versi `PUBLISHED` aktif, bukan draft atau versi yang masih dalam review.

### AC-08 — Video yang Tidak Dipublikasikan Tidak Dapat Diakses Pengguna Umum

**Given** video masih draft, sedang direview tanpa versi publikasi aktif, ditolak, atau telah diarsipkan, **When** pengguna meminta detail atau playback, **Then** sistem tidak mengirimkan metadata sensitif maupun aset stream penuh dan menampilkan status tidak tersedia sesuai kebijakan UI.

### AC-09 — Video Diputar dengan Mekanisme Streaming/Hosting yang Sesuai

**Given** pengguna mempunyai hak akses untuk menonton video, **When** player memulai pemutaran, **Then** sistem menyediakan mekanisme playback yang sesuai dan tidak mewajibkan pengunduhan seluruh file video sebelum video dapat diputar.

### AC-10 — Playback Authorization Dilakukan di Backend

**Given** pengguna meminta playback penuh, **When** backend menerbitkan atau meminta playback authorization, **Then** backend terlebih dahulu memverifikasi identitas, status publikasi, status aset, dan keputusan hak akses; frontend tidak dapat memperoleh stream penuh hanya dengan mengubah parameter request.

### AC-11 — URL atau Token Playback Bersifat Terbatas

**Given** provider mengembalikan URL/token playback sementara, **When** backend meneruskan informasi playback kepada player, **Then** URL/token memiliki masa berlaku dan cakupan sesuai kebijakan provider, tidak disimpan sebagai permanent public URL, dan tidak dicatat pada audit log dalam bentuk rahasia.

### AC-12 — Akses Level 1 Mengikuti Kebijakan Gratis Unlimited

**Given** video diklasifikasikan sebagai Level 1 dan telah dipublikasikan, **When** pengguna meminta playback penuh, **Then** sistem mengikuti kebijakan Level 1 gratis dan unlimited dari PB-11 serta tidak meminta subscription berbayar.

### AC-13 — Kuota Level 2 Diperiksa oleh PB-12

**Given** pengguna membuka video Level 2, **When** sistem memeriksa akses atau konsumsi unit, **Then** PB-10 meminta keputusan kepada PB-12 dan tidak menghitung atau mengurangi kuota Level 2 secara lokal.

### AC-14 — Artikel dan Video dalam Satu Learning Unit Tidak Dihitung Ganda

**Given** video menjadi bagian dari learning unit yang juga memuat artikel PB-09, **When** pengguna menonton video, **Then** PB-10 meneruskan identitas konten/unit sesuai kontrak kurikulum dan tidak membuat konsumsi unit kedua; aturan penghitungan satu unit tetap dimiliki PB-12.

### AC-15 — Preview Level 3 Tidak Membocorkan Stream Penuh

**Given** pengguna belum memiliki hak akses penuh Level 3, **When** pengguna membuka video Level 3, **Then** sistem hanya memberikan metadata, excerpt, thumbnail, atau aset/segmen preview yang secara eksplisit diizinkan dan tidak memberikan akses terhadap stream penuh melalui manifest, URL, token, HTML, cache, atau payload frontend.

### AC-16 — Akses Penuh Level 3 Mengikuti Entitlement Resmi

**Given** pengguna membuka video Level 3, **When** sistem memeriksa hak akses, **Then** stream penuh hanya diberikan jika entitlement pembelian satuan atau paket Premium/aturan akses sah telah diverifikasi oleh modul pemilik; paket Plus mengikuti aturan kredit Level 3 yang ditetapkan pada domain entitlement.

### AC-17 — Subtitle, Caption, atau Transkrip Ditampilkan Jika Tersedia

**Given** versi video memiliki track subtitle/caption/transkrip yang valid dan dipublikasikan, **When** pengguna membuka player, **Then** sistem menyediakan track sesuai bahasa dan format yang didukung; jika tidak tersedia, sistem tidak menampilkan kontrol track yang rusak atau mengklaim track tersedia.

### AC-18 — Metadata Video Ditampilkan Secara Konsisten

**Given** versi video telah dipublikasikan, **When** halaman detail ditampilkan, **Then** sistem menampilkan judul, ringkasan, topik, level pembelajaran, thumbnail, durasi, tanggal publikasi/pembaruan, sumber, disclaimer, dan disclosure sponsor bila relevan berdasarkan versi aktif.

### AC-19 — Event Playback Diteruskan kepada PB-14

**Given** pengguna mulai atau melanjutkan pemutaran video, **When** event playback terjadi, **Then** PB-10 mengirim event sesuai kontrak PB-14 dengan identitas user/session atau anonymous context yang diizinkan, video/version reference, learning unit reference jika tersedia, timestamp, dan event ID yang dapat ditelusuri.

### AC-20 — PB-10 Tidak Menetapkan Completion atau Resume Position

**Given** pengguna menonton sebagian atau seluruh video, **When** PB-10 menerima event pemutaran, **Then** PB-10 tidak menetapkan status learning unit `COMPLETED` dan tidak menjadi source of truth resume position; aturan progres, posisi terakhir, dan ambang completion dimiliki PB-14.

### AC-21 — Pengguna Dapat Melanjutkan atau Mengulang Video

**Given** pengguna pernah menonton video dan PB-14 memiliki resume position yang valid, **When** pengguna memilih melanjutkan, **Then** player memulai dari posisi terakhir yang diberikan PB-14; apabila pengguna memilih mengulang, player memulai dari awal. PB-10 tidak menyimpan resume position sebagai source of truth.

### AC-22 — Video Baru Dibuat sebagai Draft

**Given** Content Manager memiliki permission membuat video, **When** Content Manager membuat record video baru, **Then** sistem membuat video induk dan versi awal berstatus `DRAFT` serta tidak menampilkannya pada katalog publik.

### AC-23 — Aset Media Harus Siap Sebelum Publikasi

**Given** versi video membutuhkan upload, hosting, atau pemrosesan media, **When** Content Manager mengajukan versi untuk review/publikasi, **Then** sistem memastikan asset reference, status pemrosesan, durasi, dan metadata wajib telah valid; versi dengan status processing `PENDING`, `PROCESSING`, atau `FAILED` tidak boleh dipublikasikan sebagai playback penuh.

### AC-24 — Status Processing Diperbarui Secara Terkendali

**Given** provider mengirim status pemrosesan media, **When** backend menerima callback/status update, **Then** sistem memvalidasi sumber callback, identitas aset/versi, urutan status, dan event ID/idempotency sesuai kemampuan provider sebelum memperbarui status processing.

### AC-25 — Pengajuan Review Memerlukan Metadata Editorial yang Lengkap

**Given** Content Manager mengajukan versi video, **When** sistem memvalidasi pengajuan, **Then** sistem memastikan judul, ringkasan, level, topik, owner, author, asset reference, durasi atau metadata durasi provider, sumber/izin penggunaan yang diwajibkan, dan disclosure bila sponsored telah terisi sesuai kebijakan.

### AC-26 — Reviewer Dapat Menyetujui atau Menolak Versi

**Given** versi video berstatus `IN_REVIEW`, **When** reviewer berwenang memeriksa konten, **Then** reviewer dapat memberikan keputusan `APPROVED` atau `REJECTED`, catatan review, identitas reviewer, dan timestamp; keputusan hanya dapat dilakukan dengan permission PB-30.

### AC-27 — Publikasi Hanya untuk Versi Approved dan Asset Ready

**Given** versi video sudah `APPROVED` dan asetnya `READY` atau mempunyai mode penyajian yang sah dan tervalidasi, **When** petugas berwenang mempublikasikan versi, **Then** sistem mengaktifkan versi tersebut dan memperbarui status video induk tanpa menerbitkan versi yang belum disetujui atau belum siap.

### AC-28 — Revisi Tidak Menimpa Versi Publikasi Aktif

**Given** video telah dipublikasikan dan Content Manager membuat revisi, **When** versi baru sedang draft, processing, atau review, **Then** versi publikasi lama tetap menjadi versi aktif sampai versi baru memenuhi seluruh syarat dan berhasil dipublikasikan.

### AC-29 — Pengarsipan Tidak Menghapus Histori Versi atau Aset

**Given** petugas berwenang mengarsipkan video, **When** proses archive dijalankan, **Then** video tidak lagi muncul pada katalog publik, tetapi metadata historis, referensi versi, dan audit tetap dapat ditelusuri sesuai kebijakan retensi; penghapusan fisik aset mengikuti kebijakan retensi dan legal hold.

### AC-30 — Referensi Sumber dan Hak Penggunaan Dapat Ditelusuri

**Given** video menggunakan materi eksternal, musik, gambar, data, footage, atau media berlisensi, **When** versi diajukan untuk review/publikasi, **Then** sistem menyimpan referensi sumber, atribusi, dan dasar/hak penggunaan yang diperlukan serta mencegah publikasi jika validasi wajib tidak terpenuhi.

### AC-31 — Video Bersponsor Harus Memiliki Disclosure yang Disetujui

**Given** video ditandai sponsored, **When** Content Manager mengajukan atau mempublikasikan versi, **Then** sistem mensyaratkan referensi disclosure yang disetujui PB-30 dan menampilkan label sponsor secara jelas; sponsorship tidak boleh diam-diam memengaruhi urutan katalog organik.

### AC-32 — Konten Tidak Boleh Menjanjikan Return atau Menjadi Nasihat Personal

**Given** video berisi materi edukasi reksa dana, **When** versi melewati review, **Then** reviewer memastikan konten tidak menjanjikan keuntungan pasti, tidak memberikan instruksi beli/jual personal, dan tetap berada dalam batas edukasi sesuai BR-51 dan BR-52.

### AC-33 — Perubahan Editorial dan Processing Dapat Diaudit

**Given** petugas membuat, memperbarui, submit, review, publish, archive, atau memproses ulang aset video, **When** aksi berhasil dilakukan, **Then** sistem mengirim audit event yang aman ke PB-30 tanpa menyimpan password, token playback, signed URL, atau secret provider.

### AC-34 — Kegagalan Provider Tidak Membuka Akses yang Tidak Sah

**Given** provider streaming/hosting atau layanan access decision mengalami timeout/gangguan, **When** pengguna meminta playback, **Then** sistem menampilkan status yang sesuai, tidak memberikan URL/stream fallback yang tidak terlindungi, dan tidak mengubah hak akses pengguna.

### AC-35 — Player dan Katalog Responsif

**Given** pengguna membuka katalog atau detail video melalui desktop, tablet, atau mobile, **When** halaman dirender, **Then** metadata, kontrol player, subtitle, pesan error, dan navigasi tampil dengan layout responsif dan dapat digunakan.

## 6. Business Rules Terkait

- **BR-05:** Aksi personal memerlukan identitas/autentikasi sesuai kebijakan; akses anonim Level 1 mengikuti keputusan produk yang ditetapkan.
- **BR-11:** Seluruh materi Level 1 gratis dan unlimited.
- **BR-12–BR-14:** Pengguna Free memperoleh tiga unit materi Level 2 per periode lima jam; reset dihitung setelah unit gratis ketiga digunakan; pelanggan Basic, Plus, dan Premium memperoleh Level 2 unlimited selama subscription aktif.
- **BR-15–BR-18:** Seluruh materi Level 3 berbayar; preview tidak memberikan akses penuh; akses melalui pembelian satuan/kredit Plus/Premium mengikuti entitlement resmi.
- **BR-19:** Progress belajar disimpan dan dapat diakses kembali sesuai domain PB-14.
- **BR-20:** Artikel dan video dalam satu learning unit dapat dihitung sebagai satu unit kuota jika kurikulum mengonfigurasikannya demikian.
- **BR-27:** Akses subscription mengikuti masa aktif; akses konten Level 3 yang dibeli satuan mengikuti ketentuan pembelian.
- **BR-30–BR-35:** Bila checkout/entitlement diperlukan, status pembayaran dan hak akses berasal dari domain pembayaran/subscription; PB-10 tidak mengaktifkan akses dari callback frontend.
- **BR-49:** Konten memiliki owner/reviewer, status publikasi, tanggal pembaruan, dan referensi sumber apabila menggunakan informasi eksternal.
- **BR-50:** Materi sponsor harus diberi label jelas dan dipisahkan dari ranking/perbandingan organik.
- **BR-51:** Konten tidak boleh menyatakan atau menyiratkan keuntungan pasti.
- **BR-52:** Konten premium/analisis harus direview agar tidak berubah menjadi nasihat investasi yang termasuk aktivitas berizin.
- **BR-53:** Data pengguna yang digunakan untuk playback/progres harus diproses sesuai dasar, tujuan, dan pembatasan yang berlaku.

## 7. Input dan Output Fitur

### 7.1. Input

| Input | Sumber | Keterangan |
|---|---|---|
| Filter topik | Pengguna | ID/kode topik aktif dari taxonomy PB-09. |
| Filter level | Pengguna | `LEVEL_1`, `LEVEL_2`, atau `LEVEL_3`. |
| Identitas pengguna/sesi | PB-03 | Digunakan bila akses memerlukan autentikasi, access decision, atau pencatatan aktivitas. |
| Learning Path video reference | PB-08 | Digunakan hanya bila pengguna membuka video dari jalur belajar; tidak dipakai PB-10 untuk menghitung relevansi atau menyusun jalur. |
| Video ID/slug | Katalog/route | Identitas video yang dipilih. |
| Access decision | PB-11–PB-13/entitlement | Status full, preview, locked, atau unverified. |
| Asset reference dan processing status | Video hosting/object storage | Identitas aset, status pemrosesan, durasi, dan metode delivery. |
| Draft metadata video | Content Manager | Judul, ringkasan, level, topik, aset, durasi, owner, author, sumber, dan sponsorship bila relevan. |
| Subtitle/caption/transcript track | Content Manager/storage | Bahasa, format, lokasi aset, dan status publikasi track. |
| Review decision | Reviewer berwenang | Approve/reject dan catatan review. |
| Playback/resume request dan event | Player/PB-14 | Resume position saat pengguna melanjutkan serta event start/progress/pause/ended/error sesuai kontrak PB-14. Jika PB-14 belum tersedia, playback dasar tetap mulai dari awal. |

### 7.2. Output

| Output | Penerima | Keterangan |
|---|---|---|
| Video catalogue | Frontend pengguna | Video terpublikasi dan siap disajikan beserta metadata kartu. |
| Video detail | Frontend pengguna | Metadata versi publikasi aktif, disclaimer, sumber, dan disclosure. |
| Playback authorization | Player | Token/manifest/asset URL sementara dengan cakupan dan masa berlaku sesuai provider. |
| Preview result | Frontend/player | Metadata atau aset preview yang diizinkan; bukan stream penuh. |
| Subtitle/caption/transcript tracks | Player/frontend | Track yang valid dan tersedia pada versi aktif. |
| Access result | PB-11–PB-13/entitlement | Keputusan akses; PB-10 tidak menerbitkan entitlement. |
| Playback activity event | PB-14 | Event pemutaran; bukan status penyelesaian unit. |
| Editorial workflow status | Content Manager/reviewer | Draft, processing, review, approved, rejected, published, superseded, archived. |
| Audit event | PB-30 | Event perubahan editorial/processing yang disanitasi. |

## 8. Ketergantungan dan Batas Antar-PB

| Data/Kapabilitas | Source of Truth | Peran PB-10 |
|---|---|---|
| Akun, sesi, dan identitas | PB-02/PB-03 | Menggunakan identitas/sesi; tidak membuat tabel user/session. |
| Role/permission admin | PB-30 | Memeriksa permission pada setiap API editorial. |
| Artikel edukasi dan versi artikel | PB-09 | Tidak membuat ulang data artikel; video terpisah sebagai format media. |
| Taxonomy topik | PB-09 (`education_topics`) | Menggunakan kembali master topik; hanya membuat relasi video-topik. |
| Profil risiko/readiness | PB-06/PB-07 melalui PB-08 | Tidak dibaca atau dihitung ulang oleh PB-10; bukan input katalog video. |
| Learning path assignment | PB-08 | Hanya menjadi asal navigasi bila pengguna membuka item video dari jalur; tidak digunakan untuk meranking katalog PB-10. |
| Canonical learning unit dan level kurikulum | PB-11–PB-13 | Menyediakan referensi konten video; tidak membuat master learning unit. |
| Kuota dan akses Level 2 | PB-12 | Meminta access/consumption decision sesuai learning unit; tidak mengelola kuota lokal. |
| Pembelian/akses Level 3 | PB-13/PB-16–PB-20 | Meminta entitlement; tidak memproses pembayaran. |
| Progres, resume position, completion, dan assessment | PB-14 | Mengambil resume position dan menerima event playback; PB-14 menetapkan progres dan completion. Integrasi Continue diaktifkan setelah kontrak PB-14 tersedia. |
| Object storage/video hosting | Provider/infrastruktur yang disetujui | Menyimpan file/stream; PB-10 menyimpan metadata dan asset reference. |
| Sponsorship disclosure | PB-30 | Menyimpan referensi disclosure yang disetujui; tidak membuat master disclosure baru. |
| Audit log | PB-30 | Mengirim event audit tanpa membuat tabel audit lokal. |

### Catatan Urutan Dependensi Implementasi

PB-10 berada pada urutan prioritas ke-11, sementara canonical learning unit PB-11–PB-13 dan PB-14 berada pada urutan prioritas berikutnya. Karena itu, pengembangan PB-10 dapat menyiapkan katalog, metadata, versioning, asset processing, dan player dasar terlebih dahulu, tetapi integrasi akses berbasis learning unit harus diaktifkan setelah kontrak kurikulum/access PB-11–PB-13 tersedia. Integrasi Lanjutkan/resume dan telemetry progres memerlukan PB-14. Sebelum PB-14 tersedia, player tetap dapat memutar dari awal dan mengulang video; jangan membuat tabel resume/progress sementara pada PB-10.

## 9. Asumsi, Keputusan Tertunda, dan Risiko

### 9.1. Asumsi yang Digunakan

1. Satu video mempunyai satu klasifikasi level pembelajaran pada setiap versi publikasi.
2. Satu versi video dapat dikaitkan dengan satu atau lebih topik; master topik berasal dari `education_topics` PB-09.
3. Satu video dapat mempunyai beberapa versi editorial; perubahan material terhadap versi published menghasilkan versi baru.
4. Versi published yang lama tetap digunakan sampai versi baru siap, disetujui, dan dipublikasikan.
5. File video dan track subtitle/transkrip disimpan di object storage/video hosting provider, bukan sebagai binary pada relational database.
6. `provider_asset_reference` merupakan identitas aset yang stabil; playback URL/token sementara diminta/dibuat saat playback dan tidak menjadi permanent public URL.
7. Status media `READY` diperlukan sebelum publikasi jika provider melakukan upload/transcoding/processing. Metode external embed hanya dapat digunakan jika provider dan domain telah disetujui.
8. Durasi final sebaiknya berasal dari metadata provider setelah processing; input manual hanya metadata sementara yang diverifikasi.
9. Subtitle/caption/transkrip direkomendasikan PRD jika tersedia, tetapi bahasa, format, dan kewajiban untuk tiap kategori video belum ditetapkan.
10. `education_topics` digunakan bersama PB-09 dan PB-10; tidak dibuat tabel taxonomy kedua.
11. Mapping video ke canonical learning unit ditentukan pada kurikulum PB-11–PB-13; PB-10 tidak membuat `learning_units` sendiri.
12. Access decision, kuota, entitlement, watch progress, resume position, dan completion dimiliki modul terkait.
13. Workflow editorial menggunakan RBAC dan audit terpusat PB-30.
14. Konten sponsor harus mempunyai disclosure reference yang telah disetujui PB-30 sebelum publikasi.

### 9.2. Keputusan yang Wajib Ditetapkan Product Owner/Domain Reviewer/Arsitek

1. Provider video hosting/streaming, CDN, metode upload, transcoding, adaptive streaming, dan cara callback status processing.
2. Apakah MVP menggunakan file upload internal, provider managed upload, atau approved embed dari platform pihak ketiga.
3. Format file masukan yang didukung, batas ukuran/durasi, kualitas minimum, dan kebijakan kompresi.
4. Apakah setiap video wajib mempunyai thumbnail, subtitle/caption, transcript, atau hanya direkomendasikan untuk kategori tertentu.
5. Bahasa subtitle/transkrip, format track, dan standar aksesibilitas yang harus dipenuhi.
6. Kebijakan preview Level 3: metadata/excerpt saja, segmen video pendek, atau aset preview khusus; serta batas durasinya.
7. Kebijakan anonymous playback untuk materi Level 1 dan identitas yang wajib untuk menyimpan progres.
8. Kontrak API access decision dan playback authorization dengan PB-11–PB-13/entitlement.
9. Canonical learning unit mapping dan cara satu video terintegrasi dengan artikel PB-09 pada PB-11–PB-13.
10. Event contract PB-14 untuk start, heartbeat/progress, pause, ended, resume position, deduplication, dan completion threshold.
11. Apakah owner dan reviewer wajib berbeda untuk semua video atau berdasarkan risiko/level konten.
12. Editorial review checklist, standar sumber, atribusi, hak penggunaan footage/musik/visual, dan bukti lisensi.
13. Masa berlaku signed playback URL/token, cache TTL, geoblocking bila diperlukan, dan kebijakan pengamanan asset URL.
14. Kebijakan retensi, pengarsipan, penghapusan file, backup, dan legal hold.
15. Apakah video sponsor diaktifkan pada Phase 1 atau menunggu kesiapan B2B Education Partnership Phase 3.

### 9.3. Risiko

| Risiko | Dampak | Mitigasi |
|---|---|---|
| URL/manifest video penuh bocor | Konten berbayar dapat diakses tanpa entitlement | Asset private, token/signed URL sementara, access check server-side, dan cache yang memperhatikan hak akses. |
| Video gagal diproses tetapi dipublikasikan | Pengguna tidak dapat memutar konten | Publish gate mensyaratkan processing `READY` atau delivery mode approved yang tervalidasi. |
| Perubahan video menggantikan versi aktif sebelum review | Konten belum disetujui tampil kepada pengguna | Immutable versioning dan atomic publish/supersede. |
| Taxonomy video berbeda dari artikel | Filter/topik Education Center tidak konsisten | Reuse `education_topics` PB-09. |
| Artikel dan video satu topik mengurangi kuota dua kali | Pengguna kehilangan kuota secara tidak semestinya | Learning unit canonical pada PB-11–PB-13; consumption hanya PB-12. |
| Video tidak dipetakan ke learning unit | Personalisasi/progress/kuota tidak konsisten | Jangan mengarang mapping; tandai belum eligible untuk alur kurikulum yang membutuhkan unit sampai mapping valid. |
| Provider callback duplikat/tidak sah | Status aset salah atau manipulasi status processing | Validasi signature/identity, event ID, idempotency, dan urutan state. |
| Subtitle/transkrip tidak sinkron atau rusak | Pengalaman aksesibilitas menurun | Validasi track, language/format metadata, dan QA sebelum publish. |
| Penggunaan media eksternal tidak berizin | Risiko hak cipta/kontrak | Catat sumber, attribution, right basis, bukti izin, serta review sebelum publish. |
| Konten sponsor tanpa disclosure | Konflik kepentingan dan informasi tidak transparan | Wajib approved disclosure reference PB-30 sebelum publish. |
| Video menyiratkan return pasti/nasihat personal | Risiko compliance | Editorial review sesuai BR-51/BR-52 dan disclaimer. |
| Provider tidak tersedia | Pengguna gagal menonton | Error state, retry yang aman, monitoring provider; jangan membuka stream alternatif yang tidak tervalidasi. |
| Telemetry playback dianggap completion | Progress belajar salah | Event playback diteruskan ke PB-14; PB-14 menjadi source of truth completion. |

## 10. Traceability

| Sumber | Bagian yang digunakan |
|---|---|
| PRD §5.4 | Level 1 gratis unlimited, Level 2 freemium, Level 3 paid, kombinasi artikel-video sebagai satu learning unit. |
| PRD §6 / PB-10 | Video edukasi sebagai fitur prioritas ke-11, Must, Phase 1. |
| PRD §6.1 | PB-10 menyediakan video edukasi. |
| PRD §6.2 | Education Center dengan artikel, video, dan learning access pada Phase 1. |
| PRD §7.8 / BR-11–BR-20 | Kebijakan level, kuota, entitlement, learning unit, dan progress. |
| PRD §7.8 / BR-49–BR-53 | Metadata editorial, sponsorship, klaim return, batas edukasi/nasihat, dan privacy. |
| PRD §8.3 | Video menggunakan hosting/streaming yang tidak memaksa unduh seluruh file sebelum pemutaran. |
| PRD §8.5 | Subtitle/transkrip direkomendasikan jika tersedia. |
| Master Product Backlog PB-10 | Video edukasi sebagai fitur utama dan kebutuhan database `Perlu`. |
| PB-08 / DT-08 | Video dapat dibuka dari item learning path melalui canonical learning unit reference; PB-10 tidak membangun personal ranking katalog. |
| PB-09 / US-09 / UF-09 / DT-09 | Taxonomy `education_topics` bersama, prinsip versioning editorial, akses, sponsorship, dan batas ownership artikel/video. |
| PB-11–PB-13 | Canonical learning unit serta kurikulum/akses Level 1–3. |
| PB-12 | Kuota Level 2 dihitung berdasarkan learning unit, bukan media individual. |
| PB-14 | Progress, resume position, assessment, dan completion. |
| PB-30 | RBAC petugas, audit log, compliance, dan sponsorship disclosure. |

## 11. Catatan untuk Role Terkait

### Frontend Developer

- Pisahkan tampilan katalog, filter topik/level, kartu video, halaman detail, player, pilihan subtitle, dan state akses full/preview/locked.
- Jangan mengekspos provider asset ID sensitif, permanent playback URL, signed URL yang sudah kedaluwarsa, atau stream penuh pada halaman yang belum mendapat access decision.
- Tampilkan status loading, buffering, playback error, retry, subtitle, durasi, disclaimer, sumber, dan sponsorship disclosure secara konsisten.
- Sediakan fallback katalog umum bila PB-08 tidak tersedia; jangan membuat label relevansi personal sendiri.
- Jangan menyimpan resume position sebagai source of truth lokal; gunakan kontrak PB-14.

### Backend Developer

- Ambil versi `PUBLISHED` aktif dan verifikasi status media sebelum membuat playback authorization.
- Integrasikan access decision dengan PB-11–PB-13/entitlement; Level 2 ke PB-12 dan Level 3 ke entitlement resmi.
- Gunakan mekanisme provider abstraction; jangan hardcode vendor sebelum tech-stack disetujui.
- Validasi signature/source callback processing, event ID, identity asset/version, state transition, dan idempotency.
- Buat signed playback authorization berdurasi terbatas sesuai kebijakan provider; jangan mengembalikan permanent public URL.
- Kirim playback event ke PB-14 tanpa menetapkan completion atau mengurangi kuota secara lokal.
- Validasi editorial permission menggunakan PB-30 pada setiap aksi mutasi.

### Database Developer

- Gunakan satu central schema terpusat dan satu model per tabel.
- Reuse `education_topics` PB-09; jangan membuat `video_topics` master paralel.
- Jangan membuat `learning_units`, `user_learning_progress`, `video_playback_progress`, `user_entitlements`, `user_quota`, atau `audit_logs` duplikat pada PB-10.
- Simpan file video/subtitle pada storage/provider dan hanya simpan asset reference/metadata di relational DB.
- Terapkan unique constraint video/version, satu versi `PUBLISHED` aktif, status transition constraint, dan `ON DELETE RESTRICT` untuk histori.
- Pastikan published version immutable; revisi material membuat versi baru.

### QA / Tester

- Uji katalog hanya menampilkan versi published dan asset ready.
- Uji filter taxonomy bersama, filter level, fallback PB-08, serta video yang belum mempunyai mapping learning unit.
- Uji Level 1, kuota Level 2, integrasi satu learning unit artikel-video, preview Level 3, dan entitlement full.
- Uji akses penuh tidak dapat diambil dari HTML, API, cache, manifest, signed URL, atau request yang dimodifikasi.
- Uji upload/processing success/failure, callback invalid/duplicate, revision/publish, archive, subtitle, source/rights, sponsorship, dan audit.
- Uji event start/progress/ended tidak otomatis menandai completion kecuali PB-14 memproses menurut aturan yang ditetapkan.

### Product Owner / Domain Reviewer / Compliance

- Menentukan provider/hosting strategy, batas ukuran/durasi, metode upload, preview, subtitle/transkrip, kebijakan akses anonim, dan retention.
- Menetapkan kurikulum dan mapping canonical learning unit bersama PB-11–PB-13.
- Menyetujui editorial checklist, standar hak penggunaan footage/musik/visual, sumber, disclaimer, dan pemisahan konten edukasi dari nasihat investasi.
- Menentukan aturan sponsorship/disclosure dan memastikan label ditampilkan secara jelas.
