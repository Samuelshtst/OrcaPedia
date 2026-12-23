# UF-28: User Flow — Multi-APERD Product Comparison

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-28 |
| ID Product Backlog | PB-28 |
| Nama fitur | Multi-APERD Product Comparison |
| Urutan prioritas | 29 dari 30 |
| Aktor utama | Visitor/Registered User |
| Aktor pendukung | PB-24 Catalogue, PB-25 Product Detail, PB-27 Availability & Terms Service, PB-29 Referral/Handoff, PB-30 APERD Master/RBAC/Audit, APERD/source provider |
| Trigger utama | Pengguna memilih “Bandingkan APERD” dari halaman detail suatu produk reksa dana |
| Output utama | Comparison view satu produk yang sama lintas-APERD beserta availability, terms, provenance, freshness, sort/filter state, dan handoff context |
| Dokumen terkait | US-28, DT-28, PRD §5.7–§5.8, §6.1–§6.2, §7.6–§7.7; BR-36–BR-48, BR-50, BR-54; DT-24, DT-25, DT-27, PB-29, PB-30 |

## 2. Tujuan dan Batas Proses

User Flow ini menjelaskan bagaimana pengguna meminta perbandingan beberapa APERD untuk satu produk reksa dana yang sama, sistem memvalidasi produk, mengambil mapping/terms published dari PB-27, membangun comparison view, memproses filter/sort netral, dan meneruskan pilihan pengguna ke PB-29 bila handoff memenuhi syarat.

PB-28 hanya read consumer atas PB-24, PB-27, dan PB-30. PB-28 tidak membuat/menyetujui availability mapping, tidak mengubah terms, tidak memiliki master APERD, tidak menyimpan comparison result secara persisten pada baseline, dan tidak memiliki referral code/deep link/consent/handoff engine. Semua itu tetap menjadi tanggung jawab PB-27, PB-30, atau PB-29 sesuai ownership masing-masing.

Comparison selalu menggunakan canonical `product_id` yang sama. Perbandingan FFS/kinerja/risiko lintas produk merupakan PB-23, bukan PB-28. Data APERD harus menunjukkan status availability aktual sesuai effective status PB-27; missing mapping atau service error tidak boleh dianggap sebagai `NOT_AVAILABLE`.

## 3. Aktor dan Tanggung Jawab

| Aktor/Komponen | Tanggung jawab |
|---|---|
| Visitor/Registered User | Memulai comparison, membaca perbedaan APERD, menerapkan filter/sort, dan memilih tujuan lanjut. |
| PB-25 Product Detail | Menyediakan entry point dan canonical product ID yang dipilih. |
| PB-24 Catalogue Service | Memvalidasi canonical product, nama, kategori, MI, status publikasi, dan environment. |
| PB-30 APERD Master Service | Menyediakan identitas APERD, visibility, dan status partner yang valid. |
| PB-27 Availability & Terms Service | Menyediakan published availability, provider-specific terms version, verification/source summary, freshness, dan eligibility context. |
| PB-28 Comparison Service | Menjalankan read orchestration, validasi comparability, membentuk DTO, filter/sort, dan menyajikan disclosure. |
| PB-29 Referral/Handoff Service | Memvalidasi referral/handoff, code/link/deep link, consent/data forwarding, dan conversion tracking sesuai kontrak. |
| PB-30 Governance/Audit | Menyediakan policy, RBAC/approval master, audit sink, dan analytics infrastructure bila disetujui. |
| APERD/source provider | Menjadi sumber bukti availability dan terms melalui mekanisme yang sah dan disepakati. |

## 4. Preconditions

