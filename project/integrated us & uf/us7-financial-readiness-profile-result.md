# US-07: Financial Readiness & Profile Result

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-07 |
| ID Product Backlog | PB-07 |
| Nama fitur | Financial Readiness & Profile Result |
| Urutan prioritas | 7 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 — Core Platform & Education MVP |
| Aktor utama | Pengguna terdaftar (Registered User) |
| Aktor pendukung | OrcaPedia Profile Result Service, PB-05 Risk Profiling Assessment, PB-06 Risk Scoring & Classification, PB-30 Admin/Compliance, database dan layanan audit |
| Status kebutuhan database | **Perlu** |
| Input utama | Attempt dan jawaban submitted PB-05 serta hasil skor/kategori PB-06 |
| Output utama | Status kesiapan finansial, penjelasan kategori risiko, dan ilustrasi alokasi aset edukatif |
| Referensi utama | PRD bagian 1.1, 2.3, 3.1, 5.1, 5.3, 6, 6.1, 7.2, 8.1, 8.2, 8.4, 8.6; Master Product Backlog PB-07; US/UF/DT PB-05 dan PB-06 |

## 2. User Story

**Sebagai pengguna yang telah menyelesaikan asesmen, saya ingin melihat hasil profil risiko, status kesiapan finansial termasuk status Belum Siap Berinvestasi, penjelasan karakteristik profil, dan ilustrasi alokasi aset yang bersifat edukatif, agar saya memahami kondisi serta batas kesiapan saya sebelum mempelajari dan mengevaluasi produk reksa dana.**

## 3. Deskripsi Fitur

PB-07 menerima hasil asesmen yang telah diproses oleh PB-05 dan PB-06, kemudian menggabungkan dua keluaran yang berbeda:

1. **Profil risiko** — kategori `CONSERVATIVE`, `MODERATE`, atau `AGGRESSIVE` yang dihitung oleh PB-06 berdasarkan jawaban submitted dan ruleset scoring yang disetujui.
2. **Kesiapan finansial** — status terpisah yang ditentukan PB-07 berdasarkan jawaban terkait kondisi finansial pada attempt PB-05 dan ruleset financial readiness yang telah disetujui.

PB-07 menampilkan kedua hasil tersebut kepada pengguna, memberikan penjelasan karakteristik kategori risiko, menyajikan status dan konteks kesiapan finansial, serta menampilkan ilustrasi alokasi aset berdasarkan kategori risiko. Ilustrasi harus diberi label edukatif dan tidak boleh disajikan sebagai instruksi transaksi, jaminan hasil, atau rekomendasi investasi personal.

PRD secara eksplisit menyatakan bahwa `Belum Siap Berinvestasi` merupakan status kesiapan finansial yang terpisah dari kategori profil risiko (BR-08). Dengan demikian, pengguna dapat tetap memiliki kategori risiko Konservatif/Moderat/Agresif meskipun status readiness-nya `NOT_READY` / Belum Siap Berinvestasi. PB-07 tidak boleh mengganti kategori risiko menjadi kategori keempat.

**Pemisahan tanggung jawab:** PB-05 mengumpulkan jawaban; PB-06 menghitung skor dan kategori risiko; PB-07 menentukan readiness dan menyajikan hasil profil serta ilustrasi; PB-08 menggunakan hasil yang sudah tersedia untuk dashboard dan personalized learning path. PB-07 tidak mengubah jawaban, tidak menjalankan ulang scoring PB-06, dan tidak memproses transaksi reksa dana.

PRD belum menetapkan daftar kriteria readiness, logika agregasi, nama final status positif, atau nilai persentase alokasi aset. Karena itu, fitur menggunakan ruleset serta allocation illustration set yang berversi dan hanya dapat dipakai setelah disetujui. Nilai atau ambang tidak ditentukan secara sepihak pada dokumen ini.

## 4. Ruang Lingkup Fitur

### 4.1. Termasuk (In Scope)

