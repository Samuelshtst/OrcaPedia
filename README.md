# OrcaPedia

> **Paham Reksa Dana Sebelum Melangkah.**

OrcaPedia adalah platform web edukasi reksa dana, pembelajaran analisis *Fund Fact Sheet* (FFS), dan agregasi informasi produk lintas-APERD di Indonesia yang berperan sebagai *pre-transaction decision layer*.

- **Demo langsung:** [orca-pedia.vercel.app](https://orca-pedia.vercel.app/) *(mode `live_like_demo`)*

> **Catatan Kepatuhan:** OrcaPedia bukan Manajer Investasi (MI) maupun Agen Penjual Efek Reksa Dana (APERD). Platform ini tidak menghimpun atau menyimpan dana investasi dan tidak memproses transaksi reksa dana. Seluruh KYC dan transaksi dilakukan di sistem APERD mitra.

## Fitur Utama (30 Modul / PB-01 – PB-30)

- **Akun, Profil Risiko & Dashboard:** Registrasi dan verifikasi akun, sesi JWT (`httpOnly`), asesmen profil risiko (`Konservatif`, `Moderat`, `Agresif`), status kesiapan finansial terpisah, serta *personalized learning path*.
- **Education Center (Level 1–3):** Artikel dan video bertingkat — Level 1 *Foundation* (gratis tanpa batas), Level 2 *Intermediate* (kuota freemium 3 unit/5 jam atau *unlimited* bagi subscriber), Level 3 *Advanced* (satuan *My Library*, kredit Plus, atau penuh Premium), lengkap dengan pelacakan progres dan kuis.
- **Langganan & Pembayaran:** Paket *Free*, *Basic*, *Plus*, dan *Premium*, checkout order, manajemen dan verifikasi metode pembayaran (QRIS, Virtual Account, e-Wallet; mode simulasi/live), serta aktivasi dan siklus hidup langganan.
- **Orca FFS Lab & Simulasi:** *FFS Explorer* dan *interactive breakdown*, analisis kinerja/risiko, perbandingan dan pelacakan historis FFS, *DCA Simulator*, serta *Sonar Behavioral Guard* dan *Market Pulse*.
- **Katalog Reksa Dana & Multi-APERD:** Katalog RDPU, RDPT, RD Campuran, dan RD Saham, detail produk dan dokumen FFS, filter berbasis profil risiko, pemetaan ketersediaan dan perbandingan lintas-APERD, serta *referral handoff* transparan.
- **Administrasi, Kepatuhan & B2B:** Konsol admin berbasis RBAC (`ADMIN`, `CONTENT_MANAGER`, `REVIEWER`, `PAYMENT_OPS`), audit log terpusat, manajemen program literasi B2B, serta modal dokumen legal dan FAQ.

## Tech Stack

| Komponen | Teknologi |
| --- | --- |
| **Framework & Bahasa** | Next.js 16 (App Router), React 19, TypeScript 6 |
| **Styling & UI** | Tailwind CSS v4, `lucide-react`, Plus Jakarta Sans & Inter |
| **Database & ORM** | Prisma 6 (`113` model & `141` enum di `db/schema.prisma`) — PostgreSQL (Neon/Vercel) untuk produksi, SQLite opsional untuk lokal |
| **Validasi & Autentikasi** | Zod v4, JWT (`jose`) pada cookie `httpOnly`, `bcryptjs` |

## Struktur Direktori

```text
OrcaPedia/
├── app/         # Thin routes (38 halaman + 122 endpoint API yang mendelegasikan ke modules/)
├── modules/     # 30 modul fitur: views/, components/, api/ atau actions/, schemas/, lib/, types/
├── shared/      # Komponen UI bersama, autentikasi, utilitas env/format, dan helper Prisma
├── db/          # schema.prisma terpusat, seed.ts, dan migrasi SQLite lokal
├── product/     # Dokumen produk umum & spesifikasi per fitur (product/<fitur>/)
└── project/     # Log sesi (prompt-log.md) dan dokumen proyek
```

## Menjalankan Secara Lokal

**Prasyarat:** Node.js 20+ dan npm.

1. **Clone repositori dan pasang dependensi:**

   ```bash
   git clone https://github.com/Samuelshtst/OrcaPedia.git
   cd OrcaPedia
   npm install
   ```

2. **Siapkan variabel lingkungan:**

   Salin `.env.example` menjadi `.env`, lalu isi minimal `DATABASE_URL` dan `JWT_SECRET` (minimal 32 karakter acak).

   ```bash
   cp .env.example .env
   ```

3. **Inisialisasi database dan data awal:**

   - **PostgreSQL (default / Neon):**

     ```bash
     npx prisma generate
     npx prisma db push
     npm run db:seed
     ```

   - **SQLite lokal (opsional):**

     Ubah `provider = "sqlite"` di `db/schema.prisma` dan atur `DATABASE_URL="file:./dev.db"`, lalu jalankan:

     ```bash
     npx prisma migrate dev
     npm run db:seed
     ```

     > **Penting:** Jangan jalankan `prisma migrate dev` saat `provider = "postgresql"` karena `migration_lock.toml` menggunakan SQLite. Wajib kembalikan `provider = "postgresql"` sebelum push ke branch `main`.

4. **Jalankan server pengembangan:**

   ```bash
   npm run dev
   ```

   Buka `http://localhost:3000` di peramban.

## Skrip Utama

| Skrip | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan Next.js |
| `npm run build` | Membangun aplikasi untuk produksi |
| `npm run start` | Menjalankan hasil build produksi |
| `npm run db:validate` | Memvalidasi `db/schema.prisma` |
| `npm run db:generate` | Menghasilkan Prisma Client dari `db/schema.prisma` |
| `npm run db:seed` | Mengisi data awal secara idempoten melalui `db/seed.ts` |

## Variabel Lingkungan Utama

Daftar lengkap tersedia di [.env.example](.env.example).

| Variabel | Nilai / Keterangan |
| --- | --- |
| `DATABASE_URL` | URL koneksi PostgreSQL (Neon) atau SQLite lokal (`file:./dev.db`) |
| `JWT_SECRET` | Secret penandatanganan JWT sesi `httpOnly` (min. 32 karakter acak) |
| `NEXT_PUBLIC_APP_MODE` | `live_like_demo` *(default)* atau `prototype` (menampilkan banner & panel QA) |
| `ORCAPEDIA_CHECKOUT_MODE` | `SIMULATED` atau `LIVE` |
| `ORCAPEDIA_CATALOGUE_MODE` | `DEMO`, `SANDBOX`, atau `LIVE` |
| `ORCA_HANDOFF_ENV` | `DEMO`, `SANDBOX`, atau `LIVE` |

> Kunci enkripsi dan webhook secret untuk pembayaran (`PAYMENT_INSTRUCTION_KEY`, `PAYMENT_WEBHOOK_SECRET_*`) serta referral APERD (`REFERRAL_CODE_ENC_KEY`, `APERD_CONVERSION_WEBHOOK_SECRET`) didokumentasikan lengkap di [.env.example](.env.example).

## Deployment (Vercel + Neon PostgreSQL)

1. Pastikan `datasource db.provider` di `db/schema.prisma` bernilai `"postgresql"`.
2. Atur seluruh environment variable produksi yang diperlukan pada Vercel (rujuk [.env.example](.env.example)).
3. Gunakan *build command* produksi:

   ```bash
   npx prisma generate && npx prisma db push && npm run build
   ```

## Dokumentasi Referensi

- [AGENTS.md](AGENTS.md) — Struktur proyek, aturan arsitektur, dan pedoman database
- [product/general/prd.md](product/general/prd.md) — Product Requirements Document (PRD)
- [product/general/tech-stack.md](product/general/tech-stack.md) — Standar tech stack
- [product/general/brand_guideline_orcapedia.md](product/general/brand_guideline_orcapedia.md) — Panduan visual & merek
- [product/general/persona.md](product/general/persona.md) — Persona pengguna & arsitektur UX
