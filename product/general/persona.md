# USER PERSONAS & UX ARCHITECTURE GUIDE: ORCAPEDIA
**Dokumen Acuan Desain Antarmuka & Arsitektur Front-End**

* **Versi Dokumen:** 1.0 (Baseline UX Architecture)
* **Referensi Induk:** `prd.md` (OrcaPedia PRD v1.0 — Bagian 1.6, 3.1, 3.2, 5.4, & 5.5)
* **Target Platform:** Web Responsif (Desktop-First Productivity & Mobile-First Reading)
* **Penyusun:** Principal UI/UX Designer & Senior Front-End Architect

---

## 1. PENDAHULUAN & METODOLOGI PEMETAAN UX

Dalam merancang **OrcaPedia** sebagai *pre-transaction decision layer*, antarmuka tidak boleh dirancang seperti aplikasi *trading* yang memicu impulsivitas, maupun seperti portal berita yang membosankan. UI/UX harus menjembatani **kecemasan kognitif pemula** dengan **ketajaman analitis investor lanjutan**.

Berdasarkan `prd.md`, pengguna OrcaPedia dipetakan ke dalam **5 Arketipe Utama (4 B2C + 1 B2B)** yang mencerminkan spektrum literasi, kesiapan finansial, dan tingkat langganan (*entitlement state*):

1. **Raka Pratama (23) — *The Anxious Beginner*** (Status: *Belum Siap Berinvestasi* / *Free Tier*)
2. **Nadia Kusuma (27) — *The Cautious Optimizer*** (Status: *Moderat* / *Free $\rightarrow$ Basic Tier*)
3. **Dimas Prakoso (32) — *The Analytical Self-Directed Learner*** (Status: *Agresif* / *Plus $\rightarrow$ Premium Tier*)
4. **Siti Rahmawati (29) — *The Multi-Platform Comparer*** (Status: *Comparison-Focused* / *Registered User*)
5. **Budi Santoso (41) — *The B2B HR & Community Enabler*** (Status: *Institusi / Mitra B2B*)

---

## 2. PROFIL PERSONA MENDALAM & IMPLIKASI UI/UX

---

### PERSONA 1: Raka Pratama — *"The Anxious Beginner"*
> *"Saya ingin uang tabungan saya tidak tergerus inflasi, tapi setiap buka aplikasi investasi, istilah seperti NAB, Expense Ratio, dan Bank Kustodian bikin saya takut salah pencet."*

#### A. Profil & Konteks
* **Demografi:** 23 tahun, *Fresh Graduate / Junior Staff* di Jakarta, penghasilan Rp5,5 juta/bulan.
* **Tingkat Literasi:** Nol hingga dasar (*Beginner / New Learner*). Belum memiliki dana darurat yang cukup dan masih mencicil kebutuhan awal kerja.
* **Tier & Status PRD:** *Registered User* $\rightarrow$ *Free Tier* $\rightarrow$ Hasil Kuis: **Belum Siap Berinvestasi** (*Financial Readiness Guardrail*).
* **Fitur Kunci PRD:** `PB-01` (Landing), `PB-02` (Registrasi), `PB-05`–`PB-08` (Risk & Readiness Profiling), `PB-11` (Level 1 Foundation).

#### B. Goals & Pain Points
* **Goals:** Memahami cara kerja reksa dana dari nol tanpa merasa bodoh, mengetahui apakah kondisi keuangannya sudah layak mulai berinvestasi, dan merasa aman bahwa uangnya tidak akan hilang.
* **Pain Points (Frustrasi UX):**
  * Terintimidasi oleh grafik *candlestick* dan angka persentase merah/hijau yang berkedip.
  * Takut aplikasi langsung memotong saldo atau mewajibkan unggah KTP sebelum ia paham.
  * Bingung membedakan antara Manajer Investasi, APERD, dan Bank Kustodian.

