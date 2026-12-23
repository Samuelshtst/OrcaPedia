# US-23: User Story — FFS Analysis, Comparison & Simulation Tools

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-23 |
| ID Product Backlog | PB-23 |
| Nama fitur | FFS Analysis, Comparison & Simulation Tools |
| Urutan prioritas | 24 dari 30 |
| Prioritas | Should |
| Fase | Phase 2 |
| Epic/Kelompok | Orca FFS Lab, Analysis & Simulation |
| Aktor utama | Registered User dengan FFS Lab session aktif dan benefit tool yang valid |
| Aktor pendukung | OrcaPedia System, PB-15 Package/Benefit Service, PB-21 Access & Session Service, PB-22 FFS Data Service, PB-24 Product Catalogue, PB-30 Data Governance/Content Management |
| Keputusan database | Perlu — 8 entitas baru |
| Dokumen terkait | PRD §2.1, §4, §5.5–§5.6, §6.1–§6.2, §7.4, §7.6, §8.3–§8.7; BR-23–BR-25, BR-36–BR-43, BR-49–BR-52; US/UF/DT-21 dan US/UF/DT-22; PB-24; PB-30 |

## 2. User Story Utama

**Sebagai pelanggan OrcaPedia yang memiliki hak akses FFS Lab dan benefit tools sesuai paket aktif, saya ingin menggunakan alat analisis kinerja dan risiko, membandingkan informasi beberapa produk, mengamati perubahan FFS antarperiode, menjalankan DCA Simulator dan skenario Sonar, serta membaca insight pasar yang telah ditinjau, agar saya dapat mempelajari hubungan antara kinerja, risiko, komposisi, dan skenario pasar secara lebih mendalam tanpa menerima janji hasil investasi atau instruksi transaksi personal.**

Satu PB ini direpresentasikan oleh satu User Story utama. Performance Analyzer, Risk Indicator, FFS Comparison, Historical FFS Tracking, DCA Simulator, Sonar Behavioral Guard, Sonar Market Pulse, Monthly FFS & DCA Radar, Horizon Calibration, dan Advanced Simulation dijabarkan sebagai cakupan serta Acceptance Criteria dari User Story yang sama.

## 3. Deskripsi dan Tujuan

PB-23 merupakan lapisan analisis dan simulasi edukatif di dalam Orca FFS Lab. PB-22 menyediakan data FFS terstruktur yang telah dipublikasikan; PB-23 menggunakan data tersebut, ditambah seri historis NAB per unit dari sumber yang disetujui bila diperlukan, untuk menghasilkan perhitungan dan tampilan analitis yang dapat ditelusuri.

PB-23 tidak mengubah nilai sumber PB-22, tidak membuat master produk baru, dan tidak mengambil alih hak akses/session FFS Lab dari PB-21. Setiap hasil harus menyimpan referensi input, periode, sumber, formula/metodologi, versi perhitungan, status kelengkapan, dan environment agar hasil dapat direproduksi.

### Tujuan

1. Membantu pengguna memahami kinerja dan indikator risiko berdasarkan data historis yang tersedia.
2. Memungkinkan perbandingan beberapa produk menggunakan snapshot dan periode yang jelas serta metodologi yang transparan.
3. Menunjukkan perubahan data FFS antarperiode tanpa mengubah atau mengarang nilai sumber.
4. Menyediakan DCA Simulator berbasis data historis untuk pembelajaran, bukan proyeksi atau jaminan hasil masa depan.
5. Memfasilitasi skenario penurunan pasar dan simulasi lanjutan secara hipotetis melalui Sonar.
6. Menyajikan Sonar Market Pulse dan insight berkala yang telah melalui proses editorial/review dan memiliki sumber.
7. Menjaga analisis tetap deskriptif-edukatif dan tidak berubah menjadi rekomendasi investasi personal.

## 4. Ruang Lingkup dan Batas Fitur

### 4.1 Termasuk dalam PB-23

- Memvalidasi FFS Lab session melalui PB-21 dan memeriksa benefit tool spesifik melalui PB-15.
- Performance Analyzer untuk menghitung/menampilkan kinerja historis pada periode dan data yang tersedia.
- Risk Indicator untuk menampilkan indikator seperti volatilitas dan maximum drawdown; risk-adjusted return/Sharpe hanya jika data dan metodologinya tersedia serta disetujui.
- FFS Comparison untuk membandingkan beberapa produk menggunakan snapshot PB-22 dan/atau metrik historis dengan periode yang sebanding.
- Historical FFS Tracking untuk menunjukkan perubahan komponen antar-snapshot pada produk yang sama.
- DCA Simulator untuk menghitung ilustrasi investasi berkala berdasarkan parameter pengguna dan seri NAB per unit historis yang valid.
- Sonar Behavioral Guard untuk mencoba skenario pasar hipotetis, termasuk penurunan pasar, dengan asumsi yang terlihat.
- Advanced Simulation sesuai benefit paket, feature configuration, dan batas penggunaan yang disetujui.
- Sonar Market Pulse berupa insight edukatif mengenai perkembangan makroekonomi dan implikasinya terhadap karakteristik/risiko reksa dana, khususnya RDPT, dengan sumber dan tanggal yang dapat ditelusuri.
- Monthly FFS & DCA Radar sebagai rangkuman edukatif perubahan penting FFS dan informasi biaya/promo APERD yang telah diverifikasi, tanpa memengaruhi ranking produk.
- Horizon Calibration sebagai pengingat/aktivitas edukatif untuk meninjau kembali horizon tujuan dan pemahaman risiko; bukan instruksi transaksi.
- Menyimpan hasil run yang relevan dengan referensi input dan versi formula agar riwayat analisis dapat dibuka ulang selama kebijakan retensi mengizinkan.
- Menyediakan label kualitas data, status freshness, tanggal data, sumber, asumsi, keterbatasan, dan label DEMO/SIMULASI.

