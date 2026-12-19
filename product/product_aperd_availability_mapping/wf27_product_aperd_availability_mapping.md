# WF-27: Product & APERD Availability Mapping
**Ref:** US-27 · UF-27 · DT-27 · Brand Guideline v1.0 · BR-36–48, BR-50, BR-53–54 · Prioritas 28/30 · Phase 3 (simulasi berlabel di Phase 1)

---

## 1. User Goal

| Aktor | Goal | Kebutuhan UX |
|---|---|---|
| **Siti** (Comparer) | Tahu APERD mana yang *benar-benar* menyediakan produk, min. beli, biaya, lalu lanjut | Status tegas per APERD, ketentuan per APERD, sumber & tanggal, handoff hanya jika terverifikasi |
| **Nadia / Raka** | Tidak mengira produk ada di semua aplikasi | Bahasa sederhana, pembeda "Menunggu verifikasi" vs "Tidak tersedia" |
| **Dimas** | Menilai kesegaran & asal data | `data as-of`, diambil, diverifikasi, berlaku sampai — dipisah |
| **Data Operator** | Mengumpulkan bukti ketersediaan | Form bukti, status awal Pending, riwayat jelas |
| **Reviewer** | Menyetujui status dengan bukti | Tidak bisa menyetujui tanpa bukti; keputusan tercatat append-only |

**Prinsip:** *ada di katalog ≠ tersedia di APERD.* `AVAILABLE` hanya dengan bukti & belum kedaluwarsa; `NOT_AVAILABLE` juga butuh bukti; tidak ada data ≠ tidak tersedia; kosong ≠ nol; urutan APERD netral (bukan komisi/sponsor).

---

## 2. Arsitektur Informasi

```
PB-27
├── A. Tampilan Pengguna (bagian "APERD" di PB-25 / halaman ketersediaan)
│   ├── Header produk (PB-24): nama · kategori · MI · DEMO
│   ├── Ringkasan status: Tersedia n · Menunggu n · Tidak tersedia n · Perlu pembaruan n
│   ├── Filter status + Urutan netral (A–Z)
│   ├── Kartu APERD: status · ketentuan · sumber · tanggal · [Lanjut ke APERD]*
│   │      *hanya jika AVAILABLE & masih berlaku → modal persetujuan (PB-29)
│   ├── Empty: belum ada APERD terverifikasi
│   └── Disclaimer (KYC & transaksi di APERD)
└── B. Admin Console (RBAC PB-30)
    ├── Tabel mapping produk × APERD (filter produk/APERD/status)
    ├── Detail mapping: Ketentuan (berversi) · Bukti & sumber · Riwayat verifikasi (append-only)
    ├── Aksi: Tambah mapping · Lampirkan bukti · Setujui Tersedia/Tidak tersedia · Tandai perlu pembaruan
    └── Audit event (tanpa secret)
```

**Status:** `AVAILABLE` (teal) · `NOT_AVAILABLE` (abu) · `PENDING_VERIFICATION` (amber) · `OUTDATED_NEEDS_UPDATE` (amber, garis putus).
**Nilai ketentuan:** angka · `Rp0` (benar-benar nol) · `Tidak berlaku` · `Tidak disediakan sumber`.

---

## 3. Sketsa Layout ASCII

### 3.1 Desktop — Tampilan Pengguna

```
┌────────────────────────────────────────────────────────────────────────────┐
│ [Logo OrcaPedia]           Katalog · Belajar · Harga        [Masuk]/(Nadia) │
├────────────────────────────────────────────────────────────────────────────┤
│ ← Sim Pendapatan Tetap Stabil  [RDPT][DEMO]                                 │
│ Ketersediaan di APERD                                                       │
│ ⓘ Ada di katalog tidak berarti tersedia di semua APERD.                     │
│ [Tersedia 2] [Menunggu 1] [Tidak tersedia 1] [Perlu pembaruan 1]  Urut: A–Z │
├───────────────────────────────────────┬────────────────────────────────────┤
│ ● APERD Contoh A        [Tersedia]    │ ◐ APERD Contoh C   [Menunggu]      │
│ Min. beli awal   Rp10.000             │ Belum ada bukti memadai.           │
│ Min. beli lanjut Rp10.000             │ Tidak ditampilkan sebagai tersedia.│
│ Biaya pembelian  Rp0                  │                                    │
│ Pembayaran       Transfer, e-wallet   │                                    │
│ Sumber: Dokumen APERD (sim.)          │                                    │
│ Data 12 Des · Diverifikasi 14 Des     │                                    │
│ Berlaku s.d. 14 Mar 2027              │                                    │
│ [Lanjut ke APERD Contoh A]            │                                    │
├───────────────────────────────────────┼────────────────────────────────────┤
│ ○ APERD Contoh B   [Tidak tersedia]   │ ⚠ APERD Contoh D [Perlu pembaruan] │
│ Terverifikasi tidak menyediakan       │ Status lama tidak ditampilkan      │
│ produk ini.                           │ sebagai terkini. Tanpa tombol.     │
└───────────────────────────────────────┴────────────────────────────────────┘
│ ⚠ KYC, pembukaan rekening, dan transaksi dilakukan di APERD, bukan Orca.    │
```