1. Pengguna sedang berada pada halaman detail produk PB-25 atau entry point lain yang sah.
2. Canonical `product_id` tersedia dan berasal dari PB-24; product status harus published/visible.
3. Trusted environment/data mode sudah ditentukan server; client tidak boleh mengubah context LIVE/DEMO.
4. PB-30 menyediakan master APERD yang diperlukan beserta partner status/visibility.
5. PB-27 menyediakan read contract untuk list availability dan terms per product ID.
6. PB-27 memiliki status effective, verification history/source summary, terms version, freshness, dan field state yang dapat dibaca consumer.
7. Mapping/terms hanya boleh digunakan pada environment dan data mode yang sama.
8. PB-29 tersedia sebagai consumer untuk handoff jika pengguna memilih lanjut; bila tidak tersedia, comparison tetap dapat dibaca tetapi tindakan lanjut dinonaktifkan.
9. Source/terms fields yang ditampilkan telah disetujui untuk penggunaan dan publikasi sesuai hak akses/kontrak.
10. UI menyiapkan loading, empty, partial-data, stale, dan failure state.

## 5. Trigger

- Pengguna menekan tombol “Bandingkan APERD” pada halaman detail produk.
- Pengguna membuka kembali comparison dari route yang membawa canonical `product_id`.
- Pengguna mengganti filter status atau sort criterion.
- Pengguna memperluas sumber/ketentuan satu provider.
- Pengguna menekan “Lanjut ke APERD” untuk mengirim context ke PB-29.
- Sistem melakukan refresh comparison atau revalidation sesuai freshness/refresh policy owner.

## 6. Main Flow

### MF-01 — Pengguna Membuka Perbandingan APERD dari Detail Produk

1. Pengguna membuka detail satu produk reksa dana pada PB-25.
2. Sistem menampilkan tindakan “Bandingkan APERD” apabila comparison feature tersedia pada environment.
3. Pengguna memilih tindakan tersebut.
4. PB-25 meneruskan canonical `product_id` ke route/endpoint PB-28.
5. PB-28 membaca trusted environment/data mode dari server context.
6. PB-28 memvalidasi product ID melalui PB-24: produk harus ada, published/visible, dan environment cocok.
7. Jika valid, PB-28 menampilkan skeleton/loading state dan meminta batch comparison dataset ke PB-27 berdasarkan satu canonical product ID.
8. PB-27 mengembalikan mapping produk–APERD, effective status, terms version, verification/source summary, timestamps, freshness, dan referensi APERD.
9. PB-28 memvalidasi bahwa setiap record membawa product ID dan environment yang sama serta tidak ada duplicate current mapping untuk pasangan yang sama.
10. PB-28 memvalidasi APERD master/status melalui PB-30 atau data identitas APERD yang melekat pada read response PB-27.
11. PB-28 menyusun provider rows dan field comparison tanpa menghitung ulang availability atau mengubah nilai terms.
12. PB-28 membedakan availability state dari field terms state; missing minimum pembelian tidak mengubah status Available.
13. PB-28 mengirim comparison DTO ke UI.
14. UI menampilkan identity produk, daftar APERD, availability, minimum pembelian, biaya, metode pembayaran, sumber, tanggal data/verifikasi, freshness, dan disclosure.
15. Pengguna dapat meninjau perbedaan setiap APERD.
16. Flow selesai pada comparison view; tidak ada transaksi atau referral otomatis.

### MF-02 — Pengguna Memfilter dan Mengurutkan Provider

1. Pengguna berada pada comparison view yang telah berhasil dimuat.
2. UI menampilkan filter availability status yang memang tersedia pada dataset.
3. Pengguna memilih satu atau beberapa status untuk ditampilkan.
4. UI mengirim perubahan presentation state ke PB-28 atau memproses state lokal apabila dataset sudah lengkap.
5. PB-28 memfilter provider berdasarkan effective status yang diterima dari PB-27.
6. UI menampilkan provider rows yang memenuhi filter dan menjelaskan bila hasil kosong.
7. Pengguna memilih sort criterion, misalnya minimum pembelian ascending.
8. PB-28 memeriksa comparability metadata: field code, amount, currency, unit, basis, terms type, effective period, dan field state.
9. Jika nilai memenuhi comparability policy, eligible values diurutkan sesuai arah yang dipilih; unknown/non-comparable dipisahkan dan diberi label.
10. Jika metadata tidak memenuhi policy, sort ditolak/dinonaktifkan dan penjelasan ditampilkan.
11. UI memperbarui tampilan dengan kriteria sort aktif.
12. Flow selesai tanpa menulis data ke PB-27.

