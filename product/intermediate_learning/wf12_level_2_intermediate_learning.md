# WF-12: Level 2, Intermediate Learning

| Atribut | Isi |
|---|---|
| PB / Prioritas | PB-12 / Must, Phase 1 |
| Sumber | `us12`, `uf12`, `dt12`, `brand_guideline_orcapedia.md`, PRD (BR-05, BR-12 sampai BR-14, BR-20) |
| Aktor | Registered User: Free, Basic, Plus, Premium |
| Mockup | `mo12_level_2_intermediate_learning.html` (semua data berlabel **simulasi**) |
| Logo | Aset resmi yang sama dengan mo6/mo7: PNG, `h-8 md:h-9 w-auto`, reverse di footer, favicon logomark |

## 1. User goal

Pengguna ingin tahu **apa yang boleh dibuka sekarang**, **berapa kuota tersisa**, dan **kapan kuota kembali**, lalu membuka satu unit materi tanpa kejutan.

Prinsip desain:
- Status akses selalu terlihat (kartu kuota), tidak perlu dicari.
- Setiap kartu unit menyatakan akibatnya **sebelum** diklik: "Memakai 1 slot", "Buka lagi tanpa slot", atau "Tanpa batas".
- Slot hanya terpakai setelah pengguna **mengonfirmasi** (Free, unit baru). Artikel dan video dalam satu unit = 1 slot (BR-20, AC-05).
- Kuota habis memakai amber yang menenangkan, tanpa dorongan beli. Level 1 tetap gratis (AC-31).
- Semua angka kuota dan waktu berasal dari server; jam perangkat tidak dipakai (AC-22).

## 2. Informasi arsitektur

```
Level 2 (/belajar/level-2)                    [login wajib, AC-03]
├─ Header halaman: judul, label Data simulasi, disclaimer edukasi
├─ Panel kuota / akses (sidebar desktop, kartu atas di mobile)
│   ├─ Free: 3 slot, sisa, periode 5 jam, hitung mundur reset
│   └─ Basic/Plus/Premium: "Akses tanpa batas"
├─ Banner kondisi (status paket tidak pasti, layanan kuota down, sinkron progres)
├─ Filter: topik + "Jalur belajar saya"
├─ Katalog unit Level 2 (kartu, status akses per kartu)
├─ Dialog: konfirmasi pakai slot | kuota habis | layanan kuota tidak tersedia
└─ Penampil unit: tab Artikel / Video (satu unit, satu slot)
Keluar: Level 1 (gratis), Paket belajar (tautan informatif), Dashboard (PB-08)
```

## 3. Layout ASCII

### Desktop (≥1024px)

```
┌────────────────────────────────────────────────────────────────────────────┐
│ [OrcaPedia logo]    Beranda  Belajar●  Katalog                      (RA)   │
├────────────────────────────────────────────────────────────────────────────┤
│ Belajar / Level 2                                       [Data simulasi]    │
│ Level 2: Intermediate                                                      │
│ (i) Materi edukasi, bukan nasihat investasi. Kinerja masa lalu tidak ...   │
│ [Panel simulasi: Paket v  Kuota v  Gangguan v  (Percepat reset)]           │
├──────────────────────────────────────────────┬─────────────────────────────┤
│ [Semua][Membaca FFS][Biaya][Kinerja][Kasus]  │ ┌ Kuota belajar Level 2 ──┐ │
│ [ ] Hanya jalur belajar saya                 │ │ [■][■][ ]  Sisa 1 dari 3 │ │
│ ┌──────────────┐ ┌──────────────┐            │ │ Kuota kembali dalam      │ │
│ │ Membaca FFS  │ │ Biaya        │            │ │ 03:12:45  [=====-----]   │ │
│ │ Judul unit   │ │ Judul unit   │            │ │ 1 unit = 1 slot, artikel │ │
│ │ 4 mnt [A][V] │ │ 4 mnt [A][V] │            │ │ dan video sama           │ │
│ │ Memakai 1 slot│ │ Buka lagi    │           │ └──────────────────────────┘ │
│ │ [Buka unit]  │ │ [Buka lagi]  │            │ (sticky)                     │
│ └──────────────┘ └──────────────┘            │                              │
├──────────────────────────────────────────────┴─────────────────────────────┤
│ FOOTER navy: logo reverse + disclaimer kepatuhan                           │
└────────────────────────────────────────────────────────────────────────────┘
```

