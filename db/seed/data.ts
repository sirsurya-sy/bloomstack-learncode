import { buildLessonBundle } from "@/db/seed/catalog-builder";
import { cssLessonSpecs } from "@/db/seed/lessons-css";
import { htmlLessonSpecs } from "@/db/seed/lessons-html";
import { jsLessonSpecs } from "@/db/seed/lessons-js";
import {
  auditLogSchema,
  categorySchema,
  codeExampleSchema,
  learningPathItemSchema,
  learningPathSchema,
  lessonRevisionSchema,
  lessonSchema,
  lessonTranslationSchema,
  technologySchema,
  type AuditLogRecord,
  type CategoryRecord,
  type CodeExampleRecord,
  type LearningPathItemRecord,
  type LearningPathRecord,
  type LessonRecord,
  type LessonRevisionRecord,
  type LessonTranslationRecord,
  type TechnologyRecord,
} from "@/lib/validation/content";

export interface SeedDataset {
  technologies: TechnologyRecord[];
  categories: CategoryRecord[];
  lessons: LessonRecord[];
  lessonTranslations: LessonTranslationRecord[];
  lessonRevisions: LessonRevisionRecord[];
  codeExamples: CodeExampleRecord[];
  learningPaths: LearningPathRecord[];
  learningPathItems: LearningPathItemRecord[];
  auditLogs: AuditLogRecord[];
}

const rawTechnologies: TechnologyRecord[] = [
  {
    id: "tech-html",
    slug: "html",
    name: "HTML",
    descriptionEn:
      "Semantic structure, landmarks, forms, and accessible web documents.",
    descriptionId:
      "Struktur semantik, landmark, formulir, dan dokumen web yang aksesibel.",
    iconAsset: "/assets/material/layout_grid_180px.svg",
    sortOrder: 1,
  },
  {
    id: "tech-css",
    slug: "css",
    name: "CSS",
    descriptionEn:
      "Design tokens, modern Flexbox/Grid layouts, and responsive styling.",
    descriptionId:
      "Token desain, tata letak Flexbox/Grid modern, dan styling responsif.",
    iconAsset: "/assets/material/fonts_180px.svg",
    sortOrder: 2,
  },
  {
    id: "tech-js",
    slug: "javascript",
    name: "JavaScript",
    descriptionEn:
      "DOM interactions, modular functions, events, and async browser APIs.",
    descriptionId:
      "Interaksi DOM, fungsi modular, event, dan API browser asinkron.",
    iconAsset: "/assets/material/tabs_180px.svg",
    sortOrder: 3,
  },
];

const rawCategories: CategoryRecord[] = [
  {
    id: "cat-html-basics",
    technologyId: "tech-html",
    slug: "html-fundamentals",
    nameEn: "HTML Fundamentals",
    nameId: "Dasar HTML",
    sortOrder: 1,
  },
  {
    id: "cat-html-forms-media",
    technologyId: "tech-html",
    slug: "html-forms-media",
    nameEn: "Forms, Tables & Media",
    nameId: "Formulir, Tabel & Media",
    sortOrder: 2,
  },
  {
    id: "cat-html-accessibility-seo",
    technologyId: "tech-html",
    slug: "html-accessibility-seo",
    nameEn: "Accessibility & Metadata",
    nameId: "Aksesibilitas & Metadata",
    sortOrder: 3,
  },
  {
    id: "cat-css-foundations",
    technologyId: "tech-css",
    slug: "css-foundations",
    nameEn: "Selectors, Box Model & Type",
    nameId: "Selektor, Box Model & Tipografi",
    sortOrder: 1,
  },
  {
    id: "cat-css-layout",
    technologyId: "tech-css",
    slug: "css-layout",
    nameEn: "CSS Layout Systems",
    nameId: "Sistem Tata Letak CSS",
    sortOrder: 2,
  },
  {
    id: "cat-css-responsive",
    technologyId: "tech-css",
    slug: "css-responsive-tokens",
    nameEn: "Responsive Design, Tokens & Motion",
    nameId: "Desain Responsif, Token & Gerak",
    sortOrder: 3,
  },
  {
    id: "cat-js-foundations",
    technologyId: "tech-js",
    slug: "js-foundations",
    nameEn: "Core JavaScript & Data Structures",
    nameId: "Inti JavaScript & Struktur Data",
    sortOrder: 1,
  },
  {
    id: "cat-js-dom",
    technologyId: "tech-js",
    slug: "js-dom-events",
    nameEn: "DOM & Events",
    nameId: "DOM & Event",
    sortOrder: 2,
  },
  {
    id: "cat-js-async",
    technologyId: "tech-js",
    slug: "js-async-browser-apis",
    nameEn: "Async JavaScript & Browser APIs",
    nameId: "JavaScript Asinkron & API Browser",
    sortOrder: 3,
  },
];

