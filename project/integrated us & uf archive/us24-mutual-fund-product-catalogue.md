# US-24: User Story — Mutual Fund Product Catalogue

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-24 |
| ID Product Backlog | PB-24 |
| Nama fitur | Mutual Fund Product Catalogue |
| Urutan prioritas | 25 dari 30 |
| Prioritas | Must |
| Fase | Phase 1 — data kurasi |
| Epic/Kelompok | Mutual Fund Aggregation & Referral |
| Aktor utama | Visitor dan Registered User |
| Aktor pendukung | OrcaPedia Catalogue Service, PB-25 Product Detail, PB-26 Risk-Based Filtering, PB-27 Product & APERD Availability Mapping, PB-30 Admin/Data Governance |
| Keputusan database | Perlu — 3 entitas baru |
| Dokumen terkait | PRD §1.5, §2, §5.1–§5.3, §5.7, §5.10, §6, §7.6, §8.3–§8.7; BR-01, BR-02, BR-03, BR-04, BR-36–BR-43, BR-49–BR-54; DT-22, DT-23, DT-30; PB-25, PB-26, PB-27 |

## 2. User Story Utama

**Sebagai pengguna OrcaPedia, saya ingin melihat katalog produk reksa dana dari berbagai Manajer Investasi yang dikelompokkan berdasarkan jenisnya, yaitu RDPU, RDPT, RD Campuran, dan RD Saham, serta dapat mencari, menelusuri, dan menyaring daftar produk berdasarkan kategori dasar, agar saya dapat menemukan informasi awal mengenai produk reksa dana yang ingin saya pelajari.**

Satu PB ini direpresentasikan oleh satu User Story utama. Kebutuhan pencarian, navigasi kategori, tampilan daftar, validasi sumber, dan tata kelola publikasi dijabarkan dalam Acceptance Criteria yang sama.

## 3. Deskripsi dan Tujuan

PB-24 menyediakan katalog kanonis produk reksa dana yang menjadi pintu masuk pengguna untuk menemukan produk dalam ruang lingkup OrcaPedia. Katalog dikelompokkan menurut kategori produk dan menampilkan atribut pengenal minimum, terutama nama produk, kategori, dan Manajer Investasi. Katalog menggunakan data kurasi pada Phase 1 dan wajib mempertahankan asal data serta waktu pembaruan.

PB-24 menjadi **source of truth master produk reksa dana dan master Manajer Investasi** dalam database aplikasi. PB-24 tidak menjadi sumber kebenaran untuk seluruh fakta produk yang berubah secara berkala, komponen FFS, kinerja historis, minimum pembelian, maupun ketersediaan produk pada APERD. Nilai-nilai tersebut disediakan atau dirujuk dari PB-22, PB-23, PB-25, dan PB-27 sesuai kepemilikan domain.

### Tujuan

1. Menyediakan satu katalog produk reksa dana yang konsisten dan dapat ditelusuri.
2. Mengelompokkan produk dalam empat kategori: RDPU, RDPT, RD Campuran, dan RD Saham.
3. Memungkinkan pengguna mencari produk berdasarkan nama produk atau Manajer Investasi.
4. Memungkinkan pengguna menelusuri katalog dan menyaring daftar dengan kategori dasar.
5. Menjaga setiap produk yang ditampilkan memiliki sumber data dan tanggal pembaruan yang jelas.
6. Memisahkan data nyata/terkurasi dari data DEMO atau MOCK.
7. Menyediakan product ID kanonis untuk digunakan PB-22, PB-23, PB-25, PB-26, PB-27, PB-28, dan PB-29.
8. Menjaga katalog tetap informatif dan netral tanpa menjanjikan hasil investasi atau menyiratkan ketersediaan di seluruh APERD.

## 4. Ruang Lingkup dan Batas Fitur

### 4.1 Termasuk dalam PB-24

- Master data produk reksa dana dalam kategori RDPU, RDPT, RD Campuran, dan RD Saham.
- Master data Manajer Investasi yang terkait dengan satu atau lebih produk.
- Relasi produk dengan Manajer Investasi.
- Daftar katalog produk yang hanya menampilkan record berstatus published/visible dan lolos validasi data minimum.
- Navigasi kategori produk.
- Pencarian kata kunci sederhana pada nama produk dan nama Manajer Investasi.
- Filter kategori dasar dan filter Manajer Investasi bila daftar pilihan tersedia.
- Pengurutan netral, seperti nama produk A–Z/Z–A dan waktu pembaruan terbaru; metodologi pengurutan ditampilkan.
- Pagination atau load-more dengan hasil yang stabil dan tidak duplikatif.
- Metadata sumber, tanggal data, tanggal pengambilan, tanggal verifikasi, status review, dan penanda DEMO/MOCK.
- Penyediaan product ID kanonis dan API read contract bagi PB terkait.
- Draft, publish, unpublish/inactive, dan archive melalui service owner sesuai kewenangan PB-30.
- Pengelolaan koreksi data melalui versi/perubahan yang dapat ditelusuri; audit operasional umum tetap menggunakan PB-30.

