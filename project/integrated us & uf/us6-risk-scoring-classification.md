# US-06: Risk Scoring & Classification

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-06 |
| ID Product Backlog | PB-06 |
| Nama fitur | Risk Scoring & Classification |
| Urutan prioritas | 6 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 — Core Platform & Education MVP |
| Aktor utama | Pengguna terdaftar (Registered User) |
| Aktor pendukung | Sistem OrcaPedia (Risk Scoring Engine), PB-05 Risk Profiling Assessment, PB-07 Financial Readiness & Profile Result, PB-30 Admin/Compliance, database dan layanan audit |
| Status database | **Perlu** |
| Referensi utama | `product/_general/prd.md` bagian 5.1, 5.3, 6, 6.1, 7.2, 8.1, 8.2, 8.4, dan 8.6; Master Product Backlog PB-06; US/UF/DT PB-05 |

## 2. User Story

**Sebagai pengguna yang telah menyelesaikan kuesioner, saya ingin sistem menghitung hasil penilaian berdasarkan aturan skoring yang telah ditetapkan dan mengelompokkan profil risiko saya ke dalam kategori Konservatif, Moderat, atau Agresif, agar hasil asesmen diperoleh secara konsisten dan dapat digunakan sebagai dasar personalisasi edukasi serta penyaringan informasi produk.**

## 3. Deskripsi Fitur

PB-06 memproses attempt kuesioner PB-05 yang telah berstatus `SUBMITTED`, mengambil jawaban yang tersimpan, menerapkan konfigurasi skoring yang telah disetujui dan dipublikasikan, menghitung skor, menentukan satu kategori risiko, lalu menyimpan hasil beserta referensi versi aturan yang digunakan. Hasil disediakan sebagai data terstruktur untuk PB-07 dan fitur lanjutan yang memerlukannya.

Kategori risiko yang diperbolehkan oleh PRD adalah:

1. `CONSERVATIVE` — Konservatif.
2. `MODERATE` — Moderat.
3. `AGGRESSIVE` — Agresif.

**Batas tanggung jawab PB-06:** PB-06 menghitung skor dan menetapkan kategori risiko. PB-06 tidak mengumpulkan/mengubah jawaban kuesioner (PB-05), tidak menetapkan status kesiapan finansial atau `Belum Siap Berinvestasi` (PB-07), tidak membuat ilustrasi alokasi aset, tidak menampilkan hasil profil final kepada pengguna, dan tidak memberikan instruksi beli/jual atau rekomendasi personal produk.

PRD menyatakan bahwa formula, bobot, rentang skor, serta aturan klasifikasi harus terdokumentasi dan dikelola secara terkendali (BR-07). PRD belum memberikan angka bobot, rumus final, rentang skor, atau nilai ambang kategori. Karena itu, dokumentasi ini mendefinisikan struktur konfigurasi dan validasi yang diperlukan, bukan menetapkan angka skoring secara sepihak. Konfigurasi tidak boleh berstatus `PUBLISHED` dan scoring produksi tidak boleh dijalankan sebelum metodologi disetujui Product Owner serta peninjau domain/compliance yang ditunjuk.

Setiap hasil harus menyimpan identitas versi template, versi ruleset, metode/versi algoritma, skor akhir, kategori, dan rincian kontribusi per jawaban agar hasil dapat ditelusuri dan direproduksi. Perubahan aturan dilakukan melalui versi baru; hasil historis tidak boleh berubah hanya karena konfigurasi baru diterbitkan.

## 4. Ruang Lingkup Fitur

### 4.1. Termasuk (In Scope)

