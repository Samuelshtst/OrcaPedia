# UF-27: User Flow — Product & APERD Availability Mapping

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-27 |
| ID Product Backlog | PB-27 |
| Nama fitur | Product & APERD Availability Mapping |
| Urutan prioritas | 28 dari 30 |
| Aktor utama | Visitor/Registered User (read); Data Operator/Admin/Reviewer (write & verify) |
| Aktor pendukung | PB-24 Catalogue, PB-30 APERD Master/RBAC/Audit, APERD/source provider, PB-25 Detail, PB-28 Comparison, PB-29 Handoff |
| Trigger utama | Pengguna membuka availability produk atau petugas membuat/memperbarui/verifikasi mapping produk–APERD |
| Output utama | Availability list/status, terms version, source references, verification history, freshness information |
| Dokumen terkait | US-27, DT-27, PRD §5.7–§5.8, §7.6–§7.8; BR-36–BR-48, BR-54; DT-24–DT-25; PB-28–PB-30 |

## 2. Tujuan dan Batas Proses

User Flow ini menjelaskan bagaimana relasi produk–APERD dibuat, diverifikasi, dipublikasikan, diperbarui, ditampilkan, dan dikonsumsi oleh PB-25/PB-28/PB-29. PB-27 menjadi source of truth untuk availability mapping dan provider-specific terms, tetapi tidak memiliki master product, master APERD, referral code, atau transaksi investasi.

Status `AVAILABLE` hanya boleh diberikan jika evidence valid, proses verifikasi berhasil, dan validity/freshness masih berlaku. Ketiadaan data tidak sama dengan `NOT_AVAILABLE`. Terms minimum pembelian/fee dapat tidak lengkap walaupun availability sudah valid; setiap group harus menunjukkan kondisi dan timestamp-nya sendiri.

## 3. Aktor dan Tanggung Jawab

| Aktor/Komponen | Tanggung jawab |
|---|---|
| Visitor/Registered User | Melihat APERD dan status availability produk tanpa melakukan transaksi di Orca. |
| Data Operator | Membuat draft mapping, menginput sumber/evidence, dan memasukkan terms dari sumber yang disetujui. |
| Reviewer | Memeriksa bukti, status, terms, konflik, dan menyetujui/menolak publication sesuai policy. |
| PB-24 Catalogue Service | Menyediakan canonical product ID, nama, kategori, status, dan environment. |
| PB-30 APERD Master Service | Menyediakan canonical APERD ID, master data partner, status, RBAC, approval policy, audit sink. |
| PB-27 Availability Service | Memiliki mapping, terms version, verification record, source reference, freshness evaluation, serta output consumer. |
| APERD/source provider | Menyediakan bukti ketersediaan dan ketentuan produk yang dapat digunakan sesuai hak/kontrak. |
| PB-25 Product Detail | Menampilkan data availability pada halaman detail sebagai read-only consumer. |
| PB-28 Multi-APERD Comparison | Mengonsumsi list provider-specific availability/terms untuk dibandingkan. |
| PB-29 Referral/Handoff | Menggunakan eligibility signal dan melanjutkan referral sesuai contract/izin/consent yang terpisah. |

## 4. Preconditions

1. Canonical product ID tersedia di PB-24; untuk publik harus memenuhi catalogue visibility/published status.
2. Canonical APERD ID tersedia pada master APERD PB-30 dan status partner memenuhi policy.
3. Environment/data mode ditentukan oleh trusted server context dan tidak dapat diganti client.
4. Untuk write/verify, aktor sudah login dan memiliki permission PB-30 yang sesuai.
5. Sumber bukti dapat digunakan secara sah dan reference-nya dapat disimpan.
6. Status/terms yang akan dipublikasikan memiliki source date, retrieval timestamp, verification metadata, dan freshness/validity policy yang disetujui.
7. Consumer contract PB-25/PB-28/PB-29 telah disepakati atau dapat dipenuhi dengan response version yang berlaku.
8. Untuk LIVE commercial activity, compliance/regulatory gate yang relevan telah dievaluasi; tahap simulasi harus tetap diberi label DEMO.

## 5. Trigger

- Pengguna membuka section “Tersedia di APERD” pada halaman produk.
- PB-25 meminta availability untuk satu product ID.
- PB-28 meminta availability/terms beberapa APERD untuk product ID yang sama.
- PB-29 meminta eligibility check sebelum menyiapkan handoff.
- Data Operator membuat mapping produk–APERD baru.
- Data Operator menambahkan source/evidence atau versi terms.
- Reviewer memverifikasi atau menolak availability/terms.
- Scheduler atau operator menjalankan refresh/re-verification.
- Master product/APerD berubah status atau source reference dicabut/expired.