### MF-03 — Pengguna Membaca Detail Minimum Pembelian dan Biaya

1. Pengguna membuka detail terms pada satu provider row.
2. PB-28 membaca current published terms version yang telah disediakan PB-27.
3. PB-28 memeriksa field state setiap term.
4. Sistem menampilkan minimum pembelian dengan tipe, nominal, currency, effective period, dan source.
5. Sistem menampilkan setiap fee sebagai komponen terpisah dengan type, basis, unit, currency, nilai, dan catatan yang tersedia.
6. Sistem menampilkan metode pembayaran APERD sebagai daftar provider-specific.
7. Bila field tidak disediakan, sistem menampilkan `NOT_PROVIDED` atau status yang relevan; tidak mengganti dengan nol.
8. Bila fee tidak comparable dengan provider lain, UI menjelaskan perbedaan basis dan tidak membuat total biaya sintetis.
9. Pengguna dapat membuka source reference yang aman/diizinkan.
10. Pengguna kembali ke comparison matrix dengan filter/sort state tetap dipertahankan selama halaman aktif.

### MF-04 — Pengguna Memilih APERD untuk Melanjutkan

1. Pengguna memilih salah satu provider row.
2. UI meminta PB-27/PB-29 eligibility context untuk kombinasi product ID, APERD ID, mapping reference, dan environment.
3. PB-28 memeriksa hasil eligibility, effective availability, partner status, serta compliance/referral gate yang disediakan.
4. Jika tidak eligible, tombol lanjut dinonaktifkan dan reason code dijelaskan.
5. Jika eligible, UI menampilkan tindakan “Lanjut ke APERD”.
6. Pengguna menekan tindakan tersebut.
7. PB-28 mengirim canonical product ID, APERD ID, availability mapping ID, terms version ID, dan correlation context ke PB-29.
8. PB-29 memproses referral/handoff, termasuk code/link, consent/data forwarding, disclosure, serta tracking bila didukung.
9. PB-28 tidak membuat referral code atau deep link dan tidak mengirim data personal di luar kontrak PB-29.
10. Pengguna mengikuti hasil PB-29 menuju situs/aplikasi APERD.
11. Registrasi, KYC, rekening, pembayaran investasi, dan transaksi berlangsung di APERD.
12. Flow PB-28 berakhir setelah context diteruskan ke PB-29; outcome referral dimiliki PB-29.

### MF-05 — Pengguna Membuka Perbandingan dengan Data DEMO

1. Pengguna membuka comparison pada environment DEMO yang sah.
2. PB-28 menerima trusted environment/data mode `DEMO` dari server.
3. PB-28 meminta data demo dari PB-27 dengan product ID yang sesuai.
4. PB-27 mengembalikan demo mapping/terms yang terisolasi dari LIVE.
5. PB-28 memvalidasi seluruh rows dan terms memiliki data mode DEMO.
6. UI menampilkan label “SIMULASI/DEMO” secara jelas pada halaman dan data yang ditampilkan.
7. Handoff production tidak ditampilkan atau dinonaktifkan kecuali PB-29 secara eksplisit menyediakan sandbox handoff yang disetujui.
8. Pengguna membaca perbandingan simulasi.
9. Flow selesai tanpa membuat pengguna percaya bahwa APERD benar-benar menyediakan produk tersebut.

## 7. Alternative Flow

### AF-01 — Comparison Dibuka dari Route Langsung
1. Pengguna membuka URL comparison yang memuat product ID.
2. PB-28 melakukan validasi produk, environment, dan akses sesuai policy.
3. Jika valid, proses berlanjut ke MF-01 langkah 7; jika tidak, tampilkan state yang sesuai.

