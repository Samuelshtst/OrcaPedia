# DT-10: Database Requirement — Education Video Management

## 1. Identitas Dokumentasi

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-10 |
| ID Product Backlog | PB-10 |
| ID User Story | US-10 |
| ID User Flow | UF-10 |
| Nama fitur | Education Video Management |
| Urutan prioritas | 11 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 |
| Keputusan kebutuhan database | Perlu |
| Database utama | Central relational database / schema terpusat OrcaPedia |
| Penyimpanan media | Object storage/video hosting provider yang ditetapkan pada technical specification |
| Sumber utama | PRD OrcaPedia v1.0; Master Product Backlog 30 PB; DT-08; DT-09; DT-30; US-10; UF-10 |

## 2. Tujuan Dokumentasi

Dokumen ini menjelaskan kebutuhan penyimpanan PB-10 untuk identitas video, versi editorial, referensi aset streaming, metadata pemrosesan media, relasi ke taxonomy topik bersama, subtitle/caption/transkrip, dan sumber/hak penggunaan. Tujuannya memastikan video yang ditampilkan adalah versi publikasi yang sah, asetnya siap disajikan, hak akses telah diperiksa oleh modul pemilik, dan histori editorial dapat ditelusuri.

PB-10 menjadi source of truth untuk data video dan versi editorial video. PB-10 bukan source of truth untuk user/session, taxonomy topik, canonical learning unit, profil risiko, learning path, kuota, subscription, entitlement, payment, learning progress, completion, RBAC, atau audit log.

File video, thumbnail, subtitle, caption, dan transkrip tidak disimpan sebagai binary pada relational database. Database hanya menyimpan metadata, provider/asset reference, status pemrosesan, dan storage key. Playback URL/token sementara dibuat atau diminta saat playback dan tidak menjadi permanent public URL.

## 3. Keputusan Kebutuhan Database

### 3.1. Keputusan: Perlu

PB-10 memerlukan database karena sistem harus menyimpan dan mengelola:

1. Identitas stabil setiap video edukasi dan slug halaman detail.
2. Versi editorial video agar revisi tidak menimpa versi publikasi aktif.
3. Metadata konten: judul, ringkasan, level, durasi, thumbnail, dan tanggal publikasi/pembaruan.
4. Referensi aset video pada object storage/video hosting provider.
5. Resume position yang diminta dari PB-14 saat pengguna memilih Lanjutkan, tanpa menyimpan posisi tersebut sebagai data PB-10.
6. Status processing media agar video yang belum siap tidak dapat dipublikasikan sebagai konten yang dapat diputar.
7. Relasi versi video terhadap taxonomy topik bersama dari PB-09.
8. Subtitle, caption, dan/atau transkrip per versi jika tersedia.
9. Referensi sumber, atribusi, dan dasar/hak penggunaan media eksternal.
10. Metadata owner, author, reviewer, workflow editorial, sponsorship disclosure, dan timestamp.
11. Status publikasi serta metadata yang dibutuhkan untuk integrasi dengan PB-08, PB-11–PB-14, dan PB-30 tanpa menyalin data milik modul lain.


### 3.2. Entitas Baru Milik PB-10

| Entitas | Status | Fungsi |
|---|---|---|
| `education_videos` | Baru | Identitas stabil video, slug, owner, dan status induk. |
| `education_video_versions` | Baru | Snapshot versi editorial, metadata pembelajaran, asset reference, processing status, reviewer, dan status publikasi. |
| `education_video_version_topics` | Baru | Mapping many-to-many antara versi video dan taxonomy `education_topics` milik PB-09. |
| `education_video_version_text_tracks` | Baru | Metadata subtitle, caption, dan transcript per versi; file track berada di storage/provider. |
| `education_video_sources` | Baru | Referensi sumber, atribusi, dan dasar/hak penggunaan media per versi. |

### 3.3. Entitas Existing yang Digunakan Kembali

| Entitas/Domain | Pemilik | Penggunaan oleh PB-10 |
|---|---|---|
| `users` | PB-02 | FK owner, creator, author, reviewer, dan petugas editorial; tidak membuat user baru. |
| `user_sessions` | PB-03 | Validasi sesi petugas/pengguna melalui auth service; tidak membuat session table baru. |
| `admin_roles`, `admin_permissions`, `admin_user_roles`, `admin_role_permissions` | PB-30 | RBAC; seed permission video pada katalog permission yang sama setelah disetujui. |
| `audit_logs` | PB-30 | Audit create/update/processing/review/publish/archive; tidak dibuat tabel audit baru. |
| `education_topics` | PB-09 | Master taxonomy bersama artikel dan video; PB-10 hanya membuat junction mapping. |
| `education_articles`, `education_article_versions` | PB-09 | Tidak digunakan untuk menyimpan video; artikel tetap dikelola PB-09 dan dapat digabung melalui kurikulum. |
| `learning_path_templates`, `learning_path_template_items`, `user_learning_path_assignments` | PB-08 | Dapat mengarahkan pengguna ke video melalui canonical learning unit; PB-10 tidak menyusun personal ranking katalog. |
| `learning_units` | PB-11–PB-13 (canonical curriculum entity) | Referensi kurikulum yang menghubungkan satu atau lebih content media; PB-10 tidak membuat learning unit. |
| Access decision/entitlement Level 1–3 | PB-11–PB-13/PB-15–PB-20 | Memutuskan full/preview/locked; tidak disimpan sebagai entitlement lokal PB-10. |
| Quota/consumption Level 2 | PB-12 | Menghitung unit pembelajaran sesuai BR-12–BR-14 dan BR-20; tidak ada counter lokal PB-10. |
| Learning progress/resume/completion/assessment | PB-14 | Menerima event playback dan menjadi source of truth progres; PB-10 tidak membuat tabel progress. |
| Sponsorship disclosure | PB-30 | Menyediakan disclosure reference yang sudah disetujui; detail disclosure tidak diduplikasi. |
| Video asset binary dan streaming manifest | Provider/object storage | Menyimpan dan menyajikan file; database PB-10 hanya menyimpan reference/metadata. |

### 3.4. Data yang Tidak Dibuat Ulang oleh PB-10

