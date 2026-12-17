# DT-06: Database Requirement — Risk Scoring & Classification

## 1. Identitas Dokumentasi

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-06 |
| ID Product Backlog | PB-06 |
| Nama fitur | Risk Scoring & Classification |
| Keputusan kebutuhan database | **Perlu** |
| Tipe kebutuhan | Versioned scoring configuration, mapping jawaban-ke-skor, classification bands, hasil scoring, dan snapshot kontribusi per jawaban |
| Pemilik kebutuhan fitur | PB-06 |
| Configuration / approval owner | PB-30 (Admin, Partnership, Compliance & System Management) bersama Product Owner/domain reviewer yang ditunjuk |
| Input utama | Entitas PB-05: `risk_assessment_attempts`, `risk_assessment_answers`, `risk_assessment_templates`, `risk_assessment_questions`, `risk_assessment_options` |
| Referensi utama | PRD bagian 5.1, 5.3, 6, 6.1, 7.2, 8.1, 8.2, 8.4, 8.6; Master Product Backlog PB-06; DT-05; schema-first pada panduan Vibe Coding |

## 2. Tujuan Dokumentasi

Menentukan struktur data yang diperlukan untuk menyimpan konfigurasi skoring yang dikendalikan versinya, mapping nilai jawaban, bobot/aturan pertanyaan, rentang klasifikasi, hasil scoring, serta rincian perhitungan. Struktur harus memastikan bahwa setiap hasil dapat ditelusuri ke attempt dan versi aturan yang dipakai, dapat direproduksi, tidak berubah secara diam-diam ketika aturan diperbarui, dan dapat dikonsumsi oleh PB-07.

Dokumentasi ini merupakan kebutuhan data untuk engine scoring. Formula, bobot, nilai opsi, rentang skor, serta angka ambang kategori belum ditetapkan oleh PRD; oleh sebab itu kolom dan constraint disiapkan untuk menyimpan konfigurasi yang kelak disetujui, bukan untuk menetapkan angka final.

## 3. Keputusan Kebutuhan Database

**Keputusan: PERLU.**

PB-06 membutuhkan penyimpanan persisten karena konfigurasi skoring harus terdokumentasi dan dikelola secara terkendali sesuai BR-07. Setiap hasil juga harus menyimpan versi konfigurasi yang digunakan agar hasil lama tetap dapat ditelusuri walaupun aturan diperbarui. Perhitungan yang tidak disimpan secara persisten berisiko tidak konsisten antar-request, sulit diaudit, dan tidak dapat direproduksi.

PB-06 **menggunakan kembali** data kuesioner PB-05 dan identitas pengguna PB-02; PB-06 tidak membuat ulang tabel attempt, jawaban, pertanyaan, opsi, atau pengguna. PB-06 menambahkan entitas khusus ruleset dan hasil scoring.

### 3.1. Entitas yang Dibutuhkan

| No. | Entitas | Keputusan | Tujuan |
|---:|---|---|---|
| 1 | `users` | Menggunakan kembali PB-02 | Referensi aktor admin/approver bila diperlukan; bukan pemilik baru data kuesioner. |
| 2 | `risk_assessment_templates` | Menggunakan kembali PB-05 | Mengikat ruleset ke versi kuesioner yang dinilai. |
| 3 | `risk_assessment_questions` | Menggunakan kembali PB-05 | Menjadi basis konfigurasi bobot/partisipasi pertanyaan. |
| 4 | `risk_assessment_options` | Menggunakan kembali PB-05 | Menjadi basis mapping skor pada pilihan jawaban. |
| 5 | `risk_assessment_attempts` | Menggunakan kembali PB-05 | Sumber attempt `SUBMITTED`, `submitted_at`, `template_id`, dan user. |
| 6 | `risk_assessment_answers` | Menggunakan kembali PB-05 | Sumber jawaban aktual yang diproses scoring. |
| 7 | `risk_scoring_rule_sets` | **Entitas baru PB-06** | Menyimpan identitas, versi, metode, masa berlaku, status, dan approval ruleset. |
| 8 | `risk_scoring_question_rules` | **Entitas baru PB-06** | Menyimpan aturan partisipasi dan bobot untuk setiap pertanyaan pada ruleset. |
| 9 | `risk_scoring_option_rules` | **Entitas baru PB-06** | Menyimpan nilai/mapping untuk setiap opsi jawaban pada ruleset. |
| 10 | `risk_scoring_classification_bands` | **Entitas baru PB-06** | Menyimpan rentang skor untuk kategori Konservatif, Moderat, dan Agresif. |
| 11 | `risk_assessment_results` | **Entitas baru PB-06** | Menyimpan skor total, kategori, ruleset, versi algoritma, dan waktu hasil. |
| 12 | `risk_assessment_score_details` | **Entitas baru PB-06** | Menyimpan snapshot kontribusi per pertanyaan untuk audit/reproduksi. |

### 3.2. Batasan Penting

- PB-06 tidak menambahkan kolom `risk_category` ke tabel `users`; kategori adalah hasil asesmen yang berversi dan harus terkait dengan attempt.
- PB-06 tidak menggunakan `localStorage` sebagai sumber penyimpanan hasil final; sumber data utama adalah database terpusat sesuai arsitektur PRD/PB-05.
- PB-06 tidak menambahkan kategori `NOT_READY` atau `BELUM_SIAP_BERINVESTASI` ke enum kategori risiko. Status tersebut merupakan financial readiness PB-07 dan terpisah sesuai BR-08.
- PB-06 tidak membuat ulang tabel `risk_assessment_answers` atau mengubah jawaban submitted.
- Konfigurasi `PUBLISHED` bersifat immutable. Perubahan formula/mapping/threshold harus dibuat sebagai versi baru.
- Rincian hasil yang tersimpan harus cukup untuk menjelaskan dan mereproduksi hasil sesuai versi algoritma tanpa menyalin data pribadi yang tidak dibutuhkan.

## 4. Data yang Dibutuhkan Fitur

### 4.1. Data Input dari PB-05

