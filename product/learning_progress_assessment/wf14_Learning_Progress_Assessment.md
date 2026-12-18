# WF-14: Learning Progress & Assessment

| Atribut | Isi |
|---|---|
| PB / Prioritas | PB-14, Must, Phase 1 |
| Sumber | `us14`, `uf14`, `dt14`, `brand_guideline_orcapedia.md` |
| Halaman utama | **Detail Learning Unit** (progres + komponen belajar + kuis), diakses dari PB-08 atau Education Center |
| Persona utama | Raka (Anxious Beginner, Level 1), Nadia (Level 2, kuota) |
| Output | `mo14_Learning_Progress_Assessment.html` |

---

## 1. User Goal

> *"Saya ingin tahu sudah sampai mana belajarnya, lanjut persis dari titik terakhir, dan tahu apakah saya benar-benar paham, tanpa merasa dihakimi."*

| Tujuan pengguna | Jawaban di UI |
|---|---|
| Lihat progres unit | Cincin progres 3 segmen (Artikel, Video, Kuis), bobot sama |
| Lanjut dari posisi terakhir | CTA tunggal "Lanjutkan: Video dari 01:15" (lintas perangkat, dari server) |
| Menyelesaikan materi | Artikel: baca ≥90% lalu **Tandai Selesai**. Video: ≥90% durasi unik tertonton |
| Menguji pemahaman | Kuis mini 2 soal, lulus ≥70%, ulang tanpa batas dan tanpa jeda |
| Tahu alasan bila terkunci | Pesan akses dari PB-12/PB-13, bukan dari PB-14 |

**Prinsip:** progres hanya berubah karena aktivitas belajar yang sah. Akses atau kuota tidak pernah dihitung sebagai belajar (AC-11). Gagal kuis memakai warna Warm Amber, bukan merah.

---

## 2. Informasi Arsitektur (IA)

```
Belajar (Education Center / PB-08)
└── Detail Learning Unit  ← halaman PB-14
    ├── Banner status (tamu | versi baru | koreksi kritis | penyimpanan gagal)
    ├── Hero unit: judul, level, versi, cincin progres, CTA lanjutkan
    ├── Komponen belajar
    │   ├── C1 Artikel (wajib)        → event dari PB-09
    │   ├── C2 Video (wajib)          → event dari PB-10
    │   └── C3 Pelengkap (opsional)   → tidak menghalangi selesai
    ├── Kuis mini (wajib)
    │   ├── Dialog: Soal → Kirim → Menilai → Hasil + pembahasan
    │   └── Riwayat attempt (terbaik & terbaru)
    └── Sidebar: ringkasan 3 komponen, aturan penyelesaian, disclaimer
```

| Area | Source of truth |
|---|---|
| Status, persen, posisi resume, attempt, skor, `passed` | PB-14 (server). `localStorage` hanya simulasi demo |
| Isi artikel / video | PB-09 / PB-10 |
| Unit, versi, `is_required` | PB-11 |
| Kuota Level 2, entitlement Level 3 | PB-12 / PB-13 / PB-20 |

---