1. `users`, `user_sessions`, user consent, profil risiko, dan financial readiness.
2. Master `education_topics`; gunakan PB-09 sebagai single source of truth.
3. `learning_units`, `learning_path_template_items`, atau tabel duplikat kurikulum; canonical learning unit ditetapkan PB-11–PB-13.
4. Tabel artikel, body artikel, versi artikel, dan article sources milik PB-09.
5. Tabel entitlement, subscription, payment, pembelian satuan, order, atau quota ledger.
6. Tabel `user_learning_progress`, `video_playback_progress`, resume position, quiz, assessment, atau completion milik PB-14.
7. Tabel `admin_roles`, `admin_permissions`, `audit_logs`, dan disclosure sponsor milik PB-30.
8. File video, subtitle, caption, transcript, thumbnail, atau manifest sebagai binary/blob pada relational database.
9. Tabel playback session/token permanen; token playback sementara tidak disimpan sebagai data akses jangka panjang.
10. Tabel watch history/rating/comment/social interaction yang belum ditetapkan dalam PRD.

## 4. Data yang Dibutuhkan Fitur

### 4.1. Data Identitas Video

- Video ID (UUID), video code unik, slug unik.
- Owner/penanggung jawab konten dan creator record.
- Status video induk (`DRAFT`, `PUBLISHED`, `ARCHIVED`).
- Waktu dibuat, diperbarui, publikasi terakhir, dan pengarsipan.

### 4.2. Data Versi Video

- Version ID, video ID, version number.
- Judul, ringkasan/excerpt, klasifikasi level `LEVEL_1`, `LEVEL_2`, `LEVEL_3`.
- Durasi dalam detik, thumbnail/poster storage key.
- Hosting provider code, provider asset ID/reference, delivery mode, dan asset storage key jika diperlukan.
- Preview asset reference atau preview duration bila kebijakan preview video ditetapkan dan provider mendukung.
- Processing status (`PENDING`, `PROCESSING`, `READY`, `FAILED`, atau `NOT_REQUIRED` sesuai metode delivery yang disetujui).
- Workflow status (`DRAFT`, `IN_REVIEW`, `APPROVED`, `REJECTED`, `PUBLISHED`, `SUPERSEDED`).
- Author, reviewer, catatan review, timestamp submit/review/publish, created/updated.
- Sponsorship flag dan reference disclosure PB-30 bila relevan.

### 4.3. Data Taxonomy dan Relasi Topik

- Topic ID/kode dari `education_topics` PB-09.
- Relasi versi video terhadap satu atau lebih topic.
- Penanda topik utama dan urutan tampilan.
- Topic aktif/inaktif tetap mengikuti master PB-09.

### 4.4. Data Subtitle/Caption/Transkrip

- Track ID, video version ID.
- Track type: `SUBTITLE`, `CAPTION`, atau `TRANSCRIPT` (final code set ditetapkan pada technical specification).
- Language code, format track, storage key/provider track reference.
- Track status dan default flag.
- Waktu dibuat/diperbarui.

### 4.5. Data Sumber dan Hak Penggunaan

- Jenis sumber, judul/nama sumber, penerbit/pemilik, URL atau storage reference.
- Basis hak penggunaan (misalnya owned, licensed, authorized embed, atau kategori lain yang disetujui legal/PO).
- Reference dokumen izin/lisensi atau kontrak bila diperlukan.
- Attribution text, periode hak penggunaan jika mempunyai tanggal berlaku.
- Petugas yang memverifikasi dan timestamp verifikasi.

### 4.6. Data yang Dibaca dari Modul Lain

| Data | Source | Keterangan |
|---|---|---|
| Identitas/sesi pengguna | PB-02/PB-03 | Untuk access decision dan editorial authentication bila diperlukan; tidak diduplikasi. |
| Topik | PB-09 `education_topics` | Master yang sama untuk artikel/video. |
| Learning path video reference | PB-08 | Digunakan bila pengguna membuka video dari item path; PB-10 tidak menyusun ranking/personal relevancy. |
| Learning unit/kurikulum | PB-11–PB-13 | Menetapkan apakah video standalone atau satu unit terintegrasi dengan artikel. |
| Access decision Level 1 | PB-11 | Gratis unlimited sesuai BR-11. |
| Quota Level 2 | PB-12 | Access/consumption decision; tidak disimpan sebagai counter lokal. |
| Entitlement Level 3 | PB-13/PB-16–PB-20 | Preview/full access decision; tidak disimpan sebagai hak akses lokal. |
| Playback progress/resume/completion | PB-14 | PB-10 meminta resume position saat pengguna melanjutkan dan mengirim event; PB-14 menjadi source of truth tanpa tabel progress lokal. |
| Admin permission/audit | PB-30 | RBAC dan audit terpusat. |
| Sponsorship disclosure | PB-30 | Reference dan status disclosure; bukan master lokal. |

## 5. Entitas/Tabel Database

### 5.1. Tabel `education_videos` — Baru

Menyimpan identitas stabil video. Isi/metadata versi, asset reference, dan workflow editorial disimpan di tabel versi agar revisi baru tidak menimpa versi publikasi aktif.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID video. |
| `video_code` | VARCHAR(80) | UNIQUE | Ya | Kode video stabil dan unik. |
| `slug` | VARCHAR(220) | UNIQUE | Ya | URL-friendly identifier; lowercase dan tervalidasi. |
| `owner_user_id` | UUID | FK `users.id` | Ya | Pemilik/penanggung jawab konten sesuai BR-49. |
| `publication_status` | VARCHAR(20) | — | Ya | `DRAFT`, `PUBLISHED`, `ARCHIVED`; `IN_REVIEW` dikelola pada versi. |
| `created_by_user_id` | UUID | FK `users.id` | Ya | Petugas pembuat record video. |
| `last_published_at` | TIMESTAMP | — | Tidak | Waktu publikasi versi terakhir yang berhasil. |
| `archived_at` | TIMESTAMP | — | Tidak | Waktu video diarsipkan. |
| `created_at` | TIMESTAMP | — | Ya | Waktu record dibuat. |
| `updated_at` | TIMESTAMP | — | Ya | Waktu record terakhir diperbarui. |

**Constraint dan index:**