#### C. Implikasi Desain UI/UX & Arsitektur Front-End
* **Progressive Disclosure (Pengungkapan Bertahap):** Sembunyikan metrik kompleks (*Sharpe Ratio*, *Drawdown*) di antarmuka Raka. Tampilkan antarmuka yang lapang (*generous whitespace*), kartu belajar mikro (*bite-sized cards*), dan ilustrasi alur dana yang menenangkan.
* **Readiness State UI (`BR-08`):** Ketika sistem mendeteksi status *Belum Siap Berinvestasi*, komponen *Call-to-Action* (CTA) di Dashboard **tidak boleh** mengarah ke katalog produk berisiko tinggi, melainkan memprioritaskan modul *"Membangun Dana Darurat & Kesiapan Finansial"* dengan banner edukatif berwarna hangat (*Warm Amber* `#F59E0B`), bukan merah peringatan.
* **Interactive Glossary Tooltips:** Setiap istilah pasar modal di Level 1 dilengkapi *inline dashed-underline tooltip* yang memunculkan definisi bahasa sehari-hari saat di-*hover* atau di-*tap* tanpa meninggalkan halaman baca.

---

### PERSONA 2: Nadia Kusuma — *"The Cautious Optimizer"*
> *"Saya sudah punya rekening di Bibit dan Bareksa, dan rutin beli Reksa Dana Pasar Uang. Sekarang saya mau pindah ke Pendapatan Tetap, tapi bingung cara membaca Fund Fact Sheet dan memilih produk yang biayanya paling efisien."*

#### A. Profil & Konteks
* **Demografi:** 27 tahun, *UI/UX Researcher / Marketing Specialist* di Bandung, penghasilan Rp11 juta/bulan.
* **Tingkat Literasi:** Menengah (*Developing Learner*). Sudah paham konsep dasar reksa dana, tetapi belum mahir membedah dokumen *Fund Fact Sheet* (FFS).
* **Tier & Status PRD:** *Free Tier* (terkena batas kuota Level 2) $\rightarrow$ target konversi **Basic Subscriber (Rp5.000/bulan)** atau **Plus Subscriber (Rp15.000/bulan)**.
* **Fitur Kunci PRD:** `PB-09`–`PB-10` (Artikel & Video), `PB-12` (Level 2 Intermediate + Kuota 3 unit/5 jam), `PB-14` (Progress & Assessment), `PB-15`–`PB-20` (Subscription & Checkout).

#### B. Goals & Pain Points
* **Goals:** Belajar membaca *Top Holdings*, *Expense Ratio*, dan *Benchmark* pada FFS; menguji pemahaman lewat kuis; serta mengakses materi Level 2 tanpa terputus saat sedang fokus belajar di akhir pekan.
* **Pain Points (Frustrasi UX):**
  * Dokumen PDF *Fund Fact Sheet* dari Manajer Investasi terlalu kecil, padat teks, dan sulit dibaca di layar ponsel.
  * Tiba-tiba terkunci *paywall* secara kasar tanpa kejelasan kapan kuota gratisnya pulih kembali.
  * Khawatir berlangganan aplikasi yang otomatis memotong saldo tiap bulan (*auto-renewal trap*).

#### C. Implikasi Desain UI/UX & Arsitektur Front-End
* **Quota & Countdown Telemetry (`BR-12`, `BR-13`):** Pada *header* modul Level 2 bagi pengguna *Free*, tampilkan indikator kuota visual yang jujur (misal: `Sisa Kuota Gratis: 2/3 Materi`). Saat kuota habis (`0/3`), tampilkan *live countdown timer* real-time (`Reset dalam 04:58:12`) berdampingan dengan opsi *upgrade* ke paket **Basic (Rp5.000/bln)** secara elegan tanpa memblokir akses ke Level 1.
* **Transparent Manual-Renewal Checkout (`BR-26`):** Pada halaman *checkout* (`PB-17`), tegaskan secara visual dengan lencana *"Perpanjangan Manual — Tidak Ada Auto-Debit Otomatis"* untuk membangun kepercayaan tinggi sebelum pembayaran QRIS/VA.
* **Bite-Sized Multimodal Player:** Tata letak halaman belajar memadukan pemutar video ringkas (dengan transkrip/poin utama di sampingnya pada desktop) dan tombol lanjut ke kuis mini (*Assessment*) dalam satu alur tanpa *reload* halaman.

---