const bundledLessons = buildLessonBundle([
  ...htmlLessonSpecs,
  ...cssLessonSpecs,
  ...jsLessonSpecs,
]);

const rawLessons: LessonRecord[] = bundledLessons.lessons;
const rawTranslations: LessonTranslationRecord[] = bundledLessons.translations;
const rawCodeExamples: CodeExampleRecord[] = bundledLessons.codeExamples;
const rawRevisions: LessonRevisionRecord[] = bundledLessons.revisions;

const rawLearningPaths: LearningPathRecord[] = [
  {
    id: "path-web-foundations-en",
    slug: "web-foundations",
    locale: "en",
    status: "published",
    title: "Web Foundations Path",
    description:
      "Start with semantic HTML, style with CSS layout systems, and add interactivity in JavaScript.",
    estimatedMinutes: 30,
  },
  {
    id: "path-web-foundations-id",
    slug: "web-foundations",
    locale: "id",
    status: "published",
    title: "Jalur Dasar Web",
    description:
      "Mulai dari HTML semantik, tata letak CSS, hingga interaksi dasar menggunakan JavaScript.",
    estimatedMinutes: 30,
  },
  {
    id: "path-html-semantic-en",
    slug: "html-semantic-track",
    locale: "en",
    status: "published",
    title: "Semantic & Accessible HTML Track",
    description:
      "Master document structure, forms validation, ARIA attributes, and search-friendly metadata.",
    estimatedMinutes: 75,
  },
  {
    id: "path-html-semantic-id",
    slug: "html-semantic-track",
    locale: "id",
    status: "published",
    title: "Jalur HTML Semantik & Aksesibel",
    description:
      "Kuasai struktur dokumen, validasi formulir, atribut ARIA, serta metadata ramah mesin pencari.",
    estimatedMinutes: 75,
  },
  {
    id: "path-css-layout-en",
    slug: "css-modern-layout-track",
    locale: "en",
    status: "published",
    title: "Modern CSS Layout & Tokens Track",
    description:
      "Build adaptive interfaces with design tokens, Flexbox, Grid tracks, container queries, and reduced motion.",
    estimatedMinutes: 85,
  },
  {
    id: "path-css-layout-id",
    slug: "css-modern-layout-track",
    locale: "id",
    status: "published",
    title: "Jalur Tata Letak CSS Modern & Token",
    description:
      "Bangun antarmuka adaptif menggunakan token desain, Flexbox, track Grid, container query, dan gerak aman.",
    estimatedMinutes: 85,
  },
  {
    id: "path-js-browser-en",
    slug: "javascript-browser-track",
    locale: "en",
    status: "published",
    title: "Interactive Browser JavaScript Track",
    description:
      "Write predictable state transformations, delegate DOM events, handle async data, and persist state safely.",
    estimatedMinutes: 90,
  },
  {
    id: "path-js-browser-id",
    slug: "javascript-browser-track",
    locale: "id",
    status: "published",
    title: "Jalur JavaScript Interaktif di Browser",
    description:
      "Tulis transformasi state terprediksi, delegasikan event DOM, kelola data asinkron, dan simpan state aman.",
    estimatedMinutes: 90,
  },
];

