# WF-16: Premium Content Purchase

| Atribut | Isi |
|---|---|
| PB / Prioritas | PB-16, Should, Phase 2 |
| Sumber | `us16`, `uf16`, `dt16`, `brand_guideline_orcapedia.md` |
| Layar | (1) **Detail Unit Level 3 + panel akses**, (2) **Dialog konfirmasi pembelian**, (3) **My Library** |
| Persona utama | Nadia (Free → Basic), Dimas (Plus/Premium, pembeli satuan Level 3) |
| Output | `mo16_Premium_Content_Purchase.html` |
| Batas modul | Checkout dan order = PB-17, metode bayar = PB-18, verifikasi bayar = PB-19, kredit Plus dan Premium = PB-20. PB-16 hanya offer, purchase intent, entitlement, dan My Library |

---

## 1. User Goal

> *"Saya hanya butuh satu materi lanjutan ini. Saya mau tahu persis berapa harganya, apa yang saya dapat, dan materinya tetap milik saya, tanpa langganan otomatis."*

| Tujuan | Jawaban di UI |
|---|---|
| Tahu harga dan isi | Kartu harga Rp5.000, satu unit = artikel + video dalam satu harga |
| Tidak takut jebakan | Lencana "Sekali bayar. Tanpa perpanjangan otomatis", rincian hak akses sebelum lanjut |
| Tahu jalur yang benar untuk paketku | Panel akses berubah per paket (Free, Basic, Plus, Premium) |
| Menemukan materi yang sudah dibeli | My Library dengan status jelas |
| Yakin ini bukan investasi | Pernyataan "pembayaran layanan edukasi, bukan pembelian reksa dana" |

**Prinsip:** pembelian satuan hanya untuk **Basic aktif** (PB16-BR-14). Plus memakai kredit, Premium sudah termasuk, Free hanya preview. Akses penuh hanya aktif setelah pembayaran terverifikasi server, tidak pernah dari klaim browser.

---

## 2. Informasi Arsitektur (IA)

```
Belajar › Level 3 › [Unit]                My Library
└── Detail Unit Level 3                    ├── Banner (langganan berakhir | gagal muat)
    ├── Header unit (judul, Level 3, versi)├── Filter: Semua | Aktif | Riwayat
    ├── Preview + isi unit (1 unit = 2 media)└── Kartu kepemilikan
    ├── PANEL AKSES (per paket)                ├── status: Aktif | Ditangguhkan | Dicabut
    │    ├── Kartu harga + Beli satuan         ├── tanggal, harga, referensi order
    │    ├── Pakai kredit (Plus)               ├── versi yang dibuka
    │    ├── Termasuk Premium                  └── CTA Lanjutkan belajar (hanya Aktif)
    │    └── Dimiliki → Buka dari My Library
    └── Dialog: Cek harga → Konfirmasi → (Checkout PB-17) → Verifikasi → Hasil
```

| Data | Pemilik |
|---|---|
| Offer, versi harga, entitlement, My Library | PB-16 |
| Unit, versi kurikulum, preview | PB-11 / PB-13 |
| Benefit paket | PB-15 |
| Order, checkout, metode bayar, verifikasi bayar | PB-17 / PB-18 / PB-19 |
| Status Premium, kredit Plus | PB-20 |

---

## 3. Layout Desktop (≥1024px)

