# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# ORCAPEDIA

**Nama Produk:** OrcaPedia  
**Tagline:** *Paham Reksa Dana Sebelum Melangkah.*  
**Dokumen:** Product Requirements Document (PRD)  
**Versi:** 1.0 — Draft Baseline Product  
**Tanggal:** 16 Desember 2026  
**Status:** Draft untuk review Product Owner dan tim proyek  
**Product Owner:** Belum ditetapkan  
**System Analyst:** Tim proyek OrcaPedia  
**Kategori Produk:** Platform edukasi reksa dana dan agregasi informasi/perbandingan produk Multi-APERD  

> **Catatan penggunaan dokumen:** PRD ini merupakan dokumen induk kebutuhan produk. User Story (US), User Flow (UF), dan dokumentasi kebutuhan data (DT) untuk PB-01 sampai PB-30 harus diturunkan dari PRD ini. Perubahan kebutuhan bisnis harus dicatat melalui revisi dokumen dan riwayat versi. PRD ini bukan pendapat hukum atau persetujuan regulator.

---

## DAFTAR ISI

1. Ringkasan Produk
2. Problem Statement
3. Persona dan Target Pengguna
4. Tujuan Produk dan Metrik Keberhasilan
5. Product Scope dan Customer Journey
6. Fitur dan Prioritas (Master Product Backlog 30 PB)
7. Aturan Bisnis (Business Rules)
8. Non-Functional Requirements
9. Asumsi, Dependensi, Risiko, dan Referensi Regulasi
10. Referensi Dokumen dan Pengendalian Perubahan

---

# 1. RINGKASAN PRODUK

## 1.1. Deskripsi Produk

OrcaPedia adalah platform digital yang berspesialisasi pada edukasi, pembelajaran analisis, dan agregasi informasi produk reksa dana di Indonesia. OrcaPedia membantu pengguna mengenali profil risiko dan kesiapan finansial, memahami jenis serta karakteristik reksa dana, mempelajari cara membaca dan menginterpretasikan Fund Fact Sheet (FFS), menggunakan simulasi edukatif, serta membandingkan informasi produk yang tersedia melalui beberapa Agen Penjual Efek Reksa Dana (APERD).

OrcaPedia memosisikan diri sebagai **lapisan edukasi dan pengambilan keputusan pra-transaksi (*pre-transaction decision layer*)**. Setelah memperoleh informasi yang dibutuhkan, pengguna dapat memilih APERD yang menyediakan produk pilihannya dan melanjutkan proses registrasi, KYC, serta transaksi di sistem APERD terkait.

Edukasi merupakan bisnis inti OrcaPedia. Agregasi dan referral merupakan layanan pendukung yang melengkapi perjalanan pengguna dan dapat menjadi sumber pendapatan lain setelah persyaratan perizinan serta kerja sama dipenuhi. Netralitas perbandingan lintas-APERD menjadi salah satu diferensiasi strategis OrcaPedia karena pengguna dapat mengevaluasi informasi produk pada beberapa saluran distribusi, bukan hanya di satu platform penjual.

## 1.2. Identitas dan Positioning

- **Nama merek:** OrcaPedia.
- **Tagline:** "Paham Reksa Dana Sebelum Melangkah."
- **Positioning:** Platform edukasi, analisis pembelajaran, dan agregasi informasi produk reksa dana.
- **Spesialisasi:** Reksa Dana Pasar Uang (RDPU), Reksa Dana Pendapatan Tetap (RDPT), Reksa Dana Campuran, dan Reksa Dana Saham.
- **Target utama:** Masyarakat dan investor ritel yang ingin memahami reksa dana dari tingkat dasar hingga tingkat lanjutan.
- **Model utama:** Education-led B2C platform dengan subscription; dilengkapi peluang B2B education partnership dan agregasi Multi-APERD.

## 1.3. Proposisi Nilai (Value Proposition)

OrcaPedia menyediakan pembelajaran reksa dana berbahasa sederhana dan bertingkat, materi teks dan video, pembelajaran khusus Fund Fact Sheet, alat simulasi dan analisis edukatif, serta informasi perbandingan produk lintas APERD. Tujuannya adalah membantu pengguna memahami karakteristik, risiko, biaya, dan informasi produk sebelum menentukan langkah berikutnya.

Nilai utama yang ditawarkan:

1. **Specialized Mutual Fund Education:** Fokus mendalam pada reksa dana, bukan edukasi keuangan umum.
2. **Fund Fact Sheet Literacy:** Mengajarkan pengguna membaca, memahami, dan menginterpretasikan informasi dalam FFS.
3. **Tiered Learning:** Materi Foundation, Intermediate, dan Advanced dengan skema akses yang berbeda.
4. **Interactive Learning & Analysis:** Video, artikel, kuis, FFS Lab, DCA Simulator, dan fitur Sonar.
5. **Multi-APERD Information:** Menampilkan APERD yang benar-benar menyediakan produk tertentu dan memungkinkan perbandingan informasi.
6. **Independent Pre-Transaction Experience:** OrcaPedia tidak menerima atau menyimpan dana investasi dan tidak menjalankan transaksi reksa dana.

## 1.4. Model Bisnis

OrcaPedia menggunakan model **Education-Led Mutual Fund Platform with Multi-APERD Aggregation**. Model bisnis mempunyai dua mesin produk utama:

### A. Core Business — Mutual Fund Education & Learning

OrcaPedia menyediakan materi edukasi dan pembelajaran analisis reksa dana melalui artikel, video, kuis, learning path, studi kasus, dan fasilitas premium. Edukasi menjadi sumber utama akuisisi, engagement, diferensiasi, serta monetisasi langsung melalui subscription dan pembelian konten satuan.

### B. Supporting Business — Mutual Fund Aggregation & Referral

OrcaPedia mengumpulkan, mengelola, memfilter, dan membandingkan informasi produk reksa dana dari berbagai Manajer Investasi dan APERD. Pengguna dapat mengetahui APERD yang menyediakan produk tertentu, membandingkan informasi relevan, kemudian melanjutkan ke APERD melalui mekanisme handoff/referral yang sah dan disepakati.

### C. Revenue Streams

| Revenue Stream | Sumber pendapatan | Karakteristik |
|---|---|---|
| B2C Subscription | Paket Basic, Plus, dan Premium | Pendapatan berulang bulanan; akses konten dan fasilitas mengikuti paket aktif. |
| One-Time Content Purchase | Pembelian satuan materi Level 3 | Pendapatan per transaksi; konten yang sudah dibeli disimpan di My Library sesuai kebijakan akses. |
| B2B Education Partnership | Program literasi, workshop, webinar, lisensi/penyediaan konten, dan sponsorship edukasi | Project-based atau contract-based; sponsor wajib diberi label dan tidak memengaruhi peringkat produk. |
| Referral / Aggregation Fee | CPA atau skema fee referral berdasarkan kerja sama dengan APERD/mitra | Transaction-related; hanya dijalankan setelah jalur izin, perjanjian, dan mekanisme tracking terpenuhi. |

**Catatan:** Trailing fee atau skema komisi lain belum ditetapkan sebagai sumber pendapatan final. Skema komersial harus ditinjau dari sisi perjanjian dan regulasi sebelum diterapkan. Trailing fee pernah tercantum sebagai alternatif dalam blueprint awal; statusnya tetap sebagai opsi yang belum disepakati dan hanya dapat dipertimbangkan setelah validasi legal, kontrak, serta pengungkapan konflik kepentingan.

## 1.5. Prinsip dan Batasan Mutlak Produk

1. OrcaPedia bukan Manajer Investasi (MI) dan bukan APERD.
2. OrcaPedia tidak menjual unit penyertaan reksa dana atas nama sendiri.
3. OrcaPedia tidak menerima, menampung, menguasai, atau menyimpan dana investasi pengguna.
4. OrcaPedia tidak membuka Rekening Dana Nasabah (RDN) dan tidak memproses subscription/redemption reksa dana.
5. OrcaPedia tidak menerima kuasa untuk melakukan transaksi investasi atas nama pengguna.
6. Seluruh proses KYC, pemeriksaan pemodal, pembayaran pembelian reksa dana, penyelesaian transaksi, dan konfirmasi kepemilikan dilakukan oleh APERD/penyelenggara terkait.
7. Edukasi, simulasi, filter, dan analisis harus disajikan sebagai informasi edukatif; tidak boleh menjanjikan hasil investasi atau berubah menjadi nasihat pembelian/penjualan personal tanpa pemenuhan persyaratan perizinan yang relevan.
8. Fokus produk hanya pada reksa dana: RDPU, RDPT, RD Campuran, dan RD Saham.
9. OrcaPedia tidak menggunakan integrasi payroll, pemotongan gaji, atau model penahanan dana karyawan.
10. Pendapatan referral atau sponsorship tidak boleh memengaruhi objektivitas informasi, kriteria perbandingan, atau urutan produk.

## 1.6. Gambaran Ekosistem dan Aktor

| Aktor | Peran dalam ekosistem |
|---|---|
| Visitor | Mengunjungi landing page dan melihat informasi publik OrcaPedia. |
| Registered User | Membuat akun, mengisi profil risiko, belajar, melihat katalog, serta mengelola akun. |
| Free User | Mengakses seluruh Level 1 dan kuota gratis Level 2 sesuai aturan. |
| Basic Subscriber | Memperoleh Level 2 tanpa batas kuota selama subscription aktif. |
| Plus Subscriber | Memperoleh hak Basic, kredit Level 3 bulanan, dan kuota FFS Lab terbatas. |
| Premium Subscriber | Memperoleh akses penuh Level 1–3 dan fasilitas premium yang termasuk paket. |
| Administrator | Mengelola konfigurasi dan data operasional sesuai kewenangan. |
| Content Manager | Mengelola artikel, video, kurikulum, kuis, dan konten edukasi. |
| Institusi/Mitra B2B | Bekerja sama untuk program literasi atau edukasi reksa dana. |
| APERD Mitra | Menyediakan produk dan/atau menjadi tujuan handoff/referral berdasarkan kerja sama. |
| Manajer Investasi | Sumber informasi produk reksa dana dan dokumen resmi produk melalui kanal yang sah. |
| Payment Gateway | Memproses pembayaran subscription/konten dan mengirimkan status transaksi. |
| OJK | Regulator/pengawas sesuai ruang lingkup kewenangannya, bukan aktor transaksi di dalam aplikasi. |

---

# 2. PROBLEM STATEMENT

## 2.1. Permasalahan yang Ingin Diselesaikan

OrcaPedia dikembangkan untuk menjawab beberapa masalah yang menjadi hipotesis produk dan perlu divalidasi melalui discovery, wawancara pengguna, serta pengujian:

