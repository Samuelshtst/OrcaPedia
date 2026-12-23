# US-09: Education Article Management

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-09 |
| ID Product Backlog | PB-09 |
| Nama fitur | Education Article Management |
| Urutan prioritas | 10 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 |
| Aktor utama | Pengguna OrcaPedia |
| Aktor pendukung | Content Manager, reviewer/petugas yang berwenang, PB-03 Authentication & Session Management, PB-08 Dashboard & Personalized Learning Path, PB-11–PB-13 Learning Access & Curriculum, PB-14 Learning Progress & Assessment, PB-30 Admin/RBAC/Audit |
| Kebutuhan database | Perlu |
| Sumber utama | PRD OrcaPedia v1.0 §5.4, §6, §7.8; Master Product Backlog OrcaPedia 30 PB; PB-08; PB-30 |

## 2. User Story

**Sebagai pengguna, saya ingin menemukan dan membaca artikel edukasi reksa dana yang dikelompokkan berdasarkan topik, level pembelajaran, dan relevansi dengan profil saya, serta dapat membuka halaman detail materi, agar saya dapat mempelajari konsep, mekanisme, karakteristik, risiko, dan analisis reksa dana melalui format teks yang terstruktur.**

## 3. Deskripsi Fitur

PB-09 menyediakan katalog dan halaman detail artikel edukasi reksa dana. Pengguna dapat menelusuri artikel berdasarkan topik dan level pembelajaran, serta melihat artikel yang relevan dengan jalur pembelajaran/profilnya apabila informasi tersebut telah tersedia dan dapat dipetakan secara valid.

Artikel yang ditampilkan kepada pengguna harus menggunakan versi publikasi yang telah disetujui. Halaman detail memuat isi artikel, metadata pembelajaran, tanggal publikasi/pembaruan, dan referensi sumber eksternal apabila artikel menggunakan data atau informasi eksternal. Konten disajikan sebagai materi edukasi; bukan instruksi transaksi, rekomendasi beli/jual individual, atau jaminan hasil investasi.

PB-09 juga menjadi pemilik proses editorial artikel: pembuatan draft, pengelolaan revisi, pengajuan review, pencatatan reviewer, publikasi, dan pengarsipan. Akses petugas ke fungsi tersebut diperiksa oleh RBAC PB-30. Perubahan artikel dilakukan pada modul pemilik PB-09, bukan melalui direct database write dari PB-30.

PB-09 tidak menentukan hak akses Level 1, kuota Level 2, atau entitlement Level 3 secara mandiri. Pemeriksaan akses dan penghitungan unit pembelajaran didelegasikan ke PB-11–PB-13/PB-12 dan modul entitlement terkait. Satu artikel tidak otomatis sama dengan satu learning unit; konfigurasi kurikulum menentukan apakah artikel berdiri sendiri atau menjadi bagian dari learning unit yang dapat mencakup artikel dan video.

## 4. Ruang Lingkup Fitur

### 4.1. Termasuk (In Scope)

1. Menampilkan daftar artikel edukasi yang mempunyai versi publikasi aktif.
2. Mengelompokkan dan memfilter artikel berdasarkan topik dan level pembelajaran `LEVEL_1`, `LEVEL_2`, atau `LEVEL_3`.
3. Menampilkan penanda relevansi pembelajaran apabila artikel dapat dipetakan ke learning unit pada jalur belajar PB-08 yang aktif.
4. Menampilkan kartu artikel berisi informasi ringkas, seperti judul, ringkasan, topik, level, estimasi waktu baca bila tersedia, dan tanggal publikasi/pembaruan.
5. Menampilkan halaman detail berdasarkan versi artikel yang sedang dipublikasikan.
6. Menampilkan sumber/referensi yang relevan apabila artikel menggunakan informasi atau data eksternal.
7. Memeriksa hak akses artikel melalui modul pemilik entitlement/learning access sebelum mengirimkan isi penuh.
8. Mendukung preview artikel Level 3 sesuai kebijakan akses PB-13 tanpa membocorkan isi penuh.
9. Mengelola artikel melalui draft, revisi, review, approval, publish, dan archive.
10. Menyimpan metadata owner, author, reviewer, status publikasi, waktu publikasi/pembaruan, dan sumber eksternal sesuai BR-49.
11. Mendukung versi artikel agar revisi yang belum disetujui tidak menggantikan artikel yang sedang aktif dipublikasikan.
12. Mendukung label/disclosure sponsorship jika artikel disponsori dan disclosure telah disetujui melalui mekanisme PB-30.
13. Mengirim event pembukaan artikel atau referensi konten kepada PB-14 bila diperlukan, tanpa menetapkan status selesai belajar secara otomatis.