- `video_code` dan `slug` unik secara case-insensitive sesuai kemampuan DB/collation.
- `publication_status` hanya menerima code set yang disetujui.
- `publication_status = 'PUBLISHED'` mensyaratkan minimal satu versi video berstatus `PUBLISHED` dan asset delivery layak.
- `publication_status = 'ARCHIVED'` mensyaratkan `archived_at` terisi.
- Index (`publication_status`, `last_published_at DESC`) untuk katalog.
- Index `owner_user_id` untuk dashboard editorial.
- Gunakan `ON DELETE RESTRICT` terhadap user owner/creator; record historis tidak dihapus hanya karena user nonaktif.

### 5.2. Tabel `education_video_versions` — Baru

Menyimpan metadata aktual dan histori revisi video. Setiap perubahan material pada video yang telah dipublikasikan menghasilkan versi baru. Versi published tidak boleh diubah in-place.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID versi video. |
| `video_id` | UUID | FK `education_videos.id` | Ya | Video induk. |
| `version_number` | INTEGER | — | Ya | Nomor versi positif dan berurutan per video. |
| `title` | VARCHAR(250) | — | Ya | Judul untuk versi ini. |
| `excerpt` | VARCHAR(600) | — | Ya | Ringkasan untuk kartu/detail/preview sesuai policy. |
| `education_level_code` | VARCHAR(20) | — | Ya | `LEVEL_1`, `LEVEL_2`, atau `LEVEL_3`; metadata kurikulum, bukan entitlement. |
| `duration_seconds` | INTEGER | — | Tidak | Durasi video dalam detik; diverifikasi dari provider/asset metadata sebelum publish jika provider menyediakannya. |
| `thumbnail_storage_key` | VARCHAR(500) | — | Tidak | Reference thumbnail/poster pada object storage; bukan binary database. Dapat diwajibkan melalui editorial policy. |
| `hosting_provider_code` | VARCHAR(80) | — | Tidak | Kode provider hosting/streaming yang disetujui; nilai final ditetapkan di konfigurasi/tech-stack. |
| `delivery_mode` | VARCHAR(30) | — | Ya | Metode penyajian, misalnya managed streaming atau approved embed; code set final ditetapkan Arsitek/PO. |
| `provider_asset_reference` | VARCHAR(500) | — | Tidak | ID aset stabil pada provider, bukan playback URL bertoken. |
| `source_storage_key` | VARCHAR(500) | — | Tidak | Reference file sumber jika file disimpan pada object storage sebelum/selama processing. |
| `preview_asset_reference` | VARCHAR(500) | — | Tidak | Reference aset/segmen preview khusus bila kebijakan dan provider mendukung. |
| `preview_duration_seconds` | INTEGER | — | Tidak | Durasi preview yang disetujui; tidak boleh melebihi durasi konten penuh. |
| `media_processing_status` | VARCHAR(20) | — | Ya | `PENDING`, `PROCESSING`, `READY`, `FAILED`, `NOT_REQUIRED`; final state transition bergantung provider/delivery mode. |
| `processing_started_at` | TIMESTAMP | — | Tidak | Waktu processing mulai. |
| `processing_completed_at` | TIMESTAMP | — | Tidak | Waktu processing selesai/ready atau gagal. |
| `processing_failure_code` | VARCHAR(100) | — | Tidak | Kode kegagalan aman dari provider; jangan simpan secret/raw credential. |
| `version_status` | VARCHAR(20) | — | Ya | `DRAFT`, `IN_REVIEW`, `APPROVED`, `REJECTED`, `PUBLISHED`, `SUPERSEDED`. |
| `author_user_id` | UUID | FK `users.id` | Ya | Pembuat versi/konten. |
| `reviewed_by_user_id` | UUID | FK `users.id` | Tidak | Reviewer yang memutuskan review. |
| `review_notes` | VARCHAR(2000) | — | Tidak | Catatan approval/rejection/revisi. |
| `submitted_at` | TIMESTAMP | — | Tidak | Waktu versi diajukan review. |
| `reviewed_at` | TIMESTAMP | — | Tidak | Waktu review dilakukan. |
| `published_at` | TIMESTAMP | — | Tidak | Waktu versi dipublikasikan. |
| `is_sponsored` | BOOLEAN | — | Ya | Default `FALSE`; true bila video disponsori dan harus diungkapkan. |
| `sponsor_disclosure_reference` | VARCHAR(160) | External reference PB-30 | Tidak | Reference disclosure approved milik PB-30; wajib jika `is_sponsored = TRUE`. |
| `created_at` | TIMESTAMP | — | Ya | Waktu versi dibuat. |
| `updated_at` | TIMESTAMP | — | Ya | Waktu versi draft terakhir diperbarui. |

**Constraint dan index:**

- Unique (`video_id`, `version_number`).
- `version_number > 0`; `duration_seconds IS NULL OR duration_seconds > 0`.
- `preview_duration_seconds IS NULL OR preview_duration_seconds > 0` dan bila durasi penuh diketahui, preview duration tidak boleh melebihi durasi penuh.
- `education_level_code` hanya menerima `LEVEL_1`, `LEVEL_2`, `LEVEL_3`.
- `media_processing_status` dan `version_status` hanya menerima code set yang ditetapkan.
- Status `IN_REVIEW` mensyaratkan `submitted_at` dan metadata minimum terpenuhi.
- Status `APPROVED`/`REJECTED` mensyaratkan `reviewed_by_user_id` dan `reviewed_at` terisi.
- Status `PUBLISHED` mensyaratkan versi sudah approved, `published_at` terisi, serta `media_processing_status = READY` atau `NOT_REQUIRED` untuk delivery mode eksternal yang sudah tervalidasi.
- Partial unique index untuk satu versi berstatus `PUBLISHED` per `video_id` pada satu waktu.
- `is_sponsored = TRUE` mensyaratkan `sponsor_disclosure_reference` terisi dan dapat diverifikasi PB-30 sebelum publish.
- Published dan superseded version bersifat immutable; koreksi menghasilkan versi baru.
- Index (`video_id`, `version_number DESC`), (`version_status`, `submitted_at`), (`education_level_code`, `version_status`), (`media_processing_status`), dan (`published_at DESC`).
- FK `video_id`, `author_user_id`, `reviewed_by_user_id` menggunakan `ON DELETE RESTRICT`.

