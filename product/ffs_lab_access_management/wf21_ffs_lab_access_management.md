# WF-21 · FFS Lab Access Management
Ref: US-21, UF-21, DT-21, Brand Guideline v1.0 · Mockup: `mo21_ffs_lab_access_management.html` · Logo: Horizontal Main Logo (header) & Reverse (footer), aset identik dengan PB-17.

## 1. User Goal
Mengetahui **apakah saya boleh membuka FFS Lab**, berapa **sisa sesi**, kapan **reset**, lalu memulai/mengelola workspace tanpa kejutan kuota. Persona utama: Dimas (Plus/Premium); Raka/Nadia (Free/Basic) harus paham *kenapa* ditolak dan apa jalurnya.

## 2. Informasi Arsitektur
```
FFS Lab (login wajib)
├─ Access Gate (hasil keputusan entitlement server-side)
│   anon · no-access (Free/Basic) · expired · error (fail-closed) · quota-zero · allowed (Plus/Premium)
├─ Mulai workspace → pilih 1 produk FFS → [konfirmasi kuota (Plus)] → INITIALIZING → READY → ACTIVE
├─ Workspace Aktif → komponen FFS (stub PB-22/23) · timer idle 30 mnt · aktivitas · reconnect · tutup
└─ Sidebar: Kuota sesi · "Apa itu 1 sesi?" · Riwayat sesi + Ledger kuota
Siklus sesi: INITIALIZING → ACTIVE → COMPLETED | EXPIRED | REVOKED ; INITIALIZING → FAILED
```
Kuota Plus: 3 sesi per periode langganan, tanpa rollover, dipotong **hanya saat READY**.

## 3. Layout ASCII
**Desktop (≥1024px)**
```
┌ [Logo]       Belajar Katalog [FFS Lab]            (DP) Dimas P. [Plus] ┐
├ ⚠ DEMO / SIMULASI — data fiktif          Skenario pengguna: [▼ Plus ...]┤
│ Orca FFS Lab                                                           │
│ Bedah FFS secara interaktif untuk belajar, bukan rekomendasi.          │
│ ┌────────────────────────────────────────┐ ┌──────────────────────┐   │
│ │ Mulai workspace baru                   │ │ Kuota sesi           │   │
│ │ (◉) RDPT Samudra Obligasi   (○) RDPU … │ │ ▇▁▁  Terpakai 1/3    │   │
│ │ (○) Campuran Arunika        (○) Saham …│ │ Reset 4 Jan · no roll│   │
│ │ [ Mulai workspace ] Kuota dipotong     │ ├──────────────────────┤   │
│ │  hanya setelah workspace siap          │ │ ▾ Apa itu 1 sesi?    │   │
│ └────────────────────────────────────────┘ ├──────────────────────┤   │
│ ┌ Simulator (DEMO) ──────────────────────┐ │ Riwayat sesi         │   │
│ └────────────────────────────────────────┘ │ FL-0007 Selesai −1   │   │
│                                            │ ▸ Ledger kuota       │   │
└ Footer navy: Reverse logo + disclaimer edukatif, bukan nasihat ──────────┘
```
**Workspace aktif**
```
│ [Aktif] FL-5898                         Tidak aktif dalam  29:59       │
│ RD Pendapatan Tetap Samudra Obligasi                                   │
│ ┌ Komponen FFS ┐ ┌ Inspektur ───────────────────────────────┐        │
│ │ Expense Ratio│ │ Benchmark: Indeks obligasi pemerintah     │        │
│ │ Benchmark  ◀ │ │ Data simulasi · sumber: FFS MI (fiktif)   │        │
│ │ Top Holdings │ └───────────────────────────────────────────┘        │
│ └──────────────┘ [Kirim aktivitas] [Muat ulang] [Tutup workspace]      │
```
**Mobile (<640px)** — satu kolom: judul → Access Gate/Workspace → Kuota → Aturan sesi → Riwayat. Produk FFS 1 kolom, tombol full-width 48px, modal bottom sheet, komponen FFS menumpuk di atas inspektur.
```
┌ [Logo]        (DP)[Plus] ┐
│ ⚠ DEMO/SIMULASI [Skenario▼]│
│ Orca FFS Lab               │
│ [Gate / Mulai workspace]   │
│ [Kuota ▇▁▁ 1/3]            │
│ [▾ Apa itu 1 sesi?]        │
│ [Riwayat sesi]             │
└────────────────────────────┘
```

