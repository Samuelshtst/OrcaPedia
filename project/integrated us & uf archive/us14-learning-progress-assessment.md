# US-14: Learning Progress & Assessment

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-14 |
| ID Product Backlog | PB-14 |
| Nama fitur | Learning Progress & Assessment |
| Urutan prioritas | 14 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 |
| Aktor utama | Pengguna OrcaPedia yang telah terdaftar dan login |
| Aktor pendukung | Content Manager, reviewer, PB-03 Authentication & Session Management, PB-08 Dashboard & Personalized Learning Path, PB-09 Education Article Management, PB-10 Education Video Management, PB-11 Canonical Learning Unit, PB-12 Level 2 Access & Quota, PB-13 Level 3 Learning Access, PB-15/PB-20 Subscription & Entitlement, PB-30 Admin/RBAC/Audit/Compliance |
| Kebutuhan database | Perlu |
| Sumber utama | PRD OrcaPedia v1.0 §4.2, §5.2–§5.4, §5.10, §6.1–§6.2, §7.2–§7.3, §8.3, §8.5; Product Blueprint & Master Guideline v3.0 bagian F-04/F-06 dan roadmap Hari 2; PB-09, PB-10, PB-11, PB-12, PB-30 |

## 2. User Story

**Sebagai pengguna OrcaPedia yang telah login, saya ingin melihat dan melanjutkan progres materi, menyelesaikan learning unit, serta mengerjakan kuis atau assessment yang tersedia, agar saya dapat memantau perkembangan dan pemahaman saya secara konsisten meskipun berpindah sesi atau perangkat.**

## 3. Deskripsi Fitur

PB-14 menjadi pemilik tunggal (*source of truth*) untuk progres pembelajaran pengguna, posisi terakhir baca/tonton, status penyelesaian learning unit, aktivitas belajar, percobaan kuis, jawaban, serta hasil assessment. Data progres personal hanya disimpan untuk pengguna terdaftar dan terautentikasi sesuai BR-05. Progres yang sudah tersimpan tidak hilang hanya karena pengguna logout atau berpindah perangkat sesuai BR-19.

PB-14 menggunakan `learning_units`, `learning_unit_versions`, dan `learning_unit_version_contents` yang dimiliki PB-11 sebagai referensi kurikulum kanonis. Artikel serta video tetap dimiliki PB-09/PB-10; keduanya mengirim event aktivitas atau meminta posisi resume dari PB-14 tanpa membuat tabel progress masing-masing. PB-12 tetap menjadi pemilik kuota dan keputusan akses Level 2, sedangkan PB-13 serta entitlement terkait menangani hak akses Level 3. Konsumsi kuota atau access grant tidak otomatis berarti pengguna telah mempelajari atau menyelesaikan materi.

PB-14 mengolah event tervalidasi menjadi progres per media dan agregat per learning unit. Learning unit dapat terdiri dari artikel, video, atau kombinasi keduanya. Atribut `is_required` pada `learning_unit_version_contents` milik PB-11 menentukan komponen wajib. Untuk baseline MVP, artikel dinyatakan selesai setelah pengguna mencapai minimal 90% kedalaman scroll lalu menekan tombol **Tandai Selesai**; video dinyatakan selesai setelah minimal 90% durasi unik benar-benar diputar, dengan segmen yang dilewati melalui seek tidak dihitung. Komponen wajib diberi bobot sama dalam perhitungan progres unit.

PB-14 juga mengelola definisi dan versi kuis/assessment yang terhubung ke versi learning unit, termasuk pertanyaan, pilihan jawaban, attempt, penilaian, dan hasil. Mengikuti Product Blueprint v3.0, tiga modul inti MVP menggunakan kuis mini dua soal per modul. Passing score default ditetapkan 70% untuk assessment; attempt tidak dibatasi dan tidak memakai cooldown. Attempt yang tidak aktif selama 24 jam ditandai `ABANDONED` dan tidak dihitung sebagai kegagalan. Setiap attempt tetap disimpan; kelulusan unit tercapai ketika pengguna memperoleh setidaknya satu attempt lulus pada assessment wajib.

