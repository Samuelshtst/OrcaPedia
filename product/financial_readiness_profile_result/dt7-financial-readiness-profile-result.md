# DT-07: Database Requirement — Financial Readiness & Profile Result

## 1. Identitas Dokumentasi

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-07 |
| ID Product Backlog | PB-07 |
| Nama fitur | Financial Readiness & Profile Result |
| Keputusan kebutuhan database | **Perlu** |
| Tipe kebutuhan | Versioned financial readiness rules, criteria-to-answer mapping, readiness result, versioned educational asset allocation sets, and allocation components |
| Pemilik kebutuhan fitur | PB-07 |
| Configuration / approval owner | PB-30 bersama Product Owner/domain reviewer dan pihak compliance yang ditunjuk |
| Input utama | `risk_assessment_attempts`, `risk_assessment_answers`, `risk_assessment_questions`, `risk_assessment_options` dari PB-05; `risk_assessment_results` dari PB-06 |
| Output utama | Readiness result, risk category presentation reference, allocation illustration reference, dan guidance/content codes |
| Referensi utama | PRD bagian 3.1, 5.1, 5.3, 6, 6.1, 7.2, 8.1, 8.2, 8.4, 8.6; Master Product Backlog PB-07; DT-05; DT-06; panduan schema-first |

## 2. Tujuan Dokumentasi

Menentukan struktur data yang diperlukan untuk mengevaluasi kesiapan finansial secara terpisah dari scoring kategori risiko, menyimpan hasil readiness yang dapat ditelusuri, serta menyediakan konfigurasi ilustrasi alokasi aset edukatif berdasarkan kategori risiko PB-06.

PB-07 harus menggunakan data attempt dan jawaban PB-05 yang sudah submitted, mengonsumsi hasil risiko PB-06, menerapkan readiness ruleset tersendiri, dan menyimpan relasi versi konfigurasi yang digunakan. Struktur juga harus memungkinkan PB-08 mengonsumsi output tanpa menghitung ulang readiness.

PRD belum menetapkan kriteria readiness definitif, metode agregasi, status positif, kategori komponen aset, atau persentase ilustrasi. DT ini menyediakan struktur untuk konfigurasi yang kelak disetujui; dokumen ini **tidak menetapkan nilai readiness maupun alokasi aset final**.

## 3. Keputusan Kebutuhan Database

**Keputusan: PERLU.**

PB-07 memerlukan penyimpanan persisten karena status readiness merupakan hasil evaluasi personal, harus dapat ditelusuri ke jawaban serta versi ruleset, dan perlu dipakai kembali pada halaman hasil serta PB-08. Ilustrasi aset juga membutuhkan konfigurasi berversi agar nilai yang pernah ditampilkan tetap dapat ditelusuri walaupun metodologi atau kontennya diperbarui.

PB-07 **menggunakan kembali** entitas PB-02, PB-05, dan PB-06. PB-07 tidak membuat ulang tabel user, session, template kuesioner, attempt, jawaban, atau hasil scoring. PB-07 menambah tabel khusus readiness dan allocation illustration.

### 3.1. Entitas yang Dibutuhkan

| No. | Entitas | Keputusan | Tujuan |
|---:|---|---|---|
| 1 | `users` | Menggunakan kembali PB-02 | Referensi pemilik hasil dan admin/approver sesuai RBAC. |
| 2 | `user_sessions` | Menggunakan kembali PB-03 | Autentikasi ditangani session service; tidak menyimpan sesi baru. |
| 3 | `risk_assessment_templates` | Menggunakan kembali PB-05 | Mengikat readiness ruleset ke versi kuesioner tertentu. |
| 4 | `risk_assessment_questions` | Menggunakan kembali PB-05 | Sumber pertanyaan dan kategori `FINANCIAL_CONDITION`. |
| 5 | `risk_assessment_options` | Menggunakan kembali PB-05 | Sumber opsi jawaban yang dapat dipetakan ke kriteria readiness. |
| 6 | `risk_assessment_attempts` | Menggunakan kembali PB-05 | Sumber attempt, user, template, status, dan `submitted_at`. |
| 7 | `risk_assessment_answers` | Menggunakan kembali PB-05 | Sumber jawaban kondisi finansial yang sudah disubmit. |
| 8 | `risk_assessment_results` | Menggunakan kembali PB-06 | Sumber kategori risiko dan relasi hasil scoring. |
| 9 | `financial_readiness_rule_sets` | **Entitas baru PB-07** | Menyimpan versi, metode, masa berlaku, status, dan approval ruleset readiness. |
| 10 | `financial_readiness_criteria` | **Entitas baru PB-07** | Menyimpan kriteria evaluasi readiness per pertanyaan dalam suatu ruleset. |
| 11 | `financial_readiness_criterion_options` | **Entitas baru PB-07** | Memetakan opsi jawaban PB-05 ke kriteria readiness. |
| 12 | `financial_readiness_results` | **Entitas baru PB-07** | Menyimpan status readiness, referensi attempt/result PB-06, ruleset, alasan, dan waktu evaluasi. |
| 13 | `asset_allocation_illustration_sets` | **Entitas baru PB-07** | Menyimpan versi ilustrasi alokasi edukatif per kategori risiko. |
| 14 | `asset_allocation_illustration_components` | **Entitas baru PB-07** | Menyimpan komponen aset, persentase ilustratif, urutan, dan penjelasan. |

### 3.2. Batasan Penting

- PB-07 tidak menambahkan kolom `risk_category` ke tabel `users`; kategori berasal dari `risk_assessment_results` PB-06.
- Status readiness bukan kategori risiko dan tidak boleh menjadi enum tambahan pada field `risk_category`.
- PB-07 tidak membaca skor untuk menyimpulkan readiness. Kesiapan finansial memiliki ruleset, mapping, dan hasil sendiri.
- PB-07 tidak mengubah jawaban PB-05 yang sudah submitted ataupun result PB-06.
- PB-07 tidak menyimpan ulang seluruh jawaban mentah dalam result. Result menyimpan reason code dan referensi yang dibutuhkan saja.
- Ruleset readiness dan allocation illustration set yang telah `PUBLISHED` bersifat immutable. Perubahan dilakukan dengan versi baru.
- Hasil lama harus tetap mengacu pada versi readiness ruleset dan allocation set yang digunakan saat dibuat.
- Nilai ambang readiness dan persentase alokasi tidak boleh diisi dengan asumsi. Nilai final baru boleh dipublikasikan setelah persetujuan yang diwajibkan.
- Jika jawaban/kriteria/configuration tidak lengkap, proses tidak boleh menghasilkan status default `READY` atau `NOT_READY`.
- PB-07 tidak membuat tabel untuk halaman profil semata; halaman dapat dibentuk dari join hasil PB-06, readiness result, konten terkelola, serta allocation set.

