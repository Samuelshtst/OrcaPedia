# WF1 — PB-01 Landing Page & Navigation

## 1. User Goal
| Persona | Tujuan di landing page | CTA utama |
|---|---|---|
| Raka (Beginner) | Paham dulu, tidak takut salah klik | Cek Kesiapan Finansial |
| Nadia (Developing) | Tahu cara belajar Level 2 & biaya | Buka Materi Level 2 |
| Dimas (Advanced) | Menilai kedalaman analitis | Lihat Orca FFS Lab |
| Siti (Comparer) | Lihat sumber data & ketersediaan APERD | Bandingkan APERD |
| Budi (B2B) | Menilai netralitas program edukasi | Ajukan Kemitraan Edukasi |

## 2. Arsitektur Informasi
```
Navbar: Logo | Belajar | Cek Kesiapan | Bandingkan APERD | Langganan | Untuk Institusi | Masuk · Daftar Gratis
Halaman: Hero > Pilar Kepercayaan > Jalur Belajar L1-L3 > Cek Kesiapan > Preview Perbandingan APERD > Langganan > B2B > Footer + Disclaimer
```

## 3. Logo (WAJIB sesuai gambar `LOGO_ORCA_OPT.jpeg`)
| Lokasi | Varian | Aturan |
|---|---|---|
| Navbar | Horizontal Main Logo (latar terang) | tinggi 32-36px (lebar >=120px), ruang bebas 1X |
| Hero | Logomark + Sonar Ripple (opasitas rendah) | tanpa shadow pada logo |
| Footer | Reverse Logo di `#0F172A` | orca putih, `Pedia` teal |
| Favicon | Logomark | 16-32px, ruang bebas 0.5X |

## 4. Layout ASCII
**Desktop (>=1024px)**
```
+--------------------------------------------------------------------+
| OrcaPedia tidak menghimpun dana & bukan penjual efek (strip navy)  |
| [LOGO]  Belajar  Kesiapan  Bandingkan  Langganan  Institusi  [Masuk][Daftar] |
+--------------------------------------------------------------------+
| Platform edukasi, bukan penjual efek      |      ((  (( LOGOMARK )) ))  |
| H1 Paham Reksa Dana Sebelum Melangkah.    |      [kartu progres L1]     |
| Sub-copy + tooltip NAB                    |                             |
| [Cek Kesiapan Finansial] [Mulai Level 1]  |                             |
+--------------------------------------------------------------------+
| [Edukatif]        [Netral]         [Transparan Risiko]             |
+--------------------------------------------------------------------+
| [Level 1 Foundation] [Level 2 + Kuota 2/3] [Level 3 Advanced]      |
+--------------------------------------------------------------------+
| Cek Kesiapan: 3 pertanyaan Ya/Belum   | Hasil (teal / amber)       |
+--------------------------------------------------------------------+
| Tabs: Semua RDPU RDPT Campuran Saham  Urutkan: [v]                 |
| Produk | Expense Ratio | Min. Beli | Ketersediaan APERD | Diperbarui |
+--------------------------------------------------------------------+
| [Free] [Basic] [Plus*] [Premium]  Perpanjangan Manual              |
+--------------------------------------------------------------------+
| B2B (navy): value prop + [Ajukan Kemitraan Edukasi]                |
+--------------------------------------------------------------------+
| Footer (reverse logo) + disclaimer kepatuhan                       |
+--------------------------------------------------------------------+
```
**Mobile (<768px)**
```
+------------------------+
| strip disclaimer       |
| [LOGO]          [=]    |
|------------------------|
| H1                     |
| Sub-copy               |
| [Cek Kesiapan]  (full) |
| [Mulai Level 1] (full) |
| (( LOGOMARK ))         |
| Pilar (1 kolom)        |
| Level 1 / 2 / 3 stack  |
| Cek Kesiapan           |
| Tabel (scroll-x)       |
| Paket (stack)          |
| B2B > Footer           |
+------------------------+
```

## 5. Komponen UI
Top disclaimer strip; Sticky Navbar (+ hamburger, `aria-expanded`); Hero (badge, H1, CTA ganda, trust micro-copy, tooltip glossary); Kartu pilar; Kartu level + Quota Meter + Countdown; Readiness Checker; Tabs filter + Sort + tabel perbandingan (chip status 3 kondisi); Kartu paket + lencana manual renewal; Modal B2B (`<dialog>`, Esc untuk tutup); Footer; Demo state switch (Tamu/Login).

## 6. State Interaktif
| State | Perilaku |
|---|---|
| Default (Tamu) | Navbar: Masuk + Daftar Gratis; CTA hero: Cek Kesiapan |
| Logged-in | Navbar: tombol Lanjutkan Level 1 + avatar; hero menampilkan progres modul |
| Quota 2/3 -> 1/3 | Meter teal, tombol simulasi buka materi |
| Quota 0/3 (Locked) | Panel Warm Amber, countdown real-time, CTA Basic Rp5.000/bln; Level 1 tetap terbuka |
| Readiness: Siap | Panel teal, arahkan ke katalog |
| Readiness: Belum Siap | Banner Amber (bukan merah), arahkan ke modul Dana Darurat |
| APERD status | Available (teal, aktif) / Pending Verification (amber, tidak diklaim tersedia) / Not Available (abu-abu) |
| Alert/Disclaimer | Strip atas, label SIMULASI pada data, footer kepatuhan |
| Error form B2B | Validasi native + pesan di bawah field; sukses -> konfirmasi |

## 7. Copywriting (ID)
- H1: **Paham Reksa Dana Sebelum Melangkah.**
- Sub: "Belajar dari nol, cek kesiapan finansialmu, lalu bandingkan produk dari berbagai APERD berizin OJK. Tanpa jargon, tanpa janji untung pasti."
- Trust: "Tanpa unggah KTP" · "Tanpa potong saldo" · "Tidak menghimpun dana"
- Quota habis: "Kuota gratis habis (0/3). Reset dalam 04:58:12. Level 1 tetap terbuka."
- Belum siap: "Belum Siap Berinvestasi. Tidak apa-apa, mulai dari modul Dana Darurat."
- Langganan: "Perpanjangan Manual — Tidak Ada Auto-Debit Otomatis"
- Disclaimer: "Kinerja masa lalu tidak menjamin kinerja masa depan." / "OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek."

## 8. Rasionale UX
1. Progressive disclosure: hero hanya satu keputusan (kesiapan atau belajar); metrik kompleks ada di bawah.
2. Amber sebagai pengganti merah untuk guardrail, agar tidak memicu kecemasan.
3. Kuota & countdown jujur, tidak ada paywall mendadak.
4. Provenance (sumber + tanggal) di setiap data produk; label SIMULASI selama data belum live.
5. Angka memakai `tabular-nums`; target sentuh >=44px; navigasi keyboard penuh; skeleton loader saat data live (belum diperlukan pada mockup statis).
6. Catatan: rincian fitur paket Premium bersifat placeholder, sesuaikan dengan PRD.