## 3. Layout Desktop (≥1024px)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ◖ OrcaPedia     Dashboard   [Belajar]   Hasil Profil               (RP) Raka │ A
├──────────────────────────────────────────────────────────────────────────────┤
│ Belajar › Level 1 › Modul 2                                                  │ B
│ ┌ BANNER (opsional): tamu / versi baru / koreksi kritis / gagal simpan ─────┐ │
│ └───────────────────────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────┬────────────────────────┤
│ ┌─────────────────────────────────────────────────┐ │ ┌────────────────────┐ │
│ │ Modul 2: Memahami Risiko Reksa Dana    ((35%))  │ │ │ RINGKASAN          │ │ C
│ │ [Level 1] [Versi 2] [±15 menit]        3 segmen │ │ │ ✓ Artikel     69%  │ │
│ │ Terakhir belajar 17 Des 2026, 20:41             │ │ │ ◔ Video       35%  │ │
│ │ [ Lanjutkan artikel dari 62% ]  ● Tersimpan     │ │ │ ○ Kuis         0%  │ │
│ └─────────────────────────────────────────────────┘ │ └────────────────────┘ │
│ ┌ C1 Artikel · Wajib · Sedang berjalan ───────────┐ │ ┌────────────────────┐ │
│ │ ┌ area baca (scroll) ─────────────────────────┐ │ │ │ CARA PROGRES       │ │ D
│ │ │ ...                                         │ │ │ │ dihitung           │ │
│ │ └─────────────────────────────────────────────┘ │ │ │ • Bobot sama       │ │
│ │ Kedalaman baca ▓▓▓▓▓▓░░░|90%   [Tandai Selesai] │ │ │ • Artikel ≥90%+aksi│ │
│ └─────────────────────────────────────────────────┘ │ │ • Video ≥90% unik  │ │
│ ┌ C2 Video · Wajib ───────────────────────────────┐ │ │ • Kuis ≥70%        │ │
│ │ [ ▶ player 04:00 ]  [Putar] [Lompat ke 03:00]   │ │ └────────────────────┘ │
│ │ ▓▓░░▓▓▓░░░░░░░░ cakupan tonton unik 31%         │ │ ┌────────────────────┐ │
│ └─────────────────────────────────────────────────┘ │ │ ⓘ DISCLAIMER       │ │ E
│ ┌ C3 Glosarium · Pelengkap ───────────────────────┐ │ └────────────────────┘ │
│ ┌ C4 Kuis mini · Wajib · 2 soal · lulus 70% ──────┐ │                        │
│ │ [Mulai kuis]   Terbaik – · Terbaru –            │ │                        │
│ │ Riwayat: #1 Tidak dilanjutkan (bukan gagal)     │ │                        │
│ └─────────────────────────────────────────────────┘ │                        │
├─────────────────────────────────────────────────────┴────────────────────────┤
│ ◖ OrcaPedia · OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek │
└──────────────────────────────────────────────────────────────────────────────┘
```

**Dialog kuis (modal):**
```
┌──────────────────────────────────────────┐
│ Kuis mini · Attempt #2              [✕]  │
│ Soal 1 dari 2   ▓▓▓▓░░░░                 │
│ Kinerja masa lalu sebuah reksa dana…     │
│ ( ) menjamin kinerja masa depan          │  tanpa kunci jawaban
│ (•) tidak menjamin kinerja masa depan    │  sebelum Kirim
│ ( ) ...                                  │
│ Tanpa batas waktu.   [Sebelumnya][Lanjut]│
└──────────────────────────────────────────┘
Hasil: 50%  ·  1 dari 2 benar  ·  [Belum lulus, batas 70%]
       Pembahasan per soal   [Coba lagi]  [Tutup]
