# US-22: User Story — FFS Explorer & Interactive Breakdown

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-22 |
| ID Product Backlog | PB-22 |
| Nama fitur | FFS Explorer & Interactive Breakdown |
| Urutan prioritas | 23 dari 30 |
| Prioritas | Should |
| Fase | Phase 2 |
| Epic/Kelompok | Orca FFS Lab, Analysis & Simulation |
| Aktor utama | Registered User dengan akses FFS Lab yang valid |
| Aktor pendukung | OrcaPedia System, PB-21 Access & Session Service, PB-24 Product Catalogue, PB-30 Admin/Data Governance |
| Keputusan database | Perlu — 5 entitas baru |
| Dokumen terkait | PRD §2.1, §5.1, §5.6, §5.7, §6.1–§6.2, §7.6, §8.3–§8.7; BR-36–BR-43; US/UF/DT-21, PB-23, PB-24, PB-25, PB-30 |

## 2. User Story Utama

**Sebagai pengguna OrcaPedia yang memiliki akses FFS Lab, saya ingin mengeksplorasi komponen Fund Fact Sheet (FFS) secara interaktif beserta penjelasan, sumber, dan tanggal datanya, agar saya dapat memahami informasi dan karakteristik reksa dana berdasarkan dokumen yang dapat ditelusuri.**

Satu PB ini direpresentasikan oleh satu User Story utama. Pemilihan snapshot, eksplorasi komponen, tampilan penjelasan, penanganan data tidak lengkap, dan akses dokumen sumber merupakan Acceptance Criteria dari User Story yang sama.

## 3. Deskripsi dan Tujuan

PB-22 menyediakan lapisan eksplorasi FFS di dalam Orca FFS Lab. Pengguna membuka satu produk reksa dana, memilih dokumen/snapshot FFS yang tersedia, lalu mengeksplorasi informasi yang benar-benar tercatat dalam sumber. Komponen utama meliputi NAB/NAB per unit, AUM, Expense Ratio, Top Holdings, Asset Allocation, benchmark, serta informasi lain yang secara eksplisit tersedia pada FFS.

Setiap nilai perlu dapat ditelusuri ke sumber dan tanggal data. Sistem menjelaskan arti komponen dalam bahasa edukatif, menampilkan status kelengkapan/kesegaran data, dan tidak mengisi nilai yang kosong menggunakan estimasi.

### Tujuan

1. Membantu pengguna memahami struktur dan isi FFS tanpa harus menafsirkan seluruh dokumen PDF sendiri.
2. Menyajikan komponen FFS secara terstruktur, konsisten, dan dapat ditelusuri.
3. Menjelaskan istilah keuangan dengan definisi dan cara membaca yang tidak bersifat rekomendasi personal.
4. Menjaga integritas informasi melalui sumber, tanggal data, versi snapshot, dan status verifikasi.
5. Menjadi sumber data FFS terstruktur bagi fitur analisis PB-23 tanpa mengambil alih proses analisis PB-23.

## 4. Ruang Lingkup dan Batas Fitur

### 4.1 Termasuk dalam PB-22

- Membuka FFS Explorer dari workspace FFS Lab yang disetujui PB-21.
- Memilih satu produk yang telah tersedia pada referensi katalog PB-24.
- Menampilkan daftar dokumen/snapshot FFS yang dipublikasikan dan dapat digunakan.
- Menampilkan data FFS terstruktur, antara lain:
  - NAB per unit dan/atau total NAB apabila tercantum;
  - AUM;
  - Expense Ratio;
  - nama benchmark apabila tercantum;
  - Top Holdings beserta bobot/komposisi yang dipublikasikan;
  - Asset Allocation beserta bobot alokasi;
  - informasi faktual lain yang secara eksplisit tercantum dalam FFS dan dikonfigurasi untuk ditampilkan.
- Navigasi interaktif antar-komponen, kategori, dan detail penjelasan.
- Menampilkan definisi, satuan, konteks, dan panduan membaca setiap komponen.
- Menampilkan tanggal data, periode laporan, sumber, status verifikasi, serta referensi halaman dokumen bila tersedia.
- Menyajikan satu snapshot pada satu waktu. Pengguna dapat memilih snapshot historis satu per satu apabila tersedia.
- Membuka dokumen sumber resmi atau dokumen yang telah disimpan secara sah, jika akses dokumen diizinkan.
- Menampilkan kondisi data tidak tersedia, parsial, usang, atau belum diverifikasi.
- Menyediakan data snapshot yang terstruktur untuk konsumsi PB-23.

