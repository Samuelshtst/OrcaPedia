# UF-05: Risk Profiling Assessment

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-05 |
| ID Product Backlog | PB-05 |
| Nama fitur | Risk Profiling Assessment |
| Aktor utama | Pengguna terdaftar (Registered User) |
| Aktor pendukung | Sistem OrcaPedia, layanan database, PB-06, PB-30 |
| Trigger utama | Pengguna membuka menu Risk Profiling Assessment |
| Hasil akhir utama | Attempt asesmen tersimpan dan berstatus `SUBMITTED` |
| Status database | **Perlu** |
| Dokumen terkait | `us5-risk-profiling-assessment.md`, `dt5-risk-profiling-assessment.md`, `product/_general/prd.md` |

## 2. Tujuan

Menggambarkan alur pengguna mengakses kuesioner profil risiko, membaca informasi penggunaan data, mengisi pertanyaan, menyimpan draft, memperbaiki jawaban, memvalidasi kelengkapan, dan mengirim jawaban untuk diproses oleh PB-06 serta digunakan oleh PB-07.

UF ini berhenti pada status penyimpanan jawaban yang berhasil. Penilaian skor/kategori risiko oleh PB-06 dan penentuan kesiapan finansial/penyajian hasil oleh PB-07 merupakan proses terpisah.

## 3. Aktor dan Sistem yang Terlibat

| Aktor/Sistem | Tanggung Jawab |
|---|---|
| Pengguna terdaftar | Memulai, mengisi, melanjutkan draft, mengubah jawaban, dan mengirim asesmen. |
| Authentication/Session Service PB-03 | Memvalidasi sesi dan menyediakan identitas `user_id` dari sisi server. |
| Risk Profiling Module PB-05 | Mengambil template aktif, membuat attempt, menyimpan jawaban, memvalidasi kelengkapan, dan mengunci submission. |
| Database OrcaPedia | Menyimpan template/pertanyaan/opsi, attempt, dan jawaban. |
| PB-06 Risk Scoring & Classification | Mengambil jawaban dari attempt submitted untuk menghitung skor dan kategori. |
| PB-07 Financial Readiness & Profile Result | Menggunakan jawaban/hasil yang relevan untuk readiness serta menampilkan hasil kepada pengguna. |
| Admin/Compliance PB-30 | Mengelola versi template, publikasi, informasi privasi, dan audit. |

## 4. Kondisi Awal (Preconditions)

1. Pengguna telah memiliki akun OrcaPedia yang memenuhi syarat akses.
2. Pengguna mempunyai sesi autentikasi yang valid dari PB-03.
3. Identitas pengguna diambil dari sesi server, bukan dari `user_id` yang dikirim bebas oleh browser.
4. Terdapat versi template kuesioner berstatus `PUBLISHED` dan berada dalam periode efektif yang dapat digunakan.
5. Template mempunyai pertanyaan dan pilihan jawaban yang telah lolos validasi konfigurasi.
6. Tujuan pengumpulan jawaban serta informasi privasi yang diperlukan telah ditetapkan oleh pihak produk/compliance.
7. Database dapat diakses untuk membaca template dan menyimpan attempt/jawaban.

## 5. Pemicu (Trigger)

Pengguna memilih menu atau tombol **Mulai Risk Profiling** dari area personal OrcaPedia.

## 6. Main Flow — Mengisi dan Mengirim Kuesioner

