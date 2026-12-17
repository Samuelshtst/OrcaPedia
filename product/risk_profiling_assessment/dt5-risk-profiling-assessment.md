# DT-05: Database Requirement — Risk Profiling Assessment

## 1. Identitas Dokumentasi

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-05 |
| ID Product Backlog | PB-05 |
| Nama fitur | Risk Profiling Assessment |
| Keputusan kebutuhan database | **Perlu** |
| Tipe kebutuhan | Master data kuesioner berversi, attempt pengguna, jawaban asesmen, dan relasi lintas fitur |
| Pemilik kebutuhan fitur | PB-05 |
| Master data/configuration owner | PB-30 (Admin, Partnership, Compliance & System Management) |
| Referensi utama | PRD bagian 5.3, 6, 6.1, 7.2, 8.1, 8.2, 8.4, dan 8.6; DT-02; DT-03; DT-04; Vibe Coding Lanjutan Bagian 2 — schema-first |

## 2. Tujuan Dokumentasi

Menentukan struktur data yang dibutuhkan PB-05 untuk menyimpan versi kuesioner, pertanyaan, opsi jawaban, attempt asesmen pengguna, dan pilihan jawaban pengguna. Data disusun agar dapat dilanjutkan lintas sesi, tetap mengacu pada versi pertanyaan yang benar, menjaga isolasi data pribadi, serta dapat digunakan PB-06 dan PB-07 tanpa mencampur tanggung jawab scoring dan readiness ke PB-05.

## 3. Keputusan Kebutuhan Database

**Keputusan: PERLU.**

PB-05 memerlukan penyimpanan persisten karena jawaban kuesioner merupakan data personal milik pengguna, harus dapat disimpan sebagai draft, dilanjutkan pada sesi lain, dikunci saat submit, dan menjadi input terkontrol bagi PB-06/PB-07. Konfigurasi pertanyaan dan pilihan juga harus memiliki versi supaya perubahan konten tidak mengubah arti jawaban yang sudah dikirim.

PB-05 menggunakan kembali entitas `users` dari PB-02 dan autentikasi/session dari PB-03. PB-04 tidak menyimpan data profiling pada tabel profil akun umum. Dengan demikian PB-05 menambahkan entitas asesmen khusus, bukan membuat tabel `users`, `user_profiles`, atau `accounts` baru.

### 3.1. Entitas yang Dibutuhkan

| No. | Entitas | Keputusan | Tujuan |
|---:|---|---|---|
| 1 | `users` | Menggunakan kembali PB-02 | Pemilik attempt/asesmen. |
| 2 | `risk_assessment_templates` | Baru pada kebutuhan PB-05 | Menyimpan identitas dan versi kuesioner. |
| 3 | `risk_assessment_questions` | Baru pada kebutuhan PB-05 | Menyimpan pertanyaan untuk suatu versi template dan aspek PRD. |
| 4 | `risk_assessment_options` | Baru pada kebutuhan PB-05 | Menyimpan pilihan jawaban dari setiap pertanyaan. |
| 5 | `risk_assessment_attempts` | Baru pada kebutuhan PB-05 | Menyimpan sesi pengisian/draft/submit milik pengguna. |
| 6 | `risk_assessment_answers` | Baru pada kebutuhan PB-05 | Menyimpan opsi yang dipilih untuk setiap pertanyaan pada attempt. |
| 7 | `user_sessions` | Menggunakan kembali PB-03 saat validasi autentikasi | Validasi sesi dilakukan oleh service PB-03; data session tidak diduplikasi. |
| 8 | Audit log | Menggunakan mekanisme terpusat PB-30 | Merekam event penting tanpa menyimpan isi jawaban sensitif pada log umum. |

## 4. Data yang Dibutuhkan Fitur

### 4.1. Data Identitas Pengguna yang Digunakan Kembali

| No. | Data | Tipe | Wajib | Sumber | Penggunaan |
|---:|---|---|---|---|---|
| 1 | User ID | UUID | Ya | `users.id` PB-02 dari sesi PB-03 | Menghubungkan attempt kepada pemilik akun. |
| 2 | Account status | Enum/string | Ya | `users.account_status` | Memastikan akun memenuhi syarat akses. |
| 3 | Session validity | Boolean/hasil service | Ya | PB-03 | Memastikan request autentikasi sah; tidak perlu menyalin token sesi ke tabel asesmen. |

