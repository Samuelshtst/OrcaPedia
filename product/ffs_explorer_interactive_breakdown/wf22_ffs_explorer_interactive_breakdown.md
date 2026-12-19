# WF-22 · FFS Explorer & Interactive Breakdown
Ref: US-22, UF-22, DT-22, Brand Guideline v1.0 · Mockup: `mo22_ffs_explorer_interactive_breakdown.html` · Logo: Horizontal Main Logo (header) & Reverse (footer), aset identik dengan PB-17 dan PB-21.

## 1. User Goal
Membuka satu produk, memilih **satu snapshot FFS**, lalu memahami tiap komponen (NAB, AUM, Expense Ratio, benchmark, alokasi, holdings, kinerja yang dilaporkan) **beserta sumber, tanggal data, dan batas tafsirnya**. Explorer menyajikan fakta; analisis, perbandingan, dan rekomendasi bukan bagiannya.

## 2. Informasi Arsitektur
```
FFS Explorer (hanya dengan sesi PB-21 aktif)
├─ Toolbar: [Produk ▼ dari katalog PB-24] [Snapshot ▼ (hanya PUBLISHED)]
├─ Meta snapshot: SIMULASI · data_as_of · periode · versi · Lengkap/Parsial · Segar/OUTDATED · sumber
├─ Alert: OUTDATED · Parsial
├─ Tab komponen
│   ├─ Ringkasan  → NAB · AUM · Expense Ratio · Benchmark (kartu klik)
│   ├─ Alokasi aset → bar + tabel + peringatan jumlah ≠ 100%
│   ├─ Top holdings → peringkat, bobot, "tampilkan semua"
│   ├─ Kinerja (laporan FFS) → angka apa adanya + disclaimer
│   └─ Sumber → metadata dokumen, halaman acuan, [Lihat dokumen sumber]
├─ Inspektur penjelasan (kanan / bottom-sheet di mobile): nilai · sumber · definisi · cara membaca · batasan
└─ "Di luar Explorer" → Bandingkan / Analisis risiko (PB-23)
```
Aturan: semua tab memakai `snapshot_id` yang sama; ganti snapshot = seluruh komponen berganti.

## 3. Layout ASCII
**Desktop (≥1024px)**
```
┌ [Logo]       Belajar Katalog [FFS Lab]               (DP) Dimas P. [Plus] ┐
├ ⚠ DEMO / SIMULASI — produk, angka, dokumen fiktif       Skenario: [▼ ...]  ┤
│ FFS Explorer                         Sesi FL-5898 aktif · idle dlm 29:59   │
│ ┌ Produk [RDPT Samudra Obligasi ▼]  Snapshot [30 Nov 2026 · v1 · Lengkap ▼]┐
│ ┌ [SIMULASI][Data per 30 Nov 2026][v1][Lengkap][Masih segar] ┐ ┌ Inspektur┐│
│ │ Sumber: FFS November 2026 — MI Samudra (fiktif)           │ │ NAB/unit ││
│ └───────────────────────────────────────────────────────────┘ │ Rp1.612… ││
│ [Ringkasan|Alokasi aset|Top holdings|Kinerja|Sumber]           │ Definisi  ││
│ ┌ NAB per unit ⓘ ┐ ┌ AUM ⓘ        ┐                            │ Cara baca ││
│ │ Rp1.612,7745   │ │ Rp3,41 T     │                            │ Batasan   ││
│ └ per 30 Nov·hal1┘ └──────────────┘                            ├──────────┤│
│ ┌ Expense Ratio ⓘ┐ ┌ Benchmark ⓘ  ┐                            │ Di luar   ││
│ │ 1,25%          │ │ Indeks obl…  │                            │ Explorer  ││
│ └────────────────┘ └──────────────┘                            └──────────┘│
└ Footer navy: Reverse logo + disclaimer edukatif ─────────────────────────────┘
```
**Mobile (<640px)** — toolbar bertumpuk; tab scroll horizontal; kartu 1 kolom; ketuk ⓘ/kartu membuka **bottom sheet** penjelasan; tabel tetap 2–3 kolom (tanpa scroll samping).
```
┌ [Logo]       (DP)[Plus] ┐
│ ⚠ DEMO/SIMULASI [Skenario▼]│
│ FFS Explorer · idle 29:59  │
│ Produk [▼]  Snapshot [▼]   │
│ [SIMULASI][per 30 Nov][Lengkap]│
│ [Ringkasan|Alokasi|Holdings|…]→│
│ ┌ NAB per unit ⓘ ┐         │
│ ┌ AUM ⓘ ─────────┐         │
│ ═ bottom sheet: Definisi / Cara membaca / Batasan ═│
└─────────────────────────────┘
```