## 4. Data yang Dibutuhkan Fitur

### 4.1. Data Identitas dan Ownership yang Digunakan Kembali

| Data | Entitas sumber | Field kunci | Pemakaian |
|---|---|---|---|
| User ID | `users` / relasi attempt PB-05 | `id` | Ownership dan kontrol akses. |
| Session identity | `user_sessions` / token session PB-03 | session principal | Validasi permintaan; secret session tidak disalin ke result. |
| Attempt ID | `risk_assessment_attempts` | `id` | Mengikat seluruh hasil pada satu asesmen. |
| Attempt owner | `risk_assessment_attempts` | `user_id` | Memastikan hasil PB-06 dan request milik user yang sama. |
| Template ID | `risk_assessment_attempts` | `template_id` | Memilih ruleset readiness yang sesuai. |
| Submitted timestamp | `risk_assessment_attempts` | `submitted_at` | Menentukan ruleset yang berlaku pada saat submit, bukan saat worker mulai. |

### 4.2. Data Input Readiness dari PB-05

| Data | Entitas sumber | Field kunci | Penggunaan |
|---|---|---|---|
| Question category | `risk_assessment_questions` | `category` | Dasar input awal adalah `FINANCIAL_CONDITION`; perlu persetujuan domain mengenai pertanyaan spesifik. |
| Question ID | `risk_assessment_questions` | `id`, `template_id` | Mengikat kriteria dengan pertanyaan dari template yang sama. |
| Selected option | `risk_assessment_answers` | `selected_option_id` | Nilai jawaban yang dievaluasi; diambil dari database. |
| Option metadata | `risk_assessment_options` | `id`, `question_id`, `option_code` | Memvalidasi bahwa opsi benar milik pertanyaan yang dijawab. |
| Answer timestamp | `risk_assessment_answers` | `answered_at` | Traceability; bukan otomatis menjadi input logika readiness. |

PB-05 saat ini merancang tipe pertanyaan `SINGLE_CHOICE`. Oleh sebab itu, mapping criteria awal mengacu ke ID/code opsi yang dipilih. Apabila tipe pertanyaan atau cara mengumpulkan data finansial berubah, struktur/kriteria harus ditinjau ulang dan tidak boleh mengasumsikan ada saldo rekening, nomor rekening, gaji, atau data keuangan rinci yang tidak terdapat pada PB-05.

### 4.3. Data Risk Result dari PB-06

| Data | Entitas sumber | Field kunci | Penggunaan |
|---|---|---|---|
| Risk result ID | `risk_assessment_results` | `id` | Relasi dengan result PB-07. |
| Attempt ID | `risk_assessment_results` | `attempt_id` | Memastikan result PB-06 berasal dari attempt yang sama. |
| Risk category | `risk_assessment_results` | `risk_category` | Menentukan penjelasan profil dan allocation illustration set. |
| Total score | `risk_assessment_results` | `total_score` | Tetap data PB-06; tidak dipakai sebagai nilai readiness. |
| Ruleset/algorithm reference | `risk_assessment_results` | `rule_set_id`, versi algoritma | Traceability risk result, tidak direplikasi ke readiness result kecuali referensi result cukup. |

### 4.4. Data Konfigurasi Readiness

| Data | Entitas | Penggunaan |
|---|---|---|
| Ruleset code/version | `financial_readiness_rule_sets` | Identitas unik dan historis metode readiness. |
| Template reference | `financial_readiness_rule_sets.template_id` | Mengikat ruleset pada versi kuesioner PB-05. |
| Evaluation/aggregation method | `evaluation_method_code`, `aggregation_method_code` | Memilih implementasi yang disetujui; bukan executable formula bebas dari client. |
| Criteria-to-question mapping | `financial_readiness_criteria` | Menentukan pertanyaan yang dinilai dan jenis evaluasinya. |
| Criteria-to-option mapping | `financial_readiness_criterion_options` | Menentukan opsi PB-05 yang cocok dengan kriteria tertentu. |
| Outcome code | `financial_readiness_criteria.outcome_code` | Hasil evaluasi kriteria; makna outcome harus ditetapkan oleh metodologi yang disetujui. |
| Publication/approval/effective period | `financial_readiness_rule_sets` | Menentukan eligibility ruleset pada timestamp submit. |

### 4.5. Data Hasil dan Ilustrasi Alokasi

| Data | Entitas | Penggunaan |
|---|---|---|
| Readiness status | `financial_readiness_results.readiness_status` | Status hasil final yang terpisah dari risk category. |
| Reason codes | `financial_readiness_results.reason_codes` | Kode alasan aman untuk penjelasan edukatif; bukan salinan jawaban mentah. |
| Allocation set reference | `financial_readiness_results.allocation_illustration_set_id` | Snapshot versi ilustrasi yang digunakan. |
| Risk category | `asset_allocation_illustration_sets.risk_category` | Memastikan ilustrasi sesuai kategori PB-06. |
| Component label/code | `asset_allocation_illustration_components` | Nama kelas/komponen ilustratif yang tampil pada grafik/tabel. |
| Allocation percentage | `asset_allocation_illustration_components.allocation_percentage` | Persentase edukatif yang disetujui; belum ditentukan PRD. |
| Description/disclaimer code | Content/configuration PB-07/PB-30 | Teks edukatif serta disclaimer yang disetujui. |

## 5. Entitas/Tabel Database

Semua tabel baru PB-07 dimasukkan ke satu schema database terpusat (`db/schema.prisma` atau schema utama yang dipilih tim). Nama tipe data bersifat netral dan disesuaikan dengan database/ORM final.

### 5.1. Tabel `users` — Menggunakan Kembali PB-02

PB-07 tidak membuat ulang tabel pengguna. Referensi pemilik hasil dapat ditautkan ke `users.id` melalui relasi attempt atau foreign key terkontrol pada result.