## 6. Main Flow

### MF-01 — Pengguna Melihat Availability per Produk

1. Pengguna membuka detail produk dari katalog PB-24 atau PB-25.
2. Halaman meminta availability menggunakan canonical `product_id` dan trusted environment.
3. PB-27 memvalidasi bahwa produk ada, statusnya visible/published, dan environment cocok.
4. PB-27 mengambil pasangan mapping produk–APERD yang memang tercatat; tidak membuat pasangan baru dari daftar master APERD.
5. Untuk setiap pasangan, PB-27 mengevaluasi effective status berdasarkan status terakhir, verification record, `valid_until`, dan freshness policy yang disetujui.
6. PB-27 mengambil versi terms yang published dan efektif untuk pasangan terkait.
7. PB-27 merangkai source summary, `data_as_of`, `retrieved_at`, `verified_at`, `valid_until`, serta terms field availability.
8. PB-27 mengecualikan record yang tidak boleh dilihat oleh public atau menampilkannya dengan status non-Available sesuai policy.
9. PB-27 mengirim response ke PB-25/UI.
10. UI menampilkan APERD dan label status; `AVAILABLE` hanya digunakan untuk mapping yang valid/verified/current.
11. Bila tidak ada mapping yang memenuhi, UI menampilkan keadaan kosong atau “informasi ketersediaan belum tersedia” tanpa mengarang APERD.

### MF-02 — Operator Membuat Draft Mapping Produk–APERD

1. Data Operator masuk ke Admin UI.
2. Operator memilih product dari PB-24 melalui canonical product ID.
3. Operator memilih APERD dari master PB-30.
4. PB-27 memvalidasi product, APERD, data mode/environment, dan permission.
5. Sistem memeriksa apakah pasangan `product_id`–`aperd_id`–environment sudah ada.
6. Jika belum ada, operator mengisi sumber awal, source type, evidence reference, data-as-of (bila tersedia), retrieved-at, dan catatan pemeriksaan.
7. Sistem menyimpan draft mapping dengan status `PENDING_VERIFICATION`.
8. Sistem menyimpan source reference dan event/audit sesuai PB-30.
9. Sistem menampilkan mapping draft yang siap diverifikasi.

### MF-03 — Reviewer Memverifikasi Availability

1. Reviewer membuka daftar mapping berstatus `PENDING_VERIFICATION` atau `OUTDATED_NEEDS_UPDATE`.
2. Sistem memeriksa permission reviewer melalui PB-30.
3. Reviewer membuka canonical product/APerD pair, sumber, evidence, data-as-of, dan catatan historis.
4. Reviewer memeriksa apakah sumber menyatakan produk tersedia, tidak tersedia, atau tidak memberikan bukti konklusif.
5. Reviewer memasukkan hasil pemeriksaan, verification method, verified-at, validity/freshness period sesuai policy, dan catatan.
6. Bila evidence menyatakan tersedia dan seluruh validation/policy terpenuhi, reviewer memilih `AVAILABLE`.
7. Bila evidence menyatakan tidak tersedia, reviewer memilih `NOT_AVAILABLE`.
8. Bila bukti tidak konklusif, reviewer mempertahankan `PENDING_VERIFICATION`.
9. Sistem membuat verification record append-only, mengubah effective mapping state secara atomik, dan membuat audit event PB-30.
10. Sistem menampilkan hasil serta tanggal pembaruan.

### MF-04 — Operator Mengelola Minimum Pembelian, Biaya, dan Terms

1. Operator membuka mapping produk–APERD yang sudah terverifikasi.
2. Operator memilih “Tambah versi ketentuan”.
3. Sistem menampilkan field terms yang diizinkan: minimum pembelian awal/berikutnya, biaya yang dinyatakan sumber, metode pembayaran APERD, dan ketentuan relevan.
4. Operator memasukkan hanya nilai yang tercantum pada sumber dan memilih unit/currency/basis yang sesuai.
5. Untuk field yang tidak diinformasikan, operator menandai `NOT_PROVIDED` atau status yang disepakati; tidak memasukkan nol atau nilai perkiraan.
6. Operator menghubungkan setiap field/group ke source reference yang sesuai.
7. Sistem memeriksa konflik, validitas sumber, currency/unit, effective dates, dan overlap versi.
8. Reviewer menyetujui versi terms jika policy mensyaratkan review.
9. Sistem memublikasikan versi terms baru dan mempertahankan versi lama.
10. PB-25/PB-28 dapat membaca versi terms yang efektif.

