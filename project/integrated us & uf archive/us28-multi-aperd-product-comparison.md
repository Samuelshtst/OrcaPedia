# US-28: User Story — Multi-APERD Product Comparison

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-28 |
| ID Product Backlog | PB-28 |
| Nama fitur | Multi-APERD Product Comparison |
| Urutan prioritas | 29 dari 30 |
| Prioritas | Must |
| Fase rekomendasi | Phase 3 — agregasi komersial dan perbandingan lintas-APERD setelah kesiapan data, kerja sama, dan persyaratan yang berlaku terpenuhi; DEMO terisolasi dapat digunakan untuk demonstrasi |
| Kelompok | Mutual Fund Aggregation & Referral |
| Aktor utama | Visitor/Registered User yang membuka detail suatu produk reksa dana |
| Aktor pendukung | PB-24 Product Catalogue, PB-25 Product Detail, PB-27 Product & APERD Availability Mapping, PB-29 Referral/Handoff, PB-30 Admin/RBAC/Audit dan sumber data APERD yang disetujui |
| Keputusan database | Perlu — menggunakan data persisten PB-24, PB-27, dan PB-30 secara read-only; tidak menambah tabel khusus PB-28 pada baseline |
| Entitas yang digunakan kembali | `mutual_fund_products` (PB-24), APERD master (PB-30), `product_aperd_availability`, `product_aperd_terms_versions`, `product_aperd_verification_records`, `product_aperd_source_refs` (PB-27) |
| Referensi | PRD §5.7–§5.8, §6.1–§6.2, §7.6–§7.7, §8.3–§8.7; BR-36–BR-48, BR-50, BR-54; Master Product Backlog PB-28; US/UF/DT PB-27; PB-24, PB-25, PB-29, PB-30 |

## 2. User Story Utama

**Sebagai pengguna, saya ingin membandingkan ketersediaan satu produk reksa dana yang sama pada beberapa APERD berdasarkan status ketersediaan, minimum pembelian, biaya transaksi, metode pembayaran, dan informasi layanan relevan lainnya, agar saya dapat memahami perbedaan ketentuan antar-APERD secara transparan sebelum menentukan platform tujuan.**

Satu PB direpresentasikan oleh satu User Story utama. Variasi jumlah APERD, status verifikasi, perbedaan kelengkapan terms, komparabilitas biaya, sumber/tanggal data, dan navigasi menuju handoff dijabarkan melalui Acceptance Criteria pada User Story ini.

## 3. Deskripsi Fitur

PB-28 menyediakan tampilan perbandingan informasi layanan beberapa APERD untuk **satu produk reksa dana dengan canonical `product_id` yang sama**. Fitur mengambil identitas produk dari PB-24 dan published availability serta provider-specific terms dari PB-27, kemudian menyusun informasi tersebut dalam format side-by-side agar pengguna dapat melihat perbedaan setiap APERD.

PB-28 merupakan comparison presentation/read orchestration layer. PB-28 tidak membuat ulang master produk atau master APERD, tidak memverifikasi availability sendiri, dan tidak mengubah data sumber. Status availability, minimum pembelian, fee, metode pembayaran, source evidence, validity, serta timestamps tetap dimiliki PB-27. PB-28 hanya menggunakan data yang dikembalikan melalui read contract PB-27 dan menampilkan data provenance serta freshness secara tepat.

Perbandingan difokuskan pada **saluran/layanan APERD untuk produk yang sama**, bukan pada perbandingan karakteristik investasi dari beberapa produk. Perbandingan FFS dan indikator kinerja/risiko antarproduk merupakan ruang lingkup PB-23; informasi umum suatu produk berada di PB-25.

PB-28 tidak membuat skor total, pemenang, rekomendasi APERD, atau urutan komersial otomatis. Pengguna dapat memilih pengurutan atau penyaringan berdasarkan kriteria faktual yang tersedia, dengan penjelasan metodologi dan batas komparabilitas. Komisi, referral fee, sponsorship, atau kepentingan komersial tidak boleh menjadi faktor tersembunyi dalam urutan atau tampilan.

Jika pengguna memilih melanjutkan ke APERD, PB-28 meneruskan konteks pilihan secara terbatas ke PB-29. PB-29 tetap bertanggung jawab atas referral code/URL/deep link, eligibility/compliance gate, informasi dan persetujuan penerusan data bila diperlukan, handoff, serta conversion tracking apabila didukung kontrak dan integrasi. Registrasi, KYC, pembukaan rekening investasi, pembayaran pembelian reksa dana, dan transaksi tetap dilakukan di APERD.

