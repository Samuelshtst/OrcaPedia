# UF-26: User Flow — Risk-Based Product Filtering

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-26 |
| ID Product Backlog | PB-26 |
| Nama fitur | Risk-Based Product Filtering |
| Aktor utama | Visitor dan Registered User |
| Aktor pendukung | PB-03 Authentication, PB-05 Risk Profiling, PB-06 Risk Scoring, PB-07 Financial Readiness, PB-24 Catalogue, PB-22/PB-25 Product Risk Data, PB-30 Admin/Compliance |
| Trigger utama | Pengguna membuka katalog dan/atau mengaktifkan personal filter |
| Output utama | Daftar produk hasil filter, kriteria penjelasan, warning edukatif (jika valid), status data/profil |
| Referensi | PRD §5.7, §6.1–§6.2, §7.2, §7.6; BR-05–BR-10, BR-36–BR-43; US-26; DT-26; DT-05–DT-07, DT-22, DT-24, DT-25, DT-30 |

## 2. Tujuan dan Batas Proses

User Flow ini menjelaskan proses mengambil katalog PB-24, mengidentifikasi apakah pengguna meminta filter biasa atau personal, membaca profil yang sah dari PB-05/PB-06/PB-07, mengambil karakteristik produk dari sumber PB-22/PB-25, memilih ruleset PB-26 yang telah dipublikasikan, serta menghasilkan filter/sort dan warning edukatif.

PB-26 tidak menghitung skor risiko pengguna, tidak mengubah financial readiness, tidak mengubah master produk, tidak mengestimasi product risk label, dan tidak menentukan suitability resmi. Ketika profile/risk mapping/product data tidak cukup, sistem harus beralih ke katalog non-personal atau menampilkan status tidak tersedia; bukan mengarang nilai.

## 3. Aktor dan Sistem yang Terlibat

| Aktor/Sistem | Tanggung jawab |
|---|---|
| Visitor | Melihat katalog umum dan memakai filter non-personal yang tersedia. |
| Registered User | Mengaktifkan personal filter dan membaca hasil/warning edukatif. |
| PB-03 Authentication | Menyediakan authenticated user context. |
| PB-05 Risk Profiling | Menyediakan submitted attempt dan jawaban tujuan/horizon. |
| PB-06 Risk Scoring | Menyediakan risk category/result current yang valid. |
| PB-07 Financial Readiness | Menyediakan readiness sebagai dimensi terpisah. |
| PB-24 Catalogue | Menyediakan canonical product ID, nama, kategori, MI, status, dan filter katalog umum. |
| PB-22 FFS Data | Menyediakan product FFS facts, source/scheme, snapshot, provenance, data-as-of, dan quality. |
| PB-25 Product Detail | Menyediakan supplementary product risk metadata dan provenance bila sumber PB-22 belum memiliki field tersebut. |
| PB-26 Filtering Service | Memilih ruleset/mapping, membentuk context, mengevaluasi filter, sorting, warning, dan reason codes. |
| PB-30 Admin/Compliance | Menyediakan RBAC, approval/config governance, audit, disclaimer, dan content review. |
| Central Database | Menyimpan versi ruleset dan mapping; tidak menyimpan raw answers/filter results pada baseline. |

## 4. Preconditions

1. PB-24 catalogue service tersedia dan mempunyai canonical product ID.
2. Produk yang ditampilkan telah memenuhi publication/visibility policy PB-24.
3. Untuk personal filter, pengguna memiliki sesi login valid dari PB-03.
4. Untuk personal filter, tersedia hasil PB-06 yang current dan berasal dari attempt milik pengguna yang sama.
5. Tujuan/horizon hanya dianggap tersedia jika attempt PB-05 berstatus `SUBMITTED` dan question/option code dikenali.
6. Status readiness PB-07 dapat dibaca secara terpisah apabila tersedia; ketidaktersediaannya tidak boleh diganti dengan risk category.
7. Label risiko produk hanya dapat digunakan bila sumber dan provenance PB-22/PB-25 memenuhi policy.
8. Satu ruleset PB-26 beserta mapping yang diperlukan telah `PUBLISHED`, approved, lengkap, dan efektif pada waktu server.
9. Environment dan data mode ditentukan serta konsisten pada semua layanan.
10. Disclaimer, wording warning, dan alasan filter telah disetujui untuk publikasi.