### MF-05 — Refresh dan Re-verification Mapping

1. Scheduler atau Data Operator menemukan mapping mendekati due date, outdated, atau source berubah/ditarik.
2. Sistem membuat refresh task atau verification request baru tanpa menghapus histori lama.
3. Petugas/sumber terintegrasi mengambil evidence terbaru sesuai hak akses dan kontrak.
4. Sistem menyimpan source reference, data-as-of, retrieved-at, correlation/idempotency key, dan hasil retrieval.
5. Reviewer memeriksa hasil dan menetapkan status/validity baru.
6. Sistem menambahkan verification record baru.
7. Mapping menjadi status efektif baru; versi terms dapat dipublikasikan ulang bila nilainya berubah.
8. Consumer mendapatkan status terbaru pada request berikutnya atau melalui mekanisme invalidation yang disepakati.
9. Jika refresh gagal, sistem tidak memperpanjang validitas seolah-olah refresh sukses; status lama tetap tercatat dan dapat menjadi outdated.

## 7. Alternative Flow

### AF-01 — Satu Produk Tersedia pada Banyak APERD
Jika ada beberapa mapping pasangan product–APERD terverifikasi, PB-27 mengembalikan semuanya secara terpisah. Terms dan timestamp tidak digabung menjadi satu nilai universal.

### AF-02 — Produk Hanya Tersedia pada Satu APERD
Hanya satu APERD yang ditampilkan sebagai Available. Sistem tidak membuat asumsi atas provider lain.

### AF-03 — Tidak Ada Mapping
PB-27 mengembalikan empty state dan informasi belum tersedia. Tidak dibuat mapping otomatis untuk seluruh master APERD.

### AF-04 — Mapping Pending
Mapping ditampilkan sebagai “Menunggu verifikasi” bila UI policy mengizinkan status non-Available. Mapping tidak dapat digunakan sebagai dasar Available atau handoff eligibility.

### AF-05 — Mapping Not Available
UI menampilkan status Not Available beserta waktu verifikasi/sumber ringkas yang dapat dibuka. Status ini hanya berasal dari evidence yang telah diverifikasi.

### AF-06 — Availability Available tetapi Minimum Pembelian Tidak Diketahui
Availability tetap dapat ditampilkan sebagai Available. Minimum pembelian ditampilkan “Tidak diinformasikan” atau sesuai disclosure, bukan nol.

### AF-07 — Sebagian Terms Tersedia
PB-27 mengembalikan tiap field beserta availability/provenance masing-masing. Field yang tidak disediakan tidak menghalangi publikasi field lain selama policy mengizinkan.

### AF-08 — Terms Berbeda Antar-APERD
PB-27 mempertahankan nilai per provider. PB-28 membandingkan nilai tersebut; PB-27 tidak menghitung pemenang atau meranking provider.

### AF-09 — Sumber Manual/Document-Based
Operator memasukkan informasi dari dokumen/konfirmasi yang diizinkan; sistem tetap merekam source type, reference, data-as-of, retrieved-at, verifier, dan expiry.

### AF-10 — Integrasi API/Feed Disetujui
Jika API/feed resmi tersedia dan hak akses disetujui, adapter mengambil data menggunakan credential server-side, memvalidasi signature/identity bila relevan, dan membuat verification/import record. Integrasi tidak diasumsikan tersedia secara default.

### AF-11 — Data DEMO
Seed/fixture demo dapat menampilkan contoh pasangan dan terms dengan banner DEMO. Data ini tidak boleh menulis atau memperbarui LIVE mapping.

### AF-12 — APERD Nonaktif
Mapping historis tetap tersimpan, tetapi public consumer tidak menerima APERD tersebut sebagai pilihan aktif. Admin diarahkan memperbarui relasi atau mengarsipkan sesuai policy PB-30.

### AF-13 — Produk Archived/Inactive
Mapping tetap tersimpan untuk histori, tetapi tidak ditampilkan sebagai opsi produk live dan tidak digunakan untuk referral.

### AF-14 — Source Baru Menggantikan Source Lama
Source lama ditandai expired/revoked/superseded; verification record dan terms terdahulu tetap dapat ditelusuri.

### AF-15 — PB-28 Meminta Batch Availability
PB-27 menerima beberapa canonical product ID, membatasi jumlah/pagination, dan mengembalikan availability per pair tanpa menggabungkan provider terms.