### 4.2. Tidak Termasuk (Out of Scope)

1. Pengelolaan video, streaming video, dan posisi pemutaran video — PB-10.
2. Penentuan kurikulum, pembuatan canonical learning unit, dan penggabungan artikel-video menjadi satu learning unit — PB-11–PB-13.
3. Penetapan hak akses gratis unlimited Level 1, kuota Level 2, kredit Level 3, atau paket Premium — PB-11–PB-13, PB-15, dan PB-20.
4. Pemrosesan pembayaran artikel/konten satuan dan penambahan entitlement hasil pembelian — PB-16–PB-20.
5. Pencatatan progres, aturan penyelesaian unit, kuis, dan assessment — PB-14.
6. Penyusunan algoritma personalisasi/learning path dan assignment jalur — PB-08.
7. Pengelolaan role, permission, user session, audit log, dan dokumen kebijakan secara terpusat — PB-02/PB-03/PB-30.
8. Pemberian rekomendasi investasi personal, rekomendasi transaksi, atau nasihat investasi yang termasuk aktivitas berizin.
9. Pengelolaan database video, learning unit, kuota, subscription, transaksi, dan payment ledger yang dimiliki Product Backlog lain.
10. Keyword search lanjutan, rekomendasi berbasis machine learning, komentar pengguna, forum, rating artikel, atau fitur sosial yang belum ditetapkan pada PRD/Master Product Backlog.

## 5. Acceptance Criteria

### AC-01 — Katalog Hanya Menampilkan Artikel yang Dipublikasikan

**Given** pengguna membuka Education Center, **When** sistem mengambil daftar artikel, **Then** sistem hanya menampilkan artikel yang memiliki versi aktif berstatus `PUBLISHED` dan artikel induknya tidak berstatus `ARCHIVED`.

### AC-02 — Artikel Dikelompokkan Berdasarkan Topik

**Given** terdapat artikel terpublikasi yang sudah dikaitkan dengan topik aktif, **When** katalog ditampilkan, **Then** artikel dapat dikelompokkan atau difilter berdasarkan topik tanpa membuat salinan artikel untuk setiap topik.

### AC-03 — Pengguna Dapat Memfilter Berdasarkan Topik

**Given** katalog memiliki beberapa topik yang aktif, **When** pengguna memilih suatu topik, **Then** sistem hanya menampilkan artikel terpublikasi yang terhubung dengan topik tersebut dan menyediakan kondisi empty state bila tidak ada hasil.

### AC-04 — Pengguna Dapat Memfilter Berdasarkan Level Pembelajaran

**Given** artikel terpublikasi mempunyai klasifikasi level, **When** pengguna memilih `LEVEL_1`, `LEVEL_2`, atau `LEVEL_3`, **Then** sistem menampilkan artikel dengan klasifikasi level yang sesuai dan tidak menganggap klasifikasi tersebut sebagai pemberian hak akses.

### AC-05 — Relevansi Profil Menggunakan Sumber Personalization yang Valid

**Given** pengguna telah memiliki profil/jalur pembelajaran yang valid, **When** katalog meminta artikel relevan, **Then** sistem menggunakan relasi artikel terhadap canonical learning unit dan assignment PB-08 yang tersedia untuk menentukan relevansi, bukan membuat skor profil baru di PB-09.

### AC-06 — Fallback untuk Pengguna Tanpa Data Personalisasi

**Given** pengguna belum memiliki profil/jalur pembelajaran yang dapat digunakan, **When** katalog dibuka, **Then** sistem tetap menampilkan artikel umum berdasarkan topik dan level serta tidak mengarang label “sesuai profil”.

### AC-07 — Katalog Tidak Mengubah Data Profil Pengguna

**Given** pengguna menggunakan filter atau membuka artikel, **When** PB-09 memproses permintaan, **Then** PB-09 tidak mengubah jawaban asesmen, kategori risiko, status financial readiness, atau assignment learning path.

### AC-08 — Detail Menggunakan Versi Publikasi Aktif

