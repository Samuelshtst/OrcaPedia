# US-25: User Story — Mutual Fund Product Detail & Information

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-25 |
| ID Product Backlog | PB-25 |
| Nama fitur | Mutual Fund Product Detail & Information |
| Urutan prioritas | 26 dari 30 |
| Prioritas | Must |
| Fase | Phase 1 — data kurasi |
| Epic/Kelompok | Mutual Fund Aggregation & Referral |
| Aktor utama | Visitor dan Registered User |
| Aktor pendukung | PB-24 Catalogue Service, PB-22 FFS Data Service, PB-23 Analysis Service, PB-27 APERD Availability Service, PB-26 Risk-Based Filtering, PB-29 APERD Handoff, PB-30 Data Governance |
| Keputusan database | Perlu — 2 entitas baru untuk metadata detail tambahan dan referensi provenance per field |
| Dokumen terkait | PRD §1.5, §5.1–§5.3, §5.7–§5.8, §6.1–§6.2, §7.6–§7.8, §8.3–§8.7; BR-01–BR-04, BR-36–BR-48, BR-49–BR-54; US-24, UF-24, DT-22, DT-23, DT-24, DT-27, DT-30 |

## 2. User Story Utama

**Sebagai pengguna OrcaPedia, saya ingin membuka halaman detail suatu produk reksa dana yang menampilkan identitas produk, Manajer Investasi, Bank Kustodian, kategori, informasi risiko, NAB, AUM, kinerja historis, komponen Fund Fact Sheet, dokumen pendukung, sumber data, serta informasi minimum pembelian dan ketersediaan melalui APERD apabila tersedia, agar saya dapat memahami karakteristik dan informasi produk secara lebih lengkap sebelum membandingkannya atau melanjutkan ke platform APERD.**

Satu PB direpresentasikan oleh satu User Story utama. Variasi kondisi data, sumber, tanggal pembaruan, dokumen, availability, dan jalur navigasi dijabarkan dalam Acceptance Criteria yang sama.

## 3. Deskripsi dan Tujuan

PB-25 menyediakan halaman detail terintegrasi untuk satu produk reksa dana berdasarkan canonical `product_id` yang diterbitkan PB-24. Halaman detail menggabungkan fakta dari domain pemiliknya: identitas produk dari PB-24; FFS dan komponennya dari PB-22; seri NAB historis serta hasil analisis kinerja dari PB-23; dan minimum pembelian, biaya, serta ketersediaan per APERD dari PB-27.

PB-25 menjadi **presentation/orchestration layer untuk detail produk**, bukan master baru bagi semua fakta yang ditampilkan. Setiap data harus mempertahankan provenance, tanggal data (data-as-of), waktu pengambilan/pembaruan, dan status kualitas dari sumber pemilik. PB-25 hanya menyimpan metadata detail tambahan yang belum dimiliki domain lain (misalnya Bank Kustodian atau label risiko produk apabila tidak tersedia sebagai metric PB-22), beserta referensi provenance-nya.

### Tujuan

1. Menyediakan satu halaman detail yang merangkum informasi produk dari domain yang berbeda secara konsisten.
2. Menampilkan identitas, kategori, Manajer Investasi, Bank Kustodian dan informasi risiko produk bila sumber mendukung.
3. Menampilkan NAB/NAB per unit, AUM, Expense Ratio, alokasi aset, Top Holdings, benchmark, dan informasi FFS sesuai snapshot published yang dipilih.
4. Menampilkan kinerja historis hanya dari output terverifikasi PB-23 dengan periode dan tanggal data yang jelas.
5. Menyediakan akses menuju dokumen FFS resmi/approved yang dikelola PB-22.
6. Menampilkan minimum pembelian dan ketentuan per APERD hanya dari data PB-27 yang relevan dan terverifikasi.
7. Menunjukkan sumber, tanggal data, waktu update, freshness, dan label DEMO/SIMULASI secara tepat untuk setiap kelompok informasi.
8. Menangani data parsial tanpa mengarang, mengubah nilai kosong menjadi nol, atau mencampur data dari periode berbeda.
9. Menjaga informasi produk tetap faktual dan edukatif, tanpa membuat rekomendasi beli/jual personal atau klaim kinerja masa depan.