### 4.2 Tidak termasuk dalam PB-24

- Informasi detail produk yang lebih lengkap seperti Bank Kustodian, NAB/NAB per unit, AUM, kinerja historis, Expense Ratio, Asset Allocation, Top Holdings, benchmark, minimum pembelian, atau dokumen FFS; halaman detail menjadi PB-25 dan sumber datanya mengikuti domain terkait.
- Penyimpanan dokumen FFS dan normalized FFS snapshots; dimiliki PB-22.
- Perhitungan return, volatility, drawdown, Sharpe ratio, historical tracking, atau hasil DCA; dimiliki PB-23.
- Filter/urutan berdasarkan profil risiko pengguna, tujuan, horizon, atau karakteristik risiko; dimiliki PB-26.
- Status ketersediaan per APERD, minimum pembelian dan biaya per APERD, serta pemetaan mitra; dimiliki PB-27.
- Perbandingan layanan beberapa APERD untuk produk yang sama; dimiliki PB-28.
- Referral code, deep link, handoff, dan conversion tracking; dimiliki PB-29.
- KYC, pembukaan rekening investasi, penerimaan dana, penjualan unit penyertaan, dan transaksi subscription/redemption reksa dana.
- Pengelolaan RBAC, admin user, audit log umum, dan konfigurasi keamanan; dimiliki PB-30.
- Pengadaan atau lisensi data yang belum disetujui; katalog tidak boleh menggunakan data yang dasar penggunaannya belum jelas.

## 5. Aturan Fungsional Katalog

### 5.1 Kategori Produk

Kategori dasar katalog dibatasi pada:

- `RDPU` — Reksa Dana Pasar Uang.
- `RDPT` — Reksa Dana Pendapatan Tetap.
- `RD_CAMPURAN` — Reksa Dana Campuran.
- `RD_SAHAM` — Reksa Dana Saham.

Kode kategori disimpan sebagai nilai kanonis/enum stabil. Label tampilan dapat menggunakan Bahasa Indonesia dan dapat diubah melalui konfigurasi presentasi tanpa mengubah identitas data.

### 5.2 Atribut Kartu Katalog

Atribut minimum pada kartu/list katalog:

1. Nama produk reksa dana.
2. Kategori produk.
3. Nama Manajer Investasi.
4. Status data (misalnya data terverifikasi atau DEMO/SIMULASI) sesuai kebutuhan disclosure.
5. Waktu pembaruan katalog/sumber yang relevan.

Atribut seperti NAB, AUM, kinerja, Expense Ratio, Bank Kustodian, dan minimum pembelian tidak boleh diisi dengan nilai asumsi oleh PB-24. Jika ditampilkan sebagai preview dari domain lain, setiap nilai harus berasal dari sumber pemilik dan menyertakan tanggal data serta provenance.

### 5.3 Pencarian dan Filter

- Pencarian menerima kata kunci nama produk atau nama Manajer Investasi.
- Pencarian tidak peka huruf besar/kecil dan melakukan normalisasi spasi dasar.
- Filter kategori dan Manajer Investasi hanya menyaring record katalog; tidak menghitung kesesuaian profil risiko.
- Filter risiko, tujuan, horizon, dan financial readiness tetap PB-26.
- Pencarian tidak boleh mengembalikan record draft, inactive, archived, atau record DEMO pada tampilan LIVE.

### 5.4 Publikasi dan Kualitas Data

- Hanya produk dengan status `PUBLISHED` dan data wajib tervalidasi yang dapat tampil pada katalog publik.
- Data produk yang ditampilkan wajib memiliki sumber dan waktu pembaruan sesuai BR-36.
- Produk DEMO/MOCK harus memiliki `data_mode=DEMO` dan disclosure visual yang jelas; data DEMO tidak boleh tercampur pada LIVE.
- Produk dengan sumber belum lengkap, tidak disetujui, atau sudah tidak layak digunakan harus ditahan dari publikasi atau ditandai sesuai kebijakan data governance.
- Penggantian nama/kategori/relasi MI terhadap record yang sudah dipakai downstream harus memperbarui record kanonis secara terkendali; ID produk tidak boleh berubah hanya karena koreksi nama.
- Duplicate detection harus dilakukan berdasarkan kode eksternal yang tepercaya bila tersedia, serta kombinasi nama ternormalisasi dan MI sebagai kandidat duplikasi; nama yang sama tidak otomatis dihapus tanpa review.

### 5.5 Pengurutan dan Netralitas

- Default ordering menggunakan nama produk secara alfabetis atau urutan default yang terdokumentasi; pilihan final default menjadi konfigurasi produk.
- Pengguna dapat mengurutkan berdasarkan nama produk dan waktu pembaruan bila tersedia.
- Tidak boleh ada ranking “terbaik”, “paling menguntungkan”, atau “paling direkomendasikan” yang dibuat oleh katalog.
- Sponsorship, fee, referral commission, atau insentif komersial tidak boleh menjadi faktor tersembunyi pada urutan katalog.
- Jika ada konten sponsor pada halaman yang sama, sponsorship harus diberi label dan dipisahkan secara visual dari hasil katalog organik.

