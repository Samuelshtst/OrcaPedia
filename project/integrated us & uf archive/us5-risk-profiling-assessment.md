# US-05: Risk Profiling Assessment

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-05 |
| ID Product Backlog | PB-05 |
| Nama fitur | Risk Profiling Assessment |
| Urutan prioritas | 5 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 — Core Platform & Education MVP |
| Aktor utama | Pengguna terdaftar (Registered User) |
| Aktor pendukung | Sistem OrcaPedia, modul kuesioner, layanan database, modul PB-06, layanan audit PB-30 |
| Status database | **Perlu** |
| Referensi utama | `product/_general/prd.md` bagian 5.3, 6, 6.1, 7.2, 8.1, 8.2, 8.4, dan 8.6; Master Product Backlog PB-05; PB-02, PB-03, PB-04; DT-05 |

## 2. User Story

**Sebagai pengguna terdaftar, saya ingin mengisi dan mengirim kuesioner profil risiko secara bertahap, agar jawaban saya dapat digunakan sebagai dasar penilaian profil dan personalisasi edukasi OrcaPedia.**

## 3. Deskripsi Fitur

PB-05 menyediakan alur pengisian kuesioner profil risiko bagi pengguna terdaftar yang telah login. Kuesioner mengumpulkan jawaban mengenai enam aspek yang disebutkan PRD, yaitu tujuan investasi, jangka waktu investasi, toleransi terhadap penurunan nilai, kondisi finansial, pengalaman investasi, serta pengetahuan investasi.

Sistem menampilkan satu versi kuesioner yang telah dipublikasikan dan masih berlaku. Pengguna memilih jawaban sesuai pilihan yang disediakan. Jawaban disimpan sebagai data asesmen milik pengguna sehingga proses dapat dilanjutkan apabila pengguna meninggalkan halaman sebelum submit. Setelah seluruh pertanyaan wajib terisi dan pengguna mengonfirmasi pengiriman, sistem mengunci attempt sebagai `SUBMITTED` dan menyediakan referensi attempt untuk diproses oleh PB-06.

**Batas tanggung jawab PB-05:** fitur ini mengumpulkan, memvalidasi kelengkapan, dan menyimpan jawaban. PB-05 tidak menghitung skor, menetapkan kategori Konservatif/Moderat/Agresif, menentukan status Belum Siap Berinvestasi, menyusun alokasi aset, ataupun memberikan rekomendasi produk. Perhitungan skor dan kategori berada di PB-06; status kesiapan finansial dan penyajian hasil berada di PB-07. Pembagian ini mengikuti deskripsi PB pada PRD.

Konten kuesioner harus menggunakan versi yang terkendali. Perubahan pertanyaan atau pilihan jawaban setelah versi dipublikasikan dilakukan melalui versi baru, bukan mengubah pertanyaan yang sudah dipakai pada attempt pengguna. Pengelolaan master data dan hak admin mengikuti kapabilitas PB-30; sebelum PB-30 lengkap, versi awal dapat disiapkan melalui seed/configuration yang disetujui dan tetap menggunakan struktur versi yang sama.

## 4. Ruang Lingkup Fitur

### 4.1. Termasuk (In Scope)

- Membatasi akses pengisian kuesioner kepada pengguna dengan sesi autentikasi valid dari PB-03.
- Mengambil satu versi kuesioner yang berstatus `PUBLISHED` dan berada dalam periode efektif apabila tanggal efektif dikonfigurasi.
- Menampilkan tujuan pengumpulan jawaban dan informasi privasi yang telah disetujui sebelum pengguna mengisi kuesioner.
- Menampilkan kelompok pertanyaan yang mencakup tujuan investasi, jangka waktu investasi, toleransi penurunan nilai, kondisi finansial, pengalaman investasi, dan pengetahuan investasi.
- Menampilkan pilihan jawaban sesuai urutan dan konfigurasi versi kuesioner yang aktif.
- Memvalidasi bahwa jawaban yang dipilih merupakan opsi aktif yang berasal dari pertanyaan dan versi kuesioner yang sedang dikerjakan.
- Membuat attempt asesmen yang terhubung dengan `users.id` dan versi kuesioner.
- Menyimpan jawaban per pertanyaan secara persisten agar pengguna dapat melanjutkan draft yang belum dikirim.
- Memungkinkan pengguna mengubah jawaban selama attempt masih berstatus `IN_PROGRESS`.
- Menampilkan indikator pertanyaan yang sudah/belum dijawab dan kelengkapan pengisian tanpa menampilkan skor risiko.
- Memvalidasi seluruh pertanyaan wajib sebelum submit.
- Meminta konfirmasi sebelum pengiriman final.
- Mengubah status attempt menjadi `SUBMITTED` secara atomik setelah validasi berhasil dan mengunci jawaban pada attempt tersebut.
- Mencegah submit ganda atau perubahan jawaban setelah attempt berstatus `SUBMITTED`.
- Menyediakan `assessment_attempt_id` dan status submit bagi PB-06 untuk proses scoring terpisah.
- Menjaga histori jawaban tetap terkait dengan versi kuesioner yang benar meskipun versi baru diterbitkan kemudian.
- Menjaga isolasi data sehingga pengguna hanya dapat membaca dan mengubah attempt miliknya sendiri.
- Mencatat event penting asesmen untuk audit terpusat PB-30 tanpa menulis jawaban finansial mentah ke log aplikasi.
- Menyediakan pesan status yang jelas untuk kondisi draft tersimpan, submit berhasil, kuesioner belum tersedia, dan kegagalan penyimpanan.