**3.1 Detail Unit Level 3**
```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ◖ OrcaPedia    Dashboard  [Belajar]  My Library (1)           (RP) Basic ▾  │ A
├──────────────────────────────────────────────────────────────────────────────┤
│ Belajar › Level 3 › Membaca FFS Tingkat Lanjut                               │ B
│ [BANNER: pending | layanan gagal | harga berubah]                            │
├────────────────────────────────────────────────────┬─────────────────────────┤
│ Membaca Fund Fact Sheet Tingkat Lanjut:            │ ┌─────────────────────┐ │
│ Drawdown dan Konsistensi Kinerja                   │ │ PANEL AKSES         │ │ C
│ [Level 3] [Versi 2] [±25 menit]                    │ │ Beli satuan         │ │
│ ┌ Preview (gratis) ─────────────────────────────┐  │ │ Rp5.000             │ │
│ │ Drawdown adalah penurunan nilai dari puncak.. │  │ │ ┌ 1 unit, 1 harga ┐ │ │
│ │ ░░░░░░░░░░░░ terkunci ░░░░░░░░░░░░░░░░░░░░░░ │  │ │ │ Artikel         │ │ │
│ └───────────────────────────────────────────────┘  │ │ │ Video           │ │ │
│ ┌ Isi unit ─────────────────────────────────────┐  │ │ └─────────────────┘ │ │
│ │ ▤ Artikel: Anatomi drawdown       ±12 menit   │  │ │ ✓ Tersimpan di      │ │
│ │ ▶ Video: Membandingkan 3 produk   ±13 menit   │  │ │   My Library        │ │
│ └───────────────────────────────────────────────┘  │ │ ✓ Tanpa auto-debit  │ │
│ ⓘ Pembayaran layanan edukasi, bukan investasi      │ │ [   Beli satuan   ] │ │
│                                                    │ └─────────────────────┘ │
├────────────────────────────────────────────────────┴─────────────────────────┤
│ ◖ OrcaPedia · OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek│
└──────────────────────────────────────────────────────────────────────────────┘
```

**3.2 Dialog konfirmasi (sebelum diteruskan ke PB-17)**
```
┌─────────────────────────────────────────────┐
│ Konfirmasi pembelian                   [✕]  │
│ Membaca FFS Tingkat Lanjut (Level 3)        │
│ ───────────────────────────────────────────  │
│ Isi          1 learning unit (artikel+video)│
│ Jenis        Pembelian satuan, sekali bayar │
│ Penawaran    v1 (simulasi)                  │
│ Total        Rp5.000  IDR                   │
│ ───────────────────────────────────────────  │
│ ✓ Akses penuh unit ini, termasuk versi baru │
│ ✓ Tetap di My Library walau langganan habis │
│ ⓘ Pembayaran layanan edukasi OrcaPedia.     │
│   Bukan pembelian unit penyertaan reksa dana│
│ [Batal]            [Lanjut ke checkout]     │
└─────────────────────────────────────────────┘
```

**3.3 My Library**
```
┌──────────────────────────────────────────────────────────────────────────────┐
│ HEADER (sama)                                                                │
│ My Library                                                                   │
│ Materi Level 3 yang kamu beli satuan. Akses Premium dan kredit Plus tidak    │
│ tampil di sini.                                                              │
│ [Semua 4] [Aktif 2] [Riwayat 2]                                              │
│ ┌ Analisis Risiko Portofolio PT ─┐ ┌ Membandingkan Benchmark ────────────┐   │
│ │ ● Aktif    Dibeli 2 Nov 2026   │ │ ◐ Ditangguhkan  Dibeli 14 Nov 2026  │   │
│ │ Rp5.000 · Ref SIM-ORD-0192     │ │ Sedang ditinjau. Riwayat tetap aman │   │
│ │ Membuka Versi 1                │ │ [ Akses ditangguhkan ] (nonaktif)   │   │
│ │ [ Lanjutkan belajar ]          │ └─────────────────────────────────────┘   │
│ └────────────────────────────────┘ ┌ ... Dicabut / Akses ditahan ────────┐   │
└──────────────────────────────────────────────────────────────────────────────┘
```

## 4. Layout Mobile (<768px)

```
┌───────────────────────────┐   ┌───────────────────────────┐
│ ◖ OrcaPedia          (RP) │   │ ◖ OrcaPedia          (RP) │
├───────────────────────────┤   ├───────────────────────────┤
│ Belajar › Level 3         │   │ My Library                │
│ [banner]                  │   │ [Semua][Aktif][Riwayat]   │
│ Membaca FFS Lanjutan…     │   │ ┌ Kartu kepemilikan ────┐ │
│ [L3][V2][±25 mnt]         │   │ │ ● Aktif               │ │
│ ┌ Preview ──────────────┐ │   │ │ [Lanjutkan belajar]   │ │
│ ┌ Isi unit ─────────────┐ │   │ ┌ Kartu ────────────────┐ │
│ ⓘ Bukan investasi         │   │ ⓘ Disclaimer · footer     │
├───────────────────────────┤   ├───────────────────────────┤
│ Rp5.000    [ Beli satuan ]│   │ Dashboard Belajar Library │
└───────────────────────────┘   └───────────────────────────┘
 ↑ bar harga sticky (≥44px)       Dialog tampil sebagai bottom sheet
```

