# UF-23: User Flow — FFS Analysis, Comparison & Simulation Tools

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-23 |
| ID Product Backlog | PB-23 |
| Nama fitur | FFS Analysis, Comparison & Simulation Tools |
| Aktor utama | Registered User dengan FFS Lab session aktif dan benefit tool valid |
| Aktor pendukung | OrcaPedia System, PB-15 Package/Benefit Service, PB-21 Access & Session Service, PB-22 FFS Data Service, PB-24 Product Catalogue, PB-30 Data Governance/Content Management, approved NAV data provider |
| Trigger utama | Pengguna memilih tool analisis/simulasi pada Orca FFS Lab |
| Output utama | Analysis result, comparison result, historical tracking, DCA result, scenario result, atau Sonar published insight dengan sumber dan metodologi |
| Dokumen terkait | US-23, DT-23, PRD §5.5–§5.6, §6.1–§6.2, §7.4, §7.6, §8.3–§8.7; BR-23–BR-25, BR-36–BR-43, BR-49–BR-52; UF/DT-21, UF/DT-22; PB-15, PB-21, PB-22, PB-24, PB-30 |

## 2. Tujuan dan Batas Proses

UF-23 menjelaskan validasi access/session, evaluasi hak akses tool spesifik, pemilihan input data, kalkulasi performance/risk, perbandingan produk, historical tracking, simulasi DCA, skenario Sonar, penyajian insight, penyimpanan run, serta penanganan data tidak lengkap dan error.

PB-23 menggunakan published snapshot PB-22 dan approved NAV series. PB-23 tidak mengelola subscription/session, tidak memublikasikan FFS mentah, tidak mengubah product master, dan tidak memberi instruksi transaksi personal.

## 3. Aktor dan Tanggung Jawab

| Aktor/Komponen | Tanggung jawab |
|---|---|
| Registered User | Memilih tool, produk, periode, parameter, dan membaca hasil/insight. |
| PB-15 Package/Benefit Service | Mengirim benefit version dan feature-specific entitlement (mis. Advanced Simulation/Sonar Premium Insight). |
| PB-21 Access & Session Service | Memvalidasi session owner/state, FFS Lab entitlement, expiry, quota, dan session context. |
| PB-22 FFS Data Service | Menyediakan published snapshot, metric, allocation, holdings, quality status, dan provenance. |
| PB-24 Product Catalogue | Menyediakan canonical product identity/reference. |
| PB-23 Analysis & Simulation Service | Memvalidasi input, mengambil NAV/snapshot yang valid, menghitung, menyimpan run/result, dan mengembalikan output. |
| Approved NAV Data Provider / Source Registry | Menyediakan historical NAV series dan provenance sesuai hak penggunaan; source registry/governance dikelola platform/PB-30. |
| PB-30 Admin/Data Governance | Mengelola source rights/approval, methodology/configuration, content CMS, editorial review, RBAC, audit, dan retention. |
| Content Reviewer | Memeriksa Sonar Market Pulse/radar insight dan menyetujui atau menarik konten melalui workflow PB-30. |

## 4. Preconditions

1. Pengguna telah login dengan account status yang diperbolehkan.
2. Pengguna membuka FFS Lab dan mempunyai session `ACTIVE` dari PB-21.
3. PB-21 dapat memvalidasi session owner, expiry, status, environment, dan kuota.
4. PB-15 menyediakan package version serta benefit key untuk tool yang diminta.
5. Product reference tersedia pada PB-24 jika tool membutuhkan produk tertentu.
6. Snapshot FFS berasal dari PB-22, berstatus `PUBLISHED`, memiliki environment/source/date yang sesuai.
7. Historical NAV series yang digunakan memiliki source reference, hak penggunaan, data_as_of, collection time, quality status, dan environment yang disetujui.
8. Formula/methodology version, parameter, dan batas input telah dikonfigurasi serta disetujui.
9. Sonar Market Pulse/radar content yang ditampilkan telah melewati workflow review PB-30.
10. DEMO, SANDBOX, dan LIVE terisolasi; data demo tidak pernah diperlakukan sebagai data live.