### 4.2. Tidak Termasuk (Out of Scope)

- Menghitung total skor, sub-score, bobot, rentang skor, atau kategori risiko Konservatif/Moderat/Agresif; ditangani PB-06.
- Menentukan status kesiapan finansial atau status Belum Siap Berinvestasi; ditangani PB-07.
- Menampilkan hasil profil final, interpretasi hasil, ilustrasi alokasi aset, atau rekomendasi jalur edukasi personal; ditangani PB-07/PB-08 sesuai pembagian PRD.
- Menentukan instruksi beli/jual, rekomendasi personal produk reksa dana, atau kesesuaian resmi produk untuk pengguna.
- Menentukan jumlah pertanyaan, redaksi final, skala jawaban, pilihan nominal/kategori, bobot, skor, dan ambang klasifikasi yang belum ditetapkan Product Owner/ahli terkait.
- Mengumpulkan dokumen KYC, SID, RDN, kredensial bank, nomor rekening, saldo rekening rinci, atau data transaksi investasi.
- Meminta data finansial lebih rinci daripada yang diperlukan oleh pertanyaan dan tujuan asesmen yang disetujui.
- Mengelola registrasi, login, logout, atau sesi pengguna; ditangani PB-02/PB-03.
- Mengelola profil akun umum, nama, kontak, dan preferensi akun; ditangani PB-04.
- Menyediakan panel admin lengkap untuk membuat/mengedit/mempublikasikan template; kapabilitas admin dan master data disediakan PB-30. PB-05 hanya membutuhkan struktur dan data template yang telah disiapkan.
- Menetapkan kebijakan frekuensi retake, cooldown, atau batas jumlah asesmen; belum ditentukan dalam PRD dan harus diputuskan sebelum implementasi aturan retake.
- Mengirim data jawaban ke APERD atau pihak eksternal.

## 5. Acceptance Criteria

### AC-01 — Akses Membutuhkan Login

**Given** pengguna belum login atau sesi autentikasinya tidak valid, **When** pengguna membuka halaman Risk Profiling Assessment, **Then** sistem menolak akses ke data asesmen dan mengarahkan pengguna ke proses login PB-03.

### AC-02 — Pengguna Mengakses Kuesioner Aktif

**Given** pengguna mempunyai sesi valid dan tersedia satu versi kuesioner yang dipublikasikan serta aktif, **When** pengguna membuka fitur Risk Profiling Assessment, **Then** sistem menampilkan pertanyaan dan opsi jawaban sesuai versi tersebut.

### AC-03 — Kuesioner Belum Tersedia

**Given** tidak terdapat versi kuesioner berstatus PUBLISHED dan berada dalam periode efektif yang dapat digunakan, **When** pengguna membuka fitur, **Then** sistem menampilkan informasi bahwa asesmen belum tersedia dan tidak membuat attempt kosong.

### AC-04 — Cakupan Aspek Pertanyaan

**Given** template kuesioner aktif telah dikonfigurasi, **When** sistem menampilkan daftar pertanyaan, **Then** pertanyaan berasal dari aspek tujuan investasi, jangka waktu investasi, toleransi penurunan nilai, kondisi finansial, pengalaman investasi, dan pengetahuan investasi sesuai definisi PRD.

### AC-05 — Menampilkan Opsi Jawaban

**Given** pertanyaan memiliki pilihan jawaban yang aktif, **When** pertanyaan ditampilkan, **Then** sistem menampilkan label opsi sesuai urutan yang tersimpan dan tidak menampilkan opsi yang tidak aktif.