### 4.2 Tidak termasuk dalam PB-23

- Mengelola entitlement FFS Lab, session lifecycle, atau kuota tiga sesi Plus; seluruhnya dimiliki PB-21.
- Mengelola harga, benefit package, status subscription, atau status entitlement subscription; seluruhnya dimiliki PB-15/PB-20.
- Mengubah, menormalisasi, atau memublikasikan source document dan snapshot FFS; seluruhnya dimiliki PB-22 dengan governance PB-30.
- Membuat atau mengubah master produk, MI, APERD, maupun katalog; dimiliki PB-24/PB-27.
- Membuat rekomendasi personal membeli, menjual, menahan, memilih produk tertentu, atau mengubah alokasi investasi pengguna.
- Membandingkan minimum pembelian, biaya transaksi, metode pembayaran, dan ketersediaan layanan antar-APERD untuk produk yang sama; perbandingan layanan Multi-APERD tersebut menjadi ruang lingkup PB-28. PB-23 membandingkan data FFS/karakteristik dan metrik produk, bukan layanan kanal APERD.
- Menjamin return, memproyeksikan hasil masa depan sebagai kepastian, atau menyajikan backtest sebagai prediksi.
- Menggunakan data NAV historis tanpa sumber, hak penggunaan, tanggal data, dan pemeriksaan kualitas yang disetujui.
- Menganggap snapshot FFS periodik otomatis cukup untuk simulasi DCA berfrekuensi harian/bulanan; DCA membutuhkan seri NAV per unit dengan granularitas memadai.
- Menjalankan auto-trading, menerima instruksi transaksi, memproses subscription/redemption, atau menyimpan dana investasi.
- Mengelola CMS umum untuk artikel/insight, editorial approval, user/admin RBAC, serta audit umum; reuse PB-30.
- Mengambil atau memublikasikan berita/insight makroekonomi tanpa sumber yang dapat diperiksa dan proses review konten yang berlaku.

## 5. Modul dan Aturan Fungsional

### 5.1 Performance Analyzer

- Menghitung kinerja berdasarkan observasi NAB per unit yang valid dan periode pilihan/tersedia.
- Menampilkan tanggal awal/akhir, NAV awal/akhir, jumlah observasi, sumber data, dan status kelengkapan.
- Return kumulatif dan annualized return hanya ditampilkan bila jumlah data dan durasi memenuhi metodologi yang disetujui.
- Periode, frekuensi observasi, annualization convention, pembulatan, dan formula version harus dapat ditelusuri.
- Dividen/distribusi, fee, atau aksi korporasi hanya disertakan jika data dan aturan penyesuaiannya tersedia serta telah disetujui; selain itu jelaskan bahwa kalkulasi berdasarkan seri NAV yang tersedia dan belum tentu mencakup seluruh faktor.

### 5.2 Risk Indicator

- Indikator baseline: volatility dan maximum drawdown, sejalan dengan ruang lingkup PRD.
- Risk-adjusted return/Sharpe dapat disajikan hanya bila seri return dan risk-free rate yang diperlukan tersedia, sumbernya disetujui, dan formula telah dikonfigurasi.
- Rumus, frekuensi sampling, annualization factor, period, dan data coverage wajib ditampilkan/diakses dalam detail metodologi.
- Sistem tidak boleh memberi label “aman”, “pasti cocok”, atau skor resmi kesesuaian investasi.
- Jika data tidak cukup, indikator diberi status `NOT_CALCULABLE` atau `PARTIAL`, bukan nol.

### 5.3 FFS Comparison

- Pengguna memilih produk yang tersedia dalam katalog PB-24; data FFS berasal dari snapshot PB-22 berstatus `PUBLISHED`.
- Perbandingan menampilkan komponen yang tersedia, periode/tanggal data setiap nilai, sumber, quality/freshness flag, dan metodologi.
- Komponen yang tidak sebanding atau berbeda periode ditandai; sistem tidak menyetarakan tanggal secara diam-diam.
- Kriteria tampilan/urutan bersifat transparan. Urutan tidak dipengaruhi sponsorship, komisi, atau referral.
- Produk tidak diberi ranking rekomendasi atau label “terbaik” secara otomatis.

### 5.4 Historical FFS Tracking