### 4.2 Tidak termasuk dalam PB-22

- Menghitung volatilitas, drawdown, Sharpe ratio, risk-adjusted return, atau indikator analisis lain.
- Menghitung, memberi skor, atau mengurutkan kualitas/kelayakan produk.
- Membandingkan dua atau lebih produk atau beberapa snapshot secara berdampingan.
- Historical FFS Tracking sebagai analisis perubahan antarperiode.
- DCA Simulator, Sonar Behavioral Guard, Sonar Market Pulse, Monthly DCA & FFS Radar, Horizon Calibration, atau Advanced Simulation.
- Memberikan rekomendasi membeli/menjual/menahan atau alokasi investasi personal.
- Mengubah data katalog, identitas produk, atau pemetaan APERD milik PB-24/PB-27.
- Mengambil alih pengelolaan dokumen dan persetujuan admin umum PB-30.
- Menganggap data FFS tersedia untuk seluruh produk atau selalu mutakhir.

## 5. Komponen FFS dan Aturan Penyajian

| Komponen | Informasi yang dapat ditampilkan | Batas interpretasi |
|---|---|---|
| NAB / NAB per unit | Nilai, tanggal posisi, mata uang/satuan bila dicantumkan | Bukan prediksi nilai masa depan atau sinyal transaksi. |
| Total NAB | Total nilai aktiva bersih dana apabila tercantum | Tidak boleh disamakan dengan AUM apabila definisi sumber berbeda. |
| AUM | Nilai dana kelolaan dan tanggal posisi | Perubahan AUM tidak otomatis berarti kualitas produk meningkat/menurun. |
| Expense Ratio | Rasio biaya sesuai angka/periode dalam FFS | Tidak dihitung ulang tanpa metodologi dan sumber yang disepakati. |
| Top Holdings | Nama instrumen/issuer, urutan, bobot, dan informasi tambahan yang tersedia | Daftar hanya merepresentasikan snapshot dan cakupan yang dipublikasikan. |
| Asset Allocation | Kategori aset dan bobot alokasi | Jumlah persentase dapat tidak tepat 100% karena pembulatan, kategori lain, atau data tidak lengkap; jangan mengoreksi diam-diam. |
| Benchmark | Nama benchmark dan keterangan sumber jika ada | PB-22 tidak menilai performa relatif terhadap benchmark. |
| Data kinerja yang tercantum | Angka, periode, dan tanggal sesuai FFS, bila diaktifkan sebagai komponen faktual | Tidak dihitung/diinterpretasikan sebagai analisis performa; analisis periode masuk PB-23. |

Definisi, label, satuan, dan teks penjelasan harus dikelola sebagai metadata komponen yang berversi/terkontrol. Untuk implementasi awal, metadata penjelasan dapat disediakan melalui konfigurasi aplikasi atau konten yang dikelola PB-30; PB-22 tidak boleh membuat duplikasi sistem CMS tanpa keputusan produk.

## 6. Prinsip Data dan Kualitas Informasi