## 6. Acceptance Criteria

Acceptance Criteria menggunakan format Given–When–Then. Katalog hanya membaca data yang telah dipublikasikan oleh service pemilik. Server tetap menjadi sumber kebenaran atas status publikasi, kategori, relasi MI, sumber, dan environment.

### A. Katalog dan Kategori

**AC-01 — Menampilkan daftar produk yang dipublikasikan**
- **Given** terdapat produk berstatus `PUBLISHED`, memiliki relasi Manajer Investasi valid, data wajib lengkap, dan source status memenuhi kebijakan publikasi.
- **When** pengguna membuka katalog.
- **Then** sistem menampilkan produk tersebut beserta nama, kategori, dan Manajer Investasi; record lain yang tidak memenuhi syarat tidak ditampilkan.

**AC-02 — Pengelompokan empat kategori**
- **Given** katalog memiliki produk yang dipublikasikan dalam beberapa kategori.
- **When** pengguna membuka navigasi kategori.
- **Then** sistem menyediakan RDPU, RDPT, RD Campuran, dan RD Saham dengan label yang konsisten.

**AC-03 — Kategori kosong**
- **Given** salah satu kategori belum memiliki produk terpublikasi.
- **When** pengguna memilih kategori tersebut.
- **Then** sistem menampilkan empty state yang informatif tanpa menghasilkan daftar produk dari kategori lain.

**AC-04 — Jumlah produk per kategori**
- **Given** sistem menampilkan jumlah item per kategori.
- **When** jumlah dihitung.
- **Then** hanya record yang memenuhi visibility dan environment filter yang dihitung.

**AC-05 — Produk lintas Manajer Investasi**
- **Given** katalog berisi produk dari beberapa Manajer Investasi.
- **When** pengguna membuka katalog tanpa filter MI.
- **Then** sistem dapat menampilkan produk dari seluruh MI yang memenuhi syarat tanpa mengunci katalog pada satu MI.

**AC-06 — Relasi MI yang valid**
- **Given** produk belum memiliki relasi MI valid atau MI terkait belum `ACTIVE` atau source MI belum terverifikasi.
- **When** sistem memvalidasi katalog.
- **Then** produk tidak diterbitkan ke daftar publik sampai relasi dan status MI diperbaiki sesuai data governance.

### B. Pencarian dan Filter Dasar

**AC-07 — Pencarian nama produk**
- **Given** pengguna memasukkan kata kunci yang cocok dengan nama produk.
- **When** pencarian dijalankan.
- **Then** sistem menampilkan produk terpublikasi yang cocok berdasarkan aturan pencarian yang ditetapkan.

**AC-08 — Pencarian nama Manajer Investasi**
- **Given** kata kunci cocok dengan nama Manajer Investasi.
- **When** pencarian dijalankan.
- **Then** sistem menampilkan produk terpublikasi yang terhubung dengan MI tersebut.

**AC-09 — Pencarian tidak peka kapitalisasi**
- **Given** pengguna memasukkan kata kunci dengan kapitalisasi berbeda dari nama tersimpan.
- **When** pencarian dilakukan.
- **Then** hasil pencarian tetap ditemukan bila karakter selain kapitalisasi sesuai.

**AC-10 — Normalisasi spasi**
- **Given** kata kunci memiliki spasi berulang atau spasi awal/akhir.
- **When** pencarian diproses.
- **Then** sistem menormalisasi spasi dasar sebelum pencocokan.

**AC-11 — Kata kunci kosong**
- **Given** kolom pencarian kosong atau hanya berisi spasi.
- **When** pengguna mengirim pencarian.
- **Then** sistem menampilkan katalog default sesuai filter yang sedang aktif dan tidak menganggap spasi sebagai kata kunci.

**AC-12 — Tidak ada hasil pencarian**
- **Given** tidak ada produk terpublikasi yang cocok dengan kata kunci.
- **When** pencarian selesai.
- **Then** sistem menampilkan empty state dan tindakan untuk menghapus kata kunci atau filter.

**AC-13 — Filter kategori**
- **Given** pengguna memilih satu kategori.
- **When** filter diterapkan.
- **Then** daftar hanya memuat produk yang kategori kanonisnya sama dengan kategori pilihan.

**AC-14 — Filter Manajer Investasi**
- **Given** pengguna memilih satu Manajer Investasi yang memiliki produk terpublikasi.
- **When** filter diterapkan.
- **Then** daftar hanya memuat produk yang terhubung dengan MI tersebut.

**AC-15 — Kombinasi pencarian dan filter**
- **Given** pengguna memasukkan kata kunci sekaligus memilih kategori/MI.
- **When** hasil diminta.
- **Then** semua kriteria diterapkan dengan operasi AND dan hasil tidak memuat record yang hanya cocok pada sebagian kriteria.

**AC-16 — Hapus filter**
- **Given** satu atau lebih filter aktif.
- **When** pengguna memilih clear/reset filter.
- **Then** sistem menghapus filter yang dipilih dan mempertahankan filter lain hanya jika pengguna memilih clear secara parsial.

