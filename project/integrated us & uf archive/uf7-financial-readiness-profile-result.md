# UF-07: Financial Readiness & Profile Result

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-07 |
| ID Product Backlog | PB-07 |
| Nama fitur | Financial Readiness & Profile Result |
| Aktor utama | Pengguna terdaftar |
| Aktor pendukung | PB-03 Authentication, PB-05 Risk Profiling Assessment, PB-06 Risk Scoring & Classification, PB-30 Admin/Compliance, database dan layanan konten |
| Tujuan flow | Menentukan readiness secara terpisah dan menampilkan hasil profil serta ilustrasi alokasi edukatif. |
| Trigger | Attempt PB-05 telah `SUBMITTED` dan hasil scoring PB-06 berhasil tersedia, atau pengguna membuka kembali hasilnya. |
| Output | Hasil kategori risiko, status readiness, penjelasan profil, ilustrasi edukatif, dan panduan edukasi. |

## 2. Tujuan

User flow ini menjelaskan proses dari penerimaan hasil asesmen yang valid hingga pengguna melihat halaman hasil profil. PB-07 mengambil kategori risiko dari PB-06 tanpa mengubahnya, mengevaluasi kesiapan finansial dengan ruleset PB-07 tersendiri berdasarkan jawaban kondisi finansial PB-05, kemudian menyiapkan penjelasan karakteristik profil dan ilustrasi alokasi aset edukatif.

Status Belum Siap Berinvestasi merupakan status readiness tersendiri, bukan kategori risiko. Pengguna yang berstatus tersebut tetap dapat mempunyai kategori Konservatif, Moderat, atau Agresif. Halaman hasil harus mengutamakan edukasi kesiapan finansial dan tidak otomatis mengarahkan pengguna ke pembelian produk.

## 3. Aktor dan Sistem yang Terlibat

| Aktor/Sistem | Peran |
|---|---|
| Pengguna terdaftar | Membuka hasil asesmen dan membaca penjelasan profil. |
| Authentication & Session Service PB-03 | Memastikan sesi aktif dan identitas pengguna. |
| Risk Profiling Assessment PB-05 | Menyediakan attempt, template, pertanyaan, opsi, dan jawaban submitted. |
| Risk Scoring & Classification PB-06 | Menyediakan hasil skor dan kategori risiko. |
| Financial Readiness Service PB-07 | Mengevaluasi kesiapan finansial menggunakan ruleset terpisah. |
| Profile Presentation Service PB-07 | Menggabungkan readiness, kategori risiko, konten penjelasan, dan ilustrasi aset. |
| PB-30 Admin/Compliance | Mengelola/menyetujui konfigurasi dan konten yang berwenang serta audit. |
| Database terpusat | Menyimpan hasil, ruleset, ilustrasi berversi, relasi, serta audit metadata. |

## 4. Kondisi Awal (Preconditions)

1. Pengguna telah memiliki akun aktif dan sesi login valid melalui PB-03.
2. Pengguna telah menyelesaikan attempt kuesioner PB-05 dengan status `SUBMITTED`.
3. Attempt mempunyai `submitted_at` dan template yang valid.
4. PB-06 telah menghasilkan `risk_assessment_result` yang valid untuk attempt tersebut.
5. Hasil PB-06 terhubung dengan pengguna dan attempt yang sama.
6. Financial readiness ruleset yang sesuai tersedia dalam status `PUBLISHED`, disetujui, lengkap, dan efektif pada waktu submit attempt.
7. Allocation illustration set yang sesuai dengan kategori risiko tersedia dan telah dipublikasikan apabila ilustrasi akan ditampilkan.
8. Konten penjelasan karakteristik profil dan panduan edukasi yang relevan telah disetujui untuk digunakan.
9. Pengguna hanya meminta data hasil yang menjadi hak aksesnya sendiri.

**Catatan:** apabila ruleset atau allocation set belum disetujui, sistem tidak boleh menggantinya dengan konfigurasi default yang tidak tervalidasi. Hasil dapat berstatus menunggu konfigurasi/layanan dan tidak ditampilkan seolah final.

## 5. Pemicu (Trigger)

Flow dimulai ketika salah satu kondisi berikut terjadi:

- Event internal memberi tahu PB-07 bahwa scoring PB-06 untuk attempt tertentu telah berhasil.
- Pengguna membuka halaman hasil profil setelah asesmen selesai.
- Pengguna membuka kembali hasil historis yang sebelumnya telah tersimpan.

