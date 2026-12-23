# US-11: Level 1 — Foundation Learning

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-11 |
| ID Product Backlog | PB-11 |
| Nama fitur | Level 1 — Foundation Learning |
| Urutan prioritas | 12 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 |
| Aktor utama | Pengguna OrcaPedia |
| Aktor pendukung | PB-03 Authentication & Session Management, PB-08 Dashboard & Personalized Learning Path, PB-09 Education Article Management, PB-10 Education Video Management, PB-14 Learning Progress & Assessment, PB-30 Admin/RBAC/Audit/Compliance, Content Manager, reviewer, object storage/content delivery provider |
| Kebutuhan database | Perlu |
| Sumber utama | PRD OrcaPedia v1.0 §5.3–§5.5, §6, §7.3, §8; Master Product Backlog OrcaPedia 30 PB; PB-08, PB-09, PB-10, PB-30 |

## 2. User Story

**Sebagai pengguna OrcaPedia, saya ingin memperoleh akses gratis tanpa batas ke seluruh materi Level 1 dalam bentuk artikel dan video, termasuk pengenalan reksa dana, mekanisme kerja, pihak-pihak yang terlibat, jenis RDPU, RDPT, RD Campuran dan RD Saham, karakteristik risiko, serta pengenalan dasar Fund Fact Sheet, agar saya dapat membangun pemahaman fundamental reksa dana tanpa dibatasi kuota atau subscription.**

## 3. Deskripsi Fitur

PB-11 menyediakan pengalaman pembelajaran Foundation (Level 1) melalui learning unit kanonis yang menggabungkan satu atau beberapa media edukasi dari PB-09 (artikel) dan PB-10 (video). Satu learning unit dapat berisi artikel saja, video saja, atau kombinasi artikel dan video apabila kurikulum mengonfigurasikannya sebagai satu kesatuan materi. Pengguna melihat unit sebagai satu topik pembelajaran terstruktur, sementara media tetap dikelola oleh modul pemilik masing-masing.

Semua learning unit Level 1 yang telah dipublikasikan dapat diakses secara gratis dan unlimited sesuai BR-11. Tidak terdapat batas jumlah unit, jumlah pengulangan, atau durasi akses. Hak akses Level 1 tidak bergantung pada status Free/Basic/Plus/Premium, masa aktif subscription, kuota Level 2, kredit Level 3, maupun pembelian konten. PB-11 tidak melakukan pemotongan kuota atau membuat entitlement per pengguna untuk Level 1.

PB-11 juga menetapkan struktur canonical `learning_units` yang sebelumnya menjadi dependensi PB-08, PB-09, dan PB-10. Struktur ini dipakai bersama oleh PB-12 dan PB-13 untuk level pembelajaran berikutnya. PB-11 membuat fondasi skema dan menggunakan `level_code = LEVEL_1`; PB-12/PB-13 memperluas penggunaan struktur yang sama tanpa membuat master learning unit paralel.

PB-11 bukan pemilik isi artikel atau file video, bukan pemilik learning progress, kuis, assessment, subscription, pembayaran, profil risiko, atau algoritma personalized learning path. Isi dan versi media diambil dari PB-09/PB-10, sedangkan progres/penyelesaian ditangani PB-14. Katalog umum Level 1 tidak harus bergantung pada profil risiko atau assignment PB-08.

## 4. Ruang Lingkup Fitur

### 4.1. Termasuk (In Scope)

