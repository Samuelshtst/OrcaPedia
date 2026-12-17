# AGENTS.md: struktur proyek & aturan pengembangan
 
## Struktur
- Kelompokkan fitur per folder (contoh: auth, payment, portfolio).
- Nama folder `product/<fitur>/` HARUS sama dengan `modules/<fitur>/`.
- `app/` HANYA berisi rute tipis (*thin routes*).
  Semua logika bisnis, komponen tampilan, validasi data, dan integrasi modul berada di `modules/<fitur>/`.
- `shared/` menampung komponen UI generik, utilitas, konstanta brand, dan tipe global yang dipakai lintas modul.
 
## Konteks umum (baca dulu)
- `product/general/prd.md`
- `product/general/brand-guideline-orcapedia.md`
- `product/general/tech-stack.md`
- `product/general/persona.md`

## Konteks fitur: product/<fitur>/
- `us*.md` (user story)
- `uf*.md` (user flow)
- `wf*.md` (wireframe)
- `mo*.html` / `mo*.png` (mockup visual)
- `dt*.md` (struktur data & kamus data)
 
## Output Kode
- Tulis kode implementasi fitur di `modules/<fitur>/`, sesuai struktur `product/<fitur>/`.
- `app/**/page.tsx` atau `app/**/route.ts` hanya mendelegasikan pemanggilan ke `modules/<fitur>/`.
- Baca semua dokumen fitur sebelum menulis kode.

<!-- nextjs-agent-rules -->
## Next.js & Frontend Agent Rules
- **Thin Routes (app/)**: File dalam folder `app/` (seperti `app/(auth)/login/page.tsx`) tidak boleh memuat state kompleks atau logika bisnis. File tersebut hanya bertindak sebagai entrypoint / adapter tipis yang memanggil komponen modul utama (contoh: `import { LoginPage } from '@/modules/auth/views/login-page'`).
- **Modular Directory Architecture**:
  - `modules/<fitur>/views/`: Tampilan layar atau sub-halaman fitur.
  - `modules/<fitur>/components/`: Komponen spesifik milik fitur tersebut.
  - `modules/<fitur>/actions/` atau `api/`: Server actions atau client API handler.
  - `modules/<fitur>/schemas/`: Skema validasi Zod untuk formulir dan payload.
  - `modules/<fitur>/types/`: Tipe TypeScript domain fitur.
- **Design System & Styling**:
  - Wajib menggunakan token Tailwind yang telah diekstrak di `tailwind.config.ts` dan CSS variables di `app/globals.css`.
  - Gunakan font `Plus Jakarta Sans` (`font-heading`) untuk judul/display dan `Inter` (`font-sans`) untuk teks bodi, label, serta angka.
  - Tampilan nilai finansial wajib menggunakan kelas `.tabular-nums` atau `font-variant-numeric: tabular-nums;`.
  - Komponen interaktif (tombol, input field, tab, kartu opsi peran) wajib memiliki tinggi minimum sentuh $48\text{px}$ (`min-h-[48px]`).
  - Gunakan ikon dari `lucide-react` dengan stroke width 2px.
- **Microcopy**:
  - Gunakan Bahasa Indonesia baku yang hangat (sapaan "Anda").
  - Gunakan istilah baku: "Masuk", "Daftar Gratis", "Keluar Akun" (konfirmasi: "Ya, Keluar"), "Menunggu Verifikasi", "Lanjutkan".
<!-- /nextjs-agent-rules -->

## Database (schema-first)
- Satu `db/schema.prisma` untuk SEMUA fitur. Jangan membuat skema per fitur.
- Baca semua `product/*/dt*.md`.
- Atur sendiri tabel dan relasinya:
  normalisasi (hindari data ganda),
  tentukan kunci utama dan kunci asing.
- Tambahkan kolom teknis yang perlu (`passwordHash`, `createdAt`, `updatedAt`).
- **Kompatibilitas PostgreSQL (Produksi Vercel/Neon)**:
  - Database produksi (Vercel) menggunakan **PostgreSQL (Neon)** dan menyinkronkan skema saat build dengan `npx prisma generate && npx prisma db push && npm run build`.
  - Pastikan `datasource db.provider` di `db/schema.prisma` bernilai `"postgresql"` sebelum push ke branch `main`.
  - Jangan menambahkan atribut, tipe, atau sintaks khusus SQLite ke dalam `db/schema.prisma` agar skema tetap kompatibel dengan PostgreSQL.

## Setelah skema berubah
- **Pengembangan lokal (SQLite `file:./dev.db`)**: Folder `db/migrations/` (`migration_lock.toml` = `"sqlite"`) dan perintah `npx prisma migrate dev --name <deskripsi-singkat>` hanya digunakan saat bekerja dengan SQLite lokal.
- **Jangan** menjalankan `npx prisma migrate dev` atau `npx prisma migrate deploy` ketika `provider = "postgresql"` karena akan memicu error `P3019` (ketidakcocokan `migration_lock.toml`), kecuali seluruh folder migrasi diselaraskan ke PostgreSQL.
- Jangan edit migrasi yang sudah jalan.
- Laporkan tabel yang dibuat atau diubah.
 
## Batasan
- Jangan ubah tabel yang dipakai fitur lain tanpa menyebut alasannya.

## Pencatatan Sesi (Wajib)
- Setiap akhir sesi pengerjaan atau setelah menyelesaikan tugas prompt, agent **WAJIB** mencatat ringkasan ke `project/prompt-log.md` (mencakup tanggal, prompt pengguna, perubahan yang dilakukan, dan status verifikasi).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
