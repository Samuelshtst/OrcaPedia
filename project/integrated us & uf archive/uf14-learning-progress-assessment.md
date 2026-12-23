# UF-14: Learning Progress & Assessment

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-14 |
| ID Product Backlog | PB-14 |
| ID User Story | US-14 |
| Nama fitur | Learning Progress & Assessment |
| Urutan prioritas | 14 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 |
| Aktor utama | Pengguna OrcaPedia terdaftar dan login |
| Aktor pendukung | PB-03, PB-08, PB-09, PB-10, PB-11, PB-12, PB-13, PB-15/PB-20, PB-30; Content Manager/reviewer |
| Tujuan | Mencatat aktivitas, memperbarui progress, menjalankan assessment, dan mengembalikan hasil secara konsisten. |

## 2. Tujuan User Flow

Menjelaskan alur dari pengguna membuka learning unit, melakukan aktivitas baca/tonton, menerima penyimpanan progress dan resume, mengerjakan assessment, memperoleh hasil, hingga PB-08 membaca ringkasan progress. PB-14 menjadi pemilik data progress dan assessment tanpa mengambil alih hak akses materi dari PB-11–PB-13/PB-12/PB-15/PB-20.

## 3. Aktor dan Tanggung Jawab

| Aktor/Komponen | Tanggung Jawab |
|---|---|
| Pengguna | Membuka unit/media, melanjutkan materi, mengirim aktivitas, mengerjakan dan submit kuis. |
| PB-03 Authentication | Memvalidasi sesi dan identitas akun. |
| PB-11 Curriculum | Menyediakan canonical learning unit, versi, media mapping, dan `is_required`. |
| PB-09 Article | Menyediakan artikel dan mengirim event baca; meminta posisi resume. |
| PB-10 Video | Menyediakan playback dan mengirim event tonton; meminta posisi resume. |
| PB-12/PB-13/PB-15/PB-20 | Menentukan hak akses unit sesuai level dan entitlement. |
| PB-14 Progress Service | Memvalidasi event, menyimpan activity/progress, menghitung completion, mengelola assessment dan grading. |
| PB-08 Dashboard | Membaca ringkasan progress untuk dashboard dan learning path. |
| Content Manager/Reviewer | Mengelola pertanyaan, opsi, assessment version, review, publish melalui permission PB-30. |
| PB-30 RBAC/Audit | Memvalidasi permission dan menyediakan audit trail terpusat. |

## 4. Preconditions

1. Pengguna terdaftar dan memiliki sesi valid apabila aktivitas akan disimpan sebagai progres personal.
2. Canonical learning unit dan versi kurikulum tersedia melalui PB-11.
3. Versi learning unit yang diakses berstatus `PUBLISHED` untuk learner baru, atau `SUPERSEDED` untuk learner yang sudah memiliki progress pada versi tersebut; versi `ARCHIVED` tidak dapat menerima aktivitas baru.
4. Hak akses materi sudah diperiksa oleh pemilik akses Level 1/2/3; PB-14 tidak memutus entitlement sendiri.
5. Mapping media artikel/video pada versi unit valid dan sumber media tersedia.
6. Kontrak event dari PB-09/PB-10/PB-12 dan access decision dari modul akses telah disepakati.
7. Assessment yang akan dikerjakan berstatus published dan terhubung ke versi unit yang sesuai.
8. Kunci jawaban disimpan di backend dan tidak terekspos pada response pengambilan soal.
9. Untuk operasi editorial, petugas mempunyai permission aktif dari RBAC PB-30.

## 5. Trigger

- Pengguna membuka learning unit atau media dari Education Center/Personalized Learning Path.
- PB-09/PB-10 mengirim event aktivitas atau meminta posisi resume.
- Pengguna memilih mulai, menyimpan jawaban, atau submit assessment.
- PB-08 meminta ringkasan progress pengguna.
- Content Manager membuat atau memublikasikan assessment version melalui workflow admin.

## 6. Main Flow