1. Menyediakan daftar learning unit yang termasuk `LEVEL_1` dan mempunyai versi kurikulum aktif berstatus `PUBLISHED`.
2. Menyajikan materi dasar reksa dana sesuai daftar minimum Level 1 pada PRD.
3. Mengelompokkan artikel dan video PB-09/PB-10 ke dalam canonical learning unit.
4. Mendukung satu unit yang berisi artikel, video, atau kombinasi keduanya sesuai konfigurasi kurikulum.
5. Menampilkan judul, ringkasan, tujuan pembelajaran, topik, level, urutan media, dan estimasi durasi bila tersedia.
6. Memberikan akses penuh Level 1 secara gratis tanpa batas jumlah unit, tanpa kuota, tanpa pembatasan pengulangan, dan tanpa batas waktu akses.
7. Memberikan keputusan akses Level 1 berdasarkan level dan status publikasi, tanpa memeriksa pembelian, subscription, kredit, atau kuota.
8. Memvalidasi bahwa setiap media yang dihubungkan merupakan versi artikel/video yang valid, telah dipublikasikan, dan memiliki klasifikasi level yang konsisten dengan learning unit.
9. Mendukung versioning kurikulum sehingga revisi learning unit tidak mengubah versi yang sedang aktif secara in-place.
10. Mendukung navigasi dari katalog umum Education Center dan dari referensi learning unit PB-08 bila assignment tersedia.
11. Menggunakan taxonomy `education_topics` dari PB-09; tidak membuat master topik baru.
12. Mengirim referensi aktivitas pembelajaran kepada PB-14 apabila kontrak event telah tersedia; PB-11 tidak menyimpan progress atau menetapkan completion.
13. Menyediakan workflow editorial kurikulum dengan permission PB-30, termasuk draft, review, approval, publication, revision, dan archive.
14. Mempertahankan akses konten terpublikasi meskipun PB-14 atau layanan personalisasi PB-08 sedang tidak tersedia, sepanjang data konten dan media dapat disajikan.
15. Menampilkan disclaimer dan disclosure yang relevan pada materi sesuai metadata konten serta kebijakan PB-30.

### 4.2. Tidak Termasuk (Out of Scope)

1. Membuat atau mengedit body artikel, asset video, subtitle, transkrip, atau metadata editorial media — PB-09/PB-10.
2. Mengelola taxonomy/topik master — PB-09.
3. Menyusun algoritma personalisasi, risk matching, atau assignment learning path — PB-08.
4. Menghitung profil risiko, financial readiness, atau menentukan alokasi aset personal — PB-05–PB-07.
5. Mengatur kuota tiga unit per lima jam, reset counter, atau unlimited Level 2 — PB-12.
6. Mengatur preview, pembelian satuan, kredit Plus, maupun full access Level 3 — PB-13/PB-16–PB-20.
7. Mengelola paket, subscription, order, payment, atau renewal — PB-15–PB-20.
8. Menyimpan posisi baca/tonton, progress, completion, learning streak, kuis, jawaban, atau assessment — PB-14.
9. Menentukan kriteria penyelesaian unit; atribut `is_required` hanya menjadi metadata kurikulum untuk dikonsumsi PB-14 sesuai kontrak yang disepakati.
10. Menyimpan file biner artikel/video pada database relasional.
11. Memberikan rekomendasi membeli/menjual/menahan reksa dana, instruksi transaksi, atau nasihat investasi personal.
12. Mengelola role, permission, audit log, consent, dan dokumen kebijakan secara mandiri — PB-02/PB-04/PB-30.

## 5. Acceptance Criteria

### AC-01 — Katalog Menampilkan Learning Unit Level 1 yang Terpublikasi

**Given** terdapat learning unit Level 1 dengan versi aktif berstatus `PUBLISHED`, **When** pengguna membuka Foundation Learning, **Then** sistem menampilkan unit tersebut beserta metadata kurikulum yang aman untuk publik.

### AC-02 — Unit yang Belum Dipublikasikan Tidak Ditampilkan sebagai Materi Aktif

**Given** learning unit masih `DRAFT`, `IN_REVIEW`, `APPROVED` tetapi belum dipublikasikan, atau telah `ARCHIVED`, **When** pengguna membuka katalog atau detail, **Then** sistem tidak menyajikan materi tersebut sebagai unit Level 1 aktif.

### AC-03 — Seluruh Materi Level 1 Gratis

