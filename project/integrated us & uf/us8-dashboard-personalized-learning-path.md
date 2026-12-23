# US-08: Dashboard & Personalized Learning Path

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-08 |
| ID Product Backlog | PB-08 |
| Nama fitur | Dashboard & Personalized Learning Path |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 |
| Aktor utama | Pengguna terdaftar yang telah login |
| Aktor/sistem pendukung | PB-03 Authentication & Session Management, PB-05 Risk Profiling Assessment, PB-06 Risk Scoring & Classification, PB-07 Financial Readiness & Profile Result, PB-09–PB-14 Education & Learning Management, PB-12 Level 2 Access, PB-15/PB-20 Subscription & Entitlement, PB-21 FFS Lab Access, PB-30 Admin/Compliance |
| Kebutuhan database | Perlu |
| Sumber utama | PRD OrcaPedia v1.0, Master Product Backlog OrcaPedia 30 PB, PB-05 sampai PB-07 |

## 2. User Story

**Sebagai pengguna terdaftar, saya ingin melihat dashboard yang merangkum profil risiko, status kesiapan finansial, progres belajar, status kuota akses, paket subscription, serta jalur dan rekomendasi materi edukasi yang disesuaikan dengan profil saya, agar saya dapat mengetahui posisi pembelajaran dan melanjutkan aktivitas OrcaPedia dengan mudah.**

## 3. Deskripsi Fitur

PB-08 menyediakan halaman ringkasan personal setelah pengguna berhasil login. Dashboard menggabungkan informasi dari modul yang menjadi sumber data masing-masing, kemudian menampilkan ringkasan profil risiko dan financial readiness, progres pembelajaran, materi yang sedang atau berikutnya dipelajari, status hak akses/kuota, serta paket subscription.

Personalized Learning Path memilih rangkaian learning unit yang relevan berdasarkan data profil yang sudah tersedia dan aturan kurikulum yang disetujui. Status **Belum Siap Berinvestasi** harus diperlakukan sebagai status kesiapan finansial yang terpisah dari kategori risiko. Untuk pengguna tersebut, jalur edukasi mengutamakan kesiapan finansial, dana darurat, pengelolaan kewajiban, dan pemahaman risiko sebagaimana ditetapkan PRD.

PB-08 merupakan lapisan agregasi dan personalisasi pengalaman belajar. PB-08 bukan pemilik data sumber profil, progres, kuota, subscription, pembayaran, atau konten. PB-08 tidak menghitung ulang risk score/readiness, tidak mengubah status entitlement, dan tidak memberikan rekomendasi pembelian atau penjualan produk investasi.

## 4. Ruang Lingkup Fitur

### 4.1. Termasuk (In Scope)

1. Menyediakan dashboard personal yang hanya dapat diakses pengguna dengan sesi valid.
2. Mengambil dan menampilkan ringkasan kategori risiko dan status financial readiness dari hasil PB-06/PB-07.
3. Menyediakan keadaan dashboard ketika pengguna belum menyelesaikan asesmen atau hasil belum tersedia.
4. Mengambil dan menampilkan ringkasan progres pembelajaran dari PB-14, termasuk progres agregat dan learning unit yang relevan untuk dilanjutkan apabila tersedia.
5. Mengambil dan menampilkan status kuota Level 2 dari PB-12, termasuk sisa kuota dan waktu reset yang dihitung oleh layanan sumber.
6. Menampilkan status paket Free/Basic/Plus/Premium dan masa berlaku/status subscription berdasarkan sumber entitlement PB-15/PB-20.
7. Menampilkan kuota atau benefit lain yang relevan dan memang tersedia dari modul sumber, misalnya kredit Level 3 dan sesi FFS Lab, tanpa menghitung ulang entitlement.
8. Memilih personalized learning path berdasarkan konfigurasi template yang dipublikasikan dan data profil/pembelajaran yang valid.
9. Menampilkan urutan materi, alasan edukatif singkat, status akses, status progres, serta tindakan untuk membuka materi.
10. Menyediakan jalur umum/fallback untuk pengguna yang belum memiliki hasil profil atau ketika sinyal personalisasi tidak lengkap.
11. Menangani hasil parsial atau kegagalan layanan sumber tanpa mengarang angka atau menampilkan nilai seolah-olah nol.
12. Menyimpan versi template dan sumber profil pada assignment jalur belajar agar riwayat personalisasi dapat ditelusuri.
13. Memperbarui ringkasan ketika menerima perubahan relevan dari profil, progres, kuota, subscription, atau kurikulum.
14. Menjaga seluruh personalisasi dalam ranah edukasi dan tidak menjadikan profil sebagai instruksi transaksi.

