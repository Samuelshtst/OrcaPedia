# UF-11: Level 1 — Foundation Learning

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-11 |
| ID Product Backlog | PB-11 |
| Nama fitur | Level 1 — Foundation Learning |
| Aktor utama | Pengguna OrcaPedia |
| Aktor pendukung | PB-03, PB-08, PB-09, PB-10, PB-14, PB-30, Content Manager, reviewer |
| Kondisi awal | Canonical learning unit tersedia; unit/version Level 1 yang aktif telah dipublikasikan; referensi media mengarah ke versi artikel/video yang valid |
| Hasil akhir | Pengguna dapat membuka dan mempelajari seluruh media dalam unit Level 1 secara gratis dan unlimited; event progress diteruskan ke PB-14 bila tersedia |
| Kebutuhan database | Perlu |

## 2. Tujuan

Menjelaskan alur penemuan dan akses materi Foundation (Level 1), mulai dari katalog umum atau referensi Personalized Learning Path, pemuatan canonical learning unit, validasi status publikasi dan klasifikasi level, pemberian akses penuh tanpa subscription/kuota, penyajian artikel/video melalui PB-09/PB-10, hingga penerusan event aktivitas ke PB-14. User Flow ini juga mencakup workflow editorial pembentukan dan publikasi learning unit serta kondisi alternatif/pengecualian yang menjaga agar konten tidak terbit sebelum seluruh referensi valid.

PB-11 membentuk fondasi master canonical learning unit yang digunakan PB-11–PB-13. PB-11 tidak mengambil alih pengelolaan body artikel/video, taxonomy, learning progress, kuota Level 2, entitlement Level 3, subscription, atau payment dari modul pemilik.

## 3. Aktor dan Sistem yang Terlibat

- **Pengguna OrcaPedia:** menelusuri unit Foundation, membuka detail, membaca artikel, dan menonton video.
- **Visitor/pengguna tanpa sesi:** dapat meminta akses Level 1 sesuai kebijakan akses anonim yang harus disetujui Product Owner; tidak memiliki progress personal tersimpan sebelum login.
- **Content Manager:** menyusun draft learning unit, memilih versi media, mengatur urutan dan tujuan pembelajaran, lalu mengajukan review.
- **Reviewer/petugas kurikulum:** memeriksa kelayakan materi, kesesuaian level, urutan, sumber, disclosure, dan keterkaitan media sebelum approval.
- **PB-03 Authentication & Session Management:** menyediakan konteks sesi untuk fungsi personal serta aksi editorial.
- **PB-08 Dashboard & Personalized Learning Path:** menyediakan entry point pilihan unit melalui `learning_unit_id`; PB-11 tidak membangun assignment jalur.
- **PB-09 Education Article Management:** menyediakan versi artikel published, body, topik, sumber, disclaimer, dan metadata artikel.
- **PB-10 Education Video Management:** menyediakan versi video published, metadata, asset readiness, subtitle, serta playback authorization.
- **PB-14 Learning Progress & Assessment:** menerima event aktivitas dan menjadi pemilik progress/resume/completion/assessment.
- **PB-30 Admin/RBAC/Audit/Compliance:** memvalidasi permission petugas, audit editorial, policy, dan disclosure.
- **Central database:** menyimpan canonical learning unit, versi kurikulum, dan mapping versi konten.

## 4. Kondisi Awal (Preconditions)

1. Education Center tersedia pada environment aktif.
2. Tabel canonical `learning_units`, `learning_unit_versions`, dan `learning_unit_version_contents` tersedia pada central database.
3. Master `education_topics` PB-09 tersedia; topik unit dapat diturunkan dari topik konten yang direlasikan tanpa membuat taxonomy baru.
4. Terdapat minimal satu learning unit dengan versi `LEVEL_1` berstatus `PUBLISHED` untuk ditampilkan.
5. Setiap content item merujuk versi artikel PB-09 atau video PB-10 dengan tipe referensi yang sesuai.
6. Versi artikel yang dirujuk berstatus published/aktif; versi video berstatus published dan asset delivery layak.
7. `level_code` pada versi media sama dengan `learning_unit_versions.level_code`.
8. Hanya satu versi published aktif untuk setiap learning unit.
9. Keputusan akses Level 1 tidak bergantung pada subscription, kuota Level 2, kredit Level 3, ataupun payment.
10. Kebijakan visitor/akses anonim Level 1 harus ditetapkan PO. Jika belum diputuskan, layer autentikasi harus dipisahkan dari pemeriksaan hak akses gratis; jangan menganggap login sebagai subscription gate.
11. Untuk event progress personal, pengguna harus memiliki identitas yang dapat dikenali PB-14 sesuai kebijakan BR-05.
12. Aksi editorial memerlukan sesi petugas dan permission dari PB-30.