**Given** pengguna meminta akses ke learning unit Level 1 yang valid dan dipublikasikan, **When** backend memeriksa hak akses, **Then** sistem memberikan akses penuh tanpa meminta pembayaran, pembelian satuan, atau subscription berbayar sesuai BR-11.

### AC-04 — Akses Level 1 Tidak Dibatasi Status Paket

**Given** pengguna menggunakan paket Free, Basic, Plus, Premium, atau subscription berbayarnya telah berakhir, **When** pengguna membuka unit Level 1 yang dipublikasikan, **Then** hak akses Level 1 tetap diberikan tanpa mengubah status paket pengguna.

### AC-05 — Akses Level 1 Tidak Menggunakan Kuota

**Given** pengguna membuka satu atau beberapa unit Level 1, **When** sistem memproses setiap permintaan akses, **Then** tidak ada kuota Level 1 yang dikurangi, counter lima jam yang dibuat, atau kredit Level 3 yang digunakan.

### AC-06 — Pengguna Dapat Mengulang Materi Tanpa Batas

**Given** pengguna telah membaca atau menonton sebuah unit Level 1, **When** pengguna membuka unit atau media tersebut kembali, **Then** sistem tetap memberikan akses penuh tanpa batas pengulangan.

### AC-07 — Tidak Ada Batas Waktu Akses Level 1

**Given** learning unit Level 1 masih dipublikasikan dan tidak ditarik/diarsipkan, **When** pengguna mengakses materi pada waktu yang berbeda, **Then** akses tidak berakhir karena timer, reset window, atau masa subscription.

### AC-08 — Cakupan Topik Foundation Mengikuti PRD

**Given** kurikulum Level 1 dipublikasikan, **When** daftar materi diperiksa, **Then** kurikulum mencakup pengertian/tujuan reksa dana, mekanisme kerja, ekosistem pihak terkait, jenis RDPU/RDPT/RD Campuran/RD Saham, karakteristik risiko/likuiditas/horizon, istilah NAB/NAB per unit/unit penyertaan/AUM/return, pengenalan FFS, profil risiko, alokasi aset edukatif, serta financial readiness termasuk Belum Siap Berinvestasi.

### AC-09 — Unit Dapat Berisi Artikel Saja

**Given** versi learning unit memiliki satu atau lebih referensi artikel PB-09 dan tidak memiliki referensi video, **When** pengguna membuka unit, **Then** sistem menampilkan artikel sesuai urutan kurikulum tanpa mensyaratkan video.

### AC-10 — Unit Dapat Berisi Video Saja

**Given** versi learning unit memiliki satu atau lebih referensi video PB-10 dan tidak memiliki referensi artikel, **When** pengguna membuka unit, **Then** sistem menampilkan video sesuai urutan kurikulum tanpa mensyaratkan artikel.

### AC-11 — Artikel dan Video Dapat Menjadi Satu Learning Unit

**Given** versi learning unit menghubungkan artikel dan video tentang satu topik sebagai satu kesatuan, **When** pengguna membuka materi, **Then** artikel dan video ditampilkan di bawah satu `learning_unit_id` dan tidak dianggap sebagai dua learning unit hanya karena memiliki dua format media.

### AC-12 — Learning Unit Menjadi Acuan Kanonis untuk Unit Pembelajaran

**Given** PB-08/PB-12/PB-14 memerlukan referensi unit, **When** modul tersebut membaca atau menyimpan referensi pembelajaran, **Then** sistem menggunakan ID `learning_units` yang kanonis dan bukan membuat ID unit alternatif pada PB-09 atau PB-10.

### AC-13 — Materi Artikel Merujuk Versi PB-09 yang Valid

**Given** unit memuat artikel, **When** kurikulum dipublikasikan, **Then** `article_version_id` harus menunjuk versi artikel PB-09 yang sudah `PUBLISHED` dan versi tersebut tidak berstatus archived/superseded sebagai versi aktif.

### AC-14 — Materi Video Merujuk Versi PB-10 yang Siap Disajikan