1. **Kesenjangan pemahaman reksa dana:** Pengguna pemula dapat mengenal istilah reksa dana, tetapi belum tentu memahami mekanisme, karakteristik, jenis, dan risiko masing-masing produk.
2. **Kesulitan membaca Fund Fact Sheet:** Komponen FFS seperti NAB, AUM, Expense Ratio, Top Holdings, Asset Allocation, benchmark, dan kinerja historis dapat sulit dipahami tanpa penjelasan yang terstruktur.
3. **Edukasi tidak selalu disesuaikan dengan kebutuhan pengguna:** Pengguna dengan profil risiko dan pengalaman berbeda membutuhkan jalur pembelajaran yang berbeda.
4. **Informasi produk tersebar:** Informasi produk dan ketersediaan di masing-masing APERD dapat berbeda sehingga pengguna perlu memeriksa beberapa platform.
5. **Perbedaan ketersediaan produk antar-APERD:** Tidak semua APERD menyediakan produk dari setiap Manajer Investasi. Pengguna membutuhkan pemetaan produk ke APERD yang benar-benar menyediakannya.
6. **Evaluasi produk terlalu berfokus pada return:** Pengguna dapat mengabaikan risiko, biaya, komposisi portofolio, benchmark, dan konsistensi kinerja apabila hanya melihat imbal hasil historis.
7. **Keputusan emosional saat pasar bergejolak:** Pengguna dapat membutuhkan materi edukasi dan simulasi untuk memahami dampak fluktuasi pasar sebelum mengambil keputusan.
8. **Kebutuhan monetisasi edukasi yang berkelanjutan:** Platform membutuhkan produk edukasi yang memiliki nilai berbayar, tidak hanya mengandalkan referral transaksi.

## 2.2. Pernyataan Masalah Utama

Pengguna yang ingin mempelajari dan mengevaluasi reksa dana membutuhkan platform khusus yang menjelaskan konsep serta risiko dengan bahasa sederhana, mengajarkan pembacaan FFS secara bertahap, menyediakan simulasi edukatif, dan membantu membandingkan informasi produk lintas APERD. Tanpa alur tersebut, pengguna berpotensi mengambil keputusan dengan pemahaman yang terbatas atau harus mengumpulkan informasi dari berbagai sumber secara terpisah.

## 2.3. Solusi yang Ditawarkan

OrcaPedia menyediakan satu ekosistem yang menghubungkan:

- Penilaian profil risiko dan kesiapan finansial untuk personalisasi pembelajaran.
- Education Center dengan materi berbentuk artikel dan video.
- Learning Path Level 1, Level 2, dan Level 3.
- Subscription dan pembelian konten satuan.
- Orca FFS Lab untuk pembelajaran/analisis interaktif.
- DCA Simulator dan Sonar untuk pembelajaran skenario pasar.
- Katalog produk reksa dana dan filter berdasarkan karakteristik/profil pengguna.
- Pemetaan ketersediaan produk pada APERD.
- Perbandingan Multi-APERD dan handoff/referral ke APERD.

---

# 3. PERSONA DAN TARGET PENGGUNA

## 3.1. Target Pasar

### A. B2C — Pengguna Individu

Target utama OrcaPedia adalah masyarakat dan investor ritel di Indonesia yang ingin mempelajari reksa dana. Segmen dipetakan berdasarkan tingkat pengetahuan dan kebutuhan pembelajaran, bukan semata-mata usia atau pekerjaan.

1. **Beginner / New Learner:** Belum memahami reksa dana atau baru mulai mengenalnya.
2. **Developing Learner:** Sudah mengenal jenis reksa dana dan ingin belajar membaca FFS serta mengevaluasi informasi produk.
3. **Self-Directed / Advanced Learner:** Ingin memperdalam analisis kinerja, risiko, portofolio, dan kondisi pasar.

### B. B2B — Institusi dan Organisasi

Perusahaan, universitas, komunitas, atau institusi yang membutuhkan program edukasi dan literasi reksa dana bagi anggota/karyawannya. Kerja sama B2B berupa edukasi, workshop, webinar, lisensi/penyediaan materi, atau sponsorship yang transparan; bukan payroll, pemotongan gaji, atau pengelolaan dana karyawan.

### C. Segmen Pengguna Belum Siap Berinvestasi

Pengguna yang hasil penilaian kesiapan finansialnya menunjukkan belum siap tetap menjadi target edukasi OrcaPedia. Sistem mengarahkan mereka pada jalur pembelajaran mengenai kesiapan finansial, dana darurat, pengelolaan kewajiban, dan pemahaman risiko. Blueprint awal pernah mengusulkan pendekatan inkubasi 70/30 serta micro-stepping menuju produk pasar uang dengan nominal rendah; persentase 70/30 dan contoh nominal tidak ditetapkan sebagai target produk atau rekomendasi otomatis dalam PRD ini dan harus divalidasi lebih lanjut. Pengguna tidak boleh otomatis didorong membeli produk hanya karena belum siap secara finansial.

## 3.2. Persona Utama

| Persona | Kebutuhan | Fitur yang paling relevan |
|---|---|---|
| Pengunjung (Visitor) | Memahami manfaat OrcaPedia sebelum membuat akun. | PB-01 |
| Pengguna Pemula | Mengenali profil risiko, kesiapan finansial, dan dasar reksa dana. | PB-02–14, PB-24–26 |
| Pengguna Free | Belajar Level 1 tanpa batas dan mencoba Level 2 dengan kuota. | PB-08–14 |
| Pelanggan Basic | Mengakses seluruh Level 2 tanpa menunggu reset. | PB-12, PB-15, PB-20 |
| Pelanggan Plus | Belajar Level 2 tanpa batas, memakai kredit konten Level 3, dan menggunakan FFS Lab terbatas. | PB-13, PB-15, PB-20–23 |
| Pelanggan Premium | Mengakses seluruh materi lanjutan dan FFS Lab secara penuh. | PB-13, PB-15–23 |
| Pengguna yang Membandingkan Produk | Memeriksa detail produk dan APERD yang menyediakannya. | PB-24–29 |
| Administrator | Mengelola data, akses, konfigurasi, dan kontrol operasional. | PB-30 dan fitur administrasi terkait |
| Content Manager | Mengelola artikel, video, kurikulum, dan assessment. | PB-09, PB-10, PB-14, PB-30 |
| Institusi/Mitra B2B | Mengadakan program literasi atau edukasi reksa dana. | PB-30 |

## 3.3. Aktor Eksternal dan Batas Tanggung Jawab

- APERD bertanggung jawab atas proses registrasi investor, KYC, verifikasi, pembukaan fasilitas investasi yang diperlukan, dan transaksi reksa dana.
- Manajer Investasi merupakan sumber informasi produk dan dokumen yang diterbitkan secara resmi.
- Payment gateway bertanggung jawab memproses pembayaran layanan OrcaPedia berdasarkan kontrak dan integrasi yang disepakati.
- Data yang berasal dari pihak eksternal harus memiliki sumber, waktu pembaruan, dan dasar penggunaan yang dapat ditelusuri.

---

# 4. TUJUAN PRODUK DAN METRIK KEBERHASILAN

## 4.1. Tujuan Produk

1. Menjadi platform edukasi digital yang berfokus pada produk reksa dana.
2. Membantu pengguna memahami karakteristik, risiko, mekanisme, dan jenis reksa dana.
3. Meningkatkan kemampuan pengguna membaca dan menginterpretasikan Fund Fact Sheet.
4. Menyediakan pembelajaran yang menyesuaikan profil risiko dan tingkat pemahaman pengguna.
5. Menciptakan alasan penggunaan berulang melalui konten yang diperbarui, simulasi, dan insight edukatif.
6. Membangun pendapatan langsung dari subscription dan pembelian konten edukasi.
7. Menyediakan informasi produk serta perbandingan Multi-APERD secara transparan.
8. Menyediakan proses handoff yang jelas menuju APERD tanpa mengambil alih transaksi.
9. Menjaga operasional, data pengguna, dan aktivitas komersial sesuai ketentuan yang berlaku.

## 4.2. Metrik Produk dan Bisnis

Target angka komersial final belum ditetapkan. Pada tahap awal, OrcaPedia harus menyiapkan pengukuran berikut dan menetapkan target kuantitatif setelah baseline pengguna/pengujian diperoleh.

| Area | Metrik | Definisi/pengukuran |
|---|---|---|
| Acquisition | Visitor-to-registration rate | Persentase visitor yang berhasil membuat akun. |
| Onboarding | Risk profiling completion rate | Persentase pengguna terdaftar yang menyelesaikan asesmen. |
| Education | Learning start/completion rate | Persentase materi yang dibuka dan diselesaikan. |
| Education | Video completion rate | Persentase video yang ditonton sampai ambang selesai yang ditentukan. |
| Education | Level 2 quota utilization | Jumlah pengguna yang memakai kuota gratis dan tingkat penggunaan ulang setelah reset. |
| Education | Assessment completion/pass rate | Persentase penyelesaian dan kelulusan kuis. |
| Subscription | Free-to-paid conversion | Persentase pengguna Free yang membeli paket atau konten. |
| Subscription | Active subscription | Jumlah subscription aktif berdasarkan paket. |
| Subscription | Renewal rate | Persentase pengguna yang memperpanjang paket secara manual. |
| Content purchase | One-time purchase conversion | Persentase preview Level 3 yang berlanjut ke pembelian satuan. |
| Payment | Payment success rate | Jumlah transaksi berhasil dibanding transaksi yang dibuat. |
| Payment | Unauthorized activation | Target harus nol; tidak boleh ada akses berbayar aktif tanpa verifikasi sukses. |
| FFS Lab | Lab session usage | Jumlah sesi FFS Lab yang digunakan per paket/periode. |
| Aggregation | Product-data completeness | Persentase produk yang memiliki sumber, tanggal pembaruan, dan informasi wajib. |
| Aggregation | APERD availability verification | Persentase pemetaan produk-APERD yang memiliki status terverifikasi dan tanggal pembaruan. |
| Referral | Referral click-through/conversion | Klik handoff dan hasil konversi apabila mitra memberikan data tracking. |
| Compliance | Consent traceability | Persentase pemrosesan data yang memiliki dasar dan catatan persetujuan/notice yang relevan. |
| Quality | Critical journey pass rate | Persentase skenario kritis yang lulus pengujian end-to-end. |

## 4.3. Kriteria Keberhasilan Minimum MVP