- Mengambil `risk_assessment_attempt_id` dan `risk_assessment_result_id` dari proses asesmen yang sudah berhasil.
- Memastikan hasil PB-06 berasal dari attempt milik pengguna yang sedang login dan mempunyai kategori risiko yang valid.
- Membaca jawaban submitted PB-05 dari database terpusat, khususnya jawaban pada kategori `FINANCIAL_CONDITION` yang telah ditetapkan sebagai input readiness.
- Memilih financial readiness ruleset yang sesuai dengan versi template dan waktu `submitted_at` attempt.
- Memastikan ruleset readiness sudah dipublikasikan, disetujui, lengkap, immutable, dan efektif untuk attempt terkait.
- Mengevaluasi kriteria readiness menggunakan metode yang ditetapkan pada ruleset; PB-07 tidak boleh menetapkan kriteria atau ambang sendiri di kode UI.
- Menentukan status kesiapan finansial terpisah dari kategori risiko; minimal mendukung status Belum Siap Berinvestasi dan status pembanding yang disepakati Product Owner.
- Menolak pembuatan hasil final apabila jawaban, ruleset, atau konfigurasi tidak lengkap/tidak valid; sistem tidak boleh mengasumsikan status `NOT_READY` sebagai nilai default akibat error teknis.
- Menyimpan hasil readiness, ruleset dan versi yang digunakan, referensi attempt dan hasil PB-06, waktu evaluasi, serta reason code yang diperlukan untuk penjelasan.
- Mengambil penjelasan karakteristik profil risiko berdasarkan kategori hasil PB-06.
- Mengambil ilustrasi alokasi aset edukatif yang sesuai dengan kategori risiko dan versi konfigurasi yang berlaku.
- Menampilkan komposisi ilustrasi beserta keterangan bahwa angka dan komposisi merupakan materi edukasi, bukan rekomendasi atau instruksi transaksi.
- Menampilkan pesan edukasi tambahan bagi pengguna berstatus Belum Siap Berinvestasi, antara lain pembelajaran kesiapan finansial, dana darurat, pengelolaan kewajiban, dan pemahaman risiko.
- Mencegah pesan/CTA yang otomatis mendorong pengguna berstatus Belum Siap Berinvestasi untuk membeli produk reksa dana.
- Menyediakan data hasil secara terstruktur untuk PB-08 dan kebutuhan internal yang berwenang.
- Menjaga hasil historis agar tetap dapat ditelusuri meskipun ruleset readiness atau ilustrasi alokasi aset diperbarui.
- Membatasi pembacaan hasil hanya kepada pemilik akun dan service internal yang mempunyai otorisasi.
- Menyediakan penanganan event duplikat, retry, dan kegagalan pemrosesan secara idempotent.

### 4.2. Tidak Termasuk (Out of Scope)

- Mengumpulkan atau mengubah pertanyaan, opsi, dan jawaban kuesioner; ditangani PB-05.
- Menghitung ulang skor total atau mengubah kategori Konservatif/Moderat/Agresif; ditangani PB-06.
- Menentukan sendiri ambang kesiapan finansial, formula agregasi, atau bobot readiness tanpa persetujuan metodologi.
- Mengubah jawaban yang telah berstatus `SUBMITTED`.
- Menetapkan profil risiko atau readiness resmi sebagaimana proses suitability APERD.
- Memberikan nasihat investasi personal, instruksi membeli/menjual, atau menjamin kinerja/return.
- Menyusun rekomendasi produk tertentu, nominal investasi, atau instruksi transaksi berdasarkan ilustrasi alokasi aset.
- Mengarahkan pengguna ke produk pasar uang/produk lain secara otomatis hanya karena berstatus Belum Siap Berinvestasi.
- Menetapkan kebijakan retake, frekuensi asesmen ulang, atau perubahan hasil historis secara sepihak.
- Menyediakan dashboard, ringkasan progres belajar, kuota, atau subscription; ditangani PB-08 dan PB terkait.
- Mengirim jawaban asesmen atau hasil readiness kepada APERD, Manajer Investasi, institusi, atau sponsor.
- Mengelola panel administrasi/approval ruleset secara penuh; pengelolaan konfigurasi dan hak admin berada pada PB-30.

## 5. Acceptance Criteria

### AC-01 — Pengguna Harus Terautentikasi