## 5. Trigger

- Visitor/Registered User membuka halaman katalog PB-24.
- Registered User mengaktifkan personal filter berdasarkan profilnya.
- Pengguna mengubah filter kategori, tujuan, atau horizon yang diperbolehkan.
- Pengguna membuka kembali daftar hasil atau kembali dari halaman detail.
- Admin membuat, mereview, menyetujui, mempublikasikan, atau mencabut ruleset/mapping PB-26.
- Data source/risk label diperbarui, stale, dicabut, atau menjadi tidak valid.

## 6. Main Flow

### MF-01 — Pengguna Membuka Katalog dengan Filter Non-Personal

1. Pengguna membuka katalog dari navigasi utama atau tautan internal.
2. Client meminta data katalog kepada PB-24 dengan environment, pagination, dan filter umum yang diizinkan.
3. PB-24 mengembalikan produk visible beserta canonical product ID, kategori, MI, dan metadata katalog.
4. PB-26 tidak mengambil profil personal apabila pengguna belum meminta personal filter.
5. Sistem menampilkan produk dengan search/filter/sort umum yang tersedia.
6. Sistem menampilkan kontrol untuk menggunakan personal filter jika pengguna sudah login atau diarahkan login terlebih dahulu.
7. Filter non-personal tidak menampilkan badge “sesuai profil” atau klaim kecocokan risiko.
8. Pengguna dapat membuka detail produk melalui PB-25.

### MF-02 — Pengguna Mengaktifkan Personal Filter

1. Registered User memilih “Gunakan Filter Berdasarkan Profil Saya”.
2. Client mengirim request tanpa mengirim risk category atau jawaban mentah sebagai sumber kebenaran.
3. PB-26 memvalidasi session dan memperoleh user identity dari PB-03/server context.
4. PB-26 meminta hasil asesmen current dari PB-06 dan memvalidasi ownership melalui attempt PB-05.
5. PB-26 memastikan `risk_category` termasuk `CONSERVATIVE`, `MODERATE`, atau `AGGRESSIVE`.
6. PB-26 membaca tujuan/horizon dari jawaban PB-05 yang telah submitted, menggunakan question/option code serta template version.
7. PB-26 meminta status readiness PB-07 jika tersedia; status ini disimpan sebagai context terpisah.
8. PB-26 memvalidasi bahwa personal context dapat digunakan. Jika risk result tidak valid, personal filtering dihentikan dan katalog umum tetap tersedia.
9. Sistem melanjutkan ke MF-03.

### MF-03 — Memuat Ruleset dan Product Risk Attributes

1. PB-26 memilih satu `product_filter_rule_set` yang berstatus `PUBLISHED`, approved, aktif pada waktu server, dan cocok environment.
2. Sistem memuat profile rules yang cocok untuk kategori risiko, tujuan, horizon, dan template question mapping yang berlaku.
3. Sistem mengambil daftar produk published dari PB-24.
4. Sistem mengambil product risk label/attributes dari PB-22 atau metadata PB-25 dengan canonical product ID yang sama.
5. Setiap label diperiksa source reference, scheme, data mode, verification status, freshness, dan validity.
6. PB-26 mencari mapping untuk pasangan source scheme + source label pada ruleset yang terpilih.
7. Label yang tidak dikenal/tidak dipetakan ditandai `RISK_UNCLASSIFIED`; nilai tersebut tidak diubah menjadi risk rank default.
8. Produk dan data dari environment berbeda ditolak dari evaluasi.
9. Jika ruleset/profile rule wajib tidak valid, proses personal evaluation dihentikan sesuai EF-01/EF-02.