### 4.2. Master Data Kuesioner

| No. | Data | Tipe | Wajib | Sumber/Pengelola | Penggunaan |
|---:|---|---|---|---|---|
| 1 | Template ID | UUID | Ya | `risk_assessment_templates.id` | Identitas versi kuesioner. |
| 2 | Template code | String | Ya | Admin/PB-30 | Kode stabil template. |
| 3 | Template version | Integer | Ya | Admin/PB-30 | Memastikan attempt mengacu pada versi spesifik. |
| 4 | Template status | Enum | Ya | Admin/PB-30 | Hanya template PUBLISHED dan berada dalam periode efektif dapat digunakan. |
| 5 | Question ID | UUID | Ya | `risk_assessment_questions.id` | Identitas pertanyaan. |
| 6 | Question category | Enum/string | Ya | Master kuesioner | Menandai salah satu aspek yang ditetapkan PRD. |
| 7 | Question text | Text | Ya | Master kuesioner | Menyediakan redaksi pertanyaan. |
| 8 | Question type | Enum | Ya | Master kuesioner | Rancangan awal `SINGLE_CHOICE`; perubahan perlu persetujuan. |
| 9 | Required flag | Boolean | Ya | Master kuesioner | Menentukan pertanyaan wajib. |
| 10 | Option ID | UUID | Ya | `risk_assessment_options.id` | Identitas pilihan jawaban. |
| 11 | Option code | String | Ya | Master kuesioner | Kode stabil untuk pemetaan scoring PB-06. |
| 12 | Option label | String/Text | Ya | Master kuesioner | Teks yang dilihat pengguna. |
| 13 | Display order | Integer | Ya | Master kuesioner | Urutan pertanyaan dan opsi. |
| 14 | Effective period | DateTime | Opsional | Admin/PB-30 | Membatasi masa berlaku jika dibutuhkan. |

### 4.3. Data Attempt dan Jawaban

| No. | Data | Tipe | Wajib | Sumber | Penggunaan |
|---:|---|---|---|---|---|
| 1 | Attempt ID | UUID | Ya | Sistem PB-05 | Identitas satu pengisian kuesioner. |
| 2 | User ID | UUID | Ya | Sesi server PB-03 | Mengikat attempt kepada pengguna. |
| 3 | Template ID | UUID | Ya | Template aktif saat attempt dibuat | Mempertahankan versi kuesioner. |
| 4 | Attempt status | Enum | Ya | Sistem PB-05 | `IN_PROGRESS`, `SUBMITTED`, atau `ABANDONED` sesuai state machine yang disepakati. |
| 5 | Started at | DateTime | Ya | Server | Waktu attempt dibuat. |
| 6 | Last saved at | DateTime | Opsional | Server | Waktu terakhir jawaban berhasil tersimpan. |
| 7 | Submitted at | DateTime | Opsional | Server | Waktu submit final berhasil. |
| 8 | Answer ID | UUID | Ya | Sistem PB-05 | Identitas satu record jawaban. |
| 9 | Question ID | UUID | Ya | Template | Pertanyaan yang dijawab. |
| 10 | Selected option ID | UUID | Ya | Opsi dari pertanyaan terkait | Menyimpan pilihan pengguna tanpa nilai skor. |
| 11 | Answered at | DateTime | Ya | Server | Waktu jawaban terakhir dipilih/disimpan. |
| 12 | Created/updated at | DateTime | Ya | Server | Audit perubahan teknis record. |

## 5. Entitas/Tabel Database

### 5.1. Tabel `users` — Menggunakan Kembali PB-02

PB-05 menggunakan identitas pengguna yang sudah dibuat PB-02. Struktur utama `users` tidak diduplikasi.

| Field existing | Tipe | Penggunaan PB-05 |
|---|---|---|
| `id` | UUID | Foreign key pemilik attempt. |
| `account_status` | Enum/String | Validasi akun aktif/layak mengakses sesuai kebijakan autentikasi. |

**Primary Key:** `users.id`.

**Catatan:** PB-05 tidak menambahkan field skor/kategori risiko pada tabel `users`, karena data asesmen tidak boleh dicampur dengan identitas akun.

### 5.2. Tabel `risk_assessment_templates`

