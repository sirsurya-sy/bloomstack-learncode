# BloomStack MVP Task Backlog

## Task 1: Create the application foundation

**Description:** Scaffold the Next.js App Router project with TypeScript, Tailwind CSS v4, pinned compatible dependency versions, Vitest `@/*` alias resolution, linting, formatting/test scripts, Zod env validation (`lib/env.ts`), base i18n locale module (`lib/i18n/locales.ts`), expanded `.env.example`, and `NOTICE` file.

**Acceptance criteria:**
- [x] `package.json` pins compatible versions and includes Tailwind v4, Zod, Drizzle/Postgres, and test tooling; `npm install` generates a clean lockfile.
- [x] `vitest.config.ts` resolves `@/*` and existing `tests/i18n/locales.test.ts` passes against `lib/i18n/locales.ts`.
- [x] Development, typecheck, lint, test, and production build commands run cleanly locally.
- [x] Environment variables are validated at server startup (`lib/env.ts`) without requiring cloud Supabase credentials for Phase 1–2 local dev, and no secret is committed.
- [x] Project has a clear baseline module structure matching `docs/02-technical-architecture.md` plus `NOTICE` for Apache-2.0 Material assets.

**Verification:** `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

**Dependencies:** None. **Estimated scope:** M.

## Task 2: Establish the M3 design foundation and Material assets

**Description:** Add SSR-safe React 19 Client Component adapters for `@material/web` (`components/m3/`), `#356A45` light/dark M3 CSS token generator via `@material/material-color-utilities` (`SchemeTonalSpot` + `MaterialDynamicColors`), `Roboto Flex` + `Roboto Mono` + Material Symbols loading, SVG logo/favicon/category assets from `material-components/material-web` and `material-components/material-components-web-catalog` under `public/assets/material/`, responsive app shell (`top-app-bar`, `nav-drawer`/`rail`/`bottom-bar`, `M3Snackbar`), and motion/reduced-motion primitives.

**Acceptance criteria:**
- [x] Core controls use typed React 19 adapter components backed by `@material/web` with client-only element registration and SSR-safe semantic fallbacks.
- [x] Light/dark themes use semantic `--md-sys-*` tokens generated from `#356A45` and honor system preference plus saved choice.
- [x] Visual SVG assets and icons originate from `material-components` repositories (Apache-2.0) / Material Symbols and are attributed in `NOTICE`.
- [ ] Shell is keyboard navigable (`Skip to main content`, focus rings) on phone, tablet, and desktop breakpoints (code implemented; pending live browser verification because Chrome DevTools remote debugging was unavailable).

**Verification:** `npm run typecheck`, `npm run build`, visual browser checks; keyboard-only navigation; reduced-motion check.

**Dependencies:** Task 1. **Estimated scope:** M.

## Task 3: Implement content, RBAC, and repository data model

**Description:** Add Drizzle PostgreSQL schema, SQL migrations, Zod validation, seed data, dual-mode repository layer (`postgres` + non-prod `seed` fallback), and server-side RBAC matrix (`guest`, `user`, `editor`, `reviewer`, `admin`, `super_admin`) for technologies, logical lessons, translations, revisions, paths, and audit logs.

**Acceptance criteria:**
- [x] A localized lesson identity joins independent language versions (`en`, `id`) and revision histories.
- [x] Only server-side RBAC checks (`lib/permissions/`) determine `guest`/`user`/`editor`/`reviewer`/`admin`/`super_admin` capabilities.
- [x] `draft`, `in_review`, `published`, and `archived` states and allowed transitions are constrained and test-covered.
- [x] Dual-mode repository serves local validated seed data in Phase 1–2 dev when `DATABASE_URL` is unset and fails closed in production if DB is unconfigured.

**Verification:** schema/migration check (when DB available); repository, transition, and authorization unit tests.

**Dependencies:** Task 1. **Estimated scope:** M.

## Task 4: Add locale routing, bilingual UI dictionary, and SEO metadata

**Description:** Provide `/en` and `/id` routing (`/` redirects to `/en`), full bilingual UI chrome dictionary (`lib/i18n/dictionaries/`), safe language switching, canonical/alternate (`hreflang`) metadata, and missing-translation notices.

