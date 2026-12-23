# US-27: User Story — Product & APERD Availability Mapping

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-27 |
| ID Product Backlog | PB-27 |
| Nama fitur | Product & APERD Availability Mapping |
| Urutan prioritas | 28 dari 30 |
| Prioritas | Must |
| Fase rekomendasi | Phase 3 — integrasi/data dan kerja sama APERD aktual; simulasi berlabel dapat digunakan pada Phase 1 |
| Kelompok | Mutual Fund Aggregation & Referral |
| Aktor utama | Visitor dan Registered User untuk melihat availability; Administrator/Data Operator/Reviewer untuk mengelola dan memverifikasi mapping sesuai kewenangan |
| Aktor pendukung | PB-24 Product Catalogue, PB-25 Product Detail, PB-28 Multi-APERD Comparison, PB-29 Referral/Handoff, PB-30 Admin/RBAC/Audit, APERD mitra atau sumber data yang disetujui |
| Keputusan database | Perlu — 4 entitas baru untuk mapping, versi ketentuan, catatan verifikasi, dan provenance sumber |
| Entitas yang digunakan kembali | `mutual_fund_products` (PB-24), master APERD/partner (PB-30), `users`/RBAC/audit (platform/PB-30) |
| Referensi | PRD §5.7–§5.8, §5.10, §6.1–§6.2, §7.6–§7.8, §8.3–§8.7; BR-36–BR-48, BR-50, BR-53–BR-54; Master Product Backlog PB-27; DT-24, DT-25, PB-28, PB-29, PB-30 |

## 2. User Story Utama

**Sebagai pengguna, saya ingin mengetahui APERD mana saja yang benar-benar menyediakan produk reksa dana yang sedang saya lihat, termasuk status ketersediaan, minimum pembelian, biaya atau ketentuan relevan, tautan sumber, dan waktu pembaruan informasi, agar saya dapat memilih saluran pembelian yang memang menyediakan produk tersebut dan tidak mengasumsikan bahwa seluruh produk tersedia di setiap APERD.**

Satu PB direpresentasikan oleh satu User Story utama. Variasi jumlah APERD, status verifikasi, kelengkapan ketentuan, perubahan sumber, dan keadaan data dijabarkan dalam Acceptance Criteria yang sama.

## 3. Deskripsi Fitur

PB-27 mengelola pemetaan ketersediaan produk reksa dana terhadap APERD secara spesifik per pasangan `product_id` dan `aperd_id`. Satu produk dapat mempunyai beberapa relasi availability karena produk yang sama dapat dijual melalui beberapa APERD, tetapi sistem tidak boleh menganggap suatu produk tersedia di APERD tertentu tanpa bukti verifikasi yang dapat ditelusuri.

PB-27 menerima canonical product ID dari PB-24 dan referensi master APERD dari domain administrasi PB-30. PB-27 menyimpan status availability, versi minimum pembelian/biaya/ketentuan provider-specific, catatan verifikasi, dan referensi sumber. Data yang sudah diverifikasi dipublikasikan sebagai informasi untuk PB-25 dan PB-28; PB-29 dapat mengonsumsi status tersebut sebagai prasyarat sebelum menampilkan pilihan handoff.

Status availability baseline:

- `AVAILABLE` — produk terbukti tersedia pada APERD terkait, berdasarkan sumber yang dapat dipertanggungjawabkan, verifikasi yang sah, dan belum melewati batas freshness/validity.
- `NOT_AVAILABLE` — sumber terverifikasi menyatakan produk tidak tersedia pada APERD terkait.
- `PENDING_VERIFICATION` — belum ada bukti memadai atau verifikasi masih berlangsung; tidak boleh ditampilkan sebagai Available.
- `OUTDATED_NEEDS_UPDATE` — bukti/status/ketentuan telah melewati validitas atau perlu diperbarui; status sebelumnya tidak boleh ditampilkan seolah-olah masih terkini.

Status availability berbeda dari kelengkapan setiap ketentuan transaksi. Produk dapat terverifikasi `AVAILABLE` meskipun minimum pembelian atau biaya tertentu belum dipublikasikan; field yang tidak tersedia harus ditandai `NOT_PROVIDED`/unknown dan tidak boleh diisi perkiraan.