---

## 5. Daftar Komponen UI

| ID | Komponen | Perilaku | Data |
|---|---|---|---|
| A1 | Header + logo horizontal resmi | Nav + lencana jumlah My Library aktif | statis |
| A2 | Chip paket | Free, Basic, Plus, Premium | PB-15/PB-20 |
| B1 | Banner status | Pending, gangguan layanan, langganan berakhir | status |
| C1 | Unit Header | Judul, Level 3, versi, durasi | PB-11 |
| C2 | Preview Card | Cuplikan + area terkunci | PB-13 |
| C3 | Unit Content List | Artikel dan video dalam 1 unit | PB-11 |
| C4 | **Access Panel** | Satu panel, isi berbeda per paket dan kondisi | server |
| C5 | Price Card | Harga dari offer aktif, bracket "1 unit, 1 harga" | offer version |
| C6 | Confirm Dialog | Ringkasan harga, hak akses, disclaimer | offer, terms |
| C7 | Price-changed Notice | Menampilkan harga lama dan baru | offer v2 |
| C8 | Checkout Handoff (stub) | Pengalihan ke PB-17, hasil bayar disimulasikan | PB-17/19 |
| C9 | Verify Skeleton | "Memverifikasi pembayaran…" | PB-19 |
| C10 | Credit Confirm | "Pakai 1 dari 3 kredit" | PB-20 |
| D1 | Library Filter | Semua, Aktif, Riwayat | entitlement |
| D2 | Library Card | Status, tanggal, harga, ref, versi, CTA | entitlement |
| D3 | Empty / Error / Skeleton | Kosong, gagal muat, memuat | query |
| E1 | Disclaimer | Layanan edukasi, bukan investasi | statis |
| F1 | Prototype Panel | Simulasi paket dan kondisi (hanya demo) | N/A |

---

## 6. Interactive States

### 6.1 Panel akses per paket (Logged-in dan Visitor)
| Kondisi | Panel | CTA |
|---|---|---|
| Visitor | Preview saja. "Masuk untuk membeli" | Masuk atau Daftar (kembali ke unit ini) |
| Free | "Kamu mendapat preview." Ringkasan Basic, Plus, Premium | Lihat paket |
| Basic aktif, belum punya | Price Card | **Beli satuan** |
| Basic berakhir | Preview + "Aktifkan Basic untuk membeli satuan" | Lihat paket |
| Plus, kredit tersedia | "Pakai 1 kredit Level 3 (sisa 2 dari 3)" | Gunakan 1 kredit |
| Plus, kredit habis | "Kredit periode ini habis. Reset 1 Jan 2027." Opsi Premium | Lihat Premium |
| Premium aktif | "Termasuk paket Premium" | Buka materi |
| Sudah dimiliki (ACTIVE) | "Kamu memiliki unit ini" | Buka dari My Library |

### 6.2 Pembelian
| State | Tampilan | Aturan |
|---|---|---|
| Harga berubah | Notice: Rp5.000 → Rp6.000 (v2), minta tinjau ulang | AC-06, AF-07 |
| Menunggu pembayaran | Banner amber, akses penuh tetap terkunci, tombol "Cek status" | AC-24 |
| Memverifikasi | Skeleton, bukan spinner kosong | AC-23 |
| Berhasil | Dialog sukses, item muncul di My Library | AC-27 |
| Gagal, kedaluwarsa, batal | "Akses penuh tidak diaktifkan", boleh coba lagi | AC-25 |
| Offer dijeda | "Pembelian satuan sedang tidak tersedia" | AC-16 |
| Unit ditahan | "Materi sementara tidak tersedia" | AC-17 |
| Layanan tidak terverifikasi | **Fail-closed**: tidak ada akses, ada "Coba lagi" | AC-44 |