### 4.2. Tidak Termasuk (Out of Scope)

1. Mengisi ulang, mengubah, atau menghitung ulang kuesioner risk profiling PB-05.
2. Menghitung skor, kategori risiko, atau financial readiness; proses tersebut menjadi tanggung jawab PB-06 dan PB-07.
3. Mengelola konten artikel/video, kurikulum, learning unit, kuis, dan assessment; tanggung jawab PB-09 sampai PB-14 serta PB-30 sesuai pembagian fitur.
4. Mencatat detail penyelesaian materi atau nilai assessment; sumber progres adalah PB-14.
5. Mengonsumsi atau mengurangi kuota Level 2, kredit Level 3, maupun sesi FFS Lab; tanggung jawab layanan akses terkait.
6. Mengelola paket, order, pembayaran, refund, masa berlaku, atau aktivasi subscription; tanggung jawab PB-15 sampai PB-20.
7. Menentukan sendiri benefit subscription atau memberikan hak akses berdasarkan data yang dikirim browser.
8. Menampilkan katalog, ranking, atau rekomendasi pembelian produk reksa dana sebagai bagian dari learning path.
9. Memberikan personal financial advice, instruksi membeli/menjual reksa dana, atau menjamin hasil investasi.
10. Membangun dashboard administrator, portal institusi B2B, integrasi payroll/HRIS, atau aplikasi native.
11. Menyimpan salinan permanen data profil, progres, quota ledger, subscription, pembayaran, dan seluruh detail konten yang dimiliki modul lain.

## 5. Acceptance Criteria

### AC-01 — Pengguna Harus Terautentikasi

**Given** pengguna membuka dashboard, **When** sesi PB-03 tidak valid, **Then** sistem menolak akses dashboard personal dan meminta pengguna login kembali tanpa membocorkan data personal.

### AC-02 — Dashboard Hanya Menampilkan Data Milik Pengguna

**Given** pengguna mempunyai sesi aktif, **When** dashboard dimuat, **Then** backend mengambil `user_id` dari konteks autentikasi dan hanya mengembalikan data milik pengguna tersebut; `user_id` dari query/body browser tidak boleh menjadi dasar otorisasi.

### AC-03 — Dashboard Mengagregasi Sumber Data Resmi

**Given** dashboard dimuat, **When** data ringkasan diminta, **Then** setiap kartu menggunakan sumber domain yang ditetapkan: PB-06/PB-07 untuk profil, PB-14 untuk progres, PB-12 untuk kuota Level 2, PB-15/PB-20 untuk paket dan entitlement, serta PB-21 untuk benefit FFS Lab jika ditampilkan.

### AC-04 — Kategori Risiko dan Readiness Ditampilkan Terpisah

**Given** hasil PB-06 dan PB-07 tersedia, **When** kartu profil ditampilkan, **Then** kategori risiko dan status kesiapan finansial disajikan sebagai dua atribut berbeda dan tidak digabung menjadi satu label.

### AC-05 — Tidak Ada Hasil Profil

**Given** pengguna belum menyelesaikan asesmen atau hasil belum tersedia, **When** dashboard dibuka, **Then** sistem menampilkan status belum tersedia/belum selesai dan CTA edukatif untuk melanjutkan asesmen sesuai alur PB-05–PB-07, serta tetap menyediakan jalur belajar umum.