**Given** artikel memiliki satu versi yang sedang dipublikasikan, **When** pengguna membuka detail artikel, **Then** sistem menampilkan versi `PUBLISHED` aktif beserta metadata versi tersebut, bukan draft atau versi yang masih dalam review.

### AC-09 — Artikel yang Tidak Dipublikasikan Tidak Dapat Diakses Publik

**Given** artikel masih draft, sedang direview tanpa versi publikasi aktif, ditolak, atau telah diarsipkan, **When** pengguna meminta halaman detail, **Then** sistem tidak mengirimkan isi artikel penuh dan menampilkan status tidak tersedia/halaman tidak ditemukan sesuai kebijakan UI.

### AC-10 — Hak Akses Level 1 Didelegasikan ke Modul Learning Access

**Given** artikel diklasifikasikan sebagai Level 1 dan telah dipublikasikan, **When** pengguna meminta isi penuh, **Then** sistem mengikuti kebijakan Level 1 yang gratis dan unlimited dari PB-11 serta tidak meminta subscription berbayar.

### AC-11 — Kuota Level 2 Diperiksa oleh PB-12

**Given** pengguna membuka artikel Level 2, **When** sistem memeriksa hak akses, **Then** PB-09 meminta keputusan akses/kuota kepada PB-12 dan tidak menghitung atau mengurangi kuota Level 2 secara lokal.

### AC-12 — Artikel dan Video dalam Satu Learning Unit Tidak Dihitung Ganda

**Given** artikel menjadi bagian dari learning unit yang juga memuat video, **When** pengguna membuka artikel tersebut, **Then** PB-09 meneruskan identitas konten/unit sesuai kontrak integrasi dan tidak membuat konsumsi unit kedua; aturan satu unit dihitung satu kali tetap dimiliki PB-12.

### AC-13 — Akses Level 3 Mengikuti PB-13 dan Entitlement Resmi

**Given** pengguna membuka artikel Level 3, **When** sistem memeriksa hak akses, **Then** isi penuh hanya diberikan jika entitlement pembelian satuan atau paket Premium/aturan akses yang sah telah diverifikasi oleh modul pemilik.

### AC-14 — Preview Level 3 Tidak Membocorkan Isi Penuh

**Given** pengguna belum memiliki hak akses penuh Level 3, **When** pengguna membuka artikel Level 3, **Then** sistem hanya mengirimkan bagian preview yang diizinkan dan tidak menyertakan body penuh melalui API, HTML tersembunyi, cache, atau payload frontend.

### AC-15 — Metadata Artikel Ditampilkan Secara Konsisten

**Given** versi artikel telah dipublikasikan, **When** halaman detail ditampilkan, **Then** sistem menampilkan judul, isi, topik, level pembelajaran, serta tanggal publikasi/pembaruan yang berasal dari versi publikasi aktif; estimasi waktu baca ditampilkan bila tersedia.

### AC-16 — Referensi Sumber Eksternal Dapat Ditelusuri

**Given** artikel menggunakan data atau informasi eksternal, **When** artikel dipublikasikan dan ditampilkan, **Then** referensi sumber yang diwajibkan tersedia pada versi artikel dan dapat dibuka/ditelusuri oleh pengguna sesuai metadata yang disimpan.

### AC-17 — Owner dan Reviewer Dicatat

**Given** Content Manager membuat atau mengubah artikel, **When** versi artikel diajukan untuk review atau dipublikasikan, **Then** sistem menyimpan owner/pemilik artikel, author/pembuat versi, reviewer, status publikasi, dan waktu pembaruan sesuai BR-49.

### AC-18 — Artikel Baru Dibuat sebagai Draft

**Given** petugas memiliki permission pembuatan artikel, **When** petugas membuat artikel baru, **Then** sistem menyimpan artikel dan versi pertamanya sebagai draft dan artikel tidak muncul pada katalog publik.

### AC-19 — Pengajuan Review Mengubah Status Versi

**Given** draft artikel telah memenuhi field wajib, **When** Content Manager mengajukan review, **Then** sistem mengubah status versi menjadi `IN_REVIEW` dan mencatat waktu pengajuan serta identitas pembuat.

### AC-20 — Reviewer Dapat Menyetujui atau Menolak Versi

**Given** versi artikel berstatus `IN_REVIEW`, **When** reviewer yang berwenang memutuskan review, **Then** sistem mengubah status menjadi `APPROVED` atau `REJECTED`, mencatat identitas reviewer, waktu review, dan catatan keputusan.