## 5. Trigger

- Pengguna memilih Performance Analyzer atau Risk Indicator.
- Pengguna memilih FFS Comparison dan produk yang ingin dibandingkan.
- Pengguna membuka Historical FFS Tracking.
- Pengguna membuka DCA Simulator dan memasukkan parameter simulasi.
- Pengguna membuka Sonar Behavioral Guard atau Advanced Simulation.
- Pengguna membuka Sonar Market Pulse, Monthly FFS & DCA Radar, atau Horizon Calibration.
- Pengguna membuka riwayat calculation/simulation run yang pernah dibuat.
- Admin/operator memasukkan atau memperbarui historical NAV dataset melalui proses data governance yang berwenang.
- PB-30 menerbitkan, memperbarui, atau menarik konten Sonar.

## 6. Main Flow

### MF-01 — Membuka Tool dan Mengevaluasi Entitlement

1. Pengguna memilih salah satu tool PB-23 di dalam FFS Lab.
2. Client mengirim tool code, session reference, request context, dan idempotency key bila request menghasilkan run.
3. PB-23 meminta PB-21 memvalidasi session, owner, status `ACTIVE`, environment, serta FFS Lab entitlement/usage.
4. PB-23 meminta PB-15 atau service entitlement yang disepakati untuk memeriksa benefit tool-specific.
5. Sistem memvalidasi package/benefit version, subscription period, dan feature flag yang berlaku.
6. Jika akses ditolak, sistem mengembalikan reason code dan instruksi upgrade/akses yang sesuai; tidak ada perhitungan yang dijalankan.
7. Jika akses valid, sistem membuka halaman tool dan menampilkan konteks session serta batas penggunaan yang relevan.

### MF-02 — Performance Analyzer dan Risk Indicator

1. Pengguna memilih produk, jenis analisis, rentang tanggal, serta parameter yang diperbolehkan.
2. PB-23 memvalidasi product reference melalui PB-24.
3. PB-23 mengambil approved historical NAV series dan/atau input FFS PB-22 yang relevan untuk produk, environment, dan periode yang sama.
4. Sistem mengevaluasi source rights, freshness, quality status, observasi minimum, tanggal berurutan, gap, serta kelengkapan input.
5. Jika data memenuhi syarat, PB-23 membuat analysis run dengan `tool_code`, parameter, methodology/formula version, input fingerprint, dan references.
6. Calculation engine menghitung metrik yang diizinkan, misalnya cumulative/annualized return, volatility, atau maximum drawdown.
7. Metrik yang memerlukan input tambahan (misalnya risk-free rate) hanya dihitung apabila input tersedia, valid, dan period-aligned.
8. Sistem menyimpan result, status `COMPLETED`/`PARTIAL`, waktu, data references, formula version, dan run metadata.
9. UI menampilkan angka, grafik, periode, sumber, metodologi, jumlah observasi, status kualitas, serta disclaimer kinerja masa lalu.
10. Pengguna dapat membuka detail formula dan riwayat run.

### MF-03 — FFS Comparison

1. Pengguna memilih dua atau lebih product reference dari katalog PB-24.
2. Pengguna memilih kategori/komponen yang akan dibandingkan dan periode bila metrik time-series dipakai.
3. PB-23 memvalidasi setiap product reference dan mengambil snapshot FFS PB-22 yang `PUBLISHED` untuk environment yang sama.
4. Sistem memastikan snapshot cocok dengan product ID dan memperoleh metric/component values beserta source/date/quality.
5. Jika comparison memerlukan performance/risk, sistem mengambil NAV series serta menghitung metrik menggunakan periode dan formula yang kompatibel.
6. Sistem mengidentifikasi missing values, mismatch tanggal/periode, unit/definition mismatch, serta input yang tidak dapat dibandingkan.
7. Sistem membuat `comparison run`, menautkan seluruh produk dan snapshot yang digunakan, serta menyimpan metodologi dan parameter.
8. UI menyajikan tabel/visual perbandingan, label mismatch, data freshness, sumber, dan detail metodologi.
9. Urutan tampilan memakai kriteria yang transparan; sponsor/referral tidak menjadi faktor tersembunyi.
10. Pengguna dapat menyimpan/membuka kembali hasil selama retention policy mengizinkan.

