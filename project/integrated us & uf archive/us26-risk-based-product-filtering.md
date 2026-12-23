# US-26: User Story — Risk-Based Product Filtering

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-26 |
| ID Product Backlog | PB-26 |
| Nama fitur | Risk-Based Product Filtering |
| Urutan prioritas | 27 dari 30 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 — Core Platform & Education MVP |
| Kelompok | Mutual Fund Aggregation & Referral |
| Aktor utama | Registered User yang memiliki hasil profil risiko valid; Visitor/Registered User untuk filter katalog non-personal |
| Aktor pendukung | PB-03 Authentication, PB-05 Risk Profiling, PB-06 Risk Scoring, PB-07 Financial Readiness, PB-24 Catalogue, PB-25 Product Detail, PB-22 FFS Data, PB-30 Governance/Compliance |
| Keputusan database | Perlu — 3 entitas konfigurasi ruleset/mapping; hasil filter tidak dipersistenkan pada baseline |
| Referensi | PRD §1.5, §5.7, §6.1–§6.2, §7.2, §7.6, §8.3–§8.7; BR-01–BR-10, BR-36–BR-43; Master Product Backlog PB-26; PB-05–PB-07, PB-22, PB-24, PB-25, PB-30 |

## 2. User Story Utama

**Sebagai pengguna yang telah memiliki hasil profil risiko, saya ingin katalog menyaring dan mengurutkan informasi produk berdasarkan kesesuaian karakteristik produk dengan profil risiko, tujuan, dan jangka waktu saya, serta menampilkan peringatan edukatif ketika saya melihat produk dengan tingkat risiko yang lebih tinggi, agar saya dapat mengevaluasi pilihan secara lebih terarah tanpa menganggap hasil filter sebagai jaminan atau rekomendasi investasi personal.**

Satu PB direpresentasikan oleh satu User Story utama. Semua kondisi profil, kualitas atribut produk, mapping risiko, hasil filter, peringatan, dan fallback dijabarkan sebagai Acceptance Criteria dalam User Story yang sama.

## 3. Deskripsi Fitur

PB-26 menambahkan lapisan penyaringan edukatif di atas katalog PB-24. Fitur ini menggunakan hasil kategori risiko dari PB-06, tujuan dan jangka waktu yang berasal dari jawaban asesmen PB-05, status kesiapan finansial dari PB-07 sebagai informasi yang terpisah, serta atribut produk yang telah dipublikasikan oleh PB-24/PB-25 dan sumber FFS PB-22.

PB-26 mengevaluasi atribut tersebut menggunakan ruleset filtering yang berversi dan telah disetujui. Sistem menghasilkan daftar produk yang difilter/diurutkan secara transparan dan, bila aturan serta data mendukung, peringatan edukatif ketika tingkat risiko produk berada di atas batas pembanding yang disetujui untuk kategori profil pengguna.

**Pemisahan konsep wajib:**

1. `risk_category` pengguna hanya berasal dari hasil scoring PB-06: `CONSERVATIVE`, `MODERATE`, atau `AGGRESSIVE`.
2. Tujuan dan jangka waktu pengguna dibaca dari jawaban PB-05 yang sudah `SUBMITTED`, sesuai question/option code dan versi template yang berlaku.
3. Financial readiness dari PB-07 — termasuk `NOT_READY` / Belum Siap Berinvestasi — adalah status terpisah. Nilai tersebut bukan kategori risiko dan tidak boleh digunakan sebagai kategori keempat.
4. `product_risk_label` merupakan fakta/label tingkat risiko produk dari sumber produk yang dapat dipertanggungjawabkan, bukan kategori profil pengguna.
5. Skala kategori pengguna dan label risiko produk tidak otomatis sebanding. Mapping hanya boleh dilakukan jika terdapat taksonomi sumber yang diketahui dan mapping/ruleset yang disetujui serta dipublikasikan.

Jika label risiko produk tidak tersedia, taksonominya tidak dikenal, atau pemetaan tidak disetujui, sistem tetap dapat menyediakan filter faktual seperti kategori reksa dana atau MI dari PB-24, tetapi tidak boleh membuat perbandingan risiko atau peringatan yang mengandalkan nilai hasil tebakan.

## 4. Tujuan Fitur

