# WF-13: Level 3 — Advanced Learning

**PB:** PB-13 · **Referensi:** US-13, UF-13, DT-13, PRD v1.0 (§5.4 C, §5.5), Brand Guideline OrcaPedia
**Mockup pasangan:** `mo13_level-3-advanced-learning.html`
**Hubungan:** memakai learning unit kanonis PB-11, artikel PB-09, video PB-10. Entitlement dibaca dari PB-16 (pembelian satuan/My Library) dan PB-20 (Premium/kredit Plus); benefit paket dari PB-15. Progres, kuis, dan completion milik PB-14.

---

## 1. User Goal

| Aktor | Tujuan |
|---|---|
| **Pengunjung / Free** | Menilai kualitas materi lanjutan lewat preview terbatas, lalu memahami cara membukanya tanpa harga atau batas yang disamarkan. |
| **Basic** | Membeli unit yang dibutuhkan (Rp5.000 per unit, harga rencana awal dari PB-16). Basic **tidak** membuka Level 3 otomatis. |
| **Plus** | Memakai 3 kredit per periode dengan sadar: tahu sisa, masa berlaku, dan bahwa kredit tidak rollover. |
| **Premium** | Membuka semua unit Level 3 tanpa kredit atau pembelian. |
| **Content Manager / Reviewer / Compliance** | Mengatur preview per unit, menyetujui batas di atas baseline, dan menarik materi bermasalah tanpa menghapus hak pembelian pengguna. |

**Pesan utama:** *"Coba preview dulu, buka dengan cara yang jelas."* Setiap unit adalah **satu item** (artikel + video) untuk pembelian maupun kredit.

**Batas lingkup:** PB-13 tidak memproses pembayaran, tidak mengelola kredit atau langganan, tidak menyimpan progres atau jawaban kuis, dan tidak menyediakan FFS Lab/simulator (PB-21–PB-23). Seluruh keputusan akses dikonfirmasi **server-side** dan bersifat *fail-closed*.

---

## 2. Informasi Arsitektur (IA)

```
Advanced (Level 3)
├── Katalog Advanced (/advanced)
│   ├── Hero (label Advanced · Berbayar; "satu unit = satu pembelian/kredit")
│   ├── Panel Hak Akses (berubah per kondisi: Visitor | Free | Basic | Plus | Premium | Berakhir | Gangguan)
│   ├── Filter topik (8 topik) + filter akses (Semua | Terbuka untukku | Terkunci)
│   └── Kartu Unit → Detail
├── Detail Unit (/advanced/{LU-xx})
│   ├── Header: Advanced · Berbayar · topik · status akses
│   ├── Tujuan pembelajaran
│   ├── Artikel (penuh | preview n% + gerbang)
│   ├── Video (penuh | preview n detik + gerbang)
│   ├── Kuis unit (terkunci pada preview; tanpa kunci jawaban)
│   └── Sidebar: Akses unit ini (aksi sesuai paket) · Tentang unit · Disclaimer
└── Konfigurasi Preview (/advanced/preview-config)   [Content Manager / Reviewer, RBAC PB-30]
    ├── Daftar unit + pengaturan preview + status usulan
    ├── Modal: Ubah preview (aktif, % artikel, detik video, alasan wajib)
    ├── Aksi reviewer: Setujui / Tolak usulan · Tarik (compliance) / Tayangkan kembali
    └── Panel Audit (nilai sebelum → sesudah, alasan)
Modal lintas-modul (simulasi): Pakai 1 kredit (PB-20) · Beli unit (PB-16)
```

**Urutan evaluasi akses penuh (server):**

```
dimiliki (PB-16)?  ── ya ──► FULL (tanpa kredit)
      │ tidak
Premium aktif (PB-20)? ─ ya ► FULL (tanpa kredit)
      │ tidak
Plus aktif + kredit tersedia (PB-20)? ─ ya ► redeem atomik 1 kredit/unit/periode ► FULL
      │ tidak
PREVIEW saja + opsi sesuai paket
```

---

## 3. Layout ASCII

### 3.1 Katalog, Desktop (≥1024px, lebar maks 1200px)

