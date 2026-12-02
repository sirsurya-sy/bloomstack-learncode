# Implementation Plan: BloomStack MVP

Source specification: `docs/` dan `tasks/` (spesifikasi kerja mandiri yang menerjemahkan PRD BloomStack v1.0, 2 Desember 2026).

## Overview

Bangun platform dokumentasi, pembelajaran terstruktur, dan praktik kode untuk HTML, CSS, serta JavaScript dalam bahasa Inggris (`en`) dan Indonesia (`id`). MVP mengutamakan akses tamu, struktur konten yang aman, M3 UI & UI chrome bilingual yang konsisten dengan `@material/web`, aset dari ekosistem `material-components`, serta workflow editorial admin; fitur akun pembelajar yang persisten menyusul pada P1.

## Architecture decisions

- **Next.js 16 App Router + React 19** adalah aplikasi utama; pertahankan halaman konten sebagai Server Components sejauh mungkin.
- **`@material/web` v2.5** menjadi basis visual M3 melalui adapter Client Component (`'use client'`) di `components/m3/` dengan registrasi browser-only dan fallback SSR yang aman. Tailwind CSS v4 dipakai **hanya** untuk layout, grid, spacing, dan responsivitas (baseline browser modern: Chrome/Edge ≥ 111, Safari ≥ 16.4, Firefox ≥ 128).
- **Aset visual & ikon** menggunakan Material Symbols (`<md-icon>`) serta SVG lisensi Apache-2.0 dari `material-components/material-web` dan `material-components/material-components-web-catalog` yang disimpan lokal di `public/assets/material/` dengan atribusi di `NOTICE`.
- **PostgreSQL + Drizzle ORM** menyimpan konten berstruktur, terjemahan, revisi, peran, dan audit. Gunakan lapisan abstraksi repository (`db/repositories/`) dengan *validated seed fallback* untuk pengembangan Phase 1–2 sebelum project **Supabase** tersedia (di produksi tetap *fail closed* ke PostgreSQL + Supabase Auth).
- **RBAC terpadu** memakai enam role eksplisit: `guest`, `user` (P1), `editor`, `reviewer`, `admin`, dan `super_admin` untuk menjembatani kontrol akses dan workflow `Draft → In Review → Published → Archived`.
- **Playground HTML/CSS/JS** memakai iframe `sandbox="allow-scripts"` (tanpa `allow-same-origin`). Backend executor dan coding judge ditunda sampai runtime terisolasi tersedia.
- **MDX** harus melalui validasi dan allow-list komponen. Konten `published` dipisah tegas dari `draft`/`in_review`/`archived`.

## Dependency graph

```text
M3 tokens + project foundation + baseline i18n/env
  ├─ content schema + repository layer + RBAC permissions
  │   ├─ public catalogue, lesson, bilingual UI/SEO, search
  │   │   └─ inline / standalone playground
  │   └─ admin CMS + translation & review workflow
  └─ responsive QA + SEO + launch checks
```

## Task list

### Phase 1 — Foundation

- [x] Task 1: Scaffold Next.js, TypeScript, Tailwind v4, quality tooling, Vitest alias, env validation, and base i18n locales.
- [ ] Task 2: Install Material Web adapters, `#356A45` M3 token/theme engine, `material-components` SVG assets, fonts, and responsive shell (code complete; pending live Chrome DevTools browser verification).
- [x] Task 3: Model content, RBAC roles (`guest`/`user`/`editor`/`reviewer`/`admin`/`super_admin`), revisions, translations, dual-mode repositories, and audit logs.

### Checkpoint: Foundation

- [x] `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` pass.
- [ ] Light/dark M3 theme is readable and responsive shell works across phone, tablet, and desktop (pending Chrome DevTools inspection).

### Phase 2 — Public learning experience

- [x] Task 4: Implement locale routing (`/en`, `/id`), bilingual UI dictionary, language switcher, and SEO metadata.
- [ ] Task 5: Build public homepage and technology catalogue (implemented & built; pending live browser screenshots).
- [ ] Task 6: Build lesson reader, navigation, and code examples (implemented & built; pending live browser flow check).
- [x] Task 7: Add the validated MDX renderer and approved component allow-list.
- [x] Task 8: Add basic curated learning paths and public search.

