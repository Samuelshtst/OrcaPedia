# DT-14: Learning Progress & Assessment

## 1. Identitas Database Requirement

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-14 |
| ID Product Backlog | PB-14 |
| ID User Story | US-14 |
| ID User Flow | UF-14 |
| Nama fitur | Learning Progress & Assessment |
| Urutan prioritas | 14 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 |
| Keputusan database | **Perlu** |
| Sumber utama | PRD OrcaPedia v1.0 §4.2, §5.2–§5.4, §5.10, §6, BR-05, BR-11–BR-20, §8.3/§8.5; Product Blueprint v3.0 F-04/F-06; DT-09, DT-10, DT-11, DT-12, DT-30 |

## 2. Keputusan Kebutuhan Database

**Perlu database.** PB-14 menyimpan progress personal lintas sesi/perangkat, posisi terakhir baca/tonton, riwayat aktivitas, assessment version, attempt, jawaban, grading, dan hasil. Data tersebut tidak boleh bergantung pada localStorage karena membutuhkan konsistensi lintas perangkat, autentikasi akun, idempotensi, dan integritas hasil assessment.

PB-14 menjadi source of truth untuk progress, resume, completion, quiz, dan assessment. PB-09/PB-10 mengirim event serta meminta posisi resume; PB-11 menyediakan kurikulum kanonis; PB-12 tetap menjadi pemilik quota consumption Level 2; PB-13/PB-15/PB-20 tetap menjadi pemilik hak akses sesuai level/paket. Access grant/kuota bukan bukti bahwa unit telah selesai dipelajari.

**Pemisahan demonstrator dan produksi:** Product Blueprint v3.0 mengizinkan localStorage dan mock infrastructure untuk membuktikan alur MVP. Pendekatan tersebut dapat dipakai sebagai simulasi lokal, tetapi tidak memenuhi kebutuhan BR-19 untuk progress akun yang persisten lintas perangkat. Untuk produk produksi, PB-14 wajib menggunakan backend dan penyimpanan persisten server-side; implementasi localStorage harus diberi label demonstrator dan tidak boleh dipresentasikan sebagai pemenuhan penuh BR-19.

## 3. Prinsip Data dan Ownership

| Data | Source of truth | Penggunaan PB-14 |
|---|---|---|
| User dan identitas akun | `users` PB-02 | FK `user_id`; tidak membuat user baru. |
| Session/authentication | `user_sessions` PB-03 | Validasi melalui auth service; token tidak disimpan ulang. |
| Canonical learning unit | `learning_units` PB-11 | FK untuk progress unit. |
| Versi kurikulum | `learning_unit_versions` PB-11 | FK untuk memastikan progress terikat pada versi yang dipelajari. |
| Mapping artikel/video | `learning_unit_version_contents` PB-11 | FK untuk progress per media. |
| Artikel dan versi | `education_articles`, `education_article_versions` PB-09 | Referensi event/media; body tidak disalin. |
| Video dan versi | `education_videos`, `education_video_versions` PB-10 | Referensi event/media; binary tidak disalin. |
| `is_required` / urutan / role konten | `learning_unit_version_contents` PB-11 | Input agregasi completion. |
| Level 2 access/quota | PB-12 | Access decision/consumption tetap milik PB-12; bukan progress. |
| Level 3 access/ownership | PB-13/PB-16/PB-20 | Validasi hak akses melalui kontrak pemilik. |
| Subscription/entitlement | PB-15/PB-20 | Read-only integration; tidak ada subscription table duplikat. |
| Learning path/dashboard | PB-08 | PB-08 membaca progress projection PB-14. |
| RBAC/audit/privacy policy | PB-30 | Menggunakan role, permission, audit, dan policy terpusat. |

## 4. Ringkasan Entitas Baru

| Entitas | Status | Fungsi |
|---|---|---|
| `user_learning_unit_progress` | Baru | Progres agregat satu pengguna pada satu canonical learning unit version. |
| `user_learning_content_progress` | Baru | Progres/resume per mapping media artikel atau video dalam unit version. |
| `learning_activity_events` | Baru | Event aktivitas append-only untuk audit, dedupe, dan rekonstruksi progres. |
| `learning_assessments` | Baru | Definisi assessment/quiz version yang terikat ke unit version. |
| `learning_assessment_questions` | Baru | Pertanyaan dan konfigurasi penilaian per assessment version. |
| `learning_assessment_options` | Baru | Pilihan jawaban, termasuk kunci jawaban yang hanya digunakan server. |
| `learning_assessment_attempts` | Baru | Sesi attempt pengguna, status, skor, dan hasil. |
| `learning_assessment_answers` | Baru | Jawaban pengguna untuk setiap question pada attempt. |

## 5. Entitas/Tabel Database

### 5.1 `user_learning_unit_progress` — Baru

Menyimpan status agregat progres untuk satu user pada satu versi learning unit. Pemisahan per unit version mempertahankan histori ketika kurikulum direvisi.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID progress record. |
| `user_id` | UUID | FK `users.id` PB-02 | Ya | Pemilik progres. |
| `learning_unit_id` | UUID | FK `learning_units.id` PB-11 | Ya | Identitas unit kanonis; harus sesuai dengan unit dari version. |
| `learning_unit_version_id` | UUID | FK `learning_unit_versions.id` PB-11 | Ya | Versi spesifik yang dipelajari. |
| `progress_status` | VARCHAR(20) | — | Ya | `IN_PROGRESS`, `COMPLETED`; belum ada record berarti belum dimulai. |
| `progress_percent` | DECIMAL(5,2) | — | Ya | Agregat 0.00–100.00 berdasarkan komponen wajib. |
| `required_components_total` | SMALLINT | — | Ya | Snapshot jumlah komponen wajib (required content + required assessment) untuk versi tersebut. |
| `required_components_completed` | SMALLINT | — | Ya | Snapshot jumlah komponen wajib yang sudah selesai. |
| `started_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Aktivitas valid pertama pada unit version. |
| `last_activity_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Aktivitas valid terakhir. |
| `completed_at` | TIMESTAMP WITH TIME ZONE | — | Tidak | Waktu seluruh komponen wajib memenuhi completion rule. |
| `completion_policy_version` | VARCHAR(40) | — | Tidak | Referensi versi aturan completion yang digunakan saat agregasi. |
| `created_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu record dibuat. |
| `updated_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu terakhir diperbarui. |