1. Membantu pengguna menyaring katalog menggunakan hasil profil risiko yang valid dan karakteristik pengguna yang tersedia.
2. Memanfaatkan tujuan investasi serta horizon/jangka waktu yang berasal dari asesmen PB-05, tanpa mengubah jawaban atau hasil asesmen.
3. Menampilkan karakteristik dan label risiko produk berdasarkan sumber yang telah disetujui.
4. Mengurutkan hasil sesuai metodologi filtering yang terdokumentasi, konsisten, dapat dijelaskan, dan tidak memihak.
5. Memberikan peringatan edukatif ketika kondisi perbandingan risiko memenuhi aturan yang disetujui.
6. Menjaga status kesiapan finansial tetap terpisah dari kategori risiko.
7. Mempertahankan sumber, tanggal data, status freshness, serta mode DEMO/LIVE pada atribut produk yang digunakan dalam filter.
8. Menyediakan fallback yang aman untuk pengguna tanpa profil, produk dengan data tidak lengkap, dan konfigurasi yang belum siap.
9. Menghindari rekomendasi beli/jual personal, klaim kesesuaian resmi, janji return, atau penilaian suitability pengganti APERD.

## 5. Ruang Lingkup dan Batas Fitur

### 5.1 Termasuk (In Scope)

- Menerima permintaan katalog dan filter melalui canonical product data PB-24.
- Menyediakan filter katalog non-personal yang sudah ada, seperti kategori produk dan Manajer Investasi, tanpa membutuhkan personal risk profile.
- Mengidentifikasi pengguna yang login melalui PB-03 saat meminta filtering personal.
- Mengambil hasil profil risiko yang current/valid dari PB-06 berdasarkan identitas pengguna di server, bukan `user_id` dari browser.
- Membaca tujuan investasi dan jangka waktu dari jawaban PB-05 yang telah submitted melalui question/option code yang dikenali ruleset.
- Mengambil status financial readiness PB-07 hanya untuk konteks edukatif terpisah; tidak mengubah kategori risiko atau menganggap status readiness sebagai risk class.
- Mengambil label/atribut risiko produk dari PB-22 atau metadata detail PB-25 sesuai sumber dan provenance.
- Menggunakan `product_filter_rule_sets`, `product_filter_profile_rules`, dan `product_risk_label_mappings` yang sudah `PUBLISHED`, efektif, lengkap, dan sesuai environment.
- Menerapkan filter/urut berbasis karakteristik yang datanya tersedia dan diizinkan oleh ruleset.
- Menampilkan penjelasan kriteria yang digunakan, alasan produk masuk/keluar atau mendapat warning sejauh dapat dijelaskan tanpa membocorkan konfigurasi internal sensitif.
- Menampilkan peringatan edukatif untuk produk yang risikonya lebih tinggi daripada batas pembanding yang ditetapkan ruleset dan didukung mapping valid.
- Menangani missing, unknown, stale, conflicting, dan unverified product risk attributes tanpa inferensi.
- Menampilkan kondisi tanpa personalisasi bagi pengguna yang belum mempunyai hasil profil yang valid.
- Mempertahankan parameter filter katalog ketika pengguna kembali dari halaman detail jika state navigasi tersedia.
- Mendukung filter state di URL/client state sesuai kebijakan privasi; data asesmen mentah tidak boleh dimasukkan ke URL.
- Mencatat konfigurasi, version reference, dan metadata teknis minimum untuk observability; tidak menyimpan salinan jawaban asesmen pada filter log.

### 5.2 Tidak Termasuk (Out of Scope)

- Mengumpulkan atau mengubah jawaban kuesioner; tanggung jawab PB-05.
- Menghitung ulang skor, mengganti kategori, atau membuat kategori risiko baru; tanggung jawab PB-06.
- Menentukan atau mengubah financial readiness; tanggung jawab PB-07.
- Mengubah master product, kategori, atau MI; tanggung jawab PB-24.
- Menjadi sumber label risiko produk atau mengganti fakta sumber; gunakan PB-22/PB-25.
- Menghitung return, volatilitas, drawdown, atau metrik analisis; tanggung jawab PB-23.
- Menentukan availability APERD, minimum pembelian, atau biaya per APERD; tanggung jawab PB-27.
- Mengurutkan produk karena komisi, sponsorship, fee referral, atau kepentingan komersial.
- Memberi rekomendasi personal, suitability determination resmi, instruksi beli/jual, atau keputusan transaksi otomatis.
- Membatasi/memblokir pengguna berstatus `NOT_READY` untuk melihat katalog kecuali ada kebijakan terpisah yang disetujui; baseline PB-26 tidak menetapkan blok tersebut.
- Menyimpan raw answers, full risk score details, atau hasil asesmen duplikat.
- Menyimpan permanent filter result/ranking per user pada baseline; hasil dihitung saat request.