Field existing yang relevan:

| Field | Tipe existing | Pemakaian |
|---|---|---|
| `id` | UUID | User owner. |
| `account_status` | ENUM/VARCHAR | Validasi akun sesuai policy layanan. |

PB-07 tidak menyalin nama, email, nomor telepon, password hash, atau OTP ke tabel readiness result.

### 5.2. Tabel `risk_assessment_attempts` — Menggunakan Kembali PB-05

Field PB-05 yang dibaca:

| Field | Tipe existing | Wajib | Pemakaian PB-07 |
|---|---|---:|---|
| `id` | UUID | Ya | Attempt sumber. |
| `user_id` | UUID | Ya | Ownership hasil. |
| `template_id` | UUID | Ya | Pemilihan readiness ruleset. |
| `status` | ENUM/VARCHAR(20) | Ya | Wajib `SUBMITTED`. |
| `submitted_at` | TIMESTAMP | Wajib jika submitted | Menentukan periode efektif ruleset. |

PB-07 tidak mengubah status atau timestamp attempt. Attempt submitted immutable mengikuti PB-05.

### 5.3. Tabel `risk_assessment_answers`, `risk_assessment_questions`, dan `risk_assessment_options` — Menggunakan Kembali PB-05

PB-07 membaca data jawaban dan definisi pertanyaan/opsi. Field relevan:

| Entitas | Field | Tipe existing | Penggunaan |
|---|---|---|---|
| `risk_assessment_answers` | `attempt_id` | UUID | Filter jawaban dari attempt terkait. |
| `risk_assessment_answers` | `question_id` | UUID | Memetakan jawaban ke kriteria readiness. |
| `risk_assessment_answers` | `selected_option_id` | UUID | Opsi terpilih yang dievaluasi. |
| `risk_assessment_questions` | `id`, `template_id` | UUID | Validasi pertanyaan dan template. |
| `risk_assessment_questions` | `category` | ENUM/VARCHAR | Memastikan pertanyaan berada dalam kategori yang disetujui, awalnya `FINANCIAL_CONDITION`. |
| `risk_assessment_options` | `id`, `question_id`, `option_code` | UUID/VARCHAR | Validasi opsi milik pertanyaan. |

PB-07 tidak menyimpan salinan jawaban raw. Kriteria dapat merujuk ke question ID dan option ID/code, disertai composite constraint bila didukung database agar opsi dari pertanyaan lain tidak dapat terhubung.

### 5.4. Tabel `risk_assessment_results` — Menggunakan Kembali PB-06

PB-07 menggunakan result PB-06 sebagai sumber kategori. Field relevan:

| Field | Tipe existing | Penggunaan |
|---|---|---|
| `id` | UUID | FK dari readiness result. |
| `attempt_id` | UUID | Memastikan berasal dari attempt yang sama. |
| `risk_category` | ENUM/VARCHAR | Salah satu `CONSERVATIVE`, `MODERATE`, `AGGRESSIVE`. |
| `total_score` | DECIMAL | Hanya untuk presentasi/traceability bila disetujui; tidak menjadi input readiness. |
| `rule_set_id` | UUID | Referensi scoring PB-06. |
| `calculated_at` | TIMESTAMP | Metadata waktu scoring. |

PB-07 tidak menambah kolom readiness ke tabel PB-06 karena kepemilikan dan versioning hasil readiness berada di PB-07.

### 5.5. Tabel `financial_readiness_rule_sets`

Menyimpan versi metodologi evaluasi kesiapan finansial. Ruleset mengikat template PB-05 tertentu dan menentukan metode evaluasi serta agregasi kriteria.

| Field | Tipe Data | Wajib | Keterangan |
|---|---|---:|---|
| `id` | UUID | Ya | Primary key. |
| `template_id` | UUID | Ya | FK ke `risk_assessment_templates.id`; hanya untuk template terkait. |
| `rule_set_code` | VARCHAR(80) | Ya | Kode keluarga ruleset yang stabil. |
| `version` | INTEGER | Ya | Versi positif; perubahan material menghasilkan versi baru. |
| `evaluation_method_code` | VARCHAR(80) | Draft: tidak; Published: ya | Kode evaluator yang dikenal backend. |
| `aggregation_method_code` | VARCHAR(80) | Draft: tidak; Published: ya | Kode metode agregasi kriteria yang telah disetujui. |
| `ready_status_code` | VARCHAR(40) | Published: ya | Kode status positif sesuai keputusan PO/domain reviewer; label final belum ditentukan PRD. |
| `not_ready_status_code` | VARCHAR(40) | Published: ya | Kode status Belum Siap Berinvestasi. |
| `status` | ENUM/VARCHAR(20) | Ya | `DRAFT`, `UNDER_REVIEW`, `PUBLISHED`, `ARCHIVED`. |
| `effective_from` | TIMESTAMP | Published: ya | Awal periode berlaku. |
| `effective_until` | TIMESTAMP | Tidak | Akhir periode efektif. |
| `published_at` | TIMESTAMP | Published: ya | Timestamp publikasi. |
| `archived_at` | TIMESTAMP | Tidak | Timestamp arsip; menjaga histori. |
| `approved_by_user_id` | UUID | Published: ya | FK ke user admin/approver sesuai RBAC final. |
| `approved_at` | TIMESTAMP | Published: ya | Timestamp persetujuan. |
| `change_note` | TEXT | Disarankan | Alasan perubahan dan referensi keputusan/metodologi. |
| `created_at` | TIMESTAMP | Ya | Waktu pembuatan. |
| `updated_at` | TIMESTAMP | Ya | Waktu perubahan selama draft/review. |

**Primary Key:** `id`.

**Foreign Key:** `template_id` → `risk_assessment_templates.id`; `approved_by_user_id` → `users.id` apabila approver memakai user yang sama.

**Unique Constraint:** `UNIQUE(template_id, rule_set_code, version)`.

**Index yang disarankan:** `(template_id, status, effective_from, effective_until)`.

**Business constraints:**