1. Pengguna membuka detail learning unit dari PB-08 atau Education Center.
2. Frontend meminta validasi sesi kepada PB-03.
3. Backend mengidentifikasi `user_id` dari sesi terverifikasi; identitas dari payload client tidak dipercaya.
4. Backend mengambil `learning_unit_id`, versi published aktif, dan mapping media dari PB-11.
5. Backend memastikan access decision telah diberikan oleh modul pemilik hak akses: PB-11 untuk Level 1, PB-12 untuk Level 2, atau PB-13/PB-16/PB-20 untuk Level 3 sesuai policy.
6. Jika user login, PB-14 mengambil atau membuat progress record berdasarkan user, learning unit, dan unit version.
7. PB-14 mengembalikan status unit, percent, last activity, dan resume position per media yang tersedia.
8. Frontend menampilkan materi dan indikator progress; item media dibuka melalui PB-09/PB-10.
9. Ketika pengguna memulai/melanjutkan artikel atau video, modul media meminta posisi resume PB-14 dan mengirim event aktivitas dengan event ID/idempotency key.
10. PB-14 memvalidasi user, unit/version, content mapping, hak akses reference, tipe event, timestamp, serta rentang progress/position.
11. PB-14 memeriksa event ID/idempotency key; event yang sudah diproses tidak diproses ulang.
12. PB-14 menyimpan event yang diterima dan memperbarui progress media terkait tanpa menurunkan nilai yang lebih tinggi akibat event lama.
13. Untuk artikel, completion hanya tercapai setelah scroll depth minimal 90% dan pengguna menekan `Tandai Selesai`; untuk video, completion hanya tercapai setelah unique watched coverage minimal 90% dari durasi video. Seek ke segmen yang belum diputar, buffering, dan playback saat tab tidak aktif tidak menambah watched coverage.
14. PB-14 menghitung agregat dengan bobot sama pada seluruh komponen wajib (`is_required = true`) serta assessment wajib; komponen supplementary dikecualikan. Unit menjadi `COMPLETED` hanya ketika seluruh komponen wajib 100%/lulus.
15. Jika pengguna memilih assessment, frontend meminta daftar assessment published yang terkait dengan unit version.
16. PB-14 mengembalikan pertanyaan dan pilihan tanpa kunci jawaban, correctness flag, atau poin internal yang tidak boleh dibocorkan.
17. Pengguna memulai assessment; PB-14 memvalidasi hak akses dan status assessment, lalu membuat attempt `IN_PROGRESS`. Attempt tidak dibatasi jumlahnya, tidak memiliki cooldown atau timer pengerjaan, dan ditandai `ABANDONED` setelah 24 jam tanpa aktivitas.
18. Pengguna memilih jawaban; frontend mengirim jawaban terkait attempt dan question ID. PB-14 memvalidasi kepemilikan attempt dan pilihan yang sah.
19. Pengguna menekan Submit; PB-14 mengunci attempt, memvalidasi kelengkapan sesuai konfigurasi, dan menjalankan grading di backend.
20. PB-14 menyimpan jawaban, poin, skor, status submit/grade, serta `passed` berdasarkan default passing score 70% atau override yang telah disetujui dan diaudit.
21. PB-14 menghitung ulang progress unit apabila assessment menjadi komponen wajib dan mengembalikan ringkasan hasil kepada pengguna.
22. PB-14 menyediakan status progress terbaru untuk dibaca PB-08 dan dikonsumsi modul lain sesuai permission.
23. Pengguna melihat status materi, posisi resume, skor/hasil assessment, dan komponen pembelajaran yang masih perlu diselesaikan.
24. Flow selesai.

## 7. Alternative Flow

### AF-01 — Pengguna Mengakses Level 1 Tanpa Login
Visitor dapat membaca materi Level 1 sesuai policy PB-11. PB-14 tidak menyimpan progress personal maupun assessment record untuk visitor. Setelah login, aktivitas berikutnya mulai dicatat; aktivitas anonim sebelumnya tidak di-link otomatis ke akun.

### AF-02 — Unit Hanya Memiliki Artikel
PB-14 menyimpan reading position/progress. Artikel menjadi `COMPLETED` setelah scroll depth mencapai minimal 90% dan pengguna menekan `Tandai Selesai`.

### AF-03 — Unit Hanya Memiliki Video
PB-14 menyimpan posisi resume dan cakupan durasi unik yang benar-benar diputar. Video menjadi `COMPLETED` ketika watched coverage mencapai minimal 90%; event playback ended tidak cukup bila coverage belum tercapai.