PB-14 menyediakan data progres yang dapat dibaca PB-08 untuk dashboard dan personalized learning path. PB-14 tidak membuat dashboard, learning path, katalog media, master learning unit, entitlement/kuota, subscription, atau aturan komersial. Pengunjung dapat membaca materi Level 1 sesuai kebijakan PB-11, tetapi progres personal hanya disimpan setelah login dan aktivitas anonim tidak otomatis ditautkan ke akun setelah registrasi. Versi kurikulum baru tidak menimpa histori; pengguna yang sedang belajar tetap menyelesaikan versi yang telah dimulai, sedangkan unit dengan pembaruan kritis wajib berpindah ke versi baru dan memulai progres versi tersebut dari awal. Data aktivitas mentah disimpan 12 bulan; progres dan hasil assessment dipertahankan selama akun aktif, dengan proses penghapusan/anonimisasi maksimal 30 hari setelah permintaan penghapusan akun terverifikasi, kecuali ada kewajiban retensi yang sah. Untuk demonstrator, localStorage hanya simulasi perangkat lokal dan bukan source of truth produksi.

## 4. Ruang Lingkup Fitur

### 4.1. Termasuk (In Scope)

1. Menerima dan memvalidasi event aktivitas belajar dari halaman artikel PB-09, player video PB-10, learning unit PB-11–PB-13, dan access flow PB-12 sesuai kontrak integrasi.
2. Menyimpan progres pengguna per konten dan per canonical learning unit/version.
3. Menyimpan posisi terakhir baca/tonton agar pengguna dapat melanjutkan materi dari sesi atau perangkat lain.
4. Mencatat status unit `IN_PROGRESS` atau `COMPLETED` berdasarkan komponen wajib dan baseline completion rule PB-14.
5. Menghitung persentase progres dengan bobot sama untuk setiap komponen wajib pada versi learning unit yang diakses.
6. Mendukung materi artikel saja, video saja, dan kombinasi artikel-video dalam satu learning unit.
7. Mencegah penghitungan ganda event dengan event ID/idempotency key yang unik.
8. Menyediakan riwayat aktivitas, progres terkini, waktu aktivitas terakhir, serta status penyelesaian kepada pengguna dan PB-08.
9. Menyediakan definisi/versi assessment yang terkait dengan `learning_unit_version_id`.
10. Menyediakan pengelolaan pertanyaan dan pilihan jawaban objektif untuk kuis/assessment yang dipublikasikan.
11. Mendukung pembuatan attempt, penyimpanan jawaban, submit, grading server-side, dan penyajian hasil kepada pengguna.
12. Menyimpan skor, nilai maksimum, status lulus jika ambang lulus memang dikonfigurasi, serta histori attempt.
13. Mendukung retake hanya sesuai konfigurasi assessment yang disetujui; tidak menghapus hasil attempt sebelumnya.
14. Menyediakan assessment completion/pass rate dan learning start/completion event sebagai bahan metrik PRD.
15. Menggunakan autentikasi PB-03, canonical curriculum PB-11, keputusan akses modul pemilik Level 1/2/3, dan RBAC/audit PB-30.
16. Mempertahankan histori progres dan attempt ketika versi learning unit/assessment baru dipublikasikan.
17. Menangani event tertunda, retry, duplikasi, urutan event berbeda, dan kegagalan sementara dengan cara yang idempotent.
18. Menyediakan kontrak baca progres untuk PB-08 dan kontrak event/activity untuk PB-09/PB-10/PB-12/PB-13.

### 4.2. Tidak Termasuk (Out of Scope)