| Data | Entitas sumber | Field kunci | Penggunaan |
|---|---|---|---|
| Attempt ID | `risk_assessment_attempts` | `id` | Identitas unik asesmen yang akan dihitung. |
| User ID | `risk_assessment_attempts` | `user_id` | Ownership check dan kontrol akses. |
| Template ID | `risk_assessment_attempts` | `template_id` | Memastikan ruleset sesuai dengan versi kuesioner. |
| Status attempt | `risk_assessment_attempts` | `status` | Hanya `SUBMITTED` yang dapat dinilai. |
| Waktu submit | `risk_assessment_attempts` | `submitted_at` | Menentukan ruleset yang efektif pada saat pengguna submit. |
| Jawaban | `risk_assessment_answers` | `attempt_id`, `question_id`, `selected_option_id` | Input jawaban sebenarnya. |
| Definisi pertanyaan | `risk_assessment_questions` | `id`, `template_id`, `category`, `is_required` | Validasi konteks dan kelengkapan pertanyaan. |
| Definisi opsi | `risk_assessment_options` | `id`, `question_id`, `option_code` | Validasi opsi yang dipilih dan mapping skor. |

### 4.2. Data Konfigurasi Skoring

| Data | Entitas | Penggunaan |
|---|---|---|
| Ruleset code dan versi | `risk_scoring_rule_sets` | Mengidentifikasi konfigurasi secara unik. |
| Template asal | `risk_scoring_rule_sets.template_id` | Mengikat konfigurasi ke versi kuesioner tertentu. |
| Metode dan versi algoritma | `risk_scoring_rule_sets.calculation_method_code`, `calculation_method_version` | Menentukan implementasi perhitungan yang harus dijalankan. |
| Skala skor | `score_scale_min`, `score_scale_max` | Memvalidasi skor hasil. Nilainya diisi setelah metodologi disetujui. |
| Bobot/partisipasi pertanyaan | `risk_scoring_question_rules` | Menyimpan pengaturan untuk tiap pertanyaan. |
| Nilai tiap opsi | `risk_scoring_option_rules` | Menghubungkan opsi jawaban ke nilai scoring. |
| Rentang kategori | `risk_scoring_classification_bands` | Memetakan skor akhir ke tepat satu kategori. |
| Status/approval/effective period | `risk_scoring_rule_sets` | Memastikan hanya konfigurasi resmi dan efektif yang digunakan. |

### 4.3. Output Scoring

| Data | Entitas tujuan | Penggunaan |
|---|---|---|
| Result ID | `risk_assessment_results.id` | Identifier hasil untuk PB-07. |
| Attempt ID | `risk_assessment_results.attempt_id` | Menjaga relasi dengan asesmen asal. |
| Ruleset ID | `risk_assessment_results.rule_set_id` | Traceability metodologi. |
| Total score | `risk_assessment_results.total_score` | Skor akhir sesuai skala ruleset. |
| Risk category | `risk_assessment_results.risk_category` | Salah satu dari tiga kategori PRD. |
| Algorithm snapshot | `calculation_method_code`, `calculation_method_version` | Mengetahui algoritma yang dipakai pada saat perhitungan. |
| Calculated timestamp | `calculated_at` | Waktu hasil berhasil dihitung dan disimpan. |
| Detail contribution | `risk_assessment_score_details` | Snapshot nilai/bobot/kontribusi untuk tiap jawaban. |

## 5. Entitas/Tabel Database

Semua tabel berikut harus dimasukkan ke satu schema database terpusat (`db/schema.prisma` atau sumber schema utama yang dipilih tim). Nama tipe data di bawah bersifat netral dan disesuaikan dengan kemampuan database/ORM yang dipilih.

### 5.1. Tabel `users` — Menggunakan Kembali PB-02

Tidak dibuat ulang oleh PB-06. Referensi `users.id` digunakan untuk ownership attempt yang dibaca dari PB-05 dan untuk mencatat approver/admin apabila proses approval PB-30 memakai tabel pengguna yang sama.

### 5.2. Tabel `risk_assessment_attempts` — Menggunakan Kembali PB-05

PB-06 membaca entitas ini secara read-only.

| Field yang digunakan | Tipe data existing | Wajib | Pemakaian PB-06 |
|---|---|---:|---|
| `id` | UUID | Ya | FK dari `risk_assessment_results.attempt_id`. |
| `user_id` | UUID | Ya | Ownership check; tidak boleh dipercaya dari payload browser. |
| `template_id` | UUID | Ya | Menentukan ruleset yang kompatibel. |
| `status` | ENUM/VARCHAR | Ya | Wajib `SUBMITTED`. |
| `submitted_at` | TIMESTAMP | Ya untuk submitted | Referensi waktu pemilihan ruleset. |

**Aturan:** PB-06 tidak mengubah status attempt, jawaban, atau timestamp PB-05. Attempt berstatus `IN_PROGRESS`/`ABANDONED` tidak dapat dinilai.

### 5.3. Tabel `risk_assessment_answers` — Menggunakan Kembali PB-05

PB-06 membaca jawaban submitted dan menghubungkannya dengan aturan opsi.

| Field yang digunakan | Tipe data existing | Wajib | Pemakaian PB-06 |
|---|---|---:|---|
| `id` | UUID | Ya | Referensi answer di score detail. |
| `attempt_id` | UUID | Ya | Memilih jawaban milik attempt. |
| `question_id` | UUID | Ya | Mencocokkan aturan pertanyaan. |
| `selected_option_id` | UUID | Ya | Mencocokkan aturan nilai opsi. |
| `answered_at` | TIMESTAMP | Ya | Metadata historis; bukan input formula kecuali metodologi secara eksplisit mengaturnya. |

PB-06 tidak membuat salinan jawaban mentah ke tabel hasil. Rincian skor menyimpan identifier dan snapshot numerik seperlunya.

### 5.4. Tabel `risk_assessment_templates`, `risk_assessment_questions`, dan `risk_assessment_options` — Menggunakan Kembali PB-05

Entitas ini merupakan sumber definisi kuesioner. Ruleset harus menunjuk satu versi template tertentu dan aturan pertanyaan/opsi harus berasal dari template tersebut.

PB-05 merancang `risk_assessment_options` agar dapat diperkuat dengan unique key gabungan `(id, question_id)`. Constraint ini disarankan untuk mendukung composite FK dari tabel mapping PB-06 sehingga sebuah option rule tidak dapat menunjuk opsi milik pertanyaan lain.