**Catatan arsitektur media:** `provider_asset_reference`/`source_storage_key` merupakan referensi stabil. Jangan menyimpan signed playback URL, token, atau manifest URL sementara sebagai canonical field. Credential provider disimpan pada secret manager/environment, bukan pada tabel ini.

### 5.3. Tabel `education_video_version_topics` — Baru

Junction many-to-many antara versi video dan master `education_topics` milik PB-09. PB-10 tidak memiliki tabel master topic sendiri.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `video_version_id` | UUID | PK/FK `education_video_versions.id` | Ya | Versi video yang terkait; bagian dari composite PK. |
| `topic_id` | UUID | PK/FK `education_topics.id` | Ya | Topic dari PB-09; bagian dari composite PK. |
| `is_primary` | BOOLEAN | — | Ya | Menandai satu topik utama pada versi video. |
| `display_order` | SMALLINT | — | Ya | Urutan tampilan topik non-negatif. |
| `created_at` | TIMESTAMP | — | Ya | Waktu relasi dibuat. |

**Constraint dan index:**

- Composite PK (`video_version_id`, `topic_id`) mencegah relasi duplikat.
- Maksimal satu topik utama per versi video, dengan partial unique index/constraint sesuai DB.
- `display_order >= 0`.
- Index (`topic_id`, `video_version_id`) untuk filter katalog per topic.
- FK `topic_id` mengarah ke `education_topics.id` PB-09 dengan `ON DELETE RESTRICT`.
- Topic `INACTIVE`/`ARCHIVED` tidak digunakan untuk versi baru, tetapi mapping versi historis tetap dipertahankan.

### 5.4. Tabel `education_video_version_text_tracks` — Baru

Menyimpan metadata file subtitle, caption, atau transkrip. File track berada pada object storage/provider, sedangkan database menyimpan referensi dan metadata.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID track. |
| `video_version_id` | UUID | FK `education_video_versions.id` | Ya | Versi video pemilik track. |
| `track_type` | VARCHAR(20) | — | Ya | `SUBTITLE`, `CAPTION`, atau `TRANSCRIPT`; code set final disetujui PO/Arsitek. |
| `language_code` | VARCHAR(20) | — | Ya | Kode bahasa, disarankan standar BCP-47. |
| `track_format` | VARCHAR(20) | — | Ya | Misalnya `VTT`, `SRT`, `TXT`, atau format lain yang didukung provider. |
| `storage_key` | VARCHAR(500) | — | Tidak | Reference file pada object storage; jangan menyimpan binary file di database. |
| `provider_track_reference` | VARCHAR(500) | — | Tidak | Reference track pada video hosting provider bila di-host provider. |
| `track_status` | VARCHAR(20) | — | Ya | `DRAFT`, `READY`, `PUBLISHED`, `INVALID`, `ARCHIVED`. |
| `is_default` | BOOLEAN | — | Ya | Default `FALSE`; hanya satu default per bahasa/jenis track sesuai policy. |
| `created_by_user_id` | UUID | FK `users.id` | Tidak | Petugas yang menambahkan track. |
| `created_at` | TIMESTAMP | — | Ya | Waktu record dibuat. |
| `updated_at` | TIMESTAMP | — | Ya | Waktu diperbarui. |

**Constraint dan index:**

- Minimal salah satu dari `storage_key` atau `provider_track_reference` wajib terisi.
- `track_type`, `track_format`, dan `track_status` harus menggunakan code set yang disetujui.
- Unique track identity mengikuti kombinasi versi, jenis, bahasa, dan format/reference agar upload ulang tidak menggandakan track.
- Maksimal satu `is_default = TRUE` pada kombinasi `video_version_id`, `track_type`, dan `language_code`, sesuai dukungan DB.
- Hanya track berstatus `PUBLISHED` yang diberikan kepada player publik.
- Index (`video_version_id`, `track_status`), (`language_code`, `track_type`).
- FK versi dan creator menggunakan `ON DELETE RESTRICT`.

### 5.5. Tabel `education_video_sources` — Baru

Menyimpan referensi sumber/asal media, atribusi, dan hak penggunaan pada setiap versi video. Struktur ini diperlukan agar video yang memakai footage, musik, gambar, data, embed, atau aset eksternal dapat ditelusuri sebelum publikasi. Detail legal final dan daftar code basis hak penggunaan wajib disetujui PO/Compliance.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID sumber/rights record. |
| `video_version_id` | UUID | FK `education_video_versions.id` | Ya | Versi video yang menggunakan sumber/aset. |
| `source_type` | VARCHAR(30) | — | Ya | Misalnya `INTERNAL_PRODUCTION`, `EXTERNAL_MEDIA`, `DATA_PROVIDER`, `AUTHORIZED_EMBED`, `OTHER`; daftar final disetujui PO. |
| `source_title` | VARCHAR(250) | — | Ya | Nama aset, media, dokumen, atau sumber. |
| `publisher_name` | VARCHAR(180) | — | Tidak | Organisasi/pemilik/penerbit sumber. |
| `source_url` | VARCHAR(1500) | — | Tidak | URL sumber/halaman asal jika tersedia dan aman. |
| `source_storage_reference` | VARCHAR(500) | — | Tidak | Storage reference internal jika sumber merupakan dokumen/berkas internal. |
| `rights_basis_code` | VARCHAR(40) | — | Ya | Code basis hak penggunaan yang disetujui Legal/PO, misalnya owned/licensed/authorized usage; jangan hardcode daftar final sebelum keputusan. |
| `rights_reference` | VARCHAR(500) | — | Tidak | Reference kontrak/lisensi/izin/dokumen pendukung. |
| `valid_from` | TIMESTAMP | — | Tidak | Awal masa berlaku izin jika ada. |
| `valid_until` | TIMESTAMP | — | Tidak | Akhir masa berlaku izin jika ada. |
| `attribution_text` | VARCHAR(1000) | — | Tidak | Redaksi atribusi yang harus ditampilkan bila disyaratkan. |
| `verified_by_user_id` | UUID | FK `users.id` | Tidak | Petugas yang memverifikasi sumber/hak penggunaan. |
| `verified_at` | TIMESTAMP | — | Tidak | Waktu verifikasi. |
| `created_at` | TIMESTAMP | — | Ya | Waktu record dibuat. |