1. Membuat, mengubah, atau menyimpan body artikel, file video, subtitle, transcript, atau metadata editorial media — PB-09/PB-10.
2. Membuat canonical learning unit, versi kurikulum, urutan media, dan metadata `is_required` — PB-11–PB-13.
3. Memberikan/menolak hak akses Level 1, mengatur kuota Level 2, atau memberi hak akses Level 3 — PB-11–PB-13/PB-12/PB-15/PB-16/PB-20.
4. Mengelola paket subscription, pembelian konten, checkout, payment, dan entitlement komersial — PB-15–PB-20.
5. Membuat algoritma personalized learning path atau dashboard — PB-08.
6. Menghitung profil risiko, financial readiness, atau memberikan rekomendasi investasi personal — PB-05–PB-07.
7. Mengelola FFS Lab, DCA Simulator, Sonar, atau sesi simulasi — PB-21–PB-23.
8. Mengubah baseline completion, passing score, attempt, dan retensi pada bagian 7 tanpa versioning serta persetujuan perubahan kebijakan.
9. Menganggap membuka unit, memperoleh access grant, atau mengonsumsi kuota sebagai bukti bahwa materi telah selesai dipelajari.
10. Mengeluarkan badge/achievement komersial atau mengunci informasi produk berdasarkan badge. Product Blueprint v3.0 memuat konsep badge pada F-06, tetapi PRD v1.0 belum menetapkan owner, kriteria, dan konsekuensi badge; perlu keputusan PO sebelum dibuat sebagai scope PB-14.
11. Menyediakan proctoring, sertifikat kompetensi formal, sertifikasi pasar modal, forum, komentar, atau social learning.
12. Menyimpan password, OTP, access/session token, payment credential, file media binary, atau data sensitif yang tidak diperlukan untuk progress/assessment.

## 5. Acceptance Criteria

### AC-01 — Pengguna Wajib Login untuk Menyimpan Progres Personal
**Given** pengguna membuka materi tanpa sesi terautentikasi, **When** pengguna membaca atau menonton materi, **Then** materi dapat disajikan sesuai aturan akses pemiliknya, tetapi progres personal tidak disimpan ke akun sampai pengguna login dan aktivitas dapat diatribusikan secara sah.

### AC-02 — Progress Unit Dibuat Saat Aktivitas Belajar Valid
**Given** pengguna login dan memiliki hak akses yang valid ke learning unit terpublikasi, **When** pengguna memulai aktivitas belajar, **Then** sistem membuat atau memperbarui record progres untuk user, learning unit, dan versi unit yang sesuai.

### AC-03 — Menggunakan Canonical Learning Unit
**Given** aktivitas berasal dari artikel atau video yang terhubung ke learning unit, **When** PB-14 menyimpan progres, **Then** record mengacu pada `learning_unit_id` dan `learning_unit_version_id` PB-11, bukan membuat identitas unit baru.

### AC-04 — Progres Per Media
**Given** satu learning unit memiliki lebih dari satu media, **When** pengguna membaca atau menonton salah satu media, **Then** progres media tersebut dicatat terpisah dan kemudian diagregasikan ke progres unit.

### AC-05 — Posisi Baca/Tonton Tersimpan
**Given** pengguna telah memiliki progres pada artikel atau video, **When** pengguna meninggalkan halaman atau sesi berakhir secara normal, **Then** posisi terakhir yang valid disimpan dan dapat digunakan untuk melanjutkan materi.

### AC-06 — Progres Lintas Perangkat
**Given** pengguna login pada perangkat berbeda dengan akun yang sama, **When** pengguna membuka kembali learning unit, **Then** sistem mengambil progres dan posisi terakhir dari server, bukan hanya dari localStorage perangkat sebelumnya.

### AC-07 — Logout Tidak Menghapus Progres
**Given** pengguna telah menyimpan progres, **When** pengguna logout lalu login kembali, **Then** progres dan histori attempt yang sudah tersimpan tetap tersedia sesuai hak akses dan kebijakan retensi.

### AC-08 — Status IN_PROGRESS
**Given** aktivitas valid dimulai tetapi seluruh komponen wajib belum selesai, **When** sistem menghitung agregat, **Then** status unit tetap `IN_PROGRESS` dan tidak ditandai completed.

### AC-09 — Status COMPLETED Mengikuti Komponen Wajib
**Given** seluruh komponen konten wajib memenuhi baseline completion rule dan seluruh assessment wajib memperoleh status lulus, **When** sistem menghitung ulang progres, **Then** unit ditandai `COMPLETED` dan `completed_at` diisi berdasarkan waktu server.