PB-27 bukan kanal transaksi, bukan master produk, dan bukan pemilik referral code. KYC, pembukaan rekening, pembayaran pembelian reksa dana, subscription/redemption, dan transaksi tetap dilakukan di APERD.

## 4. Tujuan Fitur

1. Menyediakan informasi APERD yang benar-benar menyediakan produk tertentu melalui pemetaan per pasangan produk–APERD.
2. Menyimpan status availability dan waktu verifikasi yang dapat ditelusuri.
3. Mengelola minimum pembelian, biaya, metode pembayaran, dan ketentuan lain secara provider-specific serta berversi.
4. Membedakan kondisi tersedia, tidak tersedia, belum terverifikasi, dan data kedaluwarsa.
5. Memberikan dasar data yang konsisten bagi halaman detail PB-25 dan perbandingan Multi-APERD PB-28.
6. Menyediakan sinyal kelayakan dasar bagi PB-29 agar pilihan APERD untuk handoff tidak berasal dari mapping yang belum terverifikasi.
7. Menyediakan workflow pengumpulan, pemeriksaan, persetujuan, pembaruan, dan pencabutan data yang terkontrol.
8. Memisahkan data DEMO dari data LIVE dan memberi label simulasi dengan jelas.
9. Menjaga netralitas penyajian; komisi/referral fee tidak menjadi dasar tersembunyi untuk menetapkan availability atau urutan APERD.
10. Mempertahankan bukti sumber dan riwayat perubahan tanpa mengklaim integrasi atau tracking yang belum tersedia.

## 5. Ruang Lingkup Fitur

### 5.1 Termasuk (In Scope)

- Menerima canonical `product_id` dari PB-24 dan APERD ID dari master APERD yang dikelola PB-30.
- Membuat dan memelihara satu mapping logis untuk pasangan produk–APERD–environment.
- Menyimpan status `AVAILABLE`, `NOT_AVAILABLE`, `PENDING_VERIFICATION`, atau `OUTDATED_NEEDS_UPDATE`.
- Menyimpan channel/jenis bukti ketersediaan, sumber, referensi sumber, tanggal data, waktu diterima, waktu diverifikasi, masa berlaku/refresh due, dan reviewer bila tersedia.
- Mencatat setiap proses pemeriksaan dan perubahan status dalam verification record append-only.
- Mengelola versi ketentuan pembelian/layanan per APERD, antara lain minimum pembelian awal/berikutnya, biaya yang dinyatakan, metode pembayaran yang didukung, dan catatan ketentuan; hanya untuk field yang benar-benar tersedia dari sumber.
- Membedakan nilai `NOT_PROVIDED`, `NOT_APPLICABLE`, dan nilai numerik nol apabila schema/kontrak data menggunakannya.
- Menyediakan tampilan sumber, `data_as_of`, `retrieved_at`, `verified_at`, `valid_until`, dan freshness state kepada consumer yang berwenang.
- Menyediakan list availability untuk halaman detail produk PB-25 dan API perbandingan PB-28.
- Menyediakan availability gate bagi PB-29; pilihan referral/handoff hanya dapat diproses bila mapping dan partner referral memenuhi syarat masing-masing.
- Menyediakan pencarian/filter admin berdasarkan produk, APERD, status, dan waktu verifikasi.
- Menandai record menjadi outdated ketika masa validity atau freshness threshold yang disetujui terlewati.
- Mendukung proses manual/document-based pada tahap awal dan integrasi API/feed hanya ketika sumber, hak akses, kontrak, dan mekanismenya disetujui.
- Menggunakan master APERD dari PB-30; PB-27 tidak membuat master APERD duplikat.
- Menggunakan RBAC dan audit log umum dari PB-30.
- Memisahkan `DEMO` dan `LIVE` pada seluruh query serta payload.

### 5.2 Tidak Termasuk (Out of Scope)