### PERSONA 3: Dimas Prakoso — *"The Analytical Self-Directed Learner"*
> *"Saat suku bunga BI naik, beberapa Reksa Dana Pendapatan Tetap saya terkoreksi. Saya butuh alat untuk membandingkan drawdown antar-produk dan memahami dampak makroekonominya secara objektif sebelum memutuskan langkah."*

#### A. Profil & Konteks
* **Demografi:** 32 tahun, *Product Manager / Senior Engineer* di Tangerang/Jakarta, penghasilan Rp24 juta/bulan.
* **Tingkat Literasi:** Lanjutan (*Self-Directed / Advanced Learner*). Memahami pasar modal, memiliki portofolio di beberapa APERD, dan sangat kritis terhadap data.
* **Tier & Status PRD:** **Plus Subscriber (Rp15.000/bln)** atau **Premium Subscriber (Rp30.000/bln)** + pembeli satuan Level 3 (`My Library`).
* **Fitur Kunci PRD:** `PB-13` (Level 3 Advanced), `PB-16` (One-Time Purchase), `PB-21`–`PB-23` (**Orca FFS Lab**, *DCA Simulator*, *Sonar Behavioral Guard*, *Sonar Market Pulse*).

#### B. Goals & Pain Points
* **Goals:** Membedah komponen FFS secara interaktif, membandingkan konsistensi kinerja historis 2–3 produk terhadap *benchmark*-nya, dan membaca analisis *Sonar Market Pulse* saat terjadi gejolak makroekonomi.
* **Pain Points (Frustrasi UX):**
  * Aplikasi ritel terlalu menyederhanakan data sehingga informasi *drawdown* dan pergeseran alokasi portofolio sulit dianalisis.
  * Sesi kuota FFS Lab (pada paket Plus: 3 sesi/bulan) terasa membingungkan jika definisi "1 sesi" tidak jelas di antarmuka.

#### C. Implikasi Desain UI/UX & Arsitektur Front-End
* **High-Density Ergonomic Workspace (FFS Lab):** Untuk `PB-22` & `PB-23`, rancang antarmuka bergaya *split-pane analytical workspace* (mirip *Notion/Linear* atau terminal riset modern) dengan kontras tinggi, grafik interaktif berbasis SVG/Canvas yang responsif saat di-*hover*, dan *hotspot* komponen FFS yang dapat diklik untuk membuka panel inspeksi di sisi kanan.
* **Explicit Session & Credit Guard (`BR-17`, `BR-23`):** Sebelum pengguna *Plus* memulai sesi baru di FFS Lab atau menggunakan kredit Level 3, tampilkan *confirmation micro-modal* atau indikator jelas: *"Menggunakan 1 dari 3 sesi FFS Lab bulan ini (Sisa: 2 sesi)"* agar tidak terjadi konsumsi kuota secara tidak sengaja.
* **Sonar Market Pulse & Behavioral Guard UI:** Sajikan analisis gejolak pasar dengan struktur *Executive Brief* (Ringkasan Dampak $\rightarrow$ Konteks Historis $\rightarrow$ Catatan Risiko) yang dilengkapi label kepatuhan tegas bahwa fitur ini adalah simulasi/analisis edukatif, bukan instruksi jual-beli (`BR-52`).

---

### PERSONA 4: Siti Rahmawati — *"The Multi-Platform Comparer"*
> *"Saya sudah menentukan satu produk Reksa Dana Pendapatan Tetap incaran. Sekarang saya cuma mau tahu: produk ini ada di APERD mana saja, minimal belinya berapa, dan bagaimana cara langsung menuju aplikasinya."*

#### A. Profil & Konteks
* **Demografi:** 29 tahun, *Akuntan / Staf Keuangan* di Surabaya, penghasilan Rp9 juta/bulan.
* **Tingkat Literasi:** Menengah (*Goal-Oriented Evaluator*). Fokus pada efisiensi biaya dan kejelasan saluran distribusi.
* **Tier & Status PRD:** *Registered User* (mengakses katalog publik & perbandingan Multi-APERD).
* **Fitur Kunci PRD:** `PB-24`–`PB-29` (Katalog Produk, Detail Produk, Filter Risiko, *APERD Availability Mapping*, *Multi-APERD Comparison*, *Referral & Handoff*).

