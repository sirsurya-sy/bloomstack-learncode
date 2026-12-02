# BloomStack Technical Architecture

## Pilihan stack

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Aplikasi web | Next.js 16 App Router + React 19 + TypeScript | Server Components secara default menurunkan JavaScript klien untuk konten dokumentasi, sementara Client Components dipakai hanya pada UI interaktif dan batas custom elements. |
| UI M3 | `@material/web` (v2.5) + adapter React 19 internal (`components/m3/`) | Komponen Web resmi berbasis Material 3 dengan dukungan native custom elements di React 19 dan fallback SSR yang aman. |
| Layout CSS | Tailwind CSS v4 (`@tailwindcss/postcss`) | Cepat untuk grid, spacing, dan responsive layout tanpa mengintroduksi UI kit kedua. Baseline browser modern: Chrome/Edge ≥ 111, Safari ≥ 16.4, Firefox ≥ 128. |
| Tokens & Assets | CSS custom properties + `@material/material-color-utilities` + aset `material-components` (Apache-2.0) | Skema terang/gelap M3 dihasilkan dari `#356A45` (`SchemeTonalSpot`); ikon memakai Material Symbols (`<md-icon>`) dan SVG lokal dari repositori `material-components`. |
| Database | PostgreSQL + Drizzle ORM (`drizzle-orm`, `postgres`, `drizzle-kit`) | Relasional, type-safe, dan sesuai konten/role/revision yang saling terhubung. Dilengkapi repository adapter dengan seed fallback lokal tervalidasi untuk Phase 1–2 sebelum DB cloud aktif. |
| Auth & storage | Supabase (`@supabase/supabase-js`, `@supabase/ssr`) | Mempercepat MVP di staging/produksi; RBAC aplikasi tetap diperiksa di server. Tersedia *local-dev auth adapter* (non-produksi) di balik antarmuka `lib/auth/` agar pengembangan awal tidak terblokir. |
| Konten | MDX tervalidasi + editor Monaco (`@monaco-editor/react`) | Menulis pelajaran kaya kode, tetapi hanya komponen MDX yang diizinkan yang boleh dirender. |
| Pencarian | PostgreSQL full-text search P0 (dengan query filter setara di mode seed) | Mulai sederhana dan dekat dengan data; ukur kualitas sebelum menambah layanan. |
| Playground | iframe `sandbox="allow-scripts"` terpisah untuk HTML/CSS/JS | Kode peserta berjalan terisolasi tanpa `allow-same-origin` dan tidak pernah mengakses konteks/storage aplikasi utama. |
| Pengujian | Vitest (alias `@/*`) + Testing Library + Playwright | Unit, integrasi, keamanan, dan alur browser penting dapat dipisahkan. |
| Deploy | Vercel + Supabase | Cocok untuk Next.js dan menjaga operasional awal tetap kecil. |

Next.js App Router menggunakan Server Components, Suspense, dan Server Functions; halaman dan layout merupakan Server Components secara default. Gunakan batas klien (`'use client'`) hanya untuk tema, adapter `@material/web`, pencarian interaktif, Monaco editor, dan playground. Adapter `@material/web` **wajib** mendaftarkan custom elements hanya di browser (dynamic `import()` di dalam `useEffect` / modul client-only) agar SSR dan `next build` tidak mengeksekusi `HTMLElement` di Node.js. Referensi: https://nextjs.org/docs/app dan https://nextjs.org/docs/app/getting-started/server-and-client-components.

Tailwind mengikuti pemasangan resmi Next.js v4 (`@import "tailwindcss";`) dan dipakai untuk layout/spacing/responsivitas saja. Referensi: https://tailwindcss.com/docs/installation/framework-guides/nextjs.

## Batas arsitektur