## 6. Main Flow — Evaluasi Readiness dan Menampilkan Hasil Profil

1. Pengguna login dan membuka halaman **Hasil Profil**.
2. Authentication Service PB-03 memvalidasi sesi dan mengambil identitas `user_id` dari konteks server.
3. Frontend meminta hasil profil tanpa mempercayai `user_id` bebas dari browser.
4. PB-07 mencari attempt PB-05 terbaru yang eligible sesuai kebijakan retake yang telah disetujui.
5. Sistem memvalidasi attempt berstatus `SUBMITTED`, memiliki `submitted_at`, serta milik pengguna yang sedang login.
6. PB-07 mengambil hasil scoring PB-06 yang terhubung ke attempt dan user yang sama.
7. Sistem memvalidasi bahwa `risk_category` berisi salah satu kategori resmi: `CONSERVATIVE`, `MODERATE`, atau `AGGRESSIVE`.
8. PB-07 mengambil `template_id`, `submitted_at`, jawaban, pertanyaan, dan opsi dari data PB-05 yang tersimpan.
9. Sistem memilih financial readiness ruleset berdasarkan template serta waktu submit attempt.
10. Sistem memastikan ruleset berstatus `PUBLISHED`, sudah disetujui, lengkap, immutable, dan efektif untuk waktu submit.
11. Sistem mengevaluasi kriteria readiness yang dikonfigurasi, dengan input yang disetujui (dasar awal adalah jawaban kategori `FINANCIAL_CONDITION`).
12. Sistem mengagregasi hasil kriteria sesuai metode yang tercantum pada ruleset; sistem tidak memakai total score atau risk category PB-06 untuk menggantikan evaluasi readiness.
13. Jika evaluasi valid, sistem menentukan readiness status sesuai definisi ruleset (minimal mendukung status Belum Siap Berinvestasi dan status pembanding yang disetujui).
14. Sistem memilih allocation illustration set yang sesuai dengan `risk_category` dan versi efektif yang berlaku.
15. Sistem memvalidasi set ilustrasi: status publish/approval, kecocokan kategori, periode efektif, kelengkapan komponen, dan aturan total persentase jika model menggunakan komposisi tetap.
16. Sistem menyimpan hasil readiness secara atomik dengan referensi attempt, hasil PB-06, readiness ruleset, allocation set, status, reason code, dan waktu evaluasi.
17. Sistem menyiapkan output profil: kategori risiko dari PB-06, status readiness dari PB-07, penjelasan karakteristik, komponen ilustrasi, disclaimer, dan kode panduan edukasi.
18. Jika readiness `NOT_READY`/Belum Siap Berinvestasi, sistem menonjolkan materi edukasi kesiapan finansial, dana darurat, pengelolaan kewajiban, dan pemahaman risiko; tidak menampilkan CTA otomatis untuk membeli produk.
19. Jika readiness status pembanding, sistem menampilkan penjelasan readiness yang telah disetujui tanpa mengubah kategori risiko.
20. Halaman menampilkan hasil dengan label edukatif dan disclaimer bahwa hasil bukan suitability resmi APERD atau nasihat investasi personal.
21. PB-07 mengirim data profil yang telah disetujui sebagai output terstruktur untuk PB-08.
22. Pengguna dapat membaca hasil profil dan memilih kembali ke area edukasi tanpa melakukan transaksi apa pun.
23. Flow selesai.

## 7. Alternative Flow — Alur Alternatif

### AF-01 — Hasil Sudah Pernah Dihitung untuk Attempt yang Sama

1. Pengguna membuka hasil profil untuk attempt yang sama.
2. PB-07 menemukan `financial_readiness_result` dengan kombinasi attempt dan ruleset yang sama.
3. Sistem memvalidasi bahwa referensi PB-06 dan versi konfigurasi hasil masih konsisten.
4. Sistem menggunakan hasil existing, bukan membuat hasil baru.
5. Sistem melanjutkan ke penyusunan halaman hasil.

### AF-02 — Pengguna Membuka Hasil Historis

1. Pengguna memilih hasil historis yang memang tersedia dalam kebijakan produk.
2. Sistem memvalidasi ownership terhadap user dari sesi server.
3. PB-07 mengambil hasil readiness, hasil PB-06, serta versi allocation set yang tersimpan pada record historis.
4. Sistem tidak mengganti konfigurasi dengan versi terbaru.
5. Sistem menampilkan hasil sesuai snapshot/version reference saat hasil dibuat.