- Membuat master/canonical product; tanggung jawab PB-24.
- Membuat master APERD/identitas legal mitra; dikelola PB-30.
- Menyimpan ulang dokumen FFS dan normalized FFS; tanggung jawab PB-22.
- Menyimpan ulang Bank Kustodian, label risiko, atau detail produk umum; tanggung jawab PB-25/owner sumber.
- Menghitung performa, risiko, NAB historis, atau simulasi; tanggung jawab PB-23.
- Melakukan perbandingan produk FFS lintas produk; tanggung jawab PB-23.
- Melakukan perbandingan layanan/kondisi antar-APERD pada UI; tanggung jawab PB-28 sebagai consumer atas data PB-27.
- Menerbitkan/menyimpan referral code, URL, deep link, atau conversion tracking; tanggung jawab PB-29 dengan persetujuan/kontrak mitra.
- Mengklaim bahwa produk dapat dibeli atau tersedia real-time tanpa API/feed/konfirmasi sumber yang memang mendukung klaim tersebut.
- Melakukan scraping situs/APIs yang dilarang, melanggar terms, atau tanpa hak akses.
- Melakukan KYC, pembukaan rekening investasi, transaksi, subscription/redemption reksa dana, menerima dana, atau menguasai dana pengguna.
- Menetapkan biaya/ketentuan dengan asumsi, nominal contoh, atau hasil inferensi.
- Mengubah status menjadi `AVAILABLE` hanya karena admin membuat mapping, partner telah terdaftar, atau produk tercantum di katalog.
- Mengurutkan APERD berdasarkan komisi, sponsorship, atau kepentingan komersial tersembunyi.
- Mengklaim referral dapat ditrack atau menghasilkan fee sebelum ada perjanjian dan mekanisme yang sah.

## 6. Data Input dan Output

### 6.1 Data Input

| Data | Source of truth | Cara penggunaan PB-27 |
|---|---|---|
| Canonical `product_id`, nama, kategori, catalogue status | PB-24 `mutual_fund_products` | Read-only; product harus valid dan eligible untuk ditampilkan. |
| Canonical `aperd_id`, nama, status, identitas mitra | Master APERD PB-30 | Read-only; hanya partner/master yang disetujui untuk konteks terkait. |
| Ketersediaan produk | Sumber resmi APERD, dokumen/konfirmasi mitra, atau integrasi yang disetujui | Bukti untuk pemeriksaan; jenis sumber dan hak penggunaannya dicatat. |
| Minimum pembelian | Informasi resmi APERD/mitra | Disimpan per produk–APERD dan per versi; dapat unknown. |
| Biaya dan ketentuan | Informasi resmi APERD/mitra | Simpan field yang tersedia, unit/basis, effective period, source, dan status. |
| Metode pembayaran | Sumber APERD yang disetujui | Informasi channel di APERD; bukan payment method OrcaPedia PB-18. |
| Verifier dan approval | Identity/RBAC PB-30 | Validasi hak admin/reviewer; actor diambil dari server context. |
| Environment/data mode | Platform trusted runtime | Memisahkan DEMO dan LIVE; tidak boleh ditetapkan bebas oleh client. |

### 6.2 Data Output

- Daftar APERD untuk satu `product_id` beserta status availability.
- Provider-specific terms: minimum pembelian, fee/biaya, metode pembayaran, dan catatan yang memang didukung sumber.
- Sumber dan reference yang boleh ditampilkan kepada pengguna.
- `data_as_of`, `retrieved_at`, `verified_at`, `valid_until`, serta `freshness_status` per group.
- Label DEMO bila record berasal dari simulasi.
- Mapping reference dan status eligibility untuk PB-25, PB-28, serta PB-29.

## 7. Business Rules Khusus PB-27