## 4. Tujuan Fitur

1. Memungkinkan pengguna membandingkan beberapa APERD yang memiliki mapping untuk canonical product yang sama.
2. Menampilkan status ketersediaan berdasarkan hasil verifikasi PB-27 tanpa membuat klaim availability yang tidak didukung bukti.
3. Menyajikan minimum pembelian, biaya, metode pembayaran, serta ketentuan lain secara provider-specific.
4. Menyediakan perbandingan side-by-side dengan satuan, basis perhitungan, currency, effective period, dan status kelengkapan yang jelas.
5. Membantu pengguna mengenali perbedaan data yang tersedia, tidak disediakan, belum terverifikasi, kedaluwarsa, atau tidak dapat dibandingkan langsung.
6. Menjaga metodologi perbandingan transparan, netral, dan tidak dipengaruhi insentif komersial tersembunyi.
7. Mempertahankan sumber dan timestamps PB-27 agar pengguna dapat menilai konteks serta kebaruan informasi.
8. Menyediakan transisi yang konsisten menuju PB-29 tanpa mengambil alih referral maupun transaksi APERD.
9. Menjaga pemisahan data DEMO dan LIVE serta memberikan label simulasi untuk data demo.

## 5. Ruang Lingkup Fitur

### 5.1 Termasuk (In Scope)

- Menerima canonical `product_id` dari PB-24/PB-25 dan memvalidasi bahwa produk masih published/visible pada environment yang diminta.
- Mengambil daftar APERD dan mapping availability produk tersebut melalui PB-27.
- Menampilkan hanya APERD yang berasal dari master PB-30 dan mapping resmi PB-27; tidak membuat daftar APERD berdasarkan asumsi atau scraping yang tidak disetujui.
- Menampilkan status `AVAILABLE`, `NOT_AVAILABLE`, `PENDING_VERIFICATION`, dan `OUTDATED_NEEDS_UPDATE` sesuai status efektif PB-27.
- Menampilkan minimum pembelian awal/berikutnya, fee/biaya, metode pembayaran di APERD, serta terms lain hanya jika disediakan oleh PB-27.
- Menampilkan nilai, currency, satuan, basis, kondisi, dan periode berlaku agar pengguna dapat memahami maksud masing-masing terms.
- Memisahkan status availability dari kelengkapan data terms; produk dapat Available meskipun satu atau lebih informasi fee/minimum pembelian belum disediakan.
- Menandai data `NOT_PROVIDED`, `NOT_APPLICABLE`, `PENDING_VERIFICATION`, `CONFLICT_REVIEW`, `OUTDATED`, dan data unavailable/service error secara berbeda sesuai kontrak PB-27.
- Menampilkan sumber, `data_as_of`, `retrieved_at`, `verified_at`, `valid_until`, freshness status, dan label DEMO pada data group/field yang relevan.
- Menyediakan tabel/perbandingan side-by-side dengan urutan kolom yang konsisten dan identitas APERD yang jelas.
- Menyediakan filter status availability sesuai pilihan pengguna.
- Menyediakan sort berdasarkan field numerik yang benar-benar comparable, misalnya minimum pembelian atau komponen fee dengan basis/unit yang sama; pengguna harus dapat mengetahui kriteria sort aktif.
- Mempertahankan pilihan sort/filter saat pengguna memperluas atau meninjau detail sumber dalam sesi halaman yang sama, sepanjang tidak mengubah data sumber.
- Memberikan penjelasan ketika suatu field tidak dapat dibandingkan langsung karena basis, satuan, currency, jenis biaya, atau periode yang berbeda.
- Menampilkan disclaimer bahwa perbandingan bersifat informasional dan tidak menjadi rekomendasi investasi atau jaminan ketersediaan real-time.
- Menyediakan tombol/tindakan menuju PB-29 hanya jika APERD/availability memenuhi eligibility contract yang dikembalikan PB-27/PB-29.
- Menggunakan desain responsif untuk desktop dan perangkat mobile.
- Mengisolasi environment/data mode DEMO dan LIVE; semua contoh DEMO diberi label simulasi.
- Menyediakan empty state, loading state, partial-data state, dan error state.