const rawLearningPathItems: LearningPathItemRecord[] = [
  {
    id: "path-item-1",
    pathId: "path-web-foundations-en",
    lessonId: "lesson-html-landmarks",
    stepOrder: 1,
  },
  {
    id: "path-item-2",
    pathId: "path-web-foundations-en",
    lessonId: "lesson-css-flexbox",
    stepOrder: 2,
  },
  {
    id: "path-item-3",
    pathId: "path-web-foundations-en",
    lessonId: "lesson-js-events",
    stepOrder: 3,
  },
  {
    id: "path-item-id-1",
    pathId: "path-web-foundations-id",
    lessonId: "lesson-html-landmarks",
    stepOrder: 1,
  },
  {
    id: "path-item-id-2",
    pathId: "path-web-foundations-id",
    lessonId: "lesson-js-events",
    stepOrder: 2,
  },
  {
    id: "path-html-en-1",
    pathId: "path-html-semantic-en",
    lessonId: "lesson-html-head",
    stepOrder: 1,
  },
  {
    id: "path-html-en-2",
    pathId: "path-html-semantic-en",
    lessonId: "lesson-html-landmarks",
    stepOrder: 2,
  },
  {
    id: "path-html-en-3",
    pathId: "path-html-semantic-en",
    lessonId: "lesson-html-forms",
    stepOrder: 3,
  },
  {
    id: "path-html-en-4",
    pathId: "path-html-semantic-en",
    lessonId: "lesson-html-validation",
    stepOrder: 4,
  },
  {
    id: "path-html-en-5",
    pathId: "path-html-semantic-en",
    lessonId: "lesson-html-aria",
    stepOrder: 5,
  },
  {
    id: "path-html-id-1",
    pathId: "path-html-semantic-id",
    lessonId: "lesson-html-head",
    stepOrder: 1,
  },
  {
    id: "path-html-id-2",
    pathId: "path-html-semantic-id",
    lessonId: "lesson-html-landmarks",
    stepOrder: 2,
  },
  {
    id: "path-html-id-3",
    pathId: "path-html-semantic-id",
    lessonId: "lesson-html-forms",
    stepOrder: 3,
  },
  {
    id: "path-html-id-4",
    pathId: "path-html-semantic-id",
    lessonId: "lesson-html-validation",
    stepOrder: 4,
  },
  {
    id: "path-html-id-5",
    pathId: "path-html-semantic-id",
    lessonId: "lesson-html-aria",
    stepOrder: 5,
  },
  {
    id: "path-css-en-1",
    pathId: "path-css-layout-en",
    lessonId: "lesson-css-box-model",
    stepOrder: 1,
  },
  {
    id: "path-css-en-2",
    pathId: "path-css-layout-en",
    lessonId: "lesson-css-tokens",
    stepOrder: 2,
  },
  {
    id: "path-css-en-3",
    pathId: "path-css-layout-en",
    lessonId: "lesson-css-flexbox",
    stepOrder: 3,
  },
  {
    id: "path-css-en-4",
    pathId: "path-css-layout-en",
    lessonId: "lesson-css-grid-tracks",
    stepOrder: 4,
  },
  {
    id: "path-css-en-5",
    pathId: "path-css-layout-en",
    lessonId: "lesson-css-container-queries",
    stepOrder: 5,
  },
  {
    id: "path-css-en-6",
    pathId: "path-css-layout-en",
    lessonId: "lesson-css-motion",
    stepOrder: 6,
  },
  {
    id: "path-css-id-1",
    pathId: "path-css-layout-id",
    lessonId: "lesson-css-box-model",
    stepOrder: 1,
  },
  {
    id: "path-css-id-2",
    pathId: "path-css-layout-id",
    lessonId: "lesson-css-tokens",
    stepOrder: 2,
  },
  {
    id: "path-css-id-3",
    pathId: "path-css-layout-id",
    lessonId: "lesson-css-grid-tracks",
    stepOrder: 3,
  },
  {
    id: "path-css-id-4",
    pathId: "path-css-layout-id",
    lessonId: "lesson-css-container-queries",
    stepOrder: 4,
  },
  {
    id: "path-css-id-5",
    pathId: "path-css-layout-id",
    lessonId: "lesson-css-motion",
    stepOrder: 5,
  },
  {
    id: "path-js-en-1",
    pathId: "path-js-browser-en",
    lessonId: "lesson-js-variables",
    stepOrder: 1,
  },
  {
    id: "path-js-en-2",
    pathId: "path-js-browser-en",
    lessonId: "lesson-js-arrays",
    stepOrder: 2,
  },
  {
    id: "path-js-en-3",
    pathId: "path-js-browser-en",
    lessonId: "lesson-js-dom",
    stepOrder: 3,
  },
  {
    id: "path-js-en-4",
    pathId: "path-js-browser-en",
    lessonId: "lesson-js-events",
    stepOrder: 4,
  },
  {
    id: "path-js-en-5",
    pathId: "path-js-browser-en",
    lessonId: "lesson-js-delegation",
    stepOrder: 5,
  },
  {
    id: "path-js-en-6",
    pathId: "path-js-browser-en",
    lessonId: "lesson-js-async",
    stepOrder: 6,
  },
  {
    id: "path-js-id-1",
    pathId: "path-js-browser-id",
    lessonId: "lesson-js-variables",
    stepOrder: 1,
  },
  {
    id: "path-js-id-2",
    pathId: "path-js-browser-id",
    lessonId: "lesson-js-arrays",
    stepOrder: 2,
  },
  {
    id: "path-js-id-3",
    pathId: "path-js-browser-id",
    lessonId: "lesson-js-dom",
    stepOrder: 3,
  },
  {
    id: "path-js-id-4",
    pathId: "path-js-browser-id",
    lessonId: "lesson-js-events",
    stepOrder: 4,
  },
  {
    id: "path-js-id-5",
    pathId: "path-js-browser-id",
    lessonId: "lesson-js-delegation",
    stepOrder: 5,
  },
  {
    id: "path-js-id-6",
    pathId: "path-js-browser-id",
    lessonId: "lesson-js-async",
    stepOrder: 6,
  },
];