### AC-06 — Status Belum Siap Berinvestasi Mengutamakan Edukasi Kesiapan

**Given** hasil PB-07 menunjukkan status Belum Siap Berinvestasi, **When** personalized path dibuat atau ditampilkan, **Then** materi mengenai kesiapan finansial, dana darurat, pengelolaan kewajiban, dan pemahaman risiko diprioritaskan sesuai konfigurasi yang disetujui, tanpa CTA otomatis untuk membeli produk.

### AC-07 — Jalur Edukasi Disesuaikan dengan Data yang Valid

**Given** data profil dan/atau tahap belajar tersedia, **When** sistem memilih template jalur, **Then** pemilihan menggunakan aturan template yang dipublikasikan dan data yang valid, misalnya readiness status, kategori risiko, serta learning stage bila sumbernya tersedia.

### AC-08 — Fallback untuk Personalisasi yang Belum Tersedia

**Given** hasil profil belum ada, data personalisasi tidak lengkap, atau tidak ada template khusus yang cocok, **When** dashboard menyusun learning path, **Then** sistem menggunakan template umum yang telah disetujui; sistem tidak boleh membuat aturan atau konten rekomendasi secara improvisasi.

### AC-09 — Jalur Hanya Berisi Learning Unit yang Aktif

**Given** template mempunyai daftar learning unit, **When** jalur ditampilkan, **Then** hanya learning unit yang berstatus dapat ditampilkan/dipublikasikan dan memenuhi ketentuan kurikulum yang boleh muncul; konten draft, archived, atau tidak tersedia tidak boleh menjadi tujuan CTA aktif.

### AC-10 — Urutan Materi Dipertahankan

**Given** template learning path mempunyai urutan item, **When** dashboard menampilkan jalur, **Then** materi diurutkan menurut `sequence_order` yang telah dipublikasikan, kecuali item tidak tersedia dan harus dilewati menurut aturan fallback yang disetujui.

### AC-11 — Alasan Rekomendasi Bersifat Edukatif

**Given** suatu learning unit ditampilkan sebagai bagian jalur, **When** alasan relevansi ditampilkan, **Then** alasan menjelaskan kebutuhan belajar/topik yang ingin dipahami dan tidak berupa instruksi investasi atau klaim bahwa produk tertentu cocok dibeli pengguna.

### AC-12 — Progres Berasal dari PB-14

**Given** data progres tersedia, **When** ringkasan progres ditampilkan, **Then** dashboard menggunakan data yang disediakan PB-14 dan tidak menghitung atau menyimpan ulang status penyelesaian sebagai sumber kebenaran baru.

### AC-13 — Progres yang Belum Tersedia Tidak Dianggap Nol

**Given** layanan PB-14 belum tersedia atau gagal diakses, **When** dashboard dirender, **Then** komponen progres ditandai belum tersedia/gagal dimuat dan tidak menampilkan `0%` atau `0 materi selesai` seolah-olah pengguna belum pernah belajar.

### AC-14 — Ringkasan Kuota Level 2 Sesuai PB-12

**Given** status kuota Level 2 tersedia, **When** dashboard menampilkan kuota, **Then** sisa penggunaan dan waktu reset mengikuti respons PB-12; dashboard tidak menghitung ulang periode lima jam atau mengurangi kuota secara lokal.

### AC-15 — Akses Level 2 Subscriber Ditampilkan dengan Benar

**Given** PB-20 mengonfirmasi subscription Basic, Plus, atau Premium aktif, **When** status Level 2 ditampilkan, **Then** dashboard menunjukkan akses unlimited sesuai entitlement; jika subscription tidak aktif atau telah berakhir, dashboard mengikuti status yang dikembalikan sumber entitlement.

### AC-16 — Paket dan Status Subscription Berasal dari Sumber Resmi

**Given** pengguna memiliki paket Free atau subscription berbayar, **When** kartu paket ditampilkan, **Then** nama paket, status, dan tanggal masa berlaku (bila berlaku) menggunakan data PB-15/PB-20, bukan nilai yang dipilih pengguna di browser.