**Constraint dan index:**

- Unique (`user_id`, `learning_unit_version_id`) untuk satu agregat progress per user per versi unit.
- Validasi bahwa `learning_unit_version_id` memang milik `learning_unit_id` yang dicatat; gunakan composite FK/constraint atau service validation transaction.
- `progress_status` hanya menerima `IN_PROGRESS`, `COMPLETED`.
- `progress_percent BETWEEN 0 AND 100`; `required_components_total >= 0`; `required_components_completed >= 0` dan tidak boleh melebihi total.
- `COMPLETED` mensyaratkan `progress_percent = 100` dan `completed_at IS NOT NULL`.
- `IN_PROGRESS` mensyaratkan `completed_at IS NULL`.
- Jika `required_components_total = 0`, completion tidak boleh ditentukan secara otomatis sebelum PO menyetujui fallback rule.
- Index (`user_id`, `last_activity_at DESC`), (`user_id`, `progress_status`), (`learning_unit_id`, `progress_status`), (`learning_unit_version_id`).
- FK menggunakan `ON DELETE RESTRICT`; retensi/penghapusan akun mengikuti PB-30 dan kebijakan PDP.

### 5.2 `user_learning_content_progress` — Baru

Menyimpan progress masing-masing media mapping pada versi learning unit. `learning_unit_version_content_id` menjadi referensi stabil terhadap artikel/video spesifik yang dikonfigurasi PB-11.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID content progress. |
| `user_id` | UUID | FK `users.id` PB-02 | Ya | Pemilik progress. |
| `learning_unit_version_content_id` | UUID | FK `learning_unit_version_contents.id` PB-11 | Ya | Media mapping dalam unit version. |
| `content_progress_status` | VARCHAR(20) | — | Ya | `IN_PROGRESS`, `COMPLETED`. Tidak ada row berarti belum dimulai. |
| `progress_percent` | DECIMAL(5,2) | — | Ya | Progress 0–100 untuk media tersebut. |
| `playback_position_seconds` | INTEGER | — | Tidak | Resume position video; NULL untuk artikel. |
| `reading_position_anchor` | VARCHAR(180) | — | Tidak | Anchor/id heading terakhir untuk artikel; NULL untuk video. |
| `reading_progress_percent` | DECIMAL(5,2) | — | Tidak | Kedalaman scroll artikel 0–100; completion memerlukan ≥90% dan aksi `Tandai Selesai`. |
| `watched_duration_seconds` | INTEGER | — | Tidak | Durasi video unik yang benar-benar diputar; hanya video. |
| `watched_segments` | JSONB | — | Tidak | Rentang media-time unik yang sudah diputar, untuk mencegah seek melewati segmen yang belum ditonton agar tidak dihitung sebagai coverage. |
| `started_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu media mulai diakses. |
| `last_activity_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Event terakhir yang valid. |
| `completed_at` | TIMESTAMP WITH TIME ZONE | — | Tidak | Waktu media memenuhi completion rule. |
| `created_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu dibuat. |
| `updated_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu terakhir diperbarui. |

**Constraint dan index:**

- Unique (`user_id`, `learning_unit_version_content_id`).
- `progress_percent` dan `reading_progress_percent` bila terisi harus 0–100.
- `watched_duration_seconds >= 0`; total durasi unik tidak boleh melebihi durasi video. `watched_segments` berisi rentang terurut, tervalidasi, dan dinormalisasi agar tidak overlap.
- `playback_position_seconds >= 0`; validasi batas maksimum terhadap durasi video PB-10 melalui service.
- `content_progress_status = COMPLETED` mensyaratkan `completed_at` dan `progress_percent = 100`.
- Validasi media type: `playback_position_seconds` hanya diisi untuk VIDEO; `reading_position_anchor`/`reading_progress_percent` hanya untuk ARTICLE. Validasi membutuhkan join ke PB-11 mapping.
- Event out-of-order tidak boleh menurunkan `progress_percent`/resume position yang sudah valid lebih tinggi tanpa aksi reset terotorisasi.
- Index (`user_id`, `last_activity_at DESC`), (`learning_unit_version_content_id`), (`user_id`, `content_progress_status`).
- FK ke user dan mapping PB-11 menggunakan `ON DELETE RESTRICT`.

### 5.3 `learning_activity_events` — Baru

