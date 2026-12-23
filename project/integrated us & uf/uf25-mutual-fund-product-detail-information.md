# UF-25: User Flow — Mutual Fund Product Detail & Information

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-25 |
| ID Product Backlog | PB-25 |
| Nama fitur | Mutual Fund Product Detail & Information |
| Prioritas | 26 dari 30 — Must |
| Fase | Phase 1 — data kurasi |
| Aktor utama | Visitor / Registered User |
| Aktor pendukung | PB-24 Catalogue Service, PB-22 FFS Service, PB-23 Analysis Service, PB-27 Availability Service, PB-28 Comparison, PB-29 Handoff, PB-30 Admin/Data Governance |
| Trigger utama | Pengguna memilih produk dari katalog atau membuka URL detail melalui canonical product ID |
| Output utama | Detail produk teragregasi, metadata sumber/freshness, dokumen FFS reference, availability summary, dan action lanjutan yang memenuhi syarat |
| Dokumen terkait | US-25, DT-25, PRD §5.7–§5.8, BR-36–BR-48, PB-22, PB-23, PB-24, PB-26, PB-27, PB-28, PB-29 |

## 2. Tujuan dan Batas Proses

UF-25 menjelaskan orkestrasi halaman detail suatu produk dengan mengambil informasi dari service pemiliknya. PB-25 bertanggung jawab menyusun tampilan dan konsistensi data, bukan menguasai seluruh fakta yang ditampilkan.

- PB-24: product identity, category, and investment manager.
- PB-22: published FFS documents, snapshot, and normalized factual metrics.
- PB-23: historical NAV-based analysis/performance outputs.
- PB-27: product–APERD availability, minimum purchase, fees, and partner-specific terms.
- PB-25: orchestration, source/freshness disclosure, metadata detail tambahan yang menjadi ownership PB-25, dan partial-state handling.
- PB-28/PB-29: downstream comparison/handoff, not executed inside the PB-25 domain.

PB-25 tidak menjalankan KYC, subscription/redemption, pembelian unit reksa dana, atau pengelolaan dana pengguna.

## 3. Aktor dan Tanggung Jawab

| Aktor/Komponen | Tanggung jawab |
|---|---|
| Visitor/Registered User | Memilih produk, membaca detail, membuka sumber/dokumen, dan melanjutkan ke fitur terkait. |
| PB-24 Catalogue Service | Mengembalikan canonical product identity, MI, category, publication status, and environment. |
| PB-22 FFS Service | Mengembalikan published snapshot, metrics, asset allocation, holdings, document metadata, and authorized document resolver. |
| PB-23 Analysis Service | Mengembalikan performance/analysis output valid beserta period, methodology/formula version, and data end date. |
| PB-27 Availability Service | Mengembalikan availability status per APERD, verified source/time, minimum purchase, fees, and terms. |
| PB-25 Detail Aggregator | Validasi product ID, koordinasi request, merge response, enforce source provenance/environment, dan membangun partial/complete view. |
| PB-26 Risk Filter | Menerima product reference untuk evaluasi filter berbasis profil; tidak mengubah label resmi produk. |
| PB-28 Multi-APERD Comparison | Menangani perbandingan informasi beberapa APERD untuk produk yang sama. |
| PB-29 Handoff Service | Menjalankan referral/deep link resmi dan consent flow bila diperlukan. |
| PB-30 Governance/Admin | Mengelola RBAC, review/publish metadata PB-25, audit, source policies, dan disclosure configuration. |

## 4. Preconditions

1. Product catalogue PB-24 tersedia dan menjadi source of truth canonical product ID.
2. Produk yang diminta berstatus published/visible pada environment request.
3. Domain PB-22, PB-23, dan PB-27 mempunyai API/service contract atau fallback state yang jelas.
4. Snapshot FFS dan hasil analisis yang boleh ditampilkan telah melalui validasi/publikasi oleh owner masing-masing.
5. Data mode/environment request telah ditentukan dari server/runtime, bukan parameter client yang tidak dipercaya.
6. Visitor/user dapat mengakses halaman detail publik sesuai access policy; tool interaktif tetap mengikuti authentication dan PB-21 entitlement.
7. Secure document resolver PB-22 tersedia untuk dokumen privat; URL dokumen tidak dibuat dari client.
8. Admin metadata tambahan PB-25 (jika digunakan) sudah direview, mempunyai field-level provenance, dan published.