### AC-06 — Membuat Attempt Milik Pengguna

**Given** pengguna memulai asesmen tanpa draft yang dapat dilanjutkan untuk versi kuesioner terkait, **When** sistem memulai pengisian, **Then** sistem membuat satu record attempt yang terhubung dengan `users.id` dari sesi aktif dan `template_id` yang ditampilkan.

### AC-07 — Menyimpan Jawaban Valid

**Given** attempt masih berstatus `IN_PROGRESS` dan pengguna memilih opsi yang valid untuk pertanyaan yang ditampilkan, **When** pengguna menyimpan atau melanjutkan pengisian, **Then** sistem menyimpan jawaban ke attempt tersebut dan mencatat waktu jawaban.

### AC-08 — Mengubah Jawaban pada Draft

**Given** jawaban telah tersimpan dan attempt masih berstatus `IN_PROGRESS`, **When** pengguna memilih opsi lain pada pertanyaan yang sama, **Then** sistem memperbarui jawaban untuk pasangan attempt dan pertanyaan tersebut tanpa membuat jawaban duplikat.

### AC-09 — Melanjutkan Draft

**Given** pengguna meninggalkan halaman sebelum submit dan attempt masih berstatus `IN_PROGRESS`, **When** pengguna kembali ke asesmen dengan akun yang sama, **Then** sistem memuat draft dan jawaban yang telah tersimpan untuk versi kuesioner asal.

### AC-10 — Validasi Opsi Jawaban

**Given** request mengirim `option_id` yang tidak dimiliki oleh pertanyaan terkait, tidak aktif, atau tidak berasal dari versi template attempt, **When** sistem menyimpan jawaban, **Then** sistem menolak request dan tidak mengubah jawaban yang tersimpan.

### AC-11 — Validasi Pertanyaan Wajib

**Given** terdapat satu atau lebih pertanyaan wajib yang belum dijawab, **When** pengguna mencoba submit, **Then** sistem menolak submit, menampilkan pertanyaan yang belum lengkap, dan mempertahankan attempt sebagai `IN_PROGRESS`.

### AC-12 — Konfirmasi Submit

**Given** seluruh pertanyaan wajib telah dijawab, **When** pengguna memilih tombol submit, **Then** sistem menampilkan ringkasan status kelengkapan dan meminta konfirmasi sebelum mengunci jawaban.

### AC-13 — Submit Berhasil

**Given** pengguna mengonfirmasi pengiriman, seluruh jawaban valid, dan attempt masih `IN_PROGRESS`, **When** sistem memproses submit, **Then** sistem mengubah status attempt menjadi `SUBMITTED`, mengisi `submitted_at`, dan mengunci perubahan jawaban dalam satu transaksi database.

### AC-14 — Submit Idempotent

**Given** attempt telah berstatus `SUBMITTED`, **When** request submit yang sama dikirim ulang karena double click, retry, atau jaringan, **Then** sistem mengembalikan status submit yang sudah ada tanpa membuat attempt atau submission kedua dan tanpa menggandakan jawaban.

### AC-15 — Jawaban Tidak Dapat Diubah Setelah Submit

**Given** attempt telah berstatus `SUBMITTED`, **When** pengguna mencoba memperbarui atau menghapus jawaban pada attempt tersebut, **Then** sistem menolak perubahan dan mempertahankan snapshot jawaban yang telah dikirim.

### AC-16 — Versi Kuesioner Konsisten

**Given** pengguna sedang mengisi attempt berdasarkan template versi tertentu, **When** admin mempublikasikan versi template baru, **Then** attempt yang sedang berjalan tetap menggunakan pertanyaan dan opsi versi asal sampai selesai atau ditangani melalui kebijakan migrasi yang disetujui; versi baru digunakan untuk attempt baru.

### AC-17 — Tidak Menghitung Skor pada PB-05

**Given** pengguna menyelesaikan dan mengirim jawaban, **When** sistem menampilkan konfirmasi submit, **Then** PB-05 hanya menampilkan status bahwa jawaban berhasil dikirim/diproses dan tidak menetapkan skor, kategori risiko, atau status kesiapan finansial.

### AC-18 — Data Milik Pengguna Sendiri

**Given** pengguna A mempunyai sesi aktif, **When** pengguna mencoba membaca, mengubah, atau submit attempt milik pengguna B dengan memanipulasi ID request, **Then** sistem menolak akses dan tidak mengungkap jawaban pengguna B.

### AC-19 — Sesi Kedaluwarsa saat Mengisi