1. Pengguna membuka menu Risk Profiling Assessment.
2. Sistem memvalidasi sesi autentikasi melalui PB-03.
3. Sistem memperoleh `user_id` dari sesi server yang valid.
4. Sistem mencari template kuesioner berstatus `PUBLISHED` dan berada dalam periode efektif apabila tanggal efektif dikonfigurasi.
5. Sistem memeriksa apakah terdapat attempt `IN_PROGRESS` milik pengguna untuk versi template aktif.
6. Jika draft tersedia, sistem memuat draft tersebut. Jika tidak, sistem membuat attempt baru yang terhubung dengan pengguna dan template aktif.
7. Sistem menampilkan tujuan pengumpulan jawaban, informasi privasi, petunjuk pengisian, dan progres asesmen.
8. Sistem menampilkan pertanyaan serta pilihan jawaban dalam urutan template.
9. Pengguna membaca pertanyaan dan memilih satu opsi jawaban untuk pertanyaan yang sedang dikerjakan.
10. Sistem memvalidasi bahwa pertanyaan dan opsi merupakan bagian dari versi template pada attempt dan opsi masih aktif.
11. Sistem menyimpan atau memperbarui jawaban pada pasangan `attempt_id` dan `question_id`.
12. Sistem memperbarui waktu simpan dan indikator pertanyaan terjawab.
13. Pengguna melanjutkan hingga seluruh pertanyaan wajib selesai dijawab. Langkah penyimpanan diulangi untuk setiap pertanyaan.
14. Sistem menampilkan ringkasan kelengkapan jawaban.
15. Pengguna memilih tombol Submit dan mengonfirmasi pengiriman final.
16. Sistem memvalidasi ulang sesi, status attempt, kepemilikan attempt, versi template, seluruh jawaban, dan kelengkapan pertanyaan wajib.
17. Jika seluruh validasi berhasil, sistem mengubah status attempt menjadi `SUBMITTED`, mengisi `submitted_at`, dan mengunci jawaban secara atomik.
18. Sistem mencatat event submit untuk audit terpusat PB-30 dengan minimisasi data.
19. Sistem mengembalikan status bahwa jawaban berhasil dikirim dan menyediakan referensi `assessment_attempt_id` untuk proses berikutnya.
20. PB-05 mengirimkan/menyediakan event atau referensi attempt submitted bagi PB-06. PB-05 tidak menghitung skor atau menetapkan hasil risiko.
21. Pengguna melihat konfirmasi bahwa jawaban telah dikirim untuk diproses lebih lanjut.

## 7. Alternative Flow — Alur Alternatif

### AF-01 — Melanjutkan Draft yang Sudah Ada

1. Pada langkah 5 Main Flow, sistem menemukan attempt `IN_PROGRESS` untuk pengguna dan versi template aktif.
2. Sistem mengambil jawaban draft yang sudah tersimpan.
3. Sistem menampilkan pertanyaan dan pilihan jawaban dengan status jawaban sebelumnya.
4. Pengguna melanjutkan dari pertanyaan yang belum terjawab atau memilih memperbarui jawaban sebelumnya.
5. Proses kembali ke langkah 9 Main Flow.

### AF-02 — Pengguna Mengubah Jawaban Draft

1. Pengguna membuka pertanyaan yang telah dijawab.
2. Pengguna memilih opsi lain.
3. Sistem memvalidasi opsi baru terhadap pertanyaan dan template.
4. Sistem memperbarui record jawaban untuk `attempt_id` dan `question_id` yang sama.
5. Sistem tidak membuat record jawaban duplikat untuk pertanyaan tersebut.
6. Pengguna melanjutkan pengisian.

### AF-03 — Pengguna Keluar Sebelum Submit

1. Pengguna menutup halaman, berpindah menu, atau logout sebelum submit.
2. Sistem mempertahankan jawaban yang telah berhasil tersimpan pada backend.
3. Attempt tetap berstatus `IN_PROGRESS`.
4. Ketika pengguna login kembali dan membuka asesmen, sistem menawarkan atau langsung memuat draft yang dapat dilanjutkan.

### AF-04 — Pengiriman Ditahan Karena Jawaban Belum Lengkap

1. Pengguna menekan Submit sebelum seluruh pertanyaan wajib dijawab.
2. Sistem menghitung kelengkapan berdasarkan pertanyaan wajib pada versi template attempt.
3. Sistem menampilkan daftar/penanda pertanyaan yang belum dijawab.
4. Attempt tetap `IN_PROGRESS`; jawaban yang telah tersimpan tidak dihapus.
5. Pengguna melengkapi jawaban dan mengulangi submit.

### AF-05 — Versi Template Baru Dipublikasikan saat Draft Berjalan