**Constraint dan index:**

- Minimal salah satu dari `source_url` atau `source_storage_reference` terisi, kecuali jenis sumber internal yang mempunyai mekanisme bukti lain yang disetujui.
- Jika `valid_from` dan `valid_until` terisi, `valid_until` harus lebih besar dari `valid_from`.
- `rights_basis_code` harus berada pada daftar code set yang disetujui.
- Publish harus diblokir jika hak penggunaan tertentu wajib diverifikasi tetapi belum mempunyai `verified_by_user_id`/`verified_at` atau `rights_reference` sesuai policy.
- Index (`video_version_id`), (`rights_basis_code`, `valid_until`).
- FK versi dan verifier menggunakan `ON DELETE RESTRICT`.

## 6. Hubungan Antar-Entitas

Relasi internal PB-10:

1. Satu `education_videos` dapat memiliki banyak `education_video_versions`.
2. Satu versi video dapat memiliki banyak relasi pada `education_video_version_topics`.
3. Satu topik PB-09 dapat dipakai oleh banyak versi artikel dan versi video.
4. Satu versi video dapat memiliki banyak `education_video_version_text_tracks`.
5. Satu versi video dapat memiliki banyak `education_video_sources`.
6. Satu versi memiliki satu referensi aset utama pada provider/storage sesuai delivery mode yang dipilih; rendition/preview dapat berupa reference tambahan jika diperlukan provider.

Hubungan dengan domain lain:

- `users` (PB-02) direferensikan oleh owner, creator, author, reviewer, dan verifier.
- `education_topics` (PB-09) menjadi parent untuk topic mapping video.
- Canonical `learning_units` (PB-11–PB-13) menghubungkan media artikel dan video; PB-10 tidak memiliki FK ke learning unit sampai schema kurikulum ditetapkan.
- Assignment PB-08 menggunakan canonical learning unit, bukan video ID secara langsung.
- PB-12 memeriksa quota/consumption untuk unit yang dipetakan; PB-10 tidak mencatat counter.
- PB-14 menerima event playback dan menyimpan progress/resume/completion.
- PB-30 menyediakan permission, audit log, dan sponsorship disclosure.

```text
users (PB-02)
 ├──< education_videos.owner_user_id
 ├──< education_videos.created_by_user_id
 ├──< education_video_versions.author_user_id
 ├──< education_video_versions.reviewed_by_user_id
 ├──< education_video_sources.verified_by_user_id
 └──< education_video_version_text_tracks.created_by_user_id

education_videos (PB-10)
 └──< education_video_versions (PB-10)
       ├──< education_video_version_topics >── education_topics (PB-09)
       ├──< education_video_version_text_tracks (PB-10)
       └──< education_video_sources (PB-10)

education_topics (PB-09)
 ├──< education_article_version_topics (PB-09)
 └──< education_video_version_topics (PB-10)

canonical learning_units (PB-11–PB-13)
 ├── related article content/version (PB-09)
 └── related video content/version (PB-10)

learning_path_template_items / user_learning_path_assignments (PB-08)
 └──> canonical learning_units (PB-11–PB-13)

playback activity / resume / completion (PB-10 event -> PB-14)
access / quota / entitlement (PB-10 request -> PB-11–PB-13 / PB-12 / PB-15–PB-20)
RBAC / audit / sponsor disclosure (PB-10 request/reference -> PB-30)
video binary / streaming manifest (PB-10 reference -> provider/object storage)
```

## 7. Data Lifecycle dan Status

### 7.1. Lifecycle Video Induk

- `DRAFT`: video masih disiapkan dan belum tersedia untuk publik.
- `PUBLISHED`: mempunyai versi published aktif dan layak ditayangkan.
- `ARCHIVED`: tidak ditampilkan pada katalog publik; histori tetap dipertahankan.

### 7.2. Lifecycle Versi Editorial

| Status | Makna | Dapat ditampilkan ke pengguna umum? |
|---|---|---|
| `DRAFT` | Versi sedang disusun. | Tidak |
| `IN_REVIEW` | Versi sedang diperiksa. | Tidak; versi published lama tetap tampil jika ada. |
| `APPROVED` | Versi telah disetujui reviewer. | Belum sampai dipublikasikan. |
| `REJECTED` | Versi ditolak dan perlu perbaikan. | Tidak |
| `PUBLISHED` | Versi aktif yang ditayangkan. | Ya, setelah media dan access check valid. |
| `SUPERSEDED` | Versi published telah digantikan versi baru. | Tidak sebagai versi terkini; histori tetap ada sesuai policy. |

### 7.3. Lifecycle Media Processing

| Status | Makna | Dampak |
|---|---|---|
| `PENDING` | Aset diterima dan menunggu processing. | Belum boleh dipublikasikan sebagai playback penuh. |
| `PROCESSING` | Provider sedang memproses/transcoding. | Belum boleh dipublikasikan sebagai playback penuh. |
| `READY` | Aset telah diverifikasi siap diputar. | Dapat melanjutkan workflow review/publish. |
| `FAILED` | Processing gagal. | Publish diblokir; perlu retry/perbaikan. |
| `NOT_REQUIRED` | Delivery mode yang disetujui tidak memerlukan processing internal. | Boleh dilanjutkan jika provider/domain dan aset telah tervalidasi. |

Transisi status harus mengikuti kontrak provider. Callback tidak boleh menurunkan status `READY` menjadi status lama karena event terlambat; transition handler harus mengenali timestamp/version/event identity.

### 7.4. Versioning dan Publishing

1. Versi baru dibuat dengan `version_number` yang meningkat per video.
2. Perubahan material pada video published menghasilkan versi baru; versi published lama immutable.
3. Versi baru harus mempunyai metadata wajib dan asset processing yang valid sebelum review/publish.
4. Publish harus dilakukan secara atomik: versi baru menjadi `PUBLISHED`, versi lama menjadi `SUPERSEDED`, dan video induk memperbarui `last_published_at`.
5. Unique/partial unique constraint memastikan satu versi published aktif per video.
6. Jika publish versi baru gagal, versi lama tetap aktif dan tidak berubah.
7. Archive video induk tidak menghapus metadata historis atau file secara langsung; storage retention mengikuti policy.

## 8. Aturan Integritas dan Validasi Data