### AF-16 — PB-29 Meminta Availability Gate
PB-27 memeriksa status Available, freshness, active APERD, environment, dan status compliance gate yang disediakan PB-30. Referral code/URL tetap diselesaikan oleh PB-29.

### AF-17 — Evidence Valid tetapi Field Fee Tidak Lengkap
Status availability dapat dipublikasikan, sementara satu atau lebih terms tetap unknown/not provided. UI tidak menampilkan angka fee yang tidak memiliki bukti.

### AF-18 — Perlu Re-review karena Konflik Sumber
Field/terms yang bertentangan diberi `CONFLICT_REVIEW`; nilai disputed tidak dipublikasikan sampai reviewer menentukan precedence berbasis bukti.

## 8. Exception Flow

### EF-01 — Product ID Tidak Dikenal
Tolak request; jangan membuat mapping atau mengembalikan data produk lain.

### EF-02 — Product Tidak Published/Archived
Tolak publication atau sembunyikan public response sesuai status katalog.

### EF-03 — APERD ID Tidak Dikenal
Tolak mapping; minta master APERD dibuat/diperbaiki pada PB-30.

### EF-04 — APERD Tidak Aktif/Disuspend
Blokir publication/eligibility public sesuai policy; pertahankan histori mapping.

### EF-05 — Duplicate Product–APERD Pair
Unique constraint/idempotency mencegah mapping aktif ganda; sistem mengembalikan record existing atau conflict response.

### EF-06 — Evidence Tidak Ada
Mapping tidak dapat berubah menjadi Available; status tetap Pending Verification.

### EF-07 — Evidence Tidak Relevan dengan Product/APerD
Reviewer menolak source; sistem merekam rejection reason dan mempertahankan status non-Available.

### EF-08 — Source Expired/Revoked
Mapping/terms yang bergantung pada source dievaluasi ulang dan menjadi Outdated/Needs Update atau disembunyikan sesuai policy.

### EF-09 — Source Conflict
Jangan menggunakan last-write-wins; tahan field disputed dan buat review case.

### EF-10 — Refresh/Provider API Timeout
Jangan memperpanjang valid_until. Catat kegagalan dan gunakan status freshness yang sesuai.

### EF-11 — Terms Invalid
Nominal negatif, currency tidak dikenal, fee basis tidak valid, atau effective date tumpang tindih ditolak.

### EF-12 — Unauthorized Operator/Reviewer
Server menolak tindakan dan mengirim security/audit event sesuai PB-30.

### EF-13 — Segregation of Duties Violation
Jika creator tidak boleh menjadi approver untuk mapping yang sama, approval ditolak oleh RBAC/policy.

### EF-14 — DEMO/LIVE Mismatch
Request LIVE tidak boleh membaca data DEMO; tulis/seed harus menggunakan trusted environment context.

### EF-15 — Outdated Mapping Diminta PB-29
PB-27 mengembalikan eligibility false/reason code; PB-29 tidak boleh melanjutkan referral handoff.

### EF-16 — Regulatory/Commercial Gate Belum Terpenuhi
Fitur teknis tidak mengaktifkan kegiatan agregasi/referral komersial. Service mengembalikan restricted/unavailable capability sesuai policy PB-30.

### EF-17 — Source URL Tidak Aman
URL ditolak jika melanggar allowlist/protocol policy atau berpotensi SSRF/open redirect.

### EF-18 — Database/Transaction Failure
Seluruh perubahan mapping, terms version, verification record, dan outbox event disimpan secara atomik; rollback jika bagian wajib gagal.

## 9. Postconditions

### 9.1 Jika Read Sukses

- Response memuat availability per APERD untuk canonical product ID dan environment yang sesuai.
- Status, terms, source, dan timestamp tetap terpisah menurut data group.
- Tidak ada data DEMO pada response LIVE.
- Tidak ada provider atau terms yang diciptakan dari asumsi.

### 9.2 Jika Mapping Dibuat/Diperbarui

- Mapping memiliki canonical product/APERD reference dan status lifecycle yang valid.
- Source reference dan timestamp tersedia sesuai jenis informasi.
- Perubahan tercatat di verification history dan audit PB-30.
- Terms version baru immutable setelah publication.

### 9.3 Jika Proses Gagal

- Tidak ada publication/availability status yang berubah secara parsial.
- Riwayat lama tetap utuh.
- Error/correlation ID tersedia untuk penelusuran tanpa membocorkan credential.

## 10. Business Rules dan Decision Table