### 5.2 Tidak Termasuk (Out of Scope)

- Membandingkan return, NAB historis, risiko investasi, komposisi portofolio, atau FFS beberapa produk; itu merupakan PB-23.
- Menampilkan ulang detail lengkap produk; pemilik halaman detail produk adalah PB-25.
- Membuat atau mengubah master produk/MI; pemiliknya PB-24.
- Membuat atau mengubah master APERD, legal status, partner approval, dan RBAC; pemiliknya PB-30.
- Membuat, memverifikasi, menyetujui, atau mengubah availability mapping maupun provider-specific terms; pemiliknya PB-27.
- Menetapkan status Available hanya berdasarkan nama APERD, listing katalog, atau asumsi.
- Membuat overall score, rekomendasi APERD terbaik, badge pemenang, atau ranking default berbasis fee/komisi.
- Memilih atau mengutamakan APERD karena referral fee, sponsorship, paid placement, atau kepentingan komersial tersembunyi.
- Menormalisasi fee yang berbeda basis (mis. persentase dari nilai transaksi dibanding nominal tetap) menjadi satu angka total tanpa metodologi yang disetujui dan penjelasan yang memadai.
- Mengestimasi minimum pembelian, fee, metode pembayaran, atau field yang tidak disediakan.
- Mengubah nilai `NULL`/unknown menjadi nol.
- Menyimpan data KYC/SID, rekening investasi, portofolio investor, order pembelian reksa dana, settlement, atau pembayaran investasi.
- Menghasilkan referral code, referral URL, deep link, consent record, atau conversion tracking; pemiliknya PB-29.
- Mengarahkan pengguna langsung ke transaksi investasi tanpa melalui proses PB-29 dan APERD.
- Mengklaim seluruh APERD terintegrasi/API-connected apabila integrasi tersebut tidak ada.
- Menyediakan saved comparison/history lintas sesi sebagai baseline; kebutuhan tersebut belum ditetapkan dalam PRD/Master PB.

## 6. Data Input dan Output

### 6.1 Data Input

| Data | Source of truth | Perlakuan PB-28 |
|---|---|---|
| Canonical `product_id`, nama, kategori, MI | PB-24 `mutual_fund_products` | Read-only; memastikan seluruh kolom perbandingan untuk satu produk menggunakan ID yang sama. |
| Master `aperd_id`, nama, partner status | Master APERD PB-30 | Read-only; hanya APERD yang valid/visible untuk konteks terkait. |
| Availability status per pasangan produk–APERD | PB-27 `product_aperd_availability` | Read-only; gunakan effective status dan verification state, bukan status mentah yang sudah expired. |
| Minimum pembelian, biaya, metode pembayaran, terms | PB-27 `product_aperd_terms_versions` | Read-only; mempertahankan unit, currency, basis, field state, effective period, serta sumber. |
| Verification/evidence summary | PB-27 `product_aperd_verification_records` dan `product_aperd_source_refs` | Read-only; menampilkan referensi yang memang boleh diungkap ke pengguna. |
| Freshness/validity | PB-27 | Gunakan status dan timestamp dari masing-masing data group; tidak menghitung ulang TTL yang berbeda. |
| Environment/data mode | Trusted server/runtime context | Tidak boleh dipercaya dari parameter bebas browser; wajib memisahkan DEMO/LIVE. |
| Handoff eligibility | PB-27 eligibility contract dan PB-29 policy/contract | Hanya untuk menampilkan/mengaktifkan tombol lanjut; PB-28 tidak membuat referral sendiri. |

### 6.2 Data Output

- Header produk yang dibandingkan, dengan canonical product ID dan identitas produk dari PB-24.
- Satu baris/kolom per APERD yang memiliki mapping untuk produk yang sama.
- Effective availability status untuk setiap pasangan produk–APERD.
- Nilai minimum pembelian awal/berikutnya, fee, metode pembayaran, dan terms yang tersedia.
- Field status untuk membedakan angka aktual, tidak disediakan, tidak berlaku, belum diverifikasi, konflik, outdated, atau kegagalan pengambilan.
- Source summary dan timestamps per group/field.
- Indikasi data DEMO atau LIVE.
- Sort/filter state yang sedang aktif.
- `aperd_id`, `availability_mapping_id`, `terms_version_id`, dan product reference untuk konteks navigasi ke PB-29; tidak termasuk referral code/deep link.
- Disclosure, caveat, dan reason code jika comparison dibatasi oleh kelengkapan atau kualitas data.