- Menerima referensi `assessment_attempt_id` dari event/trigger PB-05 setelah attempt berhasil berstatus `SUBMITTED`.
- Memastikan attempt, template, seluruh jawaban, pertanyaan, serta opsi jawaban berada dalam hubungan data yang valid.
- Mengambil ruleset skoring yang kompatibel dengan versi template dan berlaku pada waktu `submitted_at` attempt.
- Hanya menggunakan ruleset berstatus `PUBLISHED`, telah disetujui, lengkap, dan berada dalam periode efektif.
- Menggunakan konfigurasi pemetaan nilai opsi dan bobot pertanyaan sesuai metode skoring yang telah disetujui.
- Menghitung skor total menggunakan algoritma yang ditetapkan pada ruleset.
- Membandingkan skor terhadap rentang klasifikasi yang dikonfigurasi.
- Memastikan satu skor hanya menghasilkan tepat satu kategori dari Konservatif, Moderat, atau Agresif.
- Menyimpan hasil skor, kategori, versi ruleset, versi algoritma, dan waktu perhitungan.
- Menyimpan snapshot/rincian kontribusi skor per jawaban untuk audit dan penjelasan hasil.
- Menyediakan output terstruktur kepada PB-07 melalui kontrak data internal.
- Mencegah perhitungan ganda ketika event yang sama dikirim ulang.
- Mempertahankan hasil historis dan konfigurasi ruleset yang pernah digunakan.
- Menyediakan mekanisme penanganan kegagalan yang aman, retry yang idempotent, serta pencatatan audit tanpa menulis jawaban finansial mentah ke application log.
- Memvalidasi kelengkapan, konsistensi, dan masa berlaku konfigurasi sebelum scoring dijalankan.
- Membatasi akses hasil dan rincian scoring hanya kepada pemilik melalui layanan aplikasi yang berwenang serta service internal yang memiliki hak akses.

### 4.2. Tidak Termasuk (Out of Scope)

- Menyusun atau mengubah pertanyaan, opsi, dan jawaban kuesioner; ditangani PB-05.
- Menetapkan sendiri bobot, nilai poin, formula, rentang skor, atau ambang kategori tanpa keputusan Product Owner dan persetujuan yang dipersyaratkan.
- Menentukan status kesiapan finansial, termasuk `Belum Siap Berinvestasi`; ditangani PB-07 dan harus terpisah dari kategori risiko.
- Menampilkan halaman hasil profil, interpretasi, edukasi profil, atau ilustrasi alokasi aset kepada pengguna; ditangani PB-07.
- Menghasilkan rekomendasi personal untuk membeli/menjual produk reksa dana atau mengklaim kesesuaian resmi produk.
- Menggantikan asesmen kesesuaian resmi yang dilakukan APERD.
- Mengirim hasil atau jawaban ke APERD, MI, sponsor, perusahaan, atau pihak eksternal.
- Mengelola master ruleset melalui panel admin penuh; kapabilitas administrasi dan approval berada pada PB-30. PB-06 menyediakan struktur dan kontrak data yang digunakan oleh modul tersebut.
- Mengubah hasil historis secara otomatis ketika ruleset baru dipublikasikan.
- Menyimpan data rekening, RDN, SID, kredensial keuangan, saldo rekening rinci, atau data KYC.

## 5. Acceptance Criteria

### AC-01 — Hanya Attempt Submitted yang Diproses

**Given** PB-05 mempunyai attempt milik pengguna, **When** PB-06 menerima trigger scoring, **Then** sistem hanya melanjutkan proses apabila attempt berstatus `SUBMITTED` dan memiliki `submitted_at` yang valid.

### AC-02 — Draft Tidak Dapat Dinilai

**Given** attempt masih berstatus `IN_PROGRESS` atau `ABANDONED`, **When** sistem menerima permintaan scoring, **Then** sistem menolak pemrosesan dan tidak menghasilkan skor maupun kategori.

### AC-03 — Validasi Kepemilikan dan Relasi Data

**Given** attempt telah submitted, **When** sistem mengambil jawaban, pertanyaan, opsi, serta template, **Then** setiap relasi harus cocok dengan user dan versi template asal attempt serta tidak boleh mengambil data dari attempt lain.

### AC-04 — Ruleset Harus Sesuai Versi Template

