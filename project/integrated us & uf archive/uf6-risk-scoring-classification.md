# UF-06: Risk Scoring & Classification

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-06 |
| ID Product Backlog | PB-06 |
| Nama fitur | Risk Scoring & Classification |
| Aktor utama | Sistem OrcaPedia / Risk Scoring Engine |
| Aktor pendukung | PB-05, PB-07, PB-30, database, layanan event/job, layanan audit |
| Trigger utama | Attempt PB-05 berhasil berstatus `SUBMITTED` |
| Output utama | Skor dan kategori risiko tersimpan dan tersedia untuk PB-07 |
| Referensi | PRD bagian 5.3, 6, 6.1, 7.2; US-06; DT-06; UF/DT PB-05 |

## 2. Tujuan

Menggambarkan proses sistem dalam mengambil attempt kuesioner yang telah dikirim pengguna, memvalidasi data dan konfigurasi scoring, menghitung nilai, menetapkan satu kategori risiko, menyimpan hasil secara konsisten, dan meneruskan referensi hasil kepada PB-07.

Flow ini tidak mencakup pengisian kuesioner, penentuan kesiapan finansial, atau penyajian halaman hasil profil. Status `Belum Siap Berinvestasi` tetap merupakan output readiness PB-07 yang terpisah.

## 3. Aktor dan Sistem yang Terlibat

| Aktor/Sistem | Tanggung Jawab |
|---|---|
| PB-05 Risk Profiling Assessment | Menerbitkan trigger/event setelah attempt berhasil `SUBMITTED`. |
| Risk Scoring Engine (PB-06) | Memvalidasi attempt, mengambil ruleset, menghitung skor, menetapkan kategori, dan menyimpan hasil. |
| Database terpusat | Menyediakan tabel PB-05 dan menyimpan ruleset serta hasil PB-06. |
| PB-30 Admin/Compliance | Mengelola hak admin, approval, publikasi, dan audit perubahan konfigurasi. |
| PB-07 Financial Readiness & Profile Result | Mengonsumsi hasil scoring untuk proses readiness dan penyajian profil. |
| Event/job orchestration | Menjalankan proses scoring dan retry sesuai implementasi teknis yang diputuskan. |
| Layanan audit | Mencatat event penting dan perubahan konfigurasi tanpa menyimpan jawaban mentah pada log umum. |

## 4. Kondisi Awal (Preconditions)

1. PB-05 telah memiliki `risk_assessment_attempts` dengan status `SUBMITTED`.
2. Attempt mempunyai `submitted_at`, `user_id`, dan `template_id` yang valid.
3. Seluruh pertanyaan wajib telah dijawab sesuai validasi PB-05.
4. Jawaban, pertanyaan, opsi, dan template tersedia serta relasinya konsisten.
5. Terdapat ruleset PB-06 yang terhubung ke template attempt, telah disetujui dan dipublikasikan sebelum `submitted_at`, serta efektif pada waktu tersebut. Ruleset dapat berstatus `PUBLISHED` atau `ARCHIVED`; ruleset `ARCHIVED` hanya boleh dipakai untuk attempt historis yang disubmit selama periode publikasi/efektifnya.
6. Ruleset mempunyai metode/versi algoritma, mapping pertanyaan-opsi, skala skor, dan rentang klasifikasi yang lengkap.
7. Risk Scoring Engine mempunyai hak akses service untuk membaca input PB-05 dan menulis hasil PB-06.
8. Kontrak data internal dengan PB-07 telah disepakati.

**Precondition konfigurasi:** apabila formula, bobot, nilai opsi, rentang skor, atau ambang kategori belum mendapat persetujuan, ruleset tidak boleh dipublikasikan. Flow produksi berhenti pada validasi konfigurasi dan tidak menghasilkan kategori final.

## 5. Pemicu (Trigger)

Event internal seperti `RISK_ASSESSMENT_SUBMITTED` atau pemanggilan service terotorisasi yang membawa `assessment_attempt_id`. Nama event merupakan usulan kontrak logis; nama teknis final mengikuti arsitektur integrasi yang dipilih tim.

## 6. Main Flow — Menghitung Skor dan Menetapkan Kategori