## 7. Business Rules Khusus PB-28

1. Satu comparison request hanya memuat satu canonical `product_id`. APERD dibandingkan dalam konteks produk yang sama.
2. Semua APERD harus berasal dari master canonical PB-30 dan relasi produk–APERD PB-27.
3. Tidak boleh mengasumsikan APERD menyediakan suatu produk hanya karena APERD terdaftar atau produk muncul di katalog.
4. Effective status harus berasal dari PB-27. `AVAILABLE` hanya sah bila evidence/verification/validity PB-27 masih memenuhi ketentuan.
5. `NOT_AVAILABLE`, `PENDING_VERIFICATION`, dan `OUTDATED_NEEDS_UPDATE` harus ditampilkan berbeda; unknown atau mapping yang tidak ada tidak boleh diam-diam diubah menjadi `NOT_AVAILABLE`.
6. Ketersediaan produk dan kelengkapan terms merupakan dua status terpisah. `AVAILABLE` tidak berarti seluruh field minimum pembelian/fee tersedia.
7. Nilai numerik hanya dibandingkan langsung bila makna, jenis biaya, unit, currency, basis, dan periode berlaku kompatibel.
8. Unknown/`NOT_PROVIDED` berbeda dengan nilai numerik nol; jangan melakukan substitusi `NULL -> 0`.
9. Jika field tidak comparable, sistem harus menampilkan perbedaan basis atau status tidak dapat dibandingkan, bukan mengurutkan secara menyesatkan.
10. Sort hanya diterapkan pada field yang dipilih pengguna dan eligible untuk comparison; default order mengikuti urutan netral yang stabil (mis. nama APERD alfabetis) dan bukan ranking rekomendasi.
11. Pengurutan/penyaringan tidak boleh menggunakan komisi, referral fee, paid placement, sponsorship, atau insentif mitra sebagai faktor tersembunyi.
12. Konten sponsor, jika suatu saat ditampilkan dalam halaman ini, harus diberi label dan tidak digabungkan dengan hasil perbandingan organik; bukan bagian dari baseline comparison logic.
13. Sumber dan timestamps PB-27 harus tetap ditampilkan atau dapat dibuka untuk setiap data group; satu timestamp global tidak boleh menggantikan timestamp yang berbeda.
14. Data DEMO tidak boleh muncul pada LIVE request; data DEMO harus diberi label simulasi.
15. Perbedaan data, missing response, atau kegagalan satu APERD tidak boleh menyebabkan nilai APERD lain tertimpa atau dianggap sama.
16. Cache, bila kelak dipakai, hanya derived/read-through cache dan tidak menjadi source of truth; harus mengikuti invalidation/freshness contract PB-27.
17. Handoff harus melalui PB-29. PB-28 hanya menyediakan context APERD dan mapping/terms yang dipilih.
18. PB-28 tidak melakukan KYC, pembukaan rekening, transaksi investasi, penerimaan dana, atau pembayaran unit penyertaan.
19. Perbandingan informasional tidak merupakan rekomendasi investasi personal atau penilaian resmi kesesuaian investor.
20. Kinerja masa lalu bukan jaminan kinerja masa depan; PB-28 tidak menampilkan kinerja produk sebagai kriteria service comparison.

## 8. Kriteria Penerimaan (Acceptance Criteria)

### A. Entry Point dan Identitas Produk

#### AC-01 — Akses Perbandingan dari Detail Produk
**Given** pengguna berada pada halaman detail produk yang published di PB-25, **When** pengguna memilih tindakan “Bandingkan APERD”, **Then** sistem membuka PB-28 dengan canonical `product_id` produk tersebut.

#### AC-02 — Satu Produk yang Sama
**Given** comparison request diterima, **When** sistem memuat provider list, **Then** seluruh data APERD harus terikat pada `product_id` yang sama dan mismatch ditolak.

#### AC-03 — Produk Tidak Valid atau Tidak Published
**Given** product ID tidak ditemukan, archived, inactive, atau tidak visible pada environment tersebut, **When** halaman comparison diminta, **Then** sistem tidak menampilkan comparison dan memberikan state produk tidak tersedia.