### AC-10 — Komponen Supplementary Tidak Menghalangi Completion
**Given** learning unit memiliki media `SUPPLEMENTARY` yang tidak diwajibkan, **When** pengguna menyelesaikan seluruh komponen wajib, **Then** sistem tidak menahan completion hanya karena media supplementary belum dibuka, kecuali kebijakan kurikulum yang disetujui menyatakan lain.

### AC-11 — Tidak Ada Completion dari Access Grant Saja
**Given** PB-12 telah memberikan access grant atau mencatat konsumsi kuota Level 2, **When** tidak ada event aktivitas/penyelesaian valid dari pengguna, **Then** PB-14 tidak menandai materi sebagai started atau completed hanya berdasarkan konsumsi kuota.

### AC-12 — Assessment Hanya untuk Versi Published
**Given** assessment terhubung dengan versi learning unit dan berstatus `PUBLISHED`, **When** pengguna yang berhak membuka assessment, **Then** sistem menampilkan assessment versi tersebut; draft, rejected, archived, dan superseded tidak dapat dimulai sebagai assessment baru.

### AC-13 — Kunci Jawaban Tidak Dikirim Sebelum Submit
**Given** pengguna sedang mengerjakan assessment, **When** frontend mengambil pertanyaan dan pilihan jawaban, **Then** backend tidak mengirimkan flag jawaban benar, poin internal, atau rationale yang dapat membocorkan kunci sebelum proses submit/grading selesai.

### AC-14 — Attempt Baru Tercatat
**Given** pengguna memenuhi hak akses dan ketentuan attempt, **When** pengguna memulai assessment, **Then** sistem membuat attempt berstatus `IN_PROGRESS` dengan nomor attempt unik untuk pengguna dan assessment version tersebut.

### AC-15 — Jawaban Terikat pada Attempt
**Given** pengguna sedang mengerjakan attempt aktif, **When** pengguna memilih jawaban, **Then** jawaban disimpan terkait `attempt_id` dan `question_id` yang benar serta tidak dapat ditukar ke attempt milik pengguna lain.

### AC-16 — Submit Attempt
**Given** attempt masih `IN_PROGRESS` dan input jawaban valid, **When** pengguna menekan Submit, **Then** backend memvalidasi kelengkapan sesuai konfigurasi, menutup attempt dari perubahan jawaban, dan memulai grading.

### AC-17 — Grading Server-Side
**Given** attempt telah disubmit, **When** sistem menghitung hasil, **Then** penilaian dilakukan di backend menggunakan kunci jawaban versi assessment yang sama, bukan berdasarkan skor atau status lulus dari client.

### AC-18 — Skor dan Hasil Tersimpan
**Given** grading berhasil, **When** hasil dihitung, **Then** sistem menyimpan poin yang diperoleh, poin maksimum, persentase skor, waktu submit/grade, dan status attempt.

### AC-19 — Passing Score Default 70 Persen
**Given** assessment dipublikasikan tanpa override passing score yang disetujui, **When** backend melakukan grading, **Then** sistem menggunakan passing score default 70% dan menyimpan `passed = true` apabila skor minimal 70%, selain itu `passed = false`.

### AC-20 — Passing Score Override Terkontrol
**Given** assessment memerlukan standar khusus yang berbeda dari default, **When** Content Manager mengajukan perubahan dan reviewer berwenang menyetujuinya, **Then** `pass_score_percent` pada versi assessment tersebut dapat diubah dan perubahan tercatat pada audit PB-30; tanpa approval, default 70% tetap berlaku.

### AC-21 — Histori Attempt Dipertahankan
**Given** pengguna mengerjakan ulang assessment sesuai policy, **When** attempt baru dibuat, **Then** hasil attempt sebelumnya tetap tersimpan dan tidak ditimpa.

### AC-22 — Attempt Tidak Dibatasi dan Tanpa Cooldown
**Given** pengguna telah menyelesaikan atau gagal pada suatu attempt, **When** pengguna memilih mengulang assessment, **Then** sistem mengizinkan attempt baru tanpa batas jumlah dan tanpa cooldown, sambil tetap mempertahankan seluruh histori attempt sebelumnya.

### AC-23 — Event Idempotent
**Given** event progress atau submit yang sama dikirim ulang dengan event ID/idempotency key yang sama, **When** backend menerima retry, **Then** sistem mengembalikan hasil pemrosesan awal tanpa menggandakan progres, jawaban, attempt, atau hasil.

