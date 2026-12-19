# WF-24: Mutual Fund Product Catalogue
**Ref:** US-24 · UF-24 · DT-24 · Brand Guideline v1.0 · BR-01–04, BR-36–43, BR-49–54 · Prioritas 25/30 · Phase 1 (data kurasi)

---

## 1. User Goal

| Persona | Goal | Kebutuhan UX |
|---|---|---|
| **Siti** (Comparer) | Menemukan produk incaran cepat lewat nama/MI, lalu lanjut ke detail | Pencarian cepat, filter kategori + MI, sumber & tanggal pembaruan terlihat |
| **Nadia** (Developing) | Menjelajah per kategori tanpa kewalahan | Tab 4 kategori, kartu ringkas, kategori kosong dijelaskan |
| **Raka** (Beginner) | Tidak takut salah klik, paham ini bukan toko reksa dana | Bahasa sederhana, tanpa angka return/ranking, disclaimer jelas |
| **Dimas** (Advanced) | Memastikan urutan netral dan data terlacak | Metodologi sort ditampilkan, provenance per kartu |
| **Visitor** | Eksplorasi tanpa akun (AC-44, akses publik) | Katalog read-only terbuka; fitur personal diarahkan login |

**Prinsip:** katalog = pintu masuk *discovery*, bukan rekomendasi. Tidak ada "terbaik/paling untung", tidak ada NAB/AUM/return karangan (AC-31), produk ≠ tersedia di APERD (AC-35).

---

## 2. Arsitektur Informasi

```
Katalog Reksa Dana (PB-24)
├── Header: Logo · Katalog · Belajar · Masuk / Akun
├── Judul + penjelasan peran OrcaPedia
├── Banner konteks: DEMO/SIMULASI · Visitor vs Registered
├── Navigasi kategori (tab): Semua · RDPU · RDPT · RD Campuran · RD Saham  (+ jumlah)
├── Toolbar: Cari (produk/MI) · Filter MI · Sort (A–Z, Z–A, Terbaru) · Reset
├── Chip filter aktif + jumlah hasil + metodologi urutan
├── Daftar kartu produk (grid) → Load more
│   └── Kartu: nama · kategori · MI · badge data · sumber & tanggal · [Lihat Detail]
│        ├── Tautan: Cek ketersediaan APERD  → PB-27
│        └── Lihat Detail → handoff product_id → PB-25
├── Slot Konten Sponsor (terpisah, berlabel) — opsional
├── Handoff PB-26: "Saring sesuai profil risiko" (login)
└── Disclaimer kepatuhan (footer)
```

**Dalam lingkup PB-24:** nama, kategori, MI, status data, waktu pembaruan, search, filter kategori/MI, sort, pagination.
**Di luar lingkup:** NAB, AUM, kinerja, Expense Ratio, Kustodian, minimum beli (PB-25/22/23); filter risiko (PB-26); ketersediaan APERD (PB-27); referral (PB-29).

---

## 3. Sketsa Layout ASCII

### 3.1 Desktop (≥1024px)