Append-only activity/event log sebagai bukti event yang diterima dan diproses. Tabel ini mendukung idempotensi, troubleshooting, serta rekonstruksi projection progress. Payload harus diminimalkan dan tidak menyimpan token atau body konten.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID event internal. |
| `event_id` | VARCHAR(120) | UNIQUE | Ya | ID/idempotency key dari producer yang tervalidasi. |
| `user_id` | UUID | FK `users.id` PB-02 | Ya | Identitas akun dari sesi/service authentication. |
| `learning_unit_id` | UUID | FK `learning_units.id` PB-11 | Ya | Unit canonical. |
| `learning_unit_version_id` | UUID | FK `learning_unit_versions.id` PB-11 | Ya | Versi unit terkait. |
| `learning_unit_version_content_id` | UUID | FK `learning_unit_version_contents.id` PB-11 | Tidak | Media mapping jika event spesifik per media; NULL untuk event unit/assessment tertentu. |
| `event_type` | VARCHAR(40) | — | Ya | Misalnya `ARTICLE_OPENED`, `ARTICLE_PROGRESS_UPDATED`, `ARTICLE_COMPLETED`, `VIDEO_PLAYBACK_STARTED`, `VIDEO_PROGRESS_UPDATED`, `VIDEO_PLAYBACK_ENDED`, `UNIT_OPENED`, `ASSESSMENT_STARTED`, `ASSESSMENT_SUBMITTED`. |
| `source_module` | VARCHAR(30) | — | Ya | `PB09`, `PB10`, `PB11`, `PB12`, `PB13`, atau `PB14`. |
| `source_event_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Timestamp yang dinyatakan oleh producer. |
| `received_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Timestamp server PB-14. |
| `progress_percent` | DECIMAL(5,2) | — | Tidak | Nilai progress event jika relevan, 0–100. |
| `position_seconds` | INTEGER | — | Tidak | Posisi playback bila event VIDEO. |
| `payload_metadata` | JSONB | — | Tidak | Metadata allowlisted, ukuran dibatasi, tanpa secret/PII berlebihan. |
| `processing_status` | VARCHAR(20) | — | Ya | `RECEIVED`, `PROCESSED`, `REJECTED`, `RETRY_PENDING`. |
| `processed_at` | TIMESTAMP WITH TIME ZONE | — | Tidak | Waktu event berhasil diproses. |
| `rejection_code` | VARCHAR(50) | — | Tidak | Kode alasan teknis/bisnis tanpa payload sensitif. |
| `created_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu record dibuat. |

**Constraint dan index:**

- `event_id` unik untuk dedupe; producer dan event consumer harus mengikuti idempotency contract.
- `event_type` dan `source_module` harus berasal dari allowlist.
- `progress_percent` bila terisi harus 0–100; `position_seconds >= 0`.
- Event hanya diterima untuk pemrosesan apabila `source_event_at` tidak lebih lama dari 7 hari saat diterima; event lebih lama diberi `rejection_code = STALE_EVENT`.
- `PROCESSED` mensyaratkan `processed_at`; `REJECTED` mensyaratkan `rejection_code`.
- Jangan simpan signed URL, provider playback token, session token, password, OTP, answer key, article body, atau video binary pada `payload_metadata`.
- Index (`user_id`, `received_at DESC`), (`learning_unit_id`, `source_event_at`), (`processing_status`, `received_at`), (`learning_unit_version_content_id`, `source_event_at`).
- Untuk volume besar, pertimbangkan partitioning berdasarkan `received_at`; retensi dan arsip ditetapkan PB-30.

### 5.4 `learning_assessments` — Baru

Menyimpan satu versi assessment/quiz yang terikat pada satu versi learning unit. Baris yang sudah published bersifat immutable; perubahan pertanyaan/aturan dibuat sebagai versi baru.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID assessment version. |
| `learning_unit_version_id` | UUID | FK `learning_unit_versions.id` PB-11 | Ya | Versi unit yang menjadi konteks assessment. |
| `assessment_code` | VARCHAR(80) | — | Ya | Kode stabil assessment dalam learning unit version. |
| `version_number` | INTEGER | — | Ya | Nomor versi positif. |
| `title` | VARCHAR(200) | — | Ya | Judul kuis/assessment. |
| `instructions` | TEXT | — | Tidak | Petunjuk pengerjaan. |
| `assessment_type` | VARCHAR(20) | — | Ya | `QUIZ` atau code set lain yang disetujui; MVP fokus pada quiz objektif. |
| `is_required_for_unit_completion` | BOOLEAN | — | Ya | Menentukan apakah submission assessment menjadi komponen wajib unit. |
| `requires_pass_for_completion` | BOOLEAN | — | Ya | Bila TRUE, wajib ada passing score dan attempt passed untuk menyelesaikan unit. |
| `pass_score_percent` | DECIMAL(5,2) | — | Ya | Nilai minimum lulus; default 70%. Override hanya boleh dilakukan reviewer sesuai RBAC dan audit PB-30. |
| `max_attempts` | SMALLINT | — | Tidak | NULL berarti unlimited attempt; baseline tidak membatasi jumlah attempt dan tidak menerapkan cooldown. |
| `time_limit_seconds` | INTEGER | — | Tidak | NULL berarti tidak ada timer pengerjaan; baseline tidak memberi batas waktu saat aktif. |
| `assessment_status` | VARCHAR(20) | — | Ya | `DRAFT`, `IN_REVIEW`, `APPROVED`, `REJECTED`, `PUBLISHED`, `SUPERSEDED`, `ARCHIVED`. |
| `created_by_user_id` | UUID | FK `users.id` PB-02 | Ya | Pembuat. |
| `reviewed_by_user_id` | UUID | FK `users.id` PB-02 | Tidak | Reviewer. |
| `submitted_at` | TIMESTAMP WITH TIME ZONE | — | Tidak | Waktu submit review. |
| `reviewed_at` | TIMESTAMP WITH TIME ZONE | — | Tidak | Waktu review. |
| `published_at` | TIMESTAMP WITH TIME ZONE | — | Tidak | Waktu publikasi. |
| `created_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu dibuat. |
| `updated_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu diperbarui. |

**Constraint dan index:**

- Unique (`learning_unit_version_id`, `assessment_code`, `version_number`); `version_number > 0`.
- `pass_score_percent` wajib 0–100; default 70. Setiap override harus memiliki approval/reviewer dan audit PB-30.
- `requires_pass_for_completion = TRUE` mensyaratkan `is_required_for_unit_completion = TRUE` dan `pass_score_percent IS NOT NULL`.
- `max_attempts` bernilai NULL pada baseline (unlimited); `time_limit_seconds` bernilai NULL pada baseline (no timer). Attempt dengan `last_activity_at` lebih lama dari 24 jam ditandai `ABANDONED` oleh expiry job; status ini bukan gagal.
- Published assessment harus punya minimal satu question valid, reviewer/approval metadata, dan `published_at`.
- Versi published immutable; hanya satu versi aktif per assessment code dan learning unit version.
- Index (`learning_unit_version_id`, `assessment_status`), (`assessment_code`, `version_number DESC`).
- FK ke unit version dan user menggunakan `ON DELETE RESTRICT`.

### 5.5 `learning_assessment_questions` — Baru

Menyimpan pertanyaan yang menjadi bagian satu assessment version.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID pertanyaan. |
| `assessment_id` | UUID | FK `learning_assessments.id` | Ya | Assessment version pemilik. |
| `question_code` | VARCHAR(80) | — | Ya | Kode pertanyaan stabil dalam assessment. |
| `question_order` | SMALLINT | — | Ya | Urutan tampil positif. |
| `question_type` | VARCHAR(25) | — | Ya | `SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `TRUE_FALSE` untuk MVP jika disetujui. |
| `question_text` | TEXT | — | Ya | Isi pertanyaan; tidak boleh memuat script berbahaya. |
| `explanation_text` | TEXT | — | Tidak | Pembahasan yang boleh ditampilkan setelah submit sesuai policy. |
| `points` | DECIMAL(8,2) | — | Ya | Bobot poin positif/non-negatif sesuai config. |
| `is_required` | BOOLEAN | — | Ya | Apakah jawaban wajib disubmit. |
| `created_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu dibuat. |
| `updated_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu diperbarui sebelum publish. |