- `version` harus integer positif.
- Status `PUBLISHED` wajib mempunyai metode evaluasi/agregasi, kode status final, masa efektif, approver, approval timestamp, dan published timestamp.
- `effective_until` harus lebih besar dari `effective_from` bila diisi.
- Untuk satu template dan waktu submit harus ditemukan tepat satu ruleset readiness yang eligible.
- Ruleset yang `PUBLISHED` tidak boleh diubah in-place; revisi harus membuat versi baru.
- Ruleset archived dapat tetap menjadi referensi historis untuk attempt yang submitted ketika ruleset tersebut masih berlaku dan telah dipublikasikan/disetujui.
- `ready_status_code` tidak boleh sama dengan kode `not_ready_status_code` dan tidak boleh menggunakan kode kategori risiko PB-06.
- Kode metode hanya boleh merujuk evaluator yang diimplementasikan dan di-whitelist di backend; jangan mengeksekusi string formula bebas atau script dari database.

### 5.6. Tabel `financial_readiness_criteria`

Menyimpan kriteria yang menjadi bagian dari ruleset readiness. Kriteria merujuk pada pertanyaan PB-05 yang telah disetujui untuk evaluasi readiness.

| Field | Tipe Data | Wajib | Keterangan |
|---|---|---:|---|
| `id` | UUID | Ya | Primary key. |
| `rule_set_id` | UUID | Ya | FK ke `financial_readiness_rule_sets.id`. |
| `question_id` | UUID | Ya | FK ke `risk_assessment_questions.id`. |
| `criterion_code` | VARCHAR(80) | Ya | Kode stabil kriteria dalam ruleset. |
| `evaluation_operator` | ENUM/VARCHAR(40) | Ya | Operator dari daftar yang didukung engine, mis. `OPTION_MATCH` atau `ANSWER_PRESENT`; operator final perlu mengikuti metodologi. |
| `outcome_code` | ENUM/VARCHAR(40) | Ya | Keluaran kriteria yang ditetapkan metodologi, mis. `BLOCKS_READINESS`, `SUPPORTS_READINESS`, `INFORMATIONAL`; semantik harus disetujui. |
| `priority_order` | INTEGER | Tidak | Urutan evaluasi bila aggregation method memerlukannya. |
| `is_required` | BOOLEAN | Ya | Menandai kriteria wajib untuk ruleset lengkap. |
| `created_at` | TIMESTAMP | Ya | Waktu record dibuat. |
| `updated_at` | TIMESTAMP | Ya | Waktu perubahan selama draft/review. |

**Primary Key:** `id`.

**Foreign Key:** `rule_set_id` → `financial_readiness_rule_sets.id`; `question_id` → `risk_assessment_questions.id`.

**Unique Constraint:** `UNIQUE(rule_set_id, criterion_code)` dan `UNIQUE(rule_set_id, question_id, criterion_code)`.

**Index yang disarankan:** `(rule_set_id, question_id)`.

**Business constraints:**

- Pertanyaan harus berasal dari template yang sama dengan ruleset.
- Dasar input awal adalah pertanyaan kategori `FINANCIAL_CONDITION`, tetapi pertanyaan spesifik wajib ditetapkan oleh domain reviewer.
- PB-07 tidak boleh mengasumsikan pertanyaan yang tidak terdapat pada template PB-05.
- `evaluation_operator` dan `outcome_code` harus ada dalam daftar yang didukung backend.
- Jika operator memerlukan opsi jawaban, criteria harus mempunyai mapping option yang valid.
- Ruleset published harus memiliki seluruh criteria yang ditetapkan oleh readiness specification.
- Perubahan kriteria setelah publish harus dilakukan melalui ruleset versi baru.

### 5.7. Tabel `financial_readiness_criterion_options`

Menghubungkan kriteria readiness dengan opsi jawaban dari PB-05. Satu kriteria dapat mencocokkan satu atau beberapa opsi, sesuai operator dan metodologi yang telah disetujui.

| Field | Tipe Data | Wajib | Keterangan |
|---|---|---:|---|
| `id` | UUID | Ya | Primary key. |
| `criterion_id` | UUID | Ya | FK ke `financial_readiness_criteria.id`. |
| `option_id` | UUID | Ya | FK ke `risk_assessment_options.id`. |
| `created_at` | TIMESTAMP | Ya | Waktu mapping dibuat. |

**Primary Key:** `id`.

**Foreign Key:** `criterion_id` → `financial_readiness_criteria.id`; `option_id` → `risk_assessment_options.id`.

**Unique Constraint:** `UNIQUE(criterion_id, option_id)`.

**Index yang disarankan:** `(criterion_id)` dan `(option_id)`.

**Business constraints:**

- Opsi harus milik pertanyaan yang sama dengan pertanyaan yang dirujuk oleh criteria.
- Kombinasi criterion-option tidak boleh duplikat.
- Untuk operator `OPTION_MATCH`, sekurang-kurangnya satu mapping option diperlukan.
- Untuk operator `ANSWER_PRESENT`, option mapping tidak digunakan kecuali metodologi secara eksplisit mensyaratkannya.
- Mapping harus berasal dari versi template yang dirujuk ruleset.
- Opsi tidak dapat diubah/dihapus jika telah direferensikan oleh hasil historis; perubahan dilakukan dengan versi template/ruleset baru.

### 5.8. Tabel `financial_readiness_results`

Menyimpan output evaluasi readiness untuk satu attempt dan versi ruleset tertentu. Result hanya dibuat setelah input, aturan, serta relasi PB-06 lolos validasi.

| Field | Tipe Data | Wajib | Keterangan |
|---|---|---:|---|
| `id` | UUID | Ya | Primary key dan result identifier. |
| `user_id` | UUID | Ya | FK ke `users.id`; untuk query ownership yang efisien. Harus cocok dengan user pada attempt. |
| `attempt_id` | UUID | Ya | FK ke `risk_assessment_attempts.id`. |
| `risk_assessment_result_id` | UUID | Ya | FK ke `risk_assessment_results.id`; sumber kategori risiko. |
| `rule_set_id` | UUID | Ya | FK ke `financial_readiness_rule_sets.id`. |
| `readiness_status` | ENUM/VARCHAR(40) | Ya | Status final dari kode readiness ruleset; bukan kategori risiko. |
| `reason_codes` | JSON/JSONB | Tidak | Kumpulan kode alasan yang aman untuk penjelasan; tidak berisi jawaban mentah. |
| `allocation_illustration_set_id` | UUID | Tidak | FK ke allocation set yang digunakan saat presentasi; null bila set belum ditetapkan dan result disimpan tanpa final presentation sesuai policy. |
| `evaluated_at` | TIMESTAMP | Ya | Waktu evaluasi selesai. |
| `created_at` | TIMESTAMP | Ya | Waktu record dibuat. |
| `updated_at` | TIMESTAMP | Ya | Waktu perubahan metadata yang diizinkan; hasil final sebaiknya immutable. |