## 6. Sumber Data dan Kontrak Input

| Input | Source of truth | Cara penggunaan PB-26 |
|---|---|---|
| `user_id` dan session | PB-02/PB-03 | Diambil dari authenticated server context. |
| `risk_assessment_results.risk_category` dan `is_current` | PB-06 | Hanya hasil current yang valid; kategori dibatasi tiga kategori PRD. |
| Tujuan investasi | PB-05 answers/questions/options | Baca option code dari attempt `SUBMITTED`; tidak menyalin raw answer. |
| Jangka waktu/horizon | PB-05 answers/questions/options | Baca option code beserta template version; mapping dikendalikan ruleset. |
| Financial readiness | PB-07 | Konteks edukatif terpisah; bukan input pengganti risk category. |
| Product ID, name, category, MI, status | PB-24 | Canonical catalogue data, read-only. |
| Product risk label dan risk label scheme | PB-22 atau PB-25 | Hanya label eksplisit dengan source/provenance yang valid. |
| Data-as-of, verified_at, freshness, data mode | PB-22/PB-24/PB-25 | Dipertahankan dan diperiksa sebelum atribut dipakai. |
| Filter methodology / profile rules | PB-26 configuration | Versi ruleset harus dipublikasikan dan efektif. |
| Approval, RBAC, audit | PB-30 | Admin tidak boleh mengubah ruleset published tanpa versi baru dan approval. |

## 7. Business Rules Khusus PB-26

1. Filtering personal mensyaratkan kategori risiko pengguna yang valid dari PB-06 dan identitas sesi yang sah.
2. Bila profil tidak tersedia/current, personal filter tidak dijalankan; katalog umum tetap dapat digunakan.
3. Pengguna hanya mempunyai tiga kategori risiko PRD: Konservatif, Moderat, Agresif.
4. Financial readiness adalah dimensi terpisah. `NOT_READY` tidak boleh dipetakan menjadi `CONSERVATIVE`, kategori risiko keempat, atau automatic block.
5. Tujuan dan horizon hanya digunakan jika question/option code dari attempt PB-05 dapat dikenali oleh ruleset aktif.
6. Product risk label hanya digunakan jika sumber, scheme, field status, data mode, dan freshness memenuhi policy.
7. Label dari skema berbeda tidak dapat dibandingkan sebelum terdapat mapping per source scheme yang disetujui.
8. Unknown/unmapped risk label menghasilkan `RISK_UNCLASSIFIED`; bukan nilai risiko rendah atau default.
9. Peringatan hanya muncul apabila user category, product label, mapping, dan profile rule valid serta kondisi pembanding terpenuhi.
10. Ketiadaan warning tidak boleh diartikan sebagai pernyataan resmi bahwa produk sesuai dengan pengguna.
11. Filter/sort memakai kriteria terpublikasi yang dapat dijelaskan; faktor komersial tersembunyi dilarang.
12. Historical return tidak boleh menjadi sinyal tunggal untuk kesesuaian profil; PB-26 bukan performance ranker.
13. Hasil filter bersifat edukatif dan bukan nasihat investasi personal atau asesmen resmi APERD.
14. Data DEMO harus dipisahkan dari LIVE serta diberi label yang jelas.
15. Data produk yang stale, konflik, unpublished, atau source-invalid tidak boleh digunakan seolah-olah verified.
16. Setiap aturan yang mengubah hasil filter harus memiliki versi dan jejak approval.

## 8. Acceptance Criteria

Acceptance Criteria menggunakan format Given–When–Then. Backend menentukan identity, active result, rule version, data source, mapping, environment, dan filtering outcome. Client tidak boleh mengirim kategori risiko sebagai fakta yang dipercaya server.

### A. Catalogue dan Identitas Profil

**AC-01 — Katalog umum tetap tersedia**
- **Given** pengguna membuka katalog tanpa meminta filtering personal,
- **When** katalog dimuat,
- **Then** sistem menampilkan produk visible dari PB-24 dan filter non-personal yang tersedia tanpa mengarang profil pengguna.

**AC-02 — Personal filter membutuhkan autentikasi**
- **Given** visitor meminta personal filtering,
- **When** server memproses request,
- **Then** sistem meminta pengguna login atau mengembalikan status personal context unavailable dan tidak membuat profil sementara.