### 5.5. Tabel `risk_scoring_rule_sets`

Menyimpan versi konfigurasi utama scoring. Satu ruleset berlaku untuk satu versi template dan satu periode efektif tertentu.

| Field | Tipe Data | Wajib | Keterangan |
|---|---|---:|---|
| `id` | UUID | Ya | Primary key. |
| `template_id` | UUID | Ya | FK ke `risk_assessment_templates.id`; ruleset hanya untuk template tersebut. |
| `rule_set_code` | VARCHAR(80) | Ya | Kode keluarga konfigurasi yang stabil, misalnya kode internal yang disetujui PO. |
| `version` | INTEGER | Ya | Versi integer positif; setiap perubahan metodologi yang material membuat versi baru. |
| `calculation_method_code` | VARCHAR(80) | Draft: tidak; Published: ya | Kode metode yang disetujui dan didukung engine. Bukan tempat menyimpan formula bebas dari browser. |
| `calculation_method_version` | VARCHAR(40) | Draft: tidak; Published: ya | Versi implementasi algoritma yang digunakan. |
| `score_scale_min` | DECIMAL(14,6) | Draft: tidak; Published: ya | Nilai minimum skor total setelah skala ditetapkan PO. Bukan angka yang ditentukan oleh dokumen ini. |
| `score_scale_max` | DECIMAL(14,6) | Draft: tidak; Published: ya | Nilai maksimum skor total setelah skala ditetapkan PO. Harus lebih besar dari minimum. |
| `status` | ENUM/VARCHAR(20) | Ya | `DRAFT`, `UNDER_REVIEW`, `PUBLISHED`, `ARCHIVED`. |
| `effective_from` | TIMESTAMP | Draft: tidak; Published: ya | Awal keberlakuan ruleset. |
| `effective_until` | TIMESTAMP | Tidak | Akhir periode efektif; null untuk tidak memiliki tanggal akhir. |
| `published_at` | TIMESTAMP | Draft: null; Published: ya | Waktu publikasi yang tidak boleh hilang saat ruleset diarsipkan. |
| `archived_at` | TIMESTAMP | Tidak | Waktu ruleset berhenti digunakan untuk attempt baru. Jika diisi, attempt historis hanya dapat memakai ruleset tersebut bila submitted sebelum waktu arsip dan masih dalam periode efektif. |
| `approved_by_user_id` | UUID | Draft: tidak; Published: ya | FK ke `users.id` atau entitas admin PB-30 sesuai desain RBAC final. |
| `approved_at` | TIMESTAMP | Draft: tidak; Published: ya | Timestamp approval. |
| `change_note` | TEXT | Disarankan | Alasan perubahan/versi, referensi dokumen metodologi atau keputusan PO. |
| `created_at` | TIMESTAMP | Ya | Waktu record dibuat. |
| `updated_at` | TIMESTAMP | Ya | Waktu record diperbarui sebelum publish. |

**Primary Key:** `id`.

**Foreign Key:** `template_id` → `risk_assessment_templates.id`; `approved_by_user_id` → `users.id` (apabila admin memakai entitas user yang sama).

**Unique Constraint:** `UNIQUE(template_id, rule_set_code, version)`.

**Index yang disarankan:** `(template_id, status, effective_from, effective_until)`.

**Business constraints:**

- `version` harus integer positif.
- `score_scale_max` harus lebih besar dari `score_scale_min` untuk ruleset yang siap dipublikasikan.
- `effective_until` harus lebih besar dari `effective_from` apabila diisi.
- Status `PUBLISHED` wajib memiliki metode/versi algoritma, skala skor, masa efektif, `published_at`, approver, dan `approved_at`.
- `approved_at` tidak boleh lebih akhir daripada `published_at`; `published_at` harus lebih awal atau sama dengan `effective_from` bila aturan tidak mengizinkan publikasi setelah mulai berlaku.
- Bila status `ARCHIVED`, `archived_at` wajib terisi dan tidak boleh lebih awal daripada `published_at`; ruleset archived tetap dapat dipakai untuk attempt historis yang `submitted_at` berada setelah publikasi dan sebelum `archived_at`, serta berada di interval efektif.
- `effective_until` (jika diisi) tidak boleh lebih awal dari `effective_from`; untuk penghentian segera, catat timestamp akhir masa efektif dan arsip secara konsisten.
- Ruleset yang telah `PUBLISHED` tidak boleh diedit in-place; setiap perubahan menghasilkan versi baru. Timestamp `published_at` dan `archived_at` wajib menjaga histori eligibility ruleset.
- Ruleset harus menunjuk satu template PB-05 tertentu; tidak boleh digunakan lintas versi template tanpa konfigurasi mapping yang disetujui. Untuk attempt historis, ruleset berstatus `ARCHIVED` tetap eligible apabila telah dipublikasikan sebelum `submitted_at`, `submitted_at` berada dalam interval efektif, dan `submitted_at` lebih awal dari `archived_at` bila field tersebut terisi.
- Pemilihan ruleset dilakukan berdasarkan template dan `submitted_at` attempt, bukan waktu worker mulai menjalankan scoring. Ruleset harus telah dipublikasikan/disetujui pada waktu tersebut dan berada dalam periode efektif.
- Periode efektif dua ruleset untuk template yang sama tidak boleh overlap, kecuali keputusan domain mengatur jalur berbeda dan kontrak data diperluas secara eksplisit.
- Untuk satu template dan waktu submit harus ditemukan tepat satu ruleset yang memenuhi syarat. Nol atau lebih dari satu merupakan error konfigurasi.
- Ruleset lama tetap disimpan jika pernah direferensikan oleh hasil. Pengarsipan tidak menghapus `published_at`, approval, mapping, atau rentang efektif yang dibutuhkan untuk menilai attempt historis.

### 5.6. Tabel `risk_scoring_question_rules`

Menyimpan aturan partisipasi dan bobot setiap pertanyaan pada ruleset tertentu.