## 5. Pemicu (Trigger)

- Pengguna membuka menu Foundation/Level 1 dari Education Center.
- Pengguna memilih learning unit Level 1 pada katalog umum.
- Pengguna membuka item Level 1 dari Personalized Learning Path PB-08.
- Pengguna memilih artikel atau video di dalam detail learning unit.
- Pengguna mengulang artikel/video atau kembali membuka unit yang sama.
- Content Manager membuat, merevisi, atau mengatur komposisi learning unit.
- Content Manager mengajukan versi unit untuk review.
- Reviewer menyetujui/menolak versi kurikulum.
- Petugas berwenang mempublikasikan, mengganti versi aktif, atau mengarsipkan learning unit.

## 6. Main Flow — Menemukan dan Mengakses Materi Level 1

1. Pengguna membuka Education Center atau menu Foundation Learning.
2. Frontend mengirim permintaan katalog dengan `level_code = LEVEL_1`.
3. Backend memvalidasi filter level dan mengambil `learning_units` yang tidak diarsipkan beserta satu versi aktif berstatus `PUBLISHED`.
4. Backend memastikan `learning_unit_versions.level_code = LEVEL_1`.
5. Backend mengambil daftar `learning_unit_version_contents` menurut `display_order`.
6. Backend memeriksa setiap referensi artikel/video terhadap versi yang tepat di PB-09/PB-10.
7. Backend hanya memasukkan unit yang mempunyai minimal satu content item published/layak disajikan. Item invalid tidak boleh disamarkan sebagai konten aktif.
8. Backend dapat mengambil topik dari relasi content version ke `education_topics` PB-09; tidak membuat daftar topik baru.
9. Frontend menampilkan daftar Foundation dengan judul, ringkasan, tujuan pembelajaran, topik, estimasi durasi bila tersedia, dan jumlah/jenis media.
10. Pengguna memilih satu learning unit.
11. Frontend meminta detail berdasarkan `learning_unit_id` atau slug.
12. Backend memvalidasi kembali status publikasi, versi aktif, klasifikasi Level 1, dan referensi content item untuk mencegah penggunaan stale/cached reference.
13. Backend menjalankan keputusan akses PB-11: unit Level 1 yang valid dan published memperoleh `FULL_ACCESS` tanpa pemeriksaan subscription, pembelian satuan, kuota, atau kredit.
14. Backend mengembalikan metadata unit serta daftar media terurut. Body artikel diminta melalui PB-09; playback/asset video diminta melalui PB-10.
15. PB-09/PB-10 memvalidasi status versi media dan menyajikan body/asset sesuai mekanisme masing-masing.
16. Frontend menampilkan artikel dan/atau video dalam satu halaman unit, mengikuti `display_order` serta metadata/disclaimer/sumber yang berlaku.
17. Pengguna membaca atau menonton materi. Pengguna dapat mengulang unit/media kapan saja; tidak ada timer atau counter Level 1.
18. Jika pengguna terautentikasi dan PB-14 tersedia, frontend/backend mengirim event aktivitas dengan referensi `learning_unit_id`, `learning_unit_version_id`, serta content version yang dibuka sesuai kontrak PB-14.
19. PB-11 tidak menetapkan unit selesai. Status progress/resume/completion ditentukan PB-14.
20. Pengguna dapat kembali ke daftar Foundation atau memilih unit lain. Hak akses tetap gratis dan unlimited.
21. Flow selesai.

## 7. Alternative Flow — Alur Alternatif

### AF-01 — Pengguna Membuka Unit dari Personalized Learning Path PB-08

