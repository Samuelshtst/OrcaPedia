# UF-22: User Flow — FFS Explorer & Interactive Breakdown

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-22 |
| ID Product Backlog | PB-22 |
| Nama fitur | FFS Explorer & Interactive Breakdown |
| Aktor utama | Registered User dengan FFS Lab session aktif |
| Aktor pendukung | OrcaPedia System, PB-21 Access & Session Service, PB-24 Product Catalogue, PB-30 Admin/Data Governance, PB-23 Analysis Service |
| Trigger utama | Pengguna membuka FFS Explorer dari workspace FFS Lab atau memilih produk FFS |
| Output utama | Tampilan komponen FFS interaktif dengan source, data_as_of, status kualitas, dan snapshot reference |
| Dokumen terkait | US-22, DT-22, PRD §5.6–§5.7, BR-36–BR-43, UF/DT-21, PB-23, PB-24, PB-30 |

## 2. Tujuan dan Batas Proses

UF-22 menjelaskan proses validasi session, pemilihan produk dan snapshot, pengambilan data FFS yang telah dipublikasikan, eksplorasi komponen, pemunculan penjelasan, serta penanganan mutu/ketersediaan sumber. Proses internal menerima dan menormalisasi dokumen FFS juga dijelaskan pada tingkat alur data agar status publikasi dapat ditelusuri.

PB-22 menampilkan fakta dari FFS dan penjelasan edukatif. PB-22 tidak menghitung indikator risiko/performa, membandingkan produk, melakukan historical tracking analitis, atau menghasilkan keputusan investasi personal. Kemampuan tersebut tetap pada PB-23 atau di luar cakupan OrcaPedia.

## 3. Aktor dan Tanggung Jawab

| Aktor/Komponen | Tanggung jawab |
|---|---|
| Registered User | Memilih produk/snapshot, mengeksplorasi komponen, membuka penjelasan dan dokumen sumber. |
| PB-21 Access & Session Service | Memastikan session FFS Lab aktif, pemilik session valid, dan entitlement masih berlaku. |
| PB-24 Product Catalogue | Menyediakan identitas produk resmi/internal yang menjadi referensi snapshot. |
| PB-22 FFS Explorer Service | Mengambil snapshot published, menyajikan data komponen, penjelasan, sumber, tanggal, dan status kualitas. |
| FFS Data Operator/Reviewer | Menyediakan dokumen/sumber yang sah, memeriksa hasil ekstraksi/normalisasi, dan menerbitkan snapshot melalui proses berwenang. UI/admin role umum berada pada PB-30. |
| PB-30 Admin/Data Governance | RBAC, audit, kebijakan freshness, pengendalian sumber, serta jejak persetujuan/publikasi. |
| PB-23 Analysis Service | Mengonsumsi snapshot published melalui kontrak data untuk analisis terpisah. |

## 4. Preconditions

1. Pengguna telah login dan memiliki account status yang memenuhi ketentuan.
2. Pengguna membuka FFS Lab melalui PB-21 dan memiliki session berstatus `ACTIVE`.
3. PB-21 dapat memvalidasi kembali owner, session state, subscription entitlement, dan environment.
4. Product reference tersedia dan valid pada PB-24.
5. Minimal terdapat source document/snapshot yang telah lolos validasi serta dipublikasikan untuk produk tersebut; jika tidak, sistem menampilkan empty state.
6. Definisi komponen, label, satuan, dan penjelasan yang digunakan telah dikonfigurasi/disetujui.
7. Environment (DEMO/SANDBOX/LIVE) sesuai dengan sumber data; data demo dan live tidak tercampur.

## 5. Trigger

- Pengguna memilih menu FFS Explorer di workspace FFS Lab.
- Pengguna memilih produk dari katalog/detail produk lalu meminta Explorer.
- Pengguna memilih tanggal/periode snapshot yang lebih lama.
- Pengguna memilih tab/komponen FFS untuk melihat detail.
- Pengguna meminta dokumen sumber.
- Operator mengirim source document untuk validasi/normalisasi/publikasi.
- PB-23 meminta referensi snapshot yang telah dipublikasikan.

## 6. Main Flow

### MF-01 — Validasi Akses dan Membuka FFS Explorer