```text
Browser
  ├─ Public web (server-rendered content + M3 client islands)
  ├─ Admin web (authenticated M3 forms)
  └─ Sandbox iframe (sandbox="allow-scripts", untrusted learner code)
          │
Next.js application
  ├─ app/[locale]/... routes, i18n UI dictionary, dan metadata SEO
  ├─ server actions / route handlers
  ├─ authorization (RBAC) and Zod validation boundary
  ├─ content & search services (via repository interface)
  └─ MDX allow-list renderer
          │
Repository Layer (Postgres + Drizzle ORM  │  Validated Local Seed in dev Phase 1–2)
          │
PostgreSQL / Supabase ── Object storage
```

Tidak ada kode playground yang boleh di-eval di route handler, Server Component, browser context aplikasi, atau proses Node utama. Coding exercise yang membutuhkan backend runtime ditunda sampai isolated, resource-limited executor tersedia.

## Modul dan kepemilikan

```text
app/
  [locale]/(public)/       # home, learn, paths, search, playground
  [locale]/(admin)/        # CMS, translations, review, publishing
  api/                     # webhook / endpoint yang benar-benar perlu
components/
  m3/                      # adapter @material/web (client-only registration) & token/theme provider
  learning/                # lesson, TOC, code example, path
  playground/              # editor, preview bridge, console
  admin/                   # form dan workflow editorial
lib/
  auth/                    # AuthProvider (Supabase + local-dev non-prod adapter)
  content/                 # service konten & MDX validator/allow-list
  i18n/                    # locales (en/id), routing helpers, dan kamus UI bilingual
  search/                  # full-text search service
  validation/              # Zod schemas & env validation (lib/env.ts)
  permissions/             # RBAC role matrix & server guards
db/
  schema/                  # definisi tabel Drizzle
  queries/                 # query terparametrisasi (published-only untuk publik)
  repositories/            # abstraksi Postgres vs local seed fallback
  migrations/              # migrasi SQL Drizzle
  seed/                    # fixture tervalidasi (technologies, paths, 30-45 lessons en/id)
content/
  mdx-components/          # allow-list komponen aman
public/
  assets/material/         # SVG logo/ikon/ilustrasi Apache-2.0 dari material-components
tests/
  i18n/ ...                # unit, security, authorization, dan e2e Playwright
NOTICE                     # atribusi lisensi Apache-2.0 untuk aset material-components
```

## Data, persistence dual-mode, dan RBAC

### Urutan entitas data

1. `users`, `roles`, `permissions`, dan mapping role.
2. `technologies`, `categories`, dan logical `lessons`.
3. `lesson_translations` dan `lesson_revisions`: tiap locale (`en`, `id`) memiliki status dan riwayat revisi independen.
4. `code_examples`, `learning_paths`, dan `learning_path_items`.
5. `media_assets` dan `audit_logs`.
6. P1: `user_progress`, `bookmarks`, `quizzes`, `quiz_attempts`, `exercises`.

### Mode persistence (`CONTENT_SOURCE`)

- **`postgres` (default saat `NODE_ENV=production` atau `DATABASE_URL` terisi):** seluruh pembacaan/penulisan menggunakan PostgreSQL + Drizzle ORM. Bila koneksi gagal atau belum dikonfigurasi di produksi, aplikasi *fail closed* (tidak pernah diam-diam mengganti data admin ke mock).
- **`seed` (khusus pengembangan lokal Phase 1–2 / test terisolasi bila `DATABASE_URL` belum tersedia):** membaca dan menguji alur UI/validasi dengan seed data terstruktur di `db/seed/` melalui antarmuka repository yang sama.

### Role & Permission Matrix (menyelaraskan P0/P1 dan workflow editorial)