```
┌───────────────────────────────────────────────────────────────────────────┐
│ [DATA SIMULASI] Skenario: [ v ]                                            │
├───────────────────────────────────────────────────────────────────────────┤
│ [Logo horizontal]  ▣ Advanced (Level 3)  ○ Konfigurasi Preview*  (Sari) Plus│
├───────────────────────────────────────────────────────────────────────────┤
│ ┌───────────────────────────────────────────────────────────────────────┐ │
│ │ Level 3 · Advanced · Berbayar                       (sonar ripple)    │ │
│ │ Analisis reksa dana tingkat lanjut                                    │ │
│ │ Setiap unit bisa dicoba lewat preview sebelum kamu memutuskan.        │ │
│ │ Satu unit = satu pembelian atau satu kredit (artikel + video).        │ │
│ └───────────────────────────────────────────────────────────────────────┘ │
│ ┌ 🎫 Paket Plus: 3 kredit per periode ──────────────────────────────────┐ │
│ │ [🎫][🎫][▢]  Sisa 2 dari 3 · berlaku sampai 14 Jan 2027               │ │
│ │ Kredit tidak rollover; akses dari kredit berakhir bersama periode.    │ │
│ └───────────────────────────────────────────────────────────────────────┘ │
│ (Semua topik)(FFS)(Volatilitas)(Konsentrasi)(Benchmark)(Komposisi)(Makro)…│
│ [Semua | Terbuka untukku | Terkunci]                            8 unit    │
│ ┌────────────────┐ ┌────────────────┐ ┌────────────────┐                 │
│ │[✦Advanced][FFS]│ │[✦Advanced][Risk]│ │[✦Advanced][Konsen]│              │
│ │[🔒 Berbayar]   │ │[🎫 Dibuka kredit]│ │[🔒 Berbayar]   │                 │
│ │ Judul          │ │ Judul          │ │ Judul          │                 │
│ │ Ringkasan…     │ │ Ringkasan…     │ │ Ringkasan…     │                 │
│ │ Artikel+Video ±15mnt LU-31        │ │ …              │                 │
│ │ 👁 Preview 20% artikel · 60 dtk video                   │                 │
│ │ [Lihat unit] 1 dari 2 kredit│ │ [Buka materi]  │ │ [Lihat unit]   │      │
│ └────────────────┘ └────────────────┘ └────────────────┘                 │
└───────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Detail Unit, Desktop (kondisi preview)

```
┌───────────────────────────────────────────────────────────────────────────┐
│ ← Advanced (Level 3)                                                       │
│ ┌──────────────────────────────────────────────┐ ┌─────────────────────┐  │
│ │ [✦Advanced][Berbayar][Topik][🔒 Terkunci]    │ │ Akses unit ini      │  │
│ │ Judul unit (36px)                            │ │ ┌─────────────────┐ │  │
│ │ Ringkasan                                    │ │ │ (sesuai paket)  │ │  │
│ │ ┌ Setelah unit ini, kamu bisa ─────────────┐ │ │ │ Basic: Rp5.000  │ │  │
│ │ │ ✓ …                                      │ │ │ │ [Beli unit ini] │ │  │
│ │ └──────────────────────────────────────────┘ │ │ │ Plus: sisa 2/3  │ │  │
│ │ 📄 Artikel (preview 20%)                     │ │ │ [Pakai 1 kredit]│ │  │
│ │ paragraf pembuka … ░░░░ (memudar) ░░░░       │ │ └─────────────────┘ │  │
│ │ ┌ 🔒 Kamu membaca preview ─────────────────┐ │ │ Urutan cek di server│  │
│ │ │ Tidak memakai kredit, tidak membuat      │ │ ├─────────────────────┤  │
│ │ │ pembelian, tidak dicatat sebagai progres │ │ │ Tentang unit ini    │  │
│ │ └──────────────────────────────────────────┘ │ │ LU-31 · topik · …   │  │
│ │ ▶ Video (preview 60 detik)                   │ ├─────────────────────┤  │
│ │ [ 16:9 ▶ ▬▬▬▬ 0:00 / 1:00 ]                  │ │ ▦ Disclaimer edukasi│  │
│ │ 🔒 Kuis unit: tersedia setelah akses penuh   │ │ (sticky)            │  │
│ └──────────────────────────────────────────────┘ └─────────────────────┘  │
└───────────────────────────────────────────────────────────────────────────┘
```

### 3.3 Konfigurasi Preview, Desktop

```
┌───────────────────────────────────────────────────────────────────────────┐
│ Konfigurasi Preview Level 3                                                │
│ Baseline 20% artikel dan 60 detik video. Batas lebih tinggi → reviewer.    │
│ ┌───────────────────────────────────────────────────────────────────────┐ │
│ │ [Tayang][LU-35][Menunggu persetujuan reviewer]                        │ │
│ │ Perubahan Komposisi Portofolio                                        │ │
│ │ Preview: artikel 10% · video 30 dtk (baseline 20% / 60 dtk)           │ │
│ │ Usulan: artikel 30% · video 90 dtk. Alasan: …                         │ │
│ │ [Ubah preview] [Setujui usulan] [Tolak] [Tarik (compliance)]          │ │
│ └───────────────────────────────────────────────────────────────────────┘ │
│ Audit (ke PB-30): 09:41 · LU-35: preview 10%/30dtk → 30%/90dtk · alasan…  │
└───────────────────────────────────────────────────────────────────────────┘
```

### 3.4 Modal Pakai Kredit dan Beli Unit

```
┌────────────────────────────────────────┐   ┌────────────────────────────────────────┐
│ Pakai 1 kredit Plus?                   │   │ Beli unit ini      (simulasi PB-16)    │
│ Judul unit (artikel + video)           │   │ ┌ Judul · LU-31 · 1 item pembelian ──┐ │
│ 🎫 Kredit 2 → 1                        │   │ │ Total                    Rp5.000   │ │
│ 📅 Berlaku sampai 14 Jan 2027, bukan   │   │ └────────────────────────────────────┘ │
│    kepemilikan permanen                │   │ Hasil pembayaran (demo):               │
│ 🚫 Kredit sisa hangus di akhir periode │   │ [Berhasil][Menunggu][Gagal][Kedaluwarsa]│
│ ↻ Buka ulang tidak memakai kredit lagi │   └────────────────────────────────────────┘
│            [Batal] [Ya, pakai kredit]  │
└────────────────────────────────────────┘
```

### 3.5 Mobile (<768px, referensi 375px)

```
┌─────────────────────────────┐        ┌─────────────────────────────┐
│ [Logo horiz.]  [Plus ▣]     │        │ ← Advanced (Level 3)        │
│ Level 3 · Advanced · Berbayar│       │ [Advanced][Berbayar][🔒]    │
│ Analisis tingkat lanjut     │        │ Judul unit (26px)           │
│ ┌ 🎫 Plus: sisa 2/3 ───────┐│        │ ┌ Akses unit ini ────────┐  │ ← dinaikkan di atas konten
│ (Topik)(Topik)→ scroll      │        │ │ [Pakai 1 kredit]       │  │   (rekomendasi)
│ [Semua|Terbuka|Terkunci]    │        │ └────────────────────────┘  │
│ ┌ Kartu 1 kolom ─────────┐  │        │ Tujuan · Artikel preview    │
│ │ …  [Lihat unit]        │  │        │ 🔒 gerbang · Video preview  │
│ └────────────────────────┘  │        │ Kuis (terkunci) · Disclaimer│
└─────────────────────────────┘        └─────────────────────────────┘
```

Mobile: kartu 1 kolom, panel hak akses selebar layar, sidebar turun di bawah konten (**rekomendasi tahap berikut:** pindahkan kartu "Akses unit ini" ke atas artikel agar aksi utama terlihat tanpa scroll), modal penuh lebar, target sentuh ≥36px.

---

## 4. Daftar Komponen UI

| # | Komponen | Perilaku | AC |
|---|---|---|---|
| C1 | Header + **Horizontal Main Logo** | Sticky 64px; tab Advanced; tab Konfigurasi Preview hanya untuk staf; lencana paket | PB-03/PB-30 |
| C2 | Hero Advanced | Label "Level 3 · Advanced · Berbayar", deskripsi, catatan "satu unit = satu pembelian/kredit" | AC-02, AC-05 |
| C3 | **Panel Hak Akses** | 7 varian: Visitor · Free · Basic · Plus (meter 3 kredit + masa berlaku) · Premium · Langganan berakhir (+ unit dibeli tetap terbuka) · Gangguan | AC-15–27, 40 |
| C4 | Filter topik | 8 topik analisis lanjutan | AC-01 |
| C5 | Filter akses | Semua · Terbuka untukku · Terkunci | – |
| C6 | **Kartu unit** | Badge Advanced, topik, **chip status akses**, format, durasi, kode unit, teks ketersediaan preview, tombol, petunjuk harga/kredit | AC-02, 03, 05 |
| C7 | Header detail | Advanced · Berbayar · topik · status akses | AC-02, 03 |
| C8 | Kartu tujuan pembelajaran | Daftar centang | AC-03 |
| C9 | **Artikel preview** | Hanya n% awal yang dikirim, memudar di akhir, diikuti "…" | AC-06, 08, 10 |
| C10 | **Gerbang preview** | Menjelaskan: tanpa kredit, tanpa pembelian, tanpa progres | AC-10–13 |
| C11 | **Video preview** | Pemutar dibatasi n detik; di akhir muncul overlay kunci | AC-07, 08, 33 |
| C12 | Kartu kuis | Terkunci pada preview, tanpa kunci jawaban | AC-14 |
| C13 | **Kartu "Akses unit ini"** | Aksi berubah menurut paket dan status (lihat §5.2); catatan urutan cek server | AC-15–29 |
| C14 | Modal pakai kredit | Ringkasan dampak: sisa, masa berlaku, bukan permanen, hangus, buka ulang tanpa kredit | AC-19–22 |
| C15 | Modal beli unit (simulasi PB-16) | Item satu unit; hasil: Berhasil / Menunggu / Gagal / Kedaluwarsa | AC-28–30 |
| C16 | Status menunggu pembayaran | Konten tetap terkunci; "Cek status" | AC-28 |
| C17 | Sidebar "Tentang unit" + Disclaimer | ID, topik, durasi, label, preview, tanggal; disclaimer selalu terlihat | AC-41 |
| C18 | **Konfigurasi preview** | Kartu per unit, usulan tertunda, aksi per peran | AC-08, 09, 42 |
| C19 | Modal ubah preview | Aktif/nonaktif, % artikel, detik video, alasan wajib | AC-08, 09, 42 |
| C20 | Aksi reviewer | Setujui/Tolak usulan di atas baseline; Tarik/Tayangkan kembali (compliance) | AC-35, 42 |
| C21 | Panel audit | Nilai sebelum → sesudah, alasan, aktor, waktu | AC-42 |
| C22 | Toast | Umpan balik aksi dan event ke PB-14 | AC-36 |

**Token visual:** Navy `#0F172A` · Teal `#0D9488` · Aqua `#80CBC4` · Amber `#F59E0B` · Off-White `#F9FAFB` · Border `#E2E8F0` · Plus Jakarta Sans (judul) · Inter (isi, `tabular-nums` untuk harga, kredit, waktu) · grid 8pt. Amber dipakai untuk label berbayar/terkunci dan peringatan, bukan merah.