**AC-03 — Identitas berasal dari session**
- **Given** pengguna telah login,
- **When** personal filter diproses,
- **Then** `user_id` berasal dari authenticated context PB-03 dan bukan dari parameter bebas client.

**AC-04 — Hasil PB-06 harus current**
- **Given** pengguna memiliki satu atau lebih hasil asesmen,
- **When** PB-26 mengambil profil,
- **Then** sistem menggunakan hasil PB-06 yang ditandai current/valid dan memastikan ownership attempt sesuai pengguna.

**AC-05 — Hasil risiko tidak tersedia**
- **Given** belum ada hasil scoring valid atau current,
- **When** personal filter diminta,
- **Then** sistem tidak menjalankan filtering personal dan menampilkan pesan bahwa personalisasi memerlukan asesmen profil risiko, sementara katalog umum tetap dapat digunakan.

**AC-06 — Kategori risiko dibatasi PRD**
- **Given** PB-06 mengembalikan kategori risiko,
- **When** PB-26 memvalidasi profile context,
- **Then** nilai hanya diterima bila `CONSERVATIVE`, `MODERATE`, atau `AGGRESSIVE`.

**AC-07 — Kategori invalid tidak menggunakan default**
- **Given** kategori risiko null, tidak dikenal, atau hasil scoring tidak valid,
- **When** personal filter dijalankan,
- **Then** sistem menghentikan personal evaluation tanpa mengubahnya menjadi kategori default.

**AC-08 — Tujuan dan horizon dari jawaban submitted**
- **Given** attempt PB-05 berstatus `SUBMITTED`,
- **When** ruleset memerlukan tujuan atau horizon,
- **Then** sistem membaca option code yang terkait dengan question dan template version dari attempt tersebut.

**AC-09 — Attempt belum submitted**
- **Given** attempt PB-05 masih `IN_PROGRESS`, `ABANDONED`, atau tidak memenuhi status submitted,
- **When** PB-26 meminta tujuan/horizon,
- **Then** jawaban attempt tersebut tidak digunakan sebagai personal filter context.

### B. Financial Readiness dan Pemisahan Konsep

**AC-10 — Readiness bukan kategori risiko**
- **Given** PB-07 mengembalikan status financial readiness,
- **When** PB-26 membentuk filter context,
- **Then** status readiness disimpan sebagai dimensi terpisah dan tidak menggantikan `risk_category` PB-06.

**AC-11 — Status NOT_READY tetap terpisah**
- **Given** pengguna memiliki kategori risiko valid dan readiness `NOT_READY`,
- **When** katalog difilter,
- **Then** sistem tetap mempertahankan kategori risiko PB-06, menampilkan konteks edukatif readiness bila relevan, dan tidak mengubahnya menjadi kategori keempat.

**AC-12 — NOT_READY tidak otomatis memblokir katalog**
- **Given** pengguna berstatus `NOT_READY`,
- **When** membuka katalog/filter PB-26,
- **Then** sistem tidak otomatis menyembunyikan seluruh produk atau mengarahkan transaksi karena aturan tersebut tidak ditetapkan sebagai baseline PB-26.

### C. Product Data dan Risk Mapping

**AC-13 — Canonical product source**
- **Given** PB-26 mengambil hasil katalog,
- **When** hasil disusun,
- **Then** setiap item menggunakan canonical `product_id` dari PB-24 dan tidak membuat identitas produk baru.

**AC-14 — Produk unpublished dikecualikan**
- **Given** produk PB-24 berstatus DRAFT, INACTIVE, ARCHIVED, atau tidak visible pada environment,
- **When** filter diterapkan,
- **Then** produk tersebut tidak muncul sebagai hasil katalog aktif.

**AC-15 — Product risk label harus eksplisit**
- **Given** produk memiliki risk label dari PB-22/PB-25,
- **When** PB-26 menggunakan atribut tersebut,
- **Then** label harus memiliki source reference, scheme, status valid, data mode, dan freshness yang memenuhi policy.

**AC-16 — Tidak ada inferensi risk label**
- **Given** product risk label tidak tersedia,
- **When** personal filter mengevaluasi produk,
- **Then** sistem tidak menebak label berdasarkan nama, kategori RD, MI, return historis, atau produk sejenis.

**AC-17 — Mapping lintas scheme dibutuhkan**
- **Given** produk memakai risk label scheme yang berbeda dari scheme pembanding,
- **When** PB-26 menentukan tingkat risiko pembanding,
- **Then** sistem hanya memakai mapping aktif untuk source scheme dan exact source label tersebut.