**Constraint dan index:**

- Unique (`assessment_id`, `question_code`) dan unique (`assessment_id`, `question_order`).
- `question_order > 0`; `points >= 0`.
- Tipe question hanya dari code set yang didukung evaluator.
- Question pada assessment published tidak dapat diubah in-place; revisi dibuat pada assessment version baru.
- Index (`assessment_id`, `question_order`).

### 5.6 `learning_assessment_options` — Baru

Menyimpan pilihan jawaban dan answer key untuk question objektif. Flag correctness hanya dibaca service grading; tidak dikirim pada endpoint soal sebelum submit.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID pilihan. |
| `question_id` | UUID | FK `learning_assessment_questions.id` | Ya | Pertanyaan pemilik. |
| `option_code` | VARCHAR(40) | — | Ya | Kode pilihan. |
| `option_order` | SMALLINT | — | Ya | Urutan tampil positif. |
| `option_text` | TEXT | — | Ya | Teks pilihan. |
| `is_correct` | BOOLEAN | — | Ya | Kunci jawaban untuk grading server-side; tidak boleh terpapar sebelum submit. |
| `rationale_text` | TEXT | — | Tidak | Penjelasan pilihan; tampil sesuai policy setelah submit. |
| `created_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu dibuat. |

**Constraint dan index:**

- Unique (`question_id`, `option_code`) dan unique (`question_id`, `option_order`).
- `option_order > 0`.
- Minimal satu pilihan benar untuk tipe SINGLE_CHOICE/TRUE_FALSE; MULTIPLE_CHOICE mengikuti validation rule yang disetujui.
- Pilihan pada assessment published immutable.
- Index (`question_id`, `option_order`).
- Jangan membuat endpoint publik yang menserialisasi `is_correct` sebelum attempt disubmit dan grading selesai.

### 5.7 `learning_assessment_attempts` — Baru

Menyimpan sesi pengerjaan assessment oleh seorang pengguna, termasuk status, hasil grading, dan histori attempt.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID attempt. |
| `user_id` | UUID | FK `users.id` PB-02 | Ya | Pemilik attempt. |
| `assessment_id` | UUID | FK `learning_assessments.id` | Ya | Assessment version yang dikerjakan. |
| `attempt_number` | SMALLINT | — | Ya | Nomor urut attempt per user-assessment. |
| `attempt_status` | VARCHAR(20) | — | Ya | `IN_PROGRESS`, `SUBMITTED`, `GRADING`, `GRADED`, `ABANDONED`; `EXPIRED` tidak digunakan pada baseline PB-14. |
| `started_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu attempt dimulai. |
| `last_activity_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu aktivitas terakhir attempt; dipakai untuk expiry 24 jam idle. |
| `submitted_at` | TIMESTAMP WITH TIME ZONE | — | Tidak | Waktu submit. |
| `graded_at` | TIMESTAMP WITH TIME ZONE | — | Tidak | Waktu grading selesai. |
| `points_earned` | DECIMAL(10,2) | — | Tidak | Total poin diperoleh setelah grading. |
| `points_possible` | DECIMAL(10,2) | — | Tidak | Total poin maksimum snapshot. |
| `score_percent` | DECIMAL(5,2) | — | Tidak | Persentase 0–100 setelah grading. |
| `passed` | BOOLEAN | — | Tidak | NULL hanya sebelum grading; setelah grading wajib TRUE/FALSE berdasarkan passing score 70% atau override yang disetujui. |
| `idempotency_key` | VARCHAR(120) | UNIQUE | Ya | Kunci idempotensi saat pembuatan attempt. |
| `submission_idempotency_key` | VARCHAR(120) | UNIQUE | Tidak | Kunci idempotensi submit; diisi sekali saat attempt disubmit. |
| `created_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu dibuat. |
| `updated_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu diperbarui. |

**Constraint dan index:**

- Unique (`user_id`, `assessment_id`, `attempt_number`); attempt number monotonik untuk satu user-assessment version.
- Unique `idempotency_key` untuk create attempt dan unique `submission_idempotency_key` untuk submit attempt; retry submit dengan key yang sama mengembalikan hasil sebelumnya. Setiap attempt hanya boleh memiliki satu final submission key.
- `attempt_number > 0`; score 0–100 bila terisi; points tidak negatif. Attempt count tidak dibatasi pada baseline.
- `SUBMITTED`/`GRADING`/`GRADED` mensyaratkan `submitted_at`; `GRADED` mensyaratkan `graded_at`, `points_possible > 0`, dan `score_percent`.
- `passed` wajib diisi TRUE/FALSE setelah grading berdasarkan default 70% atau override yang disetujui; NULL hanya diperbolehkan sebelum grading.
- Attempt idle selama 24 jam sejak `last_activity_at` berstatus `ABANDONED`; attempt abandoned tidak dihitung sebagai gagal dan tidak membatasi attempt berikutnya.
- Attempt dengan status final tidak boleh mengubah jawaban melalui API biasa.
- Index (`user_id`, `assessment_id`, `attempt_number DESC`), (`user_id`, `started_at DESC`), (`assessment_id`, `attempt_status`).

### 5.8 `learning_assessment_answers` — Baru

Menyimpan jawaban per question pada satu attempt. Untuk MVP, struktur `answer_payload` menyimpan pilihan ID yang dipilih dalam bentuk JSON terstruktur; backend harus memvalidasi seluruh option ID berasal dari question/assessment version yang sama.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID jawaban. |
| `attempt_id` | UUID | FK `learning_assessment_attempts.id` | Ya | Attempt pemilik jawaban. |
| `question_id` | UUID | FK `learning_assessment_questions.id` | Ya | Question yang dijawab. |
| `answer_payload` | JSONB | — | Ya | Struktur pilihan jawaban; tidak menerima script/HTML atau data di luar skema. |
| `is_correct` | BOOLEAN | — | Tidak | Hasil grading server-side. |
| `points_awarded` | DECIMAL(8,2) | — | Tidak | Poin setelah grading. |
| `answered_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu jawaban disimpan. |
| `graded_at` | TIMESTAMP WITH TIME ZONE | — | Tidak | Waktu jawaban dinilai. |