1. Pengguna dapat menyelesaikan registrasi, login, asesmen profil risiko, dan melihat hasilnya tanpa dead-end.
2. Pengguna dapat mengakses seluruh materi Level 1 tanpa batasan pembayaran maupun kuota.
3. Kuota Level 2 berjalan konsisten: tiga unit materi gratis dalam satu periode lima jam dan dapat digunakan kembali setelah reset.
4. Hak akses Level 2 dan Level 3 mengikuti paket atau pembelian konten yang valid.
5. Paket subscription dan pembelian konten menampilkan harga, masa akses, dan hak akses sebelum checkout.
6. Akses berbayar tidak diaktifkan sebelum pembayaran terverifikasi berhasil pada lingkungan produksi.
7. Katalog hanya menampilkan data produk yang memiliki sumber dan tanggal pembaruan; data demo harus diberi label simulasi.
8. Perbandingan APERD hanya menampilkan ketersediaan yang telah diverifikasi atau status yang jelas apabila belum terverifikasi.
9. Pengguna dapat menyelesaikan seluruh alur referral/handoff tanpa Orca menerima atau memproses dana pembelian reksa dana.
10. Tidak terdapat cacat kritis pada alur utama dan semua skenario penting memiliki bukti pengujian.

---

# 5. PRODUCT SCOPE DAN CUSTOMER JOURNEY

## 5.1. Cakupan Produk (In Scope)

Cakupan OrcaPedia dibangun melalui 30 Product Backlog. Implementasi dapat dilakukan bertahap, tetapi seluruh kebutuhan bisnis utama tetap tercatat dalam Master Product Backlog.

### A. User Management & Risk Profiling

- Landing page dan navigasi.
- Registrasi, login, logout, session management, dan pengelolaan akun.
- Kuesioner risk profiling.
- Scoring dan klasifikasi Konservatif, Moderat, dan Agresif.
- Financial readiness dengan status terpisah, termasuk Belum Siap Berinvestasi.
- Hasil profil risiko dan ilustrasi alokasi aset yang bersifat edukatif.
- Dashboard dan personalized learning path.

### B. Education Center & Learning Management

- Materi edukasi artikel dan video.
- Learning path berdasarkan profil risiko.
- Level 1 Foundation, Level 2 Intermediate, dan Level 3 Advanced.
- Kuis, assessment, progres, dan riwayat pembelajaran.
- Pembatasan kuota Level 2.
- Preview dan pembelian satuan materi Level 3.

### C. Subscription & Payment

- Paket Free, Basic, Plus, dan Premium.
- Checkout, order summary, dan riwayat transaksi.
- QRIS, Virtual Account, dan e-wallet sesuai dukungan payment gateway.
- Payment verification dan subscription activation.
- Pengelolaan masa berlaku, renewal manual, expiration, dan hak akses.

### D. Orca FFS Lab, Analysis & Simulation

- FFS Explorer dan interactive breakdown.
- Penjelasan komponen FFS.
- Analisis kinerja dan risiko.
- Perbandingan FFS dan historical tracking.
- DCA Simulator.
- Sonar Behavioral Guard.
- Sonar Market Pulse.
- Advanced simulation sesuai hak akses.

### E. Mutual Fund Aggregation & Referral

- Katalog RDPU, RDPT, RD Campuran, dan RD Saham.
- Detail produk dan dokumen FFS.
- Filter berdasarkan profil risiko dan karakteristik produk.
- Pemetaan produk ke MI dan APERD.
- Status ketersediaan produk per APERD.
- Perbandingan Multi-APERD.
- Referral code/URL/deep link dan handoff.

### F. Administration, Partnership & Compliance

- Admin dashboard dan pengelolaan master data.
- Pengelolaan konten edukasi, paket, pengguna, produk, MI, dan APERD.
- Pengelolaan program B2B Education Partnership.
- Consent, disclaimer, kontrol akses, audit log, dan monitoring sistem.

## 5.2. Di Luar Cakupan Produk (Out of Scope)

Fitur dan aktivitas berikut tidak menjadi bagian dari layanan OrcaPedia:

1. Penjualan unit penyertaan reksa dana atas nama OrcaPedia.
2. Pengelolaan dana atau portofolio investasi pengguna.
3. Penerimaan, penitipan, atau penguasaan dana investasi pengguna.
4. Pembukaan RDN atau rekening investasi atas nama pengguna.
5. Pemrosesan subscription/redemption reksa dana di sistem OrcaPedia.
6. Eksekusi instruksi pembelian atau penjualan reksa dana.
7. Pelaksanaan KYC/SID atau proses pembukaan rekening investasi yang menjadi tanggung jawab APERD.
8. Integrasi payroll, pemotongan gaji, dan HRIS perusahaan.
9. Jaminan keuntungan, klaim return pasti, atau kepastian kinerja masa depan.
10. Nasihat investasi personal atau instruksi membeli/menjual efek tanpa pemenuhan persyaratan dan perizinan yang relevan.
11. Produk investasi selain reksa dana pada ruang lingkup produk awal.
12. Aplikasi native iOS/Android apabila belum menjadi keputusan scope; pengalaman awal ditujukan untuk web responsif.

## 5.3. Customer Journey End-to-End

| Tahap | Proses pengguna | Respons/kapabilitas OrcaPedia |
|---|---|---|
| 1. Discover | Pengguna membuka landing page. | Menjelaskan identitas, fokus reksa dana, layanan, model edukasi, dan cara kerja OrcaPedia. |
| 2. Register/Login | Pengguna mendaftar atau masuk ke akun. | Memvalidasi akun dan membuat sesi pengguna. |
| 3. Risk Profiling | Pengguna mengisi kuesioner. | Menghitung hasil profil risiko dan kesiapan finansial berdasarkan aturan yang ditetapkan. |
| 4. Profile Result | Pengguna melihat hasil asesmen. | Menampilkan karakteristik profil, status kesiapan, dan ilustrasi edukatif. |
| 5. Personalized Education | Pengguna memulai Level 1 dan jalur edukasi sesuai profil. | Menampilkan materi dasar secara gratis tanpa batas. |
| 6. Intermediate Learning | Pengguna membaca/menonton Level 2. | Memberikan tiga unit materi gratis setiap lima jam; subscription memberikan akses tanpa batas. |
| 7. Subscription/Content Purchase | Pengguna memilih paket atau membeli materi Level 3 satuan. | Menampilkan paket, benefit, harga, order summary, dan checkout. |
| 8. Payment | Pengguna memilih metode pembayaran. | Menampilkan metode yang aktif, instruksi pembayaran, dan status verifikasi. |
| 9. Advanced Learning/FFS Lab | Pengguna mengakses konten Level 3 dan tools sesuai hak akses. | Memeriksa subscription, kredit, dan kuota sesi FFS Lab. |
| 10. Product Catalogue | Pengguna melihat produk reksa dana. | Menampilkan katalog dan filter berdasarkan karakteristik/profil pengguna. |
| 11. Product Detail | Pengguna membuka produk tertentu. | Menampilkan informasi produk, sumber, tanggal pembaruan, dan FFS. |
| 12. APERD Availability | Pengguna melihat APERD yang menyediakan produk tersebut. | Menampilkan daftar APERD dan status ketersediaan per produk. |
| 13. Comparison | Pengguna membandingkan APERD. | Menampilkan minimum pembelian, biaya, metode pembayaran, dan informasi relevan. |
| 14. Referral/Handoff | Pengguna memilih APERD dan menyetujui penerusan data bila diperlukan. | Mengarahkan pengguna melalui referral URL/deep link yang valid. |
| 15. External Transaction | Pengguna melanjutkan registrasi, KYC, dan transaksi. | Proses sepenuhnya berlangsung di sistem APERD. |

**Catatan akses katalog:** Pengguna dapat mengakses informasi dasar produk dan risiko tanpa membeli subscription. Apabila completion gate dari modul Level 1 dan kuis diterapkan, gate hanya digunakan untuk memastikan pengguna memperoleh materi pengantar yang memadai; informasi material tentang produk, risiko, biaya, serta disclaimer tidak boleh disembunyikan dari pengguna.

## 5.4. Model Education Access

### A. Level 1 — Foundation (100% Free)

Seluruh materi Level 1 tersedia secara gratis dan unlimited bagi semua pengguna. Tidak ada batas jumlah artikel, video, pengulangan, atau waktu akses.

Materi sekurang-kurangnya mencakup:

- Pengertian dan tujuan reksa dana.
- Mekanisme kerja reksa dana.
- Ekosistem reksa dana: Manajer Investasi, Bank Kustodian, APERD, dan pihak terkait.
- Jenis reksa dana: RDPU, RDPT, RD Campuran, dan RD Saham.
- Karakteristik, potensi risiko, likuiditas, dan horizon investasi.
- Pengertian NAB, NAB per unit, unit penyertaan, AUM, dan return.
- Pengenalan Fund Fact Sheet dan komponen utamanya.
- Karakteristik profil risiko Konservatif, Moderat, dan Agresif.
- Edukasi dasar alokasi aset berdasarkan profil risiko.
- Penjelasan kesiapan finansial dan status Belum Siap Berinvestasi.

### B. Level 2 — Intermediate (Freemium)

- Pengguna Free memperoleh tiga unit materi Level 2 dalam setiap periode akses lima jam.
- Setelah kuota tiga unit habis, sistem menampilkan countdown sampai kuota dapat digunakan kembali.
- Periode reset lima jam dimulai setelah unit materi gratis ketiga pada periode tersebut tercatat digunakan.
- Satu unit materi dapat terdiri atas artikel dan video yang merupakan satu topik pembelajaran terintegrasi, apabila dikonfigurasi sebagai satu learning unit.
- Apabila artikel dan video dibuat sebagai konten terpisah, setiap konten dihitung sebagai unit tersendiri kecuali ditetapkan lain dalam konfigurasi kurikulum.
- Pelanggan Basic, Plus, dan Premium memperoleh akses Level 2 tanpa batas kuota selama subscription aktif.

Materi Level 2 sekurang-kurangnya mencakup:

- Cara membaca dan menginterpretasikan Fund Fact Sheet.
- NAB, AUM, Expense Ratio, Top Holdings, Asset Allocation, dan benchmark.
- Analisis kinerja historis berdasarkan periode.
- Memahami biaya dan indikator risiko produk.
- Membandingkan produk dalam kategori yang sama.
- Studi kasus pemilihan dan evaluasi produk secara edukatif.

### C. Level 3 — Advanced (Paid)

- Seluruh materi Level 3 berstatus berbayar.
- Pengguna dapat melihat preview sebelum membeli.
- Pengguna dapat membeli artikel/video secara satuan dengan harga awal yang direncanakan sebesar Rp5.000 per unit konten.
- Konten satuan yang berhasil dibeli disimpan di My Library dan dapat diakses kembali sesuai kebijakan produk.
- Paket Premium memberikan akses penuh terhadap seluruh materi Level 3 selama subscription aktif.
- Paket Plus memperoleh tiga kredit materi Level 3 per periode bulanan.
- Kredit Plus yang tidak digunakan tidak diakumulasikan ke periode berikutnya.

Materi Level 3 sekurang-kurangnya mencakup:

