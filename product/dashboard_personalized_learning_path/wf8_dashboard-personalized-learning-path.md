# WF-08: Dashboard & Personalized Learning Path

**PB:** PB-08 · **Referensi:** US-08, UF-08, DT-08, PRD v1.0, Brand Guideline OrcaPedia
**Mockup pasangan:** `mo8_dashboard-personalized-learning-path.html`

---

## 1. User Goal

> Sebagai pengguna terdaftar, saya ingin melihat sekilas posisi belajar saya (profil, progres, kuota, paket) dan langsung tahu materi apa yang sebaiknya dibuka berikutnya.

| Pertanyaan pengguna | Jawaban di layar | Sumber (bukan PB-08) |
|---|---|---|
| Saya sedang di mana? | Kartu Progres belajar | PB-14 |
| Profil saya apa? | Kartu Profil (risiko dan kesiapan terpisah) | PB-06 / PB-07 |
| Belajar apa sekarang? | Kartu Lanjut belajar + Jalur belajarmu | Template PB-08 + PB-14 |
| Masih boleh buka materi? | Kartu Kuota Level 2 + Paket | PB-12 / PB-15 / PB-20 / PB-21 |

**Prinsip desain:** satu layar, satu aksi utama (tombol "Lanjutkan / Mulai belajar"). Dashboard hanya menampilkan, tidak menghitung ulang kuota, progres, atau entitlement.

---

## 2. Informasi Arsitektur (IA)

```
Dashboard (/dashboard)  [butuh sesi valid PB-03]
├── Header sapaan + penanda "Diperbarui {generated_at}"
├── Banner status data parsial (kondisional)
├── Baris 1 (ringkasan)
│   ├── Kartu Profil        → Lihat hasil (PB-07) | Mulai asesmen (PB-05)
│   ├── Kartu Progres       → agregat PB-14
│   └── Kartu Lanjut belajar→ CTA ke learning unit
├── Baris 2
│   ├── Jalur belajarmu (2/3 lebar): daftar urut learning unit
│   └── Kolom kanan (1/3): Kuota Level 2, Paket langganan
└── Footer disclaimer kepatuhan
Navigasi: Dashboard · Pusat Edukasi · Profil Risiko · Katalog Produk · Paket Langganan · Akun
```

**Aturan urutan konten (atas ke bawah):** aksi berikutnya, lalu konteks, lalu status akses, lalu disclaimer.

---

## 3. Layout ASCII