### 6.3 My Library
| Status | Tampilan | CTA |
|---|---|---|
| ACTIVE | Chip teal "Aktif" | Lanjutkan belajar |
| ACTIVE, materi ditahan | Chip amber "Akses ditahan", kepemilikan tetap | Hubungi dukungan |
| SUSPENDED | Chip amber "Ditangguhkan" | nonaktif |
| REVOKED | Chip slate "Dicabut", riwayat tetap | nonaktif |
| Langganan berakhir | Banner teal: item Aktif tetap bisa dibuka | AC-32 |
| Kosong / Gagal muat / Memuat | Empty, Error + Coba lagi, Skeleton | AF-13, EF-11 |

### 6.4 Alert / Disclaimer
Disclaimer wajib ada di: panel akses, dialog konfirmasi, footer. Warna peringatan memakai Warm Amber, tidak ada merah.

---

## 7. Copywriting (Bahasa Indonesia)

| Konteks | Teks |
|---|---|
| Judul panel | Beli satuan |
| Harga | Rp5.000 · sekali bayar |
| Bracket | 1 unit, 1 harga: artikel dan video |
| Hak akses | Akses penuh unit ini, termasuk versi terbaru unit yang sama. |
| Library | Tersimpan di My Library dan tetap milikmu walau langganan berakhir. |
| Tanpa auto-debit | Sekali bayar. Tanpa perpanjangan otomatis. |
| Disclaimer | Ini pembayaran layanan edukasi OrcaPedia. Bukan pembelian unit penyertaan reksa dana. OrcaPedia tidak menerima dana investasi. |
| CTA konfirmasi | Lanjut ke checkout |
| Handoff | Pembayaran diproses di langkah checkout. Akses penuh aktif setelah pembayaran terverifikasi. |
| Pending | Menunggu konfirmasi pembayaran. Akses penuh belum aktif. |
| Gagal | Pembayaran tidak berhasil. Akses penuh tidak diaktifkan. Kamu boleh mencoba lagi. |
| Sukses | Pembelian berhasil. Unit ini sudah ada di My Library. |
| Harga berubah | Harga penawaran berubah dari Rp5.000 menjadi Rp6.000. Kami tidak menagih harga lama. Periksa lagi sebelum lanjut. |
| Free | Kamu mendapat preview. Pembelian satuan tersedia untuk paket Basic. |
| Plus | Pakai 1 dari 3 kredit Level 3? Sisa setelah ini: 1. |
| Plus habis | Kredit periode ini habis. Reset pada 1 Jan 2027. Kamu tidak bisa membeli satuan dengan paket Plus. |
| Premium | Termasuk di paket Premium. Tidak ada tagihan tambahan. |
| Fail-closed | Kami belum bisa memverifikasi aksesmu. Tidak ada tagihan dibuat. Coba lagi sebentar lagi. |
| Library kosong | Belum ada materi yang kamu beli. Materi Level 3 yang dibeli satuan akan muncul di sini. |
| Suspended | Akses ditangguhkan sementara. Riwayat pembelianmu tetap tersimpan. |
| Ditahan | Materi sementara tidak tersedia. Kepemilikanmu tetap aman. |
| Footer | OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. |

---

## 8. Rasional UX dan Kepatuhan

1. **Satu panel, banyak wajah.** Pengguna tidak melihat tombol beli yang tidak boleh dipakai paketnya (BR-12, 13, 14).
2. **Bracket "1 unit, 1 harga"** menjelaskan BR-10 tanpa istilah teknis.
3. **Tidak ada ikon atau teks "Beli" untuk Free, Plus, Premium**, mencegah tagihan ganda.
4. **Harga hanya dari server.** Klaim `paid` dari browser diabaikan; aktivasi menunggu verifikasi (AC-29).
5. **Status buruk bukan alarm.** Ditangguhkan dan ditahan memakai amber dengan kalimat menenangkan.
6. **Aksesibilitas:** dialog `role=dialog`, Esc menutup, fokus terkelola, target ≥44px, `tabular-nums` untuk harga, `prefers-reduced-motion`, skeleton.
7. **Di luar mockup:** panel admin offer (maker-checker, versi harga immutable) milik PB-30; checkout, invoice, dan metode bayar milik PB-17/18/19.

Data unit, harga paket, tanggal, dan referensi order pada prototipe adalah **data simulasi**.