Menyimpan identitas dan versi kuesioner. Pengelolaan/publikasi master dilakukan melalui PB-30 atau seed terkontrol yang disetujui.

| Field | Tipe Data | Wajib | Keterangan |
|---|---|---:|---|
| `id` | UUID | Ya | Primary key. |
| `template_code` | VARCHAR(80) | Ya | Kode stabil untuk keluarga template, misalnya kode internal yang disetujui. |
| `name` | VARCHAR(160) | Ya | Nama kuesioner yang ditampilkan/diadministrasikan. |
| `version` | INTEGER | Ya | Nomor versi positif. |
| `status` | ENUM/VARCHAR(20) | Ya | `DRAFT`, `PUBLISHED`, `ARCHIVED`. Template yang sedang dapat digunakan ditentukan dari status `PUBLISHED` dan periode efektif. |
| `effective_from` | TIMESTAMP | Tidak | Awal berlakunya template. |
| `effective_until` | TIMESTAMP | Tidak | Akhir berlakunya template; null berarti tidak dibatasi tanggal akhir. |
| `published_at` | TIMESTAMP | Tidak | Waktu publikasi. |
| `supersedes_template_id` | UUID | Tidak | FK self-reference ke versi yang digantikan, bila ada. |
| `created_at` | TIMESTAMP | Ya | Waktu pembuatan. |
| `updated_at` | TIMESTAMP | Ya | Waktu pembaruan metadata. |

**Primary Key:** `id`.

**Foreign Key:** `supersedes_template_id` → `risk_assessment_templates.id`.

**Unique Constraint:** `UNIQUE(template_code, version)`.

**Index yang disarankan:** `(status, effective_from, effective_until)` untuk mencari template yang dapat digunakan.

**Aturan:**
- `version` harus bilangan bulat positif.
- Template yang telah `PUBLISHED` tidak boleh mengubah konten pertanyaan/opsi yang sudah digunakan; perubahan konten dilakukan melalui versi baru.
- Hanya template berstatus `PUBLISHED` yang berada dalam periode efektif (jika tanggal efektif dikonfigurasi) yang boleh dipakai untuk attempt baru. Penghentian manual dilakukan dengan mengarsipkan template.
- Tidak boleh ada dua template aktif untuk keluarga kuesioner yang sama pada waktu yang sama kecuali Product Owner secara eksplisit menetapkan lebih dari satu jalur.
- Template `ARCHIVED` tetap dipertahankan selama masih dirujuk oleh attempt historis.

### 5.3. Tabel `risk_assessment_questions`

Menyimpan pertanyaan yang menjadi bagian dari satu versi template.

| Field | Tipe Data | Wajib | Keterangan |
|---|---|---:|---|
| `id` | UUID | Ya | Primary key. |
| `template_id` | UUID | Ya | FK ke `risk_assessment_templates.id`. |
| `question_code` | VARCHAR(80) | Ya | Kode stabil pertanyaan dalam template. |
| `category` | ENUM/VARCHAR(40) | Ya | `INVESTMENT_GOAL`, `INVESTMENT_HORIZON`, `LOSS_TOLERANCE`, `FINANCIAL_CONDITION`, `INVESTMENT_EXPERIENCE`, `INVESTMENT_KNOWLEDGE`. |
| `question_text` | TEXT | Ya | Redaksi pertanyaan. |
| `helper_text` | TEXT | Tidak | Penjelasan tambahan untuk pengguna. |
| `question_type` | ENUM/VARCHAR(30) | Ya | Rancangan awal `SINGLE_CHOICE`. |
| `is_required` | BOOLEAN | Ya | Apakah pertanyaan wajib dijawab. |
| `display_order` | INTEGER | Ya | Urutan pertanyaan pada template. |
| `is_active` | BOOLEAN | Ya | Menandai pertanyaan yang digunakan pada versi terkait. |
| `created_at` | TIMESTAMP | Ya | Waktu pembuatan. |
| `updated_at` | TIMESTAMP | Ya | Waktu pembaruan. |

**Primary Key:** `id`.

**Foreign Key:** `template_id` → `risk_assessment_templates.id`.

**Unique Constraint:** `UNIQUE(template_id, question_code)` dan `UNIQUE(template_id, display_order)`.