### MF-04 — Evaluasi Filter, Sorting, dan Warning

1. PB-26 membentuk filter context dari profile category, goal code, horizon code, readiness context terpisah, dan user-selected filters.
2. Sistem menerapkan kriteria yang ditetapkan ruleset pada atribut produk yang valid dan tersedia.
3. Sistem mengevaluasi kondisi risk warning hanya pada produk yang memiliki product risk label dengan mapping valid.
4. Jika risk level produk melampaui batas pembanding pada profile rule, sistem menambahkan warning code dan reason code.
5. Jika label unknown/unmapped atau stale, sistem tidak menghasilkan warning yang berbasis risk comparison dan menampilkan status data sesuai policy.
6. Sistem mengurutkan produk berdasarkan sort priority ruleset yang sudah disetujui; tie-breaker harus deterministik.
7. Kriteria yang digunakan dan ringkasan metodologi disiapkan untuk ditampilkan pada UI.
8. PB-26 tidak menggunakan komisi, sponsorship, fee, atau referral income sebagai faktor ranking.
9. Output dikembalikan bersama canonical product ID, rule version, data status, warning, source, dan timestamp yang relevan.

### MF-05 — Pengguna Melihat Hasil dan Membuka Detail Produk

1. UI menampilkan daftar produk hasil filter beserta kategori, MI, dan atribut yang disetujui untuk katalog.
2. UI menjelaskan bahwa hasil disusun menggunakan data profil dan metodologi edukatif OrcaPedia.
3. Produk yang memenuhi kondisi warning menampilkan peringatan edukatif dan alasan umum.
4. Produk dengan risk data unclassified tidak diberi badge aman/rendah dan tidak diberi warning berdasarkan asumsi.
5. Status `NOT_READY`, bila tersedia, ditampilkan terpisah sebagai konteks edukatif dan bukan kategori risiko.
6. Pengguna dapat membuka detail PB-25 tanpa diblokir oleh warning PB-26.
7. Ketika pengguna kembali ke katalog, state filter dan pagination dapat dipulihkan tanpa menyimpan raw answers di URL.

## 7. Alternative Flow

### AF-01 — Visitor Hanya Menggunakan Filter Umum
1. Visitor membuka katalog.
2. Sistem menampilkan data umum PB-24.
3. Personal filter dinonaktifkan dan tidak ada profile context yang dibuat.
4. Visitor tetap dapat menggunakan pencarian/kategori umum.

### AF-02 — Pengguna Login Belum Menyelesaikan Profil Risiko
1. Pengguna mengaktifkan personal filter.
2. PB-06 tidak menemukan hasil valid.
3. Sistem menyampaikan bahwa personal filter membutuhkan asesmen selesai.
4. Pengguna dapat menuju PB-05 atau tetap melihat katalog umum.

### AF-03 — Risk Result Current Tidak Ada tetapi Result Lama Ada
1. Sistem menemukan hasil PB-06 lama yang tidak current.
2. Hasil lama tidak otomatis dipakai.
3. Sistem meminta asesmen terbaru atau menampilkan filter umum.

### AF-04 — Tujuan/Horizon Tidak Tersedia
1. Profil risiko valid tersedia.
2. Jawaban tujuan atau horizon tidak tersedia/tidak dikenali.
3. Ruleset hanya menjalankan dimensi yang diizinkan sebagai wajib/opsional.
4. Dimensi yang tidak tersedia tidak dipetakan ke nilai lain; UI menyebut cakupan personalisasi yang terbatas.

### AF-05 — Readiness NOT_READY
1. PB-07 mengembalikan `NOT_READY`.
2. PB-26 mempertahankan risk category PB-06 secara terpisah.
3. Sistem dapat menampilkan pesan edukasi kesiapan finansial yang disetujui.
4. Katalog tidak otomatis diblokir oleh PB-26.