**Given** unit memuat video, **When** kurikulum dipublikasikan, **Then** `video_version_id` harus menunjuk versi video PB-10 yang `PUBLISHED` dan status asset/delivery-nya layak digunakan.

### AC-15 — Klasifikasi Level Media dan Unit Harus Konsisten

**Given** unit versi diklasifikasikan `LEVEL_1`, **When** artikel/video ditambahkan ke versi unit, **Then** setiap versi media juga harus mempunyai `education_level_code = LEVEL_1`; sistem menolak publikasi jika terdapat mismatch.

### AC-16 — Satu Content Item Tidak Digandakan di Dalam Versi Unit yang Sama

**Given** satu versi artikel atau video telah ditambahkan ke versi learning unit, **When** pengguna kurikulum mencoba menambah referensi versi media yang sama untuk kedua kalinya pada versi unit tersebut, **Then** sistem menolak relasi duplikat.

### AC-17 — Setiap Versi Learning Unit yang Dipublikasikan Memiliki Konten

**Given** Content Manager mengajukan versi unit untuk publikasi, **When** sistem memvalidasi komposisi kurikulum, **Then** minimal satu artikel/video valid harus terhubung ke versi tersebut.

### AC-18 — Urutan Media Mengikuti Konfigurasi Kurikulum

**Given** satu unit mempunyai beberapa content item, **When** halaman unit dirender, **Then** item ditampilkan menurut `display_order` yang telah ditentukan dan tidak diurutkan ulang berdasarkan asumsi frontend.

### AC-19 — Versi Kurikulum yang Dipublikasikan Tidak Ditimpa

**Given** versi learning unit telah dipublikasikan, **When** Content Manager melakukan perubahan judul, ringkasan, learning objective, level, atau komposisi media, **Then** sistem membuat versi baru dan mempertahankan versi published sebelumnya sampai versi baru disetujui serta dipublikasikan.

### AC-20 — Maksimal Satu Versi Published Aktif per Learning Unit

**Given** suatu learning unit mempunyai satu versi `PUBLISHED` aktif, **When** versi baru dipublikasikan, **Then** proses publikasi mengelola transisi versi secara atomik sehingga tidak ada dua versi aktif yang bertentangan untuk unit yang sama.

### AC-21 — Konten Level 1 Tidak Memiliki Status Preview Berbayar

**Given** unit telah diklasifikasikan Level 1 dan dipublikasikan, **When** pengguna membuka unit, **Then** sistem tidak menampilkan paywall atau preview gate Level 3 terhadap unit tersebut.

### AC-22 — Konten Level 1 Tidak Memanggil Pemeriksaan Subscription untuk Menentukan Hak Akses

**Given** permintaan akses valid terhadap Level 1, **When** PB-11 mengambil keputusan akses, **Then** hasil akses ditentukan berdasarkan publikasi dan klasifikasi Level 1, bukan pemeriksaan masa subscription, paket, atau entitlement berbayar.

### AC-23 — Katalog Umum Tidak Bergantung pada Profil Risiko

**Given** pengguna belum menyelesaikan profil risiko/readiness atau PB-08 tidak tersedia, **When** pengguna membuka katalog Foundation umum, **Then** sistem tetap dapat menampilkan materi Level 1 yang dipublikasikan.

### AC-24 — Referensi dari PB-08 Menggunakan ID Learning Unit Kanonis

**Given** pengguna memilih item Level 1 dari Personalized Learning Path, **When** PB-11 menerima `learning_unit_id`, **Then** sistem memvalidasi ID dan versi published aktif tanpa mengandalkan ID artikel/video mentah sebagai identitas unit.

### AC-25 — Kegagalan PB-08 Tidak Menutup Akses Katalog Level 1

**Given** service PB-08 tidak tersedia, **When** pengguna membuka Education Center secara langsung, **Then** katalog Foundation umum tetap dapat ditampilkan selama layanan kurikulum dan konten tersedia.