## 4. Ruang Lingkup dan Batas Fitur

### 4.1 Termasuk dalam PB-25

- Membuka halaman detail dari kartu/hasil pencarian katalog PB-24 atau melalui canonical product URL/ID yang valid.
- Memvalidasi bahwa produk masih dapat ditampilkan menurut status publikasi, environment, dan visibility policy PB-24.
- Mengambil identitas produk dan MI dari PB-24.
- Menyajikan Bank Kustodian dan label/tingkat risiko produk berdasarkan FFS atau sumber resmi yang disetujui; field dapat tidak tersedia.
- Menampilkan NAB, NAB per unit, AUM, Expense Ratio, benchmark, Asset Allocation, Top Holdings, serta informasi FFS lain yang tersedia dari snapshot PB-22.
- Menampilkan data FFS berdasarkan satu snapshot published yang konsisten untuk komponen-komponen pada satu kelompok tampilan.
- Menampilkan kinerja historis dari PB-23 dengan periode, tanggal akhir data, metode/jenis return, dan disclosure yang sesuai.
- Menampilkan daftar/dokumen FFS melalui document reference/secure resolver PB-22 tanpa menyalin file binary.
- Menampilkan informasi APERD yang menyediakan produk, minimum pembelian, biaya, dan ketentuan lain dari PB-27 bila datanya tersedia dan terverifikasi.
- Menampilkan status informasi: Verified/Published, Pending Verification, Outdated/Needs Update, Unavailable, atau DEMO/SIMULASI sesuai kontrak sumber.
- Menampilkan sumber data, data-as-of, retrieved/updated at, serta freshness per kelompok informasi, bukan satu timestamp global yang menyesatkan.
- Menyediakan navigasi menuju PB-22 FFS Explorer, PB-23 tools, PB-26 risk-based filter context, PB-27 availability, PB-28 comparison, dan PB-29 handoff sesuai hak akses dan kesiapan layanan.
- Menyediakan responsive detail page, loading state, partial state, empty state, dan retry untuk sumber yang sementara gagal.
- Menyimpan metadata tambahan detail produk yang memang dimiliki PB-25, dengan versioning serta field-level source reference.

### 4.2 Tidak termasuk dalam PB-25

- Pembuatan atau perubahan master produk, nama kanonis, kategori, dan master MI; dimiliki PB-24.
- Menyimpan ulang seluruh field FFS, PDF, normalized FFS snapshot, Asset Allocation, Top Holdings, atau Expense Ratio; dimiliki PB-22.
- Menghitung return, volatilitas, drawdown, Sharpe ratio, DCA, atau metrik analisis; dimiliki PB-23.
- Menentukan apakah suatu produk sesuai untuk profil pengguna, melakukan risk scoring pengguna, atau membuat rekomendasi personal; PB-05–PB-07 dan PB-26.
- Menjadi source of truth availability, minimum pembelian, biaya, atau metode pembayaran pada tiap APERD; dimiliki PB-27.
- Membandingkan ketentuan antar-APERD; dimiliki PB-28.
- Mengelola referral code, deep link, consent forwarding, dan conversion tracking; dimiliki PB-29.
- Melakukan KYC, pembukaan rekening investasi, menerima dana, menjual unit, atau memproses transaksi subscription/redemption reksa dana.
- Mengambil data dari URL arbitrer, scraping tanpa hak, atau sumber yang belum disetujui.
- Menjamin nilai NAB/return terkini secara real-time apabila provider hanya memberikan data periodik.

## 5. Aturan Fungsional Detail Produk

### 5.1 Identitas dan Ringkasan Produk

1. Detail page wajib menggunakan canonical `product_id`; jangan mengidentifikasi produk hanya berdasarkan nama bebas.
2. Nama produk, kategori, dan Manajer Investasi berasal dari PB-24.
3. Produk harus lolos visibility/published policy PB-24 pada environment yang sama.
4. Bank Kustodian dan label risiko produk hanya ditampilkan bila didukung sumber sah. Label risiko produk bukan hasil risk profiling individual pengguna.
5. Produk yang inactive, archived, hidden, atau tidak cocok environment tidak boleh tampil sebagai produk aktif yang dapat ditindaklanjuti.