**AC-17 — Filter risiko tidak dikerjakan oleh PB-24**
- **Given** pengguna meminta filter berdasarkan profil risiko/tujuan/horizon.
- **When** permintaan diteruskan.
- **Then** PB-24 menyerahkan konteks ke PB-26 atau menampilkan navigasi yang sesuai; PB-24 tidak menghitung rekomendasi/filter risiko sendiri.

### C. Pengurutan dan Navigasi Daftar

**AC-18 — Urut nama A–Z**
- **Given** katalog memiliki beberapa produk.
- **When** pengguna memilih sort nama A–Z.
- **Then** daftar diurutkan secara deterministik berdasarkan nama ternormalisasi dengan tie-breaker stabil.

**AC-19 — Urut nama Z–A**
- **Given** katalog memiliki beberapa produk.
- **When** pengguna memilih sort nama Z–A.
- **Then** daftar diurutkan terbalik berdasarkan nama ternormalisasi dengan tie-breaker stabil.

**AC-20 — Urut pembaruan terbaru**
- **Given** produk memiliki metadata waktu pembaruan katalog/sumber.
- **When** pengguna memilih sort terbaru.
- **Then** record diurutkan menurut field waktu yang didefinisikan dan label sort menjelaskan basis tanggal yang digunakan.

**AC-21 — Pagination stabil**
- **Given** hasil katalog melampaui ukuran halaman.
- **When** pengguna berpindah halaman atau load more.
- **Then** sistem tidak mengulang atau melewatkan item secara tidak terkendali selama snapshot query yang sama dan menggunakan tie-breaker stabil.

**AC-22 — Perubahan filter mengatur ulang posisi halaman**
- **Given** pengguna berada di halaman katalog selain halaman pertama.
- **When** pengguna mengubah kata kunci, filter, atau urutan.
- **Then** sistem mengembalikan posisi daftar ke halaman pertama untuk menghindari halaman kosong yang menyesatkan.

**AC-23 — Membuka detail produk**
- **Given** pengguna memilih kartu produk yang dipublikasikan.
- **When** pengguna menekan tindakan lihat detail.
- **Then** sistem meneruskan product ID kanonis ke PB-25 tanpa menyalin atau mengubah master product.

### D. Sumber, Data Demo, dan Visibilitas

**AC-24 — Sumber data wajib**
- **Given** produk akan ditampilkan kepada pengguna.
- **When** sistem memeriksa kelayakan publikasi.
- **Then** produk memiliki setidaknya satu source record yang relevan, sumber dapat ditelusuri, dan tanggal pengambilan/pembaruan dicatat.

**AC-25 — Waktu pembaruan ditampilkan**
- **Given** produk memiliki `retrieved_at` atau `verified_at` yang valid.
- **When** kartu/list produk ditampilkan.
- **Then** informasi waktu pembaruan yang sesuai kebijakan ditampilkan atau tersedia pada detail metadata; sistem tidak menyamakan data date/as-of dengan waktu pengambilan.

**AC-26 — Produk DEMO diberi label**
- **Given** record memiliki `data_mode=DEMO`.
- **When** record ditampilkan pada environment demo.
- **Then** label DEMO/SIMULASI terlihat jelas dan record tidak dipresentasikan sebagai data aktual.

**AC-27 — Data DEMO tidak masuk katalog LIVE**
- **Given** produk DEMO berada dalam database.
- **When** katalog LIVE diminta.
- **Then** query LIVE mengecualikan seluruh record DEMO dan tidak mengandalkan penyembunyian label di client.

**AC-28 — Produk draft tidak tampil**
- **Given** produk berstatus `DRAFT` atau belum melewati review.
- **When** katalog publik diminta.
- **Then** produk tidak ditampilkan.

**AC-29 — Produk inactive/archived tidak tampil**
- **Given** produk berstatus `INACTIVE` atau `ARCHIVED`.
- **When** katalog publik diminta.
- **Then** produk tidak tampil pada pencarian, kategori, jumlah item, atau endpoint publik lain.

**AC-30 — Sumber ditolak/kedaluwarsa**
- **Given** source record yang diwajibkan berstatus rejected/expired atau tidak lagi memenuhi aturan kualitas.
- **When** publikasi atau query katalog dijalankan.
- **Then** sistem menahan produk atau menandainya sesuai status review yang diizinkan; sistem tidak menganggap source tersebut valid secara otomatis.

**AC-31 — Informasi tidak tersedia tidak dikarang**
- **Given** atribut katalog opsional belum tersedia dari sumber.
- **When** produk ditampilkan.
- **Then** sistem mengosongkan/menyembunyikan atribut opsional sesuai UI dan tidak membuat angka atau teks perkiraan.

**AC-32 — Data historis/FFS bukan ditimpa oleh katalog**
- **Given** pengguna meminta nilai NAB, AUM, kinerja, atau komponen FFS.
- **When** katalog menampilkan tautan/preview data tersebut.
- **Then** nilai dibaca dari source owner PB-22/PB-23/PB-25 dengan tanggal data dan sumber; PB-24 tidak menulis ulang sumber tersebut.