#### B. Goals & Pain Points
* **Goals:** Memfilter produk sesuai profil risikonya, memastikan tanggal pembaruan data produk masih segar, melihat APERD mana yang benar-benar menyediakan produk tersebut, dan berpindah ke aplikasi APERD tanpa tersesat.
* **Pain Points (Frustrasi UX):**
  * Mengira suatu produk tersedia di semua aplikasi APERD, ternyata saat dibuka di aplikasi tujuan produknya tidak ada.
  * Curiga urutan produk di bagian paling atas merupakan iklan titipan sponsor yang disembunyikan.
  * Khawatir data pribadinya dikirim sembarangan ke pihak ketiga tanpa izin.

#### C. Implikasi Desain UI/UX & Arsitektur Front-End
* **Data Provenance & Verification Badges (`BR-36`–`BR-39`):** Setiap kartu produk wajib menampilkan stempel metadata kecil namun jelas: `Sumber: FFS Manajer Investasi | Diperbarui: [Tanggal]`. Pada tabel APERD, gunakan indikator status visual yang tegas:
  * 🟢 **Available (Terverifikasi)** — tombol *Handoff* aktif.
  * ⚪ **Not Available** — dinonaktifkan dengan keterangan jelas.
  * 🟡 **Pending Verification** — tidak boleh diklaim tersedia.
* **Neutrality & Sponsored Separation (`BR-41`, `BR-42`):** Sediakan *dropdown* pengurutan (*Sort By*) yang transparan (*Expense Ratio Terendah*, *Minimal Pembelian Terendah*, *Kesesuaian Profil Risiko*). Jika ada item bersponsor, pisahkan dalam wadah khusus dengan lencana `Konten Sponsor` yang kontras.
* **Transparent Handoff Consent Modal (`PB-29`, `BR-46`, `BR-47`):** Saat Siti mengklik *"Lanjut ke [Nama APERD]"*, tampilkan dialog transisi yang merangkum: (1) Produk & APERD tujuan, (2) Penegasan bahwa KYC dan transaksi terjadi sepenuhnya di sistem APERD, dan (3) Kotak centang persetujuan (*explicit consent*) apabila ada parameter/data rujukan yang diteruskan.

---

### PERSONA 5: Budi Santoso — *"The B2B HR & Community Enabler"*
> *"Perusahaan kami ingin mengadakan program literasi reksa dana untuk 200 karyawan agar mereka tidak terjebak investasi bodong, tapi kami tidak mau repot mengurus pemotongan gaji atau tanggung jawab pengelolaan dana."*

#### A. Profil & Konteks
* **Demografi:** 41 tahun, *People & Culture Manager* atau *Koordinator Galeri Investasi Kampus*.
* **Peran PRD:** *Institusi / Mitra B2B* (berinteraksi dengan halaman publik B2B dan tim Admin/Content Manager pada `PB-30`).
* **Batasan PRD (`1.5.9`, `5.10`):** Program B2B murni berupa edukasi, *workshop*, webinar, lisensi materi, atau *sponsorship* edukasi yang berlabel transparan—**bukan integrasi payroll maupun pemotongan gaji**.

#### B. Goals & Pain Points
* **Goals:** Menemukan mitra edukasi reksa dana yang kredibel, netral (tidak memaksa karyawan membeli produk satu sekuritas tertentu), dan mudah dijadwalkan.
* **Pain Points (Frustrasi UX):**
  * Banyak penyedia literasi keuangan yang ujung-ujungnya hanya berjualan produk investasi tertentu di akhir sesi.

#### C. Implikasi Desain UI/UX & Arsitektur Front-End
* **Dedicated B2B Value Section di Landing Page (`PB-01`):** Sediakan bagian ringkas bagi institusi/komunitas yang menjelaskan format kurikulum literasi OrcaPedia, jaminan netralitas multi-APERD, dan tombol formulir pengajuan kemitraan edukasi (*Lead Capture Form* ringan yang masuk ke antrean manajemen B2B di `PB-30`).

---

## 3. MATRIKS KEPUTUSAN DESAIN LINTAS PERSONA (UX ARCHITECTURE MATRIX)