**AC-18 — Unmapped label tidak dianggap low risk**
- **Given** label sumber belum memiliki mapping yang dipublikasikan,
- **When** personal filter memproses produk,
- **Then** produk ditandai `RISK_UNCLASSIFIED` untuk evaluasi risiko dan tidak menerima warning/clearance berbasis skala hasil tebakan.

**AC-19 — Data stale atau unverified**
- **Given** atribut risk label tidak lolos freshness/verification policy,
- **When** filtering personal dijalankan,
- **Then** atribut tersebut tidak dipakai untuk menentukan risk band dan sistem menampilkan status data yang relevan.

**AC-20 — DEMO dan LIVE terpisah**
- **Given** request berjalan pada environment tertentu,
- **When** sistem mengambil profile, ruleset, dan product data,
- **Then** semua dependency harus memakai environment/data mode yang sesuai; DEMO tidak boleh bercampur diam-diam dengan LIVE.

### D. Ruleset, Filtering, dan Sorting

**AC-21 — Ruleset harus published dan efektif**
- **Given** terdapat beberapa versi ruleset,
- **When** personal filtering dieksekusi,
- **Then** sistem memilih satu ruleset berstatus `PUBLISHED`, approved, lengkap, dan efektif pada waktu server.

**AC-22 — Ruleset tidak lengkap ditolak**
- **Given** ruleset published kehilangan mapping/parameter wajib atau gagal schema validation,
- **When** personal filtering dijalankan,
- **Then** sistem tidak membuat hasil personal yang parsial atau menggunakan default tersembunyi.

**AC-23 — Profile rule mengikuti kombinasi context**
- **Given** ruleset memuat aturan berdasarkan kategori risiko, tujuan, dan horizon,
- **When** filter personal dijalankan,
- **Then** hanya rule yang cocok dengan seluruh dimensi wajib dan template mapping yang valid yang diterapkan.

**AC-24 — Filter kategori produk bersifat faktual**
- **Given** pengguna memilih satu atau lebih kategori produk,
- **When** katalog diminta,
- **Then** sistem membatasi hasil menurut kategori canonical PB-24 tanpa mengubah kategori risiko pengguna.

**AC-25 — Tujuan/horizon tidak dikenal**
- **Given** question/option code tidak tercakup dalam ruleset aktif,
- **When** sistem membangun personal criteria,
- **Then** dimensi tersebut ditandai unavailable dan tidak dipetakan ke tujuan/horizon lain secara otomatis.

**AC-26 — Sorting mengikuti metodologi**
- **Given** ruleset mendefinisikan prioritas sorting yang disetujui,
- **When** hasil filter diurutkan,
- **Then** urutan mengikuti konfigurasi berversi dan tie-breaker deterministik, serta tidak memakai komisi/sponsorship tersembunyi.

**AC-27 — Penjelasan kriteria terlihat**
- **Given** personalized filtering berhasil,
- **When** daftar produk dirender,
- **Then** UI menyediakan ringkasan kriteria yang digunakan dan penjelasan bahwa hasil adalah filter edukatif, bukan rekomendasi.

**AC-28 — Tidak ada scoring personal baru**
- **Given** filter dievaluasi,
- **When** produk diurutkan,
- **Then** PB-26 tidak menghitung ulang total risk score atau mengubah kategori pengguna PB-06.

**AC-29 — Komersial tidak memengaruhi ranking**
- **Given** produk berasal dari MI/mitra dengan relasi komersial,
- **When** sorting diterapkan,
- **Then** fee, komisi, sponsorship, atau referral benefit tidak dapat menjadi faktor tersembunyi dalam hasil.

**AC-30 — Pagination mempertahankan filter**
- **Given** hasil filter memiliki beberapa halaman,
- **When** pengguna berpindah halaman atau mengubah sort yang diizinkan,
- **Then** sistem mempertahankan filter aktif tanpa mengubah profile context di sisi client.

### E. Peringatan Edukatif

**AC-31 — Warning jika risiko produk lebih tinggi**
- **Given** profile category, profile rule, product label, source scheme, dan risk mapping semuanya valid,
- **When** tingkat risiko produk melampaui batas pembanding ruleset,
- **Then** sistem menampilkan warning edukatif sesuai pesan yang disetujui.

**AC-32 — Warning menyebut dasar pembanding**
- **Given** warning ditampilkan,
- **When** pengguna membuka penjelasannya,
- **Then** sistem menjelaskan bahwa label sumber produk dibandingkan menggunakan mapping/ruleset edukatif, bukan hasil suitability resmi.