| Field | Tipe Data | Wajib | Keterangan |
|---|---|---:|---|
| `id` | UUID | Ya | Primary key. |
| `rule_set_id` | UUID | Ya | FK ke `risk_scoring_rule_sets.id`. |
| `question_id` | UUID | Ya | FK ke `risk_assessment_questions.id`. |
| `is_scored` | BOOLEAN | Ya | Menentukan apakah pertanyaan berkontribusi pada skor sesuai metode yang disetujui. |
| `weight_factor` | DECIMAL(14,6) | Mengikuti metode | Bobot pertanyaan; nilai final hanya diisi setelah disetujui. |
| `created_at` | TIMESTAMP | Ya | Waktu record dibuat. |
| `updated_at` | TIMESTAMP | Ya | Waktu perubahan selama draft. |

**Primary Key:** `id`.

**Foreign Key:** `rule_set_id` → `risk_scoring_rule_sets.id`; `question_id` → `risk_assessment_questions.id`.

**Unique Constraint:** `UNIQUE(rule_set_id, question_id)` dan, untuk composite validation, `UNIQUE(id, question_id)`.

**Index yang disarankan:** `(rule_set_id, question_id)`.

**Business constraints:**

- Pertanyaan harus berasal dari `template_id` yang sama dengan ruleset.
- Setiap pertanyaan wajib pada template harus mempunyai keputusan konfigurasi yang eksplisit: dinilai atau tidak dinilai, sesuai metodologi yang disetujui.
- `weight_factor` tidak boleh null jika metode yang dipilih memerlukannya; aturan rentang nilai bobot harus mengikuti metodologi dan validasi PO, bukan ditetapkan sepihak.
- Ruleset published harus memiliki konfigurasi untuk semua pertanyaan yang diwajibkan oleh scoring specification.
- Perubahan bobot setelah publish dilakukan melalui ruleset version baru.

### 5.7. Tabel `risk_scoring_option_rules`

Menyimpan nilai/mapping scoring bagi opsi jawaban di masing-masing pertanyaan dan ruleset.

| Field | Tipe Data | Wajib | Keterangan |
|---|---|---:|---|
| `id` | UUID | Ya | Primary key. |
| `rule_set_id` | UUID | Ya | FK ke `risk_scoring_rule_sets.id`. |
| `question_rule_id` | UUID | Ya | FK ke `risk_scoring_question_rules.id`. |
| `question_id` | UUID | Ya | Redundansi terkontrol untuk composite FK dan validasi konsistensi. |
| `option_id` | UUID | Ya | FK ke `risk_assessment_options.id`; opsi yang akan diberi nilai. |
| `score_value` | DECIMAL(14,6) | Jika dinilai | Nilai opsi menurut metodologi; angka final belum ditetapkan PRD. |
| `is_active` | BOOLEAN | Ya | Menandai mapping yang berlaku pada ruleset. |
| `created_at` | TIMESTAMP | Ya | Waktu record dibuat. |
| `updated_at` | TIMESTAMP | Ya | Waktu perubahan selama draft. |

**Primary Key:** `id`.

**Foreign Key:** `rule_set_id` → `risk_scoring_rule_sets.id`; `question_rule_id` → `risk_scoring_question_rules.id`; `option_id` → `risk_assessment_options.id`.

**Composite FK yang disarankan:** `(question_rule_id, question_id)` → `risk_scoring_question_rules(id, question_id)` dan `(option_id, question_id)` → `risk_assessment_options(id, question_id)` apabila DB/ORM mendukung.

**Unique Constraint:** `UNIQUE(question_rule_id, option_id)`.

**Index yang disarankan:** `(rule_set_id, question_id, option_id)`.

**Business constraints:**

- Opsi harus berasal dari pertanyaan yang sama dengan `question_rule_id` dan template ruleset.
- Setiap opsi aktif yang dapat dipilih dan harus dinilai perlu mempunyai mapping tepat satu kali.
- Tidak boleh ada mapping ganda untuk opsi yang sama di pertanyaan/ruleset yang sama.
- Opsi tidak aktif atau opsi dari versi template lain tidak dapat digunakan.
- Nilai skor harus sesuai presisi dan domain nilai yang disetujui untuk metode algoritma.
- `score_value` boleh null hanya jika metodologi secara eksplisit menyatakan opsi/pertanyaan tidak dinilai dan `is_scored=false` pada question rule; aturan final perlu ditinjau pada desain skema.
- Published mapping bersifat immutable.

### 5.8. Tabel `risk_scoring_classification_bands`

Menyimpan rentang skor yang memetakan satu skor total ke kategori profil risiko sesuai BR-07.

| Field | Tipe Data | Wajib | Keterangan |
|---|---|---:|---|
| `id` | UUID | Ya | Primary key. |
| `rule_set_id` | UUID | Ya | FK ke `risk_scoring_rule_sets.id`. |
| `risk_category` | ENUM/VARCHAR(20) | Ya | Hanya `CONSERVATIVE`, `MODERATE`, `AGGRESSIVE`. |
| `score_min` | DECIMAL(14,6) | Ya | Batas bawah rentang; angka ditentukan oleh metodologi yang disetujui. |
| `score_max` | DECIMAL(14,6) | Ya | Batas atas rentang; angka ditentukan oleh metodologi yang disetujui. |
| `min_inclusive` | BOOLEAN | Ya | Menetapkan apakah batas bawah termasuk rentang. |
| `max_inclusive` | BOOLEAN | Ya | Menetapkan apakah batas atas termasuk rentang. |
| `created_at` | TIMESTAMP | Ya | Waktu record dibuat. |
| `updated_at` | TIMESTAMP | Ya | Waktu perubahan selama draft. |

**Primary Key:** `id`.

**Foreign Key:** `rule_set_id` → `risk_scoring_rule_sets.id`.

**Unique Constraint:** `UNIQUE(rule_set_id, risk_category)`.

**Index yang disarankan:** `(rule_set_id, score_min, score_max)`.

**Business constraints:**

