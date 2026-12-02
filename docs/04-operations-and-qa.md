# Operations, Release Runbook & Manual QA Checklist

This document covers Supabase + Vercel production provisioning, Drizzle migrations and PostgreSQL seeding, health checks, rollback recovery, and final manual accessibility QA for **BloomStack Material You**.

## 1. Environment Modes & Fail-Closed Production Guards

Validated in [`lib/env.ts`](../lib/env.ts):

| Variable | Local Development / Test | Production (Vercel + Supabase) |
| --- | --- | --- |
| `NODE_ENV` | `development` or `test` | `production` |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | Canonical HTTPS URL (`https://...`) |
| `CONTENT_SOURCE` | `seed` (default) or `postgres` | **Must be `postgres`** (build/runtime rejects `seed`) |
| `AUTH_MODE` | `local-dev` (default) or `supabase` | **Must be `supabase`** (runtime rejects `local-dev`) |
| `DATABASE_URL` | Optional when `seed` | Required Supabase PostgreSQL connection string |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional when `local-dev` | Required Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional when `local-dev` | Required Supabase publishable anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Never exposed to client | Server-only admin key when provisioning roles/auth |
| `LOCAL_DEV_SESSION_SECRET` | Random ephemeral per process unless set | **Not used** in production |

## 2. Database Provisioning, Migration & Seeding

1. Create a Supabase project in the nearest region for primary learners (`ap-southeast-1` Singapore is closest for Indonesia + regional SEA traffic).
2. Enable **Point-in-Time Recovery / automated daily backups** in Supabase before opening editorial access.
3. Copy the pooled connection string (`DATABASE_URL`) and Supabase project keys (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) into deployment secrets only (never commit `.env.local`).
4. Run migrations and idempotent catalog seed against the target database:

```bash
npm run db:migrate
npm run db:seed
```

- Migrations live in [`db/migrations/`](../db/migrations/0000_nice_captain_cross.sql) generated from [`db/schema/index.ts`](../db/schema/index.ts).
- [`db/seed/seed-postgres.ts`](../db/seed/seed-postgres.ts) upserts the canonical 6 roles, 12 permissions, 3 technologies, 9 categories, 39 curriculum lessons, initial revisions, code examples, and 4 bilingual learning paths inside one transaction.

## 3. Pre-Release Verification & Observability

1. Run static and automated test suites before every release:
   - `npx next typegen`
   - `npm run typecheck`
   - `npm run lint`
   - `npm test`
   - `npm run test:e2e`
   - `npm run build` (requires production `CONTENT_SOURCE=postgres` + `AUTH_MODE=supabase` vars when verifying production builds, or build against staging env vars).
2. Verify [`/api/health`](../app/api/health/route.ts) returns HTTP `200`:
   - In production (`CONTENT_SOURCE=postgres`), `/api/health` executes `select 1` against PostgreSQL and returns `503` if database connectivity fails.
   - Structured logs via [`lib/observability/logger.ts`](../lib/observability/logger.ts) automatically redact keys matching `password`, `secret`, `token`, `authorization`, `cookie`, `databaseUrl`, `serviceRole`, `apiKey`, `privateKey`, and PostgreSQL connection credentials.
3. Verify SEO endpoints:
   - `/robots.txt` allows `/` and disallows `/en/admin`, `/id/admin`, `/api/`.
   - `/sitemap.xml` includes only `published` technologies, `published` per-locale translations, and `published` paths.

## 4. Incident Response & Rollback Checklist

- **Application regression:** Promote the immediately preceding immutable Vercel deployment in the Vercel Dashboard; verify `/api/health` returns `200`.
- **Content accidental publish / safety issue:** Sign in as `admin` or `super_admin` -> archive the affected translation immediately (hides it from public pages, search, and sitemap while retaining `audit_logs` and `lesson_revisions`).
- **Role compromise:** `super_admin` demotes user role to `user` via `/en/admin` + revoke user refresh sessions in Supabase Auth Dashboard; inspect `audit_logs` for `user.role_assigned` and `translation.transitioned` records.
- **Schema rollback:** Prefer forward-fix additive migrations when possible; for breaking migrations, restore Supabase backup snapshot to a recovery branch and validate before cutover.

## 5. Manual Accessibility & Visual QA Checklist

- [ ] Screen reader check (NVDA / VoiceOver): header landmarks, skip link, curriculum disclosure button `aria-expanded`, dialog focus trap, and snackbar announcement.
- [ ] Keyboard-only pass: reach every lesson link, tab panel, Monaco/sandbox run button, theme toggle, locale switcher, and editorial dialog without mouse traps.
- [ ] Light & Dark color contrast check on primary buttons, tonal containers, error banners, and syntax code blocks in both `/en` and `/id`.
- [ ] Browser compatibility floor verified: Chrome/Edge >= 111, Safari >= 16.4, Firefox >= 128 (`prefers-reduced-motion: reduce` enabled).