### E. Netralitas dan Batas Peran

**AC-33 — Tidak ada ranking rekomendasi default**
- **Given** katalog menampilkan daftar produk.
- **When** pengguna melihat urutan default.
- **Then** urutan menggunakan aturan netral yang terdokumentasi dan tidak menggunakan return, komisi, sponsorship, atau referral sebagai faktor tersembunyi.

**AC-34 — Sponsored content diberi label**
- **Given** terdapat konten sponsor/placement yang disetujui pada ruang katalog.
- **When** konten tersebut ditampilkan.
- **Then** konten diberi label sponsor yang jelas dan dipisahkan dari urutan katalog organik.

**AC-35 — Tidak mengasumsikan APERD tersedia**
- **Given** produk muncul di katalog.
- **When** pengguna melihat produk.
- **Then** sistem tidak menyatakan produk tersedia untuk dibeli pada APERD tertentu tanpa hasil verifikasi PB-27.

**AC-36 — Tidak menjadi APERD/MI atau kanal transaksi**
- **Given** pengguna mencari tombol pembelian langsung dari katalog PB-24.
- **When** tindakan tersebut tidak didukung ruang lingkup PB-24.
- **Then** sistem mengarahkan pengguna ke detail produk/PB-27 sesuai alur yang sah dan tidak memproses pembelian unit penyertaan.

### F. Kualitas Data, Keamanan, dan Ketahanan

**AC-37 — Pencegahan produk duplikat**
- **Given** admin memasukkan produk dengan kode eksternal yang sama atau kombinasi nama normalisasi dan MI yang sangat mirip.
- **When** service menerima data.
- **Then** sistem mendeteksi potensi duplikasi dan meminta pemeriksaan/konfirmasi sesuai kewenangan; sistem tidak menghapus record lama otomatis.

**AC-38 — Product ID stabil**
- **Given** produk telah direferensikan PB-22, PB-23, PB-25, PB-26, atau PB-27.
- **When** nama tampilan atau atribut non-key dikoreksi.
- **Then** product ID kanonis tetap sama dan referensi downstream tidak rusak.

**AC-39 — Data source dan environment terisolasi**
- **Given** katalog memiliki record DEMO dan LIVE.
- **When** endpoint membaca data.
- **Then** filter environment diterapkan di server dan query tidak menggabungkan kedua environment.

**AC-40 — Akses admin melalui RBAC**
- **Given** petugas ingin membuat, mengubah, publish, unpublish, atau archive produk.
- **When** service menerima perintah.
- **Then** service memvalidasi permission dari PB-30 pada backend dan mencatat action melalui audit service.

**AC-41 — Input divalidasi**
- **Given** nama kosong, kategori tidak dikenal, URL tidak valid, atau relasi MI tidak sah.
- **When** data produk disimpan.
- **Then** sistem menolak input dengan validation error yang dapat ditindaklanjuti.

**AC-42 — Hasil katalog konsisten lintas halaman**
- **Given** pengguna menelusuri beberapa halaman hasil dengan filter dan urutan sama.
- **When** dataset tidak berubah atau cursor snapshot masih berlaku.
- **Then** item tidak terduplikasi dan urutan tetap deterministik.

**AC-43 — Gangguan service dependency**
- **Given** product catalogue service atau source metadata dependency gagal.
- **When** katalog diminta.
- **Then** sistem menampilkan error/retry state yang aman atau cache terverifikasi sesuai freshness policy; sistem tidak mengubah record tidak diketahui menjadi Available.

**AC-44 — Akses katalog mengikuti access policy yang ditetapkan**
- **Given** pengguna membuka katalog dalam kondisi sudah login atau belum login.
- **When** sistem memeriksa konfigurasi akses katalog pada environment tersebut.
- **Then** sistem hanya mengizinkan read-only discovery sesuai access policy yang disetujui; apabila katalog dikonfigurasi publik, visitor dapat melihat produk published, sedangkan apabila dikonfigurasi private, login diwajibkan. Fitur personal/berproteksi tetap mengikuti autentikasi dan entitlement PB terkait.

## 7. Open Decisions untuk Product Owner/Data Owner

1. **Access policy katalog:** PRD menetapkan fitur katalog tetapi belum mengunci apakah discovery read-only terbuka untuk visitor atau memerlukan login. AC-44 sengaja mendukung kedua konfigurasi sampai PO memutuskan.
2. **Default sort:** tentukan apakah alfabetis A–Z menjadi default atau ada urutan netral lain; urutan tidak boleh dipengaruhi komisi/sponsorship/referral.
3. **Freshness threshold:** tetapkan masa berlaku sumber per jenis field/sumber setelah Data Owner menilai frekuensi perubahan.
4. **External product/MI code:** tentukan provider namespace dan uniqueness rule setelah sumber data final dipilih.
5. **Risk label pada kartu katalog:** putuskan apakah ditampilkan pada kartu atau hanya di PB-25; bila ditampilkan, harus bersumber dan tidak boleh diperlakukan sebagai suitability assessment.