### MF-04 — Historical FFS Tracking

1. Pengguna memilih satu produk dari katalog PB-24.
2. PB-23 meminta daftar snapshot published produk tersebut dari PB-22.
3. Sistem memvalidasi bahwa minimal dua snapshot tersedia dan memiliki environment yang sama.
4. Pengguna memilih rentang/titik snapshot yang ingin ditinjau.
5. PB-23 mengambil komponen yang memiliki metric code, definisi, dan unit yang compatible.
6. Sistem menghitung delta absolut dan/atau relatif dengan menyimpan formula/aturan perbandingan.
7. Komponen yang tidak compatible, hilang, partial, atau berbeda definisi ditandai `NOT_COMPARABLE`/`MISSING`.
8. Sistem menyimpan analysis run dan seluruh snapshot reference.
9. UI menampilkan timeline, perubahan komposisi/metric, sumber, tanggal snapshot, dan penjelasan bahwa perubahan historis bukan prediksi.

### MF-05 — DCA Simulator

1. Pengguna memilih produk yang tersedia dan memasukkan nominal kontribusi berkala, frekuensi, rentang waktu, serta parameter opsional yang didukung.
2. PB-23 memvalidasi input, currency, batas konfigurasi, dan FFS Lab session/tool entitlement.
3. Sistem memeriksa ketersediaan historical NAV series yang approved, memiliki granularitas memadai, environment cocok, dan source rights valid.
4. Sistem mengambil observasi untuk periode simulasi dan memeriksa gap, tanggal, outlier, status kualitas, serta kecukupan data.
5. Jika tidak ada seri yang memadai, sistem menghentikan perhitungan real dan menampilkan alasan; pengguna dapat memilih dataset DEMO jika memang tersedia dan diberi label jelas.
6. Jika data valid, PB-23 membuat DCA simulation run dan mencatat parameter serta valuation-date policy yang berlaku.
7. Engine membuat jadwal kontribusi. Untuk tanggal tanpa NAV, engine menerapkan konfigurasi tanggal valuasi (misalnya observation berikutnya yang memenuhi toleransi gap); tanggal aktual yang digunakan disimpan per baris.
8. Engine menghitung nominal kontribusi, NAV yang digunakan, unit yang diperoleh, akumulasi unit, total kontribusi, dan nilai akhir historis.
9. Biaya/pajak hanya disertakan jika terdapat data dan metodologi yang valid; jika tidak, hasil menjelaskan pengecualian tersebut.
10. Sistem menyimpan ringkasan dan titik simulasi, formula version, input fingerprint, sumber, quality status, serta environment.
11. UI menampilkan grafik perjalanan kontribusi/unit/nilai, total kontribusi, nilai akhir historis, asumsi, sumber, serta disclaimer bahwa hasil tidak menjamin masa depan.

### MF-06 — Sonar Behavioral Guard dan Advanced Simulation