### 5.2 FFS dan Data Periodik

1. NAB/NAB per unit, AUM, Expense Ratio, benchmark, Asset Allocation, Top Holdings, dan fakta FFS lain berasal dari snapshot PB-22 yang berstatus `PUBLISHED` dan environment-nya sesuai.
2. Seluruh komponen yang diklaim berasal dari satu FFS harus menggunakan `snapshot_id` yang sama untuk konteks snapshot tersebut.
3. Data-as-of date harus tampil terpisah dari waktu sistem mengambil/memuat data.
4. Apabila ada lebih dari satu snapshot, halaman menggunakan snapshot published terbaru yang memenuhi policy; pengguna dapat mengetahui periode/tanggal snapshot.
5. PB-25 tidak boleh menggabungkan NAB dari tanggal AUM berbeda ke dalam satu kelompok data seolah-olah berasal dari tanggal yang sama.
6. Missing value ditampilkan sebagai “Tidak tersedia pada sumber” atau empty state setara; nilai kosong tidak diubah menjadi nol atau estimasi.
7. Nilai dan unit ditampilkan sesuai metadata sumber, misalnya persen, rupiah, atau NAB per unit; konversi tampilan tidak boleh mengubah nilai dasarnya.

### 5.3 Kinerja Historis dan Analisis

1. Kinerja historis berasal dari output PB-23 atau kontrak analisis yang disetujui, bukan dihitung ulang oleh PB-25.
2. Setiap angka kinerja menyertakan periode pengukuran, tanggal awal/akhir atau data-as-of, jenis return, dan status kualitas data.
3. Bila PB-23 belum memiliki data atau run valid, tampilkan unavailable state; jangan menghitung kinerja dengan asumsi.
4. Tampilkan disclaimer bahwa kinerja masa lalu tidak menjamin kinerja masa depan.
5. PB-25 tidak memberikan instruksi transaksi personal atau klaim produk terbaik.

### 5.4 Dokumen FFS

1. Dokumen FFS dirujuk dari PB-22 melalui document ID atau approved resolver.
2. PB-25 tidak menyimpan ulang PDF atau membuat duplicate source document repository.
3. Dokumen yang ditampilkan harus berstatus diterima/approved dan dapat diakses sesuai permission, environment, dan visibility policy.
4. Link privat harus berupa short-lived authorized URL atau secure endpoint; jangan expose storage key, credential, signed URL permanen, atau link yang tidak diizinkan.
5. Judul dokumen, tipe dokumen, periode/tanggal dokumen, data-as-of bila ada, dan source label harus disajikan dari metadata PB-22.

### 5.5 Ketersediaan APERD dan Minimum Pembelian

1. Informasi APERD, minimum pembelian, biaya, dan ketentuan pembelian bersifat per-relasi produk–APERD dan harus berasal dari PB-27.
2. `Available` hanya dapat ditampilkan apabila PB-27 mengembalikan availability terverifikasi sesuai BR-39.
3. Status Pending Verification, Not Available, Outdated/Needs Update, atau unknown tidak boleh disajikan sebagai Available.
4. Minimum pembelian tidak boleh disajikan sebagai ketentuan universal produk apabila nilai berbeda antar-APERD.
5. Apabila belum ada data APERD terverifikasi, tampilkan informasi bahwa ketersediaan belum terkonfirmasi dan jangan menyediakan tombol handoff seolah-olah mitra tersedia.
6. PB-25 hanya menampilkan ringkasan; pengelolaan status mapping tetap PB-27 dan comparison multi-APERD tetap PB-28.

### 5.6 Source, Freshness, dan Data Mode