**Index yang disarankan:** `(template_id, is_active, display_order)`.

**Aturan:** kategori harus salah satu dari enam aspek pada PRD. Pertanyaan dalam template published tidak diedit in-place. Pertanyaan opsional tetap mempunyai kategori yang jelas.

### 5.4. Tabel `risk_assessment_options`

Menyimpan opsi jawaban untuk setiap pertanyaan.

| Field | Tipe Data | Wajib | Keterangan |
|---|---|---:|---|
| `id` | UUID | Ya | Primary key. |
| `question_id` | UUID | Ya | FK ke `risk_assessment_questions.id`. |
| `option_code` | VARCHAR(80) | Ya | Kode opsi stabil dan dapat dipetakan oleh PB-06. |
| `option_label` | VARCHAR(500) | Ya | Label pilihan yang dibaca pengguna. |
| `helper_text` | TEXT | Tidak | Penjelasan tambahan jika dibutuhkan. |
| `display_order` | INTEGER | Ya | Urutan opsi. |
| `is_active` | BOOLEAN | Ya | Hanya opsi aktif yang dapat dipilih untuk pengisian baru. |
| `created_at` | TIMESTAMP | Ya | Waktu pembuatan. |
| `updated_at` | TIMESTAMP | Ya | Waktu pembaruan. |

**Primary Key:** `id`.

**Foreign Key:** `question_id` → `risk_assessment_questions.id`.

**Unique Constraint:** `UNIQUE(question_id, option_code)` dan `UNIQUE(question_id, display_order)`. Untuk mendukung composite relation, dapat ditambahkan `UNIQUE(id, question_id)`.

**Aturan:**
- Setiap opsi harus milik satu pertanyaan.
- `option_code` merupakan kode data, bukan skor. PB-06 mengelola pemetaan skor secara terpisah.
- Tidak boleh mengubah label/kode opsi yang sudah dipakai oleh attempt submitted pada versi published; buat versi template baru.
- Opsi bebas/tulisan pengguna tidak disimpan pada rancangan awal. Apabila dibutuhkan, keputusan tipe data dan risiko privasi harus direview terlebih dahulu.

### 5.5. Tabel `risk_assessment_attempts`

Menyimpan setiap proses pengisian kuesioner oleh pengguna.

| Field | Tipe Data | Wajib | Keterangan |
|---|---|---:|---|
| `id` | UUID | Ya | Primary key/attempt ID. |
| `user_id` | UUID | Ya | FK ke `users.id`. |
| `template_id` | UUID | Ya | FK ke versi template yang digunakan. |
| `status` | ENUM/VARCHAR(20) | Ya | `IN_PROGRESS`, `SUBMITTED`, `ABANDONED`. |
| `started_at` | TIMESTAMP | Ya | Waktu attempt dimulai. |
| `last_saved_at` | TIMESTAMP | Tidak | Waktu jawaban terakhir berhasil disimpan. |
| `submitted_at` | TIMESTAMP | Tidak | Waktu submit final; wajib untuk status submitted. |
| `created_at` | TIMESTAMP | Ya | Waktu record dibuat. |
| `updated_at` | TIMESTAMP | Ya | Waktu record diperbarui. |

**Primary Key:** `id`.

**Foreign Key:** `user_id` → `users.id`; `template_id` → `risk_assessment_templates.id`.

**Index yang disarankan:** `(user_id, status, updated_at)` dan `(template_id, status)`.

**Aturan:**
- Attempt tidak boleh dibuat tanpa user dan template valid.
- User ID harus diambil dari sesi server PB-03.
- `submitted_at` hanya terisi pada saat transisi sukses ke `SUBMITTED`.
- Status terminal `SUBMITTED` tidak dapat dikembalikan menjadi `IN_PROGRESS`.
- Kebijakan jumlah attempt aktif/retake belum ditetapkan PRD. Secara teknis service harus mencegah draft ganda yang tidak disengaja untuk user dan template sama; aturan final retake diputuskan Product Owner.
- `ABANDONED` hanya digunakan apabila proses pembatalan/retensi attempt ditetapkan. Jangan mengubah draft menjadi abandoned hanya karena pengguna menutup browser.

### 5.6. Tabel `risk_assessment_answers`

Menyimpan satu pilihan jawaban untuk satu pertanyaan pada satu attempt.