- Advanced Fund Fact Sheet Analysis.
- Analisis volatilitas, drawdown, dan risk-adjusted return.
- Evaluasi konsentrasi dan eksposur portofolio.
- Analisis kinerja terhadap benchmark.
- Analisis perubahan komposisi portofolio.
- Analisis dampak kondisi makroekonomi terhadap karakteristik/kinerja reksa dana.
- Advanced Mutual Fund Case Study.
- Advanced Simulation dan pembelajaran skenario pasar.

## 5.5. Subscription Packages

Harga berikut merupakan rancangan harga awal per bulan dan dapat disesuaikan melalui keputusan bisnis. Perubahan harga tidak boleh mengubah hak paket yang telah dibeli secara retroaktif tanpa dasar ketentuan yang jelas.

| Fasilitas | Free | Basic | Plus | Premium |
|---|---:|---:|---:|---:|
| Harga per bulan | Rp0 | Rp5.000 | Rp15.000 | Rp30.000 |
| Level 1 | Full unlimited | Full unlimited | Full unlimited | Full unlimited |
| Level 2 | 3 unit/5 jam | Unlimited | Unlimited | Unlimited |
| Level 3 | Preview | Pembelian satuan | 3 kredit/bulan | Full access |
| Kuis & progress | Fitur dasar | Level 1–2 | Level 1–3 sesuai hak akses | Full |
| Orca FFS Lab | Tidak ada | Tidak ada | Maksimal 3 sesi/bulan | Full access |
| Advanced Simulation | Tidak ada | Tidak ada | Terbatas | Full access |
| Sonar Premium Insight | Tidak ada | Tidak ada | Tidak ada | Full access |

### Aturan paket tambahan

1. Paket Free menjadi paket default akun baru.
2. Subscription berbayar menggunakan masa akses satu bulan sebagai rancangan awal.
3. Perpanjangan awal dilakukan secara manual oleh pengguna; auto-renewal tidak aktif tanpa persetujuan eksplisit.
4. Plus memperoleh tiga kredit materi Level 3 per periode subscription; kredit tidak rollover.
5. Plus memperoleh maksimal tiga sesi FFS Lab per periode subscription.
6. Premium memperoleh akses penuh Level 3 dan FFS Lab selama subscription aktif.
7. Ketika subscription berakhir, akses berbasis paket berbayar dikunci kembali. Konten Level 3 yang dibeli secara satuan tetap berada di My Library sesuai ketentuan pembelian.
8. Upgrade/downgrade, perubahan masa berlaku, refund, dan pembatalan harus mengikuti aturan yang ditetapkan pada checkout serta kebijakan layanan.
9. Pengguna harus memperoleh informasi benefit, harga, durasi, dan ketentuan paket sebelum melakukan pembayaran.

### Prinsip penyajian konten

Materi dirancang dalam format *bite-sized learning* yang disarankan berdurasi sekitar 3–5 menit per unit sebagai pedoman awal, bukan batas wajib. Topik dapat tersedia sebagai artikel, video, infografik, atau kombinasi format. Artikel dan video dari satu topik dapat dikelompokkan sebagai satu learning unit jika konfigurasi kurikulum menyatakannya demikian.

## 5.6. Orca FFS Lab

Orca FFS Lab merupakan ruang pembelajaran dan analisis interaktif untuk membantu pengguna memahami informasi dalam Fund Fact Sheet. FFS Lab menjadi fasilitas subscription, bukan fasilitas interaktif gratis.

### Kapabilitas FFS Lab

- **FFS Explorer:** membuka dan mengeksplorasi dokumen/representasi FFS.
- **Interactive Breakdown:** memilih komponen FFS dan melihat penjelasannya.
- **Portfolio Composition:** mempelajari distribusi aset dan konsentrasi portofolio.
- **Performance Analyzer:** memahami kinerja historis pada periode yang tersedia.
- **Risk Indicator:** mempelajari volatilitas, drawdown, dan indikator risiko.
- **FFS Comparison:** membandingkan informasi FFS beberapa produk.
- **Historical FFS Tracking:** mengamati perubahan informasi antarperiode berdasarkan data yang tersedia.
- **Learning Assessment:** menguji pemahaman pengguna setelah analisis.
- **Sonar Market Pulse:** konten berkala/mingguan atau saat terjadi gejolak pasar yang menjelaskan dampak berita makroekonomi, seperti perubahan suku bunga, terhadap karakteristik dan risiko reksa dana, khususnya reksa dana pendapatan tetap.
- **Monthly DCA & FFS Radar:** rangkuman edukatif perubahan FFS bulanan dan informasi biaya/promo APERD yang telah diverifikasi sebelum pengguna meninjau rencana investasi berkala.
- **Horizon Calibration:** pengingat edukatif berkala, misalnya per semester, agar pengguna meninjau kembali jangka waktu tujuan finansial dan pemahaman risikonya. Fitur ini tidak memberikan instruksi transaksi personal.
- **Monthly FFS & DCA Radar:** rangkuman edukatif perubahan penting FFS bulanan dan informasi biaya/promo APERD yang telah diverifikasi, tanpa memengaruhi ranking produk.
- **Horizon Calibration:** pengingat edukatif untuk meninjau kembali horizon tujuan dan pemahaman risiko ketika target finansial semakin dekat; bukan instruksi transaksi.

### Hak akses FFS Lab

- Free: tidak memperoleh tools interaktif; tetap dapat mempelajari pengenalan FFS melalui materi Level 1.
- Basic: tidak memperoleh tools interaktif; tetap memperoleh materi FFS sesuai Level 1–2.
- Plus: maksimal tiga sesi analisis per periode subscription.
- Premium: full access selama subscription aktif, dengan batas penggunaan wajar dan perlindungan kapasitas sistem.

Definisi satu sesi analisis, misalnya pemilihan satu produk FFS untuk satu sesi kerja, harus dijelaskan pada UF/US dan dikonfigurasi secara konsisten. Penggunaan sesi harus dicatat agar pengguna dapat melihat sisa kuota.

## 5.7. Product Catalogue & Multi-APERD

### Informasi minimum katalog dan detail produk

- Nama produk reksa dana.
- Jenis/kategori produk: RDPU, RDPT, RD Campuran, atau RD Saham.
- Nama Manajer Investasi.
- Nama Bank Kustodian apabila tersedia pada dokumen sumber.
- Profil/tingkat risiko berdasarkan sumber yang dapat dipertanggungjawabkan.
- NAB dan NAB per unit sesuai tanggal data.
- AUM sesuai tanggal data.
- Kinerja historis dengan periode yang jelas.
- Expense Ratio, Asset Allocation, Top Holdings, benchmark, dan informasi FFS yang tersedia.
- Minimum pembelian dan ketentuan pembelian di tiap APERD apabila tersedia.
- Sumber data dan waktu terakhir diperbarui.

### Pemetaan produk dan APERD

- Satu produk dapat tersedia melalui beberapa APERD.
- Tidak semua APERD diasumsikan menyediakan seluruh produk.
- Availability harus dikelola per relasi produk-APERD.
- Status yang disarankan: Available, Not Available, Pending Verification, dan Outdated/Needs Update.
- Data yang belum terverifikasi tidak boleh ditampilkan sebagai Available.
- Setiap status availability harus memiliki sumber dan waktu verifikasi.
- Pengguna dapat melihat APERD yang menyediakan produk tertentu dan membandingkan informasi yang relevan.

### Prinsip perbandingan

- Metodologi filter/urutan harus dijelaskan secara transparan.
- Kriteria dapat mencakup kesesuaian kategori, karakteristik risiko, minimum pembelian, biaya, kelengkapan informasi, dan faktor relevan lainnya.
- Komisi atau fee dari mitra tidak boleh menjadi faktor tersembunyi untuk menentukan urutan produk.
- Konten sponsor harus diberi label dan dipisahkan dari hasil perbandingan organik.
- Kinerja historis tidak boleh disajikan sebagai jaminan kinerja masa depan.

## 5.8. Referral & APERD Handoff

1. Pengguna membuka detail produk reksa dana.
2. Sistem menampilkan APERD yang menyediakan produk tersebut.
3. Pengguna membandingkan informasi APERD yang tersedia.
4. Pengguna memilih APERD tujuan.
5. Orca menampilkan ringkasan pilihan, informasi mitra, dan disclaimer.
6. Apabila data pribadi akan diteruskan, Orca menjelaskan data, tujuan, dan pihak penerima serta memperoleh dasar/persetujuan yang relevan.
7. Sistem menggunakan referral code, referral URL, atau deep link yang telah disediakan/disepakati mitra.
8. Pengguna diarahkan ke aplikasi atau situs APERD.
9. Registrasi, KYC, proses transaksi, dan pembayaran investasi terjadi di APERD.
10. Conversion tracking dilakukan hanya apabila didukung perjanjian dan integrasi mitra.

## 5.9. Payment Flow untuk Layanan OrcaPedia

Pembayaran pada bagian ini hanya untuk subscription dan pembelian konten edukasi OrcaPedia, bukan untuk pembelian unit penyertaan reksa dana.

### Metode pembayaran yang direncanakan

- QRIS.
- Virtual Account: BCA, Mandiri, BRI, BNI, dan Bank Jago.
- E-Wallet: GoPay dan ShopeePay.

Metode yang ditampilkan pada checkout hanya metode yang telah diaktifkan dan didukung oleh payment gateway yang dipilih. Daftar rencana metode tidak berarti seluruh metode sudah terintegrasi.

### Alur pembayaran

1. Pengguna memilih paket subscription atau konten satuan.
2. Sistem menampilkan order summary, harga, masa akses/jenis akses, dan total tagihan.
3. Pengguna memilih metode pembayaran yang aktif.
4. Sistem membuat order dan meminta instruksi pembayaran ke payment gateway.
5. Pengguna menyelesaikan pembayaran melalui kanal yang dipilih.
6. Payment gateway mengirimkan notifikasi/server-side callback atau webhook.
7. Sistem memverifikasi signature/notifikasi, order reference, nilai transaksi, mata uang, dan status pembayaran.
8. Sistem memperbarui status pembayaran secara idempotent.
9. Jika status terkonfirmasi Success, sistem mengaktifkan subscription atau membuka konten satuan.
10. Jika Pending, Failed, Expired, atau Canceled, akses berbayar belum diberikan; pengguna menerima status dan instruksi lanjutan.

Status pembayaran minimum: Pending, Success, Failed, Expired, dan Canceled. Status Refund/Partially Refunded dapat ditambahkan apabila proses refund didukung oleh payment gateway dan kebijakan OrcaPedia.

## 5.10. Admin & B2B Education Partnership

Admin dashboard sekurang-kurangnya mengelola:

- Akun, peran, dan status pengguna.
- Artikel, video, kategori, level, kurikulum, kuis, dan learning unit.
- Kuota Level 2, kredit Level 3, serta konfigurasi akses FFS Lab.
- Paket, harga, benefit, dan periode subscription.
- Order, status pembayaran, dan riwayat transaksi layanan Orca.
- Data reksa dana, Manajer Investasi, Bank Kustodian, APERD, dan availability.
- Sumber data serta tanggal pembaruan.
- Disclaimer, consent, dan catatan audit.
- Program B2B Education Partnership, termasuk institusi, periode program, materi, sponsorship, dan pelabelan sponsor.