### AF-03 — Pengguna Menyelesaikan Retake

1. Pengguna menyelesaikan attempt baru di PB-05 sesuai kebijakan retake.
2. PB-06 menghasilkan skor/kategori baru untuk attempt baru.
3. PB-07 menerima trigger baru dengan `assessment_attempt_id` baru.
4. Sistem mengevaluasi readiness berdasarkan ruleset yang efektif untuk timestamp submit attempt baru.
5. Hasil baru disimpan dengan relasi baru; hasil sebelumnya tetap tersimpan.
6. Sistem menentukan hasil mana yang dianggap aktif/terbaru berdasarkan kebijakan retake yang disetujui.

### AF-04 — Allocation Set Baru Berlaku untuk Attempt Baru

1. Administrator/approver PB-30 menerbitkan allocation illustration set versi baru.
2. Attempt lama tetap merujuk ke set yang sebelumnya digunakan.
3. Attempt baru memilih set yang berlaku berdasarkan kategori dan waktu efektifnya.
4. Hasil historis tidak dihitung ulang otomatis.

### AF-05 — Readiness Berhasil tetapi Konten Penjelasan Tertunda

1. Readiness result dan risk category berhasil ditemukan.
2. Sistem tidak menemukan konten deskripsi yang cocok pada content service.
3. Sistem menampilkan hasil terstruktur yang aman dengan pesan bahwa penjelasan belum tersedia, atau menandai halaman belum lengkap sesuai kebijakan UI.
4. Sistem tidak membuat penjelasan generik yang dapat mengubah makna kategori.
5. Error dicatat untuk ditindaklanjuti content owner.

### AF-06 — Satu Hasil Digunakan oleh Dashboard PB-08

1. PB-07 menyelesaikan dan menyimpan hasil.
2. PB-08 meminta data profil melalui kontrak internal.
3. PB-07 mengembalikan ID hasil, kategori risiko, readiness status, kode panduan edukasi, dan referensi ilustrasi.
4. PB-07 tidak mengirim jawaban mentah, password, session token, atau detail sensitif yang tidak dibutuhkan.

### AF-07 — Ilustrasi Tidak Dapat Ditampilkan karena Set Tidak Valid

1. PB-07 menemukan set ilustrasi dengan kategori yang cocok.
2. Validasi menemukan set belum approved, tidak efektif, atau total komponen persentase tidak valid.
3. Sistem tidak menampilkan angka ilustrasi dari set tersebut.
4. Sistem tetap mempertahankan hasil risiko/readiness yang valid dan menampilkan pemberitahuan bahwa ilustrasi belum tersedia, atau menandai presentasi belum lengkap sesuai kebijakan.
5. Sistem mencatat error konfigurasi untuk PB-30.

## 8. Exception Flow — Kondisi Pengecualian

### EF-01 — Sesi Login Tidak Valid

1. Pengguna meminta halaman hasil tanpa sesi valid.
2. PB-03 menolak autentikasi.
3. Sistem meminta pengguna login kembali.
4. Tidak ada data hasil personal yang dikembalikan.

### EF-02 — Attempt Tidak Ditemukan atau Bukan Milik Pengguna

1. Request mengacu pada attempt yang tidak ada atau bukan milik pengguna aktif.
2. Sistem menolak request tanpa membocorkan detail record milik pihak lain.
3. Security event dicatat dengan metadata minimum.

### EF-03 — Attempt Belum Submitted

1. Sistem menemukan attempt `IN_PROGRESS` atau `ABANDONED`.
2. Sistem menolak proses readiness.
3. Tidak ada hasil readiness final yang dibuat.
4. Pengguna diarahkan kembali ke proses asesmen sesuai statusnya.

### EF-04 — Hasil Scoring PB-06 Belum Tersedia

1. Attempt submitted ditemukan.
2. Sistem tidak menemukan hasil PB-06 yang valid.
3. PB-07 tidak menjalankan scoring sendiri.
4. Proses ditandai menunggu/failed dan dapat dicoba kembali setelah PB-06 selesai.
5. UI menampilkan pesan bahwa hasil profil sedang diproses atau belum tersedia.

### EF-05 — Hasil Scoring Tidak Sesuai Attempt atau User