1. PB-05 menyelesaikan transaksi submit dan mengubah status attempt menjadi `SUBMITTED`.
2. PB-05 menerbitkan event atau memanggil orchestrator dengan `assessment_attempt_id`.
3. Risk Scoring Engine menerima trigger dan membuat correlation/idempotency context untuk kombinasi attempt dan ruleset yang akan digunakan.
4. Sistem mengambil attempt dari database dan memeriksa status `SUBMITTED`, timestamp submit, template, dan user reference.
5. Sistem memeriksa apakah hasil scoring untuk attempt dan ruleset yang sama sudah tersedia. Jika sudah, sistem mengembalikan referensi hasil yang ada dan mengakhiri proses tanpa membuat duplikat.
6. Sistem mengambil seluruh jawaban submitted, pertanyaan, opsi, dan versi template terkait.
7. Sistem melakukan validasi ulang atas kelengkapan jawaban, relasi attempt-template-question-option, serta konsistensi versi.
8. Sistem memilih satu ruleset yang cocok dengan `template_id` dan efektif pada `submitted_at` attempt.
9. Sistem memeriksa bahwa ruleset telah dipublikasikan dan disetujui pada `submitted_at`, bahwa timestamp submit berada dalam periode efektif dan sebelum `archived_at` (jika ada), serta bahwa versi algoritma, mapping pertanyaan/opsi, rentang skor, dan classification bands lengkap.
10. Apabila seluruh validasi lulus, engine menjalankan metode scoring sesuai `calculation_method_code` dan `calculation_method_version` pada ruleset.
11. Sistem menghitung skor akhir dari jawaban yang tersimpan di database. Nilai yang dikirim dari browser tidak digunakan sebagai sumber skor.
12. Sistem mencocokkan skor akhir terhadap classification bands dan memastikan tepat satu kategori sesuai.
13. Sistem menyiapkan record hasil dan snapshot detail kontribusi per pertanyaan yang diperlukan untuk audit.
14. Sistem menyimpan `risk_assessment_results` dan `risk_assessment_score_details` dalam satu transaksi database.
15. Database mengonfirmasi commit; sistem menganggap perhitungan berhasil hanya setelah transaksi selesai.
16. Sistem menulis audit event dengan identifier teknis, versi ruleset, status, dan waktu perhitungan.
17. Sistem menerbitkan hasil/reference event kepada PB-07 dengan `risk_assessment_result_id`, `assessment_attempt_id`, `total_score`, `risk_category`, `rule_set_id`, dan `calculated_at`.
18. PB-07 menerima hasil scoring untuk proses readiness dan profile result; PB-06 tidak menghitung readiness atau menampilkan halaman hasil final.
19. Proses selesai.

## 7. Alternative Flow — Alur Alternatif

### AF-01 — Event Submit Diterima Lebih dari Satu Kali

1. Event dengan `assessment_attempt_id` dan ruleset yang sama diterima ulang.
2. Sistem mencari hasil yang sudah tersimpan berdasarkan kombinasi tersebut.
3. Jika hasil tersedia, sistem mengembalikan hasil yang sama atau mengonfirmasi event telah diproses.
4. Sistem tidak membuat result/detail baru.

### AF-02 — Attempt Sudah Submitted Sebelum PB-06 Tersedia

1. Pengguna mengirim asesmen ketika modul PB-06 belum aktif atau event tidak terkirim.
2. Attempt PB-05 tetap berstatus `SUBMITTED` dan tidak diubah.
3. Orchestrator melakukan rekonsiliasi/retry terhadap attempt submitted yang belum mempunyai hasil.
4. Setelah ruleset dan engine tersedia, proses kembali ke langkah validasi Main Flow.

### AF-03 — Ruleset Belum Dipublikasikan

1. Sistem menemukan ruleset yang cocok tetapi belum mempunyai `published_at` sebelum `submitted_at` atau statusnya masih `DRAFT`/`UNDER_REVIEW`.
2. Sistem tidak menjalankan scoring.
3. Sistem mencatat status operasional `SCORING_CONFIGURATION_NOT_READY` melalui mekanisme job/log yang tersedia.
4. Admin/PO menyelesaikan konfigurasi dan approval melalui PB-30.
5. Pemrosesan hanya dijalankan kembali setelah ruleset resmi `PUBLISHED` dan efektif.

### AF-04 — Menggunakan Ruleset Historis yang Berlaku Saat Submit

1. Attempt dikirim ketika ruleset versi lama telah dipublikasikan dan masih efektif.
2. Sebelum event diproses, ruleset lama telah diarsipkan atau ruleset versi baru telah diterbitkan untuk periode berikutnya.
3. Sistem menggunakan `submitted_at`, `published_at`, `effective_from`, `effective_until`, dan `archived_at` sebagai acuan pemilihan ruleset.
4. Sistem memilih ruleset historis yang memang sudah dipublikasikan dan efektif pada waktu submit, bukan sekadar ruleset terbaru atau ruleset yang statusnya aktif saat worker berjalan.
5. Hasil menyimpan referensi ruleset tersebut.