- Tracking dilakukan untuk produk yang sama berdasarkan dua atau lebih snapshot PB-22 yang telah dipublikasikan.
- Sistem menunjukkan nilai/perubahan pada komponen yang sama, tanggal snapshot pembanding, dan selisih absolut/relatif apabila definisi/unitnya sebanding.
- Komponen yang definisi, satuan, atau cakupannya berubah harus ditandai tidak comparable.
- Tidak ada interpolasi atau pengisian nilai yang hilang.

### 5.5 DCA Simulator

- Pengguna mengatur parameter simulasi seperti nominal kontribusi berkala, frekuensi, tanggal mulai/akhir atau horizon, produk, dan opsi biaya jika sumber biaya tersedia.
- Perhitungan berbasis seri NAV per unit historis, bukan hanya satu snapshot FFS.
- Pada setiap jadwal kontribusi, sistem menentukan tanggal valuasi dan NAV yang digunakan berdasarkan kebijakan tanggal yang telah dikonfigurasi dan ditampilkan.
- Output sekurang-kurangnya meliputi total kontribusi, unit yang terakumulasi, NAV valuasi akhir, nilai akhir historis, dan selisih nominal; metrik tambahan mengikuti metodologi yang disetujui.
- Hari libur/gap data ditangani oleh aturan tanggal valuasi yang terlihat; sistem tidak boleh melakukan interpolasi/forward-fill tersembunyi.
- Hasil merupakan simulasi historis/edukatif, bukan prediksi atau jaminan keuntungan masa depan.
- Jika data NAV historis tidak tersedia, tidak lengkap, atau tidak berhak digunakan, simulasi real tidak boleh dijalankan. Demo hanya boleh memakai dataset DEMO yang ditandai jelas.

### 5.6 Sonar Behavioral Guard dan Advanced Simulation

- Skenario penurunan pasar dan skenario lanjutan menggunakan asumsi/parameter yang terlihat oleh pengguna.
- Jika skenario memakai komposisi aset ilustratif, sistem harus menyebutkan bahwa komposisi tersebut bukan portofolio aktual pengguna.
- Besaran shock, batas input, dan formula ditentukan melalui konfigurasi yang disetujui; tidak boleh disembunyikan di client.
- Advanced Simulation hanya terbuka bila benefit tool-specific dari PB-15 mengizinkan dan FFS Lab session PB-21 masih valid.
- Hasil harus disajikan sebagai dampak hipotetis berdasarkan asumsi, bukan proyeksi pasar atau instruksi untuk melakukan transaksi.

### 5.7 Sonar Market Pulse, Monthly FFS & DCA Radar, dan Horizon Calibration

- Sonar Market Pulse menampilkan konten berkala/berdasarkan kondisi pasar yang menjelaskan konteks makroekonomi dan implikasi edukatifnya terhadap karakteristik/risiko reksa dana.
- Monthly FFS & DCA Radar menampilkan ringkasan perubahan FFS bulanan serta informasi biaya/promo APERD yang telah diverifikasi dan diberi sumber/tanggal.
- Horizon Calibration menampilkan pengingat atau materi review horizon tujuan dan pemahaman risiko; tidak menghasilkan instruksi transaksi personal.
- Konten, editorial owner/reviewer, status publikasi, sumber, tanggal, disclosure, dan pengarsipan dikelola melalui PB-30 content management; PB-23 hanya menyajikan serta mencatat referensi engagement minimum bila diperlukan.
- PRD menyebut nama “Monthly DCA & FFS Radar” dan “Monthly FFS & DCA Radar” untuk cakupan yang tampak serupa, serta dua deskripsi Horizon Calibration. Nama tampilan, cadence, dan perilaku reminder final perlu dikonfirmasi Product Owner. Baseline PB-23 memakai nama kerja “Monthly FFS & DCA Radar” dan satu kemampuan Horizon Calibration yang dapat dijadwalkan/ditampilkan sesuai konfigurasi.

## 6. Prinsip Data, Formula, dan Reproducibility

1. Snapshot FFS PB-22 dan seri NAV historis PB-23 adalah dua jenis input berbeda; jangan memperlakukan snapshot periodik sebagai seri harga harian.
2. Semua nilai input wajib memiliki product reference PB-24, tanggal data, source reference, environment, quality status, dan hak penggunaan yang sesuai.
3. Hasil kalkulasi wajib menyimpan `formula_version`, `methodology_code`, parameter input, fingerprint input, dan referensi snapshot/seri NAV yang digunakan.
4. Hasil yang memakai input tidak lengkap harus diberi status `PARTIAL`; hasil yang tidak memenuhi prasyarat diberi `NOT_CALCULABLE`.
5. Data DEMO/SANDBOX/LIVE tidak boleh dicampur dalam satu calculation run.
6. Angka keuangan dan persentase menggunakan tipe decimal/numeric; jangan menggunakan floating point sebagai penyimpanan nilai sumber.
7. Tidak ada zero-fill, interpolation, forward-fill, atau asumsi default tersembunyi untuk mengganti data yang hilang.
8. Setiap nilai hasil harus dapat ditelusuri ke input series/snapshot, tanggal/periode, sumber, formula, dan versi.
9. Data hasil run yang dipersistenkan bersifat immutable untuk audit/reproducibility; koreksi dilakukan dengan run baru.
10. Data sumber eksternal hanya digunakan sesuai hak penggunaan, kontrak, dan kebijakan penyimpanan yang berlaku.