| Field | Tipe Data | Wajib | Keterangan |
|---|---|---:|---|
| `id` | UUID | Ya | Primary key. |
| `attempt_id` | UUID | Ya | FK ke `risk_assessment_attempts.id`. |
| `question_id` | UUID | Ya | FK ke `risk_assessment_questions.id`. |
| `selected_option_id` | UUID | Ya | FK ke `risk_assessment_options.id`. |
| `answered_at` | TIMESTAMP | Ya | Waktu jawaban dipilih/disimpan terakhir. |
| `created_at` | TIMESTAMP | Ya | Waktu record dibuat. |
| `updated_at` | TIMESTAMP | Ya | Waktu record diperbarui. |

**Primary Key:** `id`.

**Foreign Key:** `attempt_id` → `risk_assessment_attempts.id`; `question_id` → `risk_assessment_questions.id`; `selected_option_id` → `risk_assessment_options.id`.

**Unique Constraint:** `UNIQUE(attempt_id, question_id)` agar satu pertanyaan hanya mempunyai satu jawaban aktif per attempt. Jika suatu saat pertanyaan menjadi multi-select, constraint dan model jawaban harus ditinjau ulang, bukan diakali dengan menyimpan beberapa row tanpa keputusan.

**Aturan:**
- Opsi yang dipilih harus milik pertanyaan yang sama.
- Pertanyaan harus berasal dari template yang terkait dengan attempt.
- Kesesuaian lintas relasi (attempt-template-question-option) harus diverifikasi server-side dalam transaksi. Bila ORM/database mendukung, tambahkan composite FK untuk memperkuat integritas.
- Jawaban dapat di-update ketika attempt `IN_PROGRESS`.
- Jawaban tidak dapat diubah setelah attempt `SUBMITTED`.
- Jawaban wajib yang kosong direpresentasikan sebagai tidak adanya row answer; jangan menyimpan string kosong sebagai pilihan.

## 6. Relasi Antarentitas

```text
users
  |--< risk_assessment_attempts >--| risk_assessment_templates
                                      |--< risk_assessment_questions
                                              |--< risk_assessment_options

risk_assessment_attempts
  |--< risk_assessment_answers >-- risk_assessment_questions
                                  |
                                  +---------- risk_assessment_options
```

| Relasi | Kardinalitas | Keterangan |
|---|---|---|
| `users` → `risk_assessment_attempts` | One-to-Many | Satu pengguna dapat memiliki riwayat attempt sesuai kebijakan retake. |
| `risk_assessment_templates` → `risk_assessment_questions` | One-to-Many | Satu versi template terdiri dari beberapa pertanyaan. |
| `risk_assessment_questions` → `risk_assessment_options` | One-to-Many | Satu pertanyaan mempunyai beberapa pilihan jawaban. |
| `risk_assessment_templates` → `risk_assessment_attempts` | One-to-Many | Satu versi template dapat dipakai oleh banyak attempt. |
| `risk_assessment_attempts` → `risk_assessment_answers` | One-to-Many | Satu attempt menyimpan jawaban untuk setiap pertanyaan yang dijawab. |
| `risk_assessment_questions` → `risk_assessment_answers` | One-to-Many | Satu pertanyaan dapat dijawab pada banyak attempt. |
| `risk_assessment_options` → `risk_assessment_answers` | One-to-Many | Satu opsi dapat dipilih oleh banyak pengguna/attempt. |
| `risk_assessment_attempts` → PB-06 | Event/reference | PB-06 mengonsumsi attempt submitted dan jawaban berdasarkan versi template. |
| `risk_assessment_attempts` → PB-07 | Event/reference | PB-07 menggunakan data yang dibutuhkan untuk readiness dan hasil profil. |

## 7. Data yang Tidak Boleh Disimpan oleh PB-05