**Given** pengguna ingin membuka hasil asesmen, **When** pengguna mengakses halaman hasil profil, **Then** sistem harus memvalidasi sesi dan identitas pengguna melalui mekanisme PB-03 sebelum mengambil data personal.

### AC-02 — Hasil Harus Milik Pengguna yang Login

**Given** terdapat hasil asesmen milik beberapa pengguna, **When** pengguna meminta hasil profil, **Then** sistem hanya mengembalikan hasil yang terhubung dengan `user_id` dari sesi server dan tidak mempercayai `user_id` yang dikirim bebas dari browser.

### AC-03 — Attempt Harus Submitted

**Given** pengguna mempunyai attempt PB-05, **When** PB-07 memulai proses readiness, **Then** attempt harus berstatus `SUBMITTED` dan mempunyai `submitted_at` yang valid.

### AC-04 — Hasil Scoring PB-06 Wajib Tersedia

**Given** attempt telah submitted, **When** PB-07 memproses hasil profil, **Then** sistem harus menemukan satu hasil PB-06 yang valid untuk attempt tersebut sebelum membuat hasil profil final.

### AC-05 — Kategori Risiko Mengikuti PB-06

**Given** hasil PB-06 memiliki kategori risiko, **When** PB-07 menyusun hasil profil, **Then** kategori yang ditampilkan harus sama dengan kategori PB-06, yaitu Konservatif, Moderat, atau Agresif, tanpa menghitung ulang atau mengganti kategorinya.

### AC-06 — Readiness Dihitung Terpisah dari Risk Score

**Given** PB-07 mempunyai hasil PB-06 dan jawaban submitted PB-05, **When** sistem menghitung kesiapan finansial, **Then** evaluasi readiness harus menggunakan aturan readiness tersendiri dan tidak boleh menyamakan `total_score` atau `risk_category` PB-06 dengan status readiness.

### AC-07 — Readiness Ruleset Harus Sesuai Template dan Waktu Submit

**Given** attempt menggunakan versi template tertentu, **When** sistem memilih readiness ruleset, **Then** ruleset harus terikat pada template tersebut dan berlaku pada waktu `submitted_at` attempt.

### AC-08 — Hanya Ruleset yang Disetujui yang Digunakan

**Given** tersedia beberapa versi ruleset readiness, **When** proses evaluasi dijalankan, **Then** sistem hanya menggunakan ruleset yang sudah `PUBLISHED`, memperoleh approval yang diwajibkan, lengkap, dan efektif pada waktu attempt disubmit.

### AC-09 — Tidak Ada Default Readiness saat Konfigurasi Tidak Valid

**Given** ruleset tidak ditemukan, belum dipublikasikan, tidak lengkap, atau mempunyai konfigurasi yang saling bertentangan, **When** PB-07 menjalankan evaluasi, **Then** proses harus dihentikan atau ditandai gagal/tertunda dan tidak boleh otomatis menghasilkan `READY` maupun `NOT_READY`.

### AC-10 — Status Belum Siap Berinvestasi Berdiri Sendiri

**Given** hasil evaluasi readiness menyatakan pengguna belum siap, **When** hasil profil ditampilkan, **Then** sistem harus menampilkan status Belum Siap Berinvestasi secara jelas tanpa menghapus atau mengganti kategori risiko dari PB-06.

### AC-11 — Status Positif Mengikuti Konfigurasi yang Disetujui

**Given** hasil evaluasi tidak memenuhi kriteria Belum Siap, **When** sistem menetapkan status pembanding, **Then** status dan label yang ditampilkan harus mengikuti definisi yang disetujui Product Owner/domain reviewer; sistem tidak boleh memperkenalkan label atau makna baru di luar konfigurasi.

### AC-12 — Penjelasan Karakteristik Sesuai Kategori

**Given** kategori risiko sudah tersedia, **When** halaman profil dibuka, **Then** penjelasan karakteristik yang ditampilkan harus sesuai dengan kategori risiko tersebut, berasal dari konten yang disetujui, dan tidak boleh mengubah hasil scoring.

### AC-13 — Ilustrasi Alokasi Aset Sesuai Kategori

**Given** kategori risiko dan allocation illustration set yang dipublikasikan tersedia, **When** hasil profil dirender, **Then** komposisi ilustrasi harus berasal dari set yang sesuai dengan kategori risiko dan versi yang berlaku untuk hasil tersebut.

