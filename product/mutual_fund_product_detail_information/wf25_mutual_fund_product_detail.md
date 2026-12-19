# WF-25: Mutual Fund Product Detail & Information
**Ref:** US-25 · UF-25 · DT-25 · Brand Guideline v1.0 · BR-36–48, BR-51–54 · Prioritas 26/30 · Phase 1 (data kurasi)

---

## 1. User Goal

| Persona | Goal | Kebutuhan UX |
|---|---|---|
| **Nadia** | Memahami isi FFS satu produk (biaya, alokasi, holdings) | Bahasa sederhana, istilah bertooltip, tanggal data per blok |
| **Dimas** | Memeriksa kinerja & konsistensi data dengan teliti | Periode/jenis return/tanggal akhir eksplisit, provenance per kelompok |
| **Siti** | Tahu produk ada di APERD mana, minimum beli, lalu lanjut | Status verifikasi tegas, handoff dengan persetujuan |
| **Raka** | Tidak kewalahan, tahu ini bukan rekomendasi | Ringkasan di atas, istilah dijelaskan, disclaimer jelas |
| **Visitor** | Membaca detail tanpa akun | Read-only terbuka; fitur lanjutan (FFS Lab) diarahkan login |

**Prinsip:** *halaman agregator* — tiap kelompok data memakai sumber, tanggal, dan statusnya sendiri; data kosong ≠ nol; gagal sebagian ≠ gagal total; tidak ada "terbaik" atau saran beli/jual.

---

## 2. Arsitektur Informasi

```
Detail Produk (PB-25)  ← canonical product_id (PB-24)
├── Breadcrumb: Katalog › Kategori › Produk   [← Kembali ke katalog, filter dipertahankan]
├── Header identitas: Nama · Kategori · MI · badge DEMO · product_id  (PB-24)
├── Banner status data: Terverifikasi / Perlu Pembaruan / Sebagian tidak tersedia
├── Tab/anchor sticky: Ringkasan · FFS · Kinerja · Dokumen · APERD · Sumber
├── 1. Ringkasan FFS ........ Bank Kustodian · Label risiko produk · NAB/unit · AUM · Expense Ratio · Benchmark  (PB-22)
├── 2. Komposisi ............ Asset Allocation · Top Holdings (satu snapshot_id yang sama)  (PB-22)
├── 3. Kinerja historis ..... pilih periode · jenis return · tanggal akhir · disclaimer  (PB-23)
├── 4. Dokumen FFS .......... judul · tipe · periode · tombol buka (resolver aman)  (PB-22)
├── 5. Ketersediaan APERD ... status · minimum beli per APERD · biaya · [Lanjut ke APERD] (PB-27/29)
├── 6. Sumber data .......... tabel provenance per kelompok (as-of ≠ retrieved ≠ verified)
├── Aksi lanjutan: Bandingkan APERD (PB-28) · FFS Lab (PB-22/23) · Filter profil risiko (PB-26)
└── Disclaimer kepatuhan
```

---

## 3. Sketsa Layout ASCII

### 3.1 Desktop (≥1024px)

```
┌────────────────────────────────────────────────────────────────────────────┐
│ [Logo OrcaPedia]            Katalog · Belajar · Harga        [Masuk]/(Nadia)│
├────────────────────────────────────────────────────────────────────────────┤
│ ← Kembali ke katalog  ›  RD Pendapatan Tetap                                │
│ [RDPT] [DEMO/SIMULASI]                                      ID: prd-0004-sim│
│ Sim Pendapatan Tetap Stabil                                                 │
│ Manajer Investasi: PT Samudra Aset Manajemen (Simulasi)                     │
│ ● Data terverifikasi · FFS per 30 Nov 2026                                  │
├────────────────────────────────────────────────────────────────────────────┤
│ Ringkasan  FFS  Kinerja  Dokumen  APERD  Sumber        ← sticky tab         │
├───────────────────────────────────────────────┬────────────────────────────┤
│ FFS · per 30 Nov 2026 · Sumber: FFS MI (sim.) │ KETERSEDIAAN APERD         │
│ ┌────────┬────────┬────────┬────────┐         │ ● APERD Contoh A  Tersedia │
│ │NAB/unit│ AUM    │Expense │Benchmk │         │   Min. beli Rp10.000       │
│ │1.842,37│Rp312,4M│ 1,15%  │Idx Sim │         │ ◐ APERD Contoh B  Menunggu │
│ └────────┴────────┴────────┴────────┘         │   verifikasi               │
│ Bank Kustodian · Label risiko produk*         │ ○ APERD Contoh C  Tidak ada│
│ Komposisi aset  [▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ 68|24|8] │ [Lanjut ke APERD Contoh A] │
│ Top Holdings  1.… 2.… 3.… 4.… 5.…             │ [Bandingkan APERD]         │
│ ───────────────────────────────────────────── │ ───────────────────────────│
│ Kinerja historis  [1B][3B][6B][1T][YTD]       │ Dokumen FFS                │
│ Return NAB 1T: 5,86% · s.d. 30 Nov 2026       │  📄 FFS Nov 2026  [Buka]   │
│ ⚠ Kinerja masa lalu tidak menjamin masa depan │ Buka FFS Lab (Login)       │
├───────────────────────────────────────────────┴────────────────────────────┤
│ Sumber data (tabel provenance)                                              │
│ ⚠ Disclaimer kepatuhan                                                      │
└────────────────────────────────────────────────────────────────────────────┘
```
*Label risiko = klasifikasi sumber, bukan penilaian profil pribadi.