- Kata sandi, password hash, access token, refresh token, session token, cookie, atau secret autentikasi; dikelola PB-02/PB-03.
- OTP atau kredensial verifikasi.
- PIN, password bank/e-wallet, nomor kartu pembayaran, kode keamanan, atau akses akun keuangan.
- Nomor rekening bank, RDN, SID, data KYC, data transaksi, dan portofolio investasi yang bukan kebutuhan kuesioner.
- Nilai saldo/rekening yang sangat rinci apabila kebutuhan dapat dipenuhi dengan kategori/rentang yang telah disetujui.
- Data kesehatan, agama, ras, opini politik, atau data sensitif lain yang tidak relevan dengan tujuan risk profiling produk.
- Jawaban bebas yang tidak diperlukan dan belum melalui persetujuan desain/privasi.
- Skor risiko, kategori profil, status readiness, atau rekomendasi produk; data tersebut merupakan output PB-06/PB-07 atau fitur lain sesuai PRD.
- Isi jawaban mentah dalam application log, analytics event umum, URL, atau error message.

## 8. Business Constraints dan Validasi Data

| ID | Entitas/Field | Constraint |
|---|---|---|
| DT-RPA-01 | `risk_assessment_templates.template_code`, `version` | Kombinasi harus unik; version bilangan bulat positif. |
| DT-RPA-02 | Template status | Hanya template PUBLISHED dan berada dalam periode efektif yang dapat dipakai untuk attempt baru. |
| DT-RPA-03 | Published template | Konten pertanyaan/opsi tidak diedit in-place; revisi menggunakan versi baru. |
| DT-RPA-04 | `risk_assessment_questions.category` | Hanya enam kategori aspek PRD yang diperbolehkan. |
| DT-RPA-05 | `risk_assessment_questions.question_type` | Rancangan awal hanya `SINGLE_CHOICE`; tipe lain perlu persetujuan dan perubahan model. |
| DT-RPA-06 | Question ordering | Urutan pertanyaan unik dalam satu template. |
| DT-RPA-07 | `risk_assessment_options.option_code` | Harus unik per pertanyaan dan stabil setelah dipublikasikan. |
| DT-RPA-08 | Option ordering | Urutan opsi unik dalam satu pertanyaan. |
| DT-RPA-09 | `risk_assessment_attempts.user_id` | Wajib mengacu ke `users.id` dan sesuai user dari sesi server. |
| DT-RPA-10 | `risk_assessment_attempts.template_id` | Wajib menunjuk versi template yang ada; tidak boleh berubah setelah attempt dibuat. |
| DT-RPA-11 | `risk_assessment_attempts.status` | Nilai hanya `IN_PROGRESS`, `SUBMITTED`, atau `ABANDONED`; perubahan mengikuti state machine. |
| DT-RPA-12 | `submitted_at` | Wajib terisi bila status `SUBMITTED`; null untuk draft yang belum dikirim. |
| DT-RPA-13 | `risk_assessment_answers` | `UNIQUE(attempt_id, question_id)` mencegah duplikasi jawaban satu pertanyaan pada attempt. |
| DT-RPA-14 | Selected option | `selected_option_id` harus milik `question_id` yang sama. |
| DT-RPA-15 | Template consistency | Question untuk jawaban harus menjadi bagian dari template yang direferensikan attempt. |
| DT-RPA-16 | Answer editability | Jawaban hanya dapat diubah saat attempt masih `IN_PROGRESS`. |
| DT-RPA-17 | Required questions | Seluruh pertanyaan wajib harus mempunyai jawaban valid sebelum submit. |
| DT-RPA-18 | Submission atomicity | Perubahan status, submitted_at, dan penguncian jawaban harus dilakukan dengan transaksi. |
| DT-RPA-19 | Owner access | Seluruh query attempt/jawaban harus terikat pada user yang terautentikasi. |
| DT-RPA-20 | Sensitive data | Isi jawaban tidak boleh masuk ke log umum; akses dan retensi dibatasi. |
| DT-RPA-21 | Scoring separation | Tabel PB-05 tidak menyimpan score/weight/risk category; pemetaan skor dikelola PB-06. |
| DT-RPA-22 | Readiness separation | Tabel PB-05 tidak menyimpan status `NOT_READY_TO_INVEST`; status readiness ditangani PB-07. |
| DT-RPA-23 | Attempt policy | Retake limit/cooldown/expiration tidak boleh hardcoded sebelum disetujui Product Owner. |
| DT-RPA-24 | Referential integrity | Template, question, option, attempt, dan answer tidak boleh dihapus fisik ketika masih direferensikan oleh riwayat submitted. |

## 9. Sumber Data dan Kepemilikan Data