### AF-02 — Hanya Satu APERD Memiliki Mapping
1. PB-27 mengembalikan satu provider mapping yang valid.
2. PB-28 menampilkan satu provider row.
3. UI menjelaskan belum ada provider lain yang memiliki mapping untuk dibandingkan.

### AF-03 — Beberapa APERD Memiliki Status Berbeda
1. PB-27 mengembalikan Available, Not Available, Pending, atau Outdated.
2. PB-28 mempertahankan masing-masing status dan UI menyediakan filter status.

### AF-04 — Mapping Belum Ada untuk Satu APERD
1. APERD tidak memiliki mapping record untuk produk tersebut.
2. PB-28 tidak membuat mapping.
3. Jika master APERD ditampilkan sebagai konteks, statusnya “Belum ada data pemetaan”, bukan Not Available.

### AF-05 — Availability Available tetapi Terms Tidak Lengkap
1. Mapping Available memiliki terms yang sebagian NOT_PROVIDED.
2. PB-28 mempertahankan status Available.
3. Field terms yang kosong ditampilkan sebagai tidak disediakan.

### AF-06 — Minimum Pembelian Hanya Ada pada Sebagian Provider
1. Sebagian terms memiliki minimum amount; provider lain tidak.
2. PB-28 menampilkan nilai yang ada dan status unknown pada yang lain.
3. Sorting hanya mengurutkan nilai comparable dan memisahkan unknown.

### AF-07 — Fee Memiliki Unit/Basis Berbeda
1. Provider menyajikan nominal tetap, persentase, atau basis fee yang berbeda.
2. PB-28 menampilkan komponennya secara terpisah.
3. Sistem menonaktifkan sort lintas basis yang tidak comparable.

### AF-08 — Fee Tidak Dikenakan Secara Eksplisit
1. Sumber secara eksplisit menyatakan biaya nol atau tidak dikenakan.
2. PB-28 hanya menampilkan nilai nol bila source state menyatakan nol secara eksplisit.
3. NOT_PROVIDED tidak diubah menjadi nol.

### AF-09 — Pengguna Mengubah Sort
1. Pengguna memilih sort criterion yang eligible.
2. PB-28 mengurutkan eligible values dan mempertahankan unknown/non-comparable terpisah.
3. UI menampilkan sort criterion dan direction.

### AF-10 — Pengguna Mengubah Filter Status
1. Pengguna memilih Available saja atau status lain.
2. PB-28 hanya mengubah tampilan rows yang cocok.
3. Source dan database PB-27 tidak berubah.

### AF-11 — Pengguna Membuka Bukti Sumber
1. Pengguna memilih sumber terms/availability.
2. PB-28 meminta/menampilkan safe source reference dari PB-27.
3. Hanya URL/reference yang diizinkan dipublikasikan yang dibuka.

### AF-12 — Terms Memiliki Tanggal Efektif Berbeda
1. Setiap provider memiliki `valid_from`/`valid_until` berbeda.
2. PB-28 menampilkan periode provider masing-masing.
3. Sistem tidak menyimpulkan ketentuan berlaku serentak.

### AF-13 — Provider Tidak Memiliki Metode Pembayaran Terdaftar
1. Terms tidak memuat payment methods.
2. PB-28 menampilkan “Informasi tidak tersedia” dan bukan “Tidak menerima pembayaran”.

### AF-14 — Product Page Memiliki Data Terbaru
1. Pengguna kembali ke detail produk lalu membuka comparison lagi.
2. PB-28 meminta current data dari PB-27 atau melakukan revalidation sesuai cache policy.
3. Response versi baru menggantikan presentation state lama.

### AF-15 — Handoff Sandbox pada DEMO
1. PB-29 mengizinkan sandbox handoff secara eksplisit.
2. PB-28 meneruskan context DEMO ke PB-29.
3. UI tetap menampilkan bahwa proses adalah simulasi dan tidak boleh diarahkan ke transaksi LIVE.