### AC-24 — Event Tidak Berurutan
**Given** beberapa event diterima tidak sesuai urutan waktu, **When** sistem memproses event, **Then** timestamp sumber dan waktu penerimaan dipakai untuk menolak regresi posisi/progres yang tidak sah tanpa menghapus progres lebih tinggi yang valid.

### AC-25 — Progress Tidak Melampaui 100 Persen
**Given** event progress memiliki persentase di luar rentang 0–100, **When** backend memvalidasi payload, **Then** event ditolak atau dinormalisasi hanya berdasarkan aturan validasi yang disetujui dan nilai tersimpan tidak melebihi 100 persen.

### AC-26 — Resume Video dari PB-14
**Given** pengguna memilih Lanjutkan pada video yang memiliki resume position, **When** PB-10 meminta posisi dari PB-14, **Then** PB-14 mengembalikan posisi terakhir yang sah untuk user, video version, dan learning unit version yang terkait.

### AC-27 — Resume Artikel dari PB-14
**Given** pengguna melanjutkan artikel yang sebelumnya dibaca, **When** PB-09 meminta reading position, **Then** PB-14 mengembalikan anchor/posisi baca terakhir yang tersedia untuk konten yang sama.

### AC-28 — Perubahan Versi Learning Unit
**Given** PB-11 menerbitkan versi baru dari learning unit yang sama, **When** pengguna membuka unit yang telah mulai dipelajari, **Then** pengguna melanjutkan versi yang sudah dimulai selama versi tersebut masih tersedia; pengguna baru menerima versi published terbaru. Jika versi lama diarsipkan karena koreksi kritis, pengguna diarahkan ke versi published terbaru dengan progres baru dari 0%, sementara histori versi lama tetap tersimpan.

### AC-29 — Perubahan Versi Assessment
**Given** assessment telah dipublikasikan dan pengguna memiliki attempt terhadap versinya, **When** Content Manager menerbitkan versi assessment baru, **Then** attempt historis tetap mengacu pada versi assessment yang digunakan saat attempt dimulai.

### AC-30 — Access Level Tetap Milik Modul Akses
**Given** pengguna meminta progres/assessment untuk unit Level 2 atau Level 3, **When** PB-14 memproses permintaan, **Then** PB-14 memverifikasi atau menerima access decision dari modul pemilik hak akses (PB-12/PB-13/PB-16/PB-20) dan tidak membuat entitlement sendiri.

### AC-31 — PB-08 Dapat Membaca Ringkasan Progress
**Given** PB-08 meminta ringkasan progres pengguna, **When** PB-14 merespons, **Then** sistem menyediakan status unit, persentase, last activity, completed_at, dan ringkasan assessment sesuai izin.

### AC-32 — Layanan Konten Gagal
**Given** provider artikel/video gagal mengirim event atau media tidak dapat dimuat, **When** PB-14 menerima event error atau tidak menerima completion event, **Then** PB-14 tidak mengarang completion dan mempertahankan progres terakhir yang valid.

### AC-33 — Penghapusan dan Retensi Data
**Given** pengguna mengajukan permintaan penghapusan akun yang terverifikasi, **When** instruksi diterima privacy/data lifecycle service PB-30, **Then** data personal progress, attempt, dan jawaban dihapus atau dianonimkan maksimal 30 hari, kecuali data tertentu wajib dipertahankan berdasarkan kewajiban hukum yang sah; event mentah memiliki retensi 12 bulan.

### AC-34 — Audit Operasi Editorial Assessment
**Given** Content Manager membuat, mengubah, mengajukan review, menyetujui, menerbitkan, atau mengarsipkan assessment, **When** aksi diproses, **Then** backend memvalidasi RBAC PB-30 dan menghasilkan audit record terpusat tanpa menyimpan secret atau kunci jawaban dalam log umum.

### AC-35 — Transparansi Hasil Kuis
**Given** pengguna telah menyelesaikan attempt, **When** hasil ditampilkan, **Then** sistem menampilkan skor dan status yang memang telah ditetapkan, serta feedback/pembahasan hanya sesuai konfigurasi assessment yang dipublikasikan.