### AC-26 — Progres dan Completion Tetap Dimiliki PB-14

**Given** pengguna membaca artikel atau menonton video dalam unit Level 1, **When** event aktivitas perlu dicatat, **Then** PB-11 meneruskan event/reference kepada PB-14 sesuai kontrak dan tidak membuat tabel progress, resume position, atau completion sendiri.

### AC-27 — PB-14 yang Tidak Tersedia Tidak Mengunci Konten Level 1

**Given** service progress PB-14 sedang tidak tersedia, **When** pengguna meminta akses terhadap unit Level 1 yang valid, **Then** konten tetap dapat diakses dan sistem memberi tahu bahwa pencatatan progress sementara tidak tersedia jika diperlukan.

### AC-28 — Kebijakan Akses Anonim Tidak Dianggap sebagai Kebijakan Subscription

**Given** pengguna belum login, **When** permintaan Level 1 diproses, **Then** sistem tidak boleh menolak akses karena ketiadaan subscription/kuota; kebutuhan login untuk melihat konten penuh mengikuti keputusan kebijakan publikasi anonim yang ditetapkan Product Owner.

### AC-29 — Data Kurikulum Hanya Dapat Diubah Petugas Berwenang

**Given** petugas membuat atau mengubah learning unit, **When** backend memproses aksi editorial, **Then** sesi dan permission PB-30 diverifikasi di backend dan aksi tanpa permission ditolak.

### AC-30 — Approval dan Publikasi Dapat Ditelusuri

**Given** versi learning unit diajukan, ditinjau, disetujui, dipublikasikan, atau diarsipkan, **When** perubahan status terjadi, **Then** aktor, waktu, versi, dan action reference dicatat melalui audit log PB-30 tanpa menyimpan secret.

### AC-31 — Informasi Sumber dan Disclosure Tetap Ditampilkan

**Given** media Level 1 mempunyai sumber eksternal, disclaimer, atau disclosure sponsorship yang berlaku, **When** materi ditampilkan, **Then** informasi tersebut tetap ditampilkan sesuai metadata dan kebijakan PB-09/PB-10/PB-30.

### AC-32 — Materi Tidak Menjadi Rekomendasi Investasi Personal

**Given** materi menjelaskan risiko, profil, alokasi aset, atau produk reksa dana, **When** materi dipublikasikan atau ditampilkan, **Then** penyajiannya bersifat edukatif/deskriptif, tidak menjanjikan return, dan tidak memerintahkan pengguna membeli/menjual produk tertentu.

### AC-33 — Tampilan Dapat Digunakan pada Perangkat Berbeda

**Given** pengguna membuka Foundation Learning melalui desktop, tablet, atau mobile, **When** daftar unit dan media dirender, **Then** judul, ringkasan, urutan media, sumber, disclaimer, serta navigasi tetap terbaca dan dapat dioperasikan.

## 6. Business Rules Terkait

- **BR-01:** Ruang lingkup produk reksa dana mencakup RDPU, RDPT, RD Campuran, dan RD Saham.
- **BR-02–BR-04:** OrcaPedia bukan MI/APERD, tidak menerima/menyimpan dana investasi, dan KYC/transaksi investor dilakukan di APERD.
- **BR-05:** Fitur personal seperti penyimpanan progres dan assignment jalur belajar membutuhkan akun serta autentikasi sesuai kebijakan; katalog umum mengikuti kebijakan publikasi.
- **BR-09:** Profil risiko OrcaPedia bersifat edukatif dan bukan penilaian kesesuaian resmi APERD.
- **BR-10:** Ilustrasi alokasi aset bersifat edukatif, bukan instruksi alokasi personal.
- **BR-11:** Seluruh materi Level 1 gratis dan unlimited bagi seluruh pengguna.
- **BR-19:** Progres tersimpan tidak boleh hilang karena logout/perpindahan perangkat; pencatatan dimiliki PB-14.
- **BR-20:** Artikel dan video yang dikonfigurasi sebagai satu learning unit dapat dihitung sebagai satu unit.
- **BR-49:** Konten harus mempunyai owner/reviewer, status publikasi, tanggal pembaruan, dan referensi sumber bila menggunakan data eksternal.
- **BR-50:** Sponsorship harus diungkapkan secara transparan dan tidak menjadi faktor tersembunyi dalam pemeringkatan.
- **BR-51–BR-52:** Tidak boleh ada jaminan return atau materi yang berubah menjadi nasihat investasi berizin.