### AF-16 — Visitor Tidak Login
1. Visitor membuka comparison dari halaman publik.
2. PB-28 menerapkan public visibility policy yang telah disetujui.
3. Jika perbandingan publik diizinkan, data yang boleh publik ditampilkan; jika perlu autentikasi, arahkan ke login tanpa membocorkan data terbatas.

### AF-17 — Provider Row Tidak Lagi Aktif saat Refresh
1. Mapping awalnya tampil, lalu partner/mapping berubah menjadi inactive/blocked.
2. PB-28 melakukan revalidation.
3. Provider row diperbarui dan handoff dinonaktifkan.

### AF-18 — Pengguna Menghapus Filter
1. Pengguna memilih reset filter/sort.
2. PB-28 mengembalikan default neutral stable order.
3. Data sumber tidak berubah.

## 8. Exception Flow

### EF-01 — Product ID Tidak Valid
1. Product service tidak menemukan canonical ID.
2. PB-28 menghentikan comparison.
3. UI menampilkan not found tanpa menampilkan provider rows.

### EF-02 — Product Archived/Inactive
1. PB-24 menyatakan produk tidak visible.
2. PB-28 menghentikan proses.
3. UI menampilkan produk tidak tersedia.

### EF-03 — PB-24 Service Timeout
1. Validasi identity tidak dapat diselesaikan.
2. PB-28 tidak mengandalkan product name dari browser sebagai pengganti validasi.
3. Tampilkan error dan opsi retry.

### EF-04 — PB-27 Service Timeout/Unavailable
1. Request comparison gagal.
2. PB-28 tidak menyatakan semua APERD Not Available.
3. Tampilkan service unavailable; cache hanya boleh dipakai jika freshness policy owner masih valid.

### EF-05 — PB-30 APERD Master Unavailable
1. Status partner tidak dapat divalidasi.
2. Provider tidak ditampilkan sebagai pilihan handoff active.
3. Comparison dapat menampilkan error/limited state sesuai data yang aman, dengan disclosure.

### EF-06 — Product ID Mismatch pada Response
1. PB-27 mengembalikan mapping dengan product ID berbeda.
2. PB-28 menolak row tersebut dan mencatat data integrity error.
3. Tidak ada provider cross-product yang masuk comparison.

### EF-07 — Duplicate Current Mapping
1. Lebih dari satu current mapping ditemukan untuk pasangan product–APERD–environment.
2. PB-28 tidak membuat provider row duplikat.
3. Tandai conflict dan minta perbaikan data oleh owner PB-27.

### EF-08 — Duplicate APERD Identity
1. Dua record memiliki aperd ID sama namun atribut master tidak konsisten.
2. PB-28 menolak penggabungan otomatis.
3. Tampilkan controlled error untuk data owner.

### EF-09 — DEMO/LIVE Environment Mismatch
1. Request LIVE menerima record DEMO atau sebaliknya.
2. PB-28 menolak data mismatch.
3. Catat data integrity/security event melalui platform/PB-30.

### EF-10 — Source Revoked/Expired
1. Source PB-27 tidak lagi sah atau sudah revoked.
2. PB-28 menggunakan effective status/freshness terbaru dari PB-27.
3. Jangan menyajikan data lama sebagai current verified.

### EF-11 — Terms Currency Tidak Konsisten
1. Nilai minimum/fee memiliki currency berbeda atau tidak diketahui.
2. PB-28 menampilkan masing-masing currency/state.
3. Tidak melakukan konversi/aggregation otomatis.

### EF-12 — Fee Basis Tidak Diketahui
1. Fee amount muncul tanpa basis/unit yang diperlukan.
2. PB-28 tidak mengurutkan atau menjumlahkan fee tersebut.
3. Nilai ditandai incomplete/non-comparable.

### EF-13 — Terms Conflict
1. PB-27 memberi status `CONFLICT_REVIEW` atau conflict source.
2. PB-28 tidak memilih salah satu nilai secara otomatis.
3. Tampilkan conflict/information unavailable sesuai disclosure policy.