**Given** attempt menggunakan versi template tertentu, **When** sistem memilih konfigurasi skoring, **Then** ruleset yang dipakai harus secara eksplisit terhubung ke template tersebut dan berlaku pada waktu `submitted_at`.

### AC-05 — Ruleset Harus Terpublikasi dan Disetujui

**Given** tersedia ruleset untuk template attempt, **When** sistem memilih ruleset berdasarkan `submitted_at`, **Then** ruleset harus telah dipublikasikan dan disetujui pada waktu submit serta berada dalam periode efektifnya; ruleset yang kini `ARCHIVED` tetap dapat digunakan untuk attempt historis yang disubmit saat ruleset tersebut masih berlaku.

### AC-06 — Tidak Ada Ruleset Aktif

**Given** tidak ada ruleset valid yang cocok dengan template dan waktu submit, **When** PB-06 memproses attempt, **Then** sistem tidak membuat skor/kategori sementara, menandai pekerjaan sebagai perlu konfigurasi melalui mekanisme operasional, dan menyediakan status yang dapat ditindaklanjuti tanpa mengubah attempt PB-05.

### AC-07 — Validasi Mapping Jawaban

**Given** jawaban submitted mempunyai opsi, **When** sistem mencocokkannya ke konfigurasi scoring, **Then** setiap opsi yang wajib dinilai harus memiliki tepat satu mapping valid dan tidak boleh menggunakan mapping dari pertanyaan/template lain.

### AC-08 — Konfigurasi Tidak Lengkap Ditolak

**Given** ruleset berstatus `PUBLISHED` tetapi memiliki pertanyaan/opsi wajib yang belum mempunyai konfigurasi, **When** sistem melakukan pre-validation, **Then** scoring dihentikan dan tidak ada hasil parsial yang ditampilkan sebagai hasil final.

### AC-09 — Algoritma Mengikuti Versi yang Disetujui

**Given** ruleset memuat `calculation_method_code` dan versi algoritma yang disetujui, **When** sistem menghitung skor, **Then** engine menggunakan metode dan versi tersebut, bukan formula hard-coded yang tidak tercatat atau formula versi terbaru secara otomatis.

### AC-10 — Skor Dihitung dari Jawaban Submitted

**Given** semua jawaban attempt valid dan konfigurasi lengkap, **When** scoring dijalankan, **Then** skor dihitung hanya dari jawaban yang tersimpan pada attempt tersebut dan bukan dari input yang dikirim ulang oleh browser.

### AC-11 — Kategori Menggunakan Tiga Kelas PRD

**Given** skor akhir telah dihitung, **When** sistem melakukan klasifikasi, **Then** kategori yang dapat dihasilkan hanya `CONSERVATIVE`, `MODERATE`, atau `AGGRESSIVE`.

### AC-12 — Tepat Satu Rentang Kategori Cocok

**Given** skor berada dalam skala ruleset, **When** sistem mencocokkan skor terhadap classification bands, **Then** tepat satu rentang harus cocok; nol atau lebih dari satu rentang merupakan kesalahan konfigurasi dan tidak boleh menghasilkan kategori default.

### AC-13 — Status Readiness Terpisah

**Given** PB-06 telah menentukan kategori risiko, **When** hasil disimpan atau diserahkan ke PB-07, **Then** PB-06 tidak menambahkan `NOT_READY`/`BELUM_SIAP_BERINVESTASI` sebagai kategori risiko maupun menyimpulkan kesiapan finansial.

### AC-14 — Penyimpanan Hasil dan Traceability

**Given** perhitungan dan klasifikasi berhasil, **When** sistem menyimpan hasil, **Then** sistem menyimpan `attempt_id`, `rule_set_id`, identitas versi algoritma, skor total, kategori, timestamp, dan rincian kontribusi yang dibutuhkan untuk audit.

### AC-15 — Penyimpanan Atomik