## 4. Komponen UI
Header+logo · Banner DEMO + selector skenario · Bar sesi + timer idle · Select produk/snapshot (44px) · Strip metadata (chip) · Alert OUTDATED/Parsial (amber) · Tablist komponen · Kartu metrik (`aria-pressed`) · Bar alokasi + tabel interaktif · Tabel holdings + "Tampilkan semua" · Tabel kinerja + disclaimer · Daftar metadata sumber · Modal dokumen sumber (sukses/gagal) · Inspektur/bottom sheet · Kartu "Di luar Explorer" · Skeleton · Empty/error state · Simulator DEMO · Toast.

## 5. Interactive States
| State | Perilaku |
|---|---|
| Default (login, sesi aktif) | Snapshot terbaru terpilih otomatis; tanggal data selalu tampil |
| Ganti produk / snapshot | Skeleton; seluruh komponen berpindah, tak ada pencampuran periode (AC-06/31) |
| Snapshot tunggal / banyak | Select snapshot hanya berisi versi PUBLISHED; yang draft/ditolak tak terlihat |
| Tanpa snapshot (AC-07) | Empty state "Belum ada FFS yang dipublikasikan", tanpa angka placeholder |
| Parsial (AC-23) | Alert + kartu "Tidak tersedia pada dokumen ini" (bukan 0) |
| OUTDATED (AC-24) | Badge `OUTDATED · N hari` + alert, tanggal asli tetap tampil |
| Jumlah alokasi ≠ 100% (EF-14) | Peringatan amber; bobot tidak dikoreksi |
| Penjelasan belum disetujui (AC-17) | Inspektur hanya menampilkan fakta + catatan |
| Dokumen sumber gagal (AC-20) | Modal "tidak dapat dibuka"; metadata tetap ada |
| Produk dinonaktifkan (AC-04) | "Produk tidak tersedia"; tak diganti produk lain |
| Gangguan jaringan (AC-32) | Error + kode rujukan + Coba lagi; pilihan produk dipertahankan |
| Sesi berakhir (AC-01/33) | Data tak ditampilkan; CTA "Buka FFS Lab" (PB-21) |
| Minta banding/risiko (AC-28/29) | Modal: fitur ada di PB-23; tidak ada ranking/skor |
| Alert/Disclaimer | Label SIMULASI permanen; "Kinerja masa lalu tidak menjamin…"; bukan rekomendasi |

## 6. Copywriting (ID)
- Judul: "FFS Explorer" · Sub: "Jelajahi isi Fund Fact Sheet per komponen. Fakta dari dokumen, bukan rekomendasi."
- Tidak ada data: "Tidak tersedia pada dokumen ini"
- Outdated: "Data ini sudah lewat batas kesegaran. Tanggal asli data: 30 Juni 2026. Jangan dianggap sebagai data terkini."
- Parsial: "Bagian yang tidak tercantum di dokumen ini: Benchmark, Kinerja."
- Alokasi: "Jumlah bobot 99,8%, bukan 100%. Angka ditampilkan sesuai dokumen; kami tidak mengoreksinya."
- Kinerja: "Kinerja masa lalu tidak menjamin kinerja masa depan."
- Batas fitur: "Perbandingan, risiko, dan performa dihitung di Analisis FFS (PB-23)."
- Sesi: "Demi keamanan, data FFS hanya tampil saat sesi FFS Lab aktif."

## 7. Rasional UX
Setiap angka selalu berdampingan dengan **tanggal, sumber, halaman**; ketiadaan data dinyatakan eksplisit; amber untuk perhatian (bukan merah); penjelasan 3 lapis (definisi → cara membaca → batasan) menekankan bahwa angka bukan sinyal transaksi; keyboard penuh, `aria-live`, target ≥44px, `tabular-nums`, `prefers-reduced-motion`.