### AC-36 — Batasan Penyimpanan Demonstrator
**Given** versi demonstrator memakai localStorage sesuai pendekatan mock infrastructure pada Product Blueprint, **When** progres atau attempt disimpan secara lokal, **Then** aplikasi harus memperlakukannya sebagai simulasi perangkat tersebut, tidak mengklaim sinkronisasi lintas perangkat atau persistensi backend, dan tidak menggunakan localStorage sebagai source of truth produksi.

### AC-37 — Completion Artikel pada Ambang 90 Persen
**Given** artikel merupakan komponen wajib, **When** pengguna mencapai minimal 90% kedalaman scroll dan menekan tombol `Tandai Selesai`, **Then** progress artikel menjadi 100% dan status `COMPLETED`; sebelum kedua kondisi terpenuhi artikel tetap `IN_PROGRESS`.

### AC-38 — Completion Video Berdasarkan Unique Watched Coverage
**Given** video merupakan komponen wajib, **When** akumulasi segmen durasi video yang benar-benar diputar mencapai minimal 90% dari durasi total, **Then** video dapat ditandai `COMPLETED`; segmen yang hanya dilewati dengan seek, buffering, atau playback saat tab tidak aktif tidak dihitung.

### AC-39 — Progress Visitor Tidak Dipersistenkan sebagai Progress Akun
**Given** visitor membaca materi Level 1 tanpa login, **When** aktivitas belajar berlangsung, **Then** materi dapat ditampilkan sesuai akses publik, tetapi PB-14 tidak membuat progress/assessment record akun dan tidak menghubungkan aktivitas anonim ke akun secara otomatis setelah registrasi.

### AC-40 — Progress Agregat Berbobot Sama
**Given** satu versi learning unit memiliki beberapa komponen wajib, **When** PB-14 menghitung `progress_percent`, **Then** setiap komponen wajib memiliki bobot sama; komponen supplementary dikecualikan dan unit hanya `COMPLETED` jika semua komponen wajib selesai.

### AC-41 — Attempt Tidak Aktif 24 Jam
**Given** attempt masih `IN_PROGRESS` dan tidak menerima aktivitas selama 24 jam, **When** expiry job berjalan, **Then** attempt ditandai `ABANDONED`, tidak dihitung sebagai attempt gagal, dan pengguna dapat memulai attempt baru tanpa cooldown.

## 6. Business Rules dan Validasi

| Rule | Ketentuan |
|---|---|
| BR-05 | Penyimpanan progres personal, assessment attempt, dan riwayat memerlukan akun serta autentikasi yang sesuai. |
| BR-19 | Progres pembelajaran yang disimpan pada akun tidak hilang karena logout atau berpindah perangkat. |
| BR-20 | Artikel dan video dalam satu learning unit dapat dihitung sebagai satu unit kuota bila dikonfigurasi sebagai satu kesatuan; PB-14 tetap mencatat progres per media dan mengagregasikannya ke unit kanonis. |
| BR-11–BR-18 | Hak akses konten mengikuti level dan entitlement masing-masing; PB-14 tidak menggantikan access service pemilik. |
| NFR — Integrity | Event, attempt, jawaban, dan grading harus idempotent serta tervalidasi server-side. |
| NFR — Privacy | Data progress/assessment dikumpulkan sesuai tujuan dan diminimalkan; aktivitas mentah disimpan 12 bulan, data personal selama akun aktif, dan penghapusan/anonimisasi diproses maksimal 30 hari kecuali ada kewajiban hukum yang sah. |
| PB14-CR-01 | Artikel wajib selesai pada scroll depth ≥90% dan aksi `Tandai Selesai`. |
| PB14-CR-02 | Video wajib selesai pada unique watched coverage ≥90%; seek/buffering/background playback tidak dihitung. |
| PB14-CR-03 | Semua komponen wajib berbobot sama; supplementary tidak dihitung dalam denominator. |
| PB14-AS-01 | Passing score default 70%; override harus disetujui dan diaudit. |
| PB14-AS-02 | Attempt unlimited, tanpa cooldown; attempt idle 24 jam menjadi `ABANDONED`. |
| PB14-VR-01 | Learner tetap pada versi yang dimulai selama versi tersedia; pengarsipan versi lama karena koreksi kritis memindahkan learner ke versi baru dari 0%. |