1. Availability wajib dimodelkan per pasangan canonical `product_id` dan canonical `aperd_id`, bukan per produk secara global.
2. Produk yang tercantum di katalog PB-24 tidak otomatis tersedia di seluruh APERD.
3. Status `AVAILABLE` hanya boleh dipublikasikan setelah pemeriksaan terhadap sumber yang dapat dipertanggungjawabkan berhasil dan bukti belum kedaluwarsa.
4. Status `NOT_AVAILABLE` juga harus didukung sumber/verifikasi; ketiadaan data bukan bukti bahwa produk tidak tersedia.
5. Status awal mapping tanpa bukti adalah `PENDING_VERIFICATION`.
6. Record yang melewati `valid_until` atau freshness policy harus menjadi `OUTDATED_NEEDS_UPDATE` atau disembunyikan sesuai kebijakan yang disetujui; jangan tetap menampilkan sebagai current Available.
7. Minimum pembelian, biaya, metode pembayaran, dan ketentuan berlaku per APERD dan tidak boleh digeneralisasi ke semua penyedia.
8. Nilai kosong/unknown berbeda dari nol. Tidak boleh mengisi nominal perkiraan.
9. Setiap status dan versi ketentuan harus dapat ditelusuri ke source reference serta waktu data/pengambilan/verifikasi yang relevan.
10. Perubahan status dan proses verifikasi dicatat secara append-only; perubahan tidak menghapus riwayat terdahulu.
11. `DEMO` tidak dapat dikonsumsi melalui request `LIVE`; setiap data simulasi harus memiliki label simulasi yang jelas.
12. Perubahan source, terms, atau status published memerlukan permission dan audit dari PB-30.
13. PB-27 tidak menentukan urutan preferensi APERD berdasarkan sponsorship atau fee referral.
14. Kelayakan availability tidak sama dengan kesiapan pengguna atau penilaian suitability investasi.
15. KYC, registrasi, rekening investasi, pembayaran pembelian reksa dana, dan transaksi dilakukan sepenuhnya di APERD.
16. Referral code/deep link hanya dikelola PB-29 dan hanya digunakan bila disediakan/disetujui mitra.
17. Conversion tracking dan klaim komisi hanya boleh dilakukan bila mekanisme, integrasi, hak akses data, dan perjanjian mendukung.
18. Aktivitas agregasi/referral komersial mengikuti regulatory gate PRD BR-54; keberadaan fitur teknis tidak berarti kegiatan telah boleh dioperasikan secara komersial.

## 8. Acceptance Criteria (Given–When–Then)

### AC-01 — Melihat Availability per Produk
**Given** produk published tersedia dalam katalog PB-24, **When** pengguna membuka bagian APERD pada produk tersebut, **Then** sistem menampilkan daftar pasangan produk–APERD yang memiliki data layak ditampilkan beserta statusnya.

### AC-02 — Tidak Mengasumsikan Semua APERD Menyediakan Produk
**Given** satu produk ada di katalog dan terdapat beberapa master APERD, **When** sistem membentuk daftar availability, **Then** sistem hanya menampilkan relasi yang benar-benar tercatat dan tidak membuat relasi Available otomatis untuk semua APERD.

### AC-03 — Status Awal Mapping
**Given** admin membuat mapping produk–APERD baru tanpa bukti verifikasi, **When** record disimpan, **Then** status awalnya `PENDING_VERIFICATION` dan tidak boleh ditampilkan sebagai Available.

### AC-04 — Validasi Canonical Product ID
**Given** request memakai `product_id` yang tidak ada, tidak published, archived, atau tidak sesuai environment, **When** mapping dibuat/dibaca, **Then** sistem menolak atau menyembunyikan record sesuai status produk dan tidak membuat mapping yatim.

### AC-05 — Validasi Master APERD
**Given** `aperd_id` tidak ditemukan atau partner tidak eligible/berstatus nonaktif untuk proses terkait, **When** mapping dibuat atau dipublikasikan, **Then** sistem menolak publikasi dan meminta koreksi master melalui PB-30.

### AC-06 — AVAILABLE Memerlukan Bukti
**Given** mapping memiliki source reference yang valid, verifikasi berhasil, reviewer/approval yang disyaratkan tersedia, dan bukti masih valid, **When** mapping dipublikasikan, **Then** status dapat menjadi `AVAILABLE` beserta `verified_at`, `valid_until`, dan verification record.

### AC-07 — Tidak Ada Status Available dari Input Client
**Given** client mengirim status `AVAILABLE`, **When** API menerima request public atau payload tanpa hak admin/reviewer, **Then** status dari client diabaikan dan tidak mengubah status database.

### AC-08 — NOT_AVAILABLE Harus Terverifikasi
**Given** sumber terverifikasi menyatakan produk tidak tersedia pada APERD tertentu, **When** reviewer menyetujui hasil pemeriksaan, **Then** sistem dapat menerbitkan `NOT_AVAILABLE` dan menyimpan evidence serta waktu verifikasi.

### AC-09 — Pending Tidak Disamakan dengan Not Available
**Given** sumber tidak merespons atau data tidak dapat ditemukan, **When** verifikasi tidak menghasilkan bukti konklusif, **Then** status tetap `PENDING_VERIFICATION` atau menjadi `OUTDATED_NEEDS_UPDATE` sesuai lifecycle, bukan otomatis `NOT_AVAILABLE`.