1. Setiap kelompok informasi (master, FFS, performance, APERD availability, documents) harus menampilkan source/provenance dan data timestamp dari pemiliknya.
2. `data_as_of`, `retrieved_at`, `verified_at`, dan `last_updated_at` merupakan timestamp berbeda dan tidak boleh disamakan.
3. PB-25 tidak menciptakan timestamp baru untuk memberi kesan bahwa data sumber baru diperbarui.
4. Status freshness mengikuti policy/validity dari sumber pemilik. Bila sudah melewati ambang, tampilkan Outdated/Needs Update atau suppress sesuai visibility policy.
5. Data DEMO/MOCK/SIMULATION harus diberi label jelas dan tidak pernah dicampur dengan LIVE dalam satu tampilan tanpa pemisahan tegas.
6. Bila satu source service tidak tersedia, komponen lain yang valid tetap dapat ditampilkan dengan status partial; jangan mengubah kegagalan sumber menjadi nilai nol.

## 6. Acceptance Criteria

Acceptance Criteria menggunakan format Given–When–Then. Semua sumber domain dipanggil melalui service/API yang berwenang. Backend menjadi sumber kebenaran untuk product ID, visibility, snapshot selection, source status, dan environment.

### A. Navigasi dan Identitas Produk

**AC-01 — Membuka detail dari katalog**
- **Given** pengguna sedang melihat produk yang visible pada katalog PB-24.
- **When** pengguna memilih kartu atau tombol detail produk.
- **Then** sistem membuka halaman detail menggunakan canonical product ID yang sama dengan kartu katalog.

**AC-02 — Mengakses detail melalui URL langsung**
- **Given** pengguna membuka URL detail dengan product ID valid.
- **When** server menerima request.
- **Then** server memvalidasi keberadaan, visibility, dan environment produk melalui PB-24 sebelum mengembalikan detail.

**AC-03 — Product ID tidak dikenal**
- **Given** product ID tidak ada pada PB-24.
- **When** pengguna membuka detail.
- **Then** sistem menampilkan not-found state dan tidak mencari produk pengganti hanya berdasarkan kemiripan nama.

**AC-04 — Produk tidak published atau archived**
- **Given** product record berstatus DRAFT, INACTIVE, ARCHIVED, atau tidak visible.
- **When** pengguna meminta detail publik.
- **Then** sistem menolak tampilan publik sesuai policy dan tidak membuka action lanjutan.

**AC-05 — Ringkasan identitas**
- **Given** produk published memiliki nama, kategori, dan MI yang valid.
- **When** detail page dirender.
- **Then** identitas tersebut ditampilkan persis dari PB-24 dengan product ID yang sama.

**AC-06 — Kategori dan MI tidak tersedia**
- **Given** data identitas wajib dari PB-24 tidak lengkap atau gagal divalidasi.
- **When** detail diminta.
- **Then** sistem tidak mengarang kategori/MI dan menampilkan status data tidak lengkap atau menahan halaman sesuai publication policy.

**AC-07 — Navigasi kembali ke katalog**
- **Given** pengguna berada pada halaman detail.
- **When** pengguna memilih kembali ke katalog.
- **Then** sistem mengembalikan pengguna ke katalog dan mempertahankan filter/pencarian sebelumnya bila state navigasi tersedia.

### B. Metadata Produk dan FFS

**AC-08 — Bank Kustodian tersedia**
- **Given** Bank Kustodian berasal dari metric FFS published PB-22 atau metadata detail PB-25 yang terverifikasi.
- **When** detail page dimuat.
- **Then** Bank Kustodian ditampilkan dengan sumber dan tanggal data yang sesuai.

**AC-09 — Bank Kustodian tidak tersedia**
- **Given** tidak ada Bank Kustodian pada sumber yang sah.
- **When** detail page dirender.
- **Then** sistem menampilkan “Tidak tersedia pada sumber” atau menyembunyikan field sesuai layout; sistem tidak menginferensikan nama bank.

**AC-10 — Label risiko produk tersedia**
- **Given** label/tingkat risiko produk tersedia dari sumber resmi dan terverifikasi.
- **When** detail page dirender.
- **Then** sistem menampilkan label sebagai karakteristik produk beserta source context, bukan sebagai hasil asesmen pengguna.