## 7. Keputusan Produk dan Baseline Implementasi PB-14

Keputusan berikut ditetapkan sebagai baseline umum untuk MVP OrcaPedia. Nilainya dapat diubah kemudian hanya melalui perubahan requirement yang terdokumentasi, versioning konfigurasi, dan persetujuan owner terkait.

| ID | Area | Keputusan Baseline | Status |
|---|---|---|---|
| DEC-14-01 | Completion artikel | Kedalaman scroll minimal 90% dan pengguna menekan `Tandai Selesai`. | Ditetapkan |
| DEC-14-02 | Completion video | Unique watched coverage minimal 90%; seek melewati segmen, buffering, dan playback saat tab tidak aktif tidak dihitung. | Ditetapkan |
| DEC-14-03 | Agregasi progress | Setiap komponen wajib berbobot sama; supplementary dikecualikan. Status `COMPLETED` hanya jika semua komponen wajib selesai. | Ditetapkan |
| DEC-14-04 | Perubahan versi unit | Learner melanjutkan versi yang sudah dimulai selama versi tersedia; versi baru untuk learner baru. Jika versi lama diarsipkan karena koreksi kritis, progress pada versi terbaru dimulai dari 0% dan histori lama tetap disimpan. | Ditetapkan |
| DEC-14-05 | Passing score | Default 70% per assessment. Override hanya melalui approval reviewer dan audit PB-30. | Ditetapkan |
| DEC-14-06 | Attempt/retake | Unlimited attempt, tanpa cooldown; semua attempt disimpan. Kelulusan unit melekat setelah setidaknya satu attempt wajib lulus. | Ditetapkan |
| DEC-14-07 | Format quiz MVP | Kuis objektif; tiga modul inti MVP mengikuti blueprint dengan dua soal per modul. | Ditetapkan |
| DEC-14-08 | Timeout attempt | Tidak ada batas waktu pengerjaan saat aktif; attempt idle 24 jam otomatis `ABANDONED`, bukan gagal. | Ditetapkan |
| DEC-14-09 | Badge/achievement F-06 | Badge tidak menjadi bagian PB-14 MVP; status completion dan hasil quiz tersedia untuk modul lain. Definisi badge/gated unlock dibahas sebagai scope tersendiri sebelum dikembangkan. | Out of scope PB-14 |
| DEC-14-10 | Anonymous user | Visitor dapat membaca Level 1 sesuai PB-11, tetapi progress/assessment personal hanya dipersistenkan setelah login; aktivitas visitor tidak di-link otomatis ke akun. | Ditetapkan |
| DEC-14-11 | Event late arrival | Event valid maksimal 7 hari sejak `source_event_at` diterima untuk pemrosesan; event lebih tua ditolak sebagai stale. Retry dengan idempotency key yang sama tidak membuat duplikasi. | Ditetapkan |
| DEC-14-12 | Data retention/privacy | Event mentah 12 bulan; progress/assessment personal selama akun aktif. Penghapusan/anonimisasi maksimal 30 hari setelah permintaan terverifikasi, kecuali kewajiban hukum. | Baseline ditetapkan, tunduk pada policy privacy |
| DEC-14-13 | Demonstrator vs produksi | localStorage hanya simulasi lokal; produksi menggunakan backend persisten agar BR-19 lintas sesi/perangkat terpenuhi. | Ditetapkan |
| DEC-14-14 | Versi assessment | Attempt berjalan tetap terikat pada assessment version saat dimulai; attempt aktif dapat diselesaikan pada versi tersebut selama belum idle 24 jam. Attempt baru memakai versi published terbaru. | Ditetapkan |

**Dependensi lintas modul yang tetap perlu dikoordinasikan (bukan open decision):** kontrak event PB-09/PB-10, canonical learning unit PB-11, kuota PB-12, akses Level 3 PB-13/PB-16/PB-20, dashboard PB-08, serta audit/privacy PB-30 harus menggunakan nama field, identifier, dan status yang konsisten.