**Constraint dan index:**

- Unique (`attempt_id`, `question_id`) untuk satu jawaban final/current per soal pada attempt.
- Validasi bahwa `question_id` berasal dari assessment version yang direferensikan oleh `attempt_id`.
- `answer_payload` mengikuti schema per `question_type`; untuk pilihan ganda harus berisi option ID valid dan tidak duplikat.
- `is_correct` dan `points_awarded` hanya diisi oleh grading service; tidak dipercaya dari client.
- Index (`attempt_id`), (`question_id`).
- Setelah attempt final, jawaban bersifat immutable kecuali koreksi admin terkontrol dengan audit PB-30.

## 6. Relasi Antar-Entitas

```text
users (PB-02)
  |--< user_learning_unit_progress
  |--< user_learning_content_progress
  |--< learning_activity_events
  |--< learning_assessment_attempts

learning_units (PB-11)
  |--< learning_unit_versions
          |--< learning_unit_version_contents
          |       |--> education_article_versions (PB-09)
          |       |--> education_video_versions (PB-10)
          |
          |--< learning_assessments
                  |--< learning_assessment_questions
                          |--< learning_assessment_options
                  |
                  |--< learning_assessment_attempts
                          |--< learning_assessment_answers

learning_unit_versions
  |--< user_learning_unit_progress

learning_unit_version_contents
  |--< user_learning_content_progress
  |--< learning_activity_events

PB-12 quota ledger ------> learning_units (consumption only; no progress ownership)
PB-08 dashboard <-------- PB-14 progress summary (read-only)
PB-09/PB-10 --------------> PB-14 activity/resume contract
PB-15/PB-20/PB-13 --------> PB-14 access/entitlement decision contract
PB-30 --------------------> RBAC / audit / retention policy
```

## 7. Completion dan Perhitungan Progress

### 7.1 Komponen Dasar

- `learning_unit_version_contents.is_required` dari PB-11 menentukan apakah artikel/video menjadi komponen wajib.
- Assessment yang `is_required_for_unit_completion = TRUE` menjadi komponen wajib tambahan.
- Komponen supplementary tidak masuk denominator dan tidak menghalangi completion.
- Access grant, quota consumption, page open, video start, atau assessment start bukan bukti completion.

### 7.2 Rumus Agregasi Final PB-14

Setiap komponen wajib memiliki bobot yang sama. Nilai progress unit dihitung dari rata-rata persentase masing-masing komponen wajib:

`progress_percent = SUM(required_component_progress_percent) / required_components_total`

Contoh: artikel 100%, video 80%, dan assessment wajib 0% menghasilkan `(100 + 80 + 0) / 3 = 60%`. Komponen supplementary tidak dihitung. Jika tidak ada komponen wajib, progress unit bernilai 0% dan unit tidak otomatis completed; konfigurasi kurikulum harus diperbaiki di PB-11.

Status `COMPLETED` hanya diberikan jika seluruh komponen wajib bernilai 100%. Untuk assessment wajib yang mensyaratkan kelulusan, komponen hanya 100% setelah minimal satu attempt lulus.

### 7.3 Completion Artikel

- Artikel wajib mencapai `reading_progress_percent >= 90` berdasarkan scroll depth yang dikirim dengan event valid.
- Setelah ambang tercapai, pengguna menekan tombol `Tandai Selesai`; sebelum aksi tersebut, konten tetap `IN_PROGRESS`.
- Aksi selesai harus dicatat dengan timestamp server dan event ID/idempotency key. Membuka artikel atau mengunjungi bagian akhir tanpa aksi konfirmasi tidak otomatis menyelesaikan artikel.

### 7.4 Completion Video

- Video wajib mencapai unique watched coverage minimal 90% dari durasi total media.
- Coverage dihitung dari gabungan segmen media-time yang benar-benar diputar; seek melewati segmen yang belum diputar tidak menambah coverage.
- Buffering dan playback saat tab/aplikasi berada di background tidak menambah coverage. Playback speed yang dipilih pengguna boleh digunakan selama segmen media benar-benar diputar; coverage berdasarkan media-time, bukan wall-clock time.
- `playback_position_seconds` digunakan untuk resume position dan tidak boleh dianggap sebagai total watched coverage.