### AC-10 — Status Outdated setelah Validity Berakhir
**Given** mapping berstatus `AVAILABLE` atau `NOT_AVAILABLE` dan `valid_until` telah terlewati, **When** scheduler/read-time freshness check berjalan, **Then** status efektif menjadi `OUTDATED_NEEDS_UPDATE` dan status lama tidak disajikan sebagai current.

### AC-11 — Minimum Pembelian per APERD
**Given** sumber APERD memberikan minimum pembelian awal/berikutnya, **When** terms dipublikasikan, **Then** nominal disimpan dengan currency, unit/basis, effective period, source reference, dan relasi APERD yang tepat.

### AC-12 — Minimum Pembelian Tidak Tersedia
**Given** sumber tidak memberikan informasi minimum pembelian, **When** detail APERD ditampilkan, **Then** field ditampilkan sebagai tidak tersedia/belum diinformasikan dan bukan nol atau estimasi.

### AC-13 — Biaya/Terms Provider-Specific
**Given** dua APERD menetapkan biaya atau ketentuan berbeda, **When** PB-27 menyajikan data, **Then** tiap nilai tetap melekat pada APERD dan versi terms masing-masing.

### AC-14 — Metode Pembayaran APERD Bukan Metode Pembayaran Orca
**Given** APERD menyediakan metode pembayaran tertentu untuk pembelian reksa dana, **When** PB-27 menyimpan ketentuan itu, **Then** sistem tidak mencampurnya dengan metode pembayaran layanan OrcaPedia pada PB-18.

### AC-15 — Versi Terms
**Given** minimum pembelian atau biaya berubah, **When** admin memasukkan ketentuan baru, **Then** sistem membuat versi terms baru dan mempertahankan versi terdahulu untuk audit; published version tidak diubah diam-diam.

### AC-16 — Source Provenance Wajib
**Given** status atau terms akan dipublikasikan, **When** validasi publication dilakukan, **Then** setiap field penting memiliki source reference yang dapat ditelusuri serta data/retrieval/verification timestamp yang relevan.

### AC-17 — Timestamp Tidak Disatukan
**Given** `data_as_of`, `retrieved_at`, `verified_at`, dan `updated_at` berbeda, **When** data ditampilkan, **Then** sistem mempertahankan arti masing-masing timestamp dan tidak menganggap `updated_at` sebagai bukti freshness sumber.

### AC-18 — Source URL/Reference Aman
**Given** admin memasukkan URL/reference, **When** sistem memvalidasi sumber, **Then** URL mengikuti allowlist/protocol policy, tidak memicu arbitrary server fetch/SSRF, dan credential/object storage secret tidak terekspos.

### AC-19 — Verification Record Append-Only
**Given** verification attempt telah dibuat, **When** status mapping berubah, **Then** catatan verification terdahulu tetap tersimpan dan record baru menunjukkan hasil/status terbaru.

### AC-20 — Re-verification
**Given** mapping outdated atau source mengalami perubahan, **When** petugas melakukan pemeriksaan ulang dan mendapat bukti baru, **Then** sistem membuat verification record baru dan status efektif ditentukan dari hasil terbaru yang disetujui.

### AC-21 — Data DEMO Dilabeli
**Given** availability berasal dari fixture/simulasi, **When** ditampilkan pada environment DEMO, **Then** UI memperlihatkan label simulasi dan tidak menyatakan data sebagai aktual.

### AC-22 — Isolasi DEMO dan LIVE
**Given** request datang dari LIVE, **When** query mencari mapping availability, **Then** record DEMO tidak boleh dikembalikan atau digunakan untuk menyimpulkan availability LIVE.

### AC-23 — Consumer PB-25
**Given** PB-25 meminta informasi availability untuk canonical product ID, **When** service PB-27 merespons, **Then** response memuat APERD, status efektif, terms yang dipublikasikan, sumber/timestamp, serta data mode tanpa mengubah owner data.

### AC-24 — Consumer PB-28
**Given** PB-28 meminta availability untuk dibandingkan, **When** service mengembalikan mapping, **Then** setiap item tetap memiliki provider-specific minimum, fees/terms, status, freshness, dan source reference.

