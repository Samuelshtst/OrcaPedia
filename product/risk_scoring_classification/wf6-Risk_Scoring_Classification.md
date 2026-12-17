# WF6 — PB-06 Risk Scoring & Classification

## 1. User Goal & Keputusan Desain
PB-06 adalah **engine** (hitung skor, tetapkan satu kategori Konservatif/Moderat/Agresif, simpan jejak audit). Per dokumen UF-06, **hasil final ditampilkan di PB-07**, bukan di PB-06. Maka UI PB-06 terdiri dari dua permukaan:

| Permukaan | Pengguna | Tujuan | Yang **tidak** boleh tampil |
|---|---|---|---|
| A. Status Pemrosesan (publik-login) | Registered User | Tahu jawabannya sedang/sudah diproses, tanpa cemas | Skor parsial, kategori default/sementara, status kesiapan, rekomendasi produk |
| B. Konsol Operasional (internal, terhubung PB-30) | Admin / Compliance / PO | Memantau job, memvalidasi ruleset, menelusuri rincian skor | Edit ruleset PUBLISHED, jawaban mentah di log umum |

Semua angka bobot, skala, dan ambang pada mockup adalah **fixture simulasi**, bukan metodologi resmi (gate produksi US-06 bagian 9).

## 2. Arsitektur Informasi
```
PB-05 Terkirim > A. Status Pemrosesan > (selesai) > Halaman Hasil Profil (PB-07)
  Cabang A: lambat/retry | konfigurasi belum siap | gagal engine | draf belum dikirim
B. Konsol Operasional: [Monitor Job] [Ruleset] [Detail Hasil]
  Ruleset: DRAFT > UNDER_REVIEW > PUBLISHED > ARCHIVED (PUBLISHED immutable; ubah = versi baru)
```

## 3. Logo (identik PB-01 s.d. PB-05, dari `LOGO_ORCA_OPT.jpeg`)
Header: Horizontal Main Logo (tinggi 32-36px, lebar >=120px). Favicon: logomark. Tanpa efek, tanpa ubah proporsi.

## 4. Layout ASCII
**A. Desktop**
```
+--------------------------------------------------------------------+
| [LOGO]                              [Pengguna | Operator]    (R)   |
+--------------------------------------------------------------------+
|        Memproses jawabanmu        ID attempt RPA-482910 (simulasi)  |
|        (v) Jawaban diterima & terkunci                              |
|        (v) Memeriksa kelengkapan dan aturan                         |
|        (o) Menghitung penilaian ...                                 |
|        ( ) Menyiapkan hasil                                         |
|        [Banner Amber: lambat / belum siap / gagal]                  |
|        [Lihat hasil profil]  (aktif saat selesai, menuju PB-07)     |
|        Bukan asesmen resmi APERD & bukan nasihat investasi          |
+--------------------------------------------------------------------+
```
**B. Desktop (Operator)**
```
| [LOGO] Konsol Operasional PB-06 (SIMULASI)  [Pengguna | Operator]   |
| [Monitor Job] [Ruleset] [Detail Hasil]                              |
| Filter: Semua Berhasil Diproses Gagal Konfigurasi-belum-siap        |
| Attempt | Ruleset | Status | Waktu | Aksi [Retry]                   |
| --- Ruleset: status, metode, skala, bobot, band 0-100 [###|###|###] |
| Checklist: mapping 6/6 | 3 band | gap/overlap | immutable           |
```
**Mobile**
```
+----------------------+  +----------------------+
| [LOGO]    [P|O]      |  | Ruleset RS-1.0       |
| Memproses jawabanmu  |  | [UNDER_REVIEW]       |
| (v)(v)(o)( ) steps   |  | Band [====|====|===] |
| [Banner]             |  | K: 0-39  M: 40-69 ...|
| [Lihat hasil]        |  | Checklist validasi   |
+----------------------+  +----------------------+
```

## 5. Komponen UI
Header + sakelar tampilan Pengguna/Operator; Stepper status (4 langkah); Banner (Amber); Tombol "Cek status lagi"; Tab operator; Tabel job + chip status + tombol Retry; Kartu ruleset + chip status; Editor band (input min/maks) + bar skala + checklist validasi; Tabel kontribusi per aspek; Toast; Panel Demo.

## 6. State Interaktif
| State | Perilaku |
|---|---|
| Default/Logged-in | Stepper berjalan: diterima > memeriksa > menghitung > menyiapkan (AC-01) |
| Selesai | "Penilaian selesai", tombol ke PB-07; tanpa skor/kategori di sini |
| Lambat/retry (AC-16/21) | Banner Amber "lebih lama dari biasa, jawabanmu aman, dicoba otomatis" |
| Konfigurasi belum siap (AC-06/08) | "Penilaian belum tersedia", tanpa hasil sementara, job SCORING_CONFIGURATION_NOT_READY |
| Gagal engine (AC-21) | Tanpa kategori pengganti; tombol Cek status lagi |
| Draf (AC-02) | "Kirim asesmen dulu" + tautan ke PB-05 |
| Event ganda (AC-16/17) | Tidak ada hasil ganda (toast) |
| Operator: band tidak valid (AC-12) | Daftar skor tanpa band (gap) / lebih dari satu band (overlap); tidak bisa ditandai siap ditinjau |
| Operator: Retry | Idempoten; berhasil mengubah status, tanpa duplikat |
| Alert/Disclaimer | Label SIMULASI, disclaimer edukasi, catatan bahwa konsol internal |

## 7. Copywriting (ID)
- H1: **Memproses jawabanmu** · "Jawabanmu sudah terkunci dan aman. Biasanya selesai dalam hitungan detik."
- Langkah: "Jawaban diterima" / "Memeriksa kelengkapan dan aturan" / "Menghitung penilaian" / "Menyiapkan hasil"
- Selesai: "Penilaian selesai. Hasil profilmu ditampilkan di halaman hasil."
- Lambat: "Prosesnya lebih lama dari biasanya. Jawabanmu tetap aman dan akan dicoba lagi otomatis."
- Belum siap: "Penilaian belum tersedia saat ini. Tim kami sedang menyiapkan aturan penilaian. Jawabanmu tetap tersimpan."
- Gagal: "Penilaian belum dapat diselesaikan. Tidak ada hasil sementara yang ditampilkan. Coba cek status lagi sebentar lagi."
- Draf: "Selesaikan dan kirim asesmen dulu agar bisa diproses."
- Disclaimer: "Alat personalisasi edukasi, bukan pengganti asesmen resmi APERD dan bukan nasihat investasi."
- Operator: "Data fixture simulasi, bukan metodologi resmi." / "Ruleset PUBLISHED tidak bisa diedit. Buat versi baru."
- Footer: "OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek."

## 8. Rasionale UX & Kepatuhan
1. Pemisahan ketat: kategori risiko tidak muncul di sisi pengguna PB-06 (RSC-BR-04/09, BR-08).
2. Status berbasis langkah menurunkan kecemasan Raka; Amber, bukan merah.
3. Validator band menegakkan "tepat satu band per skor" (AC-12) sebelum publikasi.
4. Retry idempoten dan hasil historis tidak berubah saat ruleset baru terbit (AC-16, AC-18).
5. Menunggu keputusan PO: formula, bobot, skala, ambang, batas inklusif/eksklusif, aturan retake/re-scoring, serta pihak yang menyetujui ruleset.
6. Konsol operator hanya prototipe; fungsi admin penuh milik PB-30.
7. Target sentuh >=44px, navigasi keyboard, `tabular-nums` pada angka skor/waktu.