## 5. Trigger

- Pengguna memilih produk pada katalog PB-24.
- Pengguna membuka canonical product detail URL.
- Pengguna membuka tautan produk dari learning content atau fitur internal OrcaPedia.
- Pengguna mengubah periode kinerja atau memilih snapshot FFS yang tersedia.
- Pengguna membuka dokumen FFS.
- Pengguna memilih availability/APerD, compare, atau handoff CTA.
- Admin/reviewer membuat, mengoreksi, atau memublikasikan metadata detail tambahan melalui kanal berizin.

## 6. Main Flow

### MF-01 — Pengguna Membuka Detail Produk dari Katalog

1. Pengguna berada pada katalog PB-24.
2. Pengguna memilih kartu produk atau tindakan “Lihat Detail”.
3. Client mengirim canonical `product_id` ke route detail PB-25.
4. PB-25 memvalidasi parameter, session/visitor context, request correlation ID, dan environment yang ditetapkan server.
5. PB-25 meminta product summary kepada PB-24.
6. PB-24 memeriksa product existence, `PUBLISHED/visible` status, category, MI reference, dan environment.
7. Jika produk valid, PB-25 meminta detail data secara paralel/terorkestrasi kepada PB-22, PB-23, dan PB-27 dengan product ID yang sama.
8. PB-25 meminta metadata detail tambahan yang dikelola PB-25 bila ada versi published dan field source yang valid.
9. PB-25 memvalidasi setiap response: product ID, environment, publication status, source, data-as-of, retrieval timestamp, quality/freshness, dan compatibility/schema version.
10. PB-25 memilih satu snapshot FFS published yang memenuhi policy dari PB-22; satu kelompok komponen FFS memakai snapshot ID yang konsisten.
11. PB-25 mengambil performance output PB-23 hanya untuk periode dan data version yang disediakan service tersebut.
12. PB-25 mengambil APERD availability dari PB-27; status dan minimum pembelian diperlakukan per relasi produk–APERD.
13. PB-25 menyusun detail response dengan setiap data group memiliki status serta metadata sumber/freshness sendiri.
14. PB-25 tidak menahan seluruh halaman hanya karena satu source service tidak tersedia; response partial dibuat jika data identitas utama masih valid.
15. UI menampilkan ringkasan produk, detail fakta, FFS, performance, dokumen, availability, timestamps, dan disclaimer sesuai data yang tersedia.
16. Pengguna dapat melanjutkan ke fitur terkait yang memenuhi syarat.

### MF-02 — Pengguna Mengeksplorasi FFS dan Komponen Detail

1. Pengguna membuka bagian FFS pada halaman detail.
2. UI menampilkan snapshot title/period dan `data_as_of` yang dipilih.
3. UI meminta atau membaca metric list berdasarkan published snapshot ID dari PB-22.
4. UI mengelompokkan metric seperti NAB, NAB per unit, AUM, Expense Ratio, benchmark, Bank Kustodian (jika field berasal dari FFS), Asset Allocation, dan Top Holdings.
5. Untuk setiap field, PB-25 menjaga unit, label, source reference, data-as-of, dan quality status.
6. Pengguna memilih komponen yang ingin dipahami lebih lanjut.
7. Bila pengguna mempunyai hak FFS Lab, action “Explore in FFS Lab” diteruskan kepada PB-21/PB-22; bila tidak, detail publik yang memang boleh ditampilkan tetap tersedia dan tools interaktif terkunci sesuai benefit.
8. Pengguna dapat kembali ke ringkasan detail tanpa mengubah data sumber.

### MF-03 — Pengguna Melihat Kinerja Historis