### AC-17 — Kredit Level 3 dan Sesi FFS Lab Tidak Dihitung Ulang

**Given** respons entitlement menyediakan informasi kredit Level 3 atau sesi FFS Lab, **When** dashboard menampilkan benefit tersebut, **Then** angka sisa dan periode mengikuti modul pemilik; dashboard tidak mengubah ledger, reset, atau entitlement.

### AC-18 — Tidak Ada Hak Akses yang Diberikan oleh Dashboard

**Given** pengguna mengklik materi berbayar atau fitur premium dari dashboard, **When** pengguna melanjutkan ke fitur tujuan, **Then** modul tujuan tetap memeriksa entitlement di sisi server; keberadaan item pada dashboard tidak dianggap sebagai bukti akses.

### AC-19 — Assignment Learning Path Terkait dengan Versi Template

**Given** sistem menetapkan personalized path untuk pengguna, **When** assignment disimpan, **Then** assignment menyimpan referensi template/version dan sumber profil yang digunakan agar aturan personalisasi dapat ditelusuri.

### AC-20 — Assignment Idempotent

**Given** event yang sama diproses lebih dari satu kali, **When** sistem membuat/menyegarkan assignment, **Then** sistem tidak menghasilkan assignment aktif ganda untuk user dan input personalisasi yang sama.

### AC-21 — Perubahan Profil atau Kurikulum Ditangani Terkendali

**Given** hasil asesmen baru atau template baru tersedia, **When** dashboard memproses perubahan, **Then** assignment baru hanya dibuat menurut kebijakan refresh yang disetujui; assignment sebelumnya tetap mempunyai jejak dan tidak diubah diam-diam.

### AC-22 — Dashboard Mendukung Kegagalan Parsial

**Given** satu atau lebih layanan sumber tidak tersedia, **When** dashboard dimuat, **Then** kartu yang berhasil tetap dapat ditampilkan, sedangkan kartu yang gagal diberi status yang jelas; sistem tidak mengganti nilai hilang dengan angka atau paket asumsi.

### AC-23 — Data Dashboard Memiliki Metadata Waktu

**Given** informasi ringkasan berasal dari beberapa modul, **When** data dikirim ke frontend, **Then** respons menyediakan metadata `generated_at` dan/atau `source_updated_at` sesuai kemampuan setiap sumber agar freshness dapat dipahami.

### AC-24 — Tampilan Responsif dan Memiliki Empty State

**Given** pengguna membuka dashboard melalui ukuran layar yang didukung, **When** dashboard dirender, **Then** ringkasan, kartu, jalur, status akses, loading, empty, dan error state tetap dapat dipahami pada tampilan web responsif.

### AC-25 — Data Sensitif Tidak Ditampilkan

**Given** dashboard menyusun data personal, **When** respons diberikan, **Then** sistem tidak mengirim password/hash, session token, OTP, jawaban mentah asesmen yang tidak diperlukan, data pembayaran sensitif, atau data pribadi pihak lain.

### AC-26 — Tidak Ada Rekomendasi Transaksi atau Jaminan Return

**Given** dashboard menampilkan learning path yang dipersonalisasi, **When** materi disusun, **Then** personalisasi terbatas pada topik edukasi dan aktivitas belajar; dashboard tidak memerintahkan pembelian/penjualan reksa dana, menjanjikan return, atau menyatakan kecocokan investasi personal.

### AC-27 — Perubahan Data Sumber Tercermin

**Given** progres, kuota, subscription, atau hasil profil berubah melalui modul pemilik, **When** dashboard dimuat ulang atau menerima mekanisme invalidasi/update yang disetujui, **Then** dashboard menampilkan status terbaru sesuai freshness contract dan tidak mempertahankan ringkasan usang tanpa penanda.

### AC-28 — Audit Perubahan Konfigurasi dan Assignment