- Setiap published ruleset harus memiliki tepat tiga band: satu untuk masing-masing kategori PRD.
- Setiap band harus memiliki `score_min` tidak lebih besar dari `score_max`; interval satu nilai hanya boleh digunakan bila metodologi mengizinkan.
- Seluruh skor dalam skala harus masuk ke tepat satu band. Gap dan overlap tidak diperbolehkan.
- Aturan inklusif/eksklusif batas harus konsisten dan ditinjau untuk angka desimal/batas yang sama.
- Rentang setiap band harus berada di dalam `score_scale_min` dan `score_scale_max` ruleset.
- Validasi no-gap/no-overlap dilakukan pada saat publication dan diperiksa kembali sebelum scoring.
- Nilai `NOT_READY`/`BELUM_SIAP_BERINVESTASI` tidak boleh masuk ke `risk_category`.

### 5.9. Tabel `risk_assessment_results`

Menyimpan hasil scoring yang berhasil untuk satu attempt dan satu ruleset. Tabel ini merupakan sumber hasil scoring bagi PB-07.

| Field | Tipe Data | Wajib | Keterangan |
|---|---|---:|---|
| `id` | UUID | Ya | Primary key / `risk_assessment_result_id`. |
| `attempt_id` | UUID | Ya | FK ke `risk_assessment_attempts.id`. |
| `rule_set_id` | UUID | Ya | FK ke `risk_scoring_rule_sets.id`. |
| `total_score` | DECIMAL(14,6) | Ya | Nilai akhir berdasarkan skala ruleset. |
| `risk_category` | ENUM/VARCHAR(20) | Ya | `CONSERVATIVE`, `MODERATE`, atau `AGGRESSIVE`. |
| `calculation_method_code` | VARCHAR(80) | Ya | Snapshot kode metode algoritma. |
| `calculation_method_version` | VARCHAR(40) | Ya | Snapshot versi implementasi algoritma. |
| `calculated_at` | TIMESTAMP | Ya | Waktu kalkulasi berhasil. |
| `is_current` | BOOLEAN | Ya | Penanda hasil yang menjadi referensi aktif bagi konsumsi aplikasi. |
| `supersedes_result_id` | UUID | Tidak | FK ke `risk_assessment_results.id` jika terdapat proses koreksi/re-scoring resmi. |
| `created_at` | TIMESTAMP | Ya | Waktu record dibuat. |

**Primary Key:** `id`.

**Foreign Key:** `attempt_id` → `risk_assessment_attempts.id`; `rule_set_id` → `risk_scoring_rule_sets.id`; `supersedes_result_id` → `risk_assessment_results.id`.

**Unique Constraint:** `UNIQUE(attempt_id, rule_set_id)` mencegah hasil ganda untuk kombinasi attempt dan ruleset yang sama. Tambahkan partial unique index untuk memastikan paling banyak satu record `is_current=true` per `attempt_id` apabila database mendukung.

**Index yang disarankan:** `(attempt_id, is_current)`, `(rule_set_id, calculated_at)`, dan `(risk_category, calculated_at)` jika diperlukan analitik agregat yang sah.

**Business constraints:**

- Hasil hanya dibuat setelah attempt `SUBMITTED` dan seluruh validasi scoring berhasil.
- `total_score` harus berada di skala yang ditentukan ruleset.
- Kategori harus cocok ke tepat satu classification band ruleset yang sama.
- Ruleset/algorithm snapshot tidak boleh berubah setelah hasil dibuat.
- Result dan score details disimpan dalam satu transaksi.
- Hasil lama tidak boleh dioverwrite ketika konfigurasi baru tersedia.
- Koreksi/re-scoring hanya boleh dilakukan melalui proses khusus yang disetujui dan diaudit PB-30; relasi hasil lama tetap dipertahankan.
- Bila penyimpanan gagal, transaksi rollback dan tidak ada event hasil sukses ke PB-07.
- Kegagalan scoring tidak membuat kategori default. Error operasional dicatat melalui audit/job infrastructure.

### 5.10. Tabel `risk_assessment_score_details`

Menyimpan snapshot perhitungan di tingkat jawaban/pertanyaan untuk membantu audit dan reproduksi hasil. Snapshot ini tidak menggantikan jawaban PB-05.

| Field | Tipe Data | Wajib | Keterangan |
|---|---|---:|---|
| `id` | UUID | Ya | Primary key. |
| `result_id` | UUID | Ya | FK ke `risk_assessment_results.id`. |
| `answer_id` | UUID | Ya | FK ke `risk_assessment_answers.id`. |
| `question_id` | UUID | Ya | FK ke `risk_assessment_questions.id`. |
| `option_id` | UUID | Ya | FK ke `risk_assessment_options.id`. |
| `score_value_snapshot` | DECIMAL(14,6) | Mengikuti metode | Snapshot nilai pilihan yang digunakan. |
| `weight_factor_snapshot` | DECIMAL(14,6) | Mengikuti metode | Snapshot bobot pertanyaan bila metode menggunakan bobot. |
| `contribution_value` | DECIMAL(14,6) | Mengikuti metode | Kontribusi akhir sesuai algoritma yang dijalankan. |
| `calculation_detail_code` | VARCHAR(80) | Tidak | Kode jenis rincian yang aman dan relevan untuk audit. |
| `created_at` | TIMESTAMP | Ya | Waktu record dibuat. |

**Primary Key:** `id`.

**Foreign Key:** `result_id` → `risk_assessment_results.id`; `answer_id` → `risk_assessment_answers.id`; `question_id` → `risk_assessment_questions.id`; `option_id` → `risk_assessment_options.id`.

**Unique Constraint:** `UNIQUE(result_id, question_id)` untuk model satu pilihan per pertanyaan pada PB-05. Jika model kuesioner berubah menjadi multi-select, constraint dan model details harus direview.

**Index yang disarankan:** `(result_id)`, `(answer_id)`, `(question_id)`.

**Business constraints:**

- Setiap detail harus berasal dari answer yang terkait dengan attempt milik result.
- Question/option harus cocok dengan template attempt dan ruleset yang digunakan.
- Nilai snapshot harus merepresentasikan konfigurasi saat perhitungan, bukan nilai konfigurasi saat ini.
- Tidak menyimpan teks jawaban bebas atau PII di detail.
- Jangan menyimpan formula mentah atau script yang dapat dieksekusi dari database; engine menjalankan kode algoritma yang telah direview.
- Rincian detail hanya tersedia untuk service/admin berwenang; UI pengguna menampilkan ringkasan melalui PB-07.