1. Pengguna membuka bagian performance.
2. PB-25 meminta daftar periode/metric yang benar-benar tersedia kepada PB-23.
3. UI menampilkan pilihan periode yang didukung, bukan pilihan yang menjanjikan coverage yang tidak ada.
4. Pengguna memilih periode.
5. PB-25 mengirim product ID, period key, dan environment kepada PB-23.
6. PB-23 memvalidasi historical NAV coverage, minimum observations, methodology/formula version, dan hasil run.
7. Jika tersedia, PB-23 mengembalikan output performance/risk beserta period, date range, data source/quality, formula version, and status.
8. PB-25 menampilkan hasil tanpa menghitung ulang atau mengubah definisi metrik.
9. UI menampilkan disclaimer kinerja historis dan tautan metodologi/penjelasan jika tersedia.

### MF-04 — Pengguna Membuka Dokumen FFS

1. Pengguna membuka bagian dokumen.
2. PB-25 meminta daftar dokumen yang visible kepada PB-22.
3. PB-22 hanya mengembalikan dokumen accepted/approved sesuai permission dan environment.
4. UI menampilkan judul, tipe, reporting period, tanggal publikasi/data, dan source label dari metadata dokumen.
5. Pengguna memilih dokumen.
6. PB-25 mengirim `document_id` kepada secure resolver PB-22.
7. PB-22 memvalidasi access permission, document status, environment, dan visibility.
8. PB-22 mengembalikan short-lived authorized resource/stream, bukan storage credential atau internal object key.
9. UI membuka dokumen atau menampilkan error yang diberikan resolver.

### MF-05 — Pengguna Melihat Ketersediaan dan Melanjutkan ke APERD

1. Pengguna membuka bagian kanal pembelian.
2. PB-25 meminta product–APERD mapping kepada PB-27 dengan canonical product ID.
3. PB-27 mengembalikan setiap APERD beserta availability status, source, verified time, freshness, minimum purchase, fees, dan terms bila tersedia.
4. PB-25 hanya menampilkan `Available` bila PB-27 mengembalikan status terverifikasi dan fresh sesuai policy.
5. UI menampilkan minimum pembelian dan biaya pada APERD masing-masing; tidak membuat satu angka minimum universal.
6. Jika terdapat minimal dua APERD valid, pengguna dapat membuka PB-28 untuk comparison.
7. Jika tersedia partner handoff approved, pengguna dapat memilih APERD dan diteruskan ke PB-29.
8. PB-29 menangani referral code/deep link, disclosure, dan data consent yang diperlukan.
9. Pengguna diarahkan ke platform APERD; PB-25 tidak memproses KYC/transaksi investasi.

## 7. Alternative Flow

### AF-01 — Pengguna Membuka URL Detail Secara Langsung
- Route menerima canonical product ID.
- PB-25 tetap meminta validasi PB-24; tidak melewati visibility check.
- Jika valid, proses lanjut ke MF-01 langkah 7.

### AF-02 — Pengguna Visitor Tanpa Login
- PB-25 mengevaluasi public visibility policy.
- Informasi detail publik dapat ditampilkan sesuai konfigurasi.
- FFS Lab, saved feature, atau personalized function tetap meminta autentikasi/entitlement bila diperlukan.

### AF-03 — Produk Memiliki Lebih dari Satu Snapshot FFS
- PB-22 mengembalikan daftar published snapshot.
- PB-25 memilih snapshot terbaru yang memenuhi policy sebagai default.
- Jika selector historis diaktifkan, user memilih snapshot dan seluruh komponen menampilkan snapshot ID/tanggal tersebut.

### AF-04 — Bank Kustodian Hanya Ada pada PB-22
- PB-25 membaca metric PB-22.
- Metadata PB-25 tidak dibuat atau tidak menimpa nilai PB-22.
- Provenance ditampilkan dari PB-22.