1. Pengguna memilih template scenario yang tersedia.
2. PB-23 memvalidasi PB-21 session dan benefit tool-specific PB-15, khususnya Advanced Simulation jika dipilih.
3. Sistem mengambil template/parameter range yang telah disetujui PB-30 atau configuration service.
4. Pengguna memilih nilai shock/asumsi yang masih berada di dalam rentang yang diizinkan.
5. Jika scenario memakai asset allocation ilustratif, sistem menampilkan sumber/label bahwa itu bukan portofolio aktual pengguna.
6. PB-23 menyimpan scenario run dengan template version, parameter, environment, input references, dan user/session reference.
7. Engine menghitung dampak hipotetis per kategori/aset/periode berdasarkan formula yang telah disetujui.
8. Sistem memvalidasi hasil, menyimpan output dan metadata formula.
9. UI menampilkan scenario, parameter, hasil, keterbatasan, dan disclaimer edukatif tanpa instruksi transaksi.

### MF-07 — Menampilkan Sonar Market Pulse, Monthly FFS & DCA Radar, dan Horizon Calibration

1. Pengguna membuka salah satu menu insight.
2. PB-23 memeriksa entitlement sesuai benefit content yang ditentukan PB-15 dan active session bila menu ditempatkan di FFS Lab.
3. Sistem meminta daftar konten dari PB-30 Content Management.
4. PB-30 hanya mengembalikan konten published/approved yang masih berlaku untuk audience, paket, dan environment pengguna.
5. PB-23 menampilkan ringkasan, tanggal publikasi/update, tanggal peristiwa/data, sumber, reviewer/disclosure, dan tautan konten terkait.
6. Monthly Radar menampilkan perubahan FFS/biaya/promo hanya bila sumber telah diverifikasi serta konteks tanggalnya jelas.
7. Horizon Calibration menyampaikan pengingat edukatif untuk meninjau horizon dan pemahaman risiko; tidak memberi saran transaksi otomatis.
8. Jika konten ditarik/expired, UI menyegarkan feed dan tidak menampilkannya sebagai insight aktif.

### MF-08 — Mengelola Historical NAV Dataset untuk Perhitungan

1. Data operator berwenang mengirim dataset NAV historis dari sumber yang disetujui melalui service/internal workflow.
2. PB-23 mencatat source reference, hak penggunaan/approval, environment, waktu pengumpulan, data_as_of, dan correlation/idempotency reference.
3. Engine memvalidasi product reference PB-24, tanggal observasi, currency, NAV positif, duplikasi, urutan data, missing dates/gaps, serta format decimal.
4. Data yang gagal validasi ditolak atau disimpan berstatus quarantine sesuai policy; tidak dapat dipakai kalkulasi live.
5. Dataset yang valid dipublikasikan/diaktifkan melalui proses approval yang sesuai PB-30.
6. Dataset yang telah digunakan analysis run tidak diubah in-place; correction menghasilkan versi data baru dan referensi baru.
7. Audit event dan hasil validasi disimpan sesuai governance.

## 7. Alternative Flow

**AF-01 — User kembali ke session yang masih aktif**
- Jika pengguna membuka ulang tool dengan session PB-21 yang masih aktif, PB-23 memvalidasi ulang session sebelum memuat halaman atau history.

**AF-02 — Session aktif tetapi benefit tool tidak tersedia**
- Jika hak FFS Lab umum valid tetapi benefit tool spesifik tidak ada, PB-23 menolak tool tersebut dan menyediakan penjelasan akses tanpa menjalankan engine.

**AF-03 — Produk memiliki FFS tetapi belum memiliki NAV series**
- Performance/DCA real dinonaktifkan; FFS Comparison atau Historical Tracking masih dapat bekerja pada komponen snapshot yang tersedia.

**AF-04 — Periode input lebih panjang daripada data tersedia**
- Sistem menawarkan rentang aktual yang tersedia atau menandai periode sebagai partial; tanggal tidak boleh digeser tanpa konfirmasi.

**AF-05 — Data terdapat gap minor yang masih dalam toleransi**
- Sistem menerapkan policy gap yang telah disetujui, menampilkan tanggal valuasi aktual, dan memberi label partial bila relevan.