1. PB-07 menemukan hasil PB-06 tetapi `attempt_id`/`user_id` tidak cocok.
2. Sistem menolak pemrosesan dan mencatat integrity/security event.
3. Tidak ada profil final yang ditampilkan.

### EF-06 — Readiness Ruleset Tidak Ditemukan

1. Attempt dan result PB-06 valid.
2. Sistem tidak menemukan ruleset yang sesuai template dan `submitted_at`.
3. Sistem tidak membuat readiness status default.
4. Status proses ditandai menunggu konfigurasi atau gagal sesuai error code.
5. Admin/PO perlu memperbaiki dan memublikasikan konfigurasi melalui PB-30.

### EF-07 — Readiness Ruleset Belum Publish/Approval

1. Ruleset ditemukan tetapi berstatus `DRAFT`/`UNDER_REVIEW`, belum disetujui, atau belum efektif.
2. Sistem menolak penggunaannya untuk hasil final.
3. Tidak ada readiness result final yang dibuat.

### EF-08 — Ruleset Tidak Lengkap atau Ambigu

1. Sistem memvalidasi kriteria readiness.
2. Ada pertanyaan yang diwajibkan tetapi tidak dipetakan, mapping opsi hilang/duplikat, atau metode agregasi tidak dikenal.
3. Sistem menghentikan evaluasi.
4. Tidak ada status `READY`/`NOT_READY` yang dihasilkan.
5. Error konfigurasi dicatat tanpa menampilkan detail rule internal kepada pengguna.

### EF-09 — Jawaban Kategori Kondisi Finansial Tidak Lengkap

1. Attempt berstatus submitted tetapi jawaban yang diperlukan ruleset tidak tersedia atau tidak konsisten.
2. Sistem tidak mengasumsikan pengguna belum siap hanya karena ada data kosong.
3. Proses ditandai tidak dapat dievaluasi.
4. Hasil PB-05 tidak diubah; kebutuhan koreksi mengikuti kebijakan retake/operasional.

### EF-10 — Tidak Ada Allocation Set untuk Kategori

1. Readiness berhasil dihitung dan risk category valid.
2. Sistem tidak menemukan allocation set yang disetujui untuk kategori tersebut.
3. Sistem tidak memakai komposisi kategori lain sebagai pengganti.
4. Angka ilustrasi tidak ditampilkan; status ketidaklengkapan ditampilkan secara aman.

### EF-11 — Allocation Set Tidak Valid

1. Allocation set ditemukan.
2. Set tidak efektif, tidak di-approve, komponen tidak lengkap, atau jumlah persentase tidak sesuai aturan model.
3. Sistem menolak set tersebut.
4. Hasil historis/readiness yang sudah tersimpan tidak diubah; presentasi ilustrasi dinyatakan tidak tersedia.

### EF-12 — Database atau Transaction Gagal

1. Evaluasi readiness telah dihitung di memory/service.
2. Database gagal saat menyimpan result dan relasi.
3. Transaksi dibatalkan seluruhnya.
4. Tidak ada result parsial yang dianggap final.
5. Retry menggunakan idempotency key yang sama setelah layanan pulih.

### EF-13 — Event Duplikat atau Pemrosesan Bersamaan

1. Trigger PB-06 diterima lebih dari satu kali atau dua worker memproses attempt yang sama.
2. Sistem memeriksa unique key/idempotency key.
3. Satu hasil final disimpan untuk kombinasi attempt-ruleset.
4. Worker lain menggunakan hasil existing atau berhenti dengan status idempotent success.

### EF-14 — Event ke PB-08 Gagal Dikirim

1. PB-07 berhasil menyimpan result.
2. Pengiriman event/notification ke PB-08 gagal.
3. Result tetap tersimpan.
4. Sistem mengulang delivery dengan identifier dan idempotency key yang sama.
5. Sistem tidak membuat hasil readiness baru.

### EF-15 — Konten atau Disclaimer Tidak Tersedia

1. Hasil dan alokasi valid.
2. Sistem tidak menemukan disclaimer atau konten wajib yang sesuai versi.
3. Sistem tidak menampilkan ilustrasi tanpa disclaimer.
4. Halaman menampilkan kondisi belum lengkap/try again sesuai kebijakan.
5. Issue diteruskan ke content owner/compliance.

### EF-16 — Pengguna Mencoba Mengubah Hasil dari Browser