### AF-05 — Bank Kustodian Tersedia pada Metadata Detail PB-25
- PB-25 memilih versi metadata published yang berlaku.
- Field hanya ditampilkan setelah field-level provenance valid.
- Jika PB-22 juga memiliki field yang sama, precedence rule yang disetujui menentukan source; konflik tidak diselesaikan dengan memilih nilai secara diam-diam.

### AF-06 — Informasi Risiko Produk Hanya Tersedia dari Dokumen Resmi
- PB-25 membaca field dari snapshot/metadata detail yang approved.
- Label diberi nama sumber/metodologi jika tersedia.
- Tidak digunakan untuk menggantikan risk profile pengguna.

### AF-07 — Metric FFS Tidak Lengkap
- Komponen yang ada ditampilkan.
- Komponen yang hilang diberi label unavailable.
- Bagian yang tersedia tidak dibatalkan hanya karena satu metric kosong.

### AF-08 — Performance Hanya Tersedia untuk Periode Tertentu
- PB-23 mengembalikan daftar periode yang didukung.
- UI hanya menyediakan period options tersebut.
- Default mengikuti service contract PB-23 atau tidak ditentukan bila belum disepakati.

### AF-09 — Historical Performance Belum Tersedia
- Informasi performance menampilkan insufficient coverage/unavailable.
- Pengguna tetap dapat membaca fakta FFS dan identitas lain yang valid.

### AF-10 — Minimum Pembelian Tersedia untuk Sebagian APERD
- PB-27 mengembalikan field minimum purchase hanya pada APERD yang mempunyai data valid.
- Nilai yang tidak ada pada APERD lain tidak diinferensikan.
- UI memperlihatkan ketersediaan per APERD secara terpisah.

### AF-11 — Produk Tersedia pada Satu APERD Saja
- Bagian kanal menampilkan satu APERD yang verified.
- Action comparison Multi-APERD disembunyikan/nonaktif karena belum ada dua pilihan valid.
- Handoff tetap bergantung pada PB-29.

### AF-12 — Product Detail Dibuka dari PB-26 Filter
- PB-26 mengirim canonical product ID dan optional filter context.
- PB-25 menggunakan ID produk, tetapi tidak mengulang atau mengubah risk suitability calculation.
- Pengguna dapat kembali ke hasil filter.

### AF-13 — Navigasi ke FFS Lab
- UI memeriksa entitlement/session melalui PB-21.
- Jika diizinkan, pengguna diarahkan ke PB-22 workspace.
- Jika tidak diizinkan, detail publik tetap dapat diakses; tools interaktif mengikuti benefit.

### AF-14 — Source Diperbarui Saat Halaman Sudah Terbuka
- PB-25 menerima source version/update reference yang lebih baru saat refresh.
- UI menampilkan timestamp baru dan memperbarui bagian terkait saja.
- Nilai dari dua versi tidak digabungkan menjadi satu snapshot tanpa penanda.

### AF-15 — Hanya Sebagian Service Berhasil
- PB-25 menyusun response partial berdasarkan service yang sukses.
- Komponen gagal diberi temporary unavailable state.
- Retry dapat dilakukan untuk komponen gagal tanpa membuat seluruh detail page ulang.

### AF-16 — DEMO Mode
- Server menetapkan environment DEMO.
- Semua response upstream harus DEMO/compatible dengan environment.
- Label SIMULASI/DEMO ditampilkan secara jelas pada halaman.

### AF-17 — Sumber Detail Tidak Ditemukan tetapi Identitas Katalog Valid
- Halaman tetap menampilkan identitas katalog.
- Field tambahan yang belum ada diberi unavailable state.
- Tidak dibuat detail dummy.

### AF-18 — Pengguna Kembali dari Dokumen atau Halaman APERD
- User kembali ke detail melalui navigation history.
- PB-25 mempertahankan product ID dan refresh data berdasarkan cache/freshness policy.
- Status availability dapat diperbarui bila sudah melewati policy.

## 8. Exception Flow

### EF-01 — Product ID Malformed
- Validasi route gagal.
- Request dihentikan dan not-found/invalid request response diberikan.