### AC-14 — Validasi Komposisi Ilustrasi

**Given** allocation illustration set menggunakan persentase alokasi tetap, **When** set akan dipublikasikan, **Then** total komponen harus memenuhi aturan validasi yang telah disetujui (untuk model komposisi 100%, total harus tepat 100% dengan toleransi pembulatan yang ditetapkan); set yang tidak valid tidak boleh ditampilkan.

### AC-15 — Label Edukasi dan Disclaimer

**Given** sistem menampilkan ilustrasi alokasi aset, **When** halaman hasil dirender, **Then** label edukatif dan disclaimer bahwa ilustrasi bukan jaminan, instruksi transaksi, atau rekomendasi investasi personal harus terlihat bersama ilustrasi.

### AC-16 — Edukasi untuk Pengguna Belum Siap

**Given** status readiness pengguna adalah Belum Siap Berinvestasi, **When** hasil profil ditampilkan, **Then** sistem harus memprioritaskan pesan edukasi mengenai kesiapan finansial, dana darurat, pengelolaan kewajiban, dan pemahaman risiko sesuai konten yang telah disetujui.

### AC-17 — Tidak Ada Dorongan Otomatis untuk Bertransaksi

**Given** pengguna berstatus Belum Siap Berinvestasi, **When** halaman hasil ditampilkan, **Then** PB-07 tidak boleh otomatis mengarahkan pengguna untuk membeli produk, memilih APERD, atau melakukan transaksi reksa dana.

### AC-18 — Hasil dan Versi Konfigurasi Tersimpan

**Given** evaluasi readiness selesai, **When** sistem menyimpan hasil, **Then** record harus menyimpan referensi attempt, hasil PB-06, readiness ruleset dan versinya, status readiness, allocation set yang digunakan jika ada, timestamp, serta reason code yang diperlukan.

### AC-19 — Pemrosesan Idempotent

**Given** event yang sama dikirim lebih dari satu kali, **When** PB-07 menerima event ulang untuk kombinasi attempt dan readiness ruleset yang sama, **Then** sistem harus menggunakan hasil existing atau melanjutkan pemrosesan tanpa membuat hasil duplikat.

### AC-20 — Hasil Historis Tidak Berubah Otomatis

**Given** ruleset readiness atau allocation illustration set baru dipublikasikan, **When** pengguna membuka hasil asesmen lama, **Then** hasil lama tetap merujuk ke versi konfigurasi yang dipakai ketika hasil tersebut dibuat, kecuali ada proses koreksi/re-assessment resmi yang tercatat.

### AC-21 — Retake Menghasilkan Relasi Hasil Baru

**Given** kebijakan retake telah diaktifkan dan pengguna menyelesaikan attempt baru, **When** PB-07 memproses attempt tersebut, **Then** hasil baru harus terhubung dengan attempt serta hasil PB-06 yang baru dan tidak menimpa hasil historis dari attempt sebelumnya.

### AC-22 — Data PB-05 dan PB-06 Tidak Diubah

**Given** PB-07 membaca jawaban dan hasil scoring, **When** proses readiness serta penyajian berlangsung, **Then** PB-07 tidak boleh mengubah jawaban PB-05, status attempt, skor, kategori, atau rincian perhitungan PB-06.

### AC-23 — Kegagalan Penyimpanan Bersifat Atomik

**Given** evaluasi selesai tetapi penyimpanan hasil gagal di salah satu bagian, **When** transaksi database dijalankan, **Then** sistem tidak boleh meninggalkan hasil parsial yang tampak final kepada pengguna.

### AC-24 — Output Terstruktur untuk PB-08

**Given** hasil profil final berhasil disimpan, **When** PB-08 meminta data profil, **Then** PB-07 menyediakan identifier hasil, kategori risiko, status readiness, deskripsi/education path code yang relevan, dan referensi ilustrasi yang telah disetujui tanpa membocorkan jawaban mentah atau detail konfigurasi internal.

### AC-25 — Penanganan Ketidaktersediaan Penjelasan atau Ilustrasi