| Kondisi | Effective status | Boleh dianggap Available? | Catatan |
|---|---|---:|---|
| Evidence verified, reviewer approved, valid period aktif | `AVAILABLE` | Ya | Tampilkan sumber dan waktu verifikasi. |
| Evidence verified menyatakan tidak tersedia | `NOT_AVAILABLE` | Tidak | Bukan keadaan no-data. |
| Mapping belum memiliki evidence memadai | `PENDING_VERIFICATION` | Tidak | Jangan simpulkan Not Available. |
| `valid_until` lewat/freshness expired | `OUTDATED_NEEDS_UPDATE` | Tidak | Re-verification dibutuhkan. |
| Refresh gagal dan status lama masih dalam validity | Status lama tetap, dengan refresh warning | Hanya jika policy freshness masih valid | Tidak memperpanjang validity. |
| Terms tidak lengkap, availability valid | Availability tetap `AVAILABLE`; field terms unknown | Ya untuk availability | Jangan isi nilai terms yang tidak tersedia. |
| Source conflict untuk availability/terms | `PENDING_VERIFICATION` atau `OUTDATED_NEEDS_UPDATE` sesuai prior state/policy | Tidak untuk disputed state | Review required. |
| Record DEMO, request LIVE | Tidak dikembalikan | Tidak | Environment isolation. |
| APERD inactive/partner gate blocked | Eligibility diblokir | Tidak untuk handoff | Master partner/PB-30 mengendalikan status. |

## 11. Mermaid Flowchart

```mermaid
flowchart TD
    A([Start]) --> B[Request product availability]
    B --> C{Product valid and published?}
    C -- No --> X[Return not visible / invalid product]
    C -- Yes --> D[Resolve trusted environment and APERD mappings]
    D --> E[Load mapping, verification and terms versions]
    E --> F{Mapping exists?}
    F -- No --> G[Return empty / information unavailable]
    F -- Yes --> H[Evaluate source evidence and freshness]
    H --> I{Evidence verified and valid?}
    I -- No --> J[Return Pending or Outdated status]
    I -- Yes --> K{Source says product is available?}
    K -- Yes --> L[Effective status AVAILABLE]
    K -- No --> M{Source confirms not available?}
    M -- Yes --> N[Effective status NOT_AVAILABLE]
    M -- No --> J
    L --> O[Attach provider-specific terms and provenance]
    N --> O
    J --> O
    G --> P[Response to PB-25 / PB-28 / PB-29]
    O --> P
    P --> Q[Display status, source and timestamps]
    Q --> R([End])

    S([Admin refresh / new mapping]) --> T[Validate product, APERD, RBAC and environment]
    T --> U[Create or update draft mapping / source / terms]
    U --> V[Reviewer checks evidence and terms]
    V --> W{Approved?}
    W -- No --> Y[Keep pending/rejected and record reason]
    W -- Yes --> Z[Append verification record and publish version]
    Z --> AA[Re-evaluate freshness and notify consumers]
    Y --> AB([End admin flow])
    AA --> AB
```

## 12. Integrasi Antarf fitur

| Consumer/Owner | Contract |
|---|---|
| PB-24 | Memberi canonical `product_id`; PB-27 tidak mengubah master. |
| PB-30 | Memberi canonical `aperd_id`, RBAC, approval policy, audit, source governance, dan compliance gate. |
| PB-25 | Membaca availability/terms pada halaman detail; PB-25 tidak mengubah mapping. |
| PB-28 | Membaca list availability multi-APERD untuk comparison. |
| PB-29 | Memeriksa availability eligibility sebelum handoff; referral code/link tetap dikelola PB-29. |

## 13. Non-Functional and Data Integrity Rules

- Mapping unique pada kombinasi `product_id`, `aperd_id`, dan environment.
- Semua status write dilakukan server-side dengan permission PB-30.
- `AVAILABLE` memerlukan verified evidence dan validity check.
- Source/terms version dan verification history tidak di-overwrite setelah published.
- Query read harus mengevaluasi freshness pada server, bukan mengandalkan label client.
- Semua nilai finansial memakai tipe Decimal dan currency/basis eksplisit.
- Unknown tidak sama dengan zero; status tiap field harus eksplisit.
- DEMO/LIVE isolation diterapkan pada repository/query/service layer.
- External URL tidak boleh menjadi arbitrary server fetch target; gunakan allowlist dan safe resolver.
- Refresh/import harus idempotent dan tidak memperpanjang masa valid tanpa pemeriksaan sukses.
- Audit event harus mengandung actor, target, action, reason, timestamp, correlation ID tanpa secret.
- Failure pada write transaction tidak boleh menghasilkan state partial.