1. Setiap snapshot yang dipublikasikan harus terhubung ke satu produk dan minimal satu dokumen/sumber yang dapat ditelusuri.
2. Sumber utama adalah FFS atau kanal resmi Manajer Investasi/pihak yang berwenang; sumber lain hanya boleh digunakan setelah disetujui sesuai governance.
3. Setiap snapshot menyimpan `data_as_of`, waktu pengumpulan/ingest, periode laporan bila ada, versi, sumber, dan status publikasi.
4. Data demo/mock harus diberi label **SIMULASI/DEMO** yang terlihat dan tidak boleh tampak sebagai informasi aktual.
5. Nilai yang tidak ditemukan pada sumber disimpan sebagai tidak tersedia/null, bukan diperkirakan atau diambil dari produk lain.
6. Data parsial harus diberi penanda; komponen yang tersedia tetap dapat ditampilkan dengan penjelasan keterbatasan.
7. Data yang melewati batas kesegaran yang dikonfigurasi harus diberi label `OUTDATED`/`NEEDS_UPDATE`, tetap menampilkan tanggal aslinya, dan tidak boleh diberi kesan sebagai data terkini.
8. Ambang umur data tidak ditetapkan secara universal dalam PRD; kebijakan freshness harus dikonfigurasi dan disetujui Product/Compliance per jenis data.
9. Snapshot yang ditolak, draft, atau belum dipublikasikan tidak boleh terlihat oleh pengguna umum.
10. Snapshot yang sudah dipublikasikan bersifat immutable. Koreksi dibuat sebagai versi/snapshot baru agar histori dan audit dapat ditelusuri.
11. Perubahan format, satuan, atau struktur data sumber harus ditangani sebagai validasi; sistem tidak boleh melakukan konversi yang ambigu.
12. Setiap angka ditampilkan bersama label, satuan, tanggal/periode relevan, dan konteks sumber agar tidak disalahartikan.

## 7. Acceptance Criteria

Acceptance Criteria menggunakan Given–When–Then. Pemeriksaan akses, data, dan status sumber dilakukan oleh server; UI hanya menyajikan hasil otoritatif.

### A. Akses FFS Explorer dan pemilihan produk/snapshot

**AC-01 — Akses harus melalui FFS Lab yang berhak**
- **Given** pengguna belum memiliki sesi FFS Lab aktif dan valid dari PB-21.
- **When** pengguna mencoba membuka endpoint atau halaman FFS Explorer.
- **Then** sistem menolak permintaan dan meminta pengguna membuka FFS Lab melalui alur PB-21; tidak ada data FFS terlindungi yang dikirim.

**AC-02 — Session owner dan status divalidasi**
- **Given** session FFS Lab dimiliki pengguna lain, sudah berakhir, atau tidak berstatus aktif.
- **When** pengguna meminta data Explorer.
- **Then** sistem menolak akses tanpa membocorkan isi atau metadata sensitif session pihak lain.

**AC-03 — Produk harus berasal dari katalog yang valid**
- **Given** pengguna memilih product ID.
- **When** PB-22 menerima permintaan Explorer.
- **Then** sistem memvalidasi referensi produk ke PB-24 dan tidak membuat produk baru dari input client.

**AC-04 — Produk tidak dikenal atau tidak tersedia**
- **Given** product ID tidak ditemukan, dinonaktifkan, atau tidak mempunyai referensi yang valid.
- **When** pengguna meminta daftar snapshot.
- **Then** sistem menampilkan status produk tidak tersedia dan tidak menampilkan snapshot produk lain sebagai pengganti.

**AC-05 — Daftar snapshot hanya berisi versi yang layak ditampilkan**
- **Given** produk mempunyai snapshot dengan status `PUBLISHED` dan snapshot lain berstatus `DRAFT`, `VALIDATING`, `REJECTED`, atau `ARCHIVED`.
- **When** pengguna membuka daftar snapshot.
- **Then** sistem hanya menampilkan snapshot yang dipublikasikan dan diizinkan untuk konsumsi pengguna.

**AC-06 — Snapshot dipilih secara eksplisit**
- **Given** tersedia lebih dari satu snapshot yang dipublikasikan.
- **When** pengguna memilih salah satu tanggal/periode laporan.
- **Then** sistem menampilkan satu snapshot terpilih dan tanggal/periode sumbernya secara jelas; tidak menggabungkan nilai dari snapshot yang berbeda.

**AC-07 — Tidak ada snapshot yang tersedia**
- **Given** produk belum memiliki snapshot FFS yang dipublikasikan.
- **When** pengguna membuka Explorer.
- **Then** sistem menampilkan empty state yang menjelaskan data belum tersedia tanpa membuat nilai placeholder seolah-olah faktual.

### B. Penampilan komponen FFS

**AC-08 — Komponen NAB/NAB per unit**
- **Given** snapshot memiliki nilai NAB per unit dan/atau total NAB yang tervalidasi.
- **When** pengguna membuka komponen NAB.
- **Then** sistem menampilkan nilai tepat sebagaimana sumber, label, satuan/mata uang, tanggal data, dan referensi sumber yang tersedia.