**Primary Key:** `id`.

**Foreign Key:** `user_id` → `users.id`; `attempt_id` → `risk_assessment_attempts.id`; `risk_assessment_result_id` → `risk_assessment_results.id`; `rule_set_id` → `financial_readiness_rule_sets.id`; `allocation_illustration_set_id` → `asset_allocation_illustration_sets.id`.

**Unique Constraint:** `UNIQUE(attempt_id, rule_set_id)` untuk idempotensi; `UNIQUE(risk_assessment_result_id, rule_set_id)` dapat ditambahkan bila kontrak sistem memastikan satu risk result berasal dari satu attempt unik.

**Index yang disarankan:** `(user_id, evaluated_at DESC)`, `(attempt_id)`, `(rule_set_id, evaluated_at)`.

**Business constraints:**

- `user_id` harus sama dengan `risk_assessment_attempts.user_id`.
- `attempt_id` dan `risk_assessment_result_id` harus mengacu pada attempt yang sama.
- Result hanya dibuat untuk attempt `SUBMITTED` dengan risk result PB-06 valid.
- `readiness_status` harus salah satu kode final yang didefinisikan pada ruleset.
- Status tidak boleh menggunakan enum `CONSERVATIVE`, `MODERATE`, atau `AGGRESSIVE`.
- `reason_codes` hanya kode/keterangan terstruktur yang telah disetujui, bukan dump jawaban finansial.
- Result untuk attempt-ruleset yang sama hanya satu; retry tidak boleh menggandakan hasil.
- Result historis tidak diubah oleh publikasi ruleset baru. Koreksi harus menghasilkan proses/record baru dengan audit trail dan policy yang disetujui.

### 5.9. Tabel `asset_allocation_illustration_sets`

Menyimpan versi konfigurasi ilustrasi alokasi aset untuk setiap kategori risiko. Setiap set merupakan konten edukatif dan bukan instruksi membeli produk.

| Field | Tipe Data | Wajib | Keterangan |
|---|---|---:|---|
| `id` | UUID | Ya | Primary key. |
| `allocation_set_code` | VARCHAR(80) | Ya | Kode keluarga konfigurasi. |
| `version` | INTEGER | Ya | Versi positif. |
| `risk_category` | ENUM/VARCHAR(30) | Ya | `CONSERVATIVE`, `MODERATE`, atau `AGGRESSIVE`. |
| `title` | VARCHAR(200) | Ya | Judul ilustrasi yang telah disetujui. |
| `description` | TEXT | Tidak | Penjelasan umum ilustrasi. |
| `allocation_model_code` | VARCHAR(80) | Ya | Model komposisi yang didukung (mis. fixed percentages); kode harus dikenali backend. |
| `status` | ENUM/VARCHAR(20) | Ya | `DRAFT`, `UNDER_REVIEW`, `PUBLISHED`, `ARCHIVED`. |
| `effective_from` | TIMESTAMP | Published: ya | Awal berlaku. |
| `effective_until` | TIMESTAMP | Tidak | Akhir periode berlaku. |
| `published_at` | TIMESTAMP | Published: ya | Timestamp publikasi. |
| `archived_at` | TIMESTAMP | Tidak | Timestamp arsip. |
| `approved_by_user_id` | UUID | Published: ya | FK approver sesuai RBAC. |
| `approved_at` | TIMESTAMP | Published: ya | Waktu approval. |
| `disclaimer_content_code` | VARCHAR(100) | Published: ya | Kode disclaimer yang wajib ditampilkan. |
| `change_note` | TEXT | Disarankan | Alasan perubahan dan referensi keputusan. |
| `created_at` | TIMESTAMP | Ya | Waktu pembuatan. |
| `updated_at` | TIMESTAMP | Ya | Waktu perubahan sebelum publish. |

**Primary Key:** `id`.

**Foreign Key:** `approved_by_user_id` → `users.id` bila menggunakan entitas admin yang sama.

**Unique Constraint:** `UNIQUE(allocation_set_code, version, risk_category)`.

**Index yang disarankan:** `(risk_category, status, effective_from, effective_until)`.

**Business constraints:**

- `risk_category` hanya tiga kategori PRD dan harus sama dengan kategori yang diminta result PB-06.
- Set published harus mempunyai approval, masa berlaku, konten disclaimer, dan sekurang-kurangnya komponen yang valid.
- Satu kategori dan waktu efektif harus menunjuk tepat satu allocation set published, kecuali domain policy secara eksplisit mengatur jalur lain.
- Set published bersifat immutable; perubahan persentase/label membuat versi baru.
- Set tidak boleh menyimpan rekomendasi produk tertentu atau deep link transaksi.
- Set yang diarsipkan tetap dipertahankan selama direferensikan hasil historis.

### 5.10. Tabel `asset_allocation_illustration_components`

Menyimpan rincian komponen alokasi dalam satu allocation illustration set.

| Field | Tipe Data | Wajib | Keterangan |
|---|---|---:|---|
| `id` | UUID | Ya | Primary key. |
| `illustration_set_id` | UUID | Ya | FK ke `asset_allocation_illustration_sets.id`. |
| `component_code` | VARCHAR(80) | Ya | Kode komponen yang stabil. |
| `display_label` | VARCHAR(200) | Ya | Label kelas aset/komponen edukatif. |
| `allocation_percentage` | DECIMAL(5,2) | Published: ya | Persentase ilustratif; angka final belum ditentukan PRD. |
| `description` | TEXT | Tidak | Deskripsi edukatif komponen. |
| `display_order` | INTEGER | Ya | Urutan komponen saat ditampilkan. |
| `created_at` | TIMESTAMP | Ya | Waktu dibuat. |
| `updated_at` | TIMESTAMP | Ya | Waktu diperbarui selama draft. |

**Primary Key:** `id`.

**Foreign Key:** `illustration_set_id` → `asset_allocation_illustration_sets.id`.

**Unique Constraint:** `UNIQUE(illustration_set_id, component_code)` dan `UNIQUE(illustration_set_id, display_order)`.