| Role | Cakupan | Izin utama |
|---|---|---|
| `guest` | Pengunjung publik tanpa login | Membaca `technologies`, `learning_paths`, dan `lesson_translations` berstatus `published`; menjalankan playground HTML/CSS/JS di sandbox. |
| `user` | Akun pembelajar (P1) | Hak `guest` + mengelola `user_progress`, `bookmarks`, dan `quiz_attempts` miliknya sendiri. |
| `editor` | Penulis materi & terjemahan | Membuat dan menyunting `draft` (lesson, terjemahan, contoh kode, path), melihat preview MDX, mengajukan `draft → in_review`. |
| `reviewer` | Penelaah editorial & bahasa | Meninjau item `in_review`, mencatat komentar review, mengembalikan ke `draft` (`request_changes`) atau menyetujui kesiapan rilis. |
| `admin` | Pengelola konten & CMS | Seluruh izin `editor` + `reviewer`, ditambah `publish` (`in_review → published`), `archive` (`published → archived`), pemulihan arsip ke `draft`, dan pengelolaan media. |
| `super_admin` | Pengelola sistem penuh | Seluruh izin `admin` + penetapan/pencabutan role pengguna dan akses konfigurasi sistem/audit penuh. |

Setiap query publik **wajib** memfilter `status = 'published'`. Tindakan edit, review, publish, archive, dan perubahan role wajib melewati pengecekan izin di server (`lib/permissions/`) serta menulis entri `audit_logs`.

## Lokalitas, UI bilingual, dan SEO

- Route publik memakai `/en/...` dan `/id/...`; `/` mengarahkan ke English (`/en`).
- Seluruh string UI chrome (navigasi, label pencarian, tombol aksi, filter, status error/loading/empty, kontrol playground, dan form admin) menggunakan kamus i18n `en`/`id` di `lib/i18n/`.
- Terjemahan lesson yang belum tersedia harus menampilkan pemberitahuan jelas dalam locale aktif beserta tautan ke bahasa yang tersedia, tanpa mencampurkan dua bahasa di satu lesson.
- Setiap halaman publik menghasilkan `canonical`, `hreflang`, title/description unik, breadcrumbs, sitemap, dan JSON-LD yang sesuai.
- Konten dokumentasi tetap dapat dirender tanpa login agar dapat diindeks.

## Konfigurasi Environment (`.env.example`)

Variabel environment divalidasi di batas server (`lib/env.ts`) dengan Zod:
- Wajib: `NEXT_PUBLIC_APP_URL`
- Opsional di mode `seed` lokal, wajib di produksi / mode DB/Supabase:
  - `CONTENT_SOURCE` (`seed` | `postgres`)
  - `AUTH_MODE` (`local-dev` | `supabase` — `local-dev` ditolak otomatis jika `NODE_ENV=production`)
  - `DATABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`

## Keamanan minimum sebelum P0

- Validasi input di batas server dengan Zod; otorisasi server-side pada setiap operasi terlindungi.
- Session aman (`HttpOnly`, `SameSite=Lax`), password dikelola penyedia auth, rate limit pada login/publish/upload.
- Upload memakai tipe, ukuran, dan izin yang dibatasi; akses media privat memakai URL terbatas waktu jika diperlukan.
- Render MDX dengan allow-list komponen; blok HTML/script arbitrary, `import`/`export` ESM, dan expression JSX yang tidak diizinkan.
- iframe playground memakai `sandbox="allow-scripts"` minimum (tanpa `allow-same-origin`), komunikasi `postMessage` dengan `origin`/format tervalidasi Zod, serta batas waktu eksekusi UI.
- Rahasia hanya berada di environment server dan tidak pernah dikirim ke client bundle atau sandbox.

## Prinsip performa

- Artikel, daftar teknologi, dan metadata dirender di server serta di-cache sesuai status publikasi.
- Monaco, playground, dan admin editor di-*lazy-load* hanya pada rute yang membutuhkannya.
- Optimalkan gambar, font, dan highlight kode; jangan memuat seluruh katalog atau editor di home.
- Target P0: Lighthouse Performance ≥ 85 pada home dan lesson representatif, setelah data realistis tersedia.