**Given** sesi pengguna kedaluwarsa ketika halaman kuesioner masih terbuka, **When** pengguna mengirim jawaban atau submit, **Then** sistem menolak operasi yang tidak terautentikasi, tidak mengubah attempt, dan meminta pengguna login kembali sebelum melanjutkan.

### AC-20 — Kegagalan Penyimpanan Draft

**Given** penyimpanan jawaban gagal karena jaringan, server, atau database, **When** sistem tidak menerima konfirmasi commit, **Then** sistem tidak menyatakan jawaban tersimpan, mempertahankan data terakhir yang benar-benar tersimpan, dan menampilkan pesan agar pengguna mencoba kembali.

### AC-21 — Audit dan Minimisasi Data

**Given** attempt dibuat, diperbarui, atau dikirim, **When** sistem mencatat event audit, **Then** sistem mencatat identitas event, attempt, aktor, dan waktu yang diperlukan tanpa menuliskan isi jawaban finansial atau data sensitif ke log umum.

### AC-22 — Data Jawaban Tersedia untuk PB-06

**Given** attempt berhasil berstatus `SUBMITTED`, **When** PB-06 meminta data input scoring, **Then** sistem menyediakan referensi attempt, versi template, pertanyaan, dan opsi jawaban yang dipilih secara konsisten dan hanya untuk attempt yang sah.

## 6. Business Rules Terkait

| ID | Aturan |
|---|---|
| BR-05 | Fitur personal seperti penyimpanan profil memerlukan akun terdaftar serta autentikasi yang sesuai. |
| BR-06 | Kuesioner profil risiko mencakup tujuan investasi, jangka waktu, toleransi penurunan nilai, kondisi finansial, pengalaman, dan pengetahuan investasi. |
| BR-07 | Formula, bobot, rentang skor, dan aturan klasifikasi kategori risiko harus terdokumentasi dan dikelola secara terkendali; perhitungan dan klasifikasi dilakukan PB-06, bukan PB-05. |
| BR-08 | Status Belum Siap Berinvestasi terpisah dari kategori profil risiko dan ditangani PB-07. |
| BR-09 | Risk profiling OrcaPedia adalah alat personalisasi edukasi/penyaringan informasi, bukan pengganti asesmen resmi APERD atau nasihat investasi personal. |
| BR-53 | Data pribadi diproses sesuai tujuan, dasar pemrosesan, batas penggunaan, dan hak subjek data. |
| RPA-BR-01 | Hanya pengguna dengan sesi valid dapat membuat atau mengakses attempt miliknya. |
| RPA-BR-02 | Setiap attempt terikat pada satu versi kuesioner yang tidak berubah setelah dipublikasikan. |
| RPA-BR-03 | Jawaban hanya boleh berasal dari opsi milik pertanyaan dalam template attempt. |
| RPA-BR-04 | Draft dapat diperbarui; attempt `SUBMITTED` bersifat immutable. |
| RPA-BR-05 | Semua pertanyaan wajib harus terjawab sebelum submit. |
| RPA-BR-06 | PB-05 tidak menyimpan skor atau kategori risiko; skor dan klasifikasi ditangani PB-06. |
| RPA-BR-07 | Status kesiapan finansial ditangani PB-07 dan tidak disimpulkan pada PB-05. |
| RPA-BR-08 | Perubahan konten kuesioner memerlukan versi baru; versi lama tetap tersedia untuk membaca histori attempt. |
| RPA-BR-09 | Jawaban tidak dikirim ke APERD atau pihak eksternal melalui PB-05. |
| RPA-BR-10 | Jumlah pertanyaan, wording, opsi, kebijakan retake, dan periode berlaku memerlukan konfigurasi/keputusan resmi sebelum produksi. |

## 7. Kondisi dan Batasan