### EF-14 — Partial Provider Failure
1. Sebagian provider gagal memuat detail terms.
2. PB-28 tetap menampilkan provider/field lain yang valid.
3. Provider/field gagal diberi error state, bukan Not Available atau nol.

### EF-15 — Handoff Eligibility Denied
1. PB-29/PB-27 menolak provider karena inactive, outdated, compliance gate, atau partner agreement.
2. PB-28 membatalkan navigasi dan menampilkan reason yang aman.
3. Comparison yang lain tetap dapat dibaca.

### EF-16 — PB-29 Unavailable
1. Pengguna menekan lanjut tetapi PB-29 tidak tersedia.
2. PB-28 tidak membangun URL/link sendiri.
3. Tampilkan handoff temporarily unavailable; comparison tetap aktif.

### EF-17 — Source URL Tidak Aman/Tidak Diizinkan
1. Reference merupakan URL tidak valid, tidak aman, atau tidak boleh dibuka publik.
2. PB-28 tidak membukanya dan tidak mengirim object key/secret ke client.
3. Tampilkan label sumber tanpa link atau unavailable sesuai policy.

### EF-18 — Client Mengirim Parameter Sort/Filter Tidak Sah
1. Client mengirim field sort/status yang tidak dikenal atau tidak diizinkan.
2. PB-28 memvalidasi allow-list.
3. Tolak parameter atau fallback ke default neutral order; tidak ada query arbitrary.

## 9. Decision Table — Effective Comparison Eligibility

| Kondisi | Provider row | Boleh sort numeric | Boleh lanjut PB-29 |
|---|---|---|---|
| `AVAILABLE`, partner active, evidence current | Tampilkan Available | Ya, hanya field comparable | Hanya jika PB-29 eligibility juga true |
| `NOT_AVAILABLE` | Tampilkan status Not Available sesuai UI policy | Terms historis tidak dianggap current; sesuai status field | Tidak |
| `PENDING_VERIFICATION` | Tampilkan Pending | Tidak untuk field unverified | Tidak |
| `OUTDATED_NEEDS_UPDATE` | Tampilkan Outdated atau sembunyikan sesuai approved policy, tidak sebagai current Available | Tidak untuk field stale | Tidak |
| Mapping absent | Tidak membuat provider row fiktif; boleh tampil “belum ada mapping” pada konteks yang eksplisit | Tidak | Tidak |
| Terms `NOT_PROVIDED` tetapi availability Available | Tampilkan status Available dan field unknown | Nilai field tersebut tidak ikut sorting | Handoff dapat lanjut jika eligibility tersedia |
| Terms `CONFLICT_REVIEW` | Tampilkan warning/conflict | Tidak | Hanya bila conflict tidak mempengaruhi eligibility dan PB-29 menyatakan eligible; baseline aman adalah block saat conflict kritis |
| Partner inactive/blocked | Tampilkan limited/inactive state sesuai policy | Tidak untuk tujuan pilihan aktif | Tidak |
| DEMO | Tampilkan label Simulasi | Hanya dalam DEMO dengan basis comparable | Hanya sandbox bila PB-29 mengizinkan eksplisit |
| Service error | Error/partial state | Tidak untuk field gagal | Tidak sampai eligibility tervalidasi |

## 10. Postconditions

### 10.1 Success
- Comparison view menampilkan satu canonical product dan provider rows yang berasal dari PB-27/PB-30.
- Effective availability, terms field states, source metadata, timestamp, freshness, currency, basis, dan environment dipertahankan.
- Filter/sort hanya memengaruhi UI/presentation state.
- Jika pengguna melanjutkan, PB-29 menerima context reference sesuai kontrak.
- Tidak ada master product/APerD/availability/terms yang dibuat atau diubah oleh PB-28.
- Tidak ada data personal, transaksi, referral code, atau comparison history baru yang disimpan PB-28 pada baseline.