### 3.2 Mobile (<640px)

```
┌─────────────────────────┐
│ [Logo]        [Masuk] ☰ │
│ ← Katalog               │
│ [RDPT][DEMO]            │
│ Sim Pendapatan Tetap…   │
│ PT Samudra Aset…        │
│ ● Terverifikasi         │
│ ←[Ringkasan][FFS][Kin…]→│ (sticky, scroll-x)
│ ┌─────────┬───────────┐ │
│ │NAB/unit │ AUM       │ │
│ ├─────────┼───────────┤ │
│ │Expense  │ Benchmark │ │
│ └─────────┴───────────┘ │
│ Komposisi ▇▇▇▇▇▇▇       │
│ Top Holdings (accordion)│
│ Kinerja [1B][3B]…       │
│ Dokumen                 │
│ APERD (kartu per APERD) │
│ Sumber (accordion)      │
├─────────────────────────┤ sticky bar
│ [Lanjut ke APERD ▸]     │
└─────────────────────────┘
```

---

## 4. Daftar Komponen UI

| Komponen | Deskripsi | Aturan |
|---|---|---|
| `Breadcrumb/BackLink` | Kembali ke katalog | Mempertahankan filter (AC-07) |
| `ProductHeader` | Nama, kategori, MI, product_id, badge DEMO | Dari PB-24 persis (AC-05) |
| `DataStatusBanner` | Terverifikasi / Perlu pembaruan / Sebagian tidak tersedia | Per kelompok, bukan satu timestamp global |
| `SectionTabs` | Anchor sticky 6 bagian | Keyboard + scroll-spy |
| `MetricTile` | Label + nilai + unit + as-of | `tabular-nums`; kosong → "Tidak tersedia pada sumber" |
| `GlossaryTooltip` | Definisi sehari-hari (NAB, AUM, Expense Ratio, Kustodian) | Dashed underline, hover/tap |
| `AllocationBar` | Bar bertumpuk + legenda | Warna palet brand; total = 100% dari sumber |
| `HoldingsList` | Top Holdings peringkat+bobot | Satu snapshot_id |
| `PerformancePanel` | Pilih periode, bar nilai, jenis return, tanggal akhir | Tanpa merah/hijau; disclaimer wajib (AC-24) |
| `DocumentRow` | Judul, tipe, periode, tombol buka | Link aman jangka pendek (AC-26) |
| `AperdStatusRow` | Tersedia / Menunggu verifikasi / Tidak tersedia + min. beli | "Tersedia" hanya jika terverifikasi (BR-39) |
| `HandoffModal` | Ringkasan produk+APERD, KYC di APERD, centang persetujuan | Tombol aktif setelah persetujuan |
| `ProvenanceTable` | Kelompok · Sumber · as-of · retrieved · verified · status | Ketiga tanggal dipisah |
| `PartialErrorCard` | "Bagian ini belum dapat dimuat" + Coba lagi | Bagian lain tetap tampil (AC-42) |
| `SkeletonBlocks` | Loading per bagian | Bukan spinner kosong |
| `ComplianceFooter` | Disclaimer | Selalu tampil |

---

## 5. Interactive States