**Logo:** aset yang sama dengan PB-08 sampai PB-11, yaitu Horizontal Main Logo full color dari `LOGO_ORCA_OPT.jpeg` (latar transparan, bentuk tidak diubah) di header putih, tinggi 32px. Favicon memakai brandmark.

---

## 5. Interactive States

### 5.1 Default (skenario 2: Free, login)
8 unit Advanced. Semua kartu berchip **Berbayar · terkunci** dengan teks preview. Panel: "Paket Free: preview saja" beserta jalur Basic/Plus/Premium. Harga satuan terlihat di kartu ("Beli satuan Rp5.000").

### 5.2 Logged-in dan hak akses per paket

| Kondisi (skenario) | Panel katalog | Kartu "Akses unit ini" | Hasil |
|---|---|---|---|
| **Visitor** (1) | "Kamu melihat preview" + ajakan masuk | Harga + **Masuk atau daftar** | Preview saja; tidak ada entitlement atas identitas anonim (AC-39) |
| **Free** (2) | Preview saja | Daftar paket: Basic Rp5.000/unit, Plus Rp15.000/bln, Premium Rp30.000/bln + **Lihat paket** | Full tetap terkunci (AC-15) |
| **Basic** (3) | "Beli per unit" | Harga + **Beli unit ini** → modal PB-16 | Tidak otomatis full (AC-16, 17) |
| **Plus** (4) | Meter kredit, sisa 2 dari 3, sampai 14 Jan 2027 | **Pakai 1 kredit** → modal konfirmasi | Redeem atomik; unit yang sudah dibuka tidak memakai kredit lagi (AC-19, 20) |
| **Plus, kredit habis** (5) | Meter kosong | "Kredit periode ini habis, tidak rollover" + Lihat paket Premium | Terkunci (AC-21) |
| **Premium** (6) | "Akses penuh tanpa kredit" | Chip "Termasuk Premium" | Full tanpa pembelian atau kredit (AC-23, 24) |
| **Premium berakhir + 1 unit dibeli** (7) | Banner Amber: akses langganan terkunci; unit dibeli tetap terbuka | Unit dibeli: "Dimiliki · My Library"; lainnya: beli satuan atau perpanjang | AC-26, 27 |
| **Content Manager / Reviewer** (9–10) | Halaman awal ke Konfigurasi Preview | Dapat membuka tampilan pembaca | – |