## 8. Business Rules yang Digunakan

- **BR-01:** Ruang lingkup produk adalah RDPU, RDPT, RD Campuran, dan RD Saham.
- **BR-02 sampai BR-04:** OrcaPedia bukan MI/APERD, tidak menguasai dana investasi, dan tidak menangani KYC atau transaksi pembelian/penjualan reksa dana.
- **BR-36:** Setiap data produk yang ditampilkan harus memiliki sumber data dan tanggal/waktu pembaruan.
- **BR-37:** Data demo/mock wajib diberi label simulasi dan tidak disajikan sebagai aktual.
- **BR-38 sampai BR-39:** Ketersediaan produk dipetakan per APERD dan hanya boleh disebut Available bila diverifikasi oleh sumber yang dapat dipertanggungjawabkan; proses ini PB-27.
- **BR-40:** Kinerja historis wajib menampilkan periode/tanggal dan disclaimer; tampilan detail utama berada pada PB-25/PB-23.
- **BR-41 sampai BR-42:** Metodologi filter/urutan transparan dan tidak memihak; komisi/sponsorship tidak boleh menjadi faktor ranking tersembunyi.
- **BR-43:** Peringatan profil risiko bersifat edukatif dan diproses PB-26, bukan penilaian suitability resmi PB-24.
- **BR-49 sampai BR-50:** Konten/sumber harus memiliki owner/reviewer/status/update date; sponsorship diberi label dan dipisahkan.
- **BR-51 sampai BR-54:** Tidak menjanjikan return, tidak memberi nasihat investasi personal tanpa kewenangan, mematuhi pemrosesan data, dan tidak menjalankan aktivitas agregasi/referral komersial sebelum persyaratan yang relevan dipenuhi.

## 9. Non-Functional Requirements

### 8.1 Performance

- Endpoint daftar dan pencarian harus menggunakan pagination serta index yang sesuai.
- Search request harus dibatasi panjang input, ukuran halaman, dan frekuensi sesuai rate limit umum platform.
- Katalog tidak boleh melakukan join berat terhadap historical NAV, FFS holdings, atau availability per APERD untuk menghasilkan daftar dasar.

### 8.2 Security

- Katalog read endpoint hanya mengeluarkan field publik yang diizinkan.
- Endpoint admin dibatasi oleh RBAC PB-30 dan validasi permission server-side.
- URL sumber eksternal tidak boleh digunakan untuk arbitrary server-side fetch; domain/protokol divalidasi.
- Tidak menampilkan identifier internal yang sensitif, secret, atau data pribadi.

### 8.3 Data Integrity & Traceability

- Product ID stabil dan unik.
- Kategori hanya menerima empat kode yang diizinkan.
- Relasi produk–MI wajib valid untuk produk published.
- Setiap produk published wajib mempunyai source record yang sesuai kebijakan.
- Data source memiliki timestamp data-as-of, retrieval, dan verification yang berbeda.
- Environment DEMO dan LIVE dipisahkan secara konsisten.
- Penghapusan fisik produk yang telah direferensikan domain lain harus dibatasi; gunakan status lifecycle.

### 8.4 Availability & Recovery

- Kegagalan source provider tidak boleh membuat data stale dianggap baru.
- Cache katalog hanya digunakan sesuai freshness/status policy dan harus memuat waktu terakhir update.
- Jika data tidak layak ditampilkan, sistem dapat menyembunyikan atribut/produk terkait atau menampilkan status informasi sesuai keputusan governance.

### 8.5 Accessibility & Usability

- Kategori dan filter memiliki label jelas dan dapat diakses dengan keyboard.
- Empty state, loading, error, dan stale-data state harus mudah dibedakan.
- Label DEMO/SIMULASI harus terlihat dan tidak hanya tersedia pada tooltip tersembunyi.

## 10. Ketergantungan dan Integrasi

| Dependency | Peran terhadap PB-24 | Batas tanggung jawab |
|---|---|---|
| PB-25 Product Detail | Menerima product ID dan menampilkan informasi rinci. | PB-24 tidak menyimpan seluruh data detail. |
| PB-26 Risk-Based Filtering | Menggunakan daftar product ID dan atribut produk untuk penyaringan edukatif. | PB-24 tidak melakukan penilaian profil risiko. |
| PB-22 FFS Data | Menghubungkan product ID ke snapshot FFS published. | PB-24 tidak memiliki source FFS atau snapshot. |
| PB-23 Analysis | Menggunakan product ID sebagai referensi analisis. | PB-24 tidak menyimpan hasil perhitungan. |
| PB-27 Availability Mapping | Memetakan product ID ke APERD. | Product existence bukan bukti availability. |
| PB-30 Admin/Governance | RBAC, source review, audit, dan administrasi master data. | PB-30 mengelola akses dan workflow umum; data master tetap dimiliki service katalog PB-24. |

## 11. API/Service Contract Ringkas

### 10.1 `ListMutualFundProducts`