### AC-25 — Gate untuk PB-29
**Given** PB-29 meminta APERD tujuan, **When** mapping tidak Available/verified/current, **Then** PB-27 tidak mengeluarkan availability eligibility yang memenuhi syarat untuk referral handoff.

### AC-26 — Referral Code Bukan Milik PB-27
**Given** availability telah `AVAILABLE`, **When** PB-27 merespons kepada PB-29, **Then** response hanya menyediakan availability reference dan tidak menciptakan referral code/URL/deep link atau menjanjikan tracking.

### AC-27 — Hak Akses Admin
**Given** aktor tidak memiliki permission untuk create/edit/verify/publish, **When** aktor memanggil endpoint admin, **Then** server menolak tindakan meskipun UI admin dapat diakses.

### AC-28 — Approval dan Segregation of Duties
**Given** policy mensyaratkan reviewer berbeda dari pembuat data, **When** pembuat mencoba menyetujui record yang sama, **Then** sistem menolak approval sesuai policy PB-30; jika segregation belum diaktifkan, setiap pengecualian harus mengikuti policy yang disetujui.

### AC-29 — Audit Perubahan
**Given** admin membuat, mengubah, memverifikasi, mempublikasikan, mengarsipkan, atau mencabut mapping/terms, **When** tindakan berhasil, **Then** audit event mencatat actor, target, action, timestamp, reason/correlation ID melalui PB-30.

### AC-30 — Idempotent Verification Import
**Given** event/import dari sumber yang sama terkirim berulang dengan external reference/idempotency key sama, **When** sistem memprosesnya, **Then** tidak dibuat verification/terms duplicate yang mengubah state berulang kali.

### AC-31 — Duplicate Pair Prevention
**Given** mapping untuk pasangan product–APERD–environment telah ada, **When** admin mencoba membuat mapping kedua yang aktif, **Then** sistem menolak duplikasi atau mengarahkan ke record yang sudah ada.

### AC-32 — Product/APERD Master Archived
**Given** produk atau APERD diarsipkan/nonaktif, **When** consumer meminta availability, **Then** mapping tidak dapat digunakan untuk menghasilkan pilihan publik/eligible dan histori tetap dipertahankan.

### AC-33 — Terms Conflict
**Given** dua sumber memberikan minimum/biaya yang berbeda untuk field dan effective period yang sama, **When** sistem menemukan konflik, **Then** field terkait ditahan dari publication atau ditandai `CONFLICT_REVIEW`; sistem tidak memilih nilai berdasarkan last-write-wins saja.

### AC-34 — Availability dan Terms Freshness Terpisah
**Given** status availability masih valid tetapi versi terms sudah kedaluwarsa, **When** halaman menampilkan APERD, **Then** availability dan terms menampilkan freshness masing-masing; terms lama tidak disajikan sebagai ketentuan terkini.

### AC-35 — Sumber Tidak Dapat Diakses
**Given** source/API tidak dapat diakses pada saat refresh, **When** refresh gagal, **Then** sistem mempertahankan histori lama, menandai update gagal/menunggu, dan tidak memperpanjang `valid_until` seolah-olah pemeriksaan sukses.

### AC-36 — No Data/No Mapping
**Given** tidak ada mapping untuk produk atau tidak ada APERD yang terverifikasi, **When** pengguna membuka bagian APERD, **Then** sistem menampilkan keadaan kosong/informasi belum tersedia secara jelas dan tidak mengarang provider.

### AC-37 — No Investment Transaction
**Given** pengguna memilih APERD dari daftar availability, **When** pengguna melanjutkan proses, **Then** PB-27 hanya memberikan data availability/reference; KYC, pembukaan rekening, pembayaran dan transaksi berlangsung pada platform APERD.

### AC-38 — Commercial Neutrality
**Given** satu APERD memiliki sponsorship/komisi atau hubungan komersial, **When** availability atau daftar APERD ditampilkan, **Then** status factual dan ordering tidak dimanipulasi oleh insentif yang tidak diungkapkan.

### AC-39 — No Unsupported Real-Time Claim
**Given** sumber diperbarui secara manual/periodik dan tidak menyediakan real-time API, **When** sistem menampilkan status, **Then** UI menampilkan waktu verifikasi/freshness dan tidak menggunakan klaim real-time/live availability.