### AC-21 — Publikasi Hanya untuk Versi yang Disetujui

**Given** versi artikel belum `APPROVED` atau metadata wajib belum lengkap, **When** petugas mencoba menerbitkannya, **Then** sistem menolak publikasi dan tidak mengubah versi aktif yang sedang dibaca pengguna.

### AC-22 — Revisi Artikel Terpublikasi Tidak Menimpa Versi Aktif

**Given** artikel telah dipublikasikan dan perlu diperbarui, **When** Content Manager membuat perubahan, **Then** sistem membuat versi baru; versi publikasi lama tetap tersedia sampai versi baru lolos review dan dipublikasikan.

### AC-23 — Pengarsipan Tidak Menghapus Histori

**Given** artikel tidak lagi ditayangkan, **When** petugas mengarsipkan artikel, **Then** artikel tidak muncul pada katalog publik tetapi metadata, versi, reviewer, sumber, dan audit historis tetap dapat ditelusuri oleh petugas yang berwenang.

### AC-24 — Topik Nonaktif Tidak Digunakan untuk Artikel Baru

**Given** suatu topik berstatus nonaktif, **When** Content Manager membuat atau mengajukan versi artikel baru, **Then** sistem tidak mengizinkan topik tersebut dipilih untuk konten baru; histori artikel lama tetap mempertahankan relasi topiknya.

### AC-25 — Sponsorship Harus Memiliki Disclosure yang Disetujui

**Given** artikel ditandai sebagai materi sponsor, **When** artikel diajukan untuk publikasi, **Then** sistem memerlukan referensi disclosure yang valid dan berstatus approved/published dari mekanisme PB-30; artikel tidak boleh dipublikasikan tanpa disclosure yang jelas.

### AC-26 — Konten Tidak Boleh Menjanjikan Return Pasti

**Given** isi artikel sedang direview, **When** reviewer memeriksa konten, **Then** sistem menyediakan workflow untuk menolak atau meminta revisi terhadap klaim yang menyatakan/menyiratkan keuntungan pasti sesuai BR-51.

### AC-27 — Artikel Tidak Menjadi Nasihat Investasi Personal

**Given** artikel memuat analisis reksa dana, **When** artikel dipublikasikan, **Then** isi dan disclaimer tetap berada dalam batas edukasi/analisis deskriptif dan tidak memberikan instruksi transaksi personal atau nasihat investasi yang memerlukan kewenangan sesuai BR-52.

### AC-28 — Konten Dirender secara Aman

**Given** body artikel memuat Markdown, rich text, tautan, atau media, **When** sistem menyimpan dan merendernya, **Then** konten disanitasi, script aktif/markup berbahaya ditolak, dan file media diakses melalui storage reference yang tervalidasi.

### AC-29 — Perubahan Konten Dicatat pada Audit Terpusat

**Given** petugas membuat, mengubah, mengajukan review, menyetujui, menerbitkan, atau mengarsipkan artikel, **When** operasi berhasil atau gagal, **Then** PB-09 mengirim event audit tersanitasi ke PB-30 sesuai kebijakan audit dan tidak menyalin isi artikel penuh atau data sensitif ke audit log.

### AC-30 — Pembukaan Artikel Tidak Otomatis Menandai Unit Selesai

**Given** pengguna membuka atau membaca artikel, **When** PB-09 mengirim event pembukaan konten ke PB-14, **Then** event tersebut hanya menjadi input aktivitas dan tidak otomatis menetapkan learning unit sebagai `COMPLETED`; aturan penyelesaian dimiliki PB-14.

### AC-31 — Kegagalan Personalisasi Tidak Menghilangkan Katalog Umum

**Given** service PB-08 tidak tersedia atau belum menghasilkan assignment, **When** pengguna membuka Education Center, **Then** sistem tetap dapat menampilkan katalog artikel umum dan menandai personalisasi sebagai tidak tersedia.

### AC-32 — Kegagalan Pemeriksaan Hak Akses Tidak Membuka Konten Berbayar

**Given** service PB-11–PB-13 atau entitlement tidak dapat dihubungi, **When** pengguna meminta artikel Level 2/Level 3, **Then** sistem tidak mengirimkan isi penuh dan menampilkan status akses sementara tidak dapat diverifikasi.