Tabel berikut menjadi acuan wajib bagi tim UI/UX dan Front-End Engineer dalam merancang komponen dan *state* aplikasi agar tidak terjadi inkonsistensi antar-persona:

| Dimensi UX | Raka (Beginner / Free) | Nadia (Developing / Basic) | Dimas (Advanced / Plus-Premium) | Siti (Comparer / All Tiers) |
| :--- | :--- | :--- | :--- | :--- |
| **Kepadatan Informasi (*Information Density*)** | **Rendah** (Fokus 1 konsep per kartu, visual besar, minim angka). | **Sedang** (Kombinasi teks terstruktur, video, dan indikator kuota). | **Tinggi** (*Split-pane workspace*, grafik komparasi, tabel metrik). | **Terstruktur** (Matriks perbandingan kolom per APERD). |
| **Prioritas Navigasi Utama (*Primary CTA*)** | *"Lanjutkan Belajar Level 1"* / *"Cek Kesiapan Finansial"*. | *"Buka Materi Level 2"* / *"Upgrade Unlimited (Rp5rb)"*. | *"Buka Orca FFS Lab"* / *"Baca Sonar Market Pulse"*. | *"Bandingkan APERD"* / *"Lanjut ke APERD Pilihan"*. |
| **Microcopy & Tone of Voice** | Empatik, membimbing, bebas jargon (*"Pahami dulu sebelum melangkah"*). | Praktis, terukur, transparan soal kuota & langganan. | Objektif, analitis, presisi data, bebas sensasi. | Jelas, faktual, menonjolkan sumber data & tanggal verifikasi. |
| **Penanganan Risiko & Kepatuhan** | Banner *Readiness Guard* jika belum siap; penekanan keamanan Bank Kustodian. | Penegasan manual renewal & rincian hak akses sebelum *checkout*. | Disclaimer tegas bahwa analisis FFS Lab & Sonar bukan nasihat jual-beli. | Stempel status verifikasi APERD & modal persetujuan sebelum *handoff*. |

---

## 4. STANDAR ERGONOMI & SISTEM VISUAL PRODUKSI

Untuk memastikan standar produksi modern (*production-grade ergonomics*) yang konsisten across desktop dan mobile:

1. **Sistem Warna Semantik (*Semantic Color Tokens*):**
   * **Primary Trust (`#0F172A` Deep Ocean Navy):** Digunakan untuk navigasi utama, tipografi judul, dan fondasi kepercayaan institusional.
   * **Growth & Literacy Accent (`#0D9488` Teal Emerald):** Digunakan untuk progres belajar, lencana terverifikasi (*Available*), dan tombol aksi positif.
   * **Calm Guardrail / Sonar (`#F59E0B` Warm Amber):** Digunakan khusus untuk peringatan edukatif *Sonar*, status *Belum Siap Berinvestasi*, dan batas kuota—menggantikan warna merah terang agar tidak memicu kecemasan finansial.
   * **Ergonomic Canvas (`#F8FAFC` Soft Off-White & `#FFFFFF` Pure Surface):** Meminimalkan kelelahan mata (*eye strain*) saat pengguna membaca artikel panjang atau membedah tabel *Fund Fact Sheet*.
2. **Tipografi & Keterbacaan Angka:**
   * Gunakan kombinasi font sans-serif modern berkarakter bersih (seperti **Plus Jakarta Sans** untuk *heading* dan **Inter** untuk *body text*) dengan mengaktifkan fitur **`tabular-nums`** pada seluruh angka NAB, AUM, *Expense Ratio*, persentase kinerja, dan *countdown timer* kuota agar kolom tabel sejajar presisi dan tidak bergeser saat angka berubah.
3. **Aksesibilitas & Ergonomi Interaksi:**
   * Seluruh komponen interaktif (kuis profil risiko, *hotspot* FFS Lab, filter katalog, dan modal *handoff*) wajib mendukung navigasi *keyboard* (`Tab`, `Enter`, `Esc`), memiliki area sentuh minimum `44x44px` pada layar *mobile*, serta menampilkan *skeleton loader* (bukan *spinner* kosong) saat memuat data produk atau konten video.