## 7. Input dan Output Fitur

### 7.1. Input

| Input | Sumber | Keterangan |
|---|---|---|
| `learning_unit_id` / slug | Route/katalog/PB-08 | Identitas stabil learning unit. |
| `level_code` | `learning_unit_versions` | Untuk PB-11 harus `LEVEL_1`. |
| Published unit version | `learning_unit_versions` | Versi kurikulum yang aktif. |
| Content item mapping | `learning_unit_version_contents` | Urutan dan referensi versi artikel/video. |
| Article version metadata/body | PB-09 | Diambil melalui service PB-09. |
| Video version metadata/asset delivery | PB-10 | Diambil melalui service PB-10. |
| Topic metadata | `education_topics` PB-09 | Diturunkan dari relasi konten; tidak dibuat ulang. |
| Session/user context | PB-03 | Hanya untuk fitur personal dan audit tindakan sesuai kebijakan. |
| Learning path reference | PB-08 | Opsional; harus menunjuk learning unit kanonis. |

### 7.2. Output

| Output | Penerima | Keterangan |
|---|---|---|
| Foundation unit catalogue | Frontend/visitor/user | Daftar unit Level 1 yang dipublikasikan. |
| Unit detail and ordered media list | Frontend | Metadata unit dan urutan konten. |
| Level 1 access decision | PB-09/PB-10/frontend gateway | `FULL_ACCESS` untuk unit Level 1 yang valid dan published; tidak memerlukan subscription/kuota. |
| Article content request | PB-09 | Reference versi artikel yang tepat. |
| Video playback request | PB-10 | Reference versi video yang tepat. |
| Learning activity event | PB-14 | Event pembukaan/aktivitas; PB-14 menentukan progress/completion. |
| Editorial audit reference | PB-30 | Reference action, aktor, waktu, dan resource. |

## 8. Ketergantungan dan Batas Antar-PB

| PB/Modul | Ketergantungan atau integrasi | Batas kepemilikan |
|---|---|---|
| PB-02/PB-03 | User identity dan session | PB-11 tidak membuat akun atau sesi. |
| PB-08 | Personalized Learning Path menunjuk `learning_units.id` | PB-11 menyediakan canonical unit; PB-08 tetap pemilik template/assignment. |
| PB-09 | Artikel dan `education_topics` | PB-11 menyimpan reference `article_version_id`; body/topik artikel tetap milik PB-09. |
| PB-10 | Video dan asset delivery | PB-11 menyimpan reference `video_version_id`; video/stream tetap milik PB-10. |
| PB-12 | Level 2 quota/entitlement | Menggunakan master learning unit yang sama; PB-11 tidak mengelola quota. |
| PB-13 | Level 3 preview/paid entitlement | Menggunakan master learning unit yang sama; PB-11 tidak mengelola entitlement Level 3. |
| PB-14 | Progress, resume, completion, quiz, assessment | PB-11 meneruskan reference/event; tidak menyimpan progress. |
| PB-15/PB-20 | Paket/subscription | Tidak mempengaruhi hak akses Level 1. |
| PB-30 | RBAC, audit, content compliance | PB-11 menggunakan permission dan audit terpusat. |

## 9. Asumsi, Keputusan Tertunda, dan Risiko

### 9.1. Asumsi