1. Pengguna memodifikasi payload kategori risiko, readiness status, allocation percentage, atau user ID di browser.
2. Server tidak mempercayai nilai hasil dari client.
3. Server mengambil hasil final dari database berdasarkan sesi dan ID hasil yang sah.
4. Request modifikasi ditolak; audit/security event dicatat.

## 9. Kondisi Akhir (Postconditions)

### 9.1. Evaluasi dan Presentasi Berhasil

- Attempt PB-05 tetap `SUBMITTED` dan tidak berubah.
- Hasil PB-06 tetap menjadi sumber tunggal kategori risiko.
- Financial readiness result tersimpan dan terhubung dengan attempt serta result PB-06.
- Readiness ruleset dan versi yang dipakai tercatat.
- Allocation set yang ditampilkan direferensikan agar komposisi historis dapat ditelusuri.
- Halaman hasil menampilkan kategori risiko, status readiness, penjelasan, ilustrasi edukatif, serta disclaimer.
- Pengguna Belum Siap Berinvestasi menerima informasi edukasi dan tidak didorong otomatis ke transaksi.
- PB-08 dapat menggunakan output terstruktur PB-07.

### 9.2. Proses Belum Dapat Diselesaikan

- Tidak ada status readiness final yang dibuat dari data/configuration invalid.
- Attempt, jawaban, dan hasil scoring PB-06 tidak berubah.
- Error/status operasional dapat ditindaklanjuti.
- Proses dapat dicoba kembali setelah data atau konfigurasi valid.

### 9.3. Hasil Existing / Event Duplikat

- Sistem memakai hasil existing untuk kombinasi attempt-ruleset yang sama.
- Tidak ada financial readiness result duplikat.
- Versi historis ruleset dan allocation set tetap terjaga.

## 10. Business Rules Terkait

| ID | Aturan |
|---|---|
| BR-05 | Hasil personal hanya dapat diakses melalui autentikasi dan ownership check. |
| BR-06 | Sumber asesmen mencakup enam aspek; readiness menggunakan aspek finansial yang disetujui. |
| BR-07 | Kategori risiko berasal dari scoring PB-06 yang dikendalikan versinya. |
| BR-08 | Belum Siap Berinvestasi adalah status terpisah dari kategori risiko. |
| BR-09 | Hasil dipakai untuk personalisasi edukasi/penyaringan informasi, bukan asesmen resmi APERD atau nasihat personal. |
| BR-10 | Ilustrasi alokasi aset bersifat edukatif, bukan jaminan atau instruksi transaksi. |
| BR-53 | Data pribadi diproses dengan dasar, tujuan, akses, dan retensi yang sesuai. |
| FR-BR-01 | Readiness ruleset terpisah dari scoring ruleset PB-06. |
| FR-BR-02 | Ruleset harus cocok template dan `submitted_at`. |
| FR-BR-03 | Attempt submitted dan hasil PB-06 tidak diubah. |
| FR-BR-04 | Kesalahan konfigurasi tidak menghasilkan readiness default. |
| FR-BR-05 | Allocation set harus sesuai kategori, published, approved, dan efektif. |
| FR-BR-06 | Komposisi fixed percentage harus memenuhi validasi total sesuai model yang disetujui. |
| FR-BR-07 | `NOT_READY` memprioritaskan edukasi dan tidak memicu CTA transaksi otomatis. |
| FR-BR-08 | Pemrosesan dan hasil harus idempotent serta historis. |

## 11. Mermaid Flowchart