**AC-11 — Label risiko produk tidak tersedia**
- **Given** sumber tidak menyediakan klasifikasi risiko produk yang dapat dipertanggungjawabkan.
- **When** detail page dirender.
- **Then** sistem menampilkan unavailable state dan tidak membuat klasifikasi sendiri.

**AC-12 — Snapshot FFS published terbaru**
- **Given** terdapat satu atau lebih snapshot FFS published yang valid untuk produk dan environment.
- **When** halaman detail mengambil informasi FFS.
- **Then** sistem memilih snapshot sesuai selection policy dan menampilkan ID/periode/tanggal snapshot yang digunakan.

**AC-13 — Konsistensi snapshot FFS**
- **Given** detail page menampilkan beberapa komponen dari FFS.
- **When** komponen NAB, AUM, Expense Ratio, holdings, dan allocation dimuat.
- **Then** komponen yang termasuk satu konteks FFS memakai snapshot ID yang sama atau secara eksplisit memisahkan tanggal/sumber bila berasal dari sumber berbeda.

**AC-14 — Menampilkan NAB dan NAB per unit**
- **Given** snapshot PB-22 memiliki metric NAB yang dipublikasikan.
- **When** detail page dirender.
- **Then** nilai ditampilkan dengan label metric, unit, data-as-of date, dan source metadata.

**AC-15 — Menampilkan AUM**
- **Given** snapshot PB-22 memiliki AUM yang valid.
- **When** detail page dirender.
- **Then** AUM ditampilkan dengan mata uang/unit dan tanggal data, bukan dianggap sebagai nilai real-time bila sumber periodik.

**AC-16 — Menampilkan Expense Ratio**
- **Given** metric Expense Ratio tersedia dengan unit yang valid.
- **When** detail page dirender.
- **Then** sistem menampilkan persentase sesuai nilai dan unit sumber tanpa konversi ganda.

**AC-17 — Menampilkan Asset Allocation**
- **Given** snapshot memiliki data alokasi aset.
- **When** pengguna membuka bagian komposisi aset.
- **Then** kategori dan persentase ditampilkan sesuai snapshot, beserta tanggal data dan disclosure bila komponen tidak mencakup keseluruhan portofolio.

**AC-18 — Menampilkan Top Holdings**
- **Given** snapshot memiliki daftar Top Holdings.
- **When** pengguna membuka bagian holdings.
- **Then** sistem menampilkan nama/instrumen, urutan, bobot jika tersedia, dan tanggal snapshot; tidak menyusun peringkat baru.

**AC-19 — Menampilkan benchmark dan komponen FFS lain**
- **Given** benchmark atau metric FFS lain tersedia pada snapshot.
- **When** pengguna membuka bagian terkait.
- **Then** sistem menampilkan nilai/nama dan metadata sumber sesuai tipe komponen.

**AC-20 — Missing FFS metric**
- **Given** suatu metric tidak tersedia pada snapshot.
- **When** detail page dirender.
- **Then** sistem menampilkan nilai unavailable; tidak menggunakan nol, nilai snapshot lain, atau hasil perkiraan sebagai pengganti.

### C. Kinerja Historis

**AC-21 — Menampilkan performance output PB-23**
- **Given** PB-23 menyediakan hasil kinerja yang valid dan published/approved untuk produk.
- **When** halaman detail meminta bagian kinerja historis.
- **Then** sistem menampilkan metrik bersama jenis return, periode, tanggal akhir data, dan formula/data version yang relevan untuk disclosure.

**AC-22 — Periode kinerja dipilih pengguna**
- **Given** beberapa periode pengukuran tersedia.
- **When** pengguna memilih periode yang didukung.
- **Then** sistem meminta output PB-23 untuk periode tersebut dan tidak mengubah formula di PB-25.

**AC-23 — Data historis tidak memadai**
- **Given** PB-23 tidak memiliki observasi minimum atau data series valid untuk periode diminta.
- **When** bagian performance dibuka.
- **Then** sistem menampilkan insufficient/unavailable state dan alasan data, bukan menghitung berdasarkan data tidak lengkap.