1. `learning_units` adalah canonical learning unit bersama untuk PB-11, PB-12, dan PB-13; PB-09/PB-10 tidak membuat unit paralel.
2. Satu unit dapat memiliki satu atau beberapa media; artikel dan video dapat menjadi satu unit sesuai konfigurasi kurikulum.
3. Media yang direferensikan menggunakan ID versi spesifik dari PB-09/PB-10 agar histori kurikulum dapat ditelusuri.
4. Level pada `learning_unit_versions.level_code` harus sama dengan level pada seluruh content version yang ditautkan.
5. Versi published bersifat immutable; perubahan komposisi unit dilakukan melalui versi baru.
6. Seluruh materi Level 1 dapat diakses tanpa biaya, tanpa kuota, tanpa batas pengulangan, dan tanpa masa akses selama versi tetap dipublikasikan.
7. Progress dan completion diserahkan ke PB-14; sebelum PB-14 siap, akses konten tidak boleh diblokir hanya karena progress belum dapat disimpan.
8. Level 1 tidak memerlukan subscription service untuk menghasilkan access decision.

### 9.2. Keputusan Wajib Product Owner/Domain Reviewer/Arsitek

1. Kebijakan akses anonim: apakah visitor tanpa login dapat membaca/menonton seluruh konten Level 1, atau login diwajibkan meskipun konten tetap gratis dan unlimited. BR-11 tidak menetapkan kebutuhan autentikasi secara eksplisit; keputusan harus diselaraskan dengan persona Visitor dan BR-05.
2. Struktur kurikulum awal: daftar final learning unit, urutan unit, tujuan pembelajaran, serta artikel/video yang menjadi media inti atau pendukung.
3. Aturan reuse satu versi artikel/video pada lebih dari satu learning unit. Rekomendasi awal: satu media version hanya memiliki satu mapping unit aktif agar satu konten tidak menimbulkan penghitungan unit ganda di PB-12.
4. Aturan reviewer independence/four-eyes untuk publikasi kurikulum, termasuk apakah author boleh menyetujui unit sendiri.
5. Apakah estimated duration ditetapkan manual atau diturunkan dari durasi artikel/video; pedoman 3–5 menit per unit pada PRD bukan constraint wajib.
6. Kontrak event PB-14: nama event saat unit/media dibuka, versi unit/media yang direferensikan, dan kebutuhan progress untuk visitor anonim.
7. Kebijakan ketika salah satu media dalam kombinasi unit diarsipkan setelah unit published; apakah unit tetap tampil dengan media yang tersisa atau kembali ke review.
8. Kontrak endpoint service PB-09/PB-10 untuk mengambil body artikel dan playback authorization dengan exact content version references.

### 9.3. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Artikel dan video diperlakukan sebagai dua unit | Penghitungan kuota Level 2 keliru pada PB-12 | Semua media yang satu topik dan dikonfigurasi bersama harus menunjuk satu `learning_unit_id`; konsumsi dihitung di level unit. |
| Level media berbeda dari level unit | Akses atau kuota salah | Validasi kesamaan level saat publish dan fail publication jika mismatch. |
| Konten draft/arsip terbuka dari learning unit | Kebocoran konten belum disetujui | Hanya referensi versi published/ready yang dapat disajikan; backend revalidasi status. |
| Perubahan kurikulum mengubah histori | Progress historis tidak konsisten | Versioning unit dan media; referensi versi immutable. |
| Access Level 1 ikut bergantung subscription | Pengguna gratis tertahan | Access decision Level 1 lokal/berbasis publikasi; tidak melakukan entitlement check berbayar. |
| Kebijakan anonim tidak jelas | Alur login tidak konsisten | PO menetapkan aturan sebelum release; pisahkan access entitlement dari authentication policy. |
| Progress disimpan ganda | Inconsistent progress | Hanya PB-14 menyimpan progress/resume/completion. |

## 10. Traceability