### AF-04 — Unit Memiliki Artikel dan Video
Progress masing-masing media disimpan terpisah. Semua komponen required memiliki bobot sama pada persentase unit. Media supplementary dikecualikan dari denominator dan tidak menghalangi completion.

### AF-05 — Pengguna Melanjutkan dari Perangkat Lain
PB-14 mengembalikan record server terakhir untuk akun yang sama. Posisi resume ditautkan pada versi media/unit terkait.

### AF-06 — Pengguna Mengulang Materi yang Sudah Selesai
PB-14 mencatat event pengulangan tanpa menghapus status completed atau histori sebelumnya. Jika ada kebijakan reset progress, kebijakan tersebut harus dikonfigurasi dan diaudit; tidak dilakukan otomatis.

### AF-07 — Pengguna Level 2 Memiliki Access Grant PB-12
PB-14 menerima konteks akses yang valid. Konsumsi kuota PB-12 tetap menjadi catatan kuota, sementara progress baru berubah setelah event aktivitas yang sah.

### AF-08 — Pengguna Level 2 Ditolak Karena Kuota Habis
PB-14 tidak membuat event progress/attempt untuk konten yang tidak dapat diakses. UI menampilkan alasan akses dari PB-12 dan status kuota/reset.

### AF-09 — Pengguna Level 3 Tidak Memiliki Entitlement
PB-14 tidak membuka assessment atau progress untuk konten penuh yang terkunci. Pemeriksaan dilimpahkan ke PB-13/PB-16/PB-20.

### AF-10 — Assessment Opsional
Jika assessment tidak dikonfigurasi wajib untuk completion unit, penyelesaian seluruh media wajib dapat menandai unit selesai tanpa attempt assessment.

### AF-11 — Assessment Wajib
Assessment wajib menggunakan passing score default 70%. Completion komponen assessment hanya tercapai setelah setidaknya satu attempt memperoleh skor minimal 70% atau nilai override yang disetujui.

### AF-12 — Assessment Menggunakan Override Passing Score
Jika ada override yang telah disetujui dan diaudit, PB-14 membandingkan skor dengan `pass_score_percent` versi assessment. Tanpa override, nilai 70% digunakan.

### AF-13 — Retake Assessment
Pengguna dapat memulai attempt baru tanpa batas dan tanpa cooldown. Semua attempt sebelumnya tetap disimpan; kelulusan tetap tercatat setelah setidaknya satu attempt lulus dan hasil terbaik serta hasil terbaru ditampilkan.

### AF-14 — Versi Unit atau Assessment Diperbarui
Learner yang sudah memulai versi unit melanjutkan versi itu meskipun statusnya menjadi `SUPERSEDED`; learner baru menggunakan versi published terbaru. Jika versi lama diarsipkan karena koreksi kritis, pengguna melanjutkan pada versi terbaru dengan progres baru dari 0%, sementara histori lama tetap tersedia. Attempt assessment aktif tetap terikat versi saat dimulai dan dapat diselesaikan sampai 24 jam tanpa aktivitas; attempt baru memakai versi published terbaru.

### AF-15 — Event Diterima Ulang
Event ID/idempotency key yang sama dikenali sebagai duplikasi. PB-14 mengembalikan acknowledgment awal tanpa menambah activity/progress lagi.

### AF-16 — Event Tertunda / Out of Order
PB-14 memvalidasi event time dan sequence/position. Event yang lebih lama tidak boleh menurunkan posisi resume atau percent progress yang sudah lebih tinggi.

### AF-17 — Content Provider Tidak Mengirim Event Completion
Progress tetap pada nilai terakhir yang valid. Sistem tidak menyimpulkan completion dari durasi halaman/player atau access grant semata.

### AF-18 — PB-08 Meminta Summary
PB-08 meminta progress untuk daftar learning unit user. PB-14 mengembalikan progress projection dan latest activity tanpa PB-08 menyimpan salinan source of truth.

### AF-19 — Logout Saat Belajar
Event terakhir yang sudah diterima dan disimpan tetap ada. Pengguna harus login kembali untuk melihat progress personal; sesi logout tidak menghapus data.

## 8. Exception Flow