**AC-33 — Tidak ada warning jika mapping tidak tersedia**
- **Given** source risk label atau mapping tidak tersedia/unknown,
- **When** pengguna membuka produk,
- **Then** sistem tidak mengarang peringatan atau menyatakan produk memiliki tingkat risiko tertentu.

**AC-34 — Warning bukan larangan transaksi**
- **Given** produk memperoleh warning,
- **When** pengguna tetap membuka detail produk,
- **Then** sistem tidak memblokir navigasi atau menyatakan transaksi dilarang berdasarkan hasil PB-26.

**AC-35 — Tidak adanya warning bukan clearance**
- **Given** produk tidak memicu warning,
- **When** UI menyajikan hasil,
- **Then** sistem tidak menyatakan produk pasti sesuai atau aman untuk pengguna.

**AC-36 — Disclaimer selalu tersedia**
- **Given** personal filter atau warning ditampilkan,
- **When** pengguna melihat hasil,
- **Then** disclaimer tentang fungsi edukatif, keterbatasan profil, dan bukan asesmen resmi APERD tersedia dengan jelas.

### F. Keamanan, Privasi, dan Integrasi

**AC-37 — Tidak menyimpan raw answer di filter log**
- **Given** personal filter dijalankan,
- **When** event teknis dicatat,
- **Then** sistem tidak menyalin jawaban mentah, detail keuangan, atau raw risk score ke application log umum.

**AC-38 — Tidak membocorkan profile context melalui URL**
- **Given** filter personal aktif,
- **When** state navigasi disimpan/dibagikan,
- **Then** URL tidak memuat raw answers, user ID sensitif, raw score, atau informasi finansial personal.

**AC-39 — Profile context milik pengguna**
- **Given** pengguna A meminta hasil filter,
- **When** backend mengambil data profil,
- **Then** backend tidak boleh mengembalikan hasil PB-06/PB-05 pengguna B melalui manipulasi request.

**AC-40 — Perubahan ruleset menggunakan versi baru**
- **Given** administrator mengubah kriteria filtering atau risk mapping,
- **When** konfigurasi yang telah published perlu diperbarui,
- **Then** perubahan dibuat sebagai versi baru dengan status review/approval dan tidak mengubah versi yang digunakan pada request lama.

**AC-41 — Dependency unavailable**
- **Given** PB-05/06/07, PB-22/24/25, atau service ruleset gagal diakses,
- **When** filtering diproses,
- **Then** sistem menampilkan partial/unavailable state yang aman dan tidak menggunakan cache stale atau default yang tidak disetujui sebagai fakta terkini.

**AC-42 — Konsistensi source dan product ID**
- **Given** profile filter mengambil product attributes dari beberapa domain,
- **When** hasil dikembalikan,
- **Then** canonical product ID, environment, source references, dan status data harus konsisten; record silang produk atau environment ditolak.

**AC-43 — Audit perubahan konfigurasi**
- **Given** ruleset/mapping dibuat, direview, disetujui, dipublikasikan, atau dicabut,
- **When** lifecycle konfigurasi berubah,
- **Then** event audit PB-30 mencatat actor, waktu, versi, tindakan, dan alasan tanpa menyimpan jawaban mentah pengguna.

**AC-44 — Peringatan tidak menjadi nasihat personal**
- **Given** PB-26 menampilkan hasil filtering atau warning,
- **When** informasi disampaikan kepada pengguna,
- **Then** bahasa UI tidak boleh menggunakan klaim seperti “pasti cocok”, “paling aman”, “wajib dibeli”, atau instruksi beli/jual personal.

## 9. Definition of Done

1. Seluruh AC US-26 lulus pengujian functional dan integration.
2. Satu ruleset demo yang disetujui tersedia untuk pengujian; tidak ada nilai mapping produksi yang dibuat tanpa approval.
3. Profile category berasal dari PB-06; tujuan/horizon dari PB-05; readiness PB-07 terpisah.
4. Product label beserta scheme/provenance dibaca dari PB-22/PB-25; unknown label tidak dipaksakan.
5. Tidak ada ranking berdasarkan komisi/sponsorship.
6. Peringatan dan disclaimer telah direview Product Owner/domain reviewer serta compliance reviewer yang ditunjuk.
7. DEMO/LIVE isolation, ownership check, privacy log, dan access control lulus pengujian.
8. Dokumentasi/kontrak integrasi dan migration central schema sudah diperbarui.