### EF-02 — Product ID Tidak Ada
- PB-24 mengembalikan not found.
- PB-25 tidak melakukan fallback name matching.
- Detail publik tidak ditampilkan.

### EF-03 — Produk DRAFT/INACTIVE/ARCHIVED
- PB-24 menyatakan produk tidak visible.
- PB-25 mengembalikan not-found/withdrawn state sesuai policy.
- CTA downstream tidak ditampilkan.

### EF-04 — Environment Mismatch
- Salah satu source service mengembalikan record environment berbeda.
- PB-25 menolak record tersebut dan mencatat integration integrity event.
- Data tidak dicampur pada response.

### EF-05 — PB-24 Timeout
- Identitas canonical tidak dapat divalidasi.
- PB-25 tidak menampilkan cache lama sebagai data live kecuali cache policy eksplisit mengizinkan stale-while-revalidate dengan label yang benar.

### EF-06 — PB-22 Timeout
- FFS block menampilkan temporary unavailable.
- Identitas katalog dan bagian lain yang valid tetap dapat digunakan.

### EF-07 — PB-23 Timeout
- Performance block menampilkan temporary unavailable.
- Tidak ada hitung ulang di PB-25/browser.

### EF-08 — PB-27 Timeout
- Availability block menampilkan status belum dapat dimuat.
- Tidak ada APERD/CTA yang disimpulkan tersedia dari cache tak tervalidasi.

### EF-09 — Source Provenance Tidak Valid
- Field terkait disuppress atau ditandai tidak dapat diverifikasi sesuai policy.
- Sistem mencatat source validation error/correlation ID.

### EF-10 — Snapshot FFS Tidak Published
- PB-22 tidak mengembalikan snapshot draft/rejected.
- FFS section menampilkan unavailable state.

### EF-11 — Snapshot FFS Expired/Outdated
- FFS block memberi freshness warning atau menahan data berdasarkan policy.
- PB-25 tidak diam-diam menggantinya dengan nilai dari snapshot yang berbeda.

### EF-12 — Performance Data Insufficient
- PB-23 mengembalikan status insufficient observations/data gap.
- PB-25 menyampaikan status tersebut apa adanya.

### EF-13 — Document Permission Denied
- PB-22 resolver menolak akses.
- UI menampilkan pesan aman tanpa mengekspos storage path atau access token.

### EF-14 — Document Archived/Revoked
- Resolver tidak mengembalikan file.
- Dokumen lama ditandai tidak tersedia; alternatif hanya jika PB-22 menyediakan dokumen approved lain.

### EF-15 — Duplicate/Conflicting Field Provenance
- PB-22 dan PB-25 atau beberapa source memberi nilai berbeda untuk field yang sama.
- PB-25 tidak memilih secara sembunyi-sembunyi; gunakan owner precedence policy atau tandai conflict dan suppress field sampai review.

### EF-16 — APERD Status Pending/Outdated/Not Available
- Tidak ditampilkan sebagai Available.
- Handoff CTA dinonaktifkan kecuali PB-29 mengembalikan mechanism yang valid dan policy membolehkan.

### EF-17 — Aggregator Response Invalid/Partial Schema
- Field tidak sesuai schema/unit/currency contract diisolasi.
- Data group yang tidak valid diberi unavailable state dan dicatat untuk observability.

### EF-18 — Service Rate Limit/Capacity Failure
- PB-25 memakai retry policy terbatas/circuit breaker.
- UI menampilkan temporary unavailable tanpa retry storm.

### EF-19 — Unhandled Internal Error
- Error ditangkap pada boundary service.
- Client menerima error code aman dan correlation ID; stack trace/secret tidak dibocorkan.

## 9. Postconditions

### 9.1 Success
- Detail response terhubung pada canonical product ID yang valid.
- Setiap data group membawa source owner, source reference, data-as-of, retrieved/updated/verified timestamp, freshness/status, dan data mode.
- Komponen FFS dalam satu konteks memakai snapshot ID konsisten.
- Performance dan APERD availability hanya ditampilkan dari service owner masing-masing.
- Document link/resolver hanya tersedia untuk dokumen approved.
- CTA hanya aktif jika downstream eligibility terpenuhi.