#### AC-04 — Produk Berubah saat Halaman Dibuka
**Given** product status berubah menjadi tidak published setelah halaman dimuat, **When** sistem melakukan refresh data atau menerima product-state validation failure, **Then** comparison dihentikan/ditandai tidak tersedia dan tidak menggunakan identity lama seolah masih current.

### B. Pengambilan Data APERD dan Availability

#### AC-05 — Memuat Daftar APERD dari PB-27
**Given** product ID valid, **When** PB-28 meminta comparison dataset, **Then** sistem mengambil pasangan mapping dan detail APERD dari PB-27 serta master PB-30 tanpa membentuk APERD dari asumsi.

#### AC-06 — Hanya Mapping pada Environment yang Sama
**Given** request berada pada environment LIVE atau DEMO, **When** PB-28 mengambil data, **Then** seluruh provider mapping, terms, dan source harus berasal dari data mode/environment yang sesuai.

#### AC-07 — Status Available Terverifikasi
**Given** mapping PB-27 memiliki verified evidence, approval yang disyaratkan, dan validity/freshness masih berlaku, **When** comparison disusun, **Then** status `AVAILABLE` ditampilkan sesuai effective status PB-27.

#### AC-08 — Status Not Available
**Given** PB-27 menyediakan status `NOT_AVAILABLE` dengan evidence terverifikasi, **When** comparison disusun, **Then** status tersebut ditampilkan secara eksplisit dan tidak disamakan dengan `PENDING_VERIFICATION`.

#### AC-09 — Pending Verification
**Given** mapping belum diverifikasi atau bukti belum memadai, **When** comparison disusun, **Then** sistem menampilkan `PENDING_VERIFICATION` dan tidak mengaktifkan handoff seolah produk tersedia.

#### AC-10 — Outdated / Needs Update
**Given** validity atau freshness mapping telah terlewati, **When** PB-27 mengembalikan `OUTDATED_NEEDS_UPDATE`, **Then** PB-28 menampilkan status outdated dan tidak menyajikannya sebagai current Available.

#### AC-11 — Tidak Ada Mapping
**Given** tidak terdapat mapping produk–APERD untuk APERD tertentu, **When** comparison disusun, **Then** sistem tidak menyimpulkan `NOT_AVAILABLE` dan tidak membuat baris provider fiktif; bila master APERD ditampilkan dalam daftar konteks, absence harus diberi label “belum ada data pemetaan”.

#### AC-12 — Partner Tidak Aktif
**Given** APERD master PB-30 berstatus tidak aktif/blocked, **When** comparison disusun, **Then** provider tidak boleh disajikan sebagai pilihan handoff aktif meskipun historical mapping pernah Available.

### C. Perbandingan Terms dan Komparabilitas

#### AC-13 — Minimum Pembelian
**Given** terms version menyediakan minimum pembelian untuk lebih dari satu APERD, **When** comparison ditampilkan, **Then** nilai disajikan per APERD bersama currency, tipe minimum (awal/berikutnya jika tersedia), serta tanggal efektif/sumbernya.

#### AC-14 — Fee/Komponen Biaya
**Given** satu atau lebih APERD memiliki fee data, **When** comparison disusun, **Then** setiap biaya ditampilkan dengan fee type, unit, currency, basis perhitungan, nilai dan periode berlaku yang tersedia.

#### AC-15 — Fee dengan Basis Berbeda
**Given** biaya antar-APERD menggunakan basis berbeda (mis. nominal tetap dan persentase), **When** sistem menyusun perbandingan, **Then** biaya tidak digabung atau diurutkan sebagai angka sebanding tanpa normalisasi/metodologi yang disetujui; perbedaan basis dijelaskan.

#### AC-16 — Metode Pembayaran di APERD
**Given** PB-27 menyediakan daftar metode pembayaran yang digunakan pada APERD, **When** comparison ditampilkan, **Then** metode tersebut ditampilkan sebagai ketentuan provider-specific dan tidak disamakan dengan metode pembayaran layanan OrcaPedia pada PB-18.

#### AC-17 — Terms Tidak Disediakan
**Given** minimum pembelian atau fee tidak dicantumkan sumber, **When** comparison ditampilkan, **Then** field diberi status `NOT_PROVIDED`/unknown dan tidak diisi nol atau perkiraan.