### AF-05 — Hasil Lama Sudah Ada

1. Sistem menemukan hasil untuk attempt dan ruleset yang sama.
2. Sistem melakukan validasi singkat atas status/identifier hasil.
3. Sistem mengembalikan hasil existing kepada pemanggil internal.
4. Tidak ada kalkulasi atau insert duplikat.

### AF-06 — Pengiriman Hasil ke PB-07 Tertunda

1. Transaksi penyimpanan hasil PB-06 telah berhasil.
2. PB-07 belum menerima event atau layanan PB-07 sementara tidak tersedia.
3. Sistem mempertahankan hasil PB-06 yang sudah commit.
4. Event delivery dijadwalkan ulang sesuai mekanisme retry/outbox yang dipilih.
5. Ketika PB-07 tersedia, sistem meneruskan referensi hasil tanpa menghitung ulang skor.

### AF-07 — Perlu Re-scoring Berdasarkan Koreksi Resmi

1. Pihak berwenang menemukan kesalahan metodologi atau konfigurasi yang berdampak pada hasil tertentu.
2. Koreksi tidak dilakukan dengan mengubah ruleset atau result historis secara in-place.
3. PB-30 mencatat persetujuan, ruang lingkup, alasan, dan dasar koreksi.
4. Sistem membuat pemrosesan/revisi hasil sesuai kebijakan re-scoring yang telah ditetapkan.
5. Hasil lama tetap ditelusuri; hasil pengganti menyimpan hubungan supersession dan audit.
6. Detail kebijakan re-scoring harus disetujui sebelum fitur operasional diaktifkan.

## 8. Exception Flow — Kondisi Pengecualian

### EF-01 — Attempt Tidak Ditemukan

1. `assessment_attempt_id` tidak ditemukan.
2. Sistem menghentikan proses.
3. Sistem mencatat `ASSESSMENT_ATTEMPT_NOT_FOUND` tanpa membuat result.
4. Event dikarantina atau ditandai untuk pemeriksaan sesuai mekanisme operasional.

### EF-02 — Attempt Belum Submitted

1. Attempt ditemukan tetapi status bukan `SUBMITTED`.
2. Sistem menolak scoring.
3. Sistem tidak mengubah status attempt dan tidak menghasilkan kategori.

### EF-03 — Timestamp/Template Attempt Tidak Valid

1. `submitted_at` kosong/tidak valid atau `template_id` tidak ditemukan.
2. Sistem menghentikan proses karena ruleset tidak dapat ditentukan secara deterministik.
3. Error teknis dicatat dan kasus diarahkan untuk pemeriksaan integritas data.

### EF-04 — Jawaban Tidak Lengkap atau Tidak Konsisten

1. Jawaban wajib tidak tersedia atau relasi jawaban-question-option tidak sesuai.
2. Sistem tidak melakukan scoring parsial.
3. Sistem mencatat kode error, attempt ID, dan detail teknis minimum.
4. Data PB-05 tidak diubah oleh PB-06.

### EF-05 — Ruleset Tidak Ditemukan atau Tidak Efektif

1. Tidak ada ruleset yang sesuai dengan template dan waktu submit.
2. Sistem menghentikan proses.
3. Tidak ada skor/kategori default atau tebakan berdasarkan ruleset lain.
4. Kasus ditandai untuk konfigurasi/approval melalui PB-30.

### EF-06 — Ruleset Tidak Valid atau Belum Disetujui

1. Tidak ditemukan bukti bahwa ruleset telah dipublikasikan dan disetujui pada waktu submit, approval tidak lengkap, atau masa efektif tidak cocok.
2. Sistem menolak ruleset.
3. Tidak ada result yang dibuat.

### EF-07 — Mapping Pertanyaan/Opsi Hilang atau Duplikat

1. Mapping untuk satu atau lebih jawaban tidak ditemukan atau lebih dari satu.
2. Sistem menghentikan kalkulasi.
3. Sistem mencatat identifier ruleset dan konfigurasi yang bermasalah.
4. Admin memperbaiki melalui versi konfigurasi baru; ruleset published yang sudah dipakai tidak diedit in-place.

### EF-08 — Classification Bands Overlap atau Gap

1. Skor tidak cocok ke rentang mana pun atau cocok ke lebih dari satu rentang.
2. Sistem menolak klasifikasi.
3. Sistem tidak memilih kategori default/terdekat.
4. Ruleset dikembalikan untuk perbaikan dan approval.