1. Admin mempublikasikan versi kuesioner baru melalui PB-30 ketika pengguna masih mempunyai draft pada versi lama.
2. Sistem tidak mengubah referensi `template_id` pada attempt yang sedang berlangsung.
3. Pengguna menyelesaikan draft berdasarkan pertanyaan dan opsi versi lama.
4. Attempt baru, apabila diizinkan kebijakan retake, menggunakan versi template baru.
5. PB-06 membaca versi asal untuk memproses jawaban secara konsisten.

### AF-06 — Submit Dikirim Ulang

1. Pengguna mengirim Submit, tetapi respons tidak diterima browser karena timeout.
2. Pengguna menekan Submit kembali atau client mengulang request.
3. Sistem memeriksa status attempt.
4. Jika attempt sudah `SUBMITTED`, sistem mengembalikan status dan timestamp submit yang sama tanpa membuat submission baru.

### AF-07 — Belum Ada Template Aktif

1. Sistem tidak menemukan template berstatus `PUBLISHED` yang berada dalam periode efektif.
2. Sistem tidak membuat attempt.
3. Sistem menampilkan informasi bahwa fitur asesmen sementara belum tersedia.
4. Pengguna dapat kembali ke dashboard atau halaman sebelumnya.

## 8. Exception Flow — Kondisi Pengecualian

### EF-01 — Sesi Tidak Valid atau Kedaluwarsa

1. Sistem gagal memvalidasi sesi saat halaman dibuka atau saat menyimpan jawaban/submit.
2. Sistem menolak operasi.
3. Data yang belum berhasil di-commit tidak dianggap tersimpan.
4. Pengguna diarahkan login kembali melalui PB-03.

### EF-02 — Template Tidak Tersedia atau Tidak Valid

1. Sistem tidak menemukan template aktif, atau template tidak memiliki pertanyaan/opsi yang valid.
2. Sistem menghentikan pembuatan attempt.
3. Sistem menampilkan status layanan belum tersedia.
4. Sistem mencatat event konfigurasi tanpa mengekspos detail internal kepada pengguna.

### EF-03 — Pertanyaan atau Opsi Tidak Termasuk Template Attempt

1. Request membawa `question_id` atau `option_id` yang tidak termasuk dalam versi template attempt.
2. Sistem menolak request.
3. Jawaban sebelumnya tetap dipertahankan.
4. Event anomali dapat dikirim ke mekanisme keamanan/audit PB-30.

### EF-04 — Opsi Sudah Tidak Aktif atau Tidak Ditemukan

1. Sistem tidak dapat memvalidasi pilihan jawaban.
2. Sistem tidak menyimpan jawaban baru.
3. Sistem meminta client memuat ulang pertanyaan/opsi yang sah.

### EF-05 — Attempt Tidak Dimiliki Pengguna

1. Pengguna mengirim ID attempt milik akun lain.
2. Sistem mencocokkan owner attempt dengan `user_id` dari sesi server.
3. Sistem menolak akses tanpa menampilkan jawaban atau detail pemilik lain.

### EF-06 — Attempt Sudah Submitted

1. Sistem menerima request perubahan atau submit pada attempt `SUBMITTED`.
2. Sistem menolak perubahan jawaban.
3. Untuk request submit ulang, sistem mengembalikan status submit yang sudah ada secara idempotent.

### EF-07 — Jawaban Wajib Belum Lengkap

1. Sistem memeriksa jawaban saat submit.
2. Satu atau lebih pertanyaan wajib belum mempunyai jawaban valid.
3. Sistem menolak submit dan mengarahkan pengguna ke bagian yang perlu dilengkapi.
4. Attempt tetap `IN_PROGRESS`.

### EF-08 — Gagal Menyimpan Jawaban

1. Database atau jaringan mengalami gangguan saat menyimpan jawaban.
2. Sistem melakukan rollback terhadap operasi yang gagal.
3. Sistem tidak menampilkan indikator saved untuk jawaban yang belum terkonfirmasi.
4. Sistem menampilkan pesan gagal dan menyediakan tindakan retry.

### EF-09 — Gagal Melakukan Submit Atomik