### AC-33 — Data Katalog Memiliki Status dan Timestamp yang Jelas

**Given** artikel dan topik ditampilkan, **When** katalog dikirim ke frontend, **Then** response menyediakan status publikasi dan metadata waktu yang diperlukan serta tidak menampilkan draft/arsip sebagai artikel aktif.

### AC-34 — Tampilan Artikel Responsif

**Given** pengguna membuka katalog atau detail artikel dari desktop, tablet, atau perangkat mobile, **When** halaman dirender, **Then** struktur teks, sumber, label akses, dan navigasi tetap terbaca serta tidak menghilangkan informasi material.

## 6. Business Rules Terkait

- **BR-05:** Fitur personal seperti relevansi profil/jalur belajar memerlukan identitas pengguna dan autentikasi yang sesuai; katalog umum mengikuti kebijakan publikasi.
- **BR-11:** Level 1 tersedia gratis dan unlimited.
- **BR-12–BR-14:** Kuota gratis Level 2 dan akses unlimited subscriber ditentukan PB-12.
- **BR-15–BR-18:** Level 3 berbayar, preview, pembelian satuan, kredit Plus, dan akses Premium ditentukan modul learning access/entitlement terkait.
- **BR-19–BR-20:** Progres disimpan oleh PB-14; artikel dan video dalam satu learning unit dapat dihitung sebagai satu unit jika kurikulum mengonfigurasikannya demikian.
- **BR-27:** Akses subscription berakhir sesuai lifecycle entitlement; konten satuan yang telah dibeli tetap mengikuti kebijakan pembelian.
- **BR-49:** Artikel harus memiliki owner/reviewer, status publikasi, tanggal pembaruan, dan referensi apabila menggunakan data eksternal.
- **BR-50:** Materi sponsor harus diberi label jelas dan dipisahkan dari ranking/perbandingan organik.
- **BR-51:** Konten tidak boleh menyatakan atau menyiratkan keuntungan yang pasti.
- **BR-52:** Konten premium/analisis harus direview agar tidak berubah menjadi nasihat investasi yang termasuk aktivitas berizin.
- **BR-53:** Data pengguna yang digunakan untuk relevansi harus diproses sesuai dasar, tujuan, dan pembatasan yang berlaku.

## 7. Input dan Output Fitur

### 7.1. Input

| Input | Sumber | Keterangan |
|---|---|---|
| Filter topik | Pengguna | ID/kode topik aktif. |
| Filter level | Pengguna | `LEVEL_1`, `LEVEL_2`, atau `LEVEL_3`. |
| Identitas pengguna/sesi | PB-03 | Digunakan untuk fitur personal dan akses yang memerlukan autentikasi. |
| Profil/jalur belajar | PB-06/PB-07/PB-08 | Hanya sinyal yang sah untuk relevansi; tidak dihitung ulang di PB-09. |
| Article ID/slug | Katalog/route | Identitas artikel yang dipilih. |
| Access decision | PB-11–PB-13/entitlement | Status boleh akses penuh, preview, locked, atau unverified. |
| Draft artikel dan metadata | Content Manager | Judul, ringkasan, body, level, topik, sumber, owner, dan metadata sponsorship bila relevan. |
| Review decision | Reviewer berwenang | Approve/reject dan catatan review. |

### 7.2. Output

| Output | Penerima | Keterangan |
|---|---|---|
| Article catalogue | Frontend pengguna | Artikel terpublikasi, topik, level, metadata kartu, dan penanda relevansi bila valid. |
| Article detail | Frontend pengguna | Isi versi publikasi atau preview yang diizinkan. |
| Access result | PB-11–PB-13/entitlement | Keputusan akses; bukan hak yang diterbitkan PB-09. |
| Article activity event | PB-14 | Event membuka artikel; bukan status penyelesaian unit. |
| Editorial workflow status | Content Manager/reviewer | Draft, review, approved, rejected, published, archived. |
| Audit event | PB-30 | Event perubahan editorial yang disanitasi. |

## 8. Ketergantungan dan Batas Antar-PB