### 8.1. Validasi Identitas dan Versi

- `video_code` dan `slug` wajib unik.
- `version_number` positif dan unik per `video_id`.
- Owner, creator, author, reviewer, dan verifier merujuk ke user yang ada bila terisi.
- FK historis menggunakan `ON DELETE RESTRICT` untuk menjaga traceability.

### 8.2. Validasi Versi dan Publikasi

- Satu video maksimal mempunyai satu versi `PUBLISHED` aktif.
- `PUBLISHED` mensyaratkan status `APPROVED`, `published_at`, asset delivery valid, dan metadata wajib lengkap.
- Jika provider melakukan processing, status wajib `READY` sebelum publish.
- `NOT_REQUIRED` hanya dapat dipakai untuk delivery mode yang disetujui dan tervalidasi.
- `SUPERSEDED` dan `PUBLISHED` bersifat immutable; koreksi harus membuat versi baru.
- Video induk `ARCHIVED` tidak dapat diaktifkan melalui perubahan frontend; perlu aksi editorial authorized.

### 8.3. Validasi Asset dan Playback

- Asset reference harus menunjuk ke provider/storage yang di-allowlist.
- Credential provider tidak disimpan di database.
- Signed playback URL/token tidak disimpan sebagai URL publik permanen dan tidak dicatat pada audit log.
- Playback authorization diberikan setelah status publikasi, processing, dan access decision tervalidasi.
- Preview Level 3 hanya menggunakan aset/segmen yang dikonfigurasi dan dibatasi; jika provider tidak mendukung restricted preview, jangan mengirim stream penuh.
- Callback provider harus memvalidasi signature/identity, asset reference, version reference, event ID, dan transisi status.

### 8.4. Validasi Taxonomy

- `topic_id` harus ada pada `education_topics` PB-09.
- Topic `INACTIVE` atau `ARCHIVED` tidak dapat dipilih untuk versi baru kecuali ada override migration yang disetujui.
- Maksimal satu topic utama per versi.
- Topic historis tidak dihapus hanya karena statusnya inaktif.

### 8.5. Validasi Track Teks

- Track harus mempunyai storage/provider reference yang dapat diakses melalui mekanisme aman.
- Hanya track `PUBLISHED` yang dapat dikirim kepada player.
- Bahasa dan format harus berada pada code set yang disetujui.
- Track default harus unik dalam scope versi/jenis/bahasa.
- Invalid track tidak boleh memblokir playback, kecuali PO secara eksplisit menetapkan track wajib untuk video/kategori tertentu.

### 8.6. Validasi Sumber/Hak Penggunaan dan Sponsorship

- Asset eksternal memerlukan sumber/attribution dan bukti hak penggunaan jika diwajibkan.
- Hak penggunaan yang kedaluwarsa harus memblokir publikasi atau playback sesuai keputusan legal/product.
- Sponsored version memerlukan approved disclosure reference PB-30.
- Sponsorship tidak digunakan untuk mengubah urutan/ranking organik.
- Konten harus lolos review BR-51/BR-52 sebelum publish.

## 9. Kebutuhan Data yang Tidak Perlu Disimpan di PB-10

1. Binary file video, image, subtitle, caption, dan transcript; simpan di object storage/video provider.
2. Signed playback URL, token, API key, provider secret, dan credential; gunakan secret manager serta token sementara.
3. Jawaban mentah profiling dan data readiness; tidak dibutuhkan oleh katalog atau player PB-10.
4. Counter kuota Level 2, kredit Level 3, subscription status, entitlement, order, payment, dan transaction proof.
5. Resume position, watch percentage, progress, completion status, quiz attempt, dan assessment result; dimiliki PB-14.
6. Full learning path assignment atau canonical learning unit master; PB-08 dan PB-11–PB-13 menjadi pemilik.
7. User session, role, permission, audit log, dan sponsor disclosure master; dimiliki PB-03/PB-30.
8. Permanent public stream URL atau credential playback yang dapat dipakai ulang lintas pengguna.
9. Informasi perangkat/browser pengguna yang tidak diperlukan untuk playback, keamanan, atau troubleshooting yang sah.

## 10. Index, Performance, dan Keamanan

### 10.1. Index yang Disarankan

- `education_videos`: unique (`video_code`), unique (`slug`), index (`publication_status`, `last_published_at DESC`), index (`owner_user_id`).
- `education_video_versions`: unique (`video_id`, `version_number`), partial unique active `PUBLISHED` per `video_id`, index (`version_status`, `submitted_at`), index (`education_level_code`, `version_status`), index (`media_processing_status`), index (`published_at DESC`).
- `education_video_version_topics`: composite PK (`video_version_id`, `topic_id`), index (`topic_id`, `video_version_id`).
- `education_video_version_text_tracks`: index (`video_version_id`, `track_status`), index (`language_code`, `track_type`).
- `education_video_sources`: index (`video_version_id`), index (`rights_basis_code`, `valid_until`).

### 10.2. Keamanan dan Privasi

- Semua endpoint editorial memerlukan sesi valid dan permission PB-30.
- Endpoint playback harus memvalidasi versi published, asset readiness, dan access decision di backend.
- Object storage harus private by default; akses publik hanya melalui mekanisme yang disetujui.
- Signed URL/token menggunakan masa berlaku terbatas dan scope asset/version yang benar.
- Provider callback harus diverifikasi; jangan menerima status processing dari client browser.
- File upload harus melalui validasi tipe, ukuran, malware scanning bila tersedia, serta sanitasi metadata.
- Konten embed hanya dari provider/domain allowlist. Jangan merender arbitrary iframe/script.
- Audit log hanya berisi metadata operasi yang aman; jangan mencatat token playback, signed URL, password, API key, atau secret.
- Data personalisasi dan playback event mengikuti data minimization dan kebijakan retensi PB-14/privasi.

## 11. Dampak terhadap Database Terpusat dan Migration Plan

### 11.1. Ringkasan Entitas Baru