**AC-24 — Disclaimer kinerja historis**
- **Given** halaman menampilkan nilai kinerja historis.
- **When** nilai ditampilkan kepada pengguna.
- **Then** disclaimer bahwa kinerja masa lalu tidak menjamin kinerja masa depan terlihat pada konteks yang sama.

**AC-25 — PB-23 tidak tersedia**
- **Given** service PB-23 timeout atau unavailable.
- **When** detail page dimuat.
- **Then** bagian performance menampilkan error/temporary unavailable dan komponen detail lain yang valid tetap dapat ditampilkan.

### D. Dokumen dan Sumber Data

**AC-26 — Menampilkan dokumen FFS**
- **Given** PB-22 menyediakan dokumen FFS yang accepted/approved dan visible.
- **When** pengguna membuka bagian dokumen.
- **Then** sistem menampilkan metadata dokumen dan action untuk membuka melalui resolver PB-22.

**AC-27 — Dokumen tidak tersedia**
- **Given** belum ada dokumen FFS yang approved.
- **When** bagian dokumen dibuka.
- **Then** sistem menampilkan empty state tanpa membuat link atau dokumen dummy.

**AC-28 — Dokumen ditarik atau archived**
- **Given** dokumen sudah tidak visible/valid menurut PB-22.
- **When** pengguna membuka tautan dokumen lama.
- **Then** resolver menolak akses atau menyampaikan status tidak tersedia, tanpa membuka object storage secara langsung.

**AC-29 — Metadata sumber per kelompok data**
- **Given** detail page menggabungkan data PB-24, PB-22, PB-23, dan PB-27.
- **When** pengguna membuka informasi sumber.
- **Then** setiap kelompok data menampilkan source label/reference, data-as-of dan timestamp update yang berasal dari owner terkait.

**AC-30 — Memisahkan data-as-of dan retrieved-at**
- **Given** source payload menyediakan data-as-of dan retrieved-at yang berbeda.
- **When** metadata ditampilkan.
- **Then** sistem menampilkan keduanya sebagai informasi berbeda dan tidak menyalin retrieved-at menjadi tanggal data.

**AC-31 — Source tidak jelas**
- **Given** suatu nilai tidak memiliki provenance minimum atau source status tidak memenuhi policy.
- **When** detail response disusun.
- **Then** nilai tersebut tidak disajikan sebagai fakta terverifikasi; tampilkan pending/unavailable atau suppress sesuai policy.

### E. APERD, Minimum Pembelian, dan Kesiapan Lanjutan

**AC-32 — Availability APERD terverifikasi**
- **Given** PB-27 mengembalikan relasi product–APERD dengan status Available terverifikasi.
- **When** detail page menampilkan bagian kanal pembelian.
- **Then** APERD dan informasi availability ditampilkan bersama waktu verifikasi dan sumbernya.

**AC-33 — Minimum pembelian per APERD**
- **Given** PB-27 menyediakan minimum pembelian yang valid untuk relasi produk–APERD.
- **When** halaman menampilkan kanal APERD.
- **Then** nilai ditampilkan pada APERD yang tepat dan tidak digeneralisasi menjadi minimum universal produk.

**AC-34 — Biaya/ketentuan per APERD**
- **Given** PB-27 menyediakan biaya atau ketentuan pembelian yang valid.
- **When** informasi kanal APERD ditampilkan.
- **Then** nilai ditampilkan dengan label, periode berlaku, source, dan disclaimer sesuai field sumber.

**AC-35 — Availability belum diverifikasi**
- **Given** status mapping `PENDING_VERIFICATION`, `OUTDATED/NEEDS_UPDATE`, `NOT_AVAILABLE`, atau unknown.
- **When** bagian APERD dirender.
- **Then** status ditampilkan apa adanya atau diberi unavailable message; sistem tidak mengubahnya menjadi `Available`.

**AC-36 — Tidak ada APERD tersedia**
- **Given** PB-27 belum memiliki relasi APERD untuk produk tersebut.
- **When** pengguna melihat bagian kanal.
- **Then** sistem menjelaskan bahwa ketersediaan melalui APERD belum terkonfirmasi dan tidak menampilkan CTA handoff yang tidak valid.