1. Pengguna memilih FFS Explorer dari workspace FFS Lab.
2. Client mengirim request dengan session reference dan product reference yang diperlukan; client tidak mengirim nilai entitlement sebagai fakta.
3. PB-22 meminta PB-21 memvalidasi session, pemilik, status `ACTIVE`, dan entitlement yang masih berlaku.
4. PB-21 mengembalikan access decision dan session context yang valid.
5. PB-22 memvalidasi product reference pada PB-24.
6. Sistem menampilkan halaman FFS Explorer beserta ringkasan produk dan daftar snapshot published yang tersedia.
7. Jika daftar snapshot kosong, sistem menampilkan empty state tanpa membuat nilai pengganti.

### MF-02 — Memilih Snapshot dan Memuat Data FFS

1. Pengguna memilih satu snapshot berdasarkan tanggal/periode laporan.
2. PB-22 memvalidasi bahwa snapshot milik product reference yang sama dan berstatus `PUBLISHED`.
3. Sistem mengambil header snapshot, source document, data_as_of, collected_at, freshness state, dan quality status.
4. Sistem mengambil data metric, asset allocation, dan top holdings dengan `snapshot_id` yang sama.
5. Sistem menjalankan pemeriksaan runtime terhadap status publikasi, environment, dan akses dokumen.
6. Sistem menyusun response terstruktur; komponen yang tidak ada tetap berstatus unavailable/missing, bukan diberi angka nol.
7. UI menampilkan snapshot, label data quality, sumber, tanggal data, dan daftar komponen yang tersedia.

### MF-03 — Mengeksplorasi Komponen Interaktif

1. Pengguna memilih komponen, misalnya NAB, AUM, Expense Ratio, Top Holdings, Asset Allocation, atau Benchmark.
2. Client meminta detail komponen menggunakan snapshot reference yang sedang aktif.
3. PB-22 memastikan session masih valid dan snapshot tidak berubah.
4. Sistem mengambil nilai komponen dari snapshot terpilih.
5. Sistem mengambil metadata penjelasan/label/satuan yang telah disetujui.
6. Sistem menampilkan angka/daftar, konteks, satuan, tanggal data, status komponen, dan catatan sumber.
7. Pengguna dapat berpindah komponen; seluruh komponen tetap merujuk pada snapshot yang sama.

### MF-04 — Membuka Penjelasan dan Dokumen Sumber

1. Pengguna menekan ikon bantuan atau tombol detail pada komponen.
2. Sistem menampilkan definisi, tujuan pengukuran, satuan, cara membaca, dan keterbatasan interpretasi.
3. Jika pengguna memilih dokumen sumber, sistem memeriksa status serta izin akses URL/storage reference.
4. Sistem menghasilkan URL yang aman atau mengarahkan ke alamat publik yang disetujui.
5. Pengguna melihat dokumen sumber; storage key, path internal, atau kredensial tidak pernah dikirim ke client.

### MF-05 — Memilih Snapshot Historis Satu per Satu

1. Pengguna membuka daftar snapshot pada produk yang sama.
2. Sistem menampilkan snapshot published yang tersedia berdasarkan tanggal data.
3. Pengguna memilih satu tanggal/periode lama.
4. Sistem mengganti konteks tampilan ke snapshot tersebut dan memuat ulang komponen dari snapshot ID baru.
5. Sistem memperbarui sumber, data_as_of, status freshness, dan periode di seluruh bagian layar.
6. Sistem tidak menampilkan perbandingan berdampingan atau menyimpulkan perubahan; analisis historis berada di PB-23.

### MF-06 — Menyiapkan Data FFS untuk Dipublikasikan

1. Operator berwenang mengirim metadata dokumen FFS dan file/reference sumber yang sah.
2. PB-22 membuat source document dengan status `RECEIVED`/`UNDER_REVIEW` dan mencatat actor, waktu, dan hash file bila tersedia.
3. Data komponen diekstrak/diinput melalui proses yang ditetapkan; hasilnya dinormalisasi menjadi metric, allocation, dan holdings.
4. Sistem memvalidasi product reference, source reference, data_as_of, satuan, format angka, nilai/rentang, duplikasi, dan konsistensi snapshot.
5. Bila valid, snapshot masuk status siap review; bila gagal, status dan error dicatat untuk perbaikan.
6. Reviewer yang berwenang memeriksa sumber serta nilai dan menyetujui/menolak publikasi melalui role PB-30.
7. Setelah disetujui, snapshot berubah menjadi `PUBLISHED` secara atomik dan siap digunakan oleh Explorer/PB-23.
8. Snapshot published tidak diubah langsung; koreksi berikutnya dibuat sebagai versi/snapshot baru.

## 7. Alternative Flow