### AF-06 — Produk Tidak Memiliki Product Risk Label
1. Produk published tersedia dari PB-24.
2. PB-22/PB-25 tidak menyediakan label risiko eksplisit.
3. Produk tetap dapat ditampilkan sesuai filter faktual lain.
4. Risk warning/risk-band comparison untuk produk ini tidak dijalankan.

### AF-07 — Label Produk Belum Memiliki Mapping
1. Product label tersedia dan provenance valid.
2. Tidak ada mapping published untuk scheme/label tersebut.
3. Sistem memberi status `RISK_UNCLASSIFIED`.
4. Produk tidak dipaksa ke risk band lain.

### AF-08 — Label Produk dari Taksonomi yang Sama Sekali Berbeda
1. Product source menggunakan scheme yang belum dikenal.
2. Sistem tidak membandingkan label antar-scheme.
3. Produk tetap masuk daftar bila kriteria non-risk terpenuhi.
4. UI menampilkan keterbatasan data risiko jika perlu.

### AF-09 — Data Sebagian Stale
1. Produk memiliki beberapa atribut dengan freshness berbeda.
2. Hanya atribut yang masih lolos policy yang digunakan.
3. Atribut stale ditandai/unavailable sesuai kontrak sumber.
4. Satu atribut stale tidak membuat atribut valid lain dianggap fresh.

### AF-10 — Pengguna Mengganti Filter Kategori
1. Pengguna memilih kategori RDPU/RDPT/RD Campuran/RD Saham.
2. Sistem menerapkan filter terhadap canonical category PB-24.
3. Personal criteria yang aktif tetap digunakan tanpa mengubah risk profile.

### AF-11 — Pengguna Mengganti Urutan Sorting
1. Pengguna memilih sorting yang diizinkan UI.
2. Server memastikan sort code termasuk allow-list.
3. Sistem mengurutkan hasil secara deterministik dengan tie-breaker.
4. Kriteria komersial tersembunyi tidak ditambahkan.

### AF-12 — Pengguna Melihat Penjelasan Metodologi
1. Pengguna memilih “Mengapa hasil ini ditampilkan?”.
2. Sistem menampilkan penjelasan kriteria umum, data field yang dipakai, dan batasan hasil.
3. Sistem tidak membuka detail internal sensitif atau raw configuration yang tidak boleh diakses.

### AF-13 — Pengguna Membuka Detail Produk dengan Warning
1. Produk ditandai warning edukatif.
2. Pengguna tetap memilih produk.
3. PB-25 membuka halaman detail dengan product ID yang sama.
4. Warning tidak berubah menjadi hard block.

### AF-14 — Tidak Ada Produk Sesuai Kriteria Aktif
1. Filter telah diterapkan.
2. Hasil kosong.
3. UI menampilkan empty state dan kriteria aktif.
4. Pengguna dapat menghapus atau melonggarkan filter tanpa sistem mengubah profilnya.

### AF-15 — Kembali dari Detail
1. Pengguna membuka PB-25 dari hasil filter.
2. Pengguna memilih kembali ke katalog.
3. Sistem memulihkan state yang aman seperti category filter, search, sort, dan page.
4. Raw risk answers dan raw score tidak dimasukkan ke URL/state publik.

### AF-16 — Data DEMO untuk Demonstrasi
1. Environment demo aktif.
2. Ruleset dan produk DEMO yang approved dipilih.
3. UI menampilkan label SIMULASI/DEMO secara jelas.
4. Tidak ada data DEMO yang dicampur dengan hasil LIVE.

## 8. Exception Flow

### EF-01 — Ruleset Published Tidak Ditemukan
1. PB-26 tidak menemukan ruleset efektif.
2. Personal filtering dihentikan.
3. Katalog umum dapat ditampilkan tanpa personal ranking.
4. Error teknis dicatat tanpa raw user answers.