#### AC-18 — Terms Not Applicable
**Given** sumber/reviewer PB-27 secara eksplisit menetapkan field tidak berlaku, **When** comparison ditampilkan, **Then** field diberi label `NOT_APPLICABLE`, bukan disamakan dengan unknown atau nol.

#### AC-19 — Terms Pending/Conflict/Outdated
**Given** field terms belum diverifikasi, conflict, atau outdated, **When** comparison ditampilkan, **Then** status field tersebut dijelaskan dan nilai tidak diberi styling sebagai fakta terkini yang sudah final.

#### AC-20 — Versi Terms yang Berlaku
**Given** PB-27 memiliki beberapa versi terms, **When** comparison dimuat, **Then** hanya published version yang efektif pada waktu server dan environment terkait yang dipakai sebagai current terms.

#### AC-21 — Terms Tidak Mengubah Availability
**Given** produk tersedia tetapi minimum/fee tidak lengkap, **When** comparison disusun, **Then** status availability tetap mengikuti PB-27 dan kelengkapan terms ditampilkan terpisah.

#### AC-22 — Satuan dan Currency Konsisten
**Given** nilai minimum/fee berasal dari provider berbeda, **When** comparison disusun, **Then** sistem mempertahankan satuan, currency, precision, dan basis sumber; tidak melakukan konversi mata uang atau unit yang tidak diatur pada baseline.

### D. Tampilan, Sort, dan Filter

#### AC-23 — Tampilan Side-by-Side
**Given** terdapat dua atau lebih mapping APERD untuk product ID yang sama, **When** comparison berhasil dimuat, **Then** pengguna dapat melihat identitas APERD dan field comparison pada layout side-by-side atau format ekuivalen yang responsif.

#### AC-24 — Satu APERD Saja
**Given** hanya satu APERD memiliki mapping yang dapat ditampilkan, **When** comparison dibuka, **Then** sistem menampilkan data satu APERD dan menjelaskan bahwa belum ada provider lain yang memiliki mapping tersedia; sistem tidak membuat kolom pembanding palsu.

#### AC-25 — Filter Availability Status
**Given** comparison memuat beberapa status, **When** pengguna memilih filter status, **Then** daftar provider disaring berdasarkan status efektif tanpa mengubah data asal atau urutan netral provider yang tidak terkena filter.

#### AC-26 — Sort Minimum Pembelian
**Given** setidaknya dua APERD memiliki nilai minimum pembelian yang comparable, **When** pengguna memilih sort minimum ascending/descending, **Then** hanya nilai yang comparable diurutkan dan field unknown/non-comparable diletakkan terpisah dengan label jelas.

#### AC-27 — Sort Biaya
**Given** fee type, unit, currency, basis, dan effective period yang dibandingkan telah memenuhi aturan komparabilitas, **When** pengguna memilih sort berdasarkan fee tersebut, **Then** hanya nilai yang eligible diurutkan dan kriteria sort ditampilkan secara eksplisit.

#### AC-28 — Sort Default Netral
**Given** pengguna tidak memilih kriteria sort, **When** comparison pertama dimuat, **Then** sistem menggunakan urutan netral dan stabil yang telah ditentukan (baseline: nama APERD alfabetis), bukan komisi, sponsorship, atau ranking rekomendasi.

#### AC-29 — Sort Tidak Comparable
**Given** nilai biaya menggunakan basis yang berbeda atau tidak cukup metadata, **When** pengguna mencoba mengurutkan berdasarkan biaya tersebut, **Then** sort ditolak/dinonaktifkan dan sistem menjelaskan bahwa data belum dapat dibandingkan langsung.

#### AC-30 — Filter Tidak Mengubah Sumber
**Given** pengguna menerapkan filter atau sort, **When** hasil UI diperbarui, **Then** PB-28 hanya mengubah presentation state dan tidak menulis perubahan ke PB-27.

#### AC-31 — Responsif pada Perangkat
**Given** comparison dibuka dari desktop, tablet, atau mobile, **When** layout dirender, **Then** identitas provider, label status, dan field penting tetap dapat dibaca tanpa menyembunyikan disclosure sumber/ketentuan.

### E. Source, Freshness, dan Neutrality

#### AC-32 — Source dan Timestamp
**Given** PB-27 menyediakan source dan timestamp, **When** suatu field ditampilkan, **Then** pengguna dapat melihat atau membuka keterangan sumber, `data_as_of`, `retrieved_at`, `verified_at`, serta validity/freshness sesuai data yang tersedia.