**Input:** environment, category (optional), investment_manager_id (optional), keyword (optional), sort_code, cursor/page, page_size.

**Output minimum:** product_id, product_name, category_code/label, investment_manager_id/name, catalogue_status, data_mode, source_updated_at/display_updated_at, next_cursor, result_count (bila tersedia efisien).

**Aturan:** hanya mengembalikan record PUBLISHED, field publik, environment yang sama, dan source/quality state yang memenuhi visibility policy.

### 10.2 `GetMutualFundProductCatalogueFilters`

**Input:** environment, optional category.

**Output:** daftar kategori yang didukung, Manajer Investasi yang memiliki produk eligible, jumlah opsional, dan versi filter/cached_at.

**Aturan:** daftar filter hanya bersumber dari record eligible yang dapat dilihat; tidak boleh menampilkan MI yang tidak punya produk katalog publik kecuali kebutuhan UX secara eksplisit mengizinkan.

### 10.3 `SearchMutualFundProducts`

**Input:** keyword, environment, category/MI filters, sort, pagination.

**Output:** struktur hasil yang sama dengan ListMutualFundProducts plus normalized search metadata bila diperlukan.

**Aturan:** search hanya pada nama produk dan nama MI di baseline; tidak mencari isi FFS atau data APERD.

### 10.4 `GetMutualFundProductReference`

**Input:** product_id, caller/service identity.

**Output:** canonical product_id, product_name, category, investment_manager reference, catalogue state, environment, data mode.

**Aturan:** service-to-service untuk PB terkait; hanya field yang diperlukan dan tidak boleh menjadikan PB lain dapat mengubah master.

### 10.5 `CreateOrUpdateMutualFundProduct`

**Input:** product/MI payload, source reference, data mode, actor, idempotency/correlation ID.

**Output:** product_id/manager_id, validation results, duplicate candidates, current state.

**Aturan:** admin/ingestion only; RBAC dari PB-30, validasi kategori dan sumber, source provenance, duplikasi, environment, serta immutable-key rules.

### 10.6 `PublishMutualFundProduct`

**Input:** product_id, review reference, actor, approval state.

**Output:** publication status, published_at, validation summary.

**Aturan:** publikasi hanya setelah mandatory fields, MI relation, source records, and environment checks pass; action diaudit melalui PB-30.

## 12. Data yang Tidak Boleh Disimpan pada PB-24

1. Password, OTP, token, session secret, credential payment, atau data autentikasi.
2. Jawaban risk profiling, financial readiness, serta data personal pengguna; dimiliki PB-05 sampai PB-07.
3. Subscription, payment, order, quota, dan FFS Lab session/usage.
4. Binary dokumen FFS atau salinan snapshot FFS; referensi/isi FFS dikelola PB-22.
5. Historical NAV time-series, return calculations, volatility, drawdown, risk score, DCA output, dan analisis historis; dimiliki PB-23.
6. Detail produk yang berubah berkala bila sudah menjadi domain PB-25/PB-22/PB-23, seperti NAV/AUM/kinerja/Expense Ratio; simpan di sumber pemilik dan tampilkan melalui read contract.
7. Relasi status availability produk-APERD, minimum purchase per APERD, biaya, atau metode pembayaran APERD; dimiliki PB-27.
8. Referral code/deep link/conversion record; dimiliki PB-29.
9. Duplicate admin roles, permissions, audit log umum, atau policy document master PB-30.
10. Data DEMO tanpa penanda environment/mode yang jelas.
11. Angka, kategori risiko, nama MI, atau status produk yang dikarang/diestimasi tanpa sumber.
12. Data yang diperoleh tanpa hak akses, lisensi, atau dasar penggunaan yang disetujui.

## 13. Catatan Implementasi dan Migration

### 12.1 Entitas Baru

Baseline PB-24 membutuhkan tiga entitas baru:

- `investment_managers` — master Manajer Investasi.
- `mutual_fund_products` — master produk reksa dana dan relasi ke MI.
- `product_data_sources` — provenance/sumber untuk field katalog dan review sumber.

Kategori produk menggunakan enum/reference code terkontrol (`RDPU`, `RDPT`, `RD_CAMPURAN`, `RD_SAHAM`) dan tidak membutuhkan tabel kategori baru pada baseline.

### 12.2 Urutan Migration

1. Pastikan UUID type, timestamp convention, environment/data mode enum, dan shared audit interfaces disepakati di schema terpusat.
2. Buat `investment_managers`.
3. Buat `mutual_fund_products` dengan FK ke `investment_managers`.
4. Buat `product_data_sources` dengan FK ke `mutual_fund_products`.
5. Tambahkan unique/index/constraint untuk kode produk, pencarian nama, kategori/status/environment, relasi MI, dan provenance.
6. Seed kategori sebagai enum/reference code; seed MI hanya dari sumber yang sah dan disetujui.
7. Import produk kurasi Phase 1 ke status DRAFT terlebih dahulu.
8. Jalankan duplicate review, source review, manager relation validation, serta data mode check.
9. Publish hanya record yang lolos semua validasi.
10. Integrasikan consumer PB-22/PB-23/PB-25/PB-26/PB-27 melalui canonical product ID.