## 4. Komponen UI
Header+logo, user chip + badge paket · Banner DEMO + selector skenario · Access Gate (7 varian) · Kartu pilih produk FFS (radio card, 44px+) · Modal konfirmasi kuota · Kartu INITIALIZING (spinner+skeleton) · Workspace split-pane (komponen/inspektur) · Timer idle `mm:ss` · Meter kuota 3 segmen (dengan `aria-label`) · Accordion aturan sesi · Daftar riwayat + badge status · Ledger append-only · Panel simulator · Toast · Alert amber/teal.

## 5. Interactive States
| State | Tampilan & perilaku |
|---|---|
| Belum login (AC-01) | Gate "Masuk untuk membuka FFS Lab"; tidak ada sesi |
| Free/Basic (AC-03/04) | "FFS Lab belum termasuk paket X" + kartu Plus/Premium + jalur belajar Level 2 |
| Plus tersedia (AC-05/10) | Pilih produk → modal "1 dari 3 sesi (sisa N)" |
| Menyiapkan (AC-10/12) | "Kuota belum dipotong"; READY → ACTIVE + debit 1; gagal → FAILED tanpa debit |
| READY ganda / retry (AC-16) | Toast "duplikat diabaikan, debit tetap 1" |
| Kuota diambil sesi lain (AC-17) | FAILED `QUOTA_EXHAUSTED`, tanpa debit |
| Kuota habis (AC-13) | Alert amber 3/3, tanggal reset 4 Jan, tombol mulai disembunyikan |
| Premium (AC-06/18/19) | Tanpa meter 3 sesi; sesi tetap dicatat; catatan fair-use |
| Idle 30 menit (AC-22) | `EXPIRED`; kuota tidak kembali |
| Tutup manual (AC-21) | `COMPLETED`; "kuota tidak dikembalikan" |
| Reconnect (AC-27) | Sesi sama pulih, tanpa debit baru |
| Langganan berakhir (AC-07/25) | Operasi berikutnya → `REVOKED`; Gate "terkunci", tanpa grace period |
| Gangguan PB-15/20 (AC-34) | Fail-closed: "belum bisa memverifikasi paket" + Coba lagi |
| Alert/Disclaimer | Banner DEMO permanen; footer: bukan nasihat jual-beli, kinerja masa lalu ≠ masa depan |

## 6. Copywriting (ID)
- Judul: "Orca FFS Lab" · Sub: "Bedah Fund Fact Sheet secara interaktif untuk belajar, bukan rekomendasi jual-beli."
- Konfirmasi: "Workspace ini menggunakan **1 dari 3 sesi** FFS Lab periode ini (sisa saat ini: 2)."
- Jaminan: "Kuota dipotong hanya setelah workspace siap. Gagal memuat = tanpa potongan."
- Habis: "Sesi baru tersedia mulai 4 Jan 2027. Sisa sesi tidak dibawa ke periode berikutnya."
- Definisi: "1 sesi = 1 workspace untuk 1 produk FFS yang berhasil siap. Menutup sesi tidak mengembalikan kuota."
- Fail-closed: "Demi keamanan, sesi baru ditahan sampai verifikasi berhasil. Kuota Anda tidak terpengaruh."
- Berakhir: "Tidak ada masa tenggang. Perpanjang manual untuk melanjutkan."

## 7. Rasional UX
Keputusan akses ditampilkan **sebelum** tombol aksi (tidak ada tombol mati tanpa alasan); aturan sesi terbuka default (BR-25); amber menggantikan merah; konfirmasi kuota eksplisit untuk Plus (BR-23); semua entitlement dari server, simulator hanya untuk demo; keyboard, `aria-live`, target ≥44px, `tabular-nums`, `prefers-reduced-motion`.