Fungsi B2B pada tahap awal dapat dikelola melalui proses admin/manual. Portal institusi mandiri atau integrasi HRIS tidak termasuk dalam scope awal.

---

# 6. FITUR DAN PRIORITAS (MASTER PRODUCT BACKLOG 30 PB)

Daftar berikut merupakan 30 fitur utama yang menjadi dasar penyusunan User Story. Satu PB menghasilkan satu User Story utama. Prioritas urutan mengacu pada Master Product Backlog OrcaPedia; klasifikasi MoSCoW dan fase merupakan rekomendasi pengembangan dan dapat ditinjau saat Sprint Planning.

| Urutan Prioritas | ID PB | Nama Fitur | Prioritas MoSCoW | Fase Rekomendasi |
|---:|---|---|---|---|
| 1 | PB-01 | Landing Page & Navigation | Must | Phase 1 |
| 2 | PB-02 | User Registration | Must | Phase 1 |
| 3 | PB-03 | User Login, Logout & Session Management | Must | Phase 1 |
| 4 | PB-04 | User Account Management | Must | Phase 1 |
| 5 | PB-05 | Risk Profiling Assessment | Must | Phase 1 |
| 6 | PB-06 | Risk Scoring & Classification | Must | Phase 1 |
| 7 | PB-07 | Financial Readiness & Profile Result | Must | Phase 1 |
| 8 | PB-08 | Dashboard & Personalized Learning Path | Must | Phase 1 |
| 9 | PB-30 | Admin, Partnership, Compliance & System Management | Must | Fondasi Phase 1; B2B lanjutan Phase 3 |
| 10 | PB-09 | Education Article Management | Must | Phase 1 |
| 11 | PB-10 | Education Video Management | Must | Phase 1 |
| 12 | PB-11 | Level 1 — Foundation Learning | Must | Phase 1 |
| 13 | PB-12 | Level 2 — Intermediate Learning | Must | Phase 1 |
| 14 | PB-14 | Learning Progress & Assessment | Must | Phase 1 |
| 15 | PB-13 | Level 3 — Advanced Learning | Should | Phase 2 |
| 16 | PB-15 | Subscription Package Management | Must | Phase 1–2 |
| 17 | PB-16 | Premium Content Purchase | Should | Phase 2 |
| 18 | PB-17 | Subscription Checkout & Order Management | Must | Phase 2; simulasi Phase 1 |
| 19 | PB-18 | Payment Method Management | Must | Phase 2; simulasi Phase 1 |
| 20 | PB-19 | Payment Processing & Verification | Must | Phase 2; simulasi Phase 1 |
| 21 | PB-20 | Subscription Activation & Lifecycle Management | Must | Phase 2 |
| 22 | PB-21 | FFS Lab Access Management | Should | Phase 2 |
| 23 | PB-22 | FFS Explorer & Interactive Breakdown | Should | Phase 2 |
| 24 | PB-23 | FFS Analysis, Comparison & Simulation Tools | Should | Phase 2 |
| 25 | PB-24 | Mutual Fund Product Catalogue | Must | Phase 1 dengan data kurasi |
| 26 | PB-25 | Mutual Fund Product Detail & Information | Must | Phase 1 dengan data kurasi |
| 27 | PB-26 | Risk-Based Product Filtering | Must | Phase 1 |
| 28 | PB-27 | Product & APERD Availability Mapping | Must | Phase 3 untuk data/kerja sama nyata; simulasi dapat Phase 1 |
| 29 | PB-28 | Multi-APERD Product Comparison | Must | Phase 3 untuk agregasi komersial |
| 30 | PB-29 | Referral Code & APERD Handoff | Must | Phase 3 setelah izin/kontrak mitra |

## 6.1. Deskripsi Ringkas Kelompok PB

### Kelompok A — User Management & Risk Profiling

- **PB-01:** Menyajikan landing page, positioning, layanan, dan navigasi.
- **PB-02:** Mendaftarkan akun dan memperoleh persetujuan penggunaan layanan.
- **PB-03:** Mengelola autentikasi, sesi, dan logout.
- **PB-04:** Mengelola profil serta pengaturan akun.
- **PB-05:** Mengumpulkan jawaban kuesioner profil risiko.
- **PB-06:** Menghitung skor dan menentukan kategori profil risiko.
- **PB-07:** Menampilkan kesiapan finansial, hasil profil, dan ilustrasi alokasi edukatif.
- **PB-08:** Menampilkan dashboard, progres, kuota, subscription, dan personalized learning path.

### Kelompok B — Education Center & Learning Management

- **PB-09:** Menyediakan artikel teks edukasi.
- **PB-10:** Menyediakan video edukasi.
- **PB-11:** Menyediakan seluruh materi Foundation secara gratis unlimited.
- **PB-12:** Menyediakan akses Level 2 freemium dan unlimited bagi subscriber aktif.
- **PB-13:** Menyediakan materi Advanced berbayar melalui pembelian satuan atau Premium.
- **PB-14:** Mencatat progres, penyelesaian materi, kuis, dan assessment.

### Kelompok C — Subscription & Payment Management

- **PB-15:** Mengelola paket Free, Basic, Plus, dan Premium beserta benefit dan harga.
- **PB-16:** Memproses pembelian satuan materi Level 3 dan hak akses My Library.
- **PB-17:** Mengelola order dan checkout.
- **PB-18:** Menampilkan serta mengelola metode pembayaran aktif.
- **PB-19:** Memproses dan memverifikasi transaksi pembayaran.
- **PB-20:** Mengaktifkan dan mengelola lifecycle subscription.

### Kelompok D — Orca FFS Lab, Analysis & Simulation

- **PB-21:** Mengatur entitlement dan batas penggunaan FFS Lab berdasarkan paket.
- **PB-22:** Menyediakan eksplorasi dan penjelasan interaktif atas komponen FFS.
- **PB-23:** Menyediakan alat analisis, perbandingan, historical tracking, DCA Simulator, Sonar Behavioral Guard, Sonar Market Pulse, dan advanced simulation.

### Kelompok E — Mutual Fund Aggregation & Referral

- **PB-24:** Menyediakan katalog produk reksa dana.
- **PB-25:** Menyediakan informasi detail tiap produk dan dokumen pendukung.
- **PB-26:** Menyaring produk berdasarkan profil dan karakteristik pengguna/produk.
- **PB-27:** Memetakan produk kepada APERD yang menyediakan produk tersebut.
- **PB-28:** Membandingkan informasi produk/layanan antar-APERD.
- **PB-29:** Mengarahkan pengguna ke APERD melalui referral dan handoff.

### Kelompok F — Administration, Partnership & Compliance

- **PB-30:** Menyediakan kapabilitas admin, pengelolaan master data, program B2B Education Partnership, compliance, keamanan, audit, dan monitoring sistem.

## 6.2. Fase Pengembangan

### Phase 1 — Core Platform & Education MVP

Fokus pada pembuktian pengalaman pengguna dan fungsi inti:

- Landing page, autentikasi, akun, risk profiling, scoring, readiness, dan dashboard.
- Education Center dengan artikel, video, Level 1 gratis, Level 2 freemium, dan progress/assessment.
- Katalog serta detail produk berbasis data kurasi yang sumber dan tanggalnya dicatat.
- Paket subscription ditampilkan; checkout/pembayaran dapat menggunakan mode simulasi untuk demo.
- Admin dasar untuk mengelola konten dan data kurasi.
- Risk-based filtering dan disclaimer edukasi.
- Untuk demo awal, data produk dapat berupa 6–8 produk reksa dana nyata yang dikurasi dengan sumber dan tanggal data; jumlah akhir ditetapkan berdasarkan ketersediaan data dan validasi. Tidak boleh menggunakan produk atau angka fiktif seolah-olah aktual.
- OTP dapat disimulasikan dengan kode demo yang ditentukan untuk pengujian; mekanisme demo tidak boleh digunakan sebagai autentikasi produksi.
- Prototype dapat memakai data statis/`mockDatabase` dan penyimpanan lokal untuk membuktikan alur. Pendekatan tersebut hanya untuk demonstrator; penyimpanan akun, kuota, progres, transaksi, subscription, dan audit pada layanan produksi membutuhkan penyimpanan persisten serta backend yang sesuai. Detail teknologi ditetapkan dalam `tech-stack.md`.

### Phase 2 — Subscription Monetization & FFS Intelligence

Fokus pada layanan berbayar dan fitur pembelajaran premium:

- Level 3, pembelian satuan, dan My Library.
- Subscription checkout dan payment gateway sungguhan.
- QRIS, Virtual Account, dan e-wallet yang benar-benar didukung gateway.
- Payment verification, subscription activation, dan lifecycle.
- Orca FFS Lab dan pembatasan akses Plus/Premium.
- DCA Simulator, Sonar Behavioral Guard, Sonar Market Pulse, serta advanced simulation.

### Phase 3 — Licensed Aggregation & Partner Integration

Fokus pada agregasi komersial dan integrasi mitra:

- Verifikasi product-APERD availability melalui sumber/kerja sama yang sah.
- Multi-APERD comparison dengan metodologi yang transparan.
- Referral code, referral URL/deep link, dan conversion tracking.
- Perjanjian kerja sama mitra dan mekanisme pertukaran data.
- Pelaksanaan kegiatan agregasi hanya setelah jalur izin/regulasi dipenuhi.
- Pengembangan B2B Education Partnership secara lebih luas.

**Catatan roadmap:** Target MVP kurang dari lima hari pada blueprint awal hanya relevan untuk prototipe/demo dengan infrastruktur yang disimulasikan. Target tersebut tidak otomatis berlaku untuk keseluruhan produk produksi 30 PB, integrasi payment gateway sungguhan, FFS Lab penuh, atau kegiatan agregasi berizin.

---

# 7. ATURAN BISNIS (BUSINESS RULES)

Aturan bisnis berikut menjadi acuan lintas fitur. Setiap US/UF harus mengacu pada BR yang relevan dan dapat menambahkan aturan khusus selama tidak bertentangan dengan PRD.

## 7.1. Identitas dan Batas Aktivitas

- **BR-01:** OrcaPedia berfokus pada produk reksa dana RDPU, RDPT, RD Campuran, dan RD Saham.
- **BR-02:** OrcaPedia bukan APERD atau Manajer Investasi dan tidak menjual unit penyertaan reksa dana atas nama sendiri.
- **BR-03:** OrcaPedia tidak menerima, menampung, mengelola, atau memproses dana investasi pengguna.
- **BR-04:** KYC, pembukaan rekening investasi, pembayaran pembelian reksa dana, subscription/redemption, dan transaksi dilakukan di APERD.