### EF-02 — Ruleset atau Profile Rules Tidak Lengkap
1. Validasi configuration gagal.
2. Tidak ada fallback ke angka atau mapping default yang tersembunyi.
3. Personal filtering dihentikan dan status unavailable dikembalikan.
4. Admin diberi event untuk pemeriksaan konfigurasi.

### EF-03 — Risk Result Tidak Cocok dengan User
1. `attempt.user_id` tidak cocok dengan authenticated user.
2. Request ditolak.
3. Sistem tidak mengembalikan informasi milik user lain.
4. Security event dicatat melalui mekanisme PB-30.

### EF-04 — Risk Category di Luar Allow-list
1. PB-06 mengembalikan nilai kategori tidak dikenal.
2. PB-26 menolak profile context.
3. Tidak ada kategori default.
4. Katalog umum tetap dapat digunakan.

### EF-05 — Attempt PB-05 Tidak Valid/Belum Submitted
1. Data tujuan/horizon berasal dari attempt non-submitted atau invalid.
2. Field tersebut tidak digunakan.
3. Jika rule mensyaratkannya, personal filtering dihentikan; bila opsional, hanya dimensi yang sah digunakan.
4. UI menyampaikan keterbatasan.

### EF-06 — Product Data Tidak Konsisten antar-Service
1. Canonical product ID atau environment berbeda antara PB-24 dan PB-22/PB-25.
2. Data gabungan ditolak untuk produk tersebut.
3. Tidak ada atribut dipasangkan ke produk yang salah.
4. Integration error dicatat dengan correlation ID.

### EF-07 — Source Risk Label Dicabut/Rejected
1. Source status berubah menjadi invalid, rejected, revoked, atau expired.
2. PB-26 menolak mapping yang bergantung pada source tersebut.
3. Risk comparison/warning tidak dijalankan untuk atribut tersebut.
4. Produk dapat tetap tampil bila atribut lain valid.

### EF-08 — Data Risk Label Stale
1. `valid_until` atau freshness threshold terlampaui.
2. Sistem tidak memakai nilai tersebut sebagai risk band current.
3. Status stale/unavailable disertakan dalam output.
4. Produk tidak diberi clearance atau warning berdasarkan nilai lama.

### EF-09 — Ambiguous/Conflicting Risk Labels
1. Dua sumber valid memberikan label berbeda untuk produk yang sama dan data-as-of yang sebanding.
2. Tidak ada source precedence policy yang disetujui.
3. Sistem menandai conflict dan tidak memilih nilai secara acak.
4. Risk-based comparison ditunda untuk produk tersebut.

### EF-10 — Profile Service Timeout
1. PB-06 atau PB-05 tidak merespons dalam timeout.
2. Personal filter dihentikan atau ditandai unavailable.
3. Sistem tidak memakai profile context dari cache yang melampaui policy.
4. Pengguna dapat kembali ke katalog umum.

### EF-11 — Product Service Timeout
1. PB-24/PB-22/PB-25 tidak merespons.
2. Sistem menggunakan partial state hanya jika sumber dan cache telah dinyatakan valid oleh policy.
3. Data yang tidak tersedia tidak diubah menjadi nol.
4. Produk tanpa identitas canonical valid tidak ditampilkan.

### EF-12 — Cross-Environment Request
1. Profile/ruleset/product data berasal dari environment berbeda.
2. Request ditolak untuk personalized evaluation.
3. DEMO/LIVE data tidak digabung.
4. Security/quality event dicatat.

### EF-13 — Unauthorized Filter Configuration Update
1. Aktor tidak memiliki permission PB-30 untuk mengubah/approve ruleset.
2. Perubahan ditolak.
3. Ruleset published tetap tidak berubah.
4. Penolakan dicatat dalam audit PB-30.