```

## 4. Layout Mobile (<768px)

```
┌───────────────────────────┐
│ ◖ OrcaPedia          (RP) │
├───────────────────────────┤
│ Belajar › Modul 2         │
│ [banner jika ada]         │
│ Modul 2: Memahami Risiko… │
│ [L1][V2]        ((35%))   │
│ Terakhir 17 Des, 20:41    │
│ ┌ C1 Artikel ───────────┐ │
│ │ area baca / meter     │ │
│ │ [Tandai Selesai]      │ │
│ └───────────────────────┘ │
│ ┌ C2 Video ─────────────┐ │
│ ┌ C3 Pelengkap ─────────┐ │
│ ┌ C4 Kuis mini ─────────┐ │
│ ┌ Ringkasan / Aturan ───┐ │
│ ⓘ Disclaimer · footer     │
├───────────────────────────┤
│ [ Lanjutkan: Video 01:15 ]│  ← sticky, tinggi 44px+
└───────────────────────────┘
```
Dialog kuis tampil layar penuh (bottom sheet) pada mobile. Satu kolom, area sentuh ≥44px.

---

## 5. Daftar Komponen UI

| ID | Komponen | Isi / perilaku | Data |
|---|---|---|---|
| A1 | Header + logo horizontal | Logo resmi `LOGO_ORCA_OPT.jpeg` (varian horizontal, di-trace ke SVG): brandmark Orca Navy + aksen Teal, `Orca` Navy bold, `Pedia` Teal. Dipakai sama di header, footer, dan favicon | statis |
| B1 | Breadcrumb | Belajar › Level › Modul | PB-11 |
| B2 | Banner status | Info (teal) atau peringatan (amber), `role=status` | sesi, versi, layanan |
| C1 | Progress Ring | 3 segmen, tiap segmen terisi sesuai persen komponen, angka `tabular-nums` | `progressPercent` |
| C2 | Resume CTA | Satu aksi berikutnya yang relevan | `resumeAnchor`, `resumePositionSeconds` |
| C3 | Save indicator | "Tersimpan (simulasi di perangkat ini)" / "Belum tersimpan" | status simpan |
| C4 | Status chip | Belum dimulai, Sedang berjalan, Selesai, Lulus, Belum lulus, Tidak dilacak | status komponen |
| C5 | Article Reader | Area baca, meter kedalaman + penanda 90%, tombol Tandai Selesai | PB-09 + PB-14 |
| C6 | Video Player (sim) | Putar/Jeda, seek, bar cakupan unik 48 sel | PB-10 + PB-14 |
| C7 | Supplementary Row | Label "Pelengkap", tidak menghalangi | `is_required=false` |
| C8 | Quiz Card | Aturan, CTA (Mulai / Lanjutkan Attempt / Coba lagi), terbaik & terbaru | assessment |
| C9 | Quiz Dialog | Stepper, radio besar, Kirim aktif bila semua terjawab | tanpa `is_correct` |
| C10 | Result Panel | Skor, status, pembahasan setelah submit | `scorePercent`, `passed` |
| C11 | Attempt History | Daftar attempt, `ABANDONED` bukan gagal | attempts |
| C12 | Locked Card | Alasan akses dari PB-12/PB-13, countdown reset | access decision |
| D1 | Rules Card | Aturan penyelesaian dalam bahasa awam | baseline DEC-14 |
| E1 | Disclaimer | Kuis bukan sertifikasi, bukan nasihat investasi | statis |
| F1 | Skeleton | Placeholder saat memuat dan saat menilai | N/A |
| G1 | Prototype Panel | Simulasi state (hanya demo) | N/A |

---

## 6. Interactive States

### 6.1 Sesi dan akses
| State | Tampilan | Aturan |
|---|---|---|
| **Default (Logged-in)** | Progres, resume, kuis aktif, indikator simpan | AC-02, AC-06 |
| **Visitor (Level 1)** | Banner teal "Kamu membaca sebagai tamu". Cincin "—", chip "Tidak dilacak", kuis diganti "Masuk untuk mengerjakan kuis" | AC-01, AC-39 |
| **Level 2 kuota habis** | Locked Card + countdown `04:58:12`; tidak ada progres atau attempt | AC-11, AF-08 |
| **Level 3 tanpa entitlement** | Locked Card, tidak ada kuis | AF-09 |

### 6.2 Versi
| State | Tampilan | Aturan |
|---|---|---|
| Versi baru tersedia | Banner teal: tetap lanjut Versi 2 | DEC-14-04 |
| Koreksi kritis | Banner **amber** + tombol "Mulai Versi 3" (progres 0%, riwayat tetap) | AC-28 |

### 6.3 Komponen
| State | Tampilan |
|---|---|
| Artikel < 90% | Tombol Tandai Selesai nonaktif + helper "Baca sampai 90% untuk mengaktifkan" |
| Artikel ≥ 90% | Tombol aktif; sebelum ditekan status tetap "Sedang berjalan" |
| Video | Seek tidak menambah cakupan; tab tidak aktif tidak dihitung |
| Semua wajib selesai | Panel "Unit selesai" teal + tanggal server; tanpa CTA beli |

### 6.4 Kuis
| State | Tampilan |
|---|---|
| Belum dimulai | CTA "Mulai kuis" |
| IN_PROGRESS | CTA "Lanjutkan Attempt #n", jawaban tersimpan |
| Menilai | Skeleton "Menilai jawabanmu…" (grading server-side) |
| Lulus (≥70%) | Chip teal "Lulus", pembahasan |
| Belum lulus | Chip **amber** "Belum lulus", tombol Coba lagi tanpa jeda |
| ABANDONED | "Tidak dilanjutkan, tidak dihitung gagal" |

### 6.5 Alert / Disclaimer / Error
| State | Pesan |
|---|---|
| Konten gagal dimuat | Kartu error per media + "Coba lagi"; progres terakhir dipertahankan, tidak ada completion karangan (AC-32) |
| Penyimpanan progres gagal | Banner amber; aksi yang mengubah progres ditolak dengan toast |
| Disclaimer wajib | Sidebar + footer + pada hasil kuis |

---

## 7. Copywriting (Bahasa Indonesia)

| Konteks | Teks |
|---|---|
| H1 | Modul 2: Memahami Risiko Reksa Dana |
| Resume CTA | Lanjutkan: Video dari 01:15 |
| Artikel helper | Baca sampai 90% untuk mengaktifkan Tandai Selesai. |
| Tandai Selesai | Tandai Selesai |
| Video caption | Tertonton unik 31%. Selesai di 90%. Lompatan tidak dihitung. |
| Kuis intro | 2 soal pilihan ganda. Lulus di 70%. Boleh mengulang kapan saja, tanpa batas dan tanpa jeda. |
| Sebelum kirim | Tidak ada batas waktu. Jawaban baru dinilai setelah kamu menekan Kirim. |
| Hasil lulus | Lulus. Pemahamanmu sudah sesuai target. |
| Hasil belum lulus | Belum lulus kali ini. Itu wajar. Baca pembahasannya, lalu coba lagi kapan pun. |
| Abandoned | Tidak dilanjutkan. Tidak dihitung sebagai gagal. |
| Tamu | Kamu membaca sebagai tamu. Progres dan kuis tersimpan setelah kamu masuk. |
| Koreksi kritis | Materi ini diperbarui karena koreksi penting. Progres Versi 3 dimulai dari 0%. Riwayat Versi 2 tetap tersimpan. |
| Gagal simpan | Progres belum bisa disimpan sementara. Kamu tetap bisa membaca; kami tidak menandai selesai sebelum tersimpan. |
| Kuota habis | Kuota gratis Level 2 sudah habis. Reset dalam 04:58:12. Level 1 tetap terbuka. |
| Selesai | Unit selesai pada 18 Des 2026. Riwayat dan skor tetap tersimpan. |
| Disclaimer | Kuis mengukur pemahaman materi edukasi. Bukan sertifikasi kompetensi dan bukan nasihat investasi. Kinerja masa lalu tidak menjamin kinerja masa depan. |
| Footer | OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. |
| Demo | Progres di prototipe ini hanya simulasi di perangkat ini, bukan sinkronisasi lintas perangkat. |

---

## 8. Rasional UX dan Kepatuhan

1. **Satu CTA, bukan tiga.** Tombol lanjutkan memilih langkah berikutnya, mengurangi beban keputusan pemula.
2. **Tiga segmen cincin** menunjukkan aturan "bobot sama" tanpa rumus.
3. **Cakupan video unik** divisualkan, sehingga pengguna paham mengapa seek tidak menyelesaikan video.
4. **Amber untuk belum lulus**, kuis tidak diperlakukan sebagai ujian yang menghukum.
5. **Kunci jawaban tidak ada di client**; hasil dan `passed` dari server (AC-13, AC-17). Prototipe mensimulasikannya dengan satu fungsi `grade()`.
6. **Tidak ada badge, sertifikat, atau CTA transaksi** (DEC-14-09, out-of-scope).
7. **Aksesibilitas:** navigasi keyboard, `role=dialog`, `aria-live`, target sentuh ≥44px, `tabular-nums`, `prefers-reduced-motion`, skeleton bukan spinner kosong.

| Keputusan baseline | Penerapan |
|---|---|
| DEC-14-01/02 | Ambang 90% artikel dan video |
| DEC-14-03 | Bobot sama 3 komponen wajib |
| DEC-14-05/06 | Lulus 70%, attempt tak terbatas |
| DEC-14-07 | 2 soal objektif |
| DEC-14-08 | Idle 24 jam menjadi `ABANDONED` |
| DEC-14-10 | Tamu tidak disimpan |
| DEC-14-13 | `localStorage` hanya simulasi |

Data soal, teks artikel, dan durasi video pada prototipe adalah **data simulasi**.