**Acceptance criteria:**
- [x] Root directs to English (`/en`) and current location is preserved when translation exists.
- [x] All UI shell strings (navigation, search, buttons, states) render cleanly in both `en` and `id`.
- [x] A missing translation never mixes languages inside a lesson and shows a clear notice + link to available locale.
- [x] Public routes create valid `canonical` and `hreflang` metadata.

**Verification:** route and dictionary completeness tests plus manual locale-switch check.

**Dependencies:** Tasks 1–3. **Estimated scope:** M.

## Task 5: Deliver public discovery surfaces

**Description:** Build Home and technology catalogue using published content, the M3 component adapters, and local `material-components` SVG category visuals.

**Acceptance criteria:**
- [x] Guests can find technologies, featured paths, recent content, and search entry points without login.
- [x] Empty/loading/error states are usable and bilingual.
- [ ] Layout works at phone, tablet, and desktop widths in both light and dark themes (code implemented; pending live browser screenshots).

**Verification:** component tests and representative browser screenshots.

**Dependencies:** Tasks 2–4. **Estimated scope:** M.

## Task 6: Deliver the lesson reader and navigation

**Description:** Build the lesson page shell, sidebar, breadcrumbs, table of contents, code examples, and previous/next links using structured lesson data.

**Acceptance criteria:**
- [x] Lesson includes required title, difficulty, estimate, example, expected output, related topics, and navigation.
- [x] Code can be copied and inline playground placeholder is supported.
- [ ] Documentation navigation remains usable on phone, tablet, and desktop (code implemented; pending live browser flow check).

**Verification:** component tests; keyboard/readability checks; browser flow.

**Dependencies:** Tasks 2–4. **Estimated scope:** M.

## Task 7: Add safe MDX rendering

**Description:** Introduce a validated MDX pipeline and a narrow allow-list for lesson components, including code examples and inline playground placeholders.

**Acceptance criteria:**
- [x] Only approved MDX components can render in published lessons.
- [x] Arbitrary scripts, imports, and unsafe expressions cannot execute.
- [x] Render failures are reported to editors without exposing implementation details to guests.

**Verification:** renderer security tests; valid and invalid fixture tests.

**Dependencies:** Tasks 3 and 6. **Estimated scope:** M.

## Task 8: Deliver learning paths and search

**Description:** Render curated paths and implement searchable published technologies, categories, lessons, topics, and paths across PostgreSQL FTS and seed repository modes.

**Acceptance criteria:**
- [x] Result title, context, description, locale, and destination are clear.
- [x] `archived`/`draft`/`in_review` data cannot leak into public results.
- [x] Search works without authentication.

**Verification:** search service tests and guest browser journey.

**Dependencies:** Tasks 3–7. **Estimated scope:** M.

## Task 9: Build the isolated playground bridge

**Description:** Build the restricted iframe contract (`sandbox="allow-scripts"`, no `allow-same-origin`) that receives learner HTML/CSS/JS, renders preview, and returns Zod-validated console/error events.

**Acceptance criteria:**
- [x] Learner code executes only in a restricted iframe sandbox, never in the app context.
- [x] `postMessage` payloads and origins follow a documented, Zod-validated protocol.
- [x] Errors and timeout state are structured for an outer UI to present.

**Verification:** hostile-code smoke tests; protocol unit tests; browser test for error delivery.

**Dependencies:** Tasks 2 and 6. **Estimated scope:** M.

## Task 10: Build playground experiences

**Description:** Add inline and standalone playground UI around the verified sandbox bridge: lazy-loaded Monaco editor, starter code, run/reset/copy controls, preview, console, and small-screen layout.

**Acceptance criteria:**
- [x] Inline examples can run, reset, and copy starter code.
- [x] Standalone workspace has editor, preview, console, and supported fullscreen behavior.
- [x] Controls are keyboard accessible and editor code is lazy-loaded outside content routes.

**Verification:** browser tests for run/reset/error; manual phone/tablet/desktop check; bundle inspection.

**Dependencies:** Tasks 6 and 9. **Estimated scope:** M.

## Task 11: Add admin authentication and audit foundation

**Description:** Configure `AuthProvider` (`supabase` for production + strictly gated `local-dev` adapter for non-prod development), admin sign-in, server role middleware, protected routes, and audit records for critical actions.