| Data | Sumber | Pengelola utama |
|---|---|---|
| User ID | `users.id` dari PB-02 melalui sesi PB-03 | PB-02/PB-03; PB-05 menggunakan sebagai owner. |
| Template dan versinya | Master kuesioner yang disiapkan/dipublikasikan | PB-30 untuk UI/admin; seed/configuration terkontrol untuk baseline MVP. |
| Pertanyaan dan kategori | Master kuesioner | PB-30; isi wajib mengikuti enam aspek PRD. |
| Opsi jawaban | Master kuesioner | PB-30; stable code menjadi input referensi PB-06. |
| Attempt | Tindakan pengguna saat mulai mengisi | PB-05. |
| Jawaban | Pilihan pengguna | PB-05. |
| Skor dan kategori risiko | Formula scoring terkontrol | PB-06; bukan master PB-05. |
| Status kesiapan finansial | Aturan readiness | PB-07; bukan master PB-05. |
| Audit event | Aktivitas create/update/submit attempt | PB-05 menghasilkan event; PB-30 menyimpan/mengelola audit. |

## 10. Data Lifecycle, Privacy, dan Security

1. Setiap attempt menyimpan `user_id` dan `template_id` untuk membuktikan pemilik dan versi pertanyaan.
2. Query attempt dan answer harus melakukan ownership check di server; jangan hanya mengandalkan filter pada UI.
3. Data jawaban profil risiko diberi kontrol akses lebih ketat daripada data konten publik karena dapat merefleksikan kondisi dan preferensi finansial seseorang.
4. Pengumpulan data harus dibatasi pada enam aspek yang ditetapkan PRD dan redaksi yang telah direview.
5. Pengguna harus memperoleh informasi tujuan pengumpulan dan penggunaan jawaban sebelum mulai mengisi. Dasar pemrosesan ditetapkan melalui privacy/compliance review; PB-05 tidak menetapkan secara sepihak bahwa checkbox consent tertentu selalu menjadi satu-satunya dasar.
6. Tidak ada transfer jawaban ke APERD/mitra pada PB-05.
7. Retensi, anonimisasi, dan penghapusan mengikuti kebijakan PB-30 serta ketentuan hak subjek data. Jangan menghapus template lama yang dibutuhkan untuk interpretasi histori.
8. Log aplikasi hanya menyimpan event teknis yang diperlukan, seperti attempt ID, jenis event, status, dan waktu; isi jawaban tidak dimasukkan ke log umum.
9. Skor dan kategori hasil tidak boleh ditambahkan ke tabel PB-05; PB-06 memiliki tanggung jawab perhitungan dan penyimpanan output.
10. Jika backup atau export data diperlukan, akses file harus dibatasi dan data harus diperlakukan sebagai data pribadi.

## 11. Asumsi dan Batasan

1. Satu versi template berisi pertanyaan dan opsi jawaban yang immutable setelah published.
2. Struktur awal mendukung satu opsi jawaban per pertanyaan (`SINGLE_CHOICE`). Jika hasil discovery/PO memerlukan multi-select atau free-text, revisi DT dan schema dilakukan sebelum implementasi.
3. Enam nilai kategori menggunakan enum stabil: `INVESTMENT_GOAL`, `INVESTMENT_HORIZON`, `LOSS_TOLERANCE`, `FINANCIAL_CONDITION`, `INVESTMENT_EXPERIENCE`, `INVESTMENT_KNOWLEDGE`.
4. Jumlah pertanyaan, teks final, opsi, urutan final, serta required flag belum ditentukan oleh PRD. Data seed tidak boleh dibuat seolah-olah merupakan ketentuan yang sudah disetujui tanpa review PO.
5. Kode opsi bukan score. PB-06 harus mempunyai mapping scoring berversi yang dapat menunjuk ke `question_code`/`option_code` atau ID versi yang tepat.
6. Retake/cooldown, masa berlaku draft, dan penghapusan attempt belum ditentukan; tidak dibuat aturan hardcoded dalam schema.
7. Template versi lama dipertahankan sekurang-kurangnya selama ada attempt yang merujuknya dan sesuai kebijakan retensi.
8. Rancangan tidak menambahkan tabel result/scoring/readiness. Tabel tersebut diputuskan pada DT-06/DT-07 sesuai lingkup masing-masing PB.
9. Field admin/publisher identity menunggu keselarasan dengan model RBAC pada PB-30. Audit event terpusat tetap menjadi sumber pencatatan aktor admin.
10. Tipe `TIMESTAMP`, `UUID`, dan `ENUM` dapat disesuaikan dengan database provider/Prisma yang dipilih tanpa mengubah makna, constraint, dan relasi.