**AC-37 — Navigasi ke Multi-APERD comparison**
- **Given** tersedia dua atau lebih relasi APERD yang memenuhi syarat untuk dibandingkan.
- **When** pengguna memilih compare.
- **Then** sistem meneruskan canonical product ID dan konteks availability ke PB-28.

**AC-38 — Handoff ke APERD**
- **Given** PB-27 memberi availability verified dan PB-29 menyediakan mekanisme handoff partner-approved.
- **When** pengguna memilih APERD.
- **Then** sistem meneruskan ke PB-29; PB-25 tidak membuka proses KYC atau transaksi di Orca.

### F. Data Quality, Environment, dan Disclosure

**AC-39 — Data DEMO ditandai**
- **Given** salah satu atau seluruh domain mengembalikan data mode DEMO.
- **When** detail page ditampilkan pada environment demo.
- **Then** label SIMULASI/DEMO terlihat jelas dan data demo tidak tercampur seolah live.

**AC-40 — Mencegah pencampuran environment**
- **Given** request berada pada environment LIVE.
- **When** service mengembalikan record DEMO/SANDBOX.
- **Then** data tersebut ditolak dari response LIVE dan dicatat sebagai integration/data integrity error.

**AC-41 — Informasi stale**
- **Given** source owner menandai data Outdated/Needs Update atau data melewati validity policy.
- **When** detail page ditampilkan.
- **Then** freshness warning terlihat; field suppress dilakukan bila policy melarang publikasi nilai stale.

**AC-42 — Partial data antar-domain**
- **Given** PB-22 tersedia tetapi PB-23 atau PB-27 gagal sementara.
- **When** detail page dimuat.
- **Then** bagian valid tetap tersedia, bagian yang gagal diberi status parsial, dan response tidak menampilkan angka default yang menyesatkan.

**AC-43 — Konsistensi product ID lintas domain**
- **Given** PB-25 meminta data PB-22, PB-23, atau PB-27.
- **When** integrasi berjalan.
- **Then** seluruh request menggunakan canonical product ID PB-24 dan menolak data untuk product ID berbeda.

**AC-44 — Netralitas dan ketiadaan rekomendasi**
- **Given** seluruh informasi detail ditampilkan.
- **When** pengguna meninjau data produk.
- **Then** halaman tidak mengklaim produk sebagai yang terbaik, menjanjikan return, atau memberi instruksi beli/jual personal.

**AC-45 — Disclaimer dan batas OrcaPedia**
- **Given** halaman memiliki CTA menuju APERD.
- **When** pengguna melihat CTA.
- **Then** halaman menjelaskan bahwa registrasi, KYC, dan transaksi investasi dilakukan pada platform APERD; OrcaPedia tidak menerima dana investasi.

**AC-46 — Responsif dan aksesibilitas dasar**
- **Given** pengguna membuka detail melalui desktop atau perangkat mobile.
- **When** halaman dirender.
- **Then** informasi, timestamp, sumber, disclaimer, dan action utama tetap dapat dibaca/dioperasikan tanpa kehilangan konteks.

## 7. Business Rules dan Validasi

| ID | Aturan |
|---|---|
| BR-36 | Setiap data produk yang ditampilkan harus memiliki sumber data dan tanggal/waktu pembaruan. |
| BR-37 | Data produk DEMO/MOCK harus diberi label simulasi dan tidak boleh disajikan sebagai data aktual. |
| BR-38 | Ketersediaan produk dikelola per relasi produk–APERD; PB-25 tidak mengasumsikan seluruh APERD menyediakan produk. |
| BR-39 | Status `Available` hanya digunakan jika availability telah diverifikasi. |
| BR-40 | Kinerja historis wajib mencantumkan periode dan tanggal data serta disclaimer kinerja masa lalu tidak menjamin masa depan. |
| BR-41 | Penyajian data/filter/perbandingan menggunakan metodologi yang transparan dan tidak memihak. |
| BR-42 | Fee, komisi, atau sponsorship bukan faktor tersembunyi untuk mengubah urutan atau fakta produk. |
| BR-43 | Label risiko produk tidak boleh diklaim sebagai hasil suitability resmi pengguna; risk warning bersifat edukatif. |
| BR-47 | Registrasi, KYC, dan transaksi reksa dana berlangsung di APERD. |
| BR-49 | Konten/dokumen memiliki owner/reviewer, status publikasi, tanggal update, dan sumber yang dapat ditelusuri. |
| BR-50 | Sponsorship wajib diberi label dan dipisahkan dari fakta/hasil organik. |
| BR-51 | Tidak ada jaminan hasil investasi. |
| BR-52 | Konten/analisis tidak boleh menjadi nasihat investasi berizin tanpa pemenuhan ketentuan. |
| BR-53 | Penggunaan data pribadi mengikuti dasar pemrosesan, tujuan, transparansi, dan hak subjek data. |