### EF-01 — Sesi Tidak Valid
Request personal ditolak oleh PB-03. Materi publik mungkin tetap dapat dibaca sesuai PB-11, tetapi progress/assessment personal tidak disimpan.

### EF-02 — User ID Tidak Sesuai Sesi
Backend mengabaikan atau menolak user ID payload yang berbeda dari identitas sesi. Tidak ada record milik akun lain yang diubah.

### EF-03 — Learning Unit Tidak Ditemukan
PB-14 mengembalikan not found dan tidak membuat progress record.

### EF-04 — Versi Unit Tidak Eligible
PB-14 menolak aktivitas pada versi `DRAFT`, `IN_REVIEW`, `REJECTED`, atau `ARCHIVED`. Versi `SUPERSEDED` hanya dapat dilanjutkan jika pengguna memiliki progress pada versi itu; learner baru tidak dapat memulai versi superseded.

### EF-05 — Mapping Media Tidak Cocok
Jika content mapping tidak termasuk dalam unit version yang diklaim, event ditolak dan dicatat sebagai invalid event.

### EF-06 — Access Decision Tidak Ada / Tidak Valid
PB-14 tidak membypass gate Level 2/3. Request ditolak atau diarahkan ke pemilik access service.

### EF-07 — Event ID Kosong atau Payload Invalid
Backend menolak event yang tidak memiliki event ID/idempotency key atau memiliki nilai percent/position di luar domain.

### EF-08 — Event Duplikat dengan Payload Berbeda
Jika idempotency key yang sama membawa payload berbeda, backend tidak menimpa record awal dan mencatat conflict untuk investigasi.

### EF-09 — Event Datang Terlalu Lama
Event dengan `source_event_at` lebih dari 7 hari sebelum diterima ditolak sebagai `STALE_EVENT` dan tidak mengubah progress. Pengguna dapat melanjutkan aktivitas melalui event baru yang valid.

### EF-10 — Progress Database Tidak Tersedia
UI mempertahankan tampilan terakhir yang sudah diketahui, memberi tahu pengguna bahwa penyimpanan tertunda/gagal, dan tidak menyatakan perubahan berhasil sebelum backend mengonfirmasi.

### EF-11 — Assessment Tidak Published
Assessment tidak dapat dimulai. Pengguna dapat tetap mempelajari materi jika akses konten lain valid.

### EF-12 — Attempt Tidak Dimiliki Pengguna
Submit atau read attempt ditolak apabila `user_id` dari sesi tidak sesuai dengan pemilik attempt.

### EF-13 — Attempt Telah Disubmit
Jawaban tidak dapat diubah setelah attempt final. Retry submit dengan idempotency key yang sama mengembalikan hasil yang telah tercatat.

### EF-14 — Question/Option Tidak Valid
Jawaban yang menunjuk question atau option dari assessment version lain ditolak. Attempt tidak boleh graded dengan kunci versi yang salah.

### EF-15 — Passing Score Tidak Dikonfigurasi pada Versi Lama
Assessment baru selalu menerima default 70%. Jika data migrasi lama belum memiliki konfigurasi, service mengisi baseline 70% sebelum assessment dibuka; assessment tidak boleh dipublikasikan dengan passing score NULL.

### EF-16 — Grading Service Gagal
Attempt tetap dalam status processing/retryable yang jelas. Sistem tidak menampilkan skor final atau pass status sampai grading sukses.

### EF-17 — Content/Assessment Version Berubah Saat Attempt Aktif
Attempt tetap terikat pada versi yang tercatat saat dimulai. Backend menolak campuran question/option dari versi berbeda.

### EF-18 — PB-08 atau Event Consumer Tidak Tersedia
Progress yang sudah berhasil disimpan tetap aman. Pengiriman notifikasi/event turunan dapat di-retry; PB-14 tidak bergantung pada PB-08 untuk menyimpan source of truth.

### EF-19 — Audit Editorial Gagal
Perubahan editorial yang wajib diaudit tidak dianggap berhasil dipublikasikan jika audit record kritis tidak dapat dicatat sesuai policy PB-30.

