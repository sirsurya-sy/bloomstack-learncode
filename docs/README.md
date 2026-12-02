# BloomStack — Documentation Index

Dokumen di direktori `docs/` dan `tasks/` berfungsi sebagai spesifikasi kerja lengkap (*self-contained specification*) yang menerjemahkan kebutuhan PRD BloomStack v1.0 (2 Desember 2026) menjadi aturan desain, arsitektur teknis, dan rencana pembangunan bertahap.

## Urutan baca

1. [M3 UI and Motion System](01-m3-ui-and-motion.md) — bahasa visual, komponen `@material/web`, aset dari repositori `material-components`, responsivitas, dan animasi.
2. [Technical Architecture](02-technical-architecture.md) — stack final, batas SSR/Client, model data dual-mode, RBAC, keamanan, dan struktur proyek.
3. [Implementation Plan](../tasks/plan.md) — urutan fase, keputusan arsitektur final, dan mitigasi risiko.
4. [Task Backlog](../tasks/todo.md) — pekerjaan kecil (Task 1–16) lengkap dengan kriteria penerimaan dan cara verifikasi.
5. [Agent Delivery Guide](03-agent-delivery-guide.md) — aturan kerja agar hasil implementasi tetap konsisten.
6. [Operations, Release Runbook & Manual QA](04-operations-and-qa.md) — panduan provisioning Supabase, migrasi & seed Drizzle, healthcheck, rollback, dan QA aksesibilitas.

## Keputusan pokok

- Gunakan **Next.js App Router + React 19 + TypeScript** untuk konten dokumentasi yang cepat, dapat dirender di server, dan ramah SEO.
- Gunakan **Material Web (`@material/web`)** sebagai pustaka komponen M3 melalui adapter Client Component tipis di `components/m3/`. **Tailwind CSS v4** hanya menangani layout, spacing, dan responsive utilities (dengan baseline browser modern); jangan menambahkan UI kit kedua.
- Gunakan token CSS M3 (`@material/material-color-utilities` dari source color `#356A45`) sebagai satu-satunya sumber warna, tipografi, bentuk, dan elevation.
- Gunakan **aset visual dan ikon resmi dari repositori GitHub `material-components`** (`material-components/material-web` dan `material-components/material-components-web-catalog`, lisensi Apache-2.0) bersama Material Symbols (`<md-icon>`).
- P0 berfokus pada pembelajaran tamu, konten & UI bilingual (`en`/`id`), pencarian, jalur belajar dasar, playground HTML/CSS/JS yang tersandbox, serta CMS admin. Akun peserta, kuis, dan sinkronisasi progres adalah P1.
- Persistence memakai **PostgreSQL + Drizzle ORM** yang siap disambungkan ke **Supabase**, dengan *repository fallback* berbasis seed lokal yang tervalidasi untuk pengembangan Phase 1–2 sebelum project Supabase disiapkan.

## Sumber acuan resmi

- Organisasi Material Components: https://github.com/material-components
- Material Web: https://github.com/material-components/material-web
- Material Components Web Catalog (aset SVG Apache-2.0): https://github.com/material-components/material-components-web-catalog
- Material Color Utilities: https://github.com/material-foundation/material-color-utilities
- Material Web theming & color: https://material-web.dev/theming/material-theming/ dan https://material-web.dev/theming/color/
- Next.js App Router & Server/Client Components: https://nextjs.org/docs/app dan https://nextjs.org/docs/app/getting-started/server-and-client-components
- Tailwind CSS v4 with Next.js: https://tailwindcss.com/docs/installation/framework-guides/nextjs