## 7.2. Akun dan Profil Risiko

- **BR-05:** Fitur personal seperti penyimpanan profil, progres, subscription, dan riwayat membutuhkan akun terdaftar serta autentikasi yang sesuai.
- **BR-06:** Kuesioner profil risiko mencakup tujuan investasi, jangka waktu, toleransi penurunan nilai, kondisi finansial, pengalaman, dan pengetahuan investasi.
- **BR-07:** Kategori profil risiko terdiri dari Konservatif, Moderat, dan Agresif. Formula, bobot, rentang skor, serta aturan klasifikasi harus terdokumentasi dan dapat dikelola secara terkendali.
- **BR-08:** Status Belum Siap Berinvestasi merupakan status kesiapan finansial yang terpisah dari kategori profil risiko.
- **BR-09:** Hasil risk profiling OrcaPedia merupakan alat personalisasi edukasi dan penyaringan informasi, bukan pengganti asesmen resmi APERD atau nasihat investasi personal.
- **BR-10:** Ilustrasi alokasi aset harus dilabeli sebagai materi edukatif dan tidak boleh disajikan sebagai jaminan hasil atau instruksi transaksi.

## 7.3. Edukasi dan Hak Akses

- **BR-11:** Seluruh materi Level 1 dapat diakses gratis dan unlimited oleh seluruh pengguna.
- **BR-12:** Pengguna Free memperoleh tiga unit materi Level 2 dalam satu periode akses lima jam.
- **BR-13:** Setelah kuota Level 2 habis, sistem menampilkan waktu reset; kuota kembali tersedia setelah periode lima jam yang dihitung sesuai mekanisme reset yang ditentukan.
- **BR-14:** Pelanggan Basic, Plus, dan Premium yang subscription-nya aktif memperoleh akses Level 2 unlimited.
- **BR-15:** Seluruh materi Level 3 merupakan konten berbayar; preview tidak otomatis memberikan hak akses penuh.
- **BR-16:** Materi Level 3 dapat dibeli satuan atau diakses melalui paket Premium; konten satuan yang dibeli berhasil tetap tersedia di My Library sesuai ketentuan pembelian.
- **BR-17:** Paket Plus memperoleh tiga kredit materi Level 3 per periode subscription dan kredit yang tidak digunakan tidak diakumulasikan.
- **BR-18:** Paket Premium memperoleh full access Level 1, Level 2, Level 3, dan fasilitas premium selama masa aktif.
- **BR-19:** Progres pembelajaran tidak boleh hilang hanya karena pengguna logout atau berpindah perangkat jika progres tersebut termasuk data yang disimpan akun.
- **BR-20:** Artikel dan video yang merupakan satu learning unit dapat dihitung sebagai satu unit kuota apabila dikonfigurasi sebagai satu kesatuan materi.

## 7.4. Subscription dan FFS Lab

- **BR-21:** Paket yang tersedia adalah Free Rp0, Basic Rp5.000/bulan, Plus Rp15.000/bulan, dan Premium Rp30.000/bulan sebagai harga awal.
- **BR-22:** Basic memperoleh Level 2 unlimited tetapi tidak memperoleh akses interaktif FFS Lab.
- **BR-23:** Plus memperoleh maksimal tiga sesi FFS Lab per periode subscription.
- **BR-24:** Premium memperoleh full access FFS Lab selama subscription aktif.
- **BR-25:** Definisi sesi FFS Lab, batas kredit, masa berlaku, dan kondisi penggunaan harus ditampilkan secara jelas.
- **BR-26:** Perpanjangan awal dilakukan manual; auto-renewal tidak boleh diaktifkan tanpa persetujuan eksplisit.
- **BR-27:** Jika subscription berakhir, hak akses berdasarkan subscription dikunci kembali. Hak atas konten yang telah dibeli satuan tetap mengikuti kebijakan pembelian konten.

## 7.5. Pembayaran Layanan OrcaPedia

- **BR-28:** Pembayaran subscription atau konten OrcaPedia dipisahkan dari pembayaran pembelian unit penyertaan reksa dana.
- **BR-29:** Metode pembayaran yang direncanakan adalah QRIS, VA BCA, Mandiri, BRI, BNI, Bank Jago, GoPay, dan ShopeePay.
- **BR-30:** Sistem hanya menampilkan metode yang aktif dan didukung oleh payment gateway berdasarkan konfigurasi serta perjanjian yang berlaku.
- **BR-31:** Status pembayaran minimum adalah Pending, Success, Failed, Expired, dan Canceled.
- **BR-32:** Subscription atau konten berbayar hanya diaktifkan setelah notifikasi pembayaran valid dan terverifikasi secara server-side.
- **BR-33:** Pemrosesan notifikasi pembayaran harus idempotent agar notifikasi berulang tidak mengaktifkan hak akses atau mencatat transaksi ganda.
- **BR-34:** Nilai, mata uang, order reference, dan status transaksi harus cocok sebelum pembayaran ditetapkan berhasil.
- **BR-35:** Pengguna memperoleh bukti/riwayat transaksi dan status pembayaran yang dapat ditelusuri.

## 7.6. Produk Reksa Dana dan Agregasi

- **BR-36:** Setiap data produk yang ditampilkan harus memiliki sumber data dan tanggal/waktu pembaruan.
- **BR-37:** Data produk demo atau mock harus diberi label simulasi dan tidak boleh disajikan sebagai data aktual.
- **BR-38:** Ketersediaan suatu produk harus dipetakan per APERD; sistem tidak boleh menganggap seluruh APERD menyediakan seluruh produk.
- **BR-39:** Status Available hanya boleh digunakan jika informasi ketersediaan telah diverifikasi berdasarkan sumber yang dapat dipertanggungjawabkan.
- **BR-40:** Informasi kinerja historis harus mencantumkan periode dan tanggal data serta disclaimer bahwa kinerja masa lalu tidak menjamin kinerja masa depan.
- **BR-41:** Filter dan perbandingan harus menggunakan metodologi yang transparan, dapat dijelaskan, dan tidak memihak.
- **BR-42:** Komisi, sponsorship, atau insentif komersial tidak boleh menjadi faktor tersembunyi yang mengubah urutan perbandingan produk.
- **BR-43:** Produk dengan tingkat risiko lebih tinggi daripada kategori profil pengguna dapat diberi peringatan edukatif; peringatan tidak boleh diklaim sebagai penilaian kesesuaian investasi yang bersifat resmi.

## 7.7. Referral dan Hubungan Mitra

- **BR-44:** Referral hanya dapat menggunakan kode, URL, deep link, atau mekanisme tracking yang disediakan atau disetujui APERD/mitra.
- **BR-45:** OrcaPedia tidak boleh mengklaim referral dapat dilacak atau menghasilkan komisi apabila belum ada mekanisme dan perjanjian yang mendukung.
- **BR-46:** Data pribadi hanya diteruskan ke APERD/mitra apabila tersedia dasar pemrosesan yang sah, informasi yang memadai, dan persetujuan bila persetujuan menjadi dasar yang digunakan.
- **BR-47:** Pengguna harus mengetahui bahwa proses registrasi, KYC, dan transaksi terjadi di platform APERD.
- **BR-48:** Conversion tracking hanya dilakukan apabila didukung integrasi dan hak akses data sesuai perjanjian.

## 7.8. Konten, Sponsorship, dan Compliance

- **BR-49:** Konten edukasi harus mempunyai pemilik/reviewer, status publikasi, tanggal pembaruan, dan referensi apabila menggunakan data eksternal.
- **BR-50:** Materi sponsor harus diberi label yang jelas dan dipisahkan dari peringkat atau hasil perbandingan organik.
- **BR-51:** Konten tidak boleh menyatakan atau menyiratkan keuntungan yang pasti.
- **BR-52:** Konten Level 3, riset, insight, dan analisis berbayar harus ditinjau agar tidak berubah menjadi pemberian nasihat investasi yang termasuk aktivitas berizin.
- **BR-53:** Pemrosesan data pengguna harus mempunyai dasar pemrosesan, tujuan, batas penggunaan, dan mekanisme pemenuhan hak subjek data sesuai ketentuan.
- **BR-54:** Aktivitas agregasi dan referral yang termasuk kegiatan PAJK tidak boleh dioperasikan secara komersial sebelum persyaratan perizinan dan kewajiban yang berlaku dipenuhi.

---

# 8. NON-FUNCTIONAL REQUIREMENTS (NFR)

## 8.1. Security & Authentication

- Password harus disimpan dalam bentuk hash yang aman, bukan plaintext.
- Sesi login harus dikelola secara aman dan dapat diakhiri melalui logout.
- Otorisasi dilakukan berdasarkan peran dan entitlement paket; pengguna tidak boleh dapat mengakses konten berbayar hanya dengan memanipulasi tampilan client-side.
- Secret, API key, token payment gateway, dan kredensial integrasi tidak boleh disimpan di kode sumber atau repository publik.
- Akses admin harus dibatasi berdasarkan role dan kebutuhan tugas.
- Aktivitas penting seperti perubahan harga, status subscription, data produk, dan konfigurasi hak akses harus tercatat dalam audit log.

## 8.2. Privacy & Data Protection

- Sistem menerapkan prinsip minimisasi data; hanya data yang diperlukan untuk fungsi dan tujuan tertentu yang dikumpulkan.
- Tujuan dan dasar pemrosesan data harus diinformasikan kepada pengguna.
- Persetujuan direkam dan dapat dibuktikan apabila digunakan sebagai dasar pemrosesan.
- Sistem mendukung pengelolaan permintaan akses, koreksi, penarikan persetujuan, dan penghapusan data sesuai ketentuan yang berlaku.
- Jawaban profil risiko dan informasi finansial diberi kontrol akses yang memadai.
- Data pribadi tidak boleh diteruskan ke APERD/mitra tanpa dasar pemrosesan yang sah dan informasi yang sesuai.
- Retensi dan penghapusan data harus mengikuti kebijakan yang terdokumentasi dan kewajiban hukum.

## 8.3. Performance & Responsiveness

- Halaman utama, dashboard, artikel, video, katalog, dan checkout harus responsif pada desktop, tablet, dan mobile.
- Konten artikel dan halaman katalog harus dapat dimuat dengan pengalaman yang wajar pada jaringan umum.
- Video menggunakan mekanisme streaming/hosting yang sesuai dan tidak memaksa seluruh file diunduh sebelum diputar.
- Aksi penting seperti login, penyimpanan progres, dan checkout harus menampilkan status proses agar pengguna tidak mengulang permintaan tanpa sengaja.
- Target performa kuantitatif ditetapkan dalam technical specification dan diuji pada lingkungan target.

## 8.4. Reliability & Data Integrity