| Referensi | Hubungan |
|---|---|
| Master Product Backlog PB-11 | Satu User Story utama: akses gratis tanpa batas terhadap artikel dan video Level 1. |
| PRD §5.3 | Personalized Education menampilkan materi dasar secara gratis tanpa batas. |
| PRD §5.4.A | Definisi Level 1 Foundation 100% Free dan cakupan materi dasar. |
| PRD §5.4 — Prinsip penyajian konten | Artikel/video dari satu topik dapat digabung sebagai satu learning unit. |
| PRD §6 / PB-11 | Menyediakan seluruh materi Foundation gratis unlimited. |
| PRD §7.3 / BR-11 | Hak akses gratis dan unlimited Level 1. |
| PRD §7.3 / BR-19–BR-20 | Progress akun dan penghitungan satu unit artikel-video. |
| PB-08 DT-08 | `learning_path_template_items.learning_unit_id` merujuk master canonical dari PB-11–PB-13. |
| PB-09 DT-09 | Artikel dan topic taxonomy disediakan PB-09; tidak membuat learning unit. |
| PB-10 DT-10 | Video dan asset disediakan PB-10; tidak membuat learning unit. |
| PB-14 | Pemilik progress, completion, quiz, dan assessment. |
| PB-30 | Pemilik RBAC, audit log, policy, dan compliance control. |

## 11. Catatan untuk Role Terkait

### Backend Developer

- Implementasikan satu service canonical learning unit yang dipakai PB-11–PB-13.
- Keputusan akses Level 1 cukup memeriksa `level_code = LEVEL_1`, unit/version published, dan kondisi konten; jangan memanggil subscription/paid entitlement service.
- Gunakan exact `article_version_id` dan `video_version_id`; ambil isi/stream dari API PB-09/PB-10, bukan menyalin body atau file ke PB-11.
- Jangan mengurangi kuota, membuat user entitlement L1, atau mencatat progress lokal.
- Untuk request dari PB-08, validasi `learning_unit_id` yang sama dengan yang terdaftar di katalog.

### Database Developer

- Buat `learning_units`, `learning_unit_versions`, dan `learning_unit_version_contents` pada satu central `db/schema.prisma`.
- Pastikan `learning_path_template_items.learning_unit_id` dari PB-08 mengarah ke PK `learning_units.id` yang sama.
- Gunakan FK ke tabel versi PB-09/PB-10; jangan membuat salinan konten.
- Terapkan unique version number, unique display order per unit version, check content_type vs FK, dan partial unique published version sesuai kemampuan DB.
- Jangan membuat tabel quota, user entitlement, progress, quiz, atau payment untuk Level 1.

### Frontend Developer

- Sajikan Level 1 sebagai full access dan jangan menampilkan paywall, kuota, atau countdown.
- Render artikel/video sesuai urutan `display_order` di bawah satu learning unit.
- Jangan menganggap unit selesai berdasarkan klik atau durasi; status selesai berasal dari PB-14.
- Tampilkan state loading/unavailable untuk media yang gagal tanpa mengunci media lain yang masih valid sesuai kebijakan PO.

### QA / Tester

- Uji akses Level 1 untuk Free, Basic, Plus, Premium, dan subscription expired.
- Uji unlimited repeat, tanpa quota, tanpa timer, serta tidak ada checkout/payment prompt.
- Uji unit artikel-only, video-only, dan combined article-video dengan satu canonical unit ID.
- Uji mismatch level, draft/archived media, broken reference, duplicate mapping, version publication, dan fallback ketika PB-08/PB-14 down.
- Uji bahwa PB-11 tidak menyimpan progress, quota, subscription, atau user entitlement.

### Product Owner / Domain Reviewer / Compliance

- Finalisasi kurikulum Level 1 yang mencakup sepuluh kelompok materi dalam PRD §5.4.A.
- Putuskan akses anonim Level 1 sebelum release, serta kebijakan review/publikasi kurikulum.
- Validasi seluruh materi tetap edukatif, mempunyai sumber jika diperlukan, mengungkap sponsorship, dan tidak memuat klaim jaminan return atau rekomendasi investasi personal.