**Index yang disarankan:** `(illustration_set_id, display_order)`.

**Business constraints:**

- Persentase berada pada rentang yang valid sesuai allocation model.
- Untuk model fixed percentage dengan total 100%, jumlah semua komponen harus sama dengan 100% setelah aturan rounding yang disetujui diterapkan.
- Validasi agregat dilakukan pada proses publish/transaction karena constraint row-level biasa tidak memadai untuk `SUM` antarbaris.
- Komponen set published tidak boleh diedit in-place.
- Kode/label komponen tidak boleh mengandung klaim jaminan hasil atau instruksi transaksi.

## 6. Relasi Antarentitas

```text
users
  |--< risk_assessment_attempts (PB-05)
          |-- risk_assessment_templates
          |     |--< risk_assessment_questions
          |             |--< risk_assessment_options
          |--< risk_assessment_answers >-- risk_assessment_questions
          |                               |-- risk_assessment_options
          |
          |-- risk_assessment_results (PB-06)
                  |-- risk_scoring_rule_sets (PB-06)

risk_assessment_templates
  |--< financial_readiness_rule_sets (PB-07)
          |--< financial_readiness_criteria >-- risk_assessment_questions
                    |--< financial_readiness_criterion_options >-- risk_assessment_options

financial_readiness_results (PB-07)
  |-- users
  |-- risk_assessment_attempts
  |-- risk_assessment_results (PB-06)
  |-- financial_readiness_rule_sets
  |-- asset_allocation_illustration_sets
            |--< asset_allocation_illustration_components
```

### 6.1. Penjelasan Relasi

1. Satu user dapat mempunyai beberapa attempt sesuai kebijakan retake yang nantinya disetujui.
2. Setiap attempt mengacu ke satu template PB-05 dan mempunyai jawaban submitted.
3. Setiap attempt yang dinilai PB-06 dapat mempunyai risk assessment result yang menyimpan kategori risiko.
4. Satu financial readiness ruleset terikat pada satu versi template PB-05.
5. Satu ruleset memiliki banyak criteria; setiap criterion mengacu pada pertanyaan dari template yang sama.
6. Setiap criterion dapat memetakan satu atau beberapa opsi jawaban yang berasal dari pertanyaan tersebut.
7. Satu financial readiness result mengacu pada satu attempt, satu risk result PB-06, dan satu readiness ruleset.
8. Satu allocation illustration set ditujukan untuk satu risk category dan mempunyai banyak komponen.
9. Financial readiness result menyimpan referensi set ilustrasi yang digunakan agar hasil lama bisa direproduksi.
10. Kesesuaian `user_id`, `attempt_id`, `risk_assessment_result_id`, dan template perlu divalidasi server-side serta diperkuat composite FK jika didukung DB/ORM.

## 7. Data yang Tidak Boleh Disimpan oleh PB-07

PB-07 tidak membutuhkan dan tidak boleh menyimpan:

- Salinan nama lengkap, alamat email, nomor telepon, password hash, OTP, atau session token.
- Nomor rekening bank, nomor RDN, SID, kredensial internet/mobile banking, PIN, OTP transaksi, atau detail KYC.
- Saldo rekening rinci, mutasi bank, payroll, atau dokumen keuangan mentah yang tidak termasuk dalam kebutuhan dan dasar pemrosesan yang disetujui.
- Salinan seluruh jawaban PB-05 ke tabel result PB-07; cukup gunakan FK dan reason code yang diperlukan.
- Jawaban finansial mentah, token, atau data identitas sensitif dalam application log, analytics event umum, atau pesan error.
- Profil/hasil pengguna untuk sponsor, institusi B2B, APERD, atau pihak luar tanpa dasar pemrosesan dan persetujuan yang sesuai.
- Rekomendasi produk atau instruksi transaksi yang tidak termasuk cakupan PB-07.

## 8. Business Constraints dan Validasi Data

### 8.1. Validasi Input

- Attempt wajib `SUBMITTED` dan mempunyai `submitted_at`.
- Attempt, jawaban, template, dan user harus saling terkait.
- Risk result PB-06 harus mengacu pada attempt yang sama dan kategori harus salah satu dari tiga nilai PRD.
- Kriteria readiness hanya boleh merujuk pada pertanyaan dalam template attempt; kategori pertanyaan harus memenuhi policy readiness yang disetujui.
- Opsi jawaban yang dipetakan harus berasal dari pertanyaan yang sama dan template yang sama.

### 8.2. Validasi Ruleset

- Readiness ruleset harus cocok template dan timestamp submit.
- Hanya satu ruleset yang eligible untuk satu template dan waktu submit.
- Ruleset harus `PUBLISHED`, approved, complete, dan immutable.
- Evaluation method dan aggregation method harus kode yang didukung backend; jangan mengeksekusi script/formula bebas dari database.
- Tidak ditemukan ruleset, lebih dari satu ruleset, atau kriteria ambigu harus menghasilkan error konfigurasi, bukan status readiness default.

### 8.3. Validasi Readiness Result

- Status hasil harus salah satu kode final pada ruleset.
- Status readiness tidak boleh menggunakan kategori risiko.
- `user_id` pada result harus sama dengan owner attempt.
- `risk_assessment_result_id` harus berasal dari attempt yang sama.
- Hasil disimpan hanya ketika semua validasi sukses.
- Unique constraint attempt-ruleset mencegah hasil duplikat akibat retry.
- Result final immutable; koreksi/retake menggunakan record baru dan audit trail sesuai policy.

### 8.4. Validasi Allocation Illustration

- Allocation set harus cocok risk category result.
- Allocation set harus approved/published dan berlaku sesuai waktu yang ditentukan oleh policy.
- Jika set memakai fixed percentage, nilai komponen harus berada di rentang valid dan total agregat harus sesuai target komposisi yang disetujui.
- Tidak boleh ada allocation set ganda yang sama-sama efektif untuk kategori yang sama kecuali multi-scenario dikonfigurasi secara eksplisit.
- Set published immutable; perubahan dilakukan dengan versi baru.
- Disclaimer content code wajib tersedia dan dipasang saat ilustrasi ditampilkan.

### 8.5. Validasi Output ke PB-08