### 3.2 Mobile

```
┌─────────────────────────┐
│ [Logo]        [Masuk] ☰ │
│ Sim Pendapatan Tetap…   │
│ Ketersediaan di APERD   │
│ ⓘ Ada di katalog ≠ ada  │
│   di semua APERD        │
│ [Semua][Tersedia]…→     │
│ ┌─────────────────────┐ │
│ │ APERD Contoh A      │ │
│ │ [Tersedia]          │ │
│ │ Min. beli Rp10.000  │ │
│ │ Biaya Rp0           │ │
│ │ ▸ Sumber & tanggal  │ │
│ │ [Lanjut ke APERD]   │ │
│ └─────────────────────┘ │
│ (kartu lain…)           │
└─────────────────────────┘
```

### 3.3 Desktop — Admin Console

```
┌────────────────────────────────────────────────────────────────────────────┐
│ [Logo] Admin · Product & APERD Mapping    Peran: [Data Operator ▾]          │
├────────────────────────────────────────────────────────────────────────────┤
│ Produk [Semua ▾]  APERD [Semua ▾]  Status [Semua ▾]      [+ Tambah mapping] │
├──────────────┬──────────────┬───────────────┬──────────────┬───────────────┤
│ Produk       │ APERD        │ Status        │ Diverifikasi │ Berlaku s.d.  │
│ Sim Pend.…   │ Contoh A     │ AVAILABLE     │ 14 Des 2026  │ 14 Mar 2027   │
│ Sim Pend.…   │ Contoh C     │ PENDING       │ —            │ —             │
├──────────────┴──────────────┴───────────────┴──────────────┴───────────────┤
│ DETAIL: Sim Pend.… × Contoh C                                               │
│ Ketentuan (v1): min. beli awal Tidak disediakan sumber · biaya …           │
│ Bukti: [belum ada]                                                          │
│ [Lampirkan bukti]  [Setujui Tersedia]  [Setujui Tidak tersedia]  [Perlu pembaruan]│
│ RIWAYAT (append-only): waktu · actor · aksi · dari→ke · catatan             │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Daftar Komponen UI

| Komponen | Deskripsi | Aturan |
|---|---|---|
| `ProductHeader` | Nama, kategori, MI, DEMO | Dari PB-24 |
| `StatusSummary` | Hitungan per status | Hanya record valid |
| `StatusFilterChips` | Semua / Tersedia / Menunggu / Tidak tersedia / Perlu pembaruan | Keyboard |
| `AperdCard` | Status, ketentuan, sumber, tanggal, aksi | Ketentuan per APERD, tidak digeneralisasi |
| `StatusBadge` | 4 status + ikon (tidak hanya warna) | Aksesibel |
| `TermsList` | Min. beli awal/lanjut, biaya, pembayaran | Bedakan Rp0 / Tidak berlaku / Tidak disediakan sumber |
| `ProvenanceBlock` | Sumber, data as-of, diverifikasi, berlaku s.d. | Tanggal terpisah (BR-36) |
| `FreshnessNote` | "Perlu pembaruan" | Status lama tidak tampil sebagai terkini (AC-10) |
| `HandoffModal` | Ringkasan + persetujuan | Hanya untuk AVAILABLE & fresh; transaksi di APERD |
| `EmptyState` | Belum ada APERD terverifikasi | Tanpa tombol handoff |
| `MappingTable` (admin) | Produk × APERD | Filter + status |
| `EvidenceForm` | Jenis sumber, referensi, tanggal data | Validasi wajib |
| `ApprovalActions` | Setujui / Tolak / Perlu pembaruan | Hanya Reviewer; butuh bukti |
| `VerificationTimeline` | Riwayat append-only | Tidak bisa diedit/dihapus |
| `RoleSwitcher` (prototipe) | Operator · Reviewer · Tanpa izin | Alat demo |
| `ComplianceFooter` | Disclaimer | Selalu tampil |

---

## 5. Interactive States

| State | Tampilan | Perilaku |
|---|---|---|
| **Default (Visitor)** | Semua kartu terbuka | Handoff tetap hanya untuk AVAILABLE |
| **Logged-in** | + tombol "Bandingkan APERD" (PB-28) | Entitlement mengikuti PB lain |
| **Loading** | Skeleton kartu | — |
| **Alert: Menunggu verifikasi** | Amber + "belum dapat dipastikan" | Tanpa handoff (AC-03/09) |
| **Alert: Perlu pembaruan** | Amber putus + penjelasan | Tanpa handoff (AC-10) |
| **Tidak tersedia** | Abu + "terverifikasi" | Berbeda dari Menunggu |
| **Empty** | "Belum ada APERD terverifikasi" | AC-36 |
| **Error** | "Ketersediaan belum dapat dimuat" + coba lagi | Tidak menampilkan data lama sebagai fresh |
| **Admin: tanpa izin** | Penolakan + security event | AC-07 |
| **Admin: bukti kurang** | `EVIDENCE_REQUIRED` | Status tetap |
| **Admin: duplikat** | `MAPPING_DUPLICATE` | Satu pasangan produk–APERD |
| **Disclaimer** | Footer + banner | Selalu terlihat |

---

## 6. Copywriting (Bahasa Indonesia)

| Elemen | Teks |
|---|---|
| H1 | **Ketersediaan di APERD** |
| Sub | Ada di katalog tidak berarti tersedia di semua APERD. Cek dulu sebelum melangkah. |
| Demo | **DEMO / SIMULASI** — APERD, ketentuan, dan tanggal di halaman ini fiktif untuk prototipe. |
| Tersedia | Tersedia · terverifikasi {tanggal} |
| Menunggu | **Menunggu verifikasi.** Belum ada bukti memadai, jadi belum bisa dipastikan. |
| Tidak tersedia | Terverifikasi: produk ini tidak tersedia di APERD ini. |
| Perlu pembaruan | **Perlu pembaruan.** Status sebelumnya sudah melewati masa berlaku dan tidak ditampilkan sebagai terkini. |
| Min. beli | Minimum pembelian awal / berikutnya — berbeda tiap APERD |
| Nilai kosong | Tidak disediakan sumber · Tidak berlaku · Rp0 |
| Empty | **Belum ada APERD terverifikasi untuk produk ini.** Kami tidak menampilkan tombol lanjut sampai ada bukti. |
| Error | **Ketersediaan belum dapat dimuat.** Coba lagi sebentar. |
| Urutan | Diurutkan A–Z berdasarkan nama APERD. Tidak dipengaruhi komisi atau sponsor. |
| Handoff | Kamu akan menuju **{APERD}**. Pembukaan rekening (KYC) dan pembelian terjadi sepenuhnya di sana. OrcaPedia tidak menerima dana kamu. |
| Consent | Saya paham dan setuju melanjutkan ke APERD. |
| Admin: bukti | Bukti diperlukan sebelum status Tersedia / Tidak tersedia dapat disetujui. |
| Admin: izin | Hanya Reviewer yang dapat menyetujui status. |
| Disclaimer | Informasi ketersediaan bersifat edukatif dan dapat berubah. OrcaPedia bukan APERD, tidak menghimpun dana, dan bukan penjual efek. Bukan nasihat investasi. |

---

## 7. Rasional UX
1. **Status ≠ warna saja** → ikon + teks; amber untuk menunggu/perlu pembaruan, tidak merah.
2. **Jujur pada ketidakpastian** → "Menunggu verifikasi" dan "Tidak tersedia" dibedakan tegas.
3. **Ketentuan per APERD** → tiap kartu punya min. beli/biaya sendiri; kosong ≠ nol.
4. **Provenance** → empat tanggal berbeda dan sumber terlihat.
5. **Gerbang handoff** → tombol hanya muncul bila terverifikasi & fresh, plus persetujuan eksplisit.
6. **Admin aman** → pemisahan peran, bukti wajib, riwayat append-only, status tak bisa diset client.
7. **Ergonomi** → 8pt grid, sentuh ≥44px, keyboard, `tabular-nums`, responsif.