| ID | Kondisi | Alur alternatif | Hasil |
|---|---|---|---|
| AF-01 | Produk memiliki satu snapshot | Sistem otomatis memilih snapshot published terbaru yang lolos freshness/status, tetapi tetap menampilkan tanggal datanya. | Pengguna langsung melihat satu snapshot yang jelas. |
| AF-02 | Produk memiliki beberapa snapshot | Sistem menampilkan daftar tanggal/periode untuk dipilih pengguna. | Satu snapshot dipilih dalam satu waktu. |
| AF-03 | Pengguna kembali ke produk yang sebelumnya dibuka dalam session aktif | Sistem dapat memulihkan product/snapshot selection terakhir selama masih valid. | Tidak membuat session PB-21 baru. |
| AF-04 | Komponen memiliki beberapa baris data | Sistem menampilkan daftar/pagination, misalnya top holdings. | Data tetap berasal dari snapshot yang sama. |
| AF-05 | Komponen hanya memiliki sebagian field | Sistem menampilkan field yang tersedia dan menyatakan bagian yang tidak tercantum. | Tidak melakukan imputasi. |
| AF-06 | Dokumen sumber punya beberapa halaman | Sistem menyimpan/menampilkan page reference jika proses kurasi menyediakannya. | Pengguna dapat menelusuri konteks sumber. |
| AF-07 | Data bersumber dari FFS PDF resmi | Sistem menyajikan metadata dokumen dan file reference yang diizinkan. | Tidak mengasumsikan seluruh PDF dapat diproses otomatis. |
| AF-08 | Data dimasukkan secara manual/curated | Operator memasukkan nilai dan page/source reference sesuai dokumen; reviewer tetap memeriksa. | Source type dan actor tercatat. |
| AF-09 | Data adalah DEMO/SIMULATED | Sistem menampilkan banner/label demo pada workspace dan detail snapshot. | Tidak disajikan sebagai data aktual. |
| AF-10 | Snapshot parsial | Sistem menampilkan komponen tersedia dan penanda data parsial pada header maupun section relevan. | Pengguna memahami keterbatasan cakupan. |
| AF-11 | Snapshot melewati freshness threshold | Sistem tetap dapat menampilkan snapshot dengan label outdated/needs update dan tanggal aslinya. | Tidak disebut sebagai terbaru. |
| AF-12 | Nilai ditampilkan dengan unit berbeda dari unit standar UI | Sistem hanya melakukan format/konversi jika unit conversion map eksplisit dan disetujui. | Nilai asli dan/atau konversi dapat ditelusuri; tanpa aturan, tampilkan unit sumber. |
| AF-13 | Pengguna memilih komponen yang tidak tersedia | Sistem menampilkan penjelasan bahwa komponen tidak terdapat pada dokumen/snapshot ini. | Tidak menampilkan nol atau data produk lain. |
| AF-14 | Teks penjelasan komponen belum tersedia | Sistem menampilkan definisi minimum yang telah disetujui; jika tidak ada, hanya menampilkan fakta tanpa interpretasi tambahan. | Tidak membuat narasi otomatis yang belum direview. |
| AF-15 | Source document hanya tersedia lewat URL eksternal | Sistem membuka URL allow-listed sesuai kebijakan link eksternal. | Kegagalan URL tidak mengubah isi snapshot. |
| AF-16 | Snapshot historis dipilih | Sistem mengganti seluruh komponen ke snapshot terpilih. | Tidak mencampur periode. |
| AF-17 | PB-23 meminta snapshot | PB-22 mengirim snapshot reference, component schema, source metadata, data_as_of, dan quality flags. | PB-23 menghitung analisis pada konteksnya sendiri. |
| AF-18 | Session masih aktif tetapi user berpindah tab/browser | Sistem melakukan revalidation dan memulihkan konteks session yang sama. | Tidak menggandakan entitlement atau membuat sesi baru. |
| AF-19 | Operator mengirim revisi dokumen | Sistem membuat document/snapshot version baru dengan referensi ke versi sebelumnya bila relevan. | Versi lama tetap memiliki histori. |
| AF-20 | Operator memilih reject | Sistem menyimpan status, alasan, reviewer, dan waktu penolakan. | Snapshot tidak terlihat oleh pengguna. |

## 8. Exception Flow