### 12.3 Data Migration Rules

- Hindari hard delete untuk product/MI yang sudah mempunyai FK downstream; gunakan `INACTIVE`/`ARCHIVED` dan `ON DELETE RESTRICT`.
- Perubahan kategori harus melewati review karena dapat memengaruhi filter dan analisis downstream.
- Perubahan nama tidak mengubah UUID product.
- External product code harus namespaced berdasarkan source/provider bila kode tidak globally unique.
- Source record tidak boleh dihapus bila menjadi satu-satunya bukti untuk record published; gunakan status revoked/expired dan buat record baru bila perlu.
- Seed data demo diberi `data_mode=DEMO`, `environment=DEMO`, dan label UI wajib.
- Import real/curated data tidak boleh dilakukan sebelum sumber, hak penggunaan, data-as-of, dan reviewer teridentifikasi.

## 14. Panduan Pengujian Database dan Service

1. Create product dengan empat kategori yang valid berhasil pada status DRAFT.
2. Kategori di luar empat kode baseline ditolak.
3. Product reference ke MI yang tidak ada ditolak oleh FK.
4. Duplikasi external product code dalam namespace source yang sama ditolak atau ditandai duplicate candidate sesuai constraint final.
5. Product name + MI yang sama menimbulkan duplicate warning tanpa hard delete otomatis.
6. PUBLISH ditolak jika mandatory source record tidak ada/invalid.
7. PUBLISHED product muncul pada katalog dengan sumber dan waktu update yang sesuai.
8. DRAFT, INACTIVE, ARCHIVED tidak muncul dalam list, search, filter, maupun count publik.
9. DEMO tidak pernah muncul pada environment LIVE.
10. Filter category dan MI mengembalikan record yang sesuai secara AND.
11. Keyword pada nama MI mengembalikan produk MI terkait.
12. Sorting alfabetis mempunyai tie-breaker stabil ketika nama sama.
13. Cursor/pagination tidak menggandakan item pada dataset tetap.
14. Update nama tidak mengubah `product_id`.
15. Unpublish/archived product yang telah direferensikan PB downstream tidak menghapus FK atau histori.
16. PB-22/PB-23 dapat membaca canonical product ID dan tidak dapat mengubah master product.
17. PB-27 dapat membuat mapping berdasarkan canonical product ID tanpa membuat product duplikat.
18. Audit event untuk create/update/publish/archive dapat dilihat melalui PB-30 sesuai permission.
19. Search menolak input yang melebihi batas dan menerapkan rate limit.
20. Service dependency timeout menghasilkan error/fallback sesuai freshness policy, bukan data palsu.

## 15. Ringkasan Keputusan Database

| Aspek | Keputusan |
|---|---|
| Keputusan | **Perlu — 3 entitas baru** |
| Entitas baru | `investment_managers`, `mutual_fund_products`, `product_data_sources` |
| Master produk | PB-24 |
| Master Manajer Investasi | PB-24 |
| Kategori | Enum/reference code terkontrol, tanpa lookup table baseline |
| Source/provenance katalog | PB-24 melalui `product_data_sources` |
| Source FFS dan snapshot | PB-22, direferensikan berdasarkan product ID |
| Analysis dan historical NAV | PB-23 |
| Detail produk | PB-25; reuse product ID |
| Risk-based filtering | PB-26 |
| Product–APERD availability | PB-27 |
| Admin RBAC dan audit | PB-30 |
| Data demo | Terisolasi melalui environment dan data_mode |
| Hard delete | Dilarang untuk data yang telah direferensikan; gunakan lifecycle status |

## 16. Catatan Implementasi System Analyst

1. Ketiga entitas merupakan bagian dari satu schema/database terpusat OrcaPedia. Jangan membuat database terpisah khusus PB-24.
2. `mutual_fund_products.id` adalah canonical product identity untuk seluruh domain downstream.
3. `investment_managers` merupakan master entitas; nama MI tidak boleh disalin sebagai string bebas pada setiap produk tanpa relasi.
4. Source provenance tidak identik dengan audit log. `product_data_sources` membuktikan dari mana informasi produk berasal; audit PB-30 membuktikan siapa melakukan perubahan dan kapan.
5. PB-24 harus menyediakan API/service contract; PB lain tidak boleh membaca/mengubah tabel master secara langsung bila arsitektur akhir memakai domain service boundary.
6. Field detail yang sudah dimiliki PB-22/PB-23/PB-25/PB-27 tidak boleh diduplikasi pada master produk hanya demi mempermudah tampilan katalog.
7. `tech-stack.md`, `db/schema.prisma`, nama enum, aturan tenant/environment, strategi soft delete, search engine, dan format audit final harus diselaraskan pada System Design/technical design berikutnya.
8. Keputusan apakah data master MI membutuhkan versi historis terpisah, apakah external product code unik global atau per provider, serta batas freshness tiap source masih perlu disepakati Product Owner/Data Owner sebelum production.