## 8. Definition of Done

- US-25, UF-25, dan DT-25 konsisten dengan PRD serta PB-24, PB-22, PB-23, dan PB-27.
- Detail page menggunakan canonical product ID PB-24.
- Tidak terdapat duplicate product master, FFS repository, historical NAV, analysis result, atau APERD mapping.
- Setiap field dinamis mempunyai source, data-as-of, freshness/update timestamp, dan data mode yang dapat ditelusuri.
- Missing/stale/partial/DEMO data ditangani sesuai AC.
- CTA hanya tersedia jika layanan lanjutan memenuhi syarat.
- Semua AC diuji untuk happy path, partial data, unavailable source, stale data, dan environment mismatch.
- Tidak ada fungsi KYC, custody, pembelian/penjualan reksa dana di OrcaPedia.

## 9. Catatan Implementasi untuk Vibe Coder

1. Baca `product/_general/prd.md`, US-24/UF-24/DT-24, US-22/UF-22/DT-22, US-23/UF-23/DT-23, serta PB-27 sebelum implementasi.
2. Ambil product identity hanya melalui PB-24 service/repository.
3. Buat detail aggregator yang meminta data ke PB-22, PB-23, dan PB-27 dengan timeout, correlation ID, and partial-response handling.
4. Jangan menghitung ulang data kinerja di client atau PB-25.
5. Jangan menyimpan ulang file FFS; gunakan secure resolver PB-22.
6. Tampilkan metadata source secara per data group dan pastikan tanggal data berbeda dengan waktu retrieval.
7. Isolasi LIVE dan DEMO pada backend serta database query.
8. Seluruh action admin untuk metadata detail harus melewati RBAC PB-30.
9. Gunakan shared empty/error/freshness components yang konsisten.

## 10. Open Decisions untuk Product Owner

| ID | Keputusan | Rekomendasi baseline | Dampak jika belum diputuskan |
|---|---|---|---|
| ODP25-01 | Apakah visitor boleh melihat halaman detail? | Mengikuti visibilitas katalog PB-24: visitor dapat melihat informasi publik; fitur interaktif tetap membutuhkan autentikasi/FFS entitlement. | Menentukan auth guard dan CTA. |
| ODP25-02 | Periode kinerja default | Tidak menetapkan default numerik sebelum metodologi dan coverage PB-23 tersedia; tampilkan periode yang benar-benar tersedia. | Mencegah angka kosong atau interpretasi yang keliru. |
| ODP25-03 | Ambang freshness untuk NAB/AUM/FFS/performance | Mengikuti data governance/source owner PB-22/PB-23/PB-30, per field/frekuensi. | Data stale tidak dapat dievaluasi konsisten. |
| ODP25-04 | Bentuk penyimpanan metadata Bank Kustodian/label risiko | Simpan pada PB-25 hanya bila tidak tersedia dari normalized PB-22/source owner; satu field harus punya provenance. | Menghindari duplicate source of truth. |
| ODP25-05 | Dokumen FFS | Gunakan resolver PB-22; PB-25 tidak menyimpan binary atau signed URL permanen. | Akses dokumen belum dapat diaktifkan jika resolver belum ada. |
| ODP25-06 | Penyajian minimum pembelian | Tampilkan per APERD dari PB-27, bukan satu angka untuk seluruh produk. | Detail kanal tidak dapat dianggap lengkap. |