- Order, pembayaran, subscription, kredit, kuota, dan pembelian satuan harus memiliki identitas unik serta status yang konsisten.
- Webhook pembayaran harus divalidasi, dicatat, dan diproses secara idempotent.
- Sistem harus mencegah pemberian akses ganda karena callback pembayaran berulang.
- Perubahan data produk dan availability harus menyimpan waktu pembaruan serta sumber.
- Data kuota Level 2 dan sesi FFS Lab harus konsisten lintas sesi/perangkat jika pengguna masuk menggunakan akun yang sama.
- Backup dan prosedur pemulihan data perlu ditetapkan untuk lingkungan produksi.

## 8.5. Usability & Accessibility

- Istilah keuangan dan pasar modal dijelaskan dengan bahasa yang mudah dipahami.
- Setiap materi memiliki struktur yang jelas, durasi estimasi, level, format, dan status akses.
- Status kuota, countdown, subscription, pembayaran, dan hak akses harus mudah ditemukan.
- Informasi risiko dan disclaimer harus terbaca, bukan disembunyikan pada elemen yang sulit ditemukan.
- Navigasi harus konsisten dan menyediakan pesan validasi/error yang menjelaskan tindakan selanjutnya.
- Konten video dianjurkan memiliki subtitle/transkrip jika tersedia.

## 8.6. Auditability & Traceability

- Setiap produk/angka kinerja/availability memiliki referensi sumber dan tanggal pembaruan.
- Setiap transaksi layanan Orca memiliki order ID dan payment reference.
- Setiap perubahan subscription dan entitlement dapat ditelusuri.
- Setiap perubahan konfigurasi penting oleh admin dicatat.
- Setiap User Story harus terhubung dengan PB dan UF terkait.
- Setiap data requirement pada DT harus dapat ditelusuri ke kebutuhan fitur yang menggunakannya.

## 8.7. Integration & Interoperability

- Integrasi payment gateway harus menggunakan dokumentasi resmi penyedia.
- Integrasi APERD harus menggunakan API, URL, deep link, referral code, atau mekanisme yang disetujui mitra.
- Integrasi dan sumber data eksternal harus mempunyai mekanisme penanganan kegagalan, timeout, data usang, dan perubahan format.
- Sistem tidak boleh mengasumsikan semua mitra menyediakan API atau tracking konversi.
- Mekanisme pertukaran data harus mengikuti kontrak, persetujuan, dan batas penggunaan.

---

# 9. ASUMSI, DEPENDENSI, RISIKO, DAN REFERENSI REGULASI

## 9.1. Asumsi Produk dan Operasional

1. Pengguna utama adalah individu yang ingin memahami dan mengevaluasi produk reksa dana.
2. Seluruh materi edukasi OrcaPedia berfokus pada reksa dana.
3. Paket dan harga subscription merupakan rancangan awal yang dapat divalidasi melalui uji willingness to pay dan perhitungan unit economics.
4. Level 1 gratis sepenuhnya dan unlimited.
5. Level 2 memberikan tiga unit materi gratis setiap lima jam kepada pengguna Free.
6. Level 3 berbayar, dapat dibeli satuan, dan termasuk full access pada paket Premium.
7. Pembelian satuan Level 3 menggunakan harga awal Rp5.000 per unit materi, masih perlu diuji.
8. Paket Plus memperoleh tiga kredit Level 3 dan tiga sesi FFS Lab per periode subscription.
9. Paket Premium memperoleh full access Level 1–3 dan FFS Lab.
10. Perpanjangan subscription dilakukan manual pada tahap awal.
11. Metode pembayaran yang ditampilkan bergantung pada penyedia payment gateway dan metode yang telah diaktifkan.
12. Informasi produk dapat menggunakan data kurasi untuk demo, tetapi harus diberi label simulasi dan tidak disamakan dengan data live.
13. Pemetaan produk-APERD memerlukan sumber yang valid dan dapat berubah dari waktu ke waktu.
14. B2B Education Partnership tidak menggunakan payroll atau pemotongan gaji.
15. Aktivitas agregasi dan referral komersial merupakan tahapan yang membutuhkan pemenuhan persyaratan regulasi dan perjanjian mitra.

## 9.2. Dependensi Eksternal

| Dependensi | Kebutuhan | Dampak apabila belum tersedia |
|---|---|---|
| Payment Gateway | Kontrak, akun merchant, metode aktif, API, webhook, settlement, dan prosedur refund. | Pembayaran produksi tidak dapat berjalan; hanya dapat disimulasikan. |
| APERD | Kerja sama, data ketersediaan produk, tautan resmi, referral mechanism, dan ketentuan pertukaran data. | Handoff/referral produksi dan conversion tracking belum dapat diaktifkan. |
| Manajer Investasi / Sumber Data Resmi | Informasi produk, FFS, NAB, AUM, kinerja, dan hak penggunaan data/dokumen. | Katalog dan FFS Lab hanya dapat menggunakan data demo/kurasi yang diizinkan. |
| Hosting & Database Provider | Lingkungan produksi, database, storage konten, backup, dan monitoring. | Sistem produksi dan penyimpanan data berkelanjutan belum siap. |
| Legal/Compliance Review | Penelaahan klasifikasi aktivitas, izin PAJK, batas edukasi/riset/nasihat, kontrak, dan perlindungan konsumen. | Aktivitas agregasi/referral dan layanan premium tertentu tidak boleh diluncurkan sebelum dinilai. |
| B2B Institutions | Mitra program, ruang lingkup materi, sponsorship, dan perjanjian. | Revenue B2B belum dapat direalisasikan. |

## 9.3. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi awal |
|---|---|---|
| Kegiatan agregasi ternyata memerlukan izin yang belum dimiliki | Risiko penghentian aktivitas, sanksi, atau ketidakpatuhan. | Pisahkan prototipe/demo dari kegiatan komersial; lakukan legal review dan penuhi izin sebelum live. |
| Konten premium dianggap sebagai nasihat investasi berbayar | Risiko pelanggaran ketentuan pasar modal. | Batasi pada edukasi/analisis deskriptif; review konten dan personalisasi oleh ahli hukum/kepatuhan. |
| Data FFS atau data produk tidak akurat/terlambat | Pengguna menerima informasi yang keliru. | Cantumkan sumber dan tanggal data; lakukan verifikasi, versioning, dan status outdated. |
| Produk dinyatakan tersedia di APERD yang tidak menjualnya | Pengguna mengalami kegagalan handoff. | Gunakan mapping per produk-APERD dengan verifikasi dan tanggal pembaruan. |
| Komisi memengaruhi ranking | Kehilangan netralitas dan kepercayaan. | Pisahkan komersial dari metodologi ranking; transparansi sponsorship dan kriteria. |
| Pembayaran berhasil tetapi hak akses tidak aktif | Keluhan dan kerugian pengguna. | Webhook tervalidasi, retry aman, rekonsiliasi, idempotency, dan monitoring. |
| Hak akses aktif tanpa pembayaran berhasil | Kerugian pendapatan dan penyalahgunaan. | Verifikasi server-side; jangan mempercayai status dari browser/client. |
| Kuota Level 2 tidak konsisten | Pengguna kehilangan akses atau memperoleh kuota tidak semestinya. | Gunakan pencatatan kuota berbasis akun dan timestamp server. |
| Biaya konten lebih tinggi daripada pendapatan subscription | Subscription tidak berkelanjutan. | Hitung biaya produksi, hosting, riset, payment fee, dan pajak; uji harga serta retensi. |
| Kebocoran data pribadi | Risiko kerugian pengguna dan kewajiban hukum. | Minimasi data, kontrol akses, enkripsi, audit, incident response, dan kebijakan retensi. |
| Sponsor memengaruhi konten edukasi | Konflik kepentingan. | Label sponsor dan review independen; pisahkan sponsorship dari ranking/hasil perbandingan. |
| Cakupan 30 PB terlalu besar untuk demo singkat | Kualitas dan penyelesaian fitur tidak tercapai. | Kerjakan bertahap; gunakan mock hanya pada komponen eksternal yang belum siap dan beri label simulasi. |

## 9.4. Regulasi dan Compliance yang Perlu Menjadi Acuan

Bagian ini merupakan pemetaan awal untuk kebutuhan produk, bukan kesimpulan hukum final. Ruang lingkup kewajiban aktual harus dikonfirmasi oleh pihak hukum/kepatuhan berdasarkan bentuk badan usaha, status perizinan, kegiatan yang benar-benar dijalankan, kontrak mitra, dan perkembangan regulasi.

### A. POJK Nomor 4 Tahun 2025 tentang Penyelenggara Agregasi Jasa Keuangan (PAJK)

- POJK 4/2025 mengatur penyelenggaraan kegiatan agregasi informasi produk/layanan jasa keuangan melalui sistem elektronik.
- Kegiatan seperti penghimpunan, penyaringan, pembandingan informasi produk, serta penerusan informasi calon konsumen kepada lembaga/pihak sektor jasa keuangan perlu dipetakan terhadap ruang lingkup PAJK.
- POJK tersebut menetapkan kewajiban perizinan usaha sebelum pihak menyelenggarakan kegiatan agregasi sebagaimana dimaksud dalam ketentuannya.
- Ketentuan kelembagaan dalam POJK 4/2025 antara lain mensyaratkan badan hukum Perseroan Terbatas dan modal disetor minimum Rp500.000.000 sebagaimana tercantum dalam Pasal 4 POJK tersebut; ketentuan dan implementasinya perlu dikonfirmasi kembali pada saat pengajuan/operasional.
- POJK 4/2025 juga memuat pengecualian tertentu dalam Pasal 3 ayat (4), misalnya aktivitas informasi satu arah tanpa pemrosesan data konsumen untuk tujuan agregasi atau aktivitas yang tidak dilakukan untuk pemasaran/penyaluran produk. Kesesuaian OrcaPedia terhadap pengecualian tersebut tidak boleh diasumsikan; harus dinilai berdasarkan aktivitas aktual, tujuan, pemrosesan data, dan model bisnis.
- Setelah memperoleh izin usaha PAJK, penyelenggara wajib memenuhi ketentuan pendaftaran sebagai Penyelenggara Sistem Elektronik (PSE) lingkup privat. POJK 4/2025 melarang kegiatan agregasi sebelum status pendaftaran PSE dipenuhi sesuai Pasal 12.
- Karena PB-27 sampai PB-29 memuat availability mapping, perbandingan Multi-APERD, dan referral/handoff, fitur produksi tersebut merupakan **regulatory gate** dan tidak boleh diaktifkan secara komersial sebelum status izin serta kewajiban yang relevan dipenuhi.
- Informasi data produk, kerja sama, penerusan calon konsumen, transparansi, pelindungan konsumen, dan tata kelola harus ditinjau sesuai ketentuan yang berlaku.

### B. POJK Nomor 30 Tahun 2025 tentang Penerapan Tata Kelola dan Manajemen Risiko bagi Penyelenggara Inovasi Teknologi Sektor Keuangan