**Prioritas akses ditampilkan lewat chip:** `Dimiliki · My Library` › `Termasuk Premium` › `Dibuka dengan kredit Plus` (AC-25).

### 5.3 Alert / Disclaimer

| Kondisi | Tampilan | AC |
|---|---|---|
| Preview artikel | Hanya n% awal (default 20%), memudar, gerbang penjelasan | AC-06, 10 |
| Preview video | Dibatasi n detik (default 60); di akhir overlay kunci; seek tidak melewati batas | AC-07, 33 |
| Preview nonaktif (LU-38) | "Preview tidak tersedia"; **tidak ada isi** artikel/video | AC-09 |
| Batas preview lebih rendah (LU-35: 10% / 30 dtk) | Memakai batas yang lebih rendah | AC-08 |
| Kuis pada preview | Terkunci, tanpa kunci jawaban | AC-14 |
| Pembayaran menunggu | "Menunggu pembayaran", konten tetap terkunci | AC-28 |
| Pembayaran gagal / kedaluwarsa | Pesan jelas, tanpa entitlement | AC-30 |
| **Gangguan PB-16/PB-20** (8) | Banner Amber + "Akses belum terverifikasi": full dikunci, preview tetap, **kredit tidak berkurang** | AC-40 |
| Materi ditarik (compliance) | "Sementara tidak tersedia"; hak pembelian tidak dihapus | AC-35 |
| Disclaimer edukasi | Sidebar detail dan catatan katalog, selalu tampil | AC-41 |