### 7.5 Completion Assessment

- Passing score default adalah 70% pada setiap assessment version. Override nilai hanya boleh dilakukan reviewer yang berwenang, dengan approval dan audit PB-30.
- Assessment wajib menjadi komponen 100% hanya setelah pengguna memperoleh minimal satu attempt dengan skor >= passing score. Assessment opsional tidak menahan completion unit.
- Untuk tiga modul inti MVP, Product Blueprint menetapkan kuis mini dua soal per modul. Bobot soal default sama kecuali assessment version secara eksplisit mendefinisikan bobot lain.
- Attempt unlimited, tanpa cooldown dan tanpa timer pengerjaan aktif. Attempt tidak aktif selama 24 jam ditandai `ABANDONED`, tidak dianggap gagal, dan pengguna dapat memulai attempt baru.
- Semua attempt disimpan. Hasil terbaik dan hasil terbaru disediakan; status lulus tetap tercatat jika setidaknya satu attempt sudah lulus.

### 7.6 Perubahan Versi Unit dan Assessment

- Progress selalu terikat pada `learning_unit_version_id`; histori versi lama tidak ditimpa.
- Learner yang sudah memulai sebuah versi melanjutkan versi tersebut sampai selesai, termasuk ketika statusnya menjadi `SUPERSEDED`; learner baru diarahkan ke versi published terbaru.
- Jika versi lama diarsipkan karena koreksi kritis, learner diarahkan ke versi published terbaru dan progress versi baru dimulai dari 0%; histori versi lama tetap tersimpan.
- Attempt assessment tetap terikat pada versi assessment saat dibuat. Attempt yang masih aktif dapat diselesaikan pada versi itu sampai 24 jam idle; attempt baru menggunakan versi published terbaru.

## 8. Event, Idempotency, dan Consistency

1. Event memiliki event ID/idempotency key unik yang dibuat producer atau gateway terpercaya.
2. User identity diambil dari sesi/service auth; `user_id` dari client tidak boleh dipercaya.
3. Setiap event memuat canonical unit ID, unit version ID, dan content mapping ID bila spesifik media.
4. `source_event_at` dan `received_at` disimpan terpisah untuk menangani event terlambat/out of order.
5. Event duplicate tidak membuat progress/attempt ganda.
6. Progress percentage dan resume position tidak boleh mundur akibat event lama; reset hanya melalui operasi resmi yang berizin dan diaudit.
7. Assessment submit memakai idempotency key; retry mengembalikan hasil submit sebelumnya.
8. Grading harus menggunakan assessment version yang sama dengan attempt.
9. Kunci jawaban hanya tersedia pada server-side grading service.
10. Event ingestion dapat menggunakan transactional outbox/queue; jika PB-08 tidak tersedia, data progress tetap tersimpan.
11. Kegagalan PB-14 tidak boleh menyebabkan PB-12 membuat konsumsi kuota kedua atau mengubah access decision.
12. Event log append-only; progress table merupakan projection yang dapat dihitung ulang dengan event history sesuai retention policy.

## 9. Data yang Tidak Disimpan PB-14

- Body artikel, binary video, subtitle, transcript, thumbnail, dan streaming manifest.
- Master user, session, consent, role, permission, atau audit log terpusat.
- Canonical learning unit, version kurikulum, dan mapping media.
- Quota window, consumption ledger, subscription, package, payment, order, dan entitlement.
- Profile risk, financial readiness, portfolio, transaksi reksa dana, dan data KYC.
- Password, OTP, session token, access token, playback token, signed URL, atau payment credentials.
- Raw telemetry/device fingerprint yang tidak relevan untuk progress.
- Badge/achievement definitions atau reward ledger sebelum PO menetapkan scope dan owner F-06.

## 10. Retensi, Privasi, dan Keamanan

- Progress, event, jawaban, serta hasil assessment merupakan data aktivitas akun dan harus digunakan untuk tujuan pembelajaran yang dijelaskan kepada pengguna.
- localStorage boleh dipakai untuk demo/mock flow saja; data tersebut bukan source of truth produksi dan tidak membuktikan persistensi lintas perangkat.
- Batasi akses progress/assessment pada pemilik akun dan petugas yang memiliki permission sesuai kebutuhan.
- Jangan pernah mengirim answer key, `is_correct`, atau rationale rahasia sebelum submit/grading sesuai assessment policy.
- Audit perubahan assessment dan koreksi hasil melalui `audit_logs` PB-30; jangan membuat tabel audit paralel.
- Event aktivitas mentah disimpan maksimal 12 bulan sejak `received_at`, lalu dihapus melalui retention job PB-30. Jika akun dihapus lebih dahulu, event yang masih dapat diidentifikasi ke akun tersebut ikut dihapus dalam proses 30 hari.
- Progress, resume position, jawaban, dan hasil assessment personal dipertahankan selama akun aktif. Setelah permintaan penghapusan akun terverifikasi, PB-14 menghapus atau menganonimkan data tersebut maksimal 30 hari, kecuali data tertentu wajib dipertahankan berdasarkan kewajiban hukum yang sah.
- Simpan hanya metadata event yang diperlukan; payload harus allowlisted dan dibatasi ukurannya.
- Event, attempt, answer, dan progress menggunakan FK `ON DELETE RESTRICT` sampai proses retention/anonymization terkoordinasi.
- Event dengan `source_event_at` lebih dari 7 hari sebelum `received_at` ditolak dengan `rejection_code = STALE_EVENT`; retry memakai event ID yang sama tetap idempotent.
- Activity event raw dipertahankan 12 bulan; data personal progress/assessment selama akun aktif, dengan deletion/anonymization maksimal 30 hari setelah permintaan akun terverifikasi kecuali legal hold.

## 11. Dampak terhadap Database Terpusat dan Migration Plan