### EF-09 — Skor di Luar Skala yang Ditetapkan

1. Hasil perhitungan berada di luar batas skala valid ruleset.
2. Sistem menghentikan proses sebelum penyimpanan hasil final.
3. Sistem mencatat `SCORE_OUT_OF_CONFIGURED_RANGE` dan memerlukan pemeriksaan algoritma/configuration.

### EF-10 — Engine Mengalami Kesalahan Perhitungan

1. Algoritma gagal, versi implementasi tidak tersedia, atau terjadi numeric overflow/invalid operation.
2. Sistem membatalkan transaksi scoring.
3. Tidak ada hasil parsial yang dianggap final.
4. Sistem menyediakan retry setelah akar masalah diselesaikan.

### EF-11 — Konflik Penyimpanan atau Pemrosesan Bersamaan

1. Dua worker mencoba menyimpan result untuk attempt-ruleset yang sama.
2. Unique constraint/transaksi mencegah duplikasi.
3. Worker yang kalah membaca hasil yang telah commit dan mengakhiri proses secara idempotent.
4. Bila tidak ada hasil committed, request dapat di-retry.

### EF-12 — Database Tidak Tersedia atau Commit Gagal

1. Database gagal menerima result atau score details.
2. Transaksi di-rollback.
3. Sistem tidak mengirim event sukses kepada PB-07.
4. Proses di-retry sesuai kebijakan job/orchestration.

### EF-13 — Event PB-07 Gagal Dikirim

1. Hasil PB-06 telah tersimpan dengan sukses.
2. Pengiriman event ke PB-07 gagal.
3. Hasil tetap tersimpan; sistem tidak mengulang insert/calculation.
4. Event delivery diulang menggunakan result ID dan idempotency key yang sama.

### EF-14 — Akses Lintas Pengguna Tidak Sah

1. Request pengguna mencoba membaca hasil milik user lain.
2. API memeriksa ownership berdasarkan sesi server, bukan user ID yang dipercaya dari request body.
3. Sistem menolak akses dan mencatat security event tanpa membocorkan keberadaan detail hasil pengguna lain.

## 9. Kondisi Akhir (Postconditions)

### 9.1. Scoring Berhasil

- Attempt PB-05 tetap `SUBMITTED` dan immutable.
- Result PB-06 tersimpan dengan referensi attempt serta ruleset/algoritma yang digunakan.
- Skor akhir masuk dalam skala ruleset dan cocok ke tepat satu kategori.
- Detail kontribusi scoring tersimpan sesuai kebutuhan audit.
- PB-07 menerima referensi hasil untuk memproses readiness dan penyajian profil.
- Tidak ada status readiness yang dihitung oleh PB-06.

### 9.2. Scoring Belum Dapat Dijalankan

- Attempt PB-05 tetap tidak berubah.
- Tidak ada skor atau kategori final yang dibuat.
- Status/kode error operasional dapat ditindaklanjuti.
- Pemrosesan dapat diulang setelah konfigurasi atau data diperbaiki.

### 9.3. Hasil Sudah Ada / Event Duplikat

- Hasil existing dipakai kembali.
- Tidak ada result atau score details duplikat.
- Pengiriman ke PB-07 dapat dilanjutkan tanpa menghitung ulang.

## 10. Business Rules Terkait

| ID | Aturan |
|---|---|
| BR-05 | Data/fitur personal hanya dapat diakses sesuai autentikasi dan otorisasi. |
| BR-06 | Input kuesioner berasal dari enam aspek PB-05. |
| BR-07 | Formula, bobot, rentang skor, dan aturan klasifikasi harus terdokumentasi serta dikelola terkendali. |
| BR-08 | Readiness `Belum Siap Berinvestasi` terpisah dari kategori risiko. |
| BR-09 | Hasil digunakan untuk personalisasi edukasi/filter informasi, bukan asesmen resmi APERD atau nasihat investasi personal. |
| BR-10 | Alokasi aset edukatif dan bukan instruksi transaksi; penyajian berada di PB-07. |
| BR-53 | Pemrosesan data pribadi mengikuti tujuan dan dasar pemrosesan yang sah. |
| RSC-BR-01 | Attempt harus `SUBMITTED`. |
| RSC-BR-02 | Ruleset cocok template dan waktu submit. |
| RSC-BR-03 | Ruleset harus sudah dipublikasikan dan disetujui pada waktu submit, efektif pada waktu tersebut, lengkap, dan immutable; archived ruleset dapat dipakai untuk attempt historis. |
| RSC-BR-04 | Hanya tiga kategori risiko PRD. |
| RSC-BR-05 | Satu skor harus cocok ke tepat satu classification band. |
| RSC-BR-06 | Event/result untuk attempt-ruleset idempotent. |
| RSC-BR-07 | Result dan detail disimpan atomik. |
| RSC-BR-08 | Revisi konfigurasi tidak mengubah hasil historis otomatis. |