## 7. Acceptance Criteria

Acceptance Criteria menggunakan format Given–When–Then. Validasi entitlement, kualitas input, environment, dan hasil perhitungan dilakukan di server; nilai yang dikirim browser bukan sumber kebenaran.

### A. Akses dan Entitlement

**AC-01 — FFS Lab session wajib aktif**
- **Given** pengguna tidak memiliki FFS Lab session aktif dari PB-21.
- **When** pengguna membuka salah satu tool PB-23 atau memanggil endpoint analisis secara langsung.
- **Then** sistem menolak permintaan dan tidak mengirim data analisis yang terlindungi.

**AC-02 — Kepemilikan session diverifikasi**
- **Given** session dimiliki user lain, sudah ditutup, atau telah kedaluwarsa.
- **When** pengguna meminta tool PB-23.
- **Then** sistem menolak akses tanpa membocorkan detail session pihak lain.

**AC-03 — Benefit tool-specific diverifikasi**
- **Given** pengguna memiliki session FFS Lab, tetapi benefit paket tidak mengizinkan tool tertentu.
- **When** pengguna membuka tool tersebut.
- **Then** sistem menolak akses dengan reason code yang sesuai dan tidak mengandalkan flag entitlement dari client.

**AC-04 — Plus dan Premium mengikuti benefit aktual**
- **Given** pengguna memiliki paket Plus atau Premium.
- **When** sistem mengevaluasi akses tool PB-23.
- **Then** sistem mengacu pada benefit version PB-15 dan session/kuota PB-21; nama paket saja tidak cukup untuk memberikan akses.

**AC-05 — Subscription yang tidak lagi aktif ditolak**
- **Given** subscription/period tidak memenuhi validasi PB-20 atau session tidak berlaku.
- **When** pengguna melanjutkan analisis.
- **Then** PB-23 tidak menjalankan tool dan meminta proses akses ulang melalui PB-21.

### B. Performance Analyzer dan Risk Indicator

**AC-06 — Periode analisis harus valid**
- **Given** pengguna memilih periode awal dan akhir.
- **When** sistem menerima permintaan analisis.
- **Then** sistem memvalidasi urutan tanggal, batas data yang tersedia, dan metodologi yang didukung sebelum kalkulasi.

**AC-07 — Input NAV harus bersumber dan terverifikasi**
- **Given** seri NAV memiliki source, environment, serta status kualitas yang memenuhi kebijakan.
- **When** Performance Analyzer dijalankan.
- **Then** sistem menggunakan observasi yang valid dan menampilkan sumber, tanggal data, jumlah observasi, serta freshness.

**AC-08 — Data tidak cukup tidak menghasilkan angka palsu**
- **Given** seri NAV kosong, terlalu pendek, memiliki gap kritis, atau tidak memenuhi minimum observations.
- **When** analisis dijalankan.
- **Then** hasil diberi status `NOT_CALCULABLE` atau `PARTIAL` dengan alasan; sistem tidak mengisi nol atau membuat estimasi.

**AC-09 — Return kumulatif dapat ditelusuri**
- **Given** tersedia NAV awal dan akhir yang valid dalam periode pilihan.
- **When** return kumulatif dihitung.
- **Then** hasil menyimpan input NAV, tanggal, formula/methodology version, dan hasil pembulatan yang diterapkan.

**AC-10 — Annualized return mengikuti eligibility**
- **Given** periode dan data memenuhi ketentuan minimum annualization yang dikonfigurasi.
- **When** annualized return diminta.
- **Then** sistem menghitung menggunakan convention yang disetujui dan menampilkan periode serta metodologinya; jika tidak memenuhi, nilai ditandai `NOT_CALCULABLE`.

**AC-11 — Volatility memiliki sampling dan annualization yang jelas**
- **Given** observasi return memenuhi kebutuhan formula volatilitas.
- **When** Risk Indicator dijalankan.
- **Then** sistem menyimpan metode return, frekuensi sampling, annualization factor, formula version, dan jumlah observasi.

**AC-12 — Maximum drawdown memakai urutan observasi**
- **Given** terdapat seri NAV yang cukup dan valid.
- **When** maximum drawdown dihitung.
- **Then** sistem menggunakan urutan tanggal observasi dan mencatat periode peak/trough yang mendasari hasil.

**AC-13 — Risk-adjusted metric memerlukan risk-free input**
- **Given** pengguna meminta Sharpe atau metrik risk-adjusted yang memerlukan risk-free rate.
- **When** seri risk-free rate yang disetujui tidak tersedia atau tidak sepadan periodenya.
- **Then** sistem menampilkan `NOT_CALCULABLE` dan alasan, bukan menggunakan angka default tersembunyi.