#### AC-33 — Timestamp per Data Group
**Given** minimum pembelian dan fee memiliki tanggal data yang berbeda, **When** comparison ditampilkan, **Then** sistem menunjukkan timestamp masing-masing group dan tidak menerapkan satu timestamp global yang menyesatkan.

#### AC-34 — Sumber Tidak Boleh Dipalsukan
**Given** source reference tidak tersedia atau tidak boleh diungkap, **When** comparison ditampilkan, **Then** sistem menampilkan keterangan sumber terbatas sesuai policy dan tidak menciptakan nama/link sumber.

#### AC-35 — Tidak Ada Bias Komersial Tersembunyi
**Given** terdapat relasi komersial, referral fee, atau sponsorship dengan APERD, **When** provider list atau urutan comparison disusun, **Then** insentif tersebut tidak digunakan sebagai faktor tersembunyi untuk menentukan posisi, status, atau badge provider.

#### AC-36 — Tidak Ada Badge Pemenang
**Given** comparison selesai dimuat, **When** sistem menampilkan provider rows, **Then** sistem tidak otomatis menyebut suatu APERD sebagai “terbaik”, “paling murah”, atau “recommended” tanpa metodologi, bukti, dan persetujuan yang memang ditetapkan di luar baseline ini.

#### AC-37 — Disclosure Informasional
**Given** pengguna melihat hasil comparison, **When** halaman ditampilkan, **Then** sistem menyatakan bahwa perbandingan merupakan informasi layanan APERD dan bukan rekomendasi investasi personal atau penilaian kesesuaian resmi.

### F. Handoff dan Batas Peran

#### AC-38 — Lanjut ke PB-29
**Given** pengguna memilih APERD untuk melanjutkan proses, **When** provider dan mapping memenuhi eligibility contract, **Then** PB-28 meneruskan canonical product ID, APERD ID, mapping reference, serta context terms version ke PB-29.

#### AC-39 — Handoff Tidak Eligible
**Given** provider `PENDING_VERIFICATION`, `OUTDATED_NEEDS_UPDATE`, `NOT_AVAILABLE`, inactive, atau diblokir policy, **When** pengguna memilih tombol lanjut, **Then** PB-28 tidak mengirim handoff eligible dan menjelaskan alasan yang dikembalikan PB-27/PB-29.

#### AC-40 — Referral Data Milik PB-29
**Given** pengguna memilih APERD, **When** PB-28 menyiapkan navigasi, **Then** PB-28 tidak membuat atau menyimpan referral code, deep link, consent, maupun conversion event; proses tersebut dikelola PB-29.

#### AC-41 — Informasi Tujuan APERD
**Given** pengguna melanjutkan ke PB-29, **When** sebelum handoff ditampilkan ringkasan pilihan dan disclosure, **Then** pengguna diberi informasi bahwa registrasi, KYC, pembukaan rekening, dan transaksi berlangsung di APERD.

#### AC-42 — Tidak Ada Transaksi di OrcaPedia
**Given** pengguna memilih APERD, **When** proses PB-28/PB-29 dijalankan, **Then** OrcaPedia tidak menerima dana investasi, tidak membuka rekening investasi, dan tidak mengeksekusi subscription/redemption reksa dana.

### G. Ketahanan Sistem, Demo, dan Privasi

#### AC-43 — Partial Provider Failure
**Given** satu provider/source gagal merespons sementara data provider lain valid, **When** comparison dimuat, **Then** data valid provider lain tetap ditampilkan dan provider gagal diberi state error/unavailable; kegagalan tidak diubah menjadi `NOT_AVAILABLE`.

#### AC-44 — PB-27 Tidak Tersedia
**Given** service PB-27 mengalami gangguan, **When** PB-28 meminta comparison, **Then** sistem menampilkan error/retry state dan tidak menyajikan cached data sebagai current tanpa freshness validation.

#### AC-45 — DEMO Label
**Given** data comparison berasal dari environment DEMO, **When** comparison ditampilkan, **Then** seluruh halaman atau data group terkait diberi label simulasi yang mudah terlihat.

#### AC-46 — Data DEMO Tidak Masuk LIVE
**Given** request LIVE diterima, **When** query atau response source mengandung data mode DEMO, **Then** PB-28 menolak data tersebut dan mencatat data-integrity event.