**AC-09 — Komponen AUM**
- **Given** snapshot memiliki nilai AUM yang tervalidasi.
- **When** pengguna membuka komponen AUM.
- **Then** sistem menampilkan nilai, satuan/mata uang, tanggal posisi, dan penjelasan bahwa AUM adalah nilai dana kelolaan sesuai definisi sumber.

**AC-10 — Komponen Expense Ratio**
- **Given** snapshot mencantumkan Expense Ratio.
- **When** pengguna membuka komponen Expense Ratio.
- **Then** sistem menampilkan angka, satuan persen, periode/metodologi jika dinyatakan sumber, dan penjelasan edukatif tanpa menyimpulkan biaya personal atau kualitas produk.

**AC-11 — Top Holdings**
- **Given** snapshot mencantumkan daftar Top Holdings.
- **When** pengguna membuka komponen tersebut.
- **Then** sistem menampilkan nama instrumen/issuer, urutan atau ranking sumber, bobot apabila tersedia, dan tanggal snapshot; data yang tidak ada tidak direkayasa.

**AC-12 — Asset Allocation**
- **Given** snapshot mencantumkan kategori alokasi aset dan bobot.
- **When** pengguna membuka komponen Asset Allocation.
- **Then** sistem menampilkan kategori dan persentase sesuai sumber, serta menunjukkan tanggal snapshot dan catatan apabila angka dibulatkan/parsial.

**AC-13 — Benchmark**
- **Given** snapshot mencantumkan benchmark.
- **When** pengguna membuka komponen benchmark.
- **Then** sistem menampilkan nama dan keterangan benchmark sesuai sumber tanpa menghitung excess return atau memberi penilaian relatif.

**AC-14 — Informasi kinerja yang dilaporkan FFS**
- **Given** snapshot memiliki angka kinerja historis yang secara eksplisit tercantum di FFS dan komponen itu diaktifkan untuk tampilan.
- **When** pengguna membuka informasi tersebut.
- **Then** sistem menampilkan angka dan periode persis sesuai sumber beserta tanggal data dan disclaimer kinerja masa lalu tidak menjamin hasil masa depan; PB-22 tidak menghitung ulang angka tersebut.

**AC-15 — Navigasi antar-komponen**
- **Given** snapshot memiliki beberapa komponen yang dapat ditampilkan.
- **When** pengguna memilih tab, daftar, atau kartu komponen.
- **Then** sistem membuka detail komponen yang dipilih tanpa berpindah ke snapshot lain atau mengubah data sumber.

**AC-16 — Penjelasan edukatif komponen**
- **Given** komponen memiliki metadata penjelasan yang telah disetujui.
- **When** pengguna membuka detail atau ikon bantuan komponen.
- **Then** sistem menampilkan definisi, konteks, satuan, dan panduan membaca yang konsisten serta tidak memberikan instruksi transaksi personal.

**AC-17 — Penjelasan belum dikonfigurasi**
- **Given** komponen belum mempunyai teks penjelasan yang disetujui.
- **When** pengguna membukanya.
- **Then** sistem menampilkan informasi faktual yang tersedia tanpa membuat interpretasi bebas yang tidak ditinjau.

### C. Sumber, status data, dan transparansi

**AC-18 — Sumber dan tanggal data wajib terlihat**
- **Given** nilai FFS dipublikasikan kepada pengguna.
- **When** sistem menampilkan nilai tersebut.
- **Then** sistem menyediakan nama/referensi sumber dan `data_as_of`; waktu pengumpulan/pembaruan juga tersedia pada detail sumber.

**AC-19 — Akses dokumen sumber**
- **Given** dokumen sumber tersedia dan akses dokumen diizinkan.
- **When** pengguna memilih “Lihat dokumen sumber”.
- **Then** sistem membuka dokumen atau URL yang diizinkan dan tidak mengekspos storage key, secret, atau path internal.

**AC-20 — Dokumen sumber tidak dapat diakses**
- **Given** URL dokumen tidak aktif, file gagal diambil, atau hak akses dokumen tidak mengizinkan akses publik.
- **When** pengguna membuka dokumen sumber.
- **Then** sistem menampilkan pesan bahwa dokumen tidak dapat dibuka dan tetap menampilkan metadata sumber yang boleh dibagikan.