**AC-14 — Hasil analisis historis bukan prediksi**
- **Given** hasil performance/risk ditampilkan kepada pengguna.
- **When** UI menyajikan angka, grafik, atau insight.
- **Then** periode, tanggal data, disclaimer kinerja masa lalu, dan batasan metodologi ditampilkan sesuai kebutuhan.

### C. FFS Comparison

**AC-15 — Produk comparison harus valid**
- **Given** pengguna memilih dua atau lebih produk dari katalog.
- **When** comparison dijalankan.
- **Then** sistem memvalidasi seluruh referensi produk ke PB-24 dan tidak menerima product identity arbitrer dari client.

**AC-16 — Snapshot harus published dan cocok produk**
- **Given** setiap produk memiliki snapshot PB-22.
- **When** comparison dibuat.
- **Then** setiap snapshot harus berstatus `PUBLISHED`, environment cocok, dan terhubung ke produk yang benar.

**AC-17 — Data periode tidak sebanding diberi tanda**
- **Given** tanggal/periode snapshot atau observasi antarproduk berbeda.
- **When** hasil comparison ditampilkan.
- **Then** sistem menampilkan ketidaksebandingan secara eksplisit dan tidak menyetarakan periode secara diam-diam.

**AC-18 — Komponen missing/partial tidak diimputasi**
- **Given** satu produk tidak memiliki komponen tertentu.
- **When** perbandingan ditampilkan.
- **Then** sel ditampilkan sebagai missing/unavailable/partial sesuai status sumber, bukan angka nol atau nilai dari sumber lain.

**AC-19 — Metodologi comparison transparan**
- **Given** hasil perbandingan memuat metrik turunan atau pengurutan tampilan.
- **When** pengguna membuka detail metodologi.
- **Then** sistem menampilkan field, periode, metode, tanggal sumber, dan versi kalkulasi yang relevan.

**AC-20 — Ranking tidak dipengaruhi kepentingan komersial**
- **Given** terdapat sponsor, referral fee, atau kemitraan pada produk/APERD.
- **When** hasil comparison diurutkan atau disajikan.
- **Then** faktor komersial tidak boleh menjadi faktor tersembunyi yang mengubah urutan atau hasil comparison.

**AC-21 — Hasil comparison dapat direproduksi**
- **Given** pengguna menjalankan comparison yang berhasil.
- **When** hasil disimpan.
- **Then** sistem mencatat seluruh product/snapshot reference, parameter, environment, formula version, input fingerprint, dan waktu run.

### D. Historical FFS Tracking

**AC-22 — Tracking minimal dua snapshot**
- **Given** produk memiliki dua atau lebih snapshot FFS published.
- **When** pengguna meminta Historical FFS Tracking.
- **Then** sistem menggunakan snapshot milik product yang sama dan menampilkan tanggal pembanding.

**AC-23 — Tracking hanya membandingkan komponen compatible**
- **Given** kode metric, satuan, atau definisi komponen berubah antar-snapshot.
- **When** delta dihitung.
- **Then** sistem menandai komponen `NOT_COMPARABLE` dan menjelaskan sebabnya.

**AC-24 — Delta memiliki asal nilai**
- **Given** dua nilai komponen comparable tersedia.
- **When** sistem menampilkan perubahan absolut/persentase.
- **Then** kedua nilai, tanggal snapshot, satuan, formula, dan referensi snapshot dapat ditelusuri.

**AC-25 — Snapshot historis tidak tersedia**
- **Given** produk hanya memiliki satu snapshot atau tidak memiliki snapshot published.
- **When** tracking diminta.
- **Then** sistem menampilkan empty/insufficient-history state dan tidak membuat data historis sintetis.

**AC-26 — Perubahan source tidak mengubah snapshot lampau**
- **Given** snapshot terdahulu telah dipublikasikan dan digunakan dalam run.
- **When** data baru diterima.
- **Then** sistem membuat referensi snapshot baru dan mempertahankan input run lama untuk audit.

### E. DCA Simulator

**AC-27 — Parameter DCA harus lengkap dan valid**
- **Given** pengguna mengisi produk, kontribusi berkala, frekuensi, dan rentang simulasi.
- **When** pengguna menjalankan simulator.
- **Then** sistem memvalidasi nominal positif, tanggal, frekuensi, currency, dan parameter wajib sesuai konfigurasi.

**AC-28 — DCA menggunakan historical NAV series**
- **Given** seri NAB per unit historis yang sah dan cukup tersedia untuk periode simulasi.
- **When** DCA Simulator dijalankan.
- **Then** sistem menggunakan data NAV series dengan referensi tanggal, sumber, dan environment yang konsisten.

**AC-29 — Snapshot FFS saja tidak dianggap time series**
- **Given** yang tersedia hanya satu atau beberapa snapshot periodik tanpa seri NAV yang memadai.
- **When** pengguna meminta simulasi DCA real.
- **Then** sistem menolak kalkulasi real atau menawarkan dataset DEMO yang secara jelas diberi label simulasi.