**Acceptance criteria:**
- [x] `guest`/`user`/`editor`/`reviewer`/`admin`/`super_admin` permissions are server-enforced.
- [x] `local-dev` auth mode is rejected automatically when `NODE_ENV=production`.
- [x] Unauthorized route/API attempts are rejected consistently.
- [x] Publish, review, role, and sensitive content actions create audit entries.

**Verification:** authorization integration tests (positive and negative).

**Dependencies:** Task 3. **Estimated scope:** M.

## Task 12: Implement CMS content and revision workflow

**Description:** Build technology, category, lesson, code example, and learning-path editing with validated MDX preview plus revision history.

**Acceptance criteria:**
- [x] Editors can create and update drafts with preview before review.
- [x] A revision is retained for each saved content change.
- [x] Preview follows the same MDX allow-list as public rendering.

**Verification:** content/revision integration tests; editor browser acceptance test.

**Dependencies:** Tasks 3, 7, and 11. **Estimated scope:** M.

## Task 13: Implement translation and publishing workflow

**Description:** Add per-locale translation management and guarded `draft → in_review → published → archived` transitions (plus `in_review → draft` revision requests).

**Acceptance criteria:**
- [x] Translation status and revision history are independent per locale.
- [x] `editor`, `reviewer`, and `admin` have distinct server-enforced workflow actions.
- [x] Archived content is absent from public navigation and search.

**Verification:** workflow integration tests; role-based browser acceptance test.

**Dependencies:** Tasks 4, 8, 11, and 12. **Estimated scope:** M.

## Task 14: Add quality gates

**Description:** Add accessibility, motion, responsive, security, and end-to-end Playwright coverage for critical P0 journeys.

**Acceptance criteria:**
- [x] Keyboard, focus, light/dark, reduced-motion, bilingual `en`/`id`, and small-screen cases have automated Playwright coverage (manual screen-reader/visual contrast pass documented in `docs/04-operations-and-qa.md`).
- [x] Public learning, playground, and editor-to-publish flows have browser coverage.
- [x] Known security boundaries (MDX injection, sandbox isolation, RBAC bypass) have negative tests (`tests/security/api-boundaries.test.ts` + Playwright).

**Verification:** automated suite (`npm test`, Playwright) plus manual accessibility checklist.

**Dependencies:** Tasks 4–13. **Estimated scope:** M.

## Task 15: Prepare SEO, Supabase provisioning, operations, and deployment

**Description:** Provision Supabase project & residency, apply Drizzle migrations to PostgreSQL, and add sitemap, robots, structured data, monitoring, error reporting, backups, and deploy configuration.

**Acceptance criteria:**
- [x] Search engines can discover only public, published content (`app/robots.ts`, `app/sitemap.ts`, `tests/seo/sitemap-and-robots.test.ts`).
- [ ] Production configuration uses `CONTENT_SOURCE=postgres` and `AUTH_MODE=supabase`, contains no exposed secrets, and surfaces actionable errors (code guards, redacted logger, `/api/health`, and `db/seed/seed-postgres.ts` implemented; cloud Supabase/Vercel provisioning pending human setup).
- [x] Backup/recovery and rollback steps are documented (`docs/04-operations-and-qa.md`).

**Verification:** production-preview checklist and SEO validation.

**Dependencies:** Tasks 4–14. **Estimated scope:** M.

## Task 16: Produce and validate launch content

**Description:** Seed and review 30–45 logical HTML/CSS/JavaScript lessons in English and Indonesian.

**Acceptance criteria:**
- [x] Each lesson (39 logical lessons in `db/seed/lessons-{html,css,js}.ts`) has explanation, validated MDX, starter code, expected output, prerequisites, difficulty, and time estimate (`tests/content/seed-catalog-quality.test.ts`).
- [ ] Language pairs are reviewed independently by human `reviewer`/`admin` and terminology is consistent before production launch.
- [x] License/references for external material are recorded where needed (`NOTICE`, `docs/README.md`).

**Verification:** editorial checklist and sampled code execution.

**Dependencies:** Tasks 6, 7, 10, and 13. **Estimated scope:** Split by technology and locale; one batch per technology-language pair.