1. Pengguna memilih item Foundation pada jalur belajar PB-08.
2. PB-08 mengirim `learning_unit_id` sebagai referensi kanonis.
3. PB-11 memvalidasi bahwa unit tersebut tersedia, mempunyai versi published aktif, dan levelnya `LEVEL_1`.
4. Jika valid, PB-11 melanjutkan Main Flow mulai pemeriksaan akses Level 1.
5. PB-11 tidak membaca ulang skor profil atau menghitung ulang relevansi materi.

### AF-02 — Pengguna Membuka Katalog Foundation Secara Langsung

1. Pengguna membuka katalog umum tanpa melalui PB-08.
2. PB-11 mengambil unit Level 1 published berdasarkan data kurikulum.
3. Sistem tidak mensyaratkan risk assessment/readiness result untuk menampilkan katalog umum.
4. Pengguna memilih unit dan melanjutkan Main Flow.

### AF-03 — Pengguna Memiliki Paket Free

1. Pengguna terautentikasi dengan paket Free.
2. Pengguna membuka unit Level 1 published.
3. PB-11 memberi `FULL_ACCESS` tanpa menghitung kuota Level 2.
4. Pengguna dapat membaca/menonton dan mengulang materi.

### AF-04 — Pengguna Memiliki Paket Berbayar Aktif

1. Pengguna Basic, Plus, atau Premium membuka unit Level 1.
2. PB-11 tidak meminta pemeriksaan benefit berbayar untuk Level 1.
3. Hak akses penuh diberikan berdasarkan klasifikasi dan publikasi unit.
4. Penggunaan Level 1 tidak mengonsumsi kredit Level 3 atau sesi FFS Lab.

### AF-05 — Subscription Pengguna Telah Berakhir

1. Pengguna yang sebelumnya berlangganan membuka unit Level 1.
2. PB-11 tidak menggunakan status expired sebagai dasar penolakan Level 1.
3. Akses Level 1 tetap `FULL_ACCESS` selama unit masih published.
4. Pembatasan subscription yang kedaluwarsa hanya diterapkan pada benefit berbayar yang relevan, bukan Level 1.

### AF-06 — Unit Hanya Berisi Artikel

1. Unit versi published mempunyai satu atau beberapa `article_version_id` dan tidak mempunyai `video_version_id`.
2. PB-11 mengambil daftar artikel sesuai `display_order`.
3. PB-09 menyajikan artikel penuh karena Level 1.
4. Unit ditampilkan tanpa placeholder video yang tidak dikonfigurasi.

### AF-07 — Unit Hanya Berisi Video

1. Unit versi published mempunyai satu atau beberapa `video_version_id` dan tidak mempunyai `article_version_id`.
2. PB-11 meminta metadata dan playback authorization kepada PB-10.
3. PB-10 menyajikan video sesuai asset readiness.
4. Unit ditampilkan tanpa mewajibkan artikel.

### AF-08 — Artikel dan Video Menjadi Satu Unit Terintegrasi

1. Unit versi published menghubungkan satu artikel dan satu video dengan `learning_unit_version_id` yang sama.
2. PB-11 menyusun keduanya sesuai `display_order`.
3. UI menampilkan satu identitas learning unit dengan beberapa format media.
4. Unit tersebut tetap satu referensi kanonis untuk integrasi PB-08/PB-12/PB-14.

### AF-09 — Pengguna Memfilter Materi Berdasarkan Topik

1. Pengguna memilih topic yang tersedia di katalog Foundation.
2. PB-11 mengambil topik melalui relasi konten ke `education_topics` PB-09.
3. Backend hanya mengembalikan unit Level 1 published yang mempunyai media terkait topic tersebut.
4. Jika tidak ada hasil, frontend menampilkan empty state tanpa mengubah hak akses.

### AF-10 — Pengguna Mengulang Materi

1. Pengguna membuka unit yang pernah dibaca/ditonton.
2. PB-11 memvalidasi status published dan level Level 1 seperti biasa.
3. Sistem kembali memberi akses penuh tanpa membatasi jumlah pengulangan.
4. Jika PB-14 tersedia, event pembukaan baru dikirim; PB-11 tidak menghapus progress lama.