1. Pengguna telah terdaftar dan mempunyai sesi aktif dari PB-03; PB-05 tidak membuat akun baru.
2. Pengumpulan data profil risiko hanya untuk tujuan yang telah dijelaskan kepada pengguna dan mengikuti kebijakan privasi OrcaPedia.
3. PRD menetapkan enam aspek kuesioner, tetapi belum menentukan redaksi setiap pertanyaan, jumlah pertanyaan, pilihan jawaban, urutan final, atau apakah setiap aspek wajib mempunyai jumlah pertanyaan tertentu.
4. Pilihan jawaban awal dirancang berbasis opsi terstruktur/single choice agar konsisten dan mudah diproses oleh PB-06. Apabila Product Owner memilih pertanyaan multi-select atau jawaban bebas, model data dan aturan validasi harus direvisi sebelum implementasi.
5. PB-05 menyimpan jawaban yang dipilih; pemetaan nilai skor, bobot, formula, rentang skor, dan klasifikasi tidak menjadi bagian dari PB-05.
6. Status `SUBMITTED` hanya menunjukkan bahwa jawaban sudah dikirim dan disimpan. Status ini bukan hasil asesmen dan bukan pernyataan bahwa pengguna siap berinvestasi.
7. Draft disimpan pada backend agar dapat dilanjutkan lintas sesi/perangkat. Penyimpanan client-side hanya boleh menjadi cache sementara, bukan sumber data utama.
8. Kebijakan retake, jumlah attempt, dan kondisi asesmen baru belum ditentukan dalam PRD. Sistem tidak boleh mengarang cooldown atau batas retake; keputusan ini harus dikonfigurasi setelah disetujui Product Owner.
9. Bila versi kuesioner berubah, attempt lama harus tetap menunjuk ke versi asal untuk menjaga interpretasi jawaban oleh PB-06.
10. Template awal dapat disediakan melalui seed data yang telah direview, sedangkan pengelolaan master dan publikasi selanjutnya mengikuti PB-30.
11. Nilai finansial sebaiknya dikumpulkan sebagai kategori/rentang yang telah disetujui, bukan saldo, rekening, atau kredensial rinci yang tidak dibutuhkan. Penetapan opsi/rentang final memerlukan review Product Owner/ahli terkait.
12. PB-05 tidak mengklaim sebagai suitability assessment resmi dan tidak boleh menggunakan hasil submit sebagai persetujuan transaksi.

## 8. Dependensi dan Integrasi

| Dependensi | Kebutuhan PB-05 | Batas tanggung jawab |
|---|---|---|
| PB-02 User Registration | Identitas pengguna `users.id` dan status akun. | PB-05 menggunakan akun yang telah terdaftar. |
| PB-03 Login & Session | Autentikasi serta identitas aktor dari sesi server. | PB-05 tidak mengelola session/token. |
| PB-04 User Account | Pemisahan profil akun umum dari jawaban risk profiling. | Jawaban asesmen tidak ditulis di halaman profil umum PB-04. |
| PB-06 Risk Scoring & Classification | Mengonsumsi attempt dan jawaban yang telah disubmit. | PB-05 hanya mengeluarkan input data; scoring bukan kewenangannya. |
| PB-07 Financial Readiness & Profile Result | Menggunakan jawaban relevan untuk evaluasi kesiapan dan menampilkan hasil. | PB-05 tidak menetapkan readiness atau hasil yang terlihat oleh pengguna. |
| PB-30 Admin & Compliance | Pengelolaan template, versi, publikasi, privacy notice, dan audit. | PB-05 membaca template yang telah disiapkan dan menghasilkan audit event. |

## 9. Referensi dan Traceability

- PRD: `product/_general/prd.md` — bagian 5.3, 6, 6.1, 7.2, 8.1, 8.2, 8.4, dan 8.6.
- Master Product Backlog: PB-05 — Risk Profiling Assessment.
- PB-02: `dt2-userregistration.md` — entitas `users`.
- PB-03: `dt3-user-login-logout-session-management.md` — validasi sesi autentikasi.
- PB-04: `us4-user-account-management.md` dan `dt4-user-account-management.md` — pemisahan profil akun dan profil risiko.
- PB-06: Risk Scoring & Classification — konsumen jawaban dan pengelola perhitungan skor/kategori.
- PB-07: Financial Readiness & Profile Result — pengelola status readiness dan tampilan hasil.
- PB-30: Admin, Partnership, Compliance & System Management — master data kuesioner, privacy notice, RBAC, dan audit.
- Pedoman implementasi: satu `db/schema.prisma` terpusat; perubahan skema harus diturunkan dari seluruh DT yang relevan.

## 10. Catatan untuk Review Product Owner

1. Menyetujui redaksi pertanyaan dan pilihan jawaban untuk enam aspek sesuai PRD.
2. Menyetujui tipe jawaban (single choice sebagai rancangan awal), jumlah pertanyaan, serta apakah semua pertanyaan wajib.
3. Menyetujui opsi kategori kondisi finansial dan batas minimisasi data yang dikumpulkan.
4. Menetapkan kebijakan retake: kapan pengguna dapat mengulang asesmen dan bagaimana attempt terdahulu diperlakukan.
5. Menyetujui mekanisme save/resume draft serta apakah draft mempunyai masa kedaluwarsa.
6. Menetapkan pihak yang memvalidasi konten kuesioner dan metode pengendalian versi sebelum publikasi.

---