### EF-20 — Permintaan Penghapusan Data / Retensi
PB-14 menjalankan instruksi PB-30 untuk menghapus/menganonimkan progress, attempt, dan jawaban maksimal 30 hari setelah permintaan akun terverifikasi, kecuali ada kewajiban hukum untuk mempertahankan data. Event mentah dihapus/diarsipkan setelah 12 bulan.

## 9. Postconditions

### 9.1 Berhasil
1. Aktivitas valid tersimpan sebagai event yang idempotent.
2. Progress per media dan per unit terbarui sesuai versi kurikulum dan required flag.
3. Resume position tersedia bagi PB-09/PB-10 sesuai user dan versi konten.
4. Unit hanya ditandai completed jika seluruh komponen wajib memenuhi threshold artikel 90%, video 90% unique watched coverage, dan assessment wajib lulus minimal 70% atau override yang disetujui.
5. Attempt, jawaban, skor, hasil, dan status pass (bila ada threshold) tersimpan pada versi assessment yang benar.
6. PB-08 dapat membaca summary progres dari PB-14.
7. Histori tetap tersedia sesuai retensi meskipun pengguna logout atau berganti perangkat.

### 9.2 Gagal
1. Tidak ada progress/attempt baru yang dinyatakan berhasil tanpa konfirmasi backend.
2. Event gagal/invalid tidak menurunkan progres yang sudah sah.
3. Attempt yang telah final tidak dapat dimodifikasi melalui retry berbeda.
4. Pengguna menerima pesan yang sesuai; error internal tidak membocorkan answer key, secret, atau data pengguna lain.

## 10. Business Rules

- BR-05: progress dan assessment personal memerlukan akun terdaftar dan autentikasi yang sesuai.
- BR-19: progres yang disimpan akun tidak hilang karena logout atau berpindah perangkat.
- BR-20: artikel dan video dalam satu learning unit dihitung sebagai satu unit kuota bila dikonfigurasi; progres media tetap dapat dicatat per media.
- BR-11–BR-18: hak akses tiap level tetap mengikuti pemilik access/entitlement.
- NFR: data hasil assessment dan progress harus terlindungi, konsisten, idempotent, dan menggunakan sumber waktu server.
- PB14-CR-01: artikel selesai pada scroll depth ≥90% disertai aksi Tandai Selesai.
- PB14-CR-02: video selesai pada unique watched coverage ≥90%, tanpa menghitung seek skip, buffering, atau background playback.
- PB14-CR-03: komponen wajib berbobot sama; supplementary dikecualikan.
- PB14-AS-01: passing score default 70%; override membutuhkan approval dan audit.
- PB14-AS-02: attempt unlimited, tanpa cooldown/timer, idle 24 jam menjadi `ABANDONED`.
- PB14-EV-01: late event maksimal 7 hari; setelah itu `STALE_EVENT`.
- PB14-RET-01: raw event 12 bulan; data personal selama akun aktif; deletion/anonymization maksimal 30 hari (subject to lawful retention).

## 11. Event Contract yang Disarankan

| Event | Sumber | Tujuan/Pemrosesan PB-14 |
|---|---|---|
| `ARTICLE_OPENED` | PB-09 | Membuat/memperbarui start activity media artikel. |
| `ARTICLE_PROGRESS_UPDATED` | PB-09 | Memperbarui reading position/progress. |
| `ARTICLE_COMPLETED` | PB-09 atau completion evaluator yang disepakati | Mengevaluasi aturan completion artikel. |
| `VIDEO_PLAYBACK_STARTED` | PB-10 | Membuat/memperbarui start activity video. |
| `VIDEO_PROGRESS_UPDATED` | PB-10 | Memperbarui playback position/progress. |
| `VIDEO_PLAYBACK_ENDED` | PB-10 | Mengirim fakta playback ended; bukan otomatis completion unit. |
| `LEVEL2_ACCESS_GRANTED` | PB-12 | Referensi akses; bukan completion/progress dengan sendirinya. |
| `ASSESSMENT_STARTED` | PB-14 | Dicatat saat attempt dibuat. |
| `ASSESSMENT_SUBMITTED` | PB-14 | Memicu grading dan agregasi completion. |