| Entitas | Keputusan | Keterangan |
|---|---|---|
| `education_videos` | Baru Phase 1 | Identitas stabil video dan status induk. |
| `education_video_versions` | Baru Phase 1 | Versi editorial, metadata pembelajaran, asset reference, processing/review/publish status. |
| `education_video_version_topics` | Baru Phase 1 | Mapping versi video ke `education_topics` PB-09. |
| `education_video_version_text_tracks` | Baru Phase 1 | Metadata subtitle/caption/transcript; file di storage/provider. |
| `education_video_sources` | Baru Phase 1 | Sumber, atribusi, dan referensi hak penggunaan per versi. |

### 11.2. Perubahan pada Entitas Existing

| Entitas existing | Perubahan | Alasan |
|---|---|---|
| `users` PB-02 | Tidak ada perubahan skema wajib; FK owner/creator/author/reviewer/verifier menggunakan user yang sama. | Satu identity source. |
| `admin_roles`/`admin_permissions` PB-30 | Seed permission editorial seperti `VIDEO_READ`, `VIDEO_CREATE`, `VIDEO_UPDATE`, `VIDEO_UPLOAD`, `VIDEO_REVIEW`, `VIDEO_PUBLISH`, `VIDEO_ARCHIVE` setelah disetujui. | RBAC bersama; tidak membuat tabel role baru. |
| `audit_logs` PB-30 | Tidak ada perubahan skema wajib; gunakan action/resource code standar. | Audit terpusat. |
| `education_topics` PB-09 | Tidak ada tabel master baru; PB-10 menambah junction ke taxonomy yang sama. | Konsistensi kategori artikel/video. |
| `learning_units` PB-11–PB-13 | Tidak dibuat oleh PB-10; relasi video-unit ditetapkan saat canonical curriculum schema dibuat. | Hindari duplicate learning unit. |
| `learning_path_template_items` PB-08 | Tidak ada perubahan skema; PB-08 tetap menunjuk canonical learning unit. | Tidak mengikat path ke video ID langsung. |
| Entitlement/kuota Level 2–3 | Tidak ada perubahan skema PB-10; gunakan service pemilik. | Satu source of truth untuk access. |
| Learning progress PB-14 | Tidak ada tabel progress baru; definisikan event contract playback. | Progress/resume/completion dimiliki PB-14. |
| Sponsorship disclosure PB-30 | Tidak ada tabel disclosure baru; gunakan external reference. | Single source of truth disclosure. |

### 11.3. Urutan Migration yang Disarankan

1. Pastikan `users` PB-02, auth/session PB-03, RBAC/audit PB-30, dan taxonomy `education_topics` PB-09 tersedia.
2. Finalisasi provider/delivery mode pada technical specification; sediakan secret manager/environment untuk credential provider.
3. Buat `education_videos`.
4. Buat `education_video_versions` dengan FK, unique version, status code set, processing state, serta partial unique index untuk satu versi published aktif.
5. Buat `education_video_version_topics` dengan FK ke `education_topics` PB-09.
6. Buat `education_video_version_text_tracks`.
7. Buat `education_video_sources` setelah code set rights/source disetujui PO/Compliance.
8. Seed permission editorial video pada katalog RBAC PB-30; jangan hardcode role check di frontend.
9. Implementasikan provider adapter, private storage policy, upload workflow, processing callback verification, serta signed playback authorization.
10. Integrasikan access decision dengan PB-11–PB-13/PB-12/entitlement; full playback tidak boleh aktif sebelum kontrak akses tersedia.
11. Integrasikan playback event dan resume-position contract ke PB-14 jika modul PB-14 telah tersedia. Jika PB-14 belum siap, video tetap dapat diputar dari awal; opsi Lanjutkan dinonaktifkan dan tidak dibuat penyimpanan resume lokal sementara.
12. Integrasikan navigasi dari PB-08 setelah canonical learning unit mapping disediakan PB-11–PB-13; PB-10 hanya memvalidasi video/unit reference. Katalog dan player dasar tidak boleh membuat data profil atau unit duplikat sebagai workaround.
13. Integrasikan sponsorship disclosure PB-30 sebelum konten sponsor dipublikasikan.
14. Validasi migration up/down, FK/unique/partial index, concurrent publish, callback idempotency, token expiry, access control, dan storage lifecycle sebelum release.

### 11.4. Catatan Central Schema / Prisma

- Semua entitas PB-10 didefinisikan di central database schema sesuai pendekatan schema-first proyek.
- Gunakan satu model Prisma untuk setiap tabel; jangan membuat model kedua untuk `education_topics` yang dimiliki PB-09.
- Relasi ke user, video version, topic, source, dan text track harus eksplisit menggunakan FK.
- Partial unique index untuk satu published version aktif atau satu default track dapat memerlukan migration SQL manual jika tidak didukung langsung oleh ORM; dokumentasikan agar tidak hilang pada migration berikutnya.
- File video dan track tidak dimaterialisasikan sebagai `Bytes`/blob field pada tabel relational.
- Simpan provider asset ID/reference dan storage key yang stabil; jangan menyimpan signed URL/token playback pada schema.
- Provider credential harus berada pada secret manager/environment, bukan pada `schema.prisma` atau repository.
- Enum/status string disepakati lintas backend/frontend; hindari perbedaan ejaan status processing dan editorial.

## 12. Asumsi dan Keputusan yang Belum Ditetapkan

### 12.1. Asumsi

1. Satu video mempunyai satu level pembelajaran per versi.
2. Taxonomy topik berasal dari PB-09 dan dapat direlasikan ke banyak versi artikel maupun video.
3. Versi published immutable; perubahan material membuat versi baru.
4. Satu video dapat mempunyai banyak versi, track text, dan source reference.
5. Asset binary dan streaming delivery berada pada provider/object storage, bukan central relational DB.
6. Video hanya dapat dipublikasikan setelah asset siap atau delivery mode eksternal telah tervalidasi.
7. Playback authorization dilakukan server-side dan token/URL bersifat sementara.
8. Subtitle/transkrip disimpan sebagai file/reference, bukan binary pada database.
9. Learning unit canonical dibuat/ditetapkan oleh PB-11–PB-13 dan dapat berisi artikel PB-09 serta video PB-10.
10. PB-10 meminta resume position kepada PB-14 saat pengguna memilih Lanjutkan dan mengirim event playback; PB-14 menentukan resume/progress/completion.
11. Access decision Level 1–3 dimiliki modul learning access/entitlement.
12. RBAC, audit, dan sponsor disclosure menggunakan PB-30.