**Given** template atau assignment jalur belajar berubah, **When** perubahan diproses, **Then** metadata pelaku/waktu/perubahan dicatat sesuai mekanisme audit terpusat PB-30 dan tidak membuka data personal lebih luas dari kewenangannya.

## 6. Business Rules Terkait

- **BR-05:** Fitur personal seperti profil, progres, subscription, dan riwayat membutuhkan akun terdaftar serta autentikasi yang sesuai.
- **BR-06 sampai BR-10:** Hasil profil risiko dan financial readiness digunakan untuk personalisasi edukasi; readiness tetap terpisah dari kategori risiko, dan hasil bukan asesmen resmi APERD/nasihat investasi personal.
- **BR-11 sampai BR-20:** Hak akses Level 1, Level 2, Level 3, kuota Level 2, akses subscriber, dan penyimpanan progres mengikuti aturan education access pada PRD.
- **BR-21 sampai BR-27:** Paket, benefit, masa berlaku, dan perubahan akses mengikuti sumber subscription/entitlement; expired access tidak ditampilkan aktif.
- **BR-37:** Data demo harus diberi label yang jelas dan tidak boleh disajikan sebagai data riil.
- **BR-49:** Konten edukasi mempunyai owner/reviewer, status publikasi, tanggal pembaruan, dan referensi jika memakai data eksternal.
- **BR-51 sampai BR-53:** Tidak ada jaminan return; konten lanjutan tidak boleh berubah menjadi nasihat investasi personal; penggunaan data pribadi mengikuti dasar dan tujuan yang sah.

## 7. Input dan Output Fitur

### 7.1. Input

| Data | Sumber | Penggunaan |
|---|---|---|
| `user_id` terautentikasi | PB-03/session context | Ownership dan pengambilan data personal. |
| `risk_assessment_result_id`, `risk_category` | PB-06 | Personalisasi topik berdasarkan kategori risiko yang telah dihitung. |
| `financial_readiness_result_id`, `readiness_status` | PB-07 | Prioritas jalur kesiapan finansial, termasuk Belum Siap Berinvestasi. |
| `learning_stage_code` jika tersedia | PB-14/aturan kurikulum | Menyesuaikan urutan berdasarkan tahap pemahaman yang memiliki sumber. |
| `learning_progress_summary` | PB-14 | Progres agregat, materi selesai, materi terakhir/berikutnya. |
| `level_2_quota_summary` | PB-12 | Sisa kuota dan reset time. |
| `subscription_summary` | PB-15/PB-20 | Paket, status, periode, dan entitlement. |
| `level_3_credit_summary` | Modul entitlement terkait | Menampilkan kredit yang tersedia bila disediakan. |
| `ffs_lab_quota_summary` | PB-21 | Menampilkan sisa sesi bila relevan dan tersedia. |
| `learning_path_template` dan item | Konfigurasi PB-08/PB-30 | Menyusun jalur edukasi. |
| `learning_unit_status` dan metadata | Kurikulum PB-11–PB-13 | Memastikan item yang ditampilkan tersedia. |

### 7.2. Output

1. Ringkasan profil: kategori risiko dan readiness status sebagai data terpisah.
2. Ringkasan progres: persentase/jumlah sesuai definisi PB-14, materi terakhir, dan next learning unit jika tersedia.
3. Ringkasan akses: Level 2 quota, subscription, kredit Level 3, dan FFS Lab quota jika sumbernya tersedia.
4. Personalized learning path: assignment ID, template/version, urutan learning unit, alasan edukatif, dan status item.
5. Status komponen: `AVAILABLE`, `NOT_YET_COMPLETED`, `NOT_AVAILABLE`, `STALE`, atau `ERROR` sesuai kontrak API yang ditetapkan.
6. Metadata waktu data dan pesan penjelas yang relevan.
7. CTA menuju fitur yang bertanggung jawab, misalnya melanjutkan asesmen atau membuka learning unit.

## 8. Ketergantungan dan Batas Antar-PB