### 5.4 Alur transaksi (simulasi)

```
Pakai kredit: [Pakai 1 kredit] ► modal dampak ► [Ya] ► kredit 2→1, unit FULL sampai 14 Jan 2027
              buka ulang ► FULL tanpa kredit lagi
Beli unit   : [Beli unit ini] ► modal PB-16 ► Berhasil ► Dimiliki (My Library)
                                           ► Menunggu ► terkunci + "Cek status"
                                           ► Gagal/Kedaluwarsa ► terkunci
```
Event ke PB-14 hanya dikirim pada akses **penuh** (toast "Event belajar dikirim ke PB-14"). Preview tidak mengirim event progres.

### 5.5 Konfigurasi preview: aturan peran

| Aksi | Content Manager | Reviewer / Compliance |
|---|---|---|
| Nonaktifkan preview atau turunkan batas | Langsung berlaku + audit | Langsung berlaku + audit |
| Naikkan di atas baseline (20% / 60 dtk) | **Usulan menunggu** persetujuan | Langsung berlaku + audit (alasan wajib) |
| Setujui / tolak usulan | Tidak boleh (tidak menyetujui usulan sendiri) | Boleh |
| Tarik / tayangkan kembali | – | Boleh |

Alasan perubahan **wajib** pada setiap simpan. Audit mencatat nilai sebelum → sesudah, alasan, aktor, dan waktu.