## 11. Mermaid Flowchart

Diagram berikut adalah sumber flowchart visual `fc6-risk-scoring-classification.png`.

```mermaid
flowchart TD
    A([Mulai]) --> B[PB-05 mengirim trigger attempt submitted]
    B --> C[Terima assessment_attempt_id]
    C --> D[Ambil attempt dari database]
    D --> E{Attempt ditemukan dan SUBMITTED?}
    E -- Tidak --> X1[Tolak proses dan catat error]
    X1 --> Z([Selesai])
    E -- Ya --> F[Ambil jawaban, pertanyaan, opsi, template]
    F --> G{Relasi dan jawaban valid?}
    G -- Tidak --> X2[Hentikan tanpa hasil parsial]
    X2 --> Z
    G -- Ya --> H[Pilih ruleset yang dipublikasikan dan efektif pada submitted_at]
    H --> I{Telah dipublikasikan, approved, dan efektif saat submit?}
    I -- Tidak --> X3[Tandai konfigurasi belum siap]
    X3 --> Z
    I -- Ya --> J[Validasi mapping, algoritma, skala, dan classification bands]
    J --> K{Konfigurasi lengkap dan valid?}
    K -- Tidak --> X4[Tolak scoring dan catat kode error]
    X4 --> Z
    K -- Ya --> L{Result attempt-ruleset sudah ada?}
    L -- Ya --> M[Gunakan hasil existing secara idempotent]
    M --> R[Teruskan result reference ke PB-07]
    L -- Tidak --> N[Hitung skor dengan metode versi ruleset]
    N --> O[Petakan skor ke classification bands]
    O --> P{Tepat satu kategori cocok?}
    P -- Tidak --> X5[Hentikan; jangan pilih kategori default]
    X5 --> Z
    P -- Ya --> Q[Simpan result dan detail secara atomik]
    Q --> S{Commit berhasil?}
    S -- Tidak --> X6[Rollback dan jadwalkan retry]
    X6 --> Z
    S -- Ya --> T[Catat audit event]
    T --> R
    R --> U[PB-07 menerima skor dan kategori]
    U --> V[PB-07 melanjutkan proses readiness dan profile result]
    V --> Z
```

## 12. Referensi dan Traceability

- PRD: `product/_general/prd.md` bagian 5.1, 5.3, 6, 6.1, 7.2, 8.1, 8.2, 8.4, dan 8.6.
- Master Product Backlog: PB-06 — Risk Scoring & Classification.
- PB-05: `us5-risk-profiling-assessment.md`, `uf5-risk-profiling-assessment.md`, dan `dt5-risk-profiling-assessment.md`.
- Dokumen PB-06: `us6-risk-scoring-classification.md` dan `dt6-risk-scoring-classification.md`.
- PB-07: Financial Readiness & Profile Result.
- PB-30: Admin, Partnership, Compliance & System Management.

## 13. Catatan Implementasi untuk Role Terkait

- **System Analyst:** jangan menetapkan angka bobot, formula, atau thresholds tanpa persetujuan PO/domain reviewer; jaga pemisahan scoring PB-06 dan readiness PB-07; pastikan ruleset berversi dan hasil dapat direproduksi.
- **UI/UX Designer:** hasil final ditampilkan melalui PB-07; PB-06 cukup menyediakan status pemrosesan bila UI memerlukan indikator. Jangan menampilkan skor parsial atau kategori default.
- **Vibe Coder:** baca PRD, US/UF/DT PB-05 dan PB-06; gunakan satu schema database terpusat; validasi server-side; pilih ruleset menurut `submitted_at`; gunakan transaksi, idempotency, unique constraints, dan event delivery yang aman.
- **QA:** uji attempt draft/terkirim, template/ruleset mismatch, konfigurasi belum publish, mapping hilang/duplikat, score range, batas kategori, overlapping/gap, duplicate event, concurrent worker, rollback, retry, akses lintas pengguna, dan backward compatibility hasil historis.
- **Admin/Compliance/PO:** setujui metodologi, bobot, mapping opsi, skala, batas kategori, effective period, peninjau, dan dokumentasi alasan sebelum ruleset dipublikasikan.

---