**Given** perhitungan menghasilkan skor dan kategori yang valid, **When** sistem menyimpan result dan score details, **Then** seluruh data disimpan dalam satu transaksi; apabila salah satu penyimpanan gagal, tidak boleh ada hasil final parsial.

### AC-16 — Idempotensi Event

**Given** event dengan `assessment_attempt_id` dan ruleset yang sama diterima lebih dari sekali, **When** pemrosesan ulang terjadi, **Then** sistem mengembalikan atau menggunakan hasil yang sudah ada dan tidak membuat hasil duplikat.

### AC-17 — Konsistensi Pemrosesan Bersamaan

**Given** dua worker memproses attempt dan ruleset yang sama secara bersamaan, **When** keduanya mencoba menyimpan hasil, **Then** constraint idempotensi dan transaksi memastikan hanya satu hasil final yang tercatat.

### AC-18 — Perubahan Ruleset Tidak Mengubah Hasil Lama

**Given** ruleset versi baru dipublikasikan, **When** hasil historis dibaca kembali, **Then** skor dan kategori lama tetap menggunakan ruleset serta versi algoritma yang tercatat pada hasil tersebut.

### AC-19 — Riwayat Ruleset Dipertahankan

**Given** ruleset pernah digunakan oleh hasil asesmen, **When** ruleset diganti atau diarsipkan, **Then** ruleset lama tetap tersimpan dan dapat ditelusuri selama retensi yang ditetapkan.

### AC-20 — Output Internal untuk PB-07

**Given** hasil scoring tersimpan dengan status berhasil, **When** PB-07 meminta hasil dari attempt tersebut, **Then** layanan menyediakan kategori risiko, skor, timestamp, dan referensi versi ruleset sesuai otorisasi tanpa mengambil alih perhitungan readiness atau penyajian hasil.

### AC-21 — Kegagalan Tidak Menghasilkan Kategori Default

**Given** engine gagal, konfigurasi tidak valid, atau skor tidak dapat dipetakan ke satu rentang, **When** proses scoring dihentikan, **Then** sistem tidak menetapkan kategori pengganti, tidak mengubah attempt submitted, dan menyediakan mekanisme retry/penanganan operasional.

### AC-22 — Audit Perubahan Konfigurasi

**Given** administrator yang berwenang membuat, menyetujui, mempublikasikan, atau mengarsipkan ruleset, **When** tindakan dilakukan melalui PB-30, **Then** identitas aktor, waktu, versi, dan jenis tindakan dapat ditelusuri melalui audit log terpusat.

### AC-23 — Akses Hasil Terisolasi

**Given** pengguna meminta hasil scoring melalui layanan pengguna, **When** sistem memproses request, **Then** sistem hanya mengembalikan hasil milik pengguna yang terautentikasi dan tidak mengungkap hasil user lain.

### AC-24 — Disclaimer dan Batas Interpretasi

**Given** skor dan kategori digunakan oleh fitur berikutnya, **When** kategori ditampilkan oleh PB-07 atau digunakan untuk penyaringan informasi, **Then** hasil harus diperlakukan sebagai alat personalisasi edukasi, bukan asesmen resmi APERD atau nasihat investasi personal.

### AC-25 — Data Sensitif Tidak Masuk ke Log Umum

**Given** scoring berhasil atau gagal, **When** sistem menulis log operasional, **Then** log hanya memuat identifier teknis, status, kode error, dan metadata minimum; isi jawaban mentah, password, token, serta data finansial rinci tidak boleh dicatat.

## 6. Business Rules Terkait