1. Sistem gagal menyimpan status `SUBMITTED`, waktu submit, atau penguncian jawaban.
2. Seluruh transaksi submit di-rollback.
3. Attempt tetap pada status terakhir yang konsisten (`IN_PROGRESS` jika belum pernah berhasil submit).
4. Sistem meminta pengguna mencoba kembali.

### EF-10 — Terjadi Konflik Simpan Bersamaan

1. Pengguna membuka draft yang sama pada lebih dari satu tab/perangkat.
2. Dua request mencoba memperbarui jawaban yang sama secara bersamaan.
3. Sistem menggunakan transaksi, updated timestamp/version check, atau mekanisme concurrency control yang dipilih pada implementasi.
4. Sistem menghindari penggandaan jawaban dan memberi informasi bila data perlu dimuat ulang.

### EF-11 — Template Berubah/Tidak Konsisten

1. Sistem mendeteksi pertanyaan/opsi yang dibaca tidak cocok dengan `template_id` attempt.
2. Sistem menghentikan operasi dan tidak mengubah jawaban.
3. Event konfigurasi dicatat untuk pemeriksaan admin.
4. Attempt harus tetap menggunakan versi template yang menjadi referensinya.

### EF-12 — Koneksi Terputus setelah Commit

1. Database berhasil menyimpan jawaban atau submit, tetapi respons ke browser terputus.
2. Client melakukan retry.
3. Sistem membaca status data yang sudah tersimpan dan mengembalikan hasil commit yang sama.
4. Sistem tidak membuat jawaban atau submission ganda.

## 9. Kondisi Akhir (Postconditions)

### 9.1. Draft Berhasil Disimpan

- Attempt mempunyai status `IN_PROGRESS`.
- Jawaban yang tersimpan terhubung ke pengguna, attempt, pertanyaan, dan opsi yang sesuai.
- Pengguna dapat melanjutkan draft pada sesi berikutnya sesuai kebijakan retensi.
- Belum ada skor atau kategori risiko yang dihasilkan PB-05.

### 9.2. Submission Berhasil

- Attempt mempunyai status `SUBMITTED` dan `submitted_at` terisi.
- Jawaban pada attempt tidak dapat diubah.
- Versi template tetap terikat pada attempt.
- Referensi attempt tersedia bagi PB-06 dan PB-07.
- Pengguna hanya menerima konfirmasi pengiriman, bukan klasifikasi hasil.

### 9.3. Submission Gagal

- Tidak ada perubahan status parsial.
- Attempt tetap `IN_PROGRESS` apabila belum pernah berhasil dikirim.
- Jawaban yang sebelumnya sudah commit tetap tersedia.
- Pengguna memperoleh pesan yang aman dan dapat mencoba kembali.

## 10. Business Rules Terkait

| ID | Aturan |
|---|---|
| BR-05 | Fitur personal memerlukan akun terdaftar serta autentikasi yang sesuai. |
| BR-06 | Pertanyaan meliputi enam aspek sebagaimana ditentukan PRD. |
| BR-07 | Scoring dan klasifikasi terkontrol berada pada PB-06, bukan PB-05. |
| BR-08 | Status kesiapan finansial terpisah dan berada pada PB-07. |
| BR-09 | Hasil profiling bukan pengganti asesmen resmi APERD atau nasihat investasi personal. |
| BR-53 | Data pribadi diproses sesuai tujuan, dasar pemrosesan, batas penggunaan, dan hak subjek data. |
| RPA-BR-01 | Attempt hanya boleh dibaca/diubah oleh pemilik berdasarkan sesi server. |
| RPA-BR-02 | Attempt dikunci pada satu versi template. |
| RPA-BR-03 | Opsi jawaban harus cocok dengan pertanyaan dan versi attempt. |
| RPA-BR-04 | Draft dapat diperbarui; submission final immutable. |
| RPA-BR-05 | Pertanyaan wajib harus lengkap sebelum submit. |
| RPA-BR-06 | PB-05 tidak menyimpan skor, kategori risiko, atau readiness. |
| RPA-BR-07 | Submit harus atomik dan aman terhadap request berulang. |
| RPA-BR-08 | Versi template yang sudah digunakan tidak diedit; perubahan memakai versi baru. |