**AF-06 — Risk-free rate tidak tersedia**
- Volatility/drawdown tetap dapat dihitung jika memenuhi syarat; Sharpe/risk-adjusted metric ditandai `NOT_CALCULABLE`.

**AF-07 — Benchmark tidak tercantum pada snapshot**
- FFS Comparison tetap dapat membandingkan komponen lain; benchmark ditampilkan missing dan tidak digantikan dengan benchmark buatan.

**AF-08 — Komponen FFS hanya tersedia pada sebagian produk**
- Tabel comparison tetap ditampilkan dengan label missing/partial per produk.

**AF-09 — Snapshot berasal dari tanggal berbeda**
- Sistem menandai data_as_of yang berbeda dan hanya menghitung delta/metric apabila aturan comparability terpenuhi.

**AF-10 — Produk hanya mempunyai satu snapshot**
- Historical FFS Tracking menampilkan pesan bahwa histori belum cukup; Explorer PB-22 tetap dapat digunakan.

**AF-11 — Komposisi/top holdings berubah skema**
- Komponen yang tidak comparable diberi label; pengguna tetap dapat membuka snapshot masing-masing secara terpisah melalui PB-22.

**AF-12 — Pengguna menyimpan ulang run identik**
- Jika idempotency key/fingerprint sesuai dan policy mengizinkan reuse, sistem mengembalikan run existing; jika pengguna meminta rerun eksplisit, sistem membuat run baru dengan reference yang sama dan timestamp/formula version jelas.

**AF-13 — DCA jadwal kontribusi jatuh pada hari libur**
- Sistem memakai tanggal observasi yang diizinkan oleh valuation-date policy dan menyimpan scheduled date serta actual valuation date.

**AF-14 — Data NAV terakhir tidak tersedia pada tanggal akhir**
- Sistem memakai observasi terakhir yang memenuhi policy dan menampilkan valuation date sebenarnya; bila gap melebihi toleransi, hasil ditandai partial/tidak dapat dihitung.

**AF-15 — Pengguna mengubah nominal/frekuensi/horizon**
- Sistem membuat simulation run baru dengan parameter version/fingerprint baru; hasil run sebelumnya tidak ditimpa.

**AF-16 — Pengguna memilih dataset DEMO**
- Sistem menjalankan simulasi hanya pada environment DEMO, menambahkan label SIMULASI/DEMO pada seluruh ringkasan/grafik/export.

**AF-17 — Scenario menggunakan allocation contoh**
- Sistem menampilkan allocation dan shock assumptions secara eksplisit sebagai ilustrasi dan tidak menyebutnya sebagai portofolio aktual.

**AF-18 — Sonar Market Pulse tidak memiliki konten baru**
- Sistem menampilkan konten published terakhir yang masih aktif beserta tanggalnya atau empty state; tidak membuat konten baru secara otomatis.

**AF-19 — Monthly FFS & DCA Radar hanya memiliki sebagian data terverifikasi**
- Sistem menampilkan item yang lolos verifikasi dengan label tanggal/sumber dan tidak menampilkan item yang masih pending review sebagai fakta.

**AF-20 — Horizon Calibration ditampilkan sebagai materi, bukan reminder personal**
- Sampai cadence, sumber horizon, dan consent reminder ditetapkan PO, sistem dapat menyajikan materi edukatif tanpa membuat reminder otomatis.

**AF-21 — Admin menarik konten insight**
- Feed di-refresh dan konten withdrawn tidak lagi muncul; existing reference history mengikuti policy PB-30.

**AF-22 — Hasil run lama dibuka kembali**
- Sistem menampilkan hasil yang disimpan beserta data/formula version semula dan memberi label apabila source data/formula saat ini berbeda.

**AF-23 — Batas waktu/range tool diatur konfigurasi**
- Jika pengguna memilih di luar limit, sistem meminta perubahan parameter atau menolak sesuai reason code; limit dikendalikan server-side.