| ID | Aturan |
|---|---|
| BR-05 | Fitur personal memerlukan akun terdaftar dan autentikasi yang sesuai. |
| BR-06 | Input berasal dari kuesioner enam aspek PB-05. |
| BR-07 | Formula, bobot, rentang skor, dan aturan klasifikasi harus terdokumentasi serta dikelola terkendali. |
| BR-08 | `Belum Siap Berinvestasi` adalah status kesiapan finansial terpisah dari kategori risiko. |
| BR-09 | Hasil risk profiling merupakan alat personalisasi edukasi dan penyaringan informasi, bukan pengganti asesmen resmi APERD atau nasihat investasi personal. |
| BR-10 | Ilustrasi alokasi aset bersifat edukatif dan bukan instruksi transaksi; penyajiannya berada di PB-07. |
| BR-53 | Data pribadi diproses sesuai tujuan, dasar pemrosesan, batas penggunaan, dan hak subjek data. |
| BR-54 | Aktivitas agregasi/referral komersial harus memenuhi gate regulasi yang berlaku; PB-06 tidak boleh mengirim hasil asesmen untuk aktivitas tersebut tanpa dasar yang sah. |
| RSC-BR-01 | Scoring hanya menerima attempt `SUBMITTED`. |
| RSC-BR-02 | Ruleset harus cocok dengan versi template dan timestamp submit; status `ARCHIVED` tetap dapat digunakan untuk attempt historis yang submitted ketika ruleset masih dipublikasikan dan efektif. |
| RSC-BR-03 | Ruleset yang digunakan harus `PUBLISHED`, disetujui, lengkap, dan immutable. |
| RSC-BR-04 | Kategori hanya tiga kelas PRD; status readiness tidak termasuk kategori risiko. |
| RSC-BR-05 | Setiap skor harus cocok ke tepat satu classification band. |
| RSC-BR-06 | Pemrosesan untuk kombinasi attempt-ruleset harus idempotent. |
| RSC-BR-07 | Hasil menyimpan versi aturan dan rincian perhitungan untuk audit. |
| RSC-BR-08 | Ruleset baru tidak mengubah hasil historis secara otomatis. |
| RSC-BR-09 | Tidak boleh menghasilkan rekomendasi beli/jual atau suitability resmi. |

## 7. Input dan Output Fitur

### 7.1. Input

| Data | Sumber | Cara penggunaan |
|---|---|---|
| `assessment_attempt_id` | Event/trigger PB-05 | Kunci untuk mengambil attempt submitted. |
| `submitted_at` dan `template_id` | `risk_assessment_attempts` PB-05 | Menentukan versi template dan ruleset yang relevan. |
| Jawaban dan opsi terpilih | `risk_assessment_answers` PB-05 | Input aktual perhitungan; dibaca dari database, bukan dipercaya dari browser. |
| Pertanyaan dan kategori aspek | `risk_assessment_questions` PB-05 | Validasi konteks pertanyaan dan penerapan aturan. |
| Ruleset serta mapping | Entitas konfigurasi PB-06 yang dikelola melalui PB-30 | Menentukan metode, bobot, nilai opsi, skala, dan classification bands. |

### 7.2. Output

| Data | Konsumen | Keterangan |
|---|---|---|
| `risk_assessment_result_id` | PB-07 | Identitas unik hasil scoring. |
| `assessment_attempt_id` | PB-07 | Penghubung ke asesmen asal. |
| `total_score` | PB-07/internal | Nilai skor sesuai skala ruleset; bukan readiness. |
| `risk_category` | PB-07 dan layanan internal yang berwenang | `CONSERVATIVE`, `MODERATE`, atau `AGGRESSIVE`. |
| `rule_set_id` dan versi algoritma | Audit/PB-07 | Memastikan hasil dapat ditelusuri. |
| `calculated_at` | PB-07 | Waktu perhitungan berhasil. |
| Score details | Audit/internal terotorisasi | Snapshot kontribusi per pertanyaan tanpa menampilkan jawaban mentah pada log umum. |

## 8. Ketergantungan dan Batas Antar-PB