### 3.1 Desktop (≥1024px)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ [DATA SIMULASI]  Skenario pengguna: [ v ]                                     │ demo bar
├───────────┬──────────────────────────────────────────────────────────────────┤
│ SIDEBAR   │ Halo, Sari                         ⏱ Diperbarui … · Data simulasi │
│ navy 256px│ Lanjutkan perjalanan belajarmu hari ini.                          │
│           │                                                                   │
│ [Logo     │ ┌─ Profil kamu ──┐ ┌─ Progres belajar ┐ ┌─ Lanjutkan belajar ──┐ │
│  reverse] │ │ Profil risiko  │ │   ( 33% )        │ │ (navy)               │ │
│           │ │  Moderat       │ │ 2 dari 6 materi  │ │ Mengenal Fund Fact   │ │
│ ▣ Dashbrd │ │ Kesiapan       │ │ selesai          │ │ Sheet                │ │
│ ○ Edukasi │ │  Siap Berinv.  │ │                  │ │ [Level 1] Gratis     │ │
│ ○ Profil  │ │ catatan edukatif│ │                  │ │ [ ▶ Lanjutkan ]      │ │
│ ○ Katalog │ └────────────────┘ └──────────────────┘ └──────────────────────┘ │
│ ○ Paket   │                                                                   │
│           │ ┌─ Jalur belajarmu  (LP-GENERAL · v2) ──────┐ ┌─ Kuota Level 2 ─┐ │
│ [disclaim]│ │ ✔ 1 Jenis Reksa Dana …   Level 1  Selesai │ │ [■][□][□]  1/3  │ │
│ (SW) Akun │ │ │                                         │ │ atau countdown  │ │
│           │ │ ● 3 Mengenal FFS  [Berikutnya]            │ └─────────────────┘ │
│           │ │ │   alasan edukatif · ⏲ Kuota L2 (1)      │ ┌─ Paket ─────────┐ │
│           │ │ ○ 4 Kinerja & Benchmark  Level 2          │ │ [Free]          │ │
│           │ │ ○ 5 Expense Ratio                         │ │ Kredit L3: …    │ │
│           │ │ Lihat jalur lengkap (6 materi) ⌄          │ │ FFS Lab: …      │ │
│           │ └───────────────────────────────────────────┘ │ [Bandingkan]    │ │
│           │                                               └─────────────────┘ │
│           │ ┌ 🛡 Disclaimer: edukatif, bukan nasihat investasi … ─────────────┐ │
└───────────┴──────────────────────────────────────────────────────────────────┘
```

### 3.2 Mobile (<1024px, referensi 375px)

```
┌─────────────────────────────┐
│ [Logo horizontal]       (SW)│ sticky header
├─────────────────────────────┤
│ Halo, Sari                  │
│ Lanjutkan perjalanan …      │
│ ⏱ Diperbarui … Data simulasi│
│ ┌ Lanjutkan belajar ───────┐│ ← naik ke atas di mobile? lihat catatan
│ ┌ Profil kamu ─────────────┐│
│ │ Risiko │ Kesiapan        ││
│ ┌ Progres (ring) ──────────┐│
│ ┌ Jalur belajarmu ─────────┐│
│ │ ✔ … / ● … / ○ …          ││
│ ┌ Kuota Level 2 ───────────┐│
│ ┌ Paket langganan ─────────┐│
│ ┌ 🛡 Disclaimer ───────────┐│
├─────────────────────────────┤
│ ▣Dashboard ○Belajar ○Katalog ○Akun │ bottom nav (thumb zone)
└─────────────────────────────┘
```

> **Catatan implementasi mobile:** mockup memakai urutan DOM yang sama dengan desktop (Profil, Progres, Lanjut belajar). Rekomendasi tahap berikutnya: pada mobile, pindahkan kartu **Lanjut belajar** ke posisi pertama agar aksi utama berada di layar pertama tanpa scroll.

---

## 4. Daftar Komponen UI

| # | Komponen | Isi / perilaku | Data (sumber) | Catatan |
|---|---|---|---|---|
| C1 | Sidebar (desktop) | Logo reverse, 5 menu, catatan kepatuhan, akun | PB-03 | Latar `#0F172A` |
| C2 | Header mobile | Logo horizontal full color, avatar | PB-03 | Tinggi 56px |
| C3 | Bottom nav (mobile) | 4 tab, aktif berwarna Teal | – | Target sentuh ≥44px |
| C4 | Greeting + freshness | Sapaan, `generated_at`, label data simulasi | PB-08 | AC-23, BR-37 |
| C5 | Status banner | Muncul bila ada kartu gagal | PB-08 | AC-22 |
| C6 | **Kartu Profil** | Dua atribut **terpisah**: Profil risiko dan Kesiapan finansial | PB-06 / PB-07 | AC-04; kesiapan "Belum Siap" memakai Amber |
| C7 | **Kartu Progres** | Ring persen + "X dari Y materi" | PB-14 | AC-12, AC-13: gagal tidak jadi 0% |
| C8 | **Kartu Lanjut belajar** | Materi terakhir/berikutnya, level, label akses, CTA | PB-14 + template | CTA menuju modul materi |
| C9 | **Jalur belajar** | Timeline berurut: nomor/centang, judul, alasan edukatif, label level, label akses, status | Template PB-08 + PB-14 | AC-09–11; kode dan versi template ditampilkan |
| C10 | Toggle jalur | "Lihat jalur lengkap" / "Ringkas jalur" | – | Default 4 item (keputusan PO #7) |
| C11 | **Kartu Kuota Level 2** | 3 ikon kuota + angka, atau countdown, atau "Unlimited" | PB-12 | AC-14, AC-15; countdown berasal dari `reset_at` |
| C12 | **Kartu Paket** | Nama paket, masa aktif, kredit Level 3, sesi FFS Lab | PB-15/20/21 | AC-16, AC-17 |
| C13 | Skeleton | Placeholder per kartu saat memuat | – | |
| C14 | Footer disclaimer | Teks kepatuhan tetap terlihat | PB-30 | Caption 12px, medium |
| C15 | Toast | Konfirmasi navigasi/aksi | – | Hanya di prototipe |

**Token visual (Brand Guideline):** Navy `#0F172A` · Teal `#0D9488` · Aqua `#80CBC4` · Amber `#F59E0B` · Off-White `#F9FAFB` · Border `#E2E8F0` · Plus Jakarta Sans (heading) · Inter (isi, `tabular-nums` untuk semua angka) · grid 8pt.

**Logo:** gambar diambil langsung dari `LOGO_ORCA_OPT.jpeg` (latar dibuat transparan tanpa mengubah bentuk). Sidebar gelap memakai **Reverse Logo**, header mobile memakai **Horizontal Main Logo**, favicon memakai **Brandmark**. Lebar tampil di atas minimum (horizontal ≥120px, brandmark ≥28px).

---

## 5. Interactive States

### 5.1 Default (Free, profil lengkap, skenario 1)
Profil Moderat + Siap Berinvestasi; progres 2/6; kartu Lanjut belajar menunjuk "Mengenal Fund Fact Sheet"; kuota 1/3; paket Free; kredit Level 3 "Preview saja"; FFS Lab "Tidak termasuk paket".

### 5.2 Logged-in (kondisi wajib, AC-01/02)
Dashboard hanya render jika sesi valid.
- **Sesi tidak valid:** arahkan ke Login (PB-03) dengan pesan *"Sesimu telah berakhir. Masuk lagi untuk melanjutkan belajar."* Tidak ada data personal yang tampil.
- **Subscriber (skenario 5, Premium):** kuota menjadi "Unlimited", label akses Level 3 "Termasuk Premium", tanpa countdown, tanpa dorongan upgrade.

### 5.3 Varian kondisi data

| Skenario | Perubahan tampilan | AC |
|---|---|---|
| **Belum asesmen** | Kartu Profil berisi empty state + CTA "Mulai asesmen"; jalur memakai template umum | AC-05, AC-08 |
| **Belum Siap Berinvestasi** | Kesiapan berlatar Amber; jalur `LP-READINESS` (dana darurat, kewajiban, risiko-horizon); **tanpa CTA pembelian produk** | AC-06 |
| **Kuota Level 2 habis** | Panel Amber + countdown `HH:MM:SS` dari `reset_at`; materi Level 1 tetap gratis; CTA berubah "Lihat info kuota" (tidak ada upgrade paksa) | AC-14, AF-05 |
| **Partial failure** | Banner Amber; kartu Progres menjadi error card dengan "Muat ulang" (tidak menampilkan 0%); kredit Level 3 "Belum dapat dimuat"; FFS Lab "Belum terintegrasi" | AC-13, AC-22 |
| **Loading** | Skeleton per kartu (±700ms di mockup) | AC-24 |
| **Stale** (produksi) | Penanda "Data mungkin belum terbaru" pada kartu terkait | AC-27 |

### 5.4 Alert / Disclaimer
- Footer disclaimer tampil di semua kondisi (tidak dapat ditutup).
- Kartu Profil: catatan *"Hasil ini membantu menyusun materi belajar, bukan penilaian resmi APERD maupun nasihat investasi."*
- Item jalur berlabel Level 3: *"Berbayar · ada preview"*; klik hanya membuka preview, hak akses tetap diperiksa server (AC-18).

### 5.5 Interaksi
| Aksi | Hasil |
|---|---|
| Klik item jalur / CTA | Menuju halaman materi; modul tujuan memeriksa entitlement dan mencatat progres |
| "Lihat jalur lengkap" | Memperluas dari 4 ke seluruh item |
| "Muat ulang" (error card) | Memanggil ulang hanya komponen yang gagal |
| Ganti skenario (demo bar) | Memuat ulang dashboard dengan data simulasi lain |
| Fokus keyboard | Cincin fokus Teal 2px di semua elemen interaktif |

---

## 6. Copywriting (Bahasa Indonesia)

| Elemen | Teks |
|---|---|
| H1 | Halo, {nama} |
| Subjudul default | Lanjutkan perjalanan belajarmu hari ini. |
| Subjudul belum asesmen | Selesaikan asesmen kapan pun siap. Jalur umum sudah menunggumu. |
| Subjudul belum siap | Belajar pelan-pelan itu langkah yang baik. Mulai dari fondasinya. |
| Empty state profil | Asesmen profil risiko belum selesai |
| Deskripsi empty | Dua pertanyaan singkat tentang tujuan dan jangka waktu membantu kami menyusun jalur belajarmu. Sambil menunggu, jalur umum sudah tersedia. |
| CTA asesmen | Mulai asesmen |
| Penjelasan Belum Siap | Tidak masalah. Jalurmu kini berfokus pada dana darurat dan pemahaman risiko lebih dulu. |
| CTA materi | Lanjutkan · Mulai belajar · Lihat info kuota |
| Kuota habis | Kuota habis. Kuota kembali tersedia dalam {HH:MM:SS}. Materi Level 1 tetap gratis dan bisa dibaca kapan saja. |
| Error progres | Progres belajar belum dapat dimuat. Kami tidak menampilkan angka agar tidak menyesatkan. Materi lain tetap bisa dibuka. |
| Banner parsial | Sebagian data belum dapat dimuat. Kartu yang bermasalah ditandai jelas; kami tidak mengganti data yang hilang dengan angka perkiraan. |
| Label akses | Gratis · Kuota Level 2 (n tersisa) · Unlimited · Berbayar · ada preview · Termasuk Premium |
| Disclaimer | Seluruh konten di dashboard ini bersifat edukatif dan bukan nasihat investasi, rekomendasi beli atau jual, maupun penilaian resmi APERD. Kinerja masa lalu tidak menjamin kinerja masa depan. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. |

**Nada:** membumi, menenangkan, bebas jargon, tidak menjanjikan hasil. Hindari kata "wajib beli", "cocok untukmu membeli", "untung", dan warna merah untuk peringatan (gunakan Amber).

---

## 7. Data Simulasi di Mockup

| Item | Nilai simulasi | Catatan |
|---|---|---|
| Pengguna | Sari Wulandari | Fiktif, berlabel simulasi |
| Template | `LP-GENERAL v2`, `LP-READINESS v1` | Contoh template berversi (DT-08) |
| Learning unit | 6 per template, topik RDPU/RDPT/Campuran/Saham, FFS, biaya, volatilitas | Topik edukasi, **bukan** produk nyata |
| Kuota Level 2 | 3 unit/5 jam; countdown mulai 04:12:09 | Dihitung "layanan sumber" (mock), bukan di UI |
| Paket | Free, Basic, Premium | Harga tidak ditampilkan di PB-08 |

**Tidak ada** nama produk reksa dana, angka NAB/kinerja, ranking, atau CTA pembelian di dashboard ini (AC-26). Fitur katalog menjadi lingkup PB-24 dst.

---

## 8. Checklist Kepatuhan Desain

- [x] Risiko dan kesiapan finansial dua atribut terpisah (AC-04)
- [x] Gagal muat tidak ditampilkan sebagai 0 (AC-13, AC-22)
- [x] Tidak ada CTA beli/jual atau klaim return (AC-26)
- [x] Alasan item jalur bersifat edukatif (AC-11)
- [x] Hak akses tidak diberikan oleh UI (AC-18)
- [x] Data simulasi berlabel (BR-37)
- [x] Warna peringatan memakai Amber, bukan merah
- [x] Angka memakai `tabular-nums`
- [x] Responsif, fokus keyboard terlihat, `prefers-reduced-motion` dihormati

## 9. Keputusan Terbuka (dari US-08 §9.2)

Rumus progres (per level atau keseluruhan), jumlah item default pada dashboard (mockup: 4), urutan prioritas template, kebijakan assignment ulang, serta apakah kredit Level 3 dan sesi FFS Lab tampil pada dashboard awal. Mockup mengasumsikan: progres keseluruhan jalur, 4 item default, dan kedua benefit tampil dengan status "belum terintegrasi" bila sumber belum siap.