## 6. Relasi Antarentitas

```text
risk_assessment_templates (PB-05)
  |--< risk_assessment_attempts (PB-05) >-- users (PB-02)
  |        |--< risk_assessment_answers (PB-05)
  |                 |-- risk_assessment_questions (PB-05)
  |                 |-- risk_assessment_options (PB-05)
  |
  |--< risk_scoring_rule_sets (PB-06)
           |--< risk_scoring_question_rules >-- risk_assessment_questions
           |          |--< risk_scoring_option_rules >-- risk_assessment_options
           |--< risk_scoring_classification_bands
           |
           |--< risk_assessment_results >-- risk_assessment_attempts
                       |--< risk_assessment_score_details >-- risk_assessment_answers
                                                            |-- risk_assessment_questions
                                                            |-- risk_assessment_options
```

| Relasi | Kardinalitas | Keterangan |
|---|---|---|
| `risk_assessment_templates` → `risk_scoring_rule_sets` | One-to-Many | Satu template dapat mempunyai versi ruleset historis yang berbeda. Pada satu waktu submit hanya boleh ada satu ruleset efektif untuk template tersebut. |
| `risk_scoring_rule_sets` → `risk_scoring_question_rules` | One-to-Many | Ruleset berisi aturan untuk pertanyaan dalam template. |
| `risk_scoring_question_rules` → `risk_scoring_option_rules` | One-to-Many | Setiap aturan pertanyaan memiliki mapping opsi jawaban. |
| `risk_assessment_questions` → `risk_scoring_question_rules` | One-to-Many | Pertanyaan yang sama dapat memiliki konfigurasi pada ruleset yang berbeda. |
| `risk_assessment_options` → `risk_scoring_option_rules` | One-to-Many | Opsi dapat memiliki nilai berbeda antarversi ruleset, tanpa mengubah opsi kuesioner PB-05. |
| `risk_scoring_rule_sets` → `risk_scoring_classification_bands` | One-to-Many | Ruleset menyimpan tiga band kategori dan rentangnya. |
| `risk_assessment_attempts` → `risk_assessment_results` | One-to-Many historis | Satu attempt dapat mempunyai hasil untuk ruleset yang berbeda hanya dalam kondisi versi/perhitungan yang sah; hasil aktif dibatasi satu. |
| `risk_scoring_rule_sets` → `risk_assessment_results` | One-to-Many | Setiap hasil mencatat ruleset yang benar-benar digunakan. |
| `risk_assessment_results` → `risk_assessment_score_details` | One-to-Many | Satu hasil menyimpan snapshot kontribusi per pertanyaan. |
| `risk_assessment_answers` → `risk_assessment_score_details` | One-to-One per result | Detail menunjuk answer asli yang dipakai pada kalkulasi. |
| `risk_assessment_results` → PB-07 | Service/API reference | PB-07 membaca skor/kategori untuk readiness dan profile result, tidak membuat salinan formula. |

## 7. Data yang Tidak Boleh Disimpan oleh PB-06

PB-06 tidak perlu menggandakan atau menambah penyimpanan untuk:

- Password, password hash, access token, refresh token, cookie, session token, OTP, atau secret autentikasi; dikelola PB-02/PB-03.
- Nama, email, nomor telepon, dan data profil umum pengguna; dikelola PB-02/PB-04, cukup direferensikan melalui user/attempt ID.
- Jawaban kuesioner mentah sebagai salinan kedua; sumber jawaban adalah PB-05. Score detail hanya menyimpan ID sumber dan snapshot numerik yang relevan.
- Data KYC, SID, RDN, rekening bank, saldo rekening rinci, kredensial bank/e-wallet, data transaksi, atau portofolio investasi.
- Jawaban bebas yang tidak dibutuhkan oleh model PB-05.
- Data kesehatan, agama, ras, opini politik, atau kategori data sensitif lain yang tidak relevan terhadap tujuan asesmen.
- Data produk reksa dana, return, NAV, FFS, MI, APERD, referral, atau transaksi; bukan sumber perhitungan PB-06.
- Status `Belum Siap Berinvestasi`, financial readiness, ilustrasi alokasi aset, atau rekomendasi materi; merupakan tanggung jawab PB-07/PB-08.
- Formula berbentuk arbitrary executable script yang disimpan di database dan dijalankan langsung. Konfigurasi hanya boleh memanggil kode algoritma yang telah direview dan tersedia di aplikasi.
- Jawaban mentah, password, token, dan nominal finansial rinci dalam application log, analytics umum, URL, atau error message.

## 8. Business Constraints dan Validasi Data