const rawAuditLogs: AuditLogRecord[] = [
  {
    id: "audit-seed-init",
    actorId: "seed-admin",
    actorRole: "admin",
    action: "seed.initialized",
    entityType: "system",
    entityId: "seed-v2-catalog",
    metadata: { source: "db/seed/data.ts", lessonCount: rawLessons.length },
    createdAt: "2026-12-02T08:00:00.000Z",
  },
];

export function createValidatedSeedDataset(): SeedDataset {
  return {
    technologies: rawTechnologies.map((t) => technologySchema.parse(t)),
    categories: rawCategories.map((c) => categorySchema.parse(c)),
    lessons: rawLessons.map((l) => lessonSchema.parse(l)),
    lessonTranslations: rawTranslations.map((t) =>
      lessonTranslationSchema.parse(t),
    ),
    lessonRevisions: rawRevisions.map((r) => lessonRevisionSchema.parse(r)),
    codeExamples: rawCodeExamples.map((e) => codeExampleSchema.parse(e)),
    learningPaths: rawLearningPaths.map((p) => learningPathSchema.parse(p)),
    learningPathItems: rawLearningPathItems.map((i) =>
      learningPathItemSchema.parse(i),
    ),
    auditLogs: rawAuditLogs.map((a) => auditLogSchema.parse(a)),
  };
}