| PB | Ketergantungan/kontrak PB-08 |
|---|---|
| PB-03 | Menyediakan identitas pengguna terautentikasi dan validasi sesi. |
| PB-05 | Menjadi sumber input asesmen; PB-08 tidak membaca/menampilkan jawaban mentah tanpa kebutuhan. |
| PB-06 | Menjadi sumber kategori risiko final. |
| PB-07 | Menjadi sumber readiness status dan referensi hasil profil final. |
| PB-09/PB-10 | Mengelola artikel/video; PB-08 hanya menautkan learning unit yang aktif. |
| PB-11/PB-12/PB-13 | Menyediakan kurikulum/learning unit dan aturan akses per level. |
| PB-12 | Menyediakan kuota Level 2 dan reset time. |
| PB-14 | Menjadi source of truth progres, kuis, assessment, dan posisi pembelajaran. |
| PB-15/PB-20 | Menyediakan paket dan subscription/entitlement. |
| PB-21 | Menyediakan kuota akses FFS Lab bila kartu tersebut ditampilkan. |
| PB-30 | Mengelola role/approval/audit dan kewenangan publikasi konfigurasi sesuai cakupan admin. |

**Batas penting:** PB-08 tidak boleh mengakses database modul lain secara langsung dari frontend. Integrasi dilakukan melalui service/API internal atau repository/domain contract yang disepakati; kepemilikan data tetap pada modul sumber.

## 9. Asumsi, Keputusan Tertunda, dan Risiko

### 9.1. Asumsi yang Digunakan

1. Pengguna yang berhasil registrasi memperoleh paket Free sebagai default sesuai PRD.
2. Dashboard dapat dibuka walaupun pengguna belum menyelesaikan risk profiling; dalam kondisi tersebut sistem menampilkan empty state dan jalur umum.
3. PB-07 menyajikan hasil readiness dan risk category dalam kontrak data terstruktur.
4. PB-14 menjadi sumber kebenaran progres; PB-08 hanya menampilkan ringkasan.
5. Kurikulum akan memiliki entitas learning unit kanonis yang menjadi penghubung antara item learning path, artikel, dan video.
6. Quota dan entitlement dihitung pada modul masing-masing dan diberikan ke PB-08 melalui API internal.
7. Assignment memakai template berversi agar personalisasi dapat ditelusuri.

### 9.2. Keputusan yang Wajib Ditetapkan Product Owner/Domain Reviewer

1. Definisi dan rumus agregasi progres yang tampil pada dashboard (misalnya berdasarkan learning unit wajib atau semua materi yang tersedia).
2. Apakah dashboard menampilkan progres per level, keseluruhan, atau keduanya.
3. Daftar template learning path awal untuk kombinasi readiness, risk category, dan learning stage.
4. Mekanisme penentuan `learning_stage_code` dan apakah tahap tersebut berasal dari assessment PB-14 atau ditetapkan secara kurikulum.
5. Urutan prioritas pencocokan template jika beberapa kondisi cocok sekaligus.
6. Kebijakan assignment ulang ketika profil berubah, learning stage berubah, template baru dipublikasikan, atau pengguna menyelesaikan jalur.
7. Jumlah item yang ditampilkan pada dashboard (misalnya seluruh jalur atau beberapa langkah berikutnya) dan apakah pengguna dapat melihat jalur lengkap.
8. Definisi “materi terakhir dipelajari” serta kapan unit dianggap started/completed; harus konsisten dengan PB-14.
9. Bentuk label dan visibilitas waktu reset/kuota untuk setiap paket.
10. Freshness/refresh interval dashboard, strategi cache, dan target performa setelah arsitektur ditetapkan.
11. Apakah ringkasan kredit Level 3 dan sesi FFS Lab ditampilkan pada dashboard awal atau ditambahkan ketika modul entitlement siap.
12. Apakah ada konten wajib sebelum pengguna dapat membuka fitur katalog; bila ada, gate hanya untuk materi pengantar yang relevan dan bukan untuk menyembunyikan informasi risiko/produk material.

### 9.3. Risiko