### AF-11 — Pengguna Belum Mengisi Profil Risiko atau Readiness

1. Pengguna belum mempunyai hasil PB-06/PB-07.
2. Pengguna membuka katalog Foundation umum.
3. PB-11 tidak mensyaratkan hasil profil untuk memberikan akses Level 1.
4. Personalisasi PB-08 dapat tidak tersedia, tetapi katalog dasar tetap dapat digunakan.

### AF-12 — PB-08 Tidak Tersedia

1. Pengguna membuka Foundation dari navigasi umum.
2. Service PB-08 gagal atau belum di-deploy.
3. PB-11 melanjutkan query katalog umum tanpa assignment learning path.
4. Akses Level 1 tidak terpengaruh.

### AF-13 — PB-14 Belum Tersedia atau Sedang Gangguan

1. Pengguna membuka unit Level 1 yang valid.
2. PB-11 memberi akses penuh seperti biasa.
3. Ketika event progress dikirim, PB-14 tidak merespons.
4. PB-11 tidak membuat tabel progress lokal dan tidak membatalkan penyajian konten.
5. UI dapat menyatakan bahwa sinkronisasi progress sementara tidak tersedia.

### AF-14 — Versi Baru Sedang Direview

1. Versi kurikulum baru berstatus `IN_REVIEW` atau `APPROVED` namun belum `PUBLISHED`.
2. Versi lama masih menjadi versi published aktif.
3. Pengguna tetap menerima versi lama yang stabil.
4. Versi baru tidak muncul sampai proses publish selesai.

### AF-15 — Salah Satu Media dalam Unit Tidak Tersedia

1. Unit mengandung beberapa media.
2. Salah satu referensi media gagal diperiksa atau sedang unavailable.
3. PB-11 menandai media tersebut unavailable dan tidak menyajikan konten yang tidak tervalidasi.
4. Media lain yang masih published/ready tetap dapat ditampilkan apabila kebijakan kurikulum mengizinkan partial availability.
5. Status partial availability dicatat/ditampilkan dengan jelas; unit tidak dinyatakan selesai.

### AF-16 — Pengguna Tanpa Sesi Membuka Level 1

1. Visitor mengakses katalog atau detail Level 1 tanpa sesi.
2. Sistem memeriksa kebijakan akses anonim yang telah disetujui PO.
3. Jika kebijakan mengizinkan akses anonim, konten Level 1 disajikan tanpa menyimpan progress personal.
4. Jika kebijakan mewajibkan login, sistem meminta pengguna login, tetapi tidak meminta subscription atau pembayaran untuk Level 1.
5. Pilihan policy tersebut tidak mengubah prinsip gratis dan unlimited setelah pengguna memenuhi aturan akses yang berlaku.

## 8. Exception Flow — Kondisi Pengecualian

### EF-01 — Learning Unit Tidak Ditemukan

1. Backend menerima ID/slug yang tidak mempunyai record.
2. Sistem mengembalikan status not found.
3. Frontend menampilkan informasi bahwa materi tidak ditemukan dan menyediakan navigasi kembali ke katalog.

### EF-02 — Learning Unit Belum Dipublikasikan

1. Record ditemukan tetapi tidak mempunyai versi `PUBLISHED` aktif.
2. Backend tidak mengembalikan body artikel atau playback authorization.
3. Sistem menampilkan status materi belum tersedia.

### EF-03 — Learning Unit Telah Diarsipkan

1. Backend mendapati `publication_status = ARCHIVED` atau `archived_at` terisi.
2. Permintaan publik ditolak.
3. Sistem menyarankan kembali ke katalog tanpa membuka versi historis sebagai materi aktif.

### EF-04 — Learning Unit Bukan Level 1

1. Backend menemukan `level_code` selain `LEVEL_1`.
2. PB-11 tidak memproses unit sebagai Foundation.
3. Request diteruskan ke jalur akses PB-12/PB-13 sesuai level atau menampilkan route yang sesuai.

### EF-05 — Versi Artikel Hilang atau Tidak Published