**AC-30 — Jadwal kontribusi memiliki tanggal valuasi yang terlihat**
- **Given** jadwal kontribusi jatuh pada hari tanpa observasi NAV.
- **When** sistem menentukan NAV pembelian ilustratif.
- **Then** sistem menerapkan kebijakan tanggal valuasi yang telah dikonfigurasi, menampilkan tanggal yang benar-benar digunakan, dan menandai gap yang melampaui batas.

**AC-31 — Perhitungan unit dan kontribusi konsisten**
- **Given** nominal kontribusi dan NAV yang valid tersedia pada setiap tanggal valuasi.
- **When** simulasi dijalankan.
- **Then** sistem menghitung unit per kontribusi, akumulasi unit, total kontribusi, dan nilai akhir dengan decimal precision yang disetujui.

**AC-32 — Biaya hanya disertakan jika data valid**
- **Given** biaya relevan tidak tersedia atau tidak memiliki tanggal/metodologi.
- **When** hasil DCA ditampilkan.
- **Then** biaya tidak boleh diasumsikan nol tanpa disclosure; sistem menyebutkan apakah hasil gross/excludes fees dan taxes atau biaya yang valid benar-benar disertakan.

**AC-33 — Output DCA bersifat historis/edukatif**
- **Given** simulasi selesai.
- **When** hasil ditampilkan.
- **Then** UI menyatakan periode historis yang digunakan, asumsi, sumber, dan bahwa hasil tidak menjamin masa depan.

**AC-34 — Hasil DCA disimpan untuk reproduksi**
- **Given** simulasi selesai atau gagal karena data quality.
- **When** sistem menyimpan run.
- **Then** sistem mencatat parameter, formula version, data series references/fingerprint, result status, dan timestamp.

**AC-35 — Hasil DEMO tidak bercampur dengan LIVE**
- **Given** simulasi menggunakan dataset DEMO.
- **When** hasil disimpan atau ditampilkan.
- **Then** seluruh output diberi label DEMO/SIMULASI dan tidak dapat digunakan sebagai data live.

### F. Sonar Behavioral Guard dan Advanced Simulation

**AC-36 — Scenario menggunakan parameter yang terlihat**
- **Given** pengguna memilih skenario atau mengubah parameter shock.
- **When** simulasi dijalankan.
- **Then** sistem menampilkan parameter, sumber asumsi, dan versi scenario template yang digunakan.

**AC-37 — Alokasi ilustratif bukan portofolio aktual**
- **Given** scenario memakai contoh asset allocation.
- **When** hasil ditampilkan.
- **Then** UI menyatakan bahwa allocation bersifat ilustratif kecuali secara eksplisit berasal dari data yang sah dan memiliki konteks.

**AC-38 — Batas input ditetapkan server-side**
- **Given** pengguna mengirim nilai di luar rentang konfigurasi skenario.
- **When** sistem menerima request.
- **Then** request ditolak/ditahan dengan validasi; batas tidak hanya ditegakkan di browser.

**AC-39 — Advanced Simulation mengikuti benefit package**
- **Given** pengguna membuka Advanced Simulation.
- **When** PB-23 mengevaluasi akses.
- **Then** sistem memeriksa benefit tool-specific PB-15 dan session PB-21; Plus hanya mendapat hak sesuai limit yang dikonfigurasi dan Premium sesuai full access selama aktif.

**AC-40 — Skenario tidak menjadi prediksi**
- **Given** scenario berhasil dijalankan.
- **When** hasil ditampilkan.
- **Then** label hipotetis, parameter shock, keterbatasan, dan disclaimer edukatif terlihat; tidak ada janji hasil atau instruksi transaksi.

**AC-41 — Scenario run dapat ditelusuri**
- **Given** user menyimpan/menghasilkan scenario run.
- **When** run dipersistenkan.
- **Then** sistem menyimpan user/session reference, scenario type/version, input, output, environment, dan waktu run.

**AC-42 — Scenario tidak mengakses portofolio/APERD secara implisit**
- **Given** scenario berjalan tanpa integrasi yang disetujui untuk data portofolio aktual.
- **When** simulasi dimulai.
- **Then** sistem hanya memakai input ilustratif atau data yang secara eksplisit dipilih dan diizinkan; tidak mengklaim telah membaca kepemilikan investasi pengguna.

**AC-43 — Feature unavailable ditangani aman**
- **Given** scenario template atau engine tidak tersedia.
- **When** pengguna menjalankan Advanced Simulation/Sonar.
- **Then** sistem menampilkan status unavailable dan tidak membuat hasil substitusi yang tidak tervalidasi.

### G. Sonar Market Pulse, Radar, dan Horizon Calibration

**AC-44 — Sonar Market Pulse hanya menampilkan konten published**
- **Given** konten telah dikelola dan disetujui melalui PB-30.
- **When** pengguna membuka Sonar Market Pulse.
- **Then** hanya konten berstatus published/approved yang sesuai entitlement dan environment ditampilkan.