### 5.6 Loading dan aksesibilitas
Skeleton ±500ms saat berganti skenario; cincin fokus Teal 2px; `Esc` menutup modal; kontrol pemutar berlabel ARIA; `prefers-reduced-motion` dihormati; status akses selalu berupa teks + ikon (tidak hanya warna).

---

## 6. Copywriting (Bahasa Indonesia)

| Elemen | Teks |
|---|---|
| Eyebrow | Level 3 · Advanced · Berbayar |
| H1 | Analisis reksa dana tingkat lanjut |
| Deskripsi | Untuk kamu yang sudah nyaman membaca FFS dan ingin memahami risiko, komposisi, dan kinerja lebih dalam. Setiap unit bisa dicoba lewat preview sebelum kamu memutuskan. |
| Catatan unit | Satu unit = satu pembelian atau satu kredit, termasuk artikel dan video di dalamnya. |
| Panel Visitor | **Kamu melihat preview.** Seluruh materi Level 3 berbayar. Preview bersifat terbatas dan tidak membuka isi lengkap. Masuk untuk membeli atau memakai hak akses paketmu. |
| Panel Free | **Paket Free: preview saja.** Isi lengkap tersedia melalui Basic (beli satuan), Plus (3 kredit per bulan), atau Premium (akses penuh). |
| Panel Basic | **Paket Basic: beli per unit.** Level 3 tidak terbuka otomatis. Beli unit yang kamu perlukan seharga Rp5.000 per unit (harga dari PB-16). |
| Panel Plus | **Paket Plus: 3 kredit per periode.** Sisa 2 dari 3 · berlaku sampai 14 Jan 2027. Kredit tidak rollover dan akses dari kredit berakhir bersama periode. |
| Panel Premium | **Premium: akses penuh Level 3.** Seluruh unit terbuka selama langgananmu aktif, tanpa memakai kredit. |
| Panel berakhir | **Langganan Premium sudah berakhir.** Akses yang berasal dari langganan terkunci kembali. 1 unit yang pernah kamu beli tetap terbuka di My Library. |
| Panel gangguan | **Status akses belum dapat diverifikasi.** Konten lengkap dikunci sementara demi keamanan, preview tetap tersedia, dan kreditmu tidak berkurang. |
| Chip akses | Berbayar · terkunci · Dimiliki · My Library · Termasuk Premium · Dibuka dengan kredit Plus · Menunggu pembayaran · Sementara tidak tersedia |
| Teks preview | Preview 20% artikel · 60 dtk video · Preview tidak tersedia |
| Gerbang preview | **Kamu membaca preview.** Isi lengkap, video penuh, dan kuis hanya terbuka setelah akses penuh. Preview tidak memakai kredit, tidak membuat pembelian, dan tidak dicatat sebagai progres belajar. |
| Overlay video | Preview selesai. Lanjutkan menonton setelah akses penuh. |
| Kuis terkunci | Kuis dan kunci jawaban hanya tersedia setelah akses penuh. |
| Modal kredit | Pakai 1 kredit Plus? · Kredit tersisa: 2 menjadi 1 · Akses berlaku sampai 14 Jan 2027 dan tidak menjadi kepemilikan permanen · Kredit yang tidak terpakai hangus di akhir periode · Membuka ulang unit ini tidak memakai kredit lagi |
| Toast kredit | 1 kredit dipakai. Sisa 1 dari 3. |
| Toast beli | Pembayaran terverifikasi. Unit dibuka dan tersimpan di My Library. · Pembayaran masih menunggu. Konten belum dibuka. · Pembayaran gagal. Konten tidak dibuka dan kamu tidak ditagih. |
| Kartu "dimiliki" | Tersimpan di My Library dan tetap terbuka walau langgananmu berakhir. |
| Kartu "kredit" | Berlaku sampai 14 Jan 2027. Bukan kepemilikan permanen. Membuka ulang unit ini tidak memakai kredit lagi. |
| Ditarik | **Sementara tidak tersedia.** Materi ini ditarik sementara untuk peninjauan. Riwayat pembelian dan kreditmu tidak dihapus. |
| Disclaimer | Materi ini bersifat edukatif, bukan rekomendasi beli/jual atau nasihat investasi personal. Kinerja masa lalu tidak menjamin kinerja masa depan. Angka dan contoh berlabel simulasi. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. |
| Konfigurasi: baseline | Preview baseline 20% artikel dan 60 detik video. Batas lebih rendah atau preview nonaktif boleh diubah Content Manager. Batas lebih tinggi memerlukan persetujuan reviewer. |
| Konfigurasi: usulan | Batas di atas baseline memerlukan persetujuan reviewer. Usulan dikirim. |