**AF-24 — Tool-specific feature flag nonaktif**
- Sistem tidak menginisiasi run dan menampilkan status sementara/unavailable tanpa fallback ke tool yang berbeda.

## 8. Exception Flow

**EX-01 — Session tidak valid/kedaluwarsa**
- PB-21 menolak session; PB-23 menghentikan request dan meminta pengguna kembali ke FFS Lab access flow.

**EX-02 — Session owner mismatch**
- Sistem menolak request, mencatat security event sesuai policy, dan tidak mengungkap data owner/session.

**EX-03 — Subscription period atau FFS entitlement tidak valid**
- PB-21 menolak access; tidak ada kalkulasi yang dijalankan.

**EX-04 — Benefit tool-specific tidak mengizinkan tool**
- PB-15/entitlement service mengembalikan deny; PB-23 tidak menerima boolean dari client sebagai override.

**EX-05 — Product reference tidak ditemukan/dinonaktifkan**
- PB-24 mengembalikan error; seluruh tool yang memerlukan produk berhenti tanpa membuat master baru.

**EX-06 — Snapshot tidak published atau environment mismatch**
- PB-22 tidak mengembalikan data yang diminta; PB-23 menolak memakai snapshot draft/rejected/DEMO pada LIVE.

**EX-07 — NAV source tidak disetujui/hak penggunaan tidak jelas**
- Historical data tidak dipakai; real performance/DCA run diblokir dan data tidak dipromosikan ke LIVE.

**EX-08 — Format NAV rusak atau nilai tidak valid**
- Ingestion gagal/quarantine; tidak ada angka yang dipaksakan masuk sebagai zero/default.

**EX-09 — Duplikasi observasi pada product-date-source**
- Unique constraint/idempotency mencegah duplikasi; operator menerima error atau hasil update sesuai upsert policy yang disetujui.

**EX-10 — Gap/outlier kritis pada seri NAV**
- Run dibatalkan atau diberi status partial sesuai threshold; gap/outlier dicatat dan dijelaskan.

**EX-11 — Formula/configuration version tidak tersedia**
- Tool tidak menghitung menggunakan formula lama/default yang tidak terkontrol; sistem menampilkan unavailable dan mencatat error.

**EX-12 — Risk-free/benchmark source gagal**
- Metric yang memerlukan input tersebut ditandai tidak dapat dihitung; metric lain yang valid tetap dapat disajikan.

**EX-13 — Parameter tanggal tidak logis**
- Start date lebih besar dari end date, horizon tidak valid, atau tanggal di luar batas konfigurasi ditolak dengan pesan validasi.

**EX-14 — DCA nominal/frekuensi tidak valid**
- Nominal nol/negatif, frekuensi tidak terdaftar, atau currency mismatch ditolak sebelum run dibuat.

**EX-15 — Tidak ada NAV observation untuk jadwal DCA**
- Sistem tidak menghitung unit untuk tanggal tanpa aturan fallback yang sah; run diblokir/partial sesuai policy, dengan alasan yang ditampilkan.

**EX-16 — DCA valuation gap melebihi toleransi**
- Sistem tidak forward-fill/interpolate; run ditandai partial/tidak dapat dihitung atau berhenti sesuai policy.

**EX-17 — Scenario input di luar rentang**
- Server menolak input dan tidak menyimpan result successful; error validation dapat dicatat.

**EX-18 — Calculation engine timeout/failure**
- Run diberi status `FAILED` atau `TIMED_OUT`; partial output tidak boleh disajikan sebagai completed.

**EX-19 — Penyimpanan run/result gagal**
- UI tidak menyatakan berhasil; sistem menggunakan transaction/outbox/idempotency sesuai arsitektur dan melakukan retry terkontrol.

**EX-20 — Request retry/concurrent duplicate**
- Idempotency key/fingerprint mencegah duplicate run tanpa sengaja; concurrency control menjaga state/status konsisten.