- Output hanya mengirim result ID, risk category, readiness status, reason/guidance code, dan allocation set reference yang diperlukan.
- PB-08 tidak menerima raw financial answers atau rule internals tanpa kebutuhan otorisasi.
- Output/event delivery harus idempotent.
- Jika hasil belum lengkap, PB-08 menerima status proses yang sesuai dan tidak menganggap hasil sebagai final.

## 9. Sumber Data dan Kepemilikan Data

| Data | Sumber | Pemilik | PB-07 boleh melakukan |
|---|---|---|---|
| Identitas pengguna | PB-02 | User Management | Read/reference untuk ownership. |
| Session identity | PB-03 | Authentication | Validasi sesi melalui service; tidak menulis token. |
| Template, question, option | PB-05 | Risk Profiling Assessment | Read/reference; tidak mengedit. |
| Attempt dan answers | PB-05 | Risk Profiling Assessment | Read only untuk submitted attempt. |
| Risk result/category | PB-06 | Risk Scoring & Classification | Read only; tidak menghitung ulang atau mengedit. |
| Readiness ruleset dan criteria | PB-07, administrasi PB-30 | Product Owner/domain reviewer/approver | Mengonsumsi published ruleset; perubahan lewat admin workflow. |
| Financial readiness result | PB-07 | Financial Readiness | Membuat dan membaca hasil sendiri. |
| Allocation illustration set/components | PB-07, administrasi PB-30 | Product Owner/content owner/compliance reviewer | Mengonsumsi published set; perubahan lewat admin workflow. |
| Profile explanation / disclaimer content | Content management PB-30 | Content owner/compliance | Membaca konten approved dan versioned. |
| Dashboard profile summary | PB-08 | Dashboard | Menjadi konsumen output PB-07. |

## 10. Data Lifecycle, Privacy, dan Security

### 10.1. Lifecycle Ruleset Readiness

1. Ruleset dibuat sebagai `DRAFT`.
2. Criteria dan mapping opsi dilengkapi serta divalidasi.
3. Ruleset berpindah ke `UNDER_REVIEW` untuk pemeriksaan domain/PO/compliance.
4. Setelah approval, ruleset dipublikasikan dengan `effective_from` dan status `PUBLISHED`.
5. Ruleset published tidak boleh diedit in-place.
6. Perubahan metodologi dibuat sebagai versi baru; versi lama dapat diarsipkan tanpa menghilangkan relasi hasil historis.

### 10.2. Lifecycle Allocation Illustration

1. Allocation set dibuat per kategori dalam status `DRAFT`.
2. Komponen dan persentase diisi hanya berdasarkan metodologi/keputusan yang disetujui.
3. Validasi kategori, jumlah komponen, persentase agregat, teks, dan disclaimer dilakukan sebelum review.
4. Set disetujui dan dipublikasikan dengan masa berlaku.
5. Perubahan persentase, komponen, atau narasi dibuat sebagai versi baru.
6. Set lama tetap disimpan selama direferensikan oleh readiness result historis.

### 10.3. Lifecycle Readiness Result

1. Trigger diterima setelah PB-06 menghasilkan risk result.
2. Sistem memvalidasi ownership, attempt, jawaban, ruleset, dan risk result.
3. Readiness dihitung dengan method yang di-whitelist.
4. Result disimpan secara atomik dengan versi ruleset dan allocation set.
5. Event/output ke PB-08 dikirim dengan idempotency key.
6. Koreksi atau asesmen ulang tidak menimpa histori; kebijakan retake/correction harus didefinisikan PO.

### 10.4. Privacy dan Security

- Akses result wajib diverifikasi dari session PB-03 dan owner attempt/result.
- Backend menjadi sumber nilai final; frontend tidak boleh mengirim readiness status, risk category, atau persentase ilustrasi sebagai nilai authoritative.
- Minimalkan salinan PII; simpan reason code terstruktur alih-alih jawaban finansial mentah.
- Jawaban dan reason yang sensitif tidak ditulis pada log umum.
- Perubahan konfigurasi, approval, publication, dan archive dicatat ke audit log PB-30.
- Gunakan transaction boundary dan idempotency untuk mencegah hasil ganda/parsial.
- Akses admin terhadap ruleset dan allocation set menggunakan RBAC.
- Pengiriman data ke pihak eksternal tidak termasuk PB-07; bila kelak dibutuhkan, perlu dasar pemrosesan, tujuan, penerima, dan persetujuan yang relevan.

## 11. Asumsi dan Keputusan yang Belum Ditetapkan

### 11.1. Asumsi

- Readiness pada tahap awal didasarkan pada sebagian jawaban kategori `FINANCIAL_CONDITION` dari PB-05.
- Hasil PB-06 tersedia sebelum hasil profil final ditampilkan.
- Setiap hasil PB-07 merujuk pada satu attempt, satu PB-06 result, satu readiness ruleset, dan satu allocation illustration set bila ilustrasi tersedia.
- Konten penjelasan profil dan disclaimer dikelola sebagai konten/configuration approved, bukan hard-coded pada banyak halaman.
- PB-08 menggunakan output PB-07 tanpa menghitung ulang hasil.

### 11.2. Keputusan Wajib Product Owner/Domain Reviewer

| Keputusan | Status | Konsekuensi |
|---|---|---|
| Pertanyaan PB-05 spesifik yang menjadi readiness input | Belum ditetapkan | Ruleset belum dapat dinyatakan complete. |
| Kriteria financial readiness definitif | Belum ditetapkan PRD | Tidak boleh ada readiness production. |
| Operator dan aggregation method | Belum ditetapkan PRD | Engine tidak dapat menghasilkan status final. |
| Status positif selain Belum Siap Berinvestasi | Nama dan definisi belum ditetapkan | Enum/label final menunggu persetujuan. |
| Threshold/condition values dan treatment edge case | Belum ditetapkan PRD | Dilarang mengarang nilai. |
| Komponen alokasi aset dan metode alokasi | Belum ditetapkan PRD | Set belum dapat dipublikasikan. |
| Persentase alokasi pada setiap risk category | Belum ditetapkan PRD | Ilustrasi final belum dapat ditampilkan. |
| Policy ilustrasi bagi user Not Ready | Perlu keputusan domain/compliance | Tampilan harus terhindar dari dorongan transaksi. |
| Frekuensi retake dan latest-result policy | Belum ditetapkan | Query result aktif belum final. |
| Approval roles dan delegation | Perlu ditetapkan PB-30 | Publication gate belum dapat diaktifkan. |
| Retention period untuk hasil dan audit | Perlu kebijakan privasi/operasional | Retensi/penghapusan mengikuti policy final. |