## 11. Mermaid Flowchart

Diagram berikut merupakan sumber utama untuk flowchart visual `fc5-risk-profiling-assessment.png`.

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna membuka Risk Profiling Assessment]
    B --> C{Sesi PB-03 valid?}
    C -- Tidak --> X1[Redirect ke Login]
    X1 --> Z([Selesai])
    C -- Ya --> D[Ambil user_id dari sesi server]
    D --> E{Template PUBLISHED dan berada dalam periode efektif tersedia?}
    E -- Tidak --> X2[Tampilkan asesmen belum tersedia]
    X2 --> Z
    E -- Ya --> F[Cari draft IN_PROGRESS untuk versi template]
    F --> G{Draft ditemukan?}
    G -- Ya --> H[Muat draft dan jawaban tersimpan]
    G -- Tidak --> I[Buat attempt IN_PROGRESS]
    H --> J[Tampilkan tujuan, privasi, pertanyaan, dan opsi]
    I --> J
    J --> K[Pengguna memilih jawaban]
    K --> L{Opsi valid untuk pertanyaan dan template?}
    L -- Tidak --> X3[Tolak jawaban dan tampilkan validasi]
    X3 --> K
    L -- Ya --> M[Simpan atau perbarui jawaban]
    M --> N{Masih ada pertanyaan?}
    N -- Ya --> K
    N -- Tidak --> O[Tampilkan ringkasan kelengkapan]
    O --> P{Semua pertanyaan wajib terjawab?}
    P -- Tidak --> X4[Tandai pertanyaan belum lengkap]
    X4 --> K
    P -- Ya --> Q[Pengguna konfirmasi Submit]
    Q --> R[Validasi ulang sesi, owner, jawaban, dan status attempt]
    R --> S{Validasi berhasil?}
    S -- Tidak --> X5[Tolak submit dan tampilkan pesan]
    X5 --> O
    S -- Ya --> T[Commit SUBMITTED dan submitted_at secara atomik]
    T --> U[Kunci jawaban dan catat audit event]
    U --> V[Sediakan assessment_attempt_id untuk PB-06]
    V --> W[Tampilkan konfirmasi jawaban terkirim]
    W --> Z
```

## 12. Referensi dan Traceability

- PRD: `product/_general/prd.md` bagian 5.3, 6, 6.1, 7.2, 8.1, 8.2, 8.4, dan 8.6.
- Master Product Backlog: PB-05 — Risk Profiling Assessment.
- User Story: `us5-risk-profiling-assessment.md`.
- Database Requirement: `dt5-risk-profiling-assessment.md`.
- PB-06: Risk Scoring & Classification.
- PB-07: Financial Readiness & Profile Result.
- PB-30: Admin, Partnership, Compliance & System Management.

## 13. Catatan Implementasi untuk Role Terkait

- **System Analyst:** menjaga batas antara pengumpulan jawaban (PB-05), scoring/classification (PB-06), dan readiness/result (PB-07); memastikan semua aspek PRD terwakili tanpa menambah formula yang belum disetujui.
- **UI/UX Designer:** menampilkan pertanyaan dengan istilah sederhana, progres yang jelas, status autosave/tersimpan, informasi privasi, dan tidak menampilkan skor sebelum PB-06/PB-07.
- **Vibe Coder:** membaca PRD dan seluruh DT terkait; menggunakan satu `db/schema.prisma`; mengikat attempt ke user/session server; memvalidasi opsi dan owner; menerapkan transaksi untuk submit; mempertahankan versi template.
- **QA:** menguji draft/resume, validasi enam aspek, opsi invalid, pertanyaan wajib kosong, submit ganda, session expiry, akses silang akun, pergantian versi, race condition, serta rollback.
- **Admin/Compliance:** meninjau redaksi, pilihan jawaban, privacy notice, versi, masa berlaku, serta kewenangan publikasi template melalui PB-30.

---