1. `article_version_id` tidak ditemukan atau versi tidak lagi valid untuk penyajian.
2. PB-11 tidak mengambil body artikel melalui PB-09.
3. Item ditandai unavailable dan insiden referensi kurikulum dilaporkan untuk perbaikan.

### EF-06 — Versi Video Tidak Ready atau Tidak Published

1. `video_version_id` tidak ditemukan, tidak published, atau media delivery tidak layak.
2. PB-11 tidak meminta stream penuh dari PB-10.
3. Item video ditampilkan unavailable atau unit tidak ditayangkan penuh sesuai kebijakan partial availability.

### EF-07 — Level Media Tidak Konsisten dengan Level Unit

1. Versi unit adalah `LEVEL_1`, tetapi versi media mempunyai `education_level_code` selain `LEVEL_1`.
2. Validasi publish/detail mendeteksi mismatch.
3. Sistem menolak publikasi/penyajian item tersebut dan membuat catatan error yang dapat diperiksa petugas.

### EF-08 — Versi Learning Unit Tidak Memiliki Content Item

1. Content Manager mengajukan versi unit tanpa mapping media.
2. Validasi menemukan nol content item.
3. Sistem menolak pengajuan/publikasi dan meminta minimal satu referensi artikel atau video yang valid.

### EF-09 — Content Item Duplikat pada Unit yang Sama

1. Payload berisi `article_version_id` atau `video_version_id` yang sudah terdaftar dalam versi unit yang sama.
2. Constraint/service validation menolak duplikasi.
3. Sistem mengembalikan pesan koreksi kepada Content Manager.

### EF-10 — Database Kurikulum Tidak Tersedia

1. Query ke central database gagal.
2. Sistem tidak menebak daftar unit atau membuat hasil akses dari cache yang tidak tervalidasi.
3. Frontend menampilkan gangguan sementara dan opsi retry.

### EF-11 — PB-09 Gagal Menyajikan Artikel

1. Unit valid tetapi PB-09 tidak dapat mengambil body artikel.
2. PB-11 tidak menyalin body dari cache/record lain atau melewati kontrol akses PB-09.
3. Item artikel menampilkan status sementara tidak tersedia; media lain dapat tetap ditampilkan jika aman.

### EF-12 — PB-10 Gagal Memberikan Playback Authorization

1. Unit valid tetapi PB-10/provider tidak dapat memberikan playback authorization.
2. PB-11 tidak mengembalikan URL permanen atau melewati provider access control.
3. Video ditampilkan dengan status tidak dapat diputar sementara; artikel lain tetap dapat dibaca bila tersedia.

### EF-13 — Petugas Tidak Memiliki Permission Editorial

1. Petugas mencoba membuat, mengubah, submit, approve, publish, atau archive unit tanpa permission yang sesuai.
2. Backend PB-30 menolak aksi.
3. Tidak ada perubahan kurikulum yang disimpan; event keamanan dicatat sesuai kebijakan.

### EF-14 — Konflik Versi Saat Publish

1. Dua petugas mencoba memublikasikan versi berbeda untuk unit yang sama atau versi aktif berubah setelah halaman editor dimuat.
2. Backend mendeteksi optimistic concurrency/unique published version conflict.
3. Sistem membatalkan transaksi publish yang bertabrakan.
4. Petugas diminta memuat ulang status versi terbaru dan menyelesaikan konflik.

### EF-15 — Referensi Learning Unit dari PB-08 Tidak Cocok

1. Request PB-08 membawa ID unit yang tidak sesuai dengan item template atau unit telah diarsipkan.
2. PB-11 memvalidasi referensi terhadap database.
3. Sistem tidak menampilkan konten yang berbeda dari yang direferensikan dan mengembalikan status item tidak tersedia.

### EF-16 — Audit Log Kritis Gagal pada Aksi Editorial

1. Aksi publish/archive memerlukan pencatatan audit terpusat.
2. PB-30 audit service tidak dapat menerima event wajib sesuai kebijakan kontrol.
3. Sistem menolak atau menahan aksi mutasi kritis; tidak boleh menyatakan publikasi berhasil tanpa audit yang diwajibkan.
4. Akses pengguna terhadap versi lama yang sudah published tetap berjalan.