**AC-21 — Data demo diberi label**
- **Given** snapshot berasal dari sumber bertipe `DEMO` atau `SIMULATED`.
- **When** data ditampilkan.
- **Then** setiap halaman/konteks yang relevan memberi label DEMO/SIMULASI secara jelas dan tidak mengesankannya sebagai data aktual.

**AC-22 — Komponen tidak tersedia**
- **Given** komponen tidak ada dalam sumber atau tidak disediakan untuk snapshot.
- **When** pengguna membuka komponen tersebut.
- **Then** UI menampilkan status “Tidak tersedia pada dokumen ini” dan tidak menampilkan nol atau angka estimasi.

**AC-23 — Data parsial**
- **Given** snapshot hanya memiliki sebagian komponen yang tervalidasi.
- **When** pengguna membuka Explorer.
- **Then** sistem menampilkan komponen yang tersedia serta label/catatan data parsial; komponen yang tidak tersedia tetap ditandai terpisah.

**AC-24 — Data outdated**
- **Given** usia snapshot melewati freshness threshold yang dikonfigurasi untuk komponen/jenis data tersebut.
- **When** pengguna membuka Explorer.
- **Then** sistem memberi label OUTDATED/NEEDS UPDATE, menampilkan tanggal aslinya, dan tidak menyebutnya sebagai data terbaru.

**AC-25 — Data belum diverifikasi atau ditolak**
- **Given** source document/snapshot belum lolos review atau statusnya `REJECTED`.
- **When** pengguna meminta data.
- **Then** snapshot tidak disajikan sebagai informasi terverifikasi kepada pengguna.

**AC-26 — Angka tidak valid**
- **Given** data impor gagal melewati validasi tipe, rentang, satuan, duplikasi, atau keterkaitan produk/sumber.
- **When** proses validasi/publikasi berjalan.
- **Then** sistem menahan snapshot dari status `PUBLISHED` dan menyediakan error untuk perbaikan oleh operator berwenang.

**AC-27 — Perubahan data tidak menimpa histori**
- **Given** snapshot yang pernah dipublikasikan perlu dikoreksi.
- **When** operator mengirim data koreksi.
- **Then** sistem membuat versi/snapshot baru atau proses koreksi terkontrol; data yang sudah dipublikasikan tidak diubah tanpa jejak.

### D. Batas analisis dan perilaku sistem

**AC-28 — Tidak membandingkan beberapa produk**
- **Given** pengguna berada di PB-22 Explorer.
- **When** pengguna meminta tampilan side-by-side dua atau lebih produk.
- **Then** sistem mengarahkan ke fungsi pembandingan PB-23 atau menampilkan bahwa fungsi tersebut berada di luar Explorer; tidak membuat ranking di PB-22.

**AC-29 — Tidak melakukan analisis risiko/performa**
- **Given** pengguna membuka komponen faktual FFS.
- **When** sistem menampilkan data.
- **Then** PB-22 tidak menghitung volatility, drawdown, Sharpe ratio, risk score, excess return, atau metrik turunan yang menjadi ruang lingkup PB-23.

**AC-30 — Tidak memberi rekomendasi transaksi personal**
- **Given** pengguna melihat data dan penjelasan FFS.
- **When** pengguna meminta sistem menyatakan beli/jual/tahan atau menjamin return.
- **Then** PB-22 tidak mengeluarkan rekomendasi personal atau jaminan hasil investasi dan menampilkan batasan edukatif yang relevan.

**AC-31 — Konsistensi sumber snapshot untuk semua komponen**
- **Given** pengguna sedang melihat satu snapshot tertentu.
- **When** pengguna berpindah dari NAB ke AUM, holdings, atau allocation.
- **Then** seluruh komponen tetap menggunakan `snapshot_id` yang sama kecuali pengguna secara eksplisit memilih snapshot lain.

**AC-32 — Responsif dan status pemuatan**
- **Given** pengguna membuka Explorer pada desktop, tablet, atau mobile.
- **When** data sedang dimuat atau terjadi kegagalan jaringan.
- **Then** sistem menampilkan loading/error state yang jelas, mempertahankan pilihan yang valid, dan tidak menggandakan permintaan atau menampilkan data dari produk lain.