**Given** hasil scoring dan readiness valid tetapi konten penjelasan atau allocation set yang sesuai belum tersedia, **When** halaman hasil diminta, **Then** sistem harus menampilkan keadaan yang aman dan informatif atau menandai hasil belum lengkap; sistem tidak boleh mengganti kategori dengan nilai default atau menampilkan ilustrasi kategori lain.

### AC-26 — Tidak Menggantikan Asesmen APERD

**Given** hasil profil ditampilkan kepada pengguna, **When** pengguna membaca hasil, **Then** sistem harus menjelaskan bahwa hasil OrcaPedia hanya untuk personalisasi edukasi dan penyaringan informasi, bukan asesmen suitability resmi APERD atau nasihat investasi personal.

### AC-27 — Audit dan Privasi

**Given** hasil readiness diproses atau konfigurasi diubah, **When** aktivitas tersebut terjadi, **Then** sistem mencatat metadata audit yang relevan dan tidak menulis jawaban kondisi finansial mentah atau informasi sensitif ke application log umum.

## 6. Business Rules Terkait

| ID | Aturan |
|---|---|
| BR-05 | Fitur personal membutuhkan akun terdaftar dan autentikasi yang sesuai. |
| BR-06 | Asesmen meliputi tujuan investasi, horizon, toleransi penurunan nilai, kondisi finansial, pengalaman, dan pengetahuan investasi. |
| BR-07 | Scoring kategori risiko dikelola melalui formula, bobot, rentang, dan aturan yang terdokumentasi; PB-07 mengonsumsi hasilnya. |
| BR-08 | Belum Siap Berinvestasi adalah status readiness terpisah dari kategori risiko. |
| BR-09 | Hasil OrcaPedia adalah alat personalisasi edukasi/penyaringan informasi, bukan asesmen APERD atau nasihat personal. |
| BR-10 | Ilustrasi alokasi aset bersifat edukatif, bukan jaminan hasil atau instruksi transaksi. |
| BR-53 | Data pribadi diproses sesuai tujuan, dasar pemrosesan, penggunaan, hak subjek data, dan retensi yang berlaku. |
| FR-BR-01 | Readiness dievaluasi dengan ruleset terpisah dari ruleset scoring risiko PB-06. |
| FR-BR-02 | Readiness ruleset wajib terikat pada versi template PB-05 dan periode efektif attempt. |
| FR-BR-03 | Jawaban submitted tidak boleh diubah oleh PB-07. |
| FR-BR-04 | Kategori risiko selalu berasal dari PB-06 dan hanya terdiri dari tiga kategori PRD. |
| FR-BR-05 | Readiness error/konfigurasi tidak valid tidak boleh dipetakan otomatis menjadi status siap atau belum siap. |
| FR-BR-06 | Ilustrasi alokasi menggunakan set berversi yang sesuai kategori risiko dan telah disetujui. |
| FR-BR-07 | Ilustrasi dan penjelasan wajib memuat disclaimer edukatif. |
| FR-BR-08 | Pengguna Belum Siap Berinvestasi diarahkan pada pembelajaran kesiapan finansial, bukan transaksi otomatis. |
| FR-BR-09 | Hasil historis mempertahankan referensi ruleset readiness dan allocation set yang digunakan. |
| FR-BR-10 | Proses dan hasil untuk kombinasi attempt-ruleset harus idempotent. |

## 7. Input dan Output Fitur

### 7.1. Input

| Data | Sumber | Cara penggunaan |
|---|---|---|
| `assessment_attempt_id` | PB-05 `risk_assessment_attempts` | Menentukan asesmen yang telah selesai dan jawaban yang akan dievaluasi. |
| `user_id` | Relasi attempt PB-05 dan sesi PB-03 | Validasi ownership; tidak dipercaya dari request body. |
| `template_id`, `submitted_at` | PB-05 | Menentukan readiness ruleset yang berlaku. |
| Jawaban kondisi finansial | PB-05 `risk_assessment_answers` | Input readiness berdasarkan pertanyaan kategori `FINANCIAL_CONDITION` yang dipilih dalam ruleset. |
| `risk_assessment_result_id` | PB-06 | Referensi hasil kategori risiko yang akan ditampilkan. |
| `risk_category` | PB-06 `risk_assessment_results` | Menentukan deskripsi dan allocation illustration set. |
| Readiness ruleset | Konfigurasi PB-07 yang dikelola/di-approve melalui PB-30 | Menentukan evaluasi kesiapan finansial yang dapat dijalankan. |
| Allocation illustration set | Konfigurasi PB-07 yang dikelola/di-approve melalui PB-30 | Menyediakan komponen ilustrasi alokasi aset untuk kategori risiko. |