### Checkpoint: Public experience

- [ ] Guest completes Home → catalog → lesson → related lesson in both locales without login (server routes & SSR built; pending live browser walkthrough).
- [x] Only published content appears in public pages and search.

### Phase 3 — Safe practice and editorial workflow

- [x] Task 9: Build the isolated HTML/CSS/JS sandbox bridge (`sandbox="allow-scripts"`).
- [x] Task 10: Build inline and standalone playground controls.
- [x] Task 11: Add admin authentication (`AuthProvider`: Supabase + non-prod local-dev), RBAC role guards, and audit logging.
- [x] Task 12: Build content editing, preview, and revision history.
- [x] Task 13: Build translation management and the publishing workflow.

### Checkpoint: Editorial workflow

- [x] Editor can draft and submit; reviewer can review/request changes; admin can publish/archive; public site updates safely (unit/workflow verified; browser E2E queued in Task 14).
- [x] Playground does not execute user code in the application context.

### Phase 4 — Quality and release readiness

- [x] Task 14: Add accessibility, motion, responsive, security, and browser test coverage.
- [x] Task 15 (app/code deliverables complete; cloud Supabase/Vercel provisioning pending human setup): Complete sitemap, robots, structured data, observability, and deployment checklist.
- [x] Task 16 (39 seeded lessons validated; human editorial review pending before launch): Seed and editorially review 30–45 logical lessons in English and Indonesian.

### Checkpoint: Complete

- [x] P0 acceptance criteria from `docs/` and `tasks/` pass in automated local verification (`typecheck`, `lint`, `vitest`, Playwright E2E, `next build`).
- [ ] Representative home and lesson pages meet performance target under realistic data (Lighthouse benchmark not yet run).
- [ ] A human reviews launch, security, Supabase provisioning, and content readiness.

## Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Content and translation production outruns development | High | Build editorial workflow and templates early; publish in small batches. |
| M3 is inconsistently applied or fails SSR in Next.js | Medium | Restrict reusable UI to client-safe Material Web adapters in `components/m3/` and M3 tokens. |
| Playground becomes unsafe | High | `sandbox="allow-scripts"` iframe only for P0; security test hostile input before release. |
| CMS scope expands too early | High | Deliver draft/review/publish core before media automation and advanced dashboards. |
| Bundle grows from editor/playground | Medium | Lazy-load browser-only surfaces and measure page bundles. |
| Local dev blocked before Supabase provisioning | Medium | Use `db/repositories/` + `lib/auth/` abstractions with non-prod seed/local-dev mode, failing closed in production. |

## Resolved decisions & pre-production checklist

- **Database & Auth saat pengembangan (Resolved):** Gunakan PostgreSQL + Drizzle ORM dengan *seed repository fallback* dan *local-dev auth adapter* (non-produksi) di Phase 1–3; sebelum deploy ke staging/produksi (Task 15), wajib pilih project **Supabase** serta data residency tim dan set `CONTENT_SOURCE=postgres` + `AUTH_MODE=supabase`.
- **Aset visual & ikon (Resolved):** Gunakan Material Symbols (`<md-icon>`) serta aset SVG berlisensi Apache-2.0 dari `material-components/material-web` dan `material-components/material-components-web-catalog` di `public/assets/material/` beserta file `NOTICE`.
- **Kepemilikan review editorial (Resolved):** Role `reviewer` dan `admin` (dengan audit log) bertanggung jawab atas verifikasi pasangan konten `en`/`id` sebelum status berubah menjadi `published`.
- **Browser-support floor & Tailwind (Resolved):** Target browser evergreen modern (Chrome/Edge ≥ 111, Safari ≥ 16.4, Firefox ≥ 128), mendukung Tailwind CSS v4 dan `@material/web` Shadow DOM + CSS custom properties.
- **UI Chrome bilingual (Resolved):** Seluruh label UI shell menggunakan kamus `en`/`id`, tidak hanya isi lesson.