**Nada:** jelas dan jujur soal harga dan batas, tanpa tekanan beli ("terbatas!", "segera"), tanpa janji hasil. Dilarang: "pasti untung", "rekomendasi terbaik". Peringatan memakai Amber, bukan merah.

---

## 7. Data Simulasi di Mockup

| Item | Isi | Catatan |
|---|---|---|
| Unit | 8 unit `LU-31`–`LU-38` (6 sampai 17 menit); 5 artikel + video dan 3 artikel saja | Mencakup 8 topik PRD §5.4 C |
| Isi artikel | 4 paragraf per unit dengan contoh angka (NAB 1.000 → 1.080 → 930 → 1.010; drawdown 13,9%; Top 5 = 48%) | **Ilustrasi simulasi**, bukan produk nyata |
| Studi kasus | Dua produk **fiktif** berlabel simulasi | Tidak ada nama produk nyata |
| Preview | Default 20% / 60 dtk; LU-35 diturunkan ke 10% / 30 dtk; LU-38 dinonaktifkan | Menguji AC-08, 09 |
| Harga & paket | Rp5.000/unit, Plus Rp15.000, Premium Rp30.000 | Rencana awal PRD; dikelola PB-15/PB-16, bukan hardcode PB-13 |
| Kredit Plus | 3 per periode; periode berakhir 14 Jan 2027 | Simulasi PB-20 |
| Entitlement | Pembelian, kredit, dan langganan disimpan di memori browser | Hanya prototipe; produksi memverifikasi di server (AC-38) |

---

## 8. Checklist Kepatuhan Desain

- [x] Seluruh unit berlabel Advanced dan **berbayar**; preview bukan full access (AC-02, 10)
- [x] Hanya n% artikel dan n detik video yang disajikan; isi penuh tidak dikirim ke UI preview (AC-06, 07, 33)
- [x] Preview tidak memakai kredit, tidak membuat pembelian, tidak mencatat progres/completion (AC-11–13)
- [x] Kuis dan kunci jawaban terkunci pada preview (AC-14)
- [x] Free preview saja; Basic beli satuan; Plus 3 kredit tidak rollover; Premium full tanpa kredit (AC-15–24)
- [x] Prioritas: dimiliki › Premium › kredit; unit yang sama tidak memakai kredit dua kali (AC-20, 25)
- [x] Pembelian bertahan setelah langganan berakhir; akses kredit/Premium terkunci kembali (AC-22, 26, 27)
- [x] Menunggu/gagal/kedaluwarsa tidak membuka konten (AC-28, 30)
- [x] Satu unit = satu item beli/kredit (AC-05, 32)
- [x] Gangguan layanan: *fail-closed*, preview tetap, kredit tidak berkurang (AC-40)
- [x] Harga dan batas akses tidak disamarkan; tidak ada tekanan beli (US-13 §4.1.12)
- [x] Reviewer diperlukan untuk preview di atas baseline; alasan wajib; audit sebelum/sesudah (AC-42)
- [x] Penarikan compliance tidak menghapus hak pembelian (AC-35)
- [x] Disclaimer edukasi selalu tampil; tidak ada rekomendasi beli/jual (AC-41, BR-52)
- [x] Logo konsisten dengan PB-08–PB-11, kontras AA, fokus terlihat, responsif

## 9. Keputusan Terbuka

Apakah Free boleh membeli satuan langsung tanpa naik ke Basic (US-13 §5 menyebut Free hanya preview dan mengarahkan ke opsi paket; mockup mengikuti itu), format bukti "Pustaka Saya" (milik PB-16), kebijakan kredit bila unit ditarik setelah di-redeem, tampilan unit yang direvisi bagi pembeli lama (entitlement tetap, progres terpisah per versi di PB-14), dan apakah preview video perlu subtitle penuh.