### 10.2 Failed/Partial
- Tidak ada fabricated availability/terms.
- Field/provider yang gagal diberi error state dan tidak menjadi Not Available secara otomatis.
- Environment mismatch atau product ID mismatch ditolak dan dicatat.
- Handoff tidak dilakukan bila eligibility belum valid.
- Source owner PB-27 tetap tidak berubah.

## 11. Business Rules

- BR-36: Setiap data yang tampil harus mempunyai sumber dan tanggal/waktu pembaruan.
- BR-37: Data DEMO/mock harus diberi label simulasi dan tidak disajikan sebagai aktual.
- BR-38: Availability dipetakan per APERD; tidak ada asumsi seluruh APERD menyediakan seluruh produk.
- BR-39: Available hanya jika diverifikasi berdasarkan sumber yang dapat dipertanggungjawabkan.
- BR-41: Comparison harus memakai metodologi transparan dan tidak memihak.
- BR-42: Komisi/sponsorship/insentif komersial tidak boleh menjadi faktor tersembunyi dalam ordering/comparison.
- BR-44–BR-48: Referral, consent, handoff, dan conversion tracking tetap milik PB-29 dan hanya dilakukan bila mekanisme/kontrak mendukung.
- BR-54: Aktivitas agregasi/referral komersial tunduk pada regulatory gate yang berlaku.

## 12. Integrasi Antar-Product Backlog

| PB | Integrasi | Kontrak/Tanggung jawab |
|---|---|---|
| PB-24 | Product Catalogue | `product_id`, nama/kategori/MI, publication status, environment; read-only canonical identity. |
| PB-25 | Product Detail | Entry point; product ID yang dibawa ke comparison harus sama dengan product detail. |
| PB-27 | Availability & Terms | Batch list mapping, effective status, current terms, verification/source, timestamps, freshness, eligibility reference; PB-28 read-only. |
| PB-29 | Referral/Handoff | Menerima product ID, APERD ID, mapping/terms reference, correlation context; mengelola eligibility lanjutan, referral, consent, deep link dan tracking. |
| PB-30 | APERD Master/Governance | Partner identity/status, source policy, public visibility, audit/analytics services. |

## 13. Mermaid Flowchart

```mermaid
flowchart TD
    A([Mulai: pengguna membuka detail produk]) --> B[Klik Bandingkan APERD]
    B --> C[PB-28 menerima canonical product_id]
    C --> D[Validasi produk dan environment melalui PB-24]
    D --> E{Produk published dan valid?}
    E -- Tidak --> F[Tampilkan produk tidak tersedia]
    F --> Z([Selesai])
    E -- Ya --> G[Request batch availability dan terms ke PB-27]
    G --> H[Validasi product_id, aperd_id, environment, duplicate mapping]
    H --> I{Response dan mapping valid?}
    I -- Tidak --> J[Tampilkan error/partial state tanpa klaim availability]
    J --> Z
    I -- Ya --> K[Validasi identitas/status APERD melalui PB-30]
    K --> L[Susun provider rows dan field terms]
    L --> M[Evaluasi status efektif, freshness, source, unit, basis, currency]
    M --> N[Tampilkan comparison side-by-side]
    N --> O{Pengguna memilih filter/sort?}
    O -- Ya --> P[Validasi comparability lalu ubah presentation state]
    P --> N
    O -- Tidak --> Q{Pengguna memilih lanjut ke APERD?}
    Q -- Tidak --> Z
    Q -- Ya --> R[Periksa eligibility context PB-27/PB-29]
    R --> S{Handoff eligible?}
    S -- Tidak --> T[Tampilkan reason dan non-eligible state]
    T --> Z
    S -- Ya --> U[Kirim product, APERD, mapping dan terms reference ke PB-29]
    U --> V[PB-29 mengelola referral, consent dan handoff]
    V --> W[Pengguna diarahkan ke APERD]
    W --> Z
```