| Modul | Dampak |
|---|---|
| `users` PB-02 | FK `user_id`; tidak mengubah master user. |
| `user_sessions` PB-03 | Validasi autentikasi; tidak menyimpan session token ulang. |
| `learning_units` / `learning_unit_versions` PB-11 | FK ke canonical curriculum; tidak membuat unit/versi baru. |
| `learning_unit_version_contents` PB-11 | FK content mapping; `is_required` menjadi input agregasi. |
| `education_article_versions` PB-09 | Event/resume reference saja; tidak menyimpan body artikel. |
| `education_video_versions` PB-10 | Event/resume reference saja; tidak menyimpan media file. |
| PB-12 | Kuota dan access decision tetap milik PB-12; hanya menerima event/activity reference. |
| PB-13/PB-16/PB-20 | Hak akses Level 3/entitlement tetap milik modul tersebut. |
| PB-08 | Baca summary progress; tidak menjadi source of truth progress. |
| PB-30 | RBAC, audit, policy, dan retention governance. |

### Migration Dependency

1. Pastikan migration PB-02 `users` dan PB-03 auth/session sudah tersedia.
2. Pastikan migration PB-09/PB-10 media version serta PB-11 `learning_units`, `learning_unit_versions`, dan `learning_unit_version_contents` tersedia.
3. Buat `user_learning_unit_progress` dan `user_learning_content_progress` dengan unique constraints/FK.
4. Buat `learning_activity_events` serta index/dedupe strategy; pertimbangkan partitioning sesuai volume.
5. Buat `learning_assessments`, `learning_assessment_questions`, dan `learning_assessment_options` dengan workflow/versioning constraints.
6. Buat `learning_assessment_attempts` dan `learning_assessment_answers` serta status transitions/idempotency.
7. Integrasikan event contract dari PB-09/PB-10/PB-12 dan entitlement/access decision dari PB-11/PB-12/PB-13/PB-15/PB-20.
8. Integrasikan read API ke PB-08.
9. Seed assessment dengan default passing score 70%, unlimited attempts, tanpa timer aktif; tiga modul inti MVP menggunakan dua soal per modul. Isi `passed` setelah grading selalu TRUE/FALSE.
10. Implementasikan completion artikel 90% + tombol Tandai Selesai, video 90% unique watched coverage, equal weighting komponen wajib, late-event 7 hari, dan idle attempt 24 jam.
11. Implementasikan retensi raw event 12 bulan dan deletion/anonymization personal data maksimal 30 hari setelah permintaan terverifikasi, subject to lawful retention.

### Central Schema / Prisma Notes

- Definisikan seluruh model PB-14 pada satu schema terpusat, bukan schema terpisah per fitur.
- Gunakan relation ke model existing `User`, `LearningUnit`, `LearningUnitVersion`, dan `LearningUnitVersionContent` sesuai nama canonical di repository.
- Gunakan enum atau controlled string code untuk status/type; jangan memakai free-form string untuk status transisi.
- Published assessment/answer key immutable; edit dilakukan dengan membuat version baru. Attempt aktif tetap mengacu pada versi yang direferensikan saat dibuat.
- Pastikan unique/index constraints di ORM benar-benar dibuat pada DB migration, termasuk composite unique keys.
- Hindari menambahkan duplicate models untuk article/video, quota, subscription, entitlement, atau audit.

## 12. Kontrak Data/API yang Disarankan

### 12.1 Progress Summary Response (Konseptual)

```json
{
  "learningUnitId": "uuid",
  "learningUnitVersionId": "uuid",
  "status": "IN_PROGRESS",
  "progressPercent": 50.0,
  "requiredComponentsCompleted": 1,
  "requiredComponentsTotal": 2,
  "lastActivityAt": "server-timestamp",
  "completedAt": null,
  "contents": [
    {
      "contentMappingId": "uuid",
      "contentType": "ARTICLE",
      "status": "COMPLETED",
      "progressPercent": 100.0,
      "resumeAnchor": null
    },
    {
      "contentMappingId": "uuid",
      "contentType": "VIDEO",
      "status": "IN_PROGRESS",
      "progressPercent": 0.0,
      "resumePositionSeconds": 75
    }
  ]
}
```

### 12.2 Assessment Question Response (Konseptual)

```json
{
  "assessmentId": "uuid",
  "title": "Kuis Pemahaman",
  "questions": [
    {
      "questionId": "uuid",
      "questionType": "SINGLE_CHOICE",
      "questionText": "Contoh pertanyaan",
      "options": [
        {"optionId": "uuid", "label": "Pilihan A"},
        {"optionId": "uuid", "label": "Pilihan B"}
      ]
    }
  ]
}
```

Response publik tidak boleh menyertakan `is_correct`, answer key, poin rahasia, maupun rationale yang belum boleh ditampilkan.

### 12.3 Assessment Result Response (Konseptual)

```json
{
  "attemptId": "uuid",
  "attemptStatus": "GRADED",
  "pointsEarned": 1,
  "pointsPossible": 2,
  "scorePercent": 50.0,
  "passed": false,
  "passStatus": "FAILED",
  "submittedAt": "server-timestamp",
  "gradedAt": "server-timestamp"
}
```

Contoh payload ilustratif: skor 50% berada di bawah default passing score 70%, sehingga `passed = false`.

## 13. Keputusan Produk dan Baseline Implementasi PB-14

Seluruh keputusan berikut menjadi baseline umum PB-14 untuk MVP. Perubahan setelah dokumen ini disetujui harus melalui change control, versioning konfigurasi, dan audit sesuai kewenangan PB-30.