| PB | Hubungan dengan PB-06 | Batas tanggung jawab |
|---|---|---|
| PB-05 — Risk Profiling Assessment | Menghasilkan attempt submitted dan jawaban yang menjadi input scoring. | PB-05 mengumpulkan, memvalidasi, dan mengunci jawaban; PB-06 menghitung skor/kategori. |
| PB-06 — Risk Scoring & Classification | Mengolah jawaban menggunakan aturan versi-terkendali. | Tidak mengubah jawaban PB-05 dan tidak menentukan financial readiness. |
| PB-07 — Financial Readiness & Profile Result | Mengonsumsi skor dan kategori hasil PB-06. | PB-07 menentukan readiness, menampilkan hasil/penjelasan, dan menyusun ilustrasi alokasi aset edukatif. |
| PB-30 — Admin, Partnership, Compliance & System Management | Menyediakan administrasi, approval, audit, dan kontrol akses konfigurasi. | PB-30 mengelola hak admin dan audit; PB-06 menjalankan engine scoring. |

## 9. Asumsi, Keputusan Tertunda, dan Risiko

### 9.1. Asumsi yang Digunakan

- PB-05 menyediakan template kuesioner berversi, attempt berstatus `SUBMITTED`, jawaban, pertanyaan, opsi, dan `submitted_at` yang konsisten.
- Satu versi template hanya menggunakan satu ruleset yang berlaku untuk satu waktu submit tertentu.
- Konfigurasi scoring disiapkan/di-approve melalui proses PB-30; engine PB-06 hanya membaca konfigurasi yang telah dipublikasikan.
- Proses scoring dapat dipanggil melalui event internal atau service orchestration. Pemilihan message broker/queue belum ditentukan oleh PRD.
- Hasil scoring merupakan data internal platform sampai PB-07 menyajikannya kepada pengguna.

### 9.2. Keputusan yang Wajib Ditetapkan Product Owner/Domain Reviewer

| Keputusan | Status | Dampak bila belum ditetapkan |
|---|---|---|
| Formula/metode scoring | Belum ditetapkan PRD | Engine belum dapat difinalisasi untuk produksi. |
| Bobot per pertanyaan/enam aspek | Belum ditetapkan PRD | Total score belum dapat dihitung secara sah. |
| Nilai poin per opsi jawaban | Belum ditetapkan PRD | Mapping jawaban belum dapat dipublikasikan. |
| Rentang skor total | Belum ditetapkan PRD | Skala skor belum dapat divalidasi. |
| Ambang kategori Konservatif/Moderat/Agresif | Belum ditetapkan PRD | Klasifikasi belum dapat dijalankan. |
| Aturan nilai batas (inklusif/eksklusif) | Belum ditetapkan PRD | Risiko gap atau overlap antarkategori. |
| Metode penanganan pertanyaan tidak diberi bobot/tidak dinilai | Belum ditetapkan PRD | Coverage ruleset belum dapat dinyatakan lengkap. |
| Peninjau dan pihak yang menyetujui ruleset | Perlu ditetapkan melalui PB-30 | Ruleset tidak boleh dipublikasikan tanpa approval yang jelas. |
| Retake/re-scoring dan koreksi hasil | Kebijakan lintas PB belum ditetapkan | Perlu aturan agar histori tidak ditimpa. |

### 9.3. Risiko

- Bobot dan ambang yang tidak divalidasi dapat mengelompokkan pengguna secara tidak tepat.
- Perubahan formula tanpa versi dan snapshot dapat membuat hasil lama tidak dapat direproduksi.
- Data mapping yang tidak lengkap dapat menghasilkan skor parsial atau kategori yang keliru.
- Menggabungkan `Belum Siap Berinvestasi` ke kategori risiko akan bertentangan dengan BR-08.
- Memperlakukan kategori sebagai suitability resmi dapat menimbulkan salah persepsi pengguna dan risiko kepatuhan.

**Gate produksi:** sampai seluruh keputusan metodologi di atas disetujui, data ruleset hanya boleh berada pada `DRAFT`/`UNDER_REVIEW`; scoring produksi dan publikasi kategori final harus dinonaktifkan. Prototipe boleh memakai fixture/test data yang secara eksplisit diberi label simulasi dan tidak dianggap sebagai metodologi resmi produk.

---