### EF-17 — Kebijakan Anonim Belum Ditetapkan

1. Visitor membuka Level 1 dan konfigurasi kebijakan anonim belum diputuskan.
2. Sistem tidak mengubah Level 1 menjadi paid atau quota-based.
3. Endpoint mengikuti keputusan deployment/configuration yang disetujui PO; rilis produksi tidak boleh mengasumsikan akses anonim atau mewajibkan login tanpa keputusan terdokumentasi.

### EF-18 — Event PB-14 Gagal Dikirim

1. Konten berhasil ditampilkan tetapi request event progress gagal.
2. PB-11 tidak mengubah hasil akses atau membuat progress lokal sebagai fallback.
3. Pengiriman dapat dicoba ulang melalui mekanisme integration contract; duplikasi event dicegah melalui event ID/idempotency di PB-14.

## 9. Kondisi Akhir (Postconditions)

### 9.1. Jika Akses Berhasil

1. Pengguna memperoleh daftar/detail unit `LEVEL_1` yang published dan valid.
2. Akses penuh diberikan gratis tanpa subscription, pembayaran, kuota, kredit, atau timer.
3. Media artikel/video disajikan oleh PB-09/PB-10 sesuai referensi versi yang tervalidasi.
4. Pengguna dapat membuka ulang materi tanpa batas selama materi tetap published.
5. Jika user context dan PB-14 tersedia, event aktivitas diteruskan tanpa PB-11 menyimpan progress sendiri.
6. Tidak ada counter Level 1, payment order, subscription entitlement, atau progress record baru yang dibuat oleh PB-11.

### 9.2. Jika Akses Gagal

1. Konten draft, archived, salah level, atau referensi media tidak valid tidak dibocorkan.
2. Sistem menampilkan status unavailable/not found dan navigasi aman.
3. Kegagalan PB-08/PB-14 tidak mengunci katalog Level 1 umum.
4. Kegagalan PB-09/PB-10 hanya memengaruhi media yang bersangkutan dan tidak membuka akses di luar validasi.

### 9.3. Jika Workflow Editorial Berhasil

1. Versi learning unit tersimpan dengan status dan reference media yang valid.
2. Approval, publish, revision, atau archive dapat ditelusuri melalui audit PB-30.
3. Perubahan published membuat versi baru; histori lama tetap dipertahankan sesuai retention policy.

## 10. Business Rules Terkait

- **BR-05:** Penyimpanan aktivitas/progress personal memerlukan identitas dan autentikasi sesuai kebijakan; katalog umum mengikuti policy publikasi.
- **BR-09–BR-10:** Materi profil risiko dan alokasi aset bersifat edukatif, bukan suitability resmi atau rekomendasi personal.
- **BR-11:** Level 1 gratis dan unlimited bagi seluruh pengguna.
- **BR-19:** Progress yang disimpan akun tetap ada setelah logout/perpindahan perangkat; pemilik progress adalah PB-14.
- **BR-20:** Artikel dan video yang menjadi satu learning unit dapat dihitung sebagai satu unit.
- **BR-49–BR-52:** Konten harus mempunyai owner/reviewer/status/sumber, sponsorship disclosure, tidak menjanjikan return, dan tidak berubah menjadi nasihat investasi personal.

## 11. Mermaid Flowchart

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna membuka Foundation Learning]
    B --> C{Dari Personalized Learning Path?}
    C -- Ya --> D[Terima learning_unit_id dari PB-08]
    C -- Tidak --> E[Muat katalog Level 1 umum]
    D --> F[Validasi canonical learning unit]
    E --> G[Ambil unit published dengan level LEVEL_1]
    G --> H[Tampilkan katalog Foundation]
    H --> I[Pengguna memilih learning unit]
    I --> F
    F --> J{Unit published dan LEVEL_1?}
    J -- Tidak --> K[Tampilkan status unavailable / route level terkait]
    J -- Ya --> L[Ambil daftar media berdasarkan display_order]
    L --> M{Semua referensi media valid?}
    M -- Tidak --> N[Tandai item unavailable dan validasi partial availability]
    M -- Ya --> O[Evaluasi akses PB-11]
    N --> O
    O --> P{Akses Level 1 penuh?}
    P -- Tidak --> Q[Tampilkan error sementara; jangan buka konten]
    P -- Ya --> R[Berikan FULL_ACCESS tanpa subscription/kuota]
    R --> S[Minta artikel ke PB-09 dan video ke PB-10]
    S --> T{Media berhasil disajikan?}
    T -- Tidak --> U[Tampilkan status media unavailable]
    T -- Ya --> V[Tampilkan materi dalam satu learning unit]
    U --> W{PB-14 tersedia dan pengguna login?}
    V --> W
    W -- Ya --> X[Kirim event aktivitas ke PB-14]
    W -- Tidak --> Y[Konten tetap dapat dipelajari; progress tidak disimpan PB-11]
    X --> Z[Pengguna dapat mengulang atau memilih unit lain]
    Y --> Z
    Z --> AA([Selesai])
    K --> AA
    Q --> AA