### 7.2. Output

| Data | Konsumen | Keterangan |
|---|---|---|
| `financial_readiness_result_id` | PB-08 / layanan profil | Identitas hasil readiness. |
| `risk_assessment_result_id` | PB-08 / halaman hasil | Referensi hasil kategori risiko PB-06. |
| `risk_category` | UI hasil profil / PB-08 | Kategori asli dari PB-06. |
| `readiness_status` | UI hasil profil / PB-08 | Status kesiapan finansial yang ditetapkan PB-07. |
| `readiness_reason_codes` | UI hasil profil / layanan edukasi | Kode alasan yang aman untuk dipetakan ke pesan edukasi. |
| `allocation_illustration_set_id` | UI hasil profil / PB-08 | Referensi konfigurasi alokasi edukatif yang dipakai. |
| `profile_characteristic_content_code` | UI / content service | Kode konten penjelasan sesuai kategori risiko. |
| `education_guidance_codes` | UI / PB-08 | Kode jalur edukasi terkait status readiness. |
| `evaluated_at` | Audit / UI | Waktu evaluasi readiness. |

## 8. Ketergantungan dan Batas Antar-PB

| PB | Hubungan dengan PB-07 | Batas tanggung jawab |
|---|---|---|
| PB-05 — Risk Profiling Assessment | Menyediakan attempt submitted, template, pertanyaan, opsi, dan jawaban. | PB-05 mengumpulkan/mengunci jawaban; PB-07 hanya membacanya. |
| PB-06 — Risk Scoring & Classification | Menyediakan `risk_assessment_result_id`, skor internal, dan kategori risiko. | PB-06 menghitung kategori; PB-07 tidak menghitung ulang atau mengubah kategori. |
| PB-07 — Financial Readiness & Profile Result | Menghitung status readiness terpisah dan menyusun hasil yang ditampilkan. | Menjadi pemilik aturan readiness, hubungan hasil profil, dan ilustrasi edukatif. |
| PB-08 — Dashboard & Personalized Learning Path | Mengonsumsi status readiness, kategori risiko, dan kode panduan edukasi. | PB-08 menampilkan ringkasan dashboard dan jalur pembelajaran; tidak menghitung ulang readiness. |
| PB-30 — Admin, Partnership, Compliance & System Management | Menyediakan kontrol admin, konfigurasi, persetujuan, audit, dan pengelolaan konten. | PB-30 mengelola hak/approval; PB-07 menjalankan evaluasi dan penyajian. |

## 9. Asumsi, Keputusan Tertunda, dan Risiko

### 9.1. Asumsi yang Digunakan

- PB-05 menyimpan jawaban kondisi finansial dalam kategori `FINANCIAL_CONDITION` dan attempt submitted bersifat immutable.
- PB-06 menghasilkan satu hasil scoring yang valid untuk attempt yang diproses PB-07.
- Readiness ruleset dan allocation illustration set dikelola melalui konfigurasi terkendali; nilai final tidak ditanam langsung di frontend.
- Satu attempt/template/waktu submit harus dapat dipetakan ke tepat satu readiness ruleset.
- Kategori risiko untuk satu hasil tetap mengikuti snapshot hasil PB-06 yang dirujuk.
- PB-08 mengonsumsi output PB-07; PB-08 tidak menjadi pemilik perhitungan readiness.

### 9.2. Keputusan yang Wajib Ditetapkan Product Owner/Domain Reviewer