### 9.2 Partial Success
- Identitas produk ditampilkan jika PB-24 valid.
- Domain yang gagal diberi status partial/unavailable.
- Tidak ada nilai default palsu, data stale yang disajikan fresh, atau environment yang tercampur.

### 9.3 Failure
- Tidak ada detail produk yang ditampilkan jika canonical product ID tidak dapat divalidasi.
- Error memiliki correlation ID untuk dukungan operasional.
- Tidak ada transaksi investasi atau perubahan account/fund user yang dieksekusi.

## 10. Business Rules

1. **BR-36:** Setiap data produk yang ditampilkan memiliki sumber dan waktu update.
2. **BR-37:** Data DEMO/MOCK diberi label simulasi dan tidak disajikan sebagai fakta LIVE.
3. **BR-38:** Availability adalah per relasi produk–APERD.
4. **BR-39:** Status Available hanya jika diverifikasi.
5. **BR-40:** Kinerja historis mencantumkan periode/data date dan disclaimer.
6. **BR-41:** Metodologi penyajian/filter/perbandingan transparan dan netral.
7. **BR-42:** Fee/komisi/sponsorship tidak menjadi faktor tersembunyi.
8. **BR-43:** Risk warning edukatif tidak diklaim sebagai suitability resmi.
9. **BR-47:** KYC dan transaksi investasi dilakukan di APERD.
10. **BR-49–BR-53:** Source, reviewer, publikasi, sponsorship, no guaranteed return, no unlicensed advice, and privacy requirements are enforced by relevant owner.

## 11. Mermaid Flowchart

```mermaid
flowchart TD
    A([Pengguna memilih produk]) --> B[Terima canonical product_id]
    B --> C{Format ID valid?}
    C -- Tidak --> X[Invalid / Not Found]
    C -- Ya --> D[Validasi produk ke PB-24]
    D --> E{Published, visible, environment cocok?}
    E -- Tidak --> Y[Not Found / Withdrawn]
    E -- Ya --> F[Ambil identitas, kategori, MI dari PB-24]
    F --> G[Request FFS ke PB-22]
    F --> H[Request performance ke PB-23]
    F --> I[Request availability ke PB-27]
    F --> J[Ambil metadata detail tambahan PB-25]
    G --> K[Validasi snapshot, source, dates, status]
    H --> L[Validasi performance period, formula, quality]
    I --> M[Validasi APERD status, minimum, freshness]
    J --> N[Validasi field provenance dan publication]
    K --> O[Compose detail response]
    L --> O
    M --> O
    N --> O
    O --> P{Semua domain berhasil?}
    P -- Ya --> Q[Tampilkan detail lengkap]
    P -- Tidak --> R[Tampilkan detail parsial dan status sumber]
    Q --> S{Pengguna memilih aksi?}
    R --> S
    S -- Buka FFS --> T[Secure resolver PB-22]
    S -- Analisis --> U[PB-21 entitlement lalu PB-23]
    S -- Compare APERD --> V[PB-28]
    S -- Handoff --> W[PB-29]
    S -- Selesai --> Z([Tetap di detail produk])
    T --> Z
    U --> Z
    V --> Z
    W --> Z
```

## 12. Catatan Integrasi

- Gunakan canonical product ID PB-24 pada seluruh request.
- Terapkan timeout berbeda per source service dan partial response orchestration.
- Gunakan correlation ID bersama untuk menelusuri satu page assembly lintas service.
- Data group membawa provenance envelope, bukan satu `last_updated_at` global.
- Cache hanya menyimpan read response dengan TTL per source owner; cache stale harus berlabel.
- Jangan cache signed URL dokumen lebih lama dari masa berlakunya.
- Hindari menyimpan profile risiko atau PII pada detail page response jika tidak diperlukan.
- PB-25 tidak boleh memanggil provider eksternal arbitrer langsung dari browser.