- POJK 30/2025 berlaku mulai 1 Juli 2026.
- Peraturan ini menjadi rujukan terkini mengenai tata kelola dan manajemen risiko bagi penyelenggara ITSK.
- OJK menyatakan bahwa mulai berlakunya POJK 30/2025 mencabut ketentuan tertentu dalam beberapa regulasi ITSK, termasuk ketentuan tertentu dalam POJK 4/2025.
- Karena itu, penerapan tata kelola dan manajemen risiko Orca untuk aktivitas PAJK/ITSK harus mengacu pada ketentuan yang berlaku saat implementasi, bukan hanya menyalin seluruh ketentuan lama tanpa memeriksa perubahan.

### C. POJK Nomor 22 Tahun 2023 tentang Pelindungan Konsumen dan Masyarakat di Sektor Jasa Keuangan

- Peraturan ini menjadi salah satu rujukan utama untuk prinsip transparansi, keterbukaan informasi, perlakuan yang adil, penanganan pengaduan, dan perlindungan konsumen di sektor jasa keuangan.
- Penerapan dan subjek yang secara hukum tercakup harus dipetakan sesuai bentuk kegiatan OrcaPedia dan status kelembagaannya.
- Konten, promosi, perbandingan produk, biaya, risiko, sponsorship, dan komunikasi kepada pengguna harus ditinjau agar tidak menyesatkan.

### D. Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi

- Data pribadi yang diproses OrcaPedia mencakup identitas dan kontak pengguna serta data yang berkaitan dengan profil risiko/kondisi finansial.
- Sistem harus memiliki dasar pemrosesan yang sah, transparansi tujuan, minimisasi data, pengamanan, pengendalian akses, retensi, dan mekanisme pemenuhan hak subjek data.
- Persetujuan harus dapat dibuktikan apabila dijadikan dasar pemrosesan.
- Pengiriman data ke APERD/mitra harus mempunyai dasar pemrosesan yang sah dan informasi yang memadai kepada pengguna.

### E. Batasan Kegiatan APERD, Manajer Investasi, dan Penasihat Investasi

- OJK menjelaskan bahwa APERD merupakan pihak yang melakukan penjualan efek reksa dana berdasarkan kerja sama dengan Manajer Investasi.
- OJK menjelaskan bahwa Penasihat Investasi adalah pihak yang memberi nasihat kepada pihak lain mengenai penjualan atau pembelian efek dengan memperoleh imbalan jasa.
- Oleh karena itu, materi edukasi, analisis FFS, research, Sonar Insight, dan fitur premium harus dirancang agar tidak tanpa sengaja menjadi pemberian nasihat pembelian/penjualan efek yang masuk ke aktivitas berizin.
- Disclaimer edukasi tidak dengan sendirinya mengubah substansi kegiatan. Penilaian harus dilakukan berdasarkan isi, cara penyajian, personalisasi, tujuan, dan model imbalan.

### F. Pembayaran Digital

- Subscription dan pembelian konten menggunakan payment gateway/penyedia jasa pembayaran yang memenuhi ketentuan yang berlaku.
- Hubungan merchant, metode yang didukung, settlement, refund, dispute, notifikasi, dan penyimpanan data pembayaran harus mengikuti kontrak serta ketentuan regulator terkait.
- OrcaPedia tidak menyimpan kredensial bank atau e-wallet pengguna.

## 9.5. Regulatory Go-Live Gates

Sebelum peluncuran produksi, hal berikut harus dinyatakan selesai oleh pihak yang berwenang:

1. Penetapan klasifikasi aktivitas OrcaPedia untuk edukasi, agregasi, penerusan calon konsumen, dan referral.
2. Validasi kebutuhan dan status izin PAJK atau izin lain yang relevan.
3. Pemenuhan pendaftaran PSE dan kewajiban terkait sebelum kegiatan agregasi dilakukan, apabila persyaratan PAJK berlaku.
4. Penelaahan konten Level 3, riset premium, FFS Lab, dan Sonar agar tidak melampaui batas kegiatan yang diizinkan.
5. Kerja sama tertulis dengan APERD/mitra dan ketentuan penggunaan data/FFS.
6. Perjanjian payment gateway dan aktivasi metode pembayaran.
7. Kebijakan privasi, consent, retensi data, penanganan pengaduan, dan keamanan.
8. Persetujuan atas metodologi pemfilteran/perbandingan dan disclosure sponsorship/fee.

---

# 10. REFERENSI DOKUMEN DAN PENGENDALIAN PERUBAHAN

## 10.1. Dokumen Acuan Internal

1. **Product Blueprint & Master Guideline: OrcaPedia**, versi 3.0 — *Platform Edukasi Reksa Dana & Agregasi Perbandingan Multi-APERD*.
2. **Panduan Proyek Scrum: Markdown, PRD, User Story, User Flow, dan Database** — Karya Inovasi Keuangan Digital, Sekolah Vokasi Universitas Indonesia.
3. **Vibe Coding Lanjutan: dari Fitur ke Internet** — panduan struktur proyek, pembacaan file Markdown, database schema-first, Git, dan deployment.
4. **Master Product Backlog OrcaPedia — 30 PB**, versi yang telah disepakati bersama Product Owner/tim proyek.

## 10.2. Referensi Regulasi Resmi

1. Otoritas Jasa Keuangan, **POJK Nomor 4 Tahun 2025 tentang Penyelenggara Agregasi Jasa Keuangan (PAJK)**: https://ojk.go.id/id/regulasi/Pages/POJK-4-2025-Penyelenggara-Agregasi-Jasa-Keuangan.aspx
2. Otoritas Jasa Keuangan, **POJK Nomor 30 Tahun 2025 tentang Penerapan Tata Kelola dan Manajemen Risiko bagi Penyelenggara Inovasi Teknologi Sektor Keuangan**: https://ojk.go.id/id/regulasi/Pages/POJK-Nomor-30-Tahun-2025-Penerapan-Tata-Kelola-dan-Manajemen-Risiko-Bagi-Penyelenggara-Inovasi-Teknologi-Sektor-Keuangan.aspx
3. Otoritas Jasa Keuangan, **POJK Nomor 22 Tahun 2023 tentang Pelindungan Konsumen dan Masyarakat di Sektor Jasa Keuangan**: https://ojk.go.id/id/regulasi/Pages/Pelindungan-Konsumen-dan-Masyarakat-di-Sektor-Jasa-Keuangan.aspx
4. Pemerintah Republik Indonesia, **Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi**: https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022
5. Otoritas Jasa Keuangan, **Pengelolaan Investasi** (penjelasan fungsi Manajer Investasi, Penasihat Investasi, APERD, WAPERD, dan Bank Kustodian): https://ojk.go.id/id/kanal/pasar-modal/Pages/Pengelolaan-Investasi.aspx

**Catatan validasi:** Tautan dan status regulasi perlu diperiksa ulang oleh pihak hukum/kepatuhan sebelum peluncuran. PRD ini mencatat kerangka regulasi yang teridentifikasi pada tanggal 16 Desember 2026.

## 10.3. Struktur Dokumentasi Fitur

Setiap PB-01 sampai PB-30 memiliki satu paket dokumentasi utama:

| Dokumen | Pola nama file | Format | Keterangan |
|---|---|---|---|
| Product Requirements Document | `prd.md` | Markdown | Satu dokumen induk untuk keseluruhan produk. |
| User Story | `us(nomor)-(nama-fitur).md` | Markdown | Satu User Story utama untuk setiap PB, dilengkapi Acceptance Criteria. |
| User Flow | `uf(nomor)-(nama-fitur).md` | Markdown | Alur utama, alternatif, exception, serta kode Mermaid. |
| Database Requirement | `dt(nomor)-(nama-fitur).md` | Markdown | Kebutuhan data per fitur, atribut, tipe data, relasi, dan aturan data. |
| Flowchart visual | `fc(nomor)-(nama-fitur).png` | PNG | Hasil visualisasi Mermaid dari UF; artefak visual pendukung, bukan file Markdown terpisah dalam folder produk Vibe Coder. |

### Aturan konsistensi dokumentasi

1. Nomor fitur pada US, UF, DT, dan PNG harus sesuai dengan nomor PB terkait.
2. Satu PB menghasilkan satu US utama.
3. Satu US utama menghasilkan satu UF utama; UF boleh memiliki beberapa cabang dan skenario.
4. Kode Mermaid disimpan di dalam UF. PNG dibuat dari kode Mermaid tersebut.
5. DT menjelaskan data yang dibutuhkan oleh fitur; tidak berarti setiap fitur wajib memiliki tabel baru.
6. Semua kebutuhan data dari seluruh DT akan dianalisis dan dinormalisasi menjadi satu skema database terpusat; tidak dibuat satu database/schema terpisah untuk setiap PB.
7. Nama tabel, kolom, primary key, foreign key, relasi, dan tipe data harus konsisten lintas fitur.
8. Perubahan PRD atau dokumen fitur harus dicatat melalui version control/commit.

## 10.4. Struktur Folder Dokumentasi

```text
product/
├── _general/
│   └── prd.md
├── landing-page-navigation/
│   ├── us1-landingpage&navigation.md
│   ├── uf1-landingpage&navigation.md
│   └── dt1-landingpage&navigation.md
├── user-registration/
│   ├── us2-userregistration.md
│   ├── uf2-userregistration.md
│   └── dt2-userregistration.md
└── ...
```

Flowchart PNG disimpan sebagai artefak visual terpisah dan tidak diwajibkan berada dalam struktur folder `product/` Vibe Coder. Diagram Mermaid yang menjadi sumbernya tetap berada di UF.

## 10.5. Pengendalian Perubahan

- PRD merupakan dokumen hidup dan dapat direvisi per sprint.
- Perubahan pada aturan bisnis, harga, kuota, hak akses, alur pembayaran, sumber data, atau ruang lingkup harus diperbarui pada PRD dan dokumen fitur yang terdampak.
- Setiap perubahan harus mencantumkan tanggal, alasan, bagian yang berubah, dan pihak yang menyetujui.
- Jika terdapat konflik antara dokumen fitur dan PRD, konflik harus diselesaikan sebelum implementasi; PRD menjadi acuan produk sampai perubahan disetujui.
- Detail teknis seperti framework, ORM, provider database, deployment, dan struktur kode ditetapkan dalam `tech-stack.md`/dokumen teknis oleh peran terkait dan tidak dipaksakan dalam PRD.

### Riwayat Versi

| Versi | Tanggal | Perubahan | Status |
|---|---|---|---|
| 1.0 | 16 Desember 2026 | Penyusunan PRD baseline berdasarkan blueprint OrcaPedia, Master PB 30 fitur, keputusan edukasi bertingkat, subscription, payment, FFS Lab, agregasi, referral, dan review regulasi. | Draft untuk review |

---

**Akhir Dokumen PRD OrcaPedia v1.0**