Diagram berikut merupakan sumber flowchart visual `fc7-financial-readiness-profile-result.png`.

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna membuka Hasil Profil]
    B --> C{Sesi PB-03 valid?}
    C -- Tidak --> X1[Meminta login kembali]
    X1 --> Z([Selesai])
    C -- Ya --> D[Ambil user_id dari sesi server]
    D --> E[Ambil attempt PB-05 milik pengguna]
    E --> F{Attempt SUBMITTED?}
    F -- Tidak --> X2[Tampilkan asesmen belum selesai]
    X2 --> Z
    F -- Ya --> G[Ambil hasil scoring PB-06]
    G --> H{Result valid dan cocok?}
    H -- Tidak --> X3[Tandai menunggu / gagal]
    X3 --> Z
    H -- Ya --> I[Ambil jawaban kondisi finansial PB-05]
    I --> J[Pilih readiness ruleset sesuai template dan submitted_at]
    J --> K{Ruleset published, approved, lengkap, efektif?}
    K -- Tidak --> X4[Jangan buat readiness final]
    X4 --> Z
    K -- Ya --> L[Evaluasi kriteria dengan metode ruleset]
    L --> M{Evaluasi valid dan lengkap?}
    M -- Tidak --> X5[Tandai konfigurasi / input tidak valid]
    X5 --> Z
    M -- Ya --> N[Tentukan readiness status terpisah]
    N --> O[Pilih allocation set sesuai risk_category]
    O --> P{Allocation set valid dan efektif?}
    P -- Tidak --> Q[Catat ilustrasi tidak tersedia]
    P -- Ya --> R[Validasi komponen dan total alokasi]
    R --> S{Komposisi valid?}
    S -- Tidak --> Q
    S -- Ya --> T[Simpan readiness result dan versi konfigurasi]
    Q --> T
    T --> U[Ambil penjelasan profil dan disclaimer]
    U --> V{Readiness Belum Siap?}
    V -- Ya --> W[Tampilkan edukasi readiness tanpa CTA transaksi]
    V -- Tidak --> Y[Tampilkan panduan sesuai status yang disetujui]
    W --> AA[Tampilkan profil dan ilustrasi edukatif yang valid]
    Y --> AA
    AA --> AB[Kirim output terstruktur ke PB-08]
    AB --> AC([Selesai])
```

## 12. Referensi dan Traceability

| Referensi | Hubungan dengan flow |
|---|---|
| PRD 3.1 | Pengguna belum siap tetap memperoleh edukasi kesiapan finansial, dana darurat, kewajiban, dan pemahaman risiko. |
| PRD 5.1 | Scope financial readiness dan profile result termasuk ilustrasi alokasi aset edukatif. |
| PRD 5.3 | Hasil profil ditampilkan setelah penilaian risiko/readiness. |
| PRD 7.2 BR-08 | Memisahkan readiness dari risk category. |
| PRD 7.2 BR-09 | Hasil bukan suitability APERD/nasihat investasi personal. |
| PRD 7.2 BR-10 | Ilustrasi harus diberi label edukatif. |
| US/UF/DT PB-05 | Sumber jawaban serta attempt submitted. |
| US/UF/DT PB-06 | Sumber kategori risiko dan boundary bahwa readiness bukan tanggung jawab PB-06. |
| PB-08 | Konsumen data profil untuk dashboard dan personalized learning path. |

## 13. Catatan Implementasi untuk Role Terkait

### Frontend Developer

- Tampilkan risk category dan readiness status sebagai dua informasi berbeda, bukan satu badge/kategori gabungan.
- Beri label “Ilustrasi edukatif” dan disclaimer yang terlihat pada area alokasi aset.
- Untuk status Belum Siap Berinvestasi, tampilkan panduan edukasi readiness dan hindari CTA pembelian produk.
- Jangan menanam persentase alokasi atau ambang readiness langsung di frontend.

### Backend Developer

- Ambil ownership dari session PB-03 dan data dari database, bukan payload browser.
- Implementasikan readiness engine berdasarkan ruleset terversi; jangan menggabungkan readiness ke engine scoring PB-06.
- Gunakan unique key/idempotency untuk satu attempt dan ruleset.
- Simpan result, rule set, dan allocation set references dalam transaksi konsisten.

### Database Developer

- Tambahkan entitas baru PB-07 ke schema terpusat; gunakan kembali tabel PB-05 dan PB-06.
- Pertahankan relasi ke template, attempt, answer, scoring result, ruleset, dan allocation set.
- Terapkan unique/index/FK dan proteksi historis sesuai DT-07.

### QA / Tester

- Uji seluruh kombinasi 3 kategori risiko dan status readiness yang didukung konfigurasi.
- Pastikan perubahan satu kategori tidak mengubah kategori lainnya.
- Uji ruleset tidak tersedia, tidak efektif, belum approved, kriteria tidak lengkap, dan allocation sum invalid.
- Uji akses silang pengguna, retry/idempotensi, serta versi historis.
- Pastikan halaman Not Ready tidak memicu CTA pembelian atau referral.

### Product Owner / Domain Reviewer / Compliance

- Menetapkan kriteria, logika agregasi, status readiness, allocation components/percentages, disclaimer, dan approval policy sebelum konfigurasi dapat dipublikasikan.
- Memastikan bahasa UI tidak memberi kesan suitability resmi atau rekomendasi investasi personal.