### Mobile (<768px)

```
┌──────────────────────────┐
│ [OrcaPedia logo]    (RA) │
├──────────────────────────┤
│ Level 2: Intermediate    │
│ (i) Disclaimer ringkas   │
│ ┌ Kuota Level 2 ───────┐ │
│ │ [■][■][ ] Sisa 1/3   │ │
│ │ Kembali dalam 03:12  │ │
│ └──────────────────────┘ │
│ [Panel simulasi]         │
│ chips: Semua Membaca...→ │  (scroll horizontal)
│ ┌ kartu unit (1 kolom) ┐ │
│ └──────────────────────┘ │
│ Dialog = bottom sheet    │
│ Penampil = layar penuh   │
└──────────────────────────┘
```

## 4. Daftar komponen UI

| Komponen | Fungsi | Catatan |
|---|---|---|
| Logo horizontal | Navigasi merek | Aset resmi yang sama dengan mo6/mo7; reverse di footer. |
| Kartu kuota (Free) | AC-07, AC-27 | 3 slot visual, sisa, bar periode, hitung mundur dari waktu server. Sebelum konsumsi pertama: "Periode belum dimulai". |
| Kartu akses tanpa batas | AC-09 sampai AC-11 | Nama paket aktif; tidak menampilkan kuota Free (AC-30). |
| Banner kondisi | AC-19, AC-20, AC-26 | Amber untuk status paket tidak pasti dan layanan kuota; slate untuk sinkron progres. |
| Chip filter + toggle jalur | Discovery | Toggle memakai assignment PB-08; bukan bukti entitlement (AF-10, AF-11). |
| Kartu unit | AC-01 | Topik, judul, ringkasan, durasi, ikon format, penanda jalur, status akses, tombol. |
| Status akses kartu | Transparansi | `Tanpa batas`, `Buka lagi tanpa slot`, `Memakai 1 slot`, `Menunggu reset`, `Layanan kuota tertunda`. |
| Dialog konfirmasi slot | Mencegah kuota terbuang | Hanya untuk Free dan unit baru. Fokus ke tombol utama, Esc menutup. |
| Dialog kuota habis | AC-06 | Waktu reset, unit lama tetap bisa dibuka, tautan paket bersifat informatif. |
| Penampil unit | Akses materi | Tab Artikel/Video untuk unit yang sama; tidak ada konsumsi kedua. Tombol "Kembali ke katalog". |
| Toast reset | AC-08 | "Kuota Anda sudah kembali" saat window berakhir. |
| Panel simulasi | Prototipe saja | Paket, kondisi kuota, gangguan, percepat reset. Tidak ada di produksi. |

## 5. Interactive states

| State | Perilaku UI | Rujukan |
|---|---|---|
| Default Free, kuota sebagian | Kartu kuota 1 dari 3 terpakai, hitung mundur berjalan, kartu unit baru berlabel "Memakai 1 slot". | AC-04, 07 |
| Free, periode belum dimulai | 3 slot kosong, teks "Periode 5 jam dimulai saat Anda membuka unit pertama". | AC-07 |
| Free, kuota habis | Kartu amber, unit baru "Menunggu reset" (tombol nonaktif), unit lama "Buka lagi tanpa slot". | AC-06, 15 |
| Logged-in Basic/Plus/Premium | Kartu "Akses tanpa batas", tanpa hitung mundur, semua unit "Tanpa batas". | AC-09 sampai 11, 30 |
| Konfirmasi slot | Dialog sebelum konsumsi; batal tidak mengubah kuota. | AC-04, 16 |
| Re-access | Unit sudah dikonsumsi dibuka lagi tanpa dialog dan tanpa slot. | AC-05, 15 |
| Artikel lalu video | Pindah tab dalam satu unit tidak mengurangi slot. | AC-05, AF-06 |
| Unit satu media | Hanya tab yang ada; tetap 1 slot. | AF-14 |
| Status paket tidak pasti | Banner amber; akses mengikuti Free sampai terkonfirmasi (paket tidak dianggap aktif). | AC-13, 19, EF-12 |
| Layanan kuota tidak tersedia | Unit baru Free ditunda (fail-closed); unit lama tetap bisa dibuka. | AC-20, EF-07 |
| Sinkron progres tertunda | Chip slate di penampil; akses tidak terganggu. | AC-26, AF-15 |
| Reset 5 jam | Toast, 3 slot kembali, hitung mundur hilang. | AC-08, AF-07 |
| Alert/Disclaimer | Banner edukasi selalu terlihat; footer kepatuhan. | PRD BR-51 |
| Produksi saja | Belum login: arahkan login (AC-03). Unit non-published tidak tampil (AC-02). Media gagal: pesan + kebijakan kompensasi slot (AC-18). | EF-01, 04, 11 |