| ID | Kondisi exception | Penanganan sistem | Dampak |
|---|---|---|---|
| EF-01 | Session PB-21 tidak ditemukan/tidak valid | Tolak request dan arahkan user ke alur FFS Lab. | Tidak ada data FFS dikirim. |
| EF-02 | Session milik user lain | Tolak dengan respons aman dan catat security event. | Tidak membocorkan data session. |
| EF-03 | Session expired/revoked/completed | Minta akses/session baru melalui PB-21. | Request data lanjutan dihentikan. |
| EF-04 | PB-21 tidak tersedia | Fail-closed untuk data yang dilindungi. | Tidak melewati access control. |
| EF-05 | Product reference tidak valid | Tampilkan product unavailable dan hentikan pemuatan. | Tidak menggunakan product fallback yang tidak terkait. |
| EF-06 | Snapshot tidak ditemukan atau bukan milik produk | Tolak permintaan detail. | Tidak ada kebocoran cross-product. |
| EF-07 | Snapshot belum published/rejected/archived | Jangan tampilkan ke user umum. | Hanya data approved yang terlihat. |
| EF-08 | Source document tidak memiliki sumber yang dapat ditelusuri | Tahan publikasi snapshot. | BR-36 tidak terpenuhi. |
| EF-09 | Data_as_of atau reporting period tidak jelas | Tandai validation error dan tahan publikasi atau tampilkan sesuai keputusan reviewer; jangan menebak tanggal. | Data tidak dipresentasikan sebagai aktual tanpa tanggal. |
| EF-10 | Parsing/input data gagal | Simpan error dan status ingestion; jangan publish snapshot setengah jadi. | Tidak ada snapshot parsial tanpa label/approval. |
| EF-11 | Tipe nilai/satuan salah | Gagalkan validasi, arahkan operator memperbaiki nilai/unit. | Angka tidak tampil salah. |
| EF-12 | Duplicate metric/rank/key | Tolak atau minta resolusi berdasarkan aturan import; jangan memilih salah satu secara acak. | Konsistensi snapshot terjaga. |
| EF-13 | Bobot allocation di luar rentang yang diizinkan | Tandai validasi gagal dan review sumber. | Tidak auto-normalize. |
| EF-14 | Jumlah allocation bukan 100% | Beri warning dan review; jangan mengubah bobot otomatis karena dapat disebabkan rounding/kategori lain. | Angka sumber tetap dapat ditelusuri. |
| EF-15 | Snapshot outdated | Tampilkan label outdated dan data_as_of; jika kebijakan per komponen melarang display maka tampilkan unavailable dengan alasan. | Tidak diklaim terkini. |
| EF-16 | External document URL/file gagal diakses | Tampilkan error dokumen; pertahankan metadata yang boleh tampil. | Tidak menghapus snapshot yang valid. |
| EF-17 | File source type DEMO muncul di LIVE | Tolak publikasi/akses berdasarkan environment isolation. | Data demo tidak bercampur dengan live. |
| EF-18 | Metadata explanation belum di-approve | Sembunyikan teks yang belum disetujui dan fallback ke label/fakta dasar. | Tidak ada interpretasi liar. |
| EF-19 | PB-23 request schema version tidak kompatibel | Kembalikan version mismatch dan correlation ID; jangan kirim payload dengan mapping yang salah. | PB-23 tidak menghitung data yang salah struktur. |
| EF-20 | Database/FFS service timeout | Tampilkan retryable error dan correlation ID; tidak mengembalikan data cache dari produk/snapshot lain. | Tidak ada silent substitution. |
| EF-21 | User mencoba request dua snapshot sekaligus sebagai compare | Batasi endpoint Explorer ke satu snapshot per view; arahkan ke fitur PB-23 bila tersedia. | Tidak ada comparison feature terselubung. |
| EF-22 | User meminta rekomendasi buy/sell atau jaminan return | Tampilkan batasan edukatif dan informasi umum. | Tidak ada instruksi investasi personal. |
| EF-23 | Publish terjadi bersamaan dengan koreksi/versi baru | Gunakan version lock/transaction; query user hanya melihat snapshot published konsisten. | Tidak ada data setengah terbit. |
| EF-24 | Permission admin/operator tidak valid | Tolak operasi ingestion/review/publish dan catat audit. | Hanya role PB-30 yang berwenang. |

## 9. Business Rules dan State Transition

### 9.1 Snapshot Lifecycle