#### AC-47 — Tidak Menyimpan Profil Finansial Pengguna
**Given** pengguna membuka comparison, **When** sistem membuat response, **Then** PB-28 tidak mengambil atau menyimpan jawaban risk profiling, financial readiness, KYC, atau data finansial personal yang tidak dibutuhkan untuk membandingkan layanan APERD.

#### AC-48 — Tidak Menyimpan Comparison Result sebagai Baseline
**Given** pengguna menerapkan filter/sort atau memilih provider, **When** request selesai, **Then** PB-28 tidak membuat persistent saved-comparison record pada baseline; state presentation boleh hidup selama sesi UI dan sumber tetap di PB-27.

#### AC-49 — Kegagalan Satu Field
**Given** sebagian field terms gagal dimuat atau tidak tersedia, **When** provider row dirender, **Then** field lain yang valid tetap ditampilkan dan tidak dianggap nol/bernilai sama.

#### AC-50 — Duplicate Mapping/Provider
**Given** service PB-27 secara tidak sengaja mengirim lebih dari satu current mapping untuk pasangan product–APERD–environment yang sama, **When** PB-28 menerima response, **Then** sistem menerapkan validation error/controlled conflict state dan tidak menggandakan provider row seolah keduanya APERD berbeda.

## 9. Non-Functional Requirements

### 9.1 Security & Access
- Semua data comparison dibaca melalui server-side service contract; browser tidak dapat mengakses database PB-27 secara langsung.
- Environment/data mode ditentukan dari trusted runtime context.
- Consumer hanya menerima source reference yang memang boleh diungkap; object storage key, credential, token, dan data rahasia tidak boleh dikirim ke client.
- Tidak ada data user personal sensitif yang diperlukan untuk menjalankan comparison baseline.

### 9.2 Reliability & Consistency
- Canonical product ID harus konsisten di seluruh response.
- Provider list dan terms harus mempunyai mapping/version reference yang dapat ditelusuri.
- PB-28 tidak boleh menyajikan cache sebagai current tanpa validasi freshness/TTL dari owner.
- Partial failure harus diisolasi per provider/field.
- Request comparison bersifat read-only dan aman diulang.

### 9.3 Performance & Usability
- PB-28 sebaiknya menggunakan batch read dari PB-27 agar tidak menjalankan N+1 request per APERD.
- Pagination/batching harus menjaga seluruh provider memiliki product ID dan environment yang sama.
- Layout harus responsif dan perbedaan terms mudah dipindai.
- Sorting hanya tersedia ketika metadata cukup untuk comparison yang fair.

### 9.4 Transparency & Compliance
- Source, timestamps, freshness, basis fee, dan currency harus dapat ditelusuri.
- Tidak ada ranking/badge yang menyembunyikan metodologi.
- Comparison tidak menyatakan APERD paling cocok untuk kondisi finansial pengguna.
- Handoff harus menuju PB-29 dan transaksi/KYC tetap berlangsung di APERD.

## 10. Open Decisions

Keputusan berikut belum ditetapkan oleh PRD dan tidak boleh diisi dengan asumsi implementasi:

1. Daftar field layanan comparison final selain minimum pembelian, biaya, dan metode pembayaran.
2. Default layout desktop/mobile (matrix table versus provider cards) dan jumlah provider yang dapat dibandingkan sekaligus.
3. Kriteria/aturan komparabilitas untuk berbagai jenis fee dan basis perhitungan.
4. Apakah sort selain nama APERD dan minimum pembelian diperlukan pada MVP Phase 3.
5. Kebijakan tampilan provider dengan status Pending/Outdated/Not Available (tetap ditampilkan dengan label atau disembunyikan dari mode default).
6. Default jumlah hasil dan pagination/batch size.
7. Freshness thresholds per provider/field — mengikuti policy owner PB-27/PB-30, bukan ditetapkan PB-28.
8. Field/terms yang secara kontraktual dapat dipublikasikan dari setiap APERD.
9. Akses visitor versus registered user apabila ada batasan akses pada produk tertentu.
10. Analytics event untuk comparison view dan outbound click bila memang diperlukan; bila disetujui, ownership dan retention mengikuti PB-30/platform analytics, bukan tabel hasil comparison baru.