Setiap event minimal memuat `event_id`, `user_id` hasil autentikasi, `learning_unit_id`, `learning_unit_version_id`, `learning_unit_version_content_id` jika relevan, source/version reference, `event_type`, `source_event_at`, `received_at`, dan payload progress yang tervalidasi. Jangan menyertakan token sesi, answer key, atau body media.

## 12. Mermaid Flowchart

```mermaid
flowchart TD
    A([Pengguna membuka learning unit]) --> B[Validasi sesi PB-03]
    B --> C{Sesi valid?}
    C -- Tidak --> X[Materi Level 1 publik dapat dibaca; progress akun tidak disimpan]
    C -- Ya --> D[Ambil unit, versi, dan mapping PB-11]
    D --> E{Versi eligible?}
    E -- Tidak --> E1[Tolak aktivitas baru; histori tetap dapat dibaca sesuai izin]
    E -- Ya --> F[Validasi access decision pemilik Level 1/2/3]
    F --> G{Hak akses valid?}
    G -- Tidak --> G1[Tampilkan status akses dari PB-12/PB-13]
    G -- Ya --> H[Ambil/buat progress user-unit-version]
    H --> I[Tampilkan progress dan posisi resume]
    I --> J[Pengguna membaca artikel / menonton video]
    J --> K[PB-09/PB-10 mengirim event bertanda ID]
    K --> L[Validasi user, payload, event time, mapping, idempotency]
    L --> M{Event valid dan tidak duplikat?}
    M -- Tidak --> M1[Reject atau ack duplicate tanpa update ganda]
    M -- Ya --> N[Catat event dan update progress media]
    N --> O{Jenis media?}
    O -- Artikel --> P[Scroll mencapai 90% dan klik Tandai Selesai]
    O -- Video --> Q[Unique watched coverage mencapai 90%]
    P --> R[Evaluasi completion komponen]
    Q --> R
    R --> S[Agregasi bobot sama untuk semua komponen wajib]
    S --> T{Semua komponen wajib selesai?}
    T -- Tidak --> T1[Simpan IN_PROGRESS]
    T -- Ya --> T2[Simpan COMPLETED]
    T1 --> U{Pengguna ingin mengerjakan kuis?}
    T2 --> U
    U -- Tidak --> V[Expose summary ke PB-08]
    U -- Ya --> W[Ambil assessment published tanpa answer key]
    W --> Y[Buat attempt; unlimited, tanpa timer]
    Y --> Z[Pengguna menjawab dan submit]
    Z --> AA[Grading server-side]
    AA --> AB{Skor minimal 70%?}
    AB -- Tidak --> AC[Simpan hasil; retake tanpa batas]
    AB -- Ya --> AD[Simpan passed; assessment wajib selesai]
    AC --> AE[Update hasil terbaik/terbaru dan progress]
    AD --> AE
    AE --> V
    V --> AF([Selesai])
    X --> AF
    E1 --> AF
    G1 --> AF
    M1 --> AF
```

## 13. Catatan Implementasi untuk Role Terkait

### Backend Developer
- Progress/attempt/grading server-side; jangan menerima `passed`, skor final, atau completion dari client.
- Event harus idempotent dan dapat diproses ulang secara aman.
- Kunci jawaban tidak pernah disertakan pada endpoint get-question.
- Access control tetap dipanggil dari pemilik akses level.

### Database Developer
- Gunakan FK ke PB-02 dan PB-11; jangan membuat canonical learning unit atau user baru.
- Pertahankan attempt dan event history; jangan overwrite attempt lama saat retake.
- Terapkan unique constraint per user/content mapping dan event idempotency.

### Frontend Developer
- Resume dan progress diambil dari PB-14 API.
- Simpan draft jawaban hanya sesuai API policy; server menjadi sumber hasil final.
- Tampilkan status progress dan assessment yang diterima dari backend.

### QA / Tester
- Uji duplicate/out-of-order event, late event di atas 7 hari, resume lintas perangkat, superseded/archived version, content failure, assessment tampering, retake tanpa batas, passing score 70%, dan attempt idle 24 jam.
- Uji artikel/video dalam satu unit agar progres tiap media dapat digabung tanpa kuota ganda.

### Product Owner / Domain Reviewer
- Setujui completion threshold, video watch threshold, passing score, attempt policy, unit/assessment version policy, anonymous progress, badge scope, dan retensi.