| Current state | Event | Next state | Dapat dilihat user? |
|---|---|---|---|
| `RECEIVED` | Metadata/file diterima | `UNDER_REVIEW` | Tidak |
| `UNDER_REVIEW` | Ekstraksi/normalisasi dimulai | `VALIDATING` | Tidak |
| `VALIDATING` | Struktur dan source validation lolos | `READY_FOR_REVIEW` | Tidak |
| `VALIDATING` | Validasi gagal | `REJECTED` atau kembali untuk koreksi | Tidak |
| `READY_FOR_REVIEW` | Reviewer approve | `PUBLISHED` | Ya, sesuai freshness/environment |
| `READY_FOR_REVIEW` | Reviewer reject | `REJECTED` | Tidak |
| `PUBLISHED` | Snapshot digantikan versi baru | `ARCHIVED`/superseded menurut retention policy | Hanya jika kebijakan historical access mengizinkan |
| `PUBLISHED` | Koreksi diperlukan | Snapshot lama tetap; versi baru dibuat | Versi lama dan baru mengikuti kebijakan published history |

Snapshot `PUBLISHED` tidak diedit in-place. Status historis harus dipertahankan untuk audit.

### 9.2 Status Kualitas Komponen

| Status | Makna | Perlakuan UI |
|---|---|---|
| `AVAILABLE` | Nilai tersedia dan lolos validasi | Tampilkan nilai dan sumber. |
| `MISSING` | Komponen tidak tercantum/tidak tersedia pada dokumen | Tampilkan “Tidak tersedia pada dokumen ini”. |
| `PARTIAL` | Hanya sebagian field tersedia | Tampilkan field tersedia dan catatan keterbatasan. |
| `UNVERIFIED` | Nilai belum diverifikasi | Tidak ditampilkan sebagai data faktual terverifikasi. |
| `OUTDATED` | Melewati freshness threshold | Tampilkan label dan tanggal data, atau blokir sesuai kebijakan. |
| `DEMO` | Snapshot simulasi | Tampilkan label DEMO/SIMULASI secara jelas. |

Status di atas adalah model status penyajian; nama enum final dapat diselaraskan dengan standar central schema. Snapshot status dan component quality status tidak boleh disamakan.

### 9.3 Aturan Penyajian

- Seluruh komponen dalam satu tampilan memakai snapshot ID yang sama.
- Satuan mengikuti sumber kecuali ada konversi yang secara eksplisit disetujui.
- Allocation/holding tidak dibuat dari data prediksi atau produk lain.
- FFS-reported performance, bila disajikan, ditampilkan persis dengan periode dan disclaimer; analisis performa berada PB-23.
- PB-22 tidak mengurutkan produk, memberikan score, atau mempromosikan produk berdasarkan fee.
- Freshness threshold ditetapkan melalui konfigurasi Product/Compliance; tidak diasumsikan satu angka untuk semua jenis data.

### 9.4 Flowchart (Mermaid)

```mermaid
flowchart TD
    A([User membuka FFS Explorer]) --> B[Client mengirim session dan product reference]
    B --> C{PB-21 session aktif, owner valid, entitlement sah?}
    C -- Tidak --> X[Tolak akses / minta buka FFS Lab]
    C -- Ya --> D{Product reference valid di PB-24?}
    D -- Tidak --> Y[Tampilkan produk tidak tersedia]
    D -- Ya --> E[Ambil daftar snapshot published]
    E --> F{Snapshot tersedia?}
    F -- Tidak --> G[Empty state: FFS belum tersedia]
    F -- Ya --> H[User memilih satu snapshot]
    H --> I{Snapshot published, cocok produk dan environment?}
    I -- Tidak --> J[Tolak snapshot]
    I -- Ya --> K[Ambil header, source, data_as_of, quality status]
    K --> L[Ambil metrics, asset allocation, top holdings]
    L --> M{Session masih valid dan data lolos pemeriksaan?}
    M -- Tidak --> N[Tolak / tampilkan error terkontrol]
    M -- Ya --> O[Tampilkan komponen dan status sumber]
    O --> P{User memilih komponen?}
    P -- Ya --> Q[Tampilkan detail dan penjelasan edukatif]
    Q --> P
    P -- Tidak --> R{User membuka dokumen sumber?}
    R -- Ya --> S[Periksa permission lalu buka URL/file aman]
    R -- Tidak --> T{User memilih snapshot lain?}
    S --> T
    T -- Ya --> H
    T -- Tidak --> U([Selesai / kembali ke workspace])
```

## 10. Postconditions

### Jika berhasil