| State | Tampilan | Perilaku |
|---|---|---|
| **Default (Visitor)** | Semua bagian terbuka, CTA FFS Lab → "Masuk" | Read-only |
| **Logged-in** | Menampilkan "Bandingkan APERD" & "Buka FFS Lab" | Entitlement FFS Lab mengikuti PB lain |
| **Loading** | Skeleton per bagian | Bagian tampil bertahap |
| **Terverifikasi** | Badge teal + tanggal | — |
| **Alert: perlu pembaruan** | Banner amber "Data sudah lama" + as-of | Nilai tetap tampil berlabel (AC-41) |
| **Alert: nilai kosong** | "Tidak tersedia pada sumber" | Bukan 0 atau estimasi (AC-09/20) |
| **Kinerja tidak memadai** | "Data historis belum cukup untuk periode ini" | Periode tersebut dinonaktifkan (AC-23) |
| **Partial error** | Kartu error di bagian terdampak + retry | Bagian lain utuh (AC-25/42) |
| **APERD belum terverifikasi** | "Ketersediaan belum terkonfirmasi" | Tanpa tombol handoff (AC-35/36) |
| **Handoff** | Modal persetujuan | Transaksi/KYC di APERD |
| **Produk tidak tersedia** | Halaman not-found/amber | Tidak mencari produk mirip (AC-03/04) |
| **DEMO** | Badge + banner di header | Wajib (AC-39) |
| **Disclaimer** | Kinerja + footer | Selalu tampil |

---

## 6. Copywriting (Bahasa Indonesia)

| Elemen | Teks |
|---|---|
| Banner demo | **DEMO / SIMULASI** — Nama produk, MI, APERD, dan angka di halaman ini fiktif untuk prototipe. |
| Status OK | Data terverifikasi · FFS per 30 Nov 2026 |
| Status stale | **Data perlu diperbarui.** Terakhir diperbarui sumber pada 14 Sep 2026. Cek dokumen resmi sebelum memakainya. |
| Kosong | Tidak tersedia pada sumber |
| Label risiko | Label risiko dari dokumen sumber. Ini bukan penilaian profil risikomu. |
| NAB | Nilai aktiva bersih per unit — harga satu unit reksa dana pada tanggal tertentu. |
| AUM | Total dana yang dikelola produk ini. |
| Expense Ratio | Biaya pengelolaan tahunan sebagai persen dari dana kelolaan. |
| Kustodian | Bank yang menyimpan aset reksa dana, terpisah dari manajer investasi. |
| Kinerja judul | Kinerja historis (return NAB) |
| Disclaimer kinerja | **Kinerja masa lalu tidak menjamin kinerja masa depan.** |
| Kinerja kurang | Data historis belum cukup untuk periode ini. |
| Partial error | **Bagian ini belum dapat dimuat.** Bagian lain tetap bisa dibaca. [Coba lagi] |
| APERD tersedia | Tersedia · diverifikasi 12 Des 2026 |
| APERD pending | Menunggu verifikasi — belum bisa dipastikan |
| APERD tidak | Tidak tersedia |
| Min. beli | Minimum pembelian berbeda tiap APERD. |
| APERD kosong | **Ketersediaan belum terkonfirmasi.** Kami belum memiliki APERD terverifikasi untuk produk ini. |
| Handoff | Kamu akan menuju **[APERD]**. Pembukaan rekening (KYC) dan pembelian terjadi sepenuhnya di sana, bukan di OrcaPedia. |
| Consent | Saya paham dan setuju melanjutkan ke APERD. |
| Disclaimer | OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana; tidak menghimpun dana dan bukan penjual efek. Bukan nasihat investasi. |

---

## 7. Rasional UX
1. **Provenance per blok** → tiap kelompok punya sumber & tanggal sendiri, tiga tanggal dipisah (BR-36).
2. **Jujur pada ketidaktahuan** → kosong, stale, sebagian gagal dibedakan tegas, tidak diisi angka karangan.
3. **Edukasi in-context** → tooltip istilah menurunkan beban kognitif Raka/Nadia tanpa menyembunyikan data Dimas.
4. **Netral & tenang** → tanpa merah/hijau pada kinerja, amber untuk peringatan, tanpa label "terbaik".
5. **Handoff aman** → status verifikasi tegas dan persetujuan eksplisit sebelum keluar (BR-46/47).
6. **Ergonomi** → 8pt grid, sentuh ≥44px, keyboard, `tabular-nums`, responsif dengan sticky CTA di mobile.