**EX-21 — Content source/review status tidak valid**
- Konten Sonar pending, rejected, expired, atau withdrawn tidak ditampilkan sebagai insight published.

**EX-22 — Market Pulse source date tidak diketahui**
- Konten dengan source/date tidak lengkap ditahan atau ditampilkan sebagai keterbatasan sesuai policy PB-30; tidak diklaim sebagai informasi terkini.

**EX-23 — Data DEMO dan LIVE tercampur**
- Query validation menolak kombinasi; run tidak dipersistenkan sebagai LIVE.

**EX-24 — User mencoba mengambil data pengguna lain**
- Owner check menggagalkan permintaan dan mencegah akses ke saved runs, simulation, atau comparison pihak lain.

**EX-25 — Retention/deletion policy menolak penghapusan langsung**
- Sistem mengarahkan ke proses data governance PB-30; data yang wajib dipertahankan tidak dihapus di luar kebijakan.

## 9. Postconditions

### 9.1 Successful Analysis/Comparison/Tracking

- Run memiliki UUID, owner, session reference, tool code, product/snapshot references, environment, input fingerprint, formula version, status, dan timestamp.
- Result memiliki source/date/methodology detail, status lengkap/partial, dan data output yang relevan.
- Hasil immutable setelah completed; rerun/recalculation menghasilkan run baru.
- UI menampilkan disclaimer/keterbatasan dan tidak memberi instruksi transaksi personal.

### 9.2 Successful DCA/Scenario Simulation

- Parameter, assumptions, source data references, valuation/scenario template version, points/results, dan environment tersimpan.
- Hasil DEMO diberi label DEMO dan tidak dapat dianggap LIVE.
- Tidak ada transaksi, order reksa dana, subscription/redemption, atau pemindahan dana yang dijalankan.

### 9.3 Denied/Failed/Partial Run

- Reason/status code dicatat secukupnya untuk troubleshooting dan audit.
- Data yang belum tervalidasi tidak dipakai untuk successful result.
- Tidak ada partial output yang ditampilkan sebagai completed tanpa label.

## 10. Business Rules dalam Flow

| ID | Aturan |
|---|---|
| UF23-BR-01 | Semua tool membutuhkan session valid PB-21. |
| UF23-BR-02 | Tool-specific access berasal dari package benefit PB-15. |
| UF23-BR-03 | FFS source memakai published snapshot PB-22. |
| UF23-BR-04 | Time-series calculation memerlukan approved NAV series. |
| UF23-BR-05 | Missing/partial/unverified input diberi status; tidak diisi diam-diam. |
| UF23-BR-06 | Formula/methodology version dan input reference disimpan. |
| UF23-BR-07 | Comparison hanya menyajikan pembanding dengan mismatch flag dan tidak bias komersial. |
| UF23-BR-08 | DCA adalah historical/educational simulation, bukan forecast. |
| UF23-BR-09 | Sonar scenario bersifat hipotetis dan assumptions terlihat. |
| UF23-BR-10 | Sonar content hanya published/approved PB-30 content. |
| UF23-BR-11 | DEMO/SANDBOX/LIVE terisolasi. |
| UF23-BR-12 | PB-23 tidak menerima atau memproses dana investasi dan transaksi reksa dana. |

## 11. Flowchart — Mermaid