### 11.3. Risiko/Perbedaan yang Perlu Dijaga

- PRD menyatakan readiness dihitung berdasarkan aturan tetapi tidak memuat aturan numerik/criteria; hasil tidak boleh dipalsukan dengan ambang contoh.
- Status Not Ready tidak boleh menjadi kategori risk profiling keempat.
- PB-06 menghasilkan kategori risiko saja; PB-07 tidak boleh menggunakan total score sebagai shortcut readiness.
- Blueprint awal mengusulkan pendekatan 70/30 dan nominal micro-step, tetapi PRD menyatakan angka tersebut belum menjadi target produk/rekomendasi otomatis. Angka itu tidak dibuat sebagai default allocation.
- Nilai ilustrasi tidak boleh mengarahkan ke produk atau APERD tertentu.

## 12. Dampak terhadap Database Terpusat

PB-07 menambahkan enam model baru dalam schema utama:

1. `FinancialReadinessRuleSet`
2. `FinancialReadinessCriterion`
3. `FinancialReadinessCriterionOption`
4. `FinancialReadinessResult`
5. `AssetAllocationIllustrationSet`
6. `AssetAllocationIllustrationComponent`

PB-07 menggunakan kembali model PB-02, PB-05, dan PB-06. Developer harus memperbarui schema terpusat terlebih dahulu dan melakukan migration terkontrol; jangan membuat schema/database terpisah untuk PB-07.

### 12.1. Constraint / Index Minimum yang Direkomendasikan

| Tabel | Constraint / Index |
|---|---|
| `financial_readiness_rule_sets` | Unique `(template_id, rule_set_code, version)`; index `(template_id, status, effective_from, effective_until)`. |
| `financial_readiness_criteria` | Unique `(rule_set_id, criterion_code)`; index `(rule_set_id, question_id)`. |
| `financial_readiness_criterion_options` | Unique `(criterion_id, option_id)`; index `(option_id)`. |
| `financial_readiness_results` | Unique `(attempt_id, rule_set_id)`; index `(user_id, evaluated_at)`, `(risk_assessment_result_id)`. |
| `asset_allocation_illustration_sets` | Unique `(allocation_set_code, version, risk_category)`; index `(risk_category, status, effective_from, effective_until)`. |
| `asset_allocation_illustration_components` | Unique `(illustration_set_id, component_code)` and `(illustration_set_id, display_order)`; index `(illustration_set_id, display_order)`. |

### 12.2. Rekomendasi Kontrak Data untuk PB-08

Contoh struktur konseptual output internal (bukan implementasi API final):

```json
{
  "profileResultId": "uuid",
  "assessmentAttemptId": "uuid",
  "riskAssessmentResultId": "uuid",
  "riskCategory": "CONSERVATIVE | MODERATE | AGGRESSIVE",
  "financialReadiness": {
    "resultId": "uuid",
    "status": "<approved-readiness-code>",
    "reasonCodes": ["<approved-code>"]
  },
  "allocationIllustration": {
    "setId": "uuid",
    "version": 1,
    "components": [
      {
        "componentCode": "<approved-code>",
        "allocationPercentage": "<approved-value>"
      }
    ],
    "disclaimerContentCode": "<approved-disclaimer>"
  },
  "evaluatedAt": "ISO-8601"
}
```

Nilai placeholder di atas harus berasal dari configuration approved. Contoh ini bukan definisi enum/status/persentase final.

## 13. Referensi dan Traceability

| Referensi | Kebutuhan yang dipenuhi |
|---|---|
| PRD 3.1 | Pengguna belum siap tetap diarahkan ke edukasi, tidak otomatis membeli produk. |
| PRD 5.1 dan 5.3 | Readiness, hasil profil, dan ilustrasi alokasi edukatif. |
| PRD 7.2 BR-08 | Readiness terpisah dari risk category. |
| PRD 7.2 BR-09 | Batas hasil sebagai edukasi/filter, bukan suitability APERD/nasihat personal. |
| PRD 7.2 BR-10 | Disclaimer ilustrasi edukatif. |
| DT-05 | Reuse template, question, option, attempt, dan answer. |
| DT-06 | Reuse risk assessment result dan menjaga boundary kategori risiko. |
| PB-08 | Mengonsumsi result profile untuk dashboard/personalized learning. |
| NFR Security/Privacy/Reliability | Ownership, minimisasi, audit, historis, idempotensi, dan transaksi konsisten. |

## 14. Catatan untuk Role Terkait

### Backend Developer

- Implementasikan service readiness terpisah dari PB-06 scoring engine.
- Readiness method/aggregation harus berupa kode evaluator yang didukung backend, bukan formula/script bebas dari database.
- Validasi versi template, timestamp submit, jawaban, option mapping, result PB-06, dan ownership.
- Simpan readiness result secara atomik dan idempotent.

### Database Developer

- Tambahkan enam model baru ke schema terpusat dan gunakan kembali model PB-05/PB-06.
- Pastikan FK/composite validation mencegah mapping option lintas question/template.
- Pertahankan versi ruleset dan allocation set yang direferensikan historical result.
- Validasi sum allocation percentage pada proses publikasi, bukan hanya row-level constraint.

### Frontend Developer

- Pisahkan visual kategori risiko dan status readiness.
- Jangan hard-code aturan, bobot, atau persentase alokasi.
- Render data dari approved content/configuration dan tampilkan disclaimer yang diwajibkan.
- Jangan tampilkan CTA beli/referral otomatis untuk status Not Ready.

### QA / Tester

- Uji kombinasi category/readiness, rule set efektif/tidak efektif, konfigurasi incomplete, mapping invalid, retake, result existing, idempotency, dan concurrent processing.
- Uji tidak adanya status default saat evaluasi gagal.
- Uji allocation set cocok kategori dan total persentase.
- Uji akses lintas user dan output PB-08.

### Product Owner / Domain Reviewer / Compliance

- Menyetujui readiness criteria, aggregation method, status codes, allocation components/percentages, disclaimer, approval process, retake policy, dan retention sebelum produksi.