**AC-45 — Insight menyertakan sumber dan waktu**
- **Given** insight memuat data atau peristiwa makroekonomi.
- **When** insight ditampilkan.
- **Then** sumber, tanggal peristiwa/data, tanggal publikasi/update, dan disclosure terlihat.

**AC-46 — Monthly FFS & DCA Radar memakai input terverifikasi**
- **Given** Radar menyajikan perubahan FFS atau biaya/promo APERD.
- **When** rangkuman ditampilkan.
- **Then** setiap informasi dapat ditelusuri ke snapshot/sumber yang dipublikasikan dan verifikasi partner yang berlaku; sponsor tidak memengaruhi ranking.

**AC-47 — Horizon Calibration bersifat edukatif**
- **Given** pengguna membuka materi/pengingat Horizon Calibration.
- **When** konten ditampilkan.
- **Then** pengguna diarahkan untuk meninjau horizon dan pemahaman risiko tanpa instruksi beli/jual atau penyesuaian portfolio otomatis.

**AC-48 — Konten yang ditarik tidak disajikan sebagai insight aktif**
- **Given** PB-30 mengubah status konten menjadi withdrawn/archived.
- **When** feed diperbarui.
- **Then** konten tidak lagi tampil sebagai insight aktif; histori referensi tetap mengikuti retention/audit policy.

### H. Keamanan, Data Integrity, dan Governance

**AC-49 — Environment harus terisolasi**
- **Given** request berasal dari environment tertentu.
- **When** sistem mengambil snapshot, NAV series, run, atau scenario.
- **Then** hanya data dengan environment yang cocok digunakan.

**AC-50 — Kalkulasi idempotent pada request retry**
- **Given** request yang sama dikirim ulang dengan idempotency key dan input fingerprint sama.
- **When** sistem memproses retry.
- **Then** sistem tidak membuat run ganda yang tidak disengaja dan mengembalikan run yang sesuai.

**AC-51 — Result yang selesai bersifat immutable**
- **Given** analysis/simulation run berstatus completed.
- **When** formula atau source dataset berubah.
- **Then** hasil lama tidak diubah; kalkulasi ulang menghasilkan run/version baru.

**AC-52 — Data sumber eksternal mengikuti source governance**
- **Given** seri NAV atau data makro berasal dari pihak eksternal.
- **When** sistem menyimpan atau menggunakannya.
- **Then** source reference, rights/approval status, collection time, data_as_of, dan environment dicatat.

**AC-53 — Output tidak menjadi nasihat personal atau jaminan return**
- **Given** semua output PB-23 tampil pada UI/export.
- **When** pengguna membaca hasil.
- **Then** disclaimer, asumsi, keterbatasan, dan konteks edukatif disampaikan dan tidak ada rekomendasi buy/sell personal.

**AC-54 — Penghapusan dan retensi mengikuti policy**
- **Given** user mengajukan permintaan penghapusan atau data mencapai retention limit.
- **When** permintaan diproses.
- **Then** sistem mengikuti kebijakan retensi, legal basis, audit, dan data protection yang dikelola PB-30 tanpa menghapus source records yang wajib dipertahankan secara tidak sah.

## 8. Business Rules

| ID | Business Rule |
|---|---|
| BR-PB23-01 | Setiap tool PB-23 wajib memiliki FFS Lab session valid dari PB-21. |
| BR-PB23-02 | Tool-specific entitlement wajib dibaca dari package benefit PB-15; PB-23 tidak meng-hardcode harga/paket sebagai satu-satunya dasar akses. |
| BR-PB23-03 | Data FFS terstruktur berasal dari snapshot `PUBLISHED` milik PB-22. |
| BR-PB23-04 | Perhitungan time-series menggunakan approved historical NAV series dengan granularitas yang memadai. |
| BR-PB23-05 | Setiap result menyimpan formula/methodology version dan referensi input. |
| BR-PB23-06 | Missing/insufficient/unverified data tidak boleh diisi nol atau diestimasi secara diam-diam. |
| BR-PB23-07 | Data DEMO, SANDBOX, dan LIVE dipisahkan. |
| BR-PB23-08 | Historical performance tidak menjamin performance masa depan. |
| BR-PB23-09 | Comparison harus transparan, comparable, dan tidak bias sponsor/komisi. |
| BR-PB23-10 | DCA adalah historical/educational simulation, bukan forecast atau instruksi transaksi. |
| BR-PB23-11 | Scenario Guard/Advanced menggunakan asumsi eksplisit dan bukan portofolio aktual kecuali sumbernya secara sah tersedia. |
| BR-PB23-12 | Sonar Market Pulse dan insight berkala menggunakan konten published/reviewed dari PB-30 dengan sumber/tanggal. |
| BR-PB23-13 | Hasil completed immutable; koreksi atau kalkulasi ulang membuat run baru. |
| BR-PB23-14 | PB-23 tidak menerima atau mengelola dana investasi dan tidak memproses subscription/redemption reksa dana. |

## 9. Dependencies, Open Decisions, dan Risiko

### 9.1 Dependencies