- Jika dashboard menghitung ulang kuota atau subscription, terjadi perbedaan dengan sumber entitlement.
- Jika data profil tidak tersedia tetapi dashboard tetap mengklaim personalisasi, pengguna menerima jalur yang tidak berdasar.
- Jika template lama berubah tanpa versioning, hasil personalisasi historis tidak dapat ditelusuri.
- Jika item learning path merujuk konten draft/archived, pengguna dapat diarahkan ke halaman yang tidak tersedia.
- Jika progress definition berbeda antara PB-08 dan PB-14, angka progres dapat menyesatkan.
- Jika readiness dicampur dengan risk category, status Belum Siap Berinvestasi dapat disalahartikan sebagai kategori profil risiko.
- Jika rekomendasi path dikemas sebagai saran produk, fitur dapat melewati batas edukasi OrcaPedia.

## 10. Traceability

| Sumber | Bagian yang diturunkan |
|---|---|
| PRD §1.5 | Batasan mutlak: edukasi, tidak ada nasihat personal/transaksi. |
| PRD §3.1–§3.2 | Segmen Beginner/Developing/Advanced dan pengguna Belum Siap Berinvestasi. |
| PRD §5.3 | Customer journey Personalized Education. |
| PRD §5.4–§5.5 | Level edukasi, kuota, benefit subscription, dan akses. |
| PRD §6.1 | Definisi PB-08 dalam Master Product Backlog. |
| PRD BR-05–BR-20 | Autentikasi, profil, personalisasi edukasi, akses, dan progres. |
| PRD BR-21–BR-27 | Paket subscription dan lifecycle. |
| Master Product Backlog | User Story dan keputusan database PB-08: Perlu. |
| PB-05–PB-07 | Kontrak profil, scoring, readiness, dan hasil profil. |

## 11. Catatan untuk Role Terkait

### Frontend Developer

- Buat dashboard dalam komponen modular: profile summary, learning progress, learning path, access quota, dan subscription.
- Gunakan loading, empty, stale, unavailable, dan error state per komponen; jangan memaksa seluruh dashboard gagal jika satu sumber tidak tersedia.
- Jangan menghitung kuota, progres, atau hak akses di browser.
- CTA learning unit harus menuju route materi resmi dan tetap melewati pemeriksaan entitlement.
- Pisahkan visual risk category dengan readiness status.

### Backend Developer

- Ambil `user_id` dari session/auth middleware.
- Implementasikan aggregator/orchestrator yang mengakses service sumber melalui kontrak terkontrol.
- Terapkan template matching berdasarkan ruleset published dan versi yang efektif.
- Pastikan assignment idempotent dan tidak membuat assignment aktif ganda.
- Jangan mengembalikan jawaban asesmen mentah, credential, token, atau data pembayaran sensitif.
- Sertakan metadata freshness dan partial errors pada response.

### Database Developer

- Tambahkan tabel template, template item, dan assignment sesuai DT-08.
- Gunakan foreign key ke `users` dan entitas learning unit kanonis.
- Jangan membuat tabel duplikat untuk progress, quota, subscription, dan assessment result.
- Jaga template published/versioned immutable; perubahan dibuat sebagai versi baru.

### QA / Tester

- Uji pengguna tanpa asesmen, dengan profil lengkap, readiness Belum Siap, dan hasil historis.
- Uji perbedaan kuota Free vs subscriber serta subscription expired.
- Uji data parsial, timeout salah satu service, assignment duplikat, template tidak cocok, dan unit tidak published.
- Pastikan dashboard tidak menampilkan rekomendasi beli/jual produk.

### Product Owner / Domain Reviewer / Compliance

- Menyetujui template jalur belajar dan aturan matching.
- Menentukan definisi progres serta kebijakan refresh assignment.
- Memastikan jalur untuk Belum Siap Berinvestasi mengutamakan edukasi kesiapan finansial.
- Memastikan semua personalisasi tetap edukatif dan tidak menjadi nasihat investasi personal.