**AC-33 — Akses data sesuai session**
- **Given** session PB-21 berakhir atau entitlement tidak lagi valid.
- **When** pengguna memuat ulang, berpindah komponen, atau meminta data lanjutan.
- **Then** sistem memvalidasi ulang session sesuai kontrak PB-21 dan menolak akses bila sudah tidak valid.

**AC-34 — Kontrak data untuk PB-23**
- **Given** PB-23 meminta snapshot untuk analisis yang diotorisasi.
- **When** PB-22 menyediakan data.
- **Then** sistem memberikan referensi snapshot terpublikasi beserta metadata sumber, data_as_of, satuan, dan status kualitas; PB-22 tidak menjalankan perhitungan analisis PB-23.

**AC-35 — Auditability perubahan data**
- **Given** operator/admin berwenang menerima, mengubah status, menolak, atau mempublikasikan dokumen/snapshot.
- **When** tindakan dilakukan.
- **Then** actor, waktu, objek, versi, alasan/status, dan correlation reference tersedia untuk audit PB-30.

## 8. Non-Functional Requirements

- **Security:** semua data snapshot terlindungi diakses setelah validasi server-side session PB-21; storage object tidak boleh terekspos melalui path internal.
- **Privacy:** PB-22 tidak memerlukan data profil risiko personal untuk menampilkan fakta FFS; data pengguna diminimalkan.
- **Data integrity:** snapshot published immutable; tipe, nilai, satuan, tanggal, dan sumber konsisten.
- **Traceability:** setiap nilai dapat ditelusuri ke snapshot dan source document; bila tersedia, referensi halaman disimpan.
- **Performance:** daftar komponen dan snapshot menggunakan pagination/lazy loading bila relevan; ukuran dokumen tidak memaksa seluruh file diunduh sebelum data ringkas ditampilkan.
- **Reliability:** kegagalan sumber eksternal tidak boleh mengubah data historis yang sudah tersimpan menjadi nilai baru atau nol.
- **Accessibility:** istilah teknis, satuan, label data parsial/outdated, dan disclaimer harus terbaca dan dijelaskan.
- **Interoperability:** PB-23 menggunakan snapshot reference dan skema terdefinisi; perubahan versi schema harus dikelola.

## 9. Aturan Bisnis dan Referensi PRD

- **BR-36:** setiap data produk yang ditampilkan memiliki sumber dan tanggal/waktu pembaruan.
- **BR-37:** data demo/mock diberi label simulasi dan tidak disajikan sebagai data aktual.
- **BR-40:** informasi kinerja historis memiliki periode/tanggal data serta disclaimer bahwa kinerja masa lalu tidak menjamin kinerja masa depan.
- **BR-41:** metodologi filter/perbandingan transparan dan tidak memihak; PB-22 tidak membuat ranking.
- **BR-42:** insentif komersial tidak boleh menjadi faktor tersembunyi dalam urutan produk.
- **BR-43:** peringatan risiko yang relevan bersifat edukatif, bukan penilaian kesesuaian resmi.
- **PRD §5.6:** FFS Explorer dan Interactive Breakdown adalah kapabilitas FFS Lab; analisis, comparison, historical tracking, dan simulator dibatasi ke PB-23.

## 10. Definition of Done

- Seluruh AC-01 sampai AC-35 lulus pada skenario normal, alternatif, dan exception.
- Akses selalu divalidasi melalui session PB-21; tidak ada data FFS yang bocor melalui endpoint tanpa otorisasi.
- Data tiap komponen tampil konsisten dari satu `snapshot_id`, disertai tanggal dan sumber.
- Data missing, partial, outdated, demo, rejected, dan invalid ditangani eksplisit.
- Snapshot published tidak dapat berubah diam-diam; revisi memiliki versi dan audit trail.
- Tidak ada perhitungan analisis/ranking/rekomendasi personal dalam PB-22.
- Kontrak snapshot/data untuk PB-23 telah disepakati.
- Entity, migration, constraint, index, dan ownership pada DT-22 sesuai central schema.