### EF-14 — Concurrent Ruleset Publication
1. Dua versi konfigurasi dipublikasikan bersamaan untuk code dan effective period yang sama.
2. Constraint publication mencegah dua ruleset aktif yang saling bertumpang tindih.
3. Hanya satu versi yang boleh dipakai untuk request pada waktu tertentu.
4. Konflik dikirim untuk review.

### EF-15 — Product Risk Mapping Duplicate
1. Mapping exact source scheme + label memiliki duplikasi aktif dalam satu ruleset.
2. Publication/pre-validation gagal.
3. Tidak ada mapping arbitrer yang dipilih saat runtime.
4. Admin memperbaiki konfigurasi melalui versi draft.

### EF-16 — Invalid/Unapproved Warning Content
1. Warning message code tidak ditemukan, tidak approved, atau expired.
2. Sistem tidak menampilkan copy yang tidak disetujui.
3. Personal risk comparison dapat dihentikan bila warning wajib; atau tampilkan status warning unavailable sesuai rule.
4. Event konfigurasi dicatat.

### EF-17 — Pagination/Sorting Tampering
1. Client mengirim sort key atau page parameter di luar allow-list/batas.
2. Server menolak parameter invalid atau menerapkan default aman yang terdokumentasi.
3. Tidak terjadi SQL injection atau exposure data di luar scope.
4. Filter context tidak berubah.

### EF-18 — Audit/Event Sink Unavailable
1. Perubahan ruleset membutuhkan audit PB-30 tetapi audit sink gagal.
2. Publication/approval tidak dianggap selesai.
3. Ruleset published lama tetap menjadi current sampai policy recovery dijalankan.
4. Tidak ada perubahan konfigurasi tanpa audit minimum.

## 9. Postconditions

### 9.1 Berhasil

- Daftar katalog menggunakan canonical product ID PB-24.
- Hasil personal filter hanya menggunakan profile/ruleset/data yang valid dan environment yang cocok.
- Filter/sort mengikuti metodologi yang disetujui dan dapat dijelaskan.
- Warning hanya muncul bila product risk mapping dan profile rule valid serta kondisi terpenuhi.
- Financial readiness tetap terpisah dari risk category.
- Source status, data-as-of, freshness, serta DEMO/LIVE state dipertahankan.
- Tidak ada filter result atau raw personal answer yang dipersistenkan oleh PB-26 pada baseline.

### 9.2 Gagal/Partial

- Tidak ada kategori risiko atau risk label yang dibuat melalui default/inferensi.
- Katalog umum tetap dapat ditampilkan apabila PB-24 tersedia.
- Informasi personal hanya diberikan kepada pemilik yang benar.
- Alasan teknis kegagalan dicatat tanpa data pribadi yang tidak diperlukan.

## 10. Business Rules dan Decision Table

### 10.1 Business Rules

| ID | Aturan |
|---|---|
| BR-06/07 | Profil kategori berasal dari asesmen dan scoring PB-05/PB-06 yang terdokumentasi. |
| BR-08 | `NOT_READY` terpisah dari kategori risiko. |
| BR-09 | Risk profile hanya untuk edukasi/penyaringan informasi, bukan asesmen APERD atau nasihat personal. |
| BR-36/37 | Produk harus memiliki sumber dan tanggal update; DEMO diberi label. |
| BR-41 | Filter/sorting transparan, explainable, dan tidak memihak. |
| BR-42 | Komisi/sponsorship tidak boleh mengubah ranking secara tersembunyi. |
| BR-43 | Warning edukatif dapat ditampilkan bila tingkat risiko produk lebih tinggi; tidak boleh diklaim sebagai suitability resmi. |

### 10.2 Decision Table Personal Filter