### AC-40 — Regulatory Gate
**Given** mapping teknis tersedia namun legal/commercial approval/permission gate yang diwajibkan belum dipenuhi, **When** fitur disajikan di production, **Then** sistem tidak mengaktifkan aktivitas agregasi/referral komersial yang ditandai restricted; data edukatif/informasi yang diperbolehkan mengikuti policy compliance.

### AC-41 — Consumer Contract Versioning
**Given** response availability contract berubah, **When** PB-25/PB-28/PB-29 mengonsumsi service, **Then** perubahan schema menggunakan versioning/compatibility policy dan tidak mengubah arti status tanpa migrasi terencana.

### AC-42 — Availability Not Suitability
**Given** produk Available pada satu APERD, **When** PB-27 mengirim data ke PB-26/PB-25, **Then** sistem tidak menyimpulkan bahwa produk cocok bagi profil pengguna atau telah lolos suitability assessment.

## 9. Ringkasan Batas Tanggung Jawab

| Domain | Pemilik | Tanggung jawab |
|---|---|---|
| Product identity/catalogue | PB-24 | Canonical `product_id`, nama, kategori, MI, catalogue lifecycle. |
| APERD master | PB-30 | Identitas, status, data legal/administratif partner dan RBAC. |
| FFS & source documents | PB-22 | Dokumen FFS dan normalized FFS data. |
| Product detail page | PB-25 | Orkestrasi penyajian detail produk. |
| Product–APERD availability | PB-27 | Mapping, status, evidence, provider-specific terms. |
| Multi-APERD comparison | PB-28 | Pengalaman membandingkan APERD untuk produk yang sama. |
| Referral/handoff | PB-29 | Referral code/link, consent handoff, tracking sesuai perjanjian. |
| Governance/audit | PB-30 | RBAC, approval, audit, data governance, compliance gating. |

PB-27 menyediakan fakta availability; PB-28 menggunakannya untuk perbandingan; PB-29 menggunakannya sebagai salah satu prasyarat handoff. Tidak ada transaksi reksa dana yang diproses oleh PB-27.

## 10. Definition of Done PB-27

- Satu User Story utama telah disetujui Product Owner.
- Semua Acceptance Criteria telah dibahas dan dapat diturunkan menjadi test case.
- Mapping per pasangan product–APERD–environment mempunyai status lifecycle yang jelas.
- `AVAILABLE` hanya dapat diterbitkan melalui server-side verification/approval yang sah.
- Source reference dan timestamp terjaga.
- Terms bersifat provider-specific, versioned, dan null-safe.
- PB-24, PB-30, PB-25, PB-28, PB-29 contract terdefinisi.
- Tidak ada master product/APerD duplicate.
- DEMO/LIVE isolation dan labels berjalan.
- Audit/RBAC memakai shared PB-30.
- Tidak ada klaim real-time, referral tracking, atau commercial activation tanpa dependency yang sah.
- Mermaid flowchart tersedia pada UF dan PNG disertakan sebagai artefak visual.

## 11. Catatan dan Open Decisions

Hal berikut harus disetujui sebelum real production/Phase 3; dokumen ini tidak mengarang nilai atau kontrak yang belum tersedia:

1. Daftar APERD mitra yang benar-benar disetujui dan sumber master legal/operasionalnya (PB-30).
2. Sumber bukti per APERD: API/feed resmi, portal partner, dokumen, atau konfirmasi manual; hak akses dan penggunaan datanya.
3. Freshness/validity threshold per jenis informasi (availability, minimum pembelian, fee, metode pembayaran); tidak ada satu TTL universal yang ditetapkan dalam PRD.
4. Field terms yang benar-benar dibutuhkan per APERD dan aturan representasi biaya (fixed/percentage, basis, currency, tax treatment bila sumber menyediakan).
5. Policy reviewer, segregation of duties, dan approval threshold melalui PB-30.
6. Ketersediaan API/partner feed, rate limits, credential management, retry, webhook/polling schedule, dan SLA jika integrasi tersedia.
7. Regulatory/commercial gate untuk agregasi/referral berdasarkan review legal/compliance; technical mapping alone is not authorization.
8. Consumer response contract dan status mapping ke PB-28/PB-29.