```
┌────────────────────────────────────────────────────────────────────────────┐
│ [Logo OrcaPedia]            Katalog · Belajar · Harga      [Masuk] / (Nadia)│
├────────────────────────────────────────────────────────────────────────────┤
│ Katalog Reksa Dana                                                          │
│ Kenali produknya dulu. OrcaPedia tidak menjual reksa dana.                  │
│ [DEMO / SIMULASI] Data contoh — bukan produk nyata, bukan rekomendasi.      │
├────────────────────────────────────────────────────────────────────────────┤
│ [Semua 12] [RDPU 3] [RDPT 3] [RD Campuran 3] [RD Saham 3]                  │
├────────────────────────────────────────────────────────────────────────────┤
│ 🔍 Cari nama produk atau Manajer Investasi…   [MI ▾]  [Urutkan: Nama A–Z ▾] │
│ Chip: [RDPU ✕] [“likuid” ✕]  Reset          6 dari 12 produk                │
│ ⓘ Diurutkan alfabetis berdasarkan nama produk. Bukan peringkat kualitas.    │
├───────────────────────┬───────────────────────┬────────────────────────────┤
│ [RDPU] [DEMO]         │ [RDPT] [DEMO]         │ [RD Saham] [DEMO]          │
│ Sim Pasar Uang Likuid │ Sim Pendapatan Tetap… │ Sim Saham Indonesia…       │
│ PT Nusantara Kelola…  │ PT Samudra Aset…      │ PT Arunika Investama…      │
│ Sumber: FFS MI (sim.) │ Sumber: FFS MI (sim.) │ Sumber: FFS MI (sim.)      │
│ Diperbarui 28 Nov 2026│ Diperbarui 02 Des 2026│ Diperbarui 30 Nov 2026     │
│ [Lihat Detail]  APERD?│ [Lihat Detail]  APERD?│ [Lihat Detail]  APERD?     │
├───────────────────────┴───────────────────────┴────────────────────────────┤
│ ┌ Konten Sponsor ─────────────────────────────────────────────────────┐    │
│ │ (terpisah dari hasil organik, berlabel kontras)                      │    │
│ └─────────────────────────────────────────────────────────────────────┘    │
│                          [ Muat lebih banyak ]                              │
│ ⚠ Kinerja masa lalu tidak menjamin kinerja masa depan. Bukan nasihat investasi│
└────────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Mobile (<640px)

```
┌─────────────────────────┐
│ [Logo]        [Masuk] ☰ │
├─────────────────────────┤
│ Katalog Reksa Dana      │
│ [DEMO/SIMULASI] …       │
│ ← [Semua][RDPU][RDPT]→  │  (scroll horizontal)
│ 🔍 Cari produk / MI     │
│ [Filter ▾] [Urutkan ▾]  │
│ chip ✕ chip ✕   Reset   │
│ 6 dari 12 produk        │
│ ┌─────────────────────┐ │
│ │ RDPU · DEMO         │ │
│ │ Sim Pasar Uang…     │ │
│ │ PT Nusantara…       │ │
│ │ Sumber · Diperbarui │ │
│ │ [Lihat Detail]      │ │
│ └─────────────────────┘ │
│ [ Muat lebih banyak ]   │
│ Disclaimer              │
└─────────────────────────┘
```

---

## 4. Daftar Komponen UI

| Komponen | Deskripsi | Aturan |
|---|---|---|
| `CategoryTabs` | 4 kategori + "Semua", dengan jumlah | `role=tablist`, panah keyboard, jumlah hanya record eligible (AC-04) |
| `SearchInput` | Cari nama produk/MI | Trim & normalisasi spasi, tidak peka huruf, maks. 80 karakter, tombol ✕ |
| `ManagerSelect` | Filter MI | Hanya MI yang punya produk eligible |
| `SortSelect` | A–Z, Z–A, Terbaru diperbarui | Label basis tanggal ditampilkan |
| `ActiveFilterChips` | Chip filter + Reset | Hapus satu / semua (AC-16) |
| `ResultMeta` | "6 dari 12 produk" + catatan metodologi | Netralitas (BR-41/42) |
| `ProductCard` | Nama, kategori, MI, badge data, sumber, tanggal, aksi | Tanpa angka karangan; opsional atribut disembunyikan |
| `DataBadge` | DEMO/SIMULASI amber · "Terverifikasi" teal | Terlihat di kartu, bukan tooltip |
| `ProvenanceLine` | "Sumber: … · Diperbarui: …" | BR-36; as-of ≠ retrieved ≠ verified (di modal metadata) |
| `DetailHandoffModal` | Ringkas product_id kanonis → PB-25 | Validasi ulang visibilitas (EF-14) |
| `SponsorSlot` | Konten sponsor berlabel, terpisah | Tidak memengaruhi urutan (AC-34) |
| `RiskFilterCTA` | Ajakan ke PB-26 | Login diperlukan; PB-24 tidak menghitung suitability |
| `SkeletonGrid` | Placeholder kartu | Bukan spinner kosong |
| `EmptyState` / `ErrorState` | Kosong / gagal muat | Dibedakan jelas; error tidak tampil sebagai "kosong" (EF-02) |
| `LoadMore` | Pagination stabil | Reset ke halaman 1 saat query berubah (AC-22) |
| `ComplianceFooter` | Disclaimer kepatuhan | Selalu tampil |

---

## 5. Interactive States

| State | Tampilan | Perilaku |
|---|---|---|
| **Default (Visitor)** | Banner "Katalog terbuka untuk semua pengunjung" + CTA Masuk | Read-only discovery (AC-44) |
| **Logged-in** | Avatar + CTA "Saring sesuai profil risiko" | Handoff PB-26; katalog tidak berubah |
| **Loading** | Skeleton 6 kartu | ±0,6 detik saat query berubah |
| **Hasil** | Grid kartu + jumlah | Sort deterministik, tie-breaker id |
| **Empty – pencarian** | "Belum ada produk yang cocok" + [Hapus pencarian] [Reset filter] | AC-12 |
| **Empty – kategori** | "Belum ada produk terbit di kategori ini" | Tidak menampilkan produk kategori lain (AC-03) |
| **Error layanan** | "Katalog belum dapat dimuat" + Coba lagi | Tidak ditampilkan sebagai daftar kosong |
| **Detail tak tersedia** | Modal amber "Produk ini sudah tidak ditampilkan" + kembali | EF-14 |
| **DEMO label** | Badge amber di tiap kartu + banner | Wajib (AC-26) |
| **Sponsor** | Slot berlabel "Konten Sponsor" | Terpisah dari organik |
| **Alert/Disclaimer** | Footer + catatan "ada di katalog ≠ tersedia di APERD" | Selalu terlihat |

---

## 6. Copywriting (Bahasa Indonesia)

| Elemen | Teks |
|---|---|
| H1 | **Katalog Reksa Dana** |
| Sub | Kenali produknya dulu, baru putuskan langkahmu. OrcaPedia tidak menjual reksa dana. |
| Banner demo | **DEMO / SIMULASI** — Data contoh untuk prototipe; bukan produk nyata dan bukan rekomendasi. |
| Banner visitor | Katalog ini terbuka untuk semua. Masuk untuk menyaring sesuai profil risikomu. |
| Search placeholder | Cari nama produk atau Manajer Investasi |
| Sort note | Diurutkan alfabetis berdasarkan nama produk. Ini bukan peringkat kualitas. |
| Sort terbaru | Diurutkan berdasarkan tanggal pembaruan sumber data. |
| Kartu: sumber | Sumber: Dokumen MI (simulasi) · Diperbarui 28 Nov 2026 |
| CTA kartu | Lihat Detail · Cek ketersediaan APERD |
| Ketersediaan | Ada di katalog tidak berarti tersedia di semua APERD. Cek ketersediaannya dulu. |
| Empty cari | **Belum ada yang cocok.** Coba kata kunci lain atau hapus filter. |
| Empty kategori | **Belum ada produk terbit di kategori ini.** Produk akan tampil setelah sumbernya terverifikasi. |
| Error | **Katalog belum dapat dimuat.** Ini bukan berarti produknya kosong. Coba lagi sebentar. |
| Detail tak tersedia | Produk ini sudah tidak ditampilkan. Kembali ke katalog untuk melihat yang lain. |
| Risk CTA | Saring sesuai profil risiko (bersifat edukatif) |
| Sponsor | **Konten Sponsor** — tidak memengaruhi urutan katalog. |
| Disclaimer | Kinerja masa lalu tidak menjamin kinerja masa depan. OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana; tidak menghimpun dana dan bukan penjual efek. Informasi ini bukan nasihat investasi. |

---

## 7. Rasional UX
1. **Netralitas terlihat** – sort jujur + catatan metodologi; sponsor terpisah.
2. **Provenance di depan** – tiap kartu menunjukkan sumber & tanggal (BR-36).
3. **Tidak mengarang data** – hanya atribut identitas; angka dinamis dibaca dari PB-25/22/23.
4. **Pembeda state** – error ≠ kosong ≠ loading, agar pengguna tak salah paham.
5. **Ergonomi** – 8pt grid, sentuh ≥44px, keyboard (Tab/Enter/Esc/panah pada tab), `tabular-nums`, Amber untuk peringatan (bukan merah).