## 8. Definition of Done

1. Progres per user, learning unit, unit version, dan media dapat dibuat serta diperbarui melalui backend.
2. Resume position artikel dan video dapat dibaca kembali lintas sesi/perangkat.
3. Progres unit dihitung dari komponen wajib pada versi kurikulum yang tepat.
4. Access grant/kuota tidak otomatis dianggap progress atau completion.
5. Assessment dan pertanyaan/pilihan jawaban memiliki versioning dan workflow publikasi.
6. Attempt, jawaban, grading, skor, pass status (bila dikonfigurasi), dan histori tersimpan secara konsisten.
7. Kunci jawaban tidak bocor sebelum grading.
8. Event processing, submit, dan grading idempotent; event tidak berurutan tidak menurunkan progres secara salah.
9. PB-08 dapat membaca summary progress; PB-09/PB-10 dapat meminta resume dan mengirim event.
10. Integrasi PB-12/PB-13/PB-16/PB-20 menghormati source of truth hak akses masing-masing.
11. Baseline completion threshold, pass score, attempt, version change, anonymous progress, dan retensi diterapkan konsisten serta hanya diubah melalui change control.
12. Audit editorial dan kebijakan retensi/privacy sesuai PB-30.
13. Seluruh acceptance criteria yang applicable lulus pengujian QA.

## 9. Referensi dan Traceability

- PRD OrcaPedia v1.0: §4.2 Education Metrics; §5.2–§5.4 Education, learning level, access; §5.10 Admin; §6 Master PB dan Kelompok B; §6.2 Phase 1; §7.2 Akun dan Profil; §7.3 BR-11–BR-20; §8.3 Privacy dan §8.5 Reliability.
- Product Blueprint & Master Guideline v3.0: F-04 (3 modul inti dan kuis mini), F-06 (badge/gated unlock sebagai isu yang perlu konfirmasi), dan Roadmap Hari 2 (kuis mini 2 soal per modul).
- PB-09 DT-09 / PB-10 DT-10: konten dan media tetap dimiliki modul masing-masing; event/progress dikirim ke PB-14.
- PB-11 DT-11: canonical `learning_units`, `learning_unit_versions`, `learning_unit_version_contents`, serta `is_required`.
- PB-12 US-12/UF-12/DT-12: quota dan access decision bukan progress/completion.
- PB-30 DT-30: RBAC, audit, policy, dan retention governance.

## 10. Catatan untuk Role Terkait

### Backend Developer
- Implementasikan progress dan grading di server; jangan percaya skor, percent, atau `passed` dari client.
- Gunakan transaction dan unique idempotency key pada event, attempt, dan submission.
- Pisahkan activity event append-only dari tabel progress projection yang dapat diperbarui.
- Jangan membuat access/entitlement lokal untuk Level 1–3.

### Database Developer
- Gunakan FK ke canonical unit/version/media mapping PB-11 dan user PB-02.
- Terapkan unique constraint untuk satu progress per user per media/unit version dan untuk event idempotency.
- Pertahankan versi assessment dan histori attempt.
- Tambahkan indeks untuk query dashboard, recent activity, progress by unit, dan attempts by assessment.

### Frontend Developer
- Ambil progress/resume dari API PB-14; jangan menjadikan localStorage sebagai source of truth.
- Jangan memuat answer key, point values rahasia, atau correctness flag sebelum submit.
- Tampilkan completion dan pass status yang diterima dari server.

### QA / Tester
- Uji login, logout, multi-device resume, event duplicate/out-of-order, content version change, and attempts.
- Uji grading benar/salah dengan passing score default 70%, override yang disetujui, retake tanpa batas, attempt idle 24 jam, dan client tampering.
- Pastikan kuota PB-12 tidak terduplikasi dengan progress PB-14.

### Product Owner / Domain Reviewer / Compliance
- Putuskan ambang completion, passing score, jumlah attempt, quiz format, dan version-change policy.
- Konfirmasi apakah badge F-06 masuk PB-14 atau backlog terpisah.
- Setujui data retention, privacy, dan kontrak integrasi.