| Data/Kapabilitas | Source of Truth | Peran PB-09 |
|---|---|---|
| Akun, sesi, dan identitas | PB-02/PB-03 | Menggunakan identitas terverifikasi; tidak membuat tabel user/session. |
| Role/permission admin | PB-30 | Memeriksa permission pada setiap API editorial. |
| Profil risiko dan readiness | PB-06/PB-07 | Tidak menghitung ulang; digunakan tidak langsung melalui personalisasi PB-08. |
| Learning path assignment | PB-08 | Menggunakan assignment untuk penanda relevansi bila relasi artikel–learning unit sudah tersedia. |
| Canonical learning unit dan level kurikulum | PB-11–PB-13 | Menyediakan artikel sebagai media pembelajaran; tidak menduplikasi master learning unit. |
| Kuota dan akses Level 2 | PB-12 | Meminta access decision/consumption sesuai unit; tidak mengelola kuota sendiri. |
| Pembelian/akses Level 3 | PB-13/PB-16–PB-20 | Meminta entitlement; tidak memproses pembayaran. |
| Video edukasi | PB-10 | Menggunakan taxonomy topik bersama; tidak membuat tabel video. |
| Progres dan assessment | PB-14 | Mengirim event pembukaan; PB-14 menetapkan progres/penyelesaian. |
| Sponsorship disclosure | PB-30 | Menyimpan referensi disclosure; tidak membuat ulang data sponsor. |
| Audit log | PB-30 | Mengirim event audit tanpa menyimpan tabel audit terpisah. |

## 9. Asumsi, Keputusan Tertunda, dan Risiko

### 9.1. Asumsi yang Digunakan

1. Satu artikel mempunyai satu klasifikasi level pembelajaran pada setiap versi publikasi.
2. Satu versi artikel dapat dikaitkan ke satu atau lebih topik; satu topik dapat dipakai oleh banyak artikel dan video.
3. `education_topics` menjadi taxonomy edukasi bersama yang dapat digunakan kembali oleh PB-10; PB-10 tidak membuat taxonomy paralel.
4. Article content mempunyai versi editorial; versi yang sedang dipublikasikan tetap tersedia selama revisi baru belum lolos review/publikasi.
5. Kategori/topik dan level pada artikel adalah metadata untuk pengelompokan. Hak akses tetap diperiksa oleh modul entitlement/learning access.
6. Estimasi waktu baca 3–5 menit adalah pedoman bite-sized learning dari PRD, bukan batas validasi wajib.
7. PB-09 menggunakan audit log terpusat PB-30 serta RBAC yang telah ditetapkan.
8. Association artikel-video dengan canonical learning unit ditetapkan melalui domain kurikulum PB-11–PB-13; PB-09 tidak membuat `learning_units` sendiri.

### 9.2. Keputusan yang Wajib Ditetapkan Product Owner/Domain Reviewer

1. Taxonomy topik awal, nama, kode, urutan, dan proses penambahan/nonaktif topik.
2. Aturan default sorting artikel (misalnya terbaru atau urutan kurasi) dan apakah keyword search diperlukan pada MVP.
3. Kebijakan akses artikel Level 1 untuk pengunjung anonim versus pengguna login, sepanjang tetap konsisten dengan BR-05 dan aturan Level 1 gratis.
4. Field preview Level 3 yang boleh dilihat sebelum entitlement tersedia.
5. Template/editor konten yang digunakan: Markdown, rich text, atau kombinasi; standar sanitasi dan media.
6. Apakah owner dan reviewer wajib berbeda untuk jenis artikel tertentu (four-eyes control) atau berdasarkan level/risiko konten.
7. Rubrik editorial untuk review risiko klaim, kualitas data, referensi sumber, disclaimer, dan batas edukasi/nasihat.
8. Redaksi disclaimer standar dan aturan kapan disclaimer ditampilkan.
9. Kebijakan retensi versi, pengarsipan, penghapusan, dan masa akses historis.
10. Integrasi disclosure sponsorship dengan PB-30 ketika B2B Phase 3 diaktifkan.
11. Kontrak event dan aturan completion yang akan dipakai PB-14.
12. Definisi final canonical learning unit dan mapping artikel pada PB-11–PB-13.