| ID | Area | Keputusan Baseline | Status |
|---|---|---|---|
| DEC-14-01 | Completion artikel | Scroll depth ≥90% dan aksi `Tandai Selesai`. | Ditetapkan |
| DEC-14-02 | Completion video | Unique watched coverage ≥90%; seek skip, buffering, dan background playback tidak dihitung. | Ditetapkan |
| DEC-14-03 | Rumus progress unit | Equal weighting untuk semua komponen wajib; supplementary dikecualikan. | Ditetapkan |
| DEC-14-04 | Unit version change | Learner melanjutkan versi yang dimulai selama tersedia, termasuk saat `SUPERSEDED`; jika versi lama diarsipkan karena koreksi kritis, learner berpindah ke versi published terbaru dari progress 0%; histori lama dipertahankan. | Ditetapkan |
| DEC-14-05 | Passing score | Default 70%; override memerlukan reviewer approval dan audit. | Ditetapkan |
| DEC-14-06 | Attempt/retake | Unlimited, tanpa cooldown; semua attempt disimpan; pass tetap melekat jika setidaknya satu attempt lulus. | Ditetapkan |
| DEC-14-07 | Format assessment MVP | Kuis objektif; tiga modul inti mengikuti blueprint dua soal per modul. | Ditetapkan |
| DEC-14-08 | Attempt timeout | Tanpa timer saat aktif; 24 jam idle menjadi `ABANDONED`, bukan gagal. | Ditetapkan |
| DEC-14-09 | Badge/achievement F-06 | Tidak termasuk PB-14 MVP; completion/hasil kuis disediakan untuk integrasi. Badge dan gated unlock memerlukan scope/backlog tersendiri. | Out of scope PB-14 |
| DEC-14-10 | Anonymous progress | Visitor dapat membaca Level 1; progress/assessment persisten hanya setelah login dan tidak ada auto-link aktivitas anonim. | Ditetapkan |
| DEC-14-11 | Late event | Event diterima jika tidak lebih dari 7 hari sejak `source_event_at`; selebihnya `STALE_EVENT`. | Ditetapkan |
| DEC-14-12 | Retention/privacy | Raw event 12 bulan; data personal selama akun aktif; deletion/anonymization maksimal 30 hari setelah permintaan terverifikasi, kecuali lawful retention. | Baseline ditetapkan, tunduk pada policy privacy |
| DEC-14-13 | Demo vs production | localStorage hanya demo; backend persisten untuk production/BR-19. | Ditetapkan |
| DEC-14-14 | Assessment version change | Attempt aktif tetap pada versi awal sampai selesai atau 24 jam idle; attempt baru memakai versi published terbaru. | Ditetapkan |

**Dependensi integrasi (bukan open decision):** kontrak event PB-09/PB-10, canonical unit PB-11, kuota PB-12, akses Level 3 PB-13/PB-16/PB-20, dashboard PB-08, dan governance PB-30 wajib mengacu pada identifier serta status yang sama.

## 14. Definition of Done

- Delapan entitas PB-14 terdefinisi lengkap dan relasi ke PB-02/PB-11 valid.
- Progress user/unit version dan media dapat dibaca lintas sesi/perangkat.
- Event append-only dan idempotent; retry/out-of-order tidak membuat progress ganda atau mundur.
- Completion hanya terjadi setelah komponen wajib serta assessment wajib memenuhi policy.
- Quiz/assessment version immutable setelah publish dan answer key tidak terekspos.
- Attempt, answer, grade, score, pass status berdasarkan default 70%/override, dan retake history konsisten.
- PB-08, PB-09, PB-10, PB-12/PB-13 dapat mengintegrasikan event/read APIs tanpa duplicate source of truth.
- Baseline completion, passing score, attempt, version, anonymous, event, dan retention policy PB-14 telah diterapkan serta diuji end-to-end.
- Index, FK, unique constraints, audit, privacy, dan retention telah diuji.

## 15. Referensi dan Traceability

- PRD OrcaPedia v1.0: §4.2 (Learning start/completion, video completion, assessment completion/pass metrics), §5.2–§5.4 (Education Center/learning access), §5.10 (admin mengelola kuis), §6 (PB-14 dan Phase 1), §7.2 BR-05, §7.3 BR-11–BR-20, §8.3 dan §8.5.
- Product Blueprint & Master Guideline v3.0: F-04 (3 modul inti, kuis mini kelulusan), F-06 (badge/gated unlock perlu keputusan owner), roadmap Hari 2 (kuis mini 2 soal per modul).
- PB-09 DT-09/UF-09/US-09: artikel dan versi editorial.
- PB-10 DT-10/UF-10/US-10: video, playback, resume integration, serta activity event.
- PB-11 DT-11: canonical learning unit/version/media mapping dan `is_required`.
- PB-12 DT-12: quota consumption/access decision terpisah dari learning progress/completion.
- PB-30 DT-30: RBAC, audit, policy, dan system management.

## 16. Catatan untuk Role Terkait

### Backend Developer
- Implementasikan event consumer/progress service serta assessment grading server-side.
- Pertahankan idempotency dan transaction integrity.
- Jangan expose answer key; jangan percaya score/pass dari client.

### Database Developer
- Implementasikan 8 tabel dengan FK/unique/index sesuai central schema.
- Gunakan migration berurutan setelah PB-02/PB-09/PB-10/PB-11.
- Jangan membuat tabel progress di PB-09/PB-10 atau tabel kuota/subscription duplikat.

### Frontend Developer
- Gunakan API PB-14 untuk progress/resume/assessment; jangan jadikan localStorage sebagai source of truth.
- Untuk artikel, sediakan tombol Tandai Selesai setelah scroll depth 90%; untuk video, kirim watched segment yang tervalidasi.
- Tampilkan hasil berdasarkan default passing score 70% atau override yang telah disetujui; jangan menerima status lulus dari client.

### QA / Tester
- Uji event duplicate, late, out-of-order; multi-device; content/unit version change; completion; assessment submit/retake; answer tampering; and concurrency.
- Validasi event akses PB-12 bukan completion.

### Product Owner / Domain Reviewer / Compliance
- Putuskan completion, pass, attempt, badge, anonymous progress, retention, dan policy versioning sebelum production.