```mermaid
flowchart TD
    A([Mulai: User memilih tool PB-23]) --> B[Validasi login, session, owner dan status melalui PB-21]
    B --> C{Session FFS Lab valid?}
    C -- Tidak --> X1[Blokir akses dan arahkan ke PB-21]
    C -- Ya --> D[Periksa benefit tool-specific melalui PB-15]
    D --> E{Benefit mengizinkan?}
    E -- Tidak --> X2[Tampilkan akses tidak tersedia]
    E -- Ya --> F{Pilih jenis tool}

    F --> P[Performance Analyzer / Risk Indicator]
    P --> P1[Ambil NAV series dan snapshot PB-22 bila relevan]
    P1 --> P2{Data dan formula valid?}
    P2 -- Tidak --> U[Hasil NOT_CALCULABLE / PARTIAL dengan alasan]
    P2 -- Ya --> P3[Hitung return, volatility, drawdown dan metrik yang eligible]
    P3 --> S[Simpan run, input reference dan formula version]

    F --> C1[FFS Comparison]
    C1 --> C2[Validasi produk PB-24 dan snapshot published PB-22]
    C2 --> C3[Evaluasi periode, unit, missing value dan comparability]
    C3 --> C4[Sajikan comparison dengan mismatch flag]
    C4 --> S

    F --> H[Historical FFS Tracking]
    H --> H1[Ambil minimal dua snapshot published produk yang sama]
    H1 --> H2{Komponen compatible?}
    H2 -- Tidak --> H3[Tandai NOT_COMPARABLE / MISSING]
    H2 -- Ya --> H4[Hitung delta berdasarkan snapshot reference]
    H3 --> S
    H4 --> S

    F --> DCA[DCA Simulator]
    DCA --> D1[Validasi parameter dan approved NAV time series]
    D1 --> D2{NAV series memadai?}
    D2 -- Tidak --> D3[Blokir real run atau tawarkan dataset DEMO berlabel]
    D2 -- Ya --> D4[Buat jadwal kontribusi dan tentukan tanggal valuasi]
    D4 --> D5[Hitung unit, kontribusi kumulatif dan nilai akhir historis]
    D5 --> S

    F --> SON[Sonar Behavioral Guard / Advanced Simulation]
    SON --> N1[Ambil template dan batas asumsi yang disetujui]
    N1 --> N2{Input dalam batas?}
    N2 -- Tidak --> U
    N2 -- Ya --> N3[Hitung dampak hipotetis dan tampilkan assumptions]
    N3 --> S

    F --> INS[Sonar Market Pulse / Radar / Horizon Calibration]
    INS --> I1[Ambil konten published/approved PB-30]
    I1 --> I2{Sumber, tanggal dan entitlement valid?}
    I2 -- Tidak --> I3[Empty state / konten unavailable]
    I2 -- Ya --> I4[Tampilkan insight, sumber, tanggal dan disclosure]

    S --> R[Render hasil, sumber, formula, kualitas data dan disclaimer]
    U --> R
    I4 --> Z([Selesai])
    I3 --> Z
    R --> Z
    X1 --> Z
    X2 --> Z
    D3 --> Z
```

## 12. Integrasi Antar-Product Backlog

| PB | Relasi dan kontrak |
|---|---|
| PB-15 | Menyediakan package version dan benefit key tool-specific. |
| PB-20 | Subscription status/period menjadi input entitlement; akses runtime diverifikasi lewat PB-21. |
| PB-21 | Menjadi gerbang FFS Lab access dan session owner/lifecycle. PB-23 tidak membuat kuota baru. |
| PB-22 | Menyediakan FFS snapshot published; PB-23 membaca data, tidak mengubahnya. |
| PB-24 | Menyediakan product master reference. |
| PB-30 | Menyediakan source governance, formula/config approval, content CMS, RBAC, audit, dan retention. |

## 13. Catatan Open Decisions untuk Product Owner

1. Final benefit map per tool dan package pada PB-15, terutama Advanced Simulation dan Sonar Premium Insight.
2. Historical NAV data source, rights, frequency, coverage, and freshness threshold.
3. Methodology/formula definitions dan minimum observation requirements.
4. DCA contribution scheduling and holiday valuation convention.
5. Fee, tax, distribution, and corporate-action treatment.
6. Comparison max product count, period alignment policy, and export capability.
7. Radar canonical name and Horizon Calibration cadence/trigger.
8. Whether any Horizon Calibration reminder is personalized and what user data/consent would be needed.