## 12. Dampak terhadap Database Terpusat

- **Menggunakan kembali `users` PB-02:** FK `risk_assessment_attempts.user_id` menunjuk `users.id`; tidak membuat user/profile baru.
- **Menggunakan sesi PB-03:** autentikasi dijalankan oleh middleware/service PB-03; tidak menyimpan token/sesi di tabel asesmen.
- **Menambahkan `risk_assessment_templates`:** menyimpan identitas dan versi master kuesioner.
- **Menambahkan `risk_assessment_questions`:** menyimpan pertanyaan dengan enam kategori yang ditetapkan PRD.
- **Menambahkan `risk_assessment_options`:** menyimpan pilihan terstruktur dengan `option_code` stabil; tidak memuat skor.
- **Menambahkan `risk_assessment_attempts`:** menyimpan status draft/submitted/abandoned dan owner.
- **Menambahkan `risk_assessment_answers`:** menyimpan satu pilihan per pertanyaan pada attempt.
- **Tidak mengubah `users` PB-02 atau `user_sessions` PB-03** untuk menampung jawaban atau hasil risiko.
- **Tidak menambahkan score/category/readiness fields** pada PB-05; PB-06 dan PB-07 mendefinisikan struktur outputnya.
- Seluruh model harus dinormalisasi pada satu `db/schema.prisma`; jangan membuat schema Prisma terpisah per fitur.
- Sebelum migrasi, Vibe Coder harus membaca DT-02, DT-03, DT-04, dan DT-05 bersama PRD agar foreign key, ownership, dan boundary antarf fitur konsisten.
- Migrasi perlu mencakup index untuk query attempt per user, template berstatus `PUBLISHED` dalam periode efektif, dan answer per attempt; foreign key/unique constraint diuji pada data dummy dan data existing.
- Seed master template hanya menggunakan pertanyaan dan opsi yang telah direview/diotorisasi PO/ahli terkait. Seed tidak boleh menambahkan bobot atau skor yang menjadi tanggung jawab PB-06.

## 13. Referensi dan Traceability

- PRD: `product/_general/prd.md` — 5.3, 6, 6.1, 7.2, 8.1, 8.2, 8.4, 8.6.
- PB-02 DT: `dt2-userregistration.md` — sumber entitas `users`.
- PB-03 DT: `dt3-user-login-logout-session-management.md` — sesi autentikasi.
- PB-04 DT: `dt4-user-account-management.md` — pemisahan data profil akun dan profiling.
- PB-05 US: `us5-risk-profiling-assessment.md`.
- PB-05 UF: `uf5-risk-profiling-assessment.md`.
- PB-06: Risk Scoring & Classification — konsumsi attempt submitted, mapping score, formula, dan kategori.
- PB-07: Financial Readiness & Profile Result — status readiness dan result presentation.
- PB-30: template administration, RBAC, privacy, audit, dan retention.
- Vibe Coding Lanjutan Bagian 2: schema-first dan satu `db/schema.prisma` terpusat untuk semua fitur.

## 14. Catatan untuk Role Terkait

- **System Analyst:** memastikan enam aspek PRD terakomodasi; menjaga pemisahan PB-05/PB-06/PB-07; memperoleh keputusan PO atas wording, option, required flag, retake, dan privacy notice.
- **Vibe Coder:** menormalkan seluruh entitas di satu schema Prisma; menerapkan foreign key, unique constraint, ownership checks, immutable published template, dan transaction saat submit.
- **QA:** menguji version pinning, saved draft, duplicate answers, option/question mismatch, invalid attempt owner, incomplete submit, double submit, concurrency, session timeout, dan rollback.
- **UI/UX Designer:** memastikan informasi privasi, progres, draft-saved status, jawaban belum lengkap, dan konfirmasi submit mudah dipahami serta responsif.
- **Admin/Compliance:** menetapkan master questionnaire, wording/answer option, approval/publish state, dasar pemrosesan, retensi dan kewenangan akses.

---