```

## 12. Referensi dan Traceability

| Referensi | Penggunaan dalam User Flow |
|---|---|
| Master Product Backlog PB-11 | Tujuan utama akses gratis tanpa batas atas artikel dan video Level 1. |
| PRD §5.4.A | Daftar materi Foundation dan aturan gratis/unlimited. |
| PRD §5.4 Prinsip penyajian | Satu learning unit dapat mencakup artikel dan video. |
| PRD §7.3 BR-11 | Tidak ada subscription/kuota untuk Level 1. |
| PRD §7.3 BR-19–BR-20 | Progress milik PB-14 dan konsumsi satu unit terintegrasi. |
| PB-08 UF/DT | Entry point personalized path menggunakan `learning_unit_id`. |
| PB-09 UF/DT | Article body dan taxonomy dikirim oleh PB-09. |
| PB-10 UF/DT | Video playback/asset delivery dikirim oleh PB-10. |
| PB-14 | Event dan progress/assessment. |
| PB-30 | RBAC editorial, audit, dan disclosure. |

## 13. Catatan Implementasi untuk Role Terkait

### Backend Developer

- Buat API katalog/detail berdasarkan `learning_units` dan versi published aktif.
- Pisahkan `access decision` Level 1 dari authentication policy; jangan menganggap `FULL_ACCESS` berarti user selalu anonim atau selalu wajib login.
- Jangan memanggil subscription/paid entitlement service untuk Level 1.
- Gunakan exact version references ke PB-09/PB-10 dan revalidasi status sebelum mengirim body/stream.
- Tidak ada per-user quota, consumption ledger, progress, atau completion pada PB-11.

### Database Developer

- Terapkan FK `learning_path_template_items.learning_unit_id` PB-08 ke `learning_units.id` yang didefinisikan di PB-11.
- Terapkan satu versi published aktif per unit dan unique display order per unit version.
- Gunakan check bahwa satu row content mapping hanya menunjuk satu dari article version atau video version.
- Jangan menyimpan body artikel/file video dalam tabel PB-11.

### Frontend Developer

- Tampilkan semua unit published dengan level `LEVEL_1`.
- Jangan menampilkan paywall, quota count, countdown, atau purchase prompt di Foundation Learning.
- Susun artikel/video dari satu unit berdasarkan `display_order`.
- Tampilkan status unavailable per media bila partial availability diperbolehkan.
- Jangan membuat status completed berdasarkan klik; gunakan PB-14.

### QA / Tester

- Uji all package classes, subscription expired, repeat access, no limit, no timer, no purchase, dan no quota decrement.
- Uji unit article-only, video-only, dan mixed.
- Uji invalid published status, archived version, level mismatch, broken media ref, duplicate content mapping, dan concurrent publication.
- Uji bahwa kegagalan PB-08/PB-14 tidak menutup Level 1 dan kegagalan PB-09/PB-10 tidak membuka konten yang tidak valid.

### Product Owner / Domain Reviewer / Compliance

- Putuskan akses anonim Level 1 versus login-required, tanpa mengubah free/unlimited entitlement.
- Finalisasi komposisi dan urutan kurikulum Foundation.
- Setujui content-review workflow, source/disclaimer, sponsorship disclosure, dan aturan reuse media pada lebih dari satu learning unit.