| Keputusan | Status | Dampak bila belum ditetapkan |
|---|---|---|
| Kriteria financial readiness yang definitif | Belum ditetapkan PRD | Evaluasi readiness produksi belum dapat dipublikasikan. |
| Pertanyaan PB-05 yang menjadi input readiness | Perlu konfirmasi dari domain reviewer; dasar awal kategori `FINANCIAL_CONDITION` | Ruleset tidak dapat dinyatakan lengkap sampai field/pertanyaan dipilih. |
| Metode agregasi kriteria (misalnya aturan blocking/priority) | Belum ditetapkan PRD | Sistem belum dapat menentukan status akhir secara konsisten. |
| Label dan makna status positif selain Belum Siap Berinvestasi | Belum ditetapkan PRD | Label UI dan enum final perlu persetujuan. |
| Kondisi batas, nilai ambang, dan pengecualian readiness | Belum ditetapkan PRD | Evaluasi final tidak boleh menggunakan angka asumsi. |
| Apakah pertanyaan di luar `FINANCIAL_CONDITION` dapat berpengaruh | Belum ditetapkan PRD | Lingkup input readiness perlu persetujuan eksplisit. |
| Kategori aset dan nilai persentase alokasi edukatif | Belum ditetapkan PRD | Allocation set belum dapat dipublikasikan. |
| Apakah seluruh readiness status tetap melihat ilustrasi atau ada policy gating | Perlu keputusan domain/compliance | Tampilan bagi pengguna belum siap perlu dipastikan tidak mendorong transaksi. |
| Frekuensi asesmen ulang/retake dan pemilihan hasil aktif | Kebijakan lintas PB belum ditetapkan | Pemilihan hasil terkini dan historis perlu aturan PO. |
| Reviewer dan approver ruleset serta allocation set | Perlu ditetapkan melalui PB-30 | Tidak boleh ada konfigurasi final tanpa persetujuan yang berwenang. |

### 9.3. Risiko

- Kriteria readiness yang tidak tervalidasi dapat memberi kesan bahwa pengguna siap atau belum siap secara keliru.
- Mencampur total skor PB-06 dengan readiness akan melanggar BR-08 dan menghasilkan makna yang salah.
- Menampilkan ilustrasi tanpa konteks edukatif dapat disalahartikan sebagai instruksi atau rekomendasi investasi.
- Mengarahkan pengguna belum siap ke produk tertentu dapat menimbulkan risiko perilaku dan kepatuhan.
- Perubahan ruleset tanpa versioning dapat mengubah hasil lama dan menghilangkan audit trail.
- Data jawaban finansial dapat terekspos apabila dimasukkan ke log umum atau dikirim ke pihak yang tidak berwenang.

**Gate produksi:** sampai readiness criteria/method, label status, allocation categories/percentages, dan approval policy disetujui Product Owner/domain reviewer melalui proses PB-30, konfigurasi hanya boleh berada pada `DRAFT`/`UNDER_REVIEW`. Sistem tidak boleh mengeluarkan readiness final atau ilustrasi produksi dari konfigurasi yang belum disetujui. Prototipe dapat menggunakan fixture yang diberi label simulasi.

---

## 10. Traceability

| Sumber | Kebutuhan yang diturunkan |
|---|---|
| PRD 5.1 | Financial readiness terpisah, hasil profil, ilustrasi alokasi aset edukatif. |
| PRD 3.1 | Pengguna Belum Siap Berinvestasi tetap diarahkan ke pembelajaran readiness, dana darurat, kewajiban, dan pemahaman risiko; tidak otomatis didorong membeli produk. |
| PRD 7.2 BR-08 | Readiness terpisah dari kategori risiko. |
| PRD 7.2 BR-09 | Hasil bukan asesmen resmi APERD atau nasihat investasi personal. |
| PRD 7.2 BR-10 | Ilustrasi bukan jaminan hasil atau instruksi transaksi. |
| Master Product Backlog PB-07 | Menampilkan kesiapan finansial, hasil profil, dan ilustrasi alokasi edukatif. |
| US/UF/DT PB-05 | Input attempt, template, pertanyaan, opsi, dan jawaban. |
| US/UF/DT PB-06 | Output risk category dan batas bahwa readiness bukan tanggung jawab PB-06. |
| NFR Security/Privacy/Reliability | Ownership, minimisasi data, audit, idempotensi, penyimpanan historis, serta consistency. |