### 9.3. Risiko

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Draft atau konten berbayar bocor melalui API/cache | Pelanggaran entitlement dan akses konten | Access check server-side, cache key memperhatikan hak akses, fail-closed untuk akses tidak terverifikasi. |
| Revisi mengubah konten tanpa review | Informasi yang belum diperiksa menjadi publik | Versioning; hanya versi approved yang dapat dipublikasikan. |
| Artikel tanpa sumber eksternal | Kredibilitas dan keterlacakan rendah | Validasi metadata sumber saat review bila artikel menggunakan data eksternal. |
| Klasifikasi level tidak konsisten dengan kurikulum | Penghitungan kuota/entitlement salah | Validasi kesesuaian level saat artikel dihubungkan ke learning unit. |
| Konten dianggap sebagai nasihat investasi personal | Risiko compliance | Editorial review, disclaimer, dan batas konten BR-51/BR-52. |
| Kegagalan PB-08 membuat rekomendasi tidak tersedia | Personalisasi tidak tampil | Fallback ke katalog umum tanpa mengarang relevansi profil. |
| Konten sponsor tidak memiliki disclosure | Konflik kepentingan dan informasi tidak transparan | Blokir publikasi sampai disclosure approved tersedia. |

## 10. Traceability

| Sumber | Bagian yang digunakan |
|---|---|
| PRD §5.4 | Konten Level 1, Level 2, Level 3, dan aturan akses. |
| PRD §6 / PB-09 | Artikel teks edukasi sebagai fitur prioritas ke-10. |
| PRD §6.1 | Deskripsi PB-09 menyediakan artikel teks edukasi. |
| PRD §6.2 | Education Center, artikel, dan admin dasar pada Phase 1. |
| PRD §7.8 / BR-49 | Owner/reviewer, status publikasi, update date, dan sumber eksternal. |
| PRD §7.8 / BR-50 | Disclosure sponsorship. |
| PRD §7.8 / BR-51–BR-52 | Larangan klaim return pasti dan batas edukasi/nasihat investasi. |
| PRD §7.8 / BR-53 | Pemrosesan data untuk personalisasi. |
| Master Product Backlog PB-09 | User Story utama dan kebutuhan database `Perlu`. |
| PB-08 | Learning path dan canonical learning unit sebagai sumber relevansi. |
| PB-30 | RBAC, audit, workflow admin, sponsorship disclosure, serta pemisahan data owner. |

## 11. Catatan untuk Role Terkait

### Frontend Developer

- Pisahkan tampilan katalog, filter topik/level, kartu artikel, halaman detail, dan state akses penuh/preview/locked.
- Jangan menaruh body penuh Level 2/Level 3 di HTML atau payload apabila pengguna belum memiliki entitlement.
- Tampilkan metadata sumber, waktu publikasi/pembaruan, disclaimer, dan sponsorship disclosure secara konsisten.
- Gunakan fallback katalog umum jika layanan personalisasi PB-08 tidak tersedia.

### Backend Developer

- Ambil versi `PUBLISHED` aktif; jangan menyajikan draft/versi review.
- Panggil layanan learning access/entitlement sebelum mengembalikan isi penuh.
- Serahkan kuota Level 2 ke PB-12 dan entitlement Level 3 ke modul pemilik; gunakan idempotency sesuai kontrak event.
- Kirim event aktivitas ke PB-14 tanpa menetapkan completion pada PB-09.
- Validasi permission editorial melalui PB-30 untuk setiap aksi mutasi.

### Database Developer

- Gunakan satu schema terpusat dan migration yang konsisten dengan PB-02/PB-08/PB-30.
- Jangan membuat tabel `learning_units`, `user_learning_progress`, `user_entitlements`, `video_contents`, atau audit duplikat pada PB-09.
- Pastikan constraint satu versi publikasi aktif per artikel dan histori versi tidak dihapus secara fisik.
- Jadikan `education_topics` taxonomy bersama untuk PB-10.

### QA / Tester

- Uji listing hanya menampilkan versi publikasi aktif.
- Uji filter topik/level dan fallback personalisasi.
- Uji akses Level 1, kuota Level 2, entitlement/preview Level 3, serta fail-closed ketika service access tidak tersedia.
- Uji kebocoran konten melalui response API, cache, source map, dan HTML tersembunyi.
- Uji editorial draft-review-approve-publish, revisi, archive, sumber, sponsorship disclosure, dan audit.

### Product Owner / Domain Reviewer / Compliance

- Menetapkan taxonomy, sorting, preview, reviewer policy, disclaimer, standar sumber, dan editorial checklist.
- Menyetujui konten edukasi dan memastikan klaim tidak menjanjikan return atau berubah menjadi rekomendasi personal.
- Menentukan kebijakan akses anonim Level 1 dan integrasi disclosure sponsor sebelum produksi.