| Profile PB-06 | PB-05 Goal/Horizon | Product Risk Label | Approved Mapping | Hasil |
|---|---|---|---|---|
| Valid | Valid | Valid/fresh | Ada | Personal filter dan warning sesuai ruleset dapat dijalankan. |
| Valid | Sebagian tidak tersedia | Valid/fresh | Ada | Hanya dimensi yang diizinkan ruleset digunakan; keterbatasan dijelaskan. |
| Valid | Valid | Missing | Tidak ada | Filter faktual dapat berjalan; risk comparison/warning tidak dijalankan untuk produk tersebut. |
| Valid | Valid | Valid | Tidak ada | Product risk `UNCLASSIFIED`; jangan infer rank. |
| Missing/invalid | Any | Any | Any | Katalog umum; tidak ada personal filtering. |
| Valid + readiness NOT_READY | Valid | Valid/fresh | Ada | Readiness tetap dimensi terpisah; jangan auto-block atau ubah risk class. |

## 11. Mermaid Flowchart

```mermaid
flowchart TD
    A([Open Catalogue]) --> B[Load published products from PB-24]
    B --> C{Personal filter requested?}
    C -- No --> D[Apply general category/search filters]
    D --> Z[Render general catalogue]
    C -- Yes --> E{Authenticated session valid?}
    E -- No --> F[Prompt login / keep general catalogue]
    F --> Z
    E -- Yes --> G[Load current profile result from PB-06]
    G --> H{Valid risk category and ownership?}
    H -- No --> I[Personal filter unavailable; offer assessment]
    I --> Z
    H -- Yes --> J[Read submitted goal/horizon from PB-05]
    J --> K[Read readiness separately from PB-07]
    K --> L[Load effective approved PB-26 ruleset]
    L --> M{Ruleset and mappings valid?}
    M -- No --> N[Stop personal evaluation; no default mapping]
    N --> Z
    M -- Yes --> O[Load product risk facts from PB-22/PB-25]
    O --> P[Validate source, scheme, freshness, environment]
    P --> Q[Map only exact approved labels]
    Q --> R[Apply transparent profile/product criteria]
    R --> S[Evaluate educational warning conditions]
    S --> T[Sort deterministically; no commercial ranking]
    T --> U[Render results, reasons, source status and disclaimer]
    U --> V{Open product detail?}
    V -- Yes --> W[Open PB-25 with canonical product ID]
    V -- No --> Z
    W --> Z
```

## 12. Integrasi Antar-PB

| Integrasi | Data/aksi | Arah |
|---|---|---|
| PB-03 → PB-26 | Authenticated user/session context | Read/validate |
| PB-05 → PB-26 | Submitted attempt, goal/horizon option codes | Read-only |
| PB-06 → PB-26 | Current risk category/result ID | Read-only |
| PB-07 → PB-26 | Financial readiness status, terpisah | Read-only |
| PB-24 → PB-26 | Canonical product ID, name, category, MI, publication status | Read-only |
| PB-22/PB-25 → PB-26 | Product risk label, scheme, source, freshness, data mode | Read-only |
| PB-26 → PB-25 | Product ID dan filter/warning context code yang aman | Navigation/context |
| PB-30 → PB-26 | Approved ruleset lifecycle, RBAC, audit, disclaimer content | Governance |

## 13. Catatan Implementasi

1. Semua personal context diturunkan di server dari authenticated user ID; jangan percaya profile category dari request body.
2. Exact source scheme + source label harus menjadi kunci mapping; normalisasi teks tidak boleh menghapus perbedaan makna.
3. Publication validation harus mengecek overlap effective period, duplicate mapping, unsupported profile codes, schema version, serta approved warning content.
4. Filter query harus memakai canonical product ID dan index katalog PB-24; batasi pagination dan sorting allow-list.
5. Cache profile/rule/product risk hanya boleh dipakai bila cache key berisi user ownership (untuk profile), ruleset version, product ID, environment, data mode, serta invalidation policy.
6. Jangan simpan jawaban mentah, total score, atau hasil filter personal ke URL maupun application logs.
7. Perubahan ruleset/mapping harus membuat versi baru. Published rows immutable kecuali lifecycle fields yang secara eksplisit diizinkan.
8. Peringatan tidak boleh menjadi hard block untuk membuka halaman detail produk.