| ID | Entitas/Field | Constraint |
|---|---|---|
| DT-RSC-01 | `risk_scoring_rule_sets.template_id` | Harus mengacu pada versi template PB-05 yang spesifik. |
| DT-RSC-02 | `rule_set_code`, `version` | Kombinasi template, code, dan versi harus unik. |
| DT-RSC-03 | Ruleset publication | Status `PUBLISHED` wajib memenuhi seluruh field approval, metode, skala, `published_at`, dan effective period. |
| DT-RSC-04 | Published ruleset | Tidak boleh diedit in-place; perubahan material harus membuat versi baru. |
| DT-RSC-05 | Effective period | Tidak boleh ada overlap ruleset untuk template dan jalur yang sama; pemilihan ditentukan dari `submitted_at`, `published_at`, `effective_from/until`, dan `archived_at`. |
| DT-RSC-05A | Publication/archive timestamps | `approved_at <= published_at`; `archived_at` wajib bila status ARCHIVED dan tidak boleh lebih awal dari `published_at`. |
| DT-RSC-06 | `calculation_method_code` | Harus merujuk pada metode yang tersedia dan direview di application code. |
| DT-RSC-07 | `calculation_method_version` | Versi algoritma yang digunakan wajib disimpan pada ruleset dan snapshot result. |
| DT-RSC-08 | `risk_scoring_question_rules` | Pertanyaan harus bagian dari template ruleset; satu record per question/ruleset. |
| DT-RSC-09 | `weight_factor` | Nilai dan validasinya mengikuti metodologi yang disetujui; tidak boleh diisi berdasarkan asumsi developer. |
| DT-RSC-10 | `risk_scoring_option_rules` | Opsi harus milik pertanyaan dan template yang sama. |
| DT-RSC-11 | Option mapping | Opsi yang wajib dinilai harus mempunyai tepat satu mapping aktif; mapping hilang/duplikat menggagalkan publication/scoring. |
| DT-RSC-12 | `score_scale_min/max` | Skor minimum harus lebih rendah dari maksimum. Angka ditetapkan melalui metodologi yang disetujui. |
| DT-RSC-13 | Classification bands | Harus tepat tiga kategori: CONSERVATIVE, MODERATE, AGGRESSIVE. |
| DT-RSC-14 | Band boundaries | Tidak boleh terdapat gap atau overlap; aturan batas inklusif/eksklusif eksplisit. |
| DT-RSC-15 | Readiness separation | `NOT_READY`/`BELUM_SIAP_BERINVESTASI` tidak boleh menjadi nilai `risk_category`. |
| DT-RSC-16 | Attempt eligibility | Attempt wajib `SUBMITTED` dengan `submitted_at` valid. |
| DT-RSC-17 | Result uniqueness | Kombinasi `attempt_id` dan `rule_set_id` unik untuk mencegah duplicate result. |
| DT-RSC-18 | Result current | Paling banyak satu result `is_current=true` per attempt. |
| DT-RSC-19 | Score range | `total_score` harus berada pada `score_scale_min/max` ruleset. |
| DT-RSC-20 | Result-class consistency | Kategori wajib cocok dengan tepat satu classification band dari ruleset yang sama. |
| DT-RSC-21 | Score details | Satu detail per pertanyaan/result untuk model PB-05 yang satu pilihan. |
| DT-RSC-22 | Atomicity | Result dan details harus commit/rollback bersama. |
| DT-RSC-23 | Idempotency | Event attempt-ruleset sama tidak membuat result/detail baru. |
| DT-RSC-24 | Historical immutability | Hasil lama dan snapshot ruleset tidak berubah ketika ruleset baru dipublikasikan. |
| DT-RSC-25 | Owner authorization | Result hanya dibaca pemilik melalui session server atau service yang berwenang. |
| DT-RSC-26 | Sensitive logging | Isi jawaban dan secret tidak masuk log umum. |

**Catatan implementasi constraint:** beberapa pemeriksaan lintas tabel (misalnya kecocokan question-template-option, no-gap/no-overlap rentang, periode efektif, serta satu result current) mungkin memerlukan composite foreign key, partial unique index, exclusion constraint, transaction lock, atau validasi service. Pilihan final mengikuti database/ORM yang disetujui; jangan mengandalkan validasi UI.

## 9. Sumber Data dan Kepemilikan Data

| Data | Sumber/Pemilik | Hak PB-06 |
|---|---|---|
| Identitas user | PB-02 | Read/reference terbatas melalui `user_id`. |
| Attempt dan status | PB-05 | Read-only. |
| Pertanyaan dan opsi | PB-05; publikasi/admin melalui PB-30 | Read-only untuk scoring; perubahan konten mengikuti versi baru PB-05. |
| Jawaban pengguna | PB-05 | Read-only setelah submit. |
| Ruleset scoring | PB-06; dikonfigurasi/di-approve PB-30 dan PO/domain reviewer | Read published configuration; write result. |
| Score details/result | PB-06 | Create/read sesuai otorisasi; tidak mengubah hasil historis in-place. |
| Financial readiness dan tampilan hasil | PB-07 | Tidak dimiliki PB-06; PB-06 menyediakan output scoring melalui service. |
| Audit event | PB-30/central audit service | Emit event/metadata; tidak membuat audit log paralel jika tersedia modul terpusat. |

## 10. Data Lifecycle, Privacy, dan Security

### 10.1. Lifecycle Ruleset

1. Ruleset dibuat sebagai `DRAFT`.
2. Konfigurasi metode, pertanyaan, mapping opsi, skala, dan classification bands dilengkapi.
3. Validasi kelengkapan, overlap/gap, kompatibilitas template, serta hasil test dilakukan.
4. Ruleset masuk `UNDER_REVIEW` dan memperoleh approval dari peran yang ditentukan.
5. Ruleset menjadi `PUBLISHED` dengan `published_at` dan effective period yang jelas.
6. Ruleset published tidak diedit in-place; revisi menjadi versi baru.
7. Ketika tidak lagi digunakan untuk attempt baru, ruleset diubah menjadi `ARCHIVED` dan `archived_at` dicatat; `published_at`, approval, mapping, dan interval efektif historis tetap dipertahankan apabila dibutuhkan untuk attempt yang disubmit saat aturan tersebut berlaku.

### 10.2. Lifecycle Hasil

1. PB-05 mengunci attempt dengan status `SUBMITTED`.
2. PB-06 memilih ruleset berdasarkan template dan timestamp submit.
3. Engine memvalidasi dan menghitung skor.
4. Result serta score details disimpan atomik setelah validasi kategori.
5. PB-07 menerima referensi hasil.
6. Re-scoring/koreksi hanya dilakukan melalui proses yang diotorisasi, dengan jejak hasil lama dan relasi supersession.

### 10.3. Privacy dan Security

- Terapkan least privilege untuk service PB-06, PB-07, admin, dan pengguna akhir.
- User ownership ditentukan dari session/server context; jangan menerima `user_id` dari browser sebagai bukti kepemilikan.
- Jawaban PB-05 tidak boleh dimodifikasi oleh service scoring.
- Score details bersifat data personal/profiling dan hanya dapat diakses sesuai tujuan layanan serta kebijakan retensi.
- Enkripsi in transit dan at rest mengikuti standar infrastruktur produk.
- Jangan tulis isi jawaban atau rincian data finansial ke log umum; gunakan identifier teknis dan error code.
- Catat audit atas create, approve, publish, archive, dan re-scoring.
- Tentukan retention/deletion bersama kebijakan privasi PB-30; jangan menghapus ruleset yang masih dibutuhkan untuk interpretasi hasil historis tanpa strategi arsip.

## 11. Asumsi dan Keputusan yang Belum Ditetapkan

### 11.1. Asumsi