- PB-15: package version dan benefit key untuk FFS Lab, Advanced Simulation, Sonar Premium Insight, serta batas tool-specific lainnya.
- PB-20: subscription status dan period yang valid, disajikan melalui service PB-21.
- PB-21: session, access decision, session ownership, dan kuota FFS Lab.
- PB-22: published FFS snapshots, normalized metrics, allocation, holdings, quality status, dan provenance.
- PB-24: product identity/reference.
- PB-30: source registry/rights, content CMS, review workflow, RBAC, audit, retention, feature configuration, dan governance.

### 9.2 Open Decisions yang Harus Ditutup Sebelum Production

1. Daftar benefit key final untuk Performance Analyzer, Risk Indicator, FFS Comparison, Historical FFS Tracking, DCA Simulator, Sonar Behavioral Guard, Sonar Market Pulse, dan Advanced Simulation pada PB-15.
2. Penyedia seri historical NAV per unit, hak penggunaan, granularitas, frekuensi update, cakupan produk, quality threshold, dan SLA.
3. Formula resmi: return, annualization, volatility, maximum drawdown, risk-adjusted return, pembulatan, dan minimum observations.
4. Risk-free rate source dan methodology jika Sharpe/risk-adjusted return ditampilkan.
5. Kebijakan tanggal valuasi DCA saat tanggal kontribusi tidak memiliki NAV observation, serta toleransi data gap.
6. Apakah simulasi DCA memasukkan biaya, pajak, distribusi, dan penyesuaian lainnya; data yang tidak tersedia wajib diungkapkan.
7. Batas jumlah produk, jumlah snapshot, rentang waktu maksimum, export, dan retention run.
8. Nama/cadence final Monthly FFS & DCA Radar dan trigger Horizon Calibration karena PRD memuat penamaan/deskripsi duplikat.
9. Apakah Plus mendapat akses Sonar Behavioral Guard dan content Sonar tertentu, atau benefit tersebut hanya tersedia pada Premium.
10. Konfigurasi batas shock skenario, template advanced simulation, dan governance review formula.

### 9.3 Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Historical NAV tidak tersedia/berlisensi | Performance/DCA tidak dapat dihitung valid | Source readiness gate; gunakan hanya data berhak; DEMO terpisah. |
| Metodologi perhitungan tidak seragam | Hasil salah tafsir/tidak comparable | Formula registry, versioning, documented tests, reviewer sign-off. |
| Perbedaan tanggal snapshot | Comparison menyesatkan | Tampilkan data_as_of, mismatch indicator, dan aturan alignment. |
| Missing values dianggap nol | Hasil analisis bias | Explicit status dan nullable values; no silent imputation. |
| Benefit package tidak didefinisikan | Akses salah diberikan | Finalize PB-15 benefit keys; server-side entitlement. |
| Konten makro tidak tepat waktu/sumber | Pengguna salah memahami kondisi pasar | Editorial review, source/date, correction/withdrawal workflow PB-30. |
| Output dianggap rekomendasi personal | Risiko konsumen/regulasi | Bahasa edukatif, disclaimer, product/legal review, tanpa call-to-action transaksi. |
| Data DEMO tercampur LIVE | Informasi menyesatkan | Strict environment partitioning dan visible labels. |

## 10. Definition of Done

PB-23 dinyatakan selesai jika:

1. Satu User Story utama dan seluruh AC disepakati Product Owner.
2. Access check PB-21 dan benefit check PB-15 berjalan server-side.
3. Source dan quality contract dari PB-22 tersedia dan diuji.
4. Data historical NAV yang dibutuhkan memiliki sumber/hak penggunaan/quality threshold atau tool terkait dibatasi ke DEMO.
5. Formula dan metodologi dikonfigurasi, diberi versi, diuji dengan test cases, dan ditinjau pihak yang berwenang.
6. Analysis/comparison/tracking/simulation run dapat ditelusuri ke input, formula, environment, dan waktu.
7. Data missing, partial, stale, mismatch, dan unavailable ditangani eksplisit.
8. Sonar content menggunakan PB-30 approval workflow.
9. Tidak ada rekomendasi beli/jual personal atau jaminan hasil.
10. Unit, integration, authorization, idempotency, data quality, dan regression tests lulus.

## 11. Catatan Implementasi

- Satu PB tetap satu main User Story; subtools bukan User Story terpisah.
- Formula registry dan package benefit harus dikelola secara terpusat agar tidak berbeda antarhalaman.
- Run calculation dilakukan server-side; jangan mempercayai kalkulasi JavaScript browser sebagai hasil resmi.
- Untuk large NAV series, gunakan pagination/range query, database index/partition yang tepat, dan asynchronous worker bila benchmark menunjukkan kebutuhan.
- `JSONB` hanya untuk parameter/output detail yang bervariasi dan berversi; field kunci (user, product, date, value, status, environment, source, version) tetap typed/relational.
- API contract PB-23 perlu memakai snapshot/data reference dari PB-22 tanpa menyalin product/FSS master.
- Batas jumlah produk, data gap, input shock, dan retensi belum ditetapkan dalam PRD; konfigurasi final memerlukan keputusan PO/Compliance/Engineering.