- User memiliki tampilan satu snapshot FFS yang valid dan terpublikasi.
- Setiap komponen yang tampil terikat pada snapshot ID, product ID, source document, data_as_of, dan quality status.
- Penjelasan komponen bersumber dari metadata edukatif yang telah disetujui.
- Session PB-21 tetap menjadi sumber otorisasi; PB-22 tidak mengubah kuota atau subscription.
- PB-23 dapat mengakses snapshot terstruktur melalui kontrak yang disepakati.

### Jika ditolak/gagal

- Tidak ada data snapshot terlindungi yang dikirim kepada user tanpa session valid.
- Snapshot draft/rejected/invalid tidak tampil sebagai informasi publik.
- Missing/partial/outdated/demo/error ditampilkan secara eksplisit.
- Tidak ada nilai nol/estimasi sebagai pengganti data yang hilang.
- Tidak ada analisis, ranking, perbandingan, atau rekomendasi personal yang dihasilkan PB-22.

## 11. Integrasi Lintas Product Backlog

| PB | Kontrak/dependency | Batas tanggung jawab |
|---|---|---|
| PB-21 | Validasi session aktif, user owner, entitlement, environment | PB-21 memiliki access/session lifecycle; PB-22 memiliki FFS content data. |
| PB-24 | Product ID dan master identity | PB-24 memiliki identitas produk/katalog; PB-22 hanya mereferensikan. |
| PB-25 | Product detail dan dokumen pendukung | PB-25 memiliki halaman detail produk; PB-22 memiliki normalized FFS snapshot components. Integrasi source document harus menghindari penyimpanan metadata/dokumen ganda. |
| PB-23 | Published snapshot reference dan normalized component data | PB-22 menyediakan fakta FFS; PB-23 menghitung analisis, comparison, history tracking, dan simulation. |
| PB-30 | RBAC, audit, reviewer authorization, data governance, freshness config | PB-30 menyediakan kontrol/admin platform; PB-22 memiliki data snapshot FFS. |

## 12. Catatan Keputusan dan Hal yang Perlu Dikunci

1. **Metode ingest:** PRD menetapkan sumber FFS, tetapi belum menetapkan apakah ingest dilakukan manual, melalui API, file upload, atau vendor data. Implementasi harus memakai sumber resmi dan metode yang disetujui; jangan mengasumsikan semua MI menyediakan API.
2. **Ekstraksi PDF:** OCR/AI parsing tidak diasumsikan sebagai fungsi otomatis baseline. Jika digunakan, hasil harus divalidasi manusia sebelum publikasi.
3. **Freshness threshold:** PRD mensyaratkan sumber dan waktu update, tetapi belum menetapkan SLA stale per jenis data. Product/Compliance menetapkan threshold melalui konfigurasi.
4. **Dokumen sumber:** izin penyimpanan, penayangan, dan pembukaan file/URL harus dipastikan. Simpan dokumen di object storage yang sesuai atau gunakan URL resmi; jangan menaruh binary file besar di database.
5. **Historical snapshots:** Explorer menampilkan snapshot satu per satu. Perbandingan perubahan antarperiode serta historical tracking analitis masuk PB-23.
6. **Performance data:** angka return hanya ditampilkan jika tercantum di FFS dan periode jelas. Penghitungan ulang, return normalization, dan risk-adjusted analysis masuk PB-23.
7. **Penjelasan komponen:** definisi dan panduan interpretasi harus melalui review konten; perlu diputuskan apakah sumbernya configuration seed atau CMS PB-30.
8. **Allocation validation:** nilai yang tidak berjumlah 100% tidak otomatis diperbaiki; lakukan warning/review berdasarkan dokumen sumber dan rounding.
9. **Source ownership:** product identity PB-24, detail document metadata PB-25, source/snapshot data terstruktur PB-22. Final ownership file/document source harus diselaraskan agar tidak ada dua tabel sumber dokumen yang bertumpuk.

## 13. Definition of Done

- MF-01 sampai MF-06, AF, dan EF yang relevan telah diuji.
- Session validation PB-21 dan product mapping PB-24 terintegrasi.
- Pemilihan snapshot selalu product-scoped dan satu snapshot aktif pada satu tampilan.
- Source, data_as_of, collected_at, quality status, dan demo label teruji.
- Missing, partial, outdated, rejected, invalid, serta external document failure ditangani.
- Seluruh nilai tampilan dapat ditelusuri ke source document/snapshot.
- Tidak ada hidden estimation, imputation, ranking, analysis, comparison, atau personal advice.
- Snapshot publish/versioning dan kontrak PB-23 diuji.
- Audit action admin terhubung dengan PB-30.