- Satu attempt submitted terhubung ke satu versi kuesioner PB-05.
- Satu ruleset scoring berlaku untuk satu template dan periode efektif tertentu.
- `submitted_at` PB-05 menjadi waktu acuan ruleset, agar penundaan event tidak mengubah versi metodologi yang berlaku.
- Scoring result hanya dibuat ketika proses berhasil lengkap; error/job state dapat dicatat pada infrastructure job/outbox atau audit PB-30 yang telah dipilih tim.
- PB-07 membaca hasil PB-06 melalui result ID/service contract, bukan menghitung ulang skor.

### 11.2. Keputusan Wajib Product Owner/Domain Reviewer

| Keputusan | Status PRD | Kebutuhan sebelum production |
|---|---|---|
| Formula/metode scoring | Belum ditentukan | Pilih metode dan spesifikasi matematis lengkap. |
| Bobot masing-masing pertanyaan/aspek | Belum ditentukan | Setujui dan dokumentasikan bobot. |
| Nilai skor setiap opsi | Belum ditentukan | Setujui mapping semua opsi untuk template. |
| Rentang total score | Belum ditentukan | Tetapkan skala minimum dan maksimum. |
| Threshold kategori | Belum ditentukan | Tetapkan band untuk tiga kategori. |
| Konvensi nilai batas | Belum ditentukan | Tetapkan inklusif/eksklusif supaya tidak ada gap/overlap. |
| Pertanyaan yang tidak diberi bobot | Belum ditentukan | Tetapkan cara mengevaluasi/mengecualikan pertanyaan. |
| Approval role | Perlu dirinci PB-30 | Tentukan siapa penyusun, reviewer, dan approver. |
| Retake/re-scoring | Belum ditentukan lintas PB | Tetapkan aturan histori dan koreksi hasil. |
| Skema event/job orchestration | Belum ditentukan tech-stack | Tentukan queue, retry, dead-letter, dan outbox bila diperlukan. |

### 11.3. Konflik/Perbedaan Referensi yang Perlu Dijaga

Ada dokumen blueprint awal yang menyebut logika kuis dapat menghasilkan status `Belum Siap` sebagai salah satu keluaran klasifikasi dan menyimpan hasil pada `localStorage` untuk prototipe. Untuk dokumen implementasi PB saat ini, **PRD yang lebih baru menjadi sumber acuan**: BR-08 menyatakan `Belum Siap Berinvestasi` adalah status kesiapan finansial terpisah dari kategori risiko, sedangkan BR-07 membatasi kategori risiko pada Konservatif, Moderat, dan Agresif. PB-05 juga sudah menetapkan penyimpanan attempt dan jawaban pada database. Karena itu PB-06 tidak boleh mengadopsi status readiness sebagai kelas risiko atau menjadikan `localStorage` sumber data final.

## 12. Dampak terhadap Database Terpusat

| Area schema | Dampak |
|---|---|
| `users` | Tidak ada tabel baru; direferensikan sebagai pemilik attempt/approver jika model admin memakai user. |
| PB-05 assessment tables | Tidak membuat ulang atau mengubah jawaban; hanya read-only. Perkuat unique composite key pada option/question jika diperlukan untuk referential integrity. |
| PB-06 ruleset tables | Tambah `risk_scoring_rule_sets`, `risk_scoring_question_rules`, `risk_scoring_option_rules`, dan `risk_scoring_classification_bands`. |
| PB-06 result tables | Tambah `risk_assessment_results` dan `risk_assessment_score_details`. |
| PB-07 | Menggunakan `risk_assessment_results` sebagai sumber skor/kategori; readiness dan result presentation dimodelkan pada PB-07 setelah DT-07. |
| PB-30 | Mengintegrasikan approval, role access, configuration audit, dan audit event dengan sistem terpusat. |
| Schema deployment | Semua model/relasi ditambahkan pada satu file schema utama; hindari schema duplikat di folder fitur. |

**Entitas baru PB-06:** 6 tabel.

**Entitas yang digunakan ulang:** `users` (PB-02), `risk_assessment_templates`, `risk_assessment_questions`, `risk_assessment_options`, `risk_assessment_attempts`, dan `risk_assessment_answers` (PB-05).

**Tidak dibuat:** `user_risk_profiles`, tabel readiness, tabel recommendation, ataupun tabel baru yang menggandakan jawaban PB-05.

## 13. Referensi dan Traceability

- PRD: `product/_general/prd.md` bagian 5.1, 5.3, 6, 6.1, 7.2, 8.1, 8.2, 8.4, dan 8.6.
- Business Rules: BR-05, BR-06, BR-07, BR-08, BR-09, BR-10, BR-53, dan BR-54.
- Master Product Backlog: PB-06 — Risk Scoring & Classification.
- PB-05: `dt5-risk-profiling-assessment.md`.
- PB-07: Financial Readiness & Profile Result.
- PB-30: Admin, Partnership, Compliance & System Management.
- Schema-first implementation: satu schema database terpusat; model harus konsisten dengan seluruh PB.

## 14. Catatan untuk Role Terkait

- **System Analyst:** memastikan konfigurasi dan hasil memiliki versi; tidak mengarang nilai numerik; menjaga kategori risiko dan readiness tetap terpisah; menyetujui traceability dengan PB-05/PB-07.
- **Vibe Coder:** menggunakan schema utama terpusat; menerapkan composite integrity, unique constraints, transactional insert, idempotency, immutable published ruleset, dan selection berdasarkan `submitted_at`; jangan hard-code angka scoring yang belum disetujui.
- **UI/UX Designer:** PB-06 tidak perlu halaman hasil final; kebutuhan indikator proses/error dapat disalurkan ke PB-07 tanpa menampilkan skor parsial.
- **QA:** menguji semua mapping, threshold boundary, overlap/gap, rule/template compatibility, duplicate event, multi-worker, rollback, result immutability, dan pemisahan readiness.
- **Product Owner/Domain Reviewer:** menyediakan metodologi formal, nilai mapping, threshold, dokumentasi validasi, dan approval sebelum ruleset `PUBLISHED`.
- **Admin/Compliance:** menyediakan role permission, audit trail, governance perubahan ruleset, dan kontrol agar data hasil tidak dipakai di luar tujuan yang disetujui.

---