## 6. Copywriting (Bahasa Indonesia)

| Elemen | Teks |
|---|---|
| H1 | Level 2: Intermediate |
| Subjudul | Belajar membaca dan membandingkan informasi produk reksa dana lebih dalam. |
| Banner | Materi ini edukasi, bukan nasihat investasi. Kinerja masa lalu tidak menjamin kinerja masa depan. Angka contoh adalah data simulasi. |
| Kartu kuota (Free) | Kuota belajar Level 2 / Sisa 2 dari 3 unit |
| Bantuan | Satu unit dihitung satu slot, walau berisi artikel dan video. Membuka ulang unit yang sama tidak memakai slot lagi. |
| Periode belum mulai | Periode 5 jam dimulai saat Anda membuka unit pertama. |
| Hitung mundur | Kuota kembali dalam 03:12:45 |
| Kartu tanpa batas | Akses tanpa batas. Paket Plus aktif; semua unit Level 2 bisa dibuka tanpa kuota. |
| Status kartu | Memakai 1 slot / Buka lagi tanpa slot / Tanpa batas / Menunggu reset |
| Dialog konfirmasi | Buka unit ini? Unit ini memakai 1 dari 2 slot tersisa. Artikel dan videonya tetap satu slot. [Buka unit] [Batal] |
| Dialog kuota habis | Kuota Level 2 sedang habis. Unit baru bisa dibuka dalam 03:12:45. Unit yang sudah Anda buka tetap bisa dibaca ulang. Level 1 selalu gratis. |
| Status paket tidak pasti | Kami sedang memeriksa status paket Anda. Selama belum terkonfirmasi, akses mengikuti ketentuan Free. |
| Layanan kuota | Layanan kuota sedang tidak tersedia. Unit baru ditunda sementara agar kuota Anda tetap akurat. Coba lagi sebentar lagi. |
| Sinkron progres | Progres belajar akan disimpan otomatis begitu koneksi layanan pulih. |
| Toast reset | Kuota Level 2 Anda sudah kembali: 3 slot tersedia. |
| Footer kepatuhan | OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. |

## 7. Rasional UX dan kepatuhan

- **Konsekuensi di depan.** Kuota adalah sumber gesekan; label di kartu dan dialog konfirmasi menghilangkan kejutan.
- **Amber, bukan merah.** Kuota habis adalah batas edukatif, bukan kesalahan (brand guideline: Warm Amber, Sonar Guard).
- **Tanpa dorongan beli.** Tautan paket hanya informatif, sejalan dengan "tanpa memaksa pembelian" (AF-13).
- **Fail-closed terlihat.** Saat layanan bermasalah, UI menjelaskan alasan dan apa yang masih bisa dilakukan.
- **Server-side.** Mockup mensimulasikan keputusan dengan state lokal; produksi harus memakai entitlement PB-15/PB-20, konsumsi atomik, dan waktu server (AC-13, 16, 17, 22).
- **Angka tabular** untuk hitung mundur dan sisa kuota; fokus keyboard terlihat; dialog dapat ditutup dengan Esc.

## 8. Keputusan terbuka

1. **Awal periode lima jam.** UF-12 merekomendasikan rolling sejak konsumsi pertama (mockup memakai ini, sehingga hitung mundur tampil sejak slot pertama dipakai). PRD 5.4 menyebut periode dimulai setelah unit ketiga tercatat. Perlu keputusan PO; jika PRD yang dipakai, hitung mundur hanya tampil saat kuota habis.
2. Titik konsumsi: saat access grant (mockup) atau saat media mulai.
3. Kompensasi slot jika media provider gagal setelah konsumsi.
4. Perlakuan unit lama setelah subscription berakhir.
5. Batas durasi akses unit yang sudah dikonsumsi dan proteksi abuse.