### 12.2. Keputusan Wajib Product Owner/Domain Reviewer/Arsitek

1. Vendor/provider streaming, object storage, CDN, upload API, transcoding, dan adaptive streaming standard.
2. Delivery mode yang diperbolehkan pada MVP dan allowlist external embed.
3. Max upload size, supported container/codec, video duration, resolution, dan bitrate profile.
4. Wajib/tidaknya thumbnail, subtitle/caption/transcript; bahasa serta format track.
5. Preview policy Level 3 dan apakah provider mampu membatasi segmen/asset preview tanpa membocorkan full stream.
6. Anonymous Level 1 playback policy dan kebutuhan login untuk menyimpan progress.
7. Mapping video ke canonical learning unit dan integrasi dengan PB-09/PB-11–PB-13.
8. Kontrak access decision, quota consumption timing, dan retry/idempotency bila playback gagal setelah consumption.
9. Event contract PB-14: event names, heartbeat interval, minimum watch threshold, resume behavior, event dedupe, dan completion criteria.
10. Editorial role split: creator, owner, reviewer, publisher, serta four-eyes requirement.
11. Hak penggunaan footage, image, music, embed, data, dan dokumen pembuktian rights; retention jika lisensi expired.
12. Security policy untuk signed URL, token lifetime, domain allowlist, rate limit, cache, dan provider callback signature.
13. Policy archive, data retention, deletion of media assets, backup, dan legal hold.
14. Disclosure sponsorship pada Phase 1 vs Phase 3 dan integrasi program B2B Education Partnership.
15. Apakah processing job history perlu tabel terpisah apabila provider/ops memerlukan audit riwayat percobaan transcode.

### 12.3. Risiko dan Mitigasi

| Risiko | Mitigasi |
|---|---|
| Video berbayar dapat diakses dari URL yang bocor | Private asset, server-side authorization, token short-lived, cache private, dan no permanent public URL. |
| Video published sebelum transcode selesai | Publish gate berdasar processing status. |
| Status provider dimanipulasi callback palsu | Verify signature/source, asset/version mapping, event ID, and idempotent processing. |
| Duplicate taxonomy | Reuse PB-09 `education_topics`. |
| Duplicate learning unit atau kuota | PB-10 tidak membuat unit; PB-12 menghitung berdasarkan canonical unit. |
| Progress berbeda antar video/article | PB-14 menjadi source of truth progress/resume/completion. |
| Copyright/licensing expired | Rights metadata, expiry validation, legal review, and archive/unpublish mechanism. |
| Sponsor tidak diberi label | Mandatory approved disclosure reference before publish. |
| External provider outage | Monitoring, error state, retry, controlled fallback; no unsecured stream. |
| Transcript/subtitle mismatch | Version-bound text track, validation, and editorial QA. |

## 13. Referensi dan Traceability

| Sumber | Bagian yang digunakan |
|---|---|
| PRD §5.4 | Model akses Level 1–3 dan artikel-video sebagai satu learning unit jika dikonfigurasi. |
| PRD §6 / PB-10 | Video edukasi; prioritas 11; Must; Phase 1. |
| PRD §6.2 | Education Center dengan artikel, video, dan learning management. |
| PRD §7.8 / BR-11–BR-20 | Level access, quota, entitlement, unit counting, dan progress. |
| PRD §7.8 / BR-49–BR-53 | Editorial metadata, sponsorship, return claim, boundary edukasi, dan privacy. |
| PRD §8.3 | Streaming/hosting responsive tanpa full file download. |
| PRD §8.5 | Subtitle/transcript recommendation. |
| Master Product Backlog PB-10 | Kebutuhan fitur video edukasi dan Database `Perlu`. |
| DT-08 | Canonical learning unit reference; learning path tidak mengarah langsung ke content ID. |
| US-09/UF-09/DT-09 | Taxonomy bersama `education_topics`, editorial versioning, access boundaries, dan source references. |
| PB-11–PB-13 | Canonical curriculum and learning unit ownership. |
| PB-12 | Quota per learning unit. |
| PB-14 | Playback progress, resume position, assessment, and completion. |
| DT-30 | RBAC, centralized audit, and compliance/sponsorship references. |

## 14. Catatan untuk Role Terkait

### Frontend Developer

- Player hanya menerima playback authorization setelah backend access decision.
- Jangan hardcode provider secret atau menyimpan permanent signed URL di local storage.
- Render subtitle/transcript berdasarkan track published; tampilkan error state tanpa menganggap video selesai.
- Opsi Lanjutkan mengambil resume position dari PB-14; opsi Ulangi memulai dari awal dan tidak menghapus histori PB-14.

### Backend Developer

- Implementasikan provider adapter setelah tech-stack/provider ditentukan.
- Validasi status published, processing ready, access decision, signed token lifetime, dan source callback.
- Pastikan retry playback tidak menggandakan konsumsi kuota/entitlement; koordinasikan idempotency dengan PB-12/entitlement.
- Kirim activity events ke PB-14 tanpa menetapkan completion.
- Gunakan RBAC PB-30 untuk seluruh mutasi editorial.

### Database Developer

- Reuse `education_topics` PB-09; jangan buat taxonomy paralel.
- Buat tabel baru hanya untuk video metadata/version/media references/text tracks/sources.
- Jangan simpan media binary atau token playback pada relational database.
- Terapkan immutable versioning, unique version number, dan satu active published version.
- Jangan menambahkan progress, quota, entitlement, learning unit, session, atau audit tables duplikat.

### QA / Tester

- Uji security playback, token expiry, asset status, callback signature/idempotency, dan access decision.
- Uji konten Level 1/2/3, preview, unit gabungan article-video, dan quota handling.
- Uji processing, publish, revise, supersede, archive, subtitle, transcript, provider failure, dan rights expiry.
- Uji event playback dengan PB-14 dan pastikan completion hanya berasal dari aturan PB-14.

### Product Owner / Domain Reviewer / Compliance

- Menetapkan provider, asset lifecycle, preview, subtitle/transcript, dan retention.
- Menyetujui learning-unit mapping serta policy konsumsi unit dengan PB-11–PB-14.
- Menetapkan hak penggunaan video, sumber, attribution, disclaimer, review, sponsorship disclosure, dan kebijakan anonymous playback.

