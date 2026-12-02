import type { ContentStatus } from "@/lib/content/workflow";
import type {
  CodeExampleRecord,
  DifficultyLevel,
  LessonRecord,
  LessonRevisionRecord,
  LessonTranslationRecord,
} from "@/lib/validation/content";

export interface BilingualLessonSpec {
  id: string;
  technologyId: string;
  categoryId: string;
  slug: string;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  prerequisites: string[];
  relatedSlugs: string[];
  sortOrder: number;
  en: {
    id?: string;
    status?: ContentStatus;
    title: string;
    summary: string;
    mdxBody: string;
    expectedOutput: string;
    exampleTitle: string;
    html: string;
    css: string;
    js: string;
  };
  idLang?: {
    id?: string;
    status?: ContentStatus;
    title: string;
    summary: string;
    mdxBody: string;
    expectedOutput: string;
    exampleTitle: string;
    html: string;
    css: string;
    js: string;
  };
}

export interface BuiltLessonBundle {
  lessons: LessonRecord[];
  translations: LessonTranslationRecord[];
  codeExamples: CodeExampleRecord[];
  revisions: LessonRevisionRecord[];
}

export function buildLessonBundle(
  specs: readonly BilingualLessonSpec[],
): BuiltLessonBundle {
  const lessons: LessonRecord[] = [];
  const translations: LessonTranslationRecord[] = [];
  const codeExamples: CodeExampleRecord[] = [];
  const revisions: LessonRevisionRecord[] = [];

  const publishedTimestamp = "2026-12-02T08:00:00.000Z";

  for (const spec of specs) {
    lessons.push({
      id: spec.id,
      technologyId: spec.technologyId,
      categoryId: spec.categoryId,
      slug: spec.slug,
      difficulty: spec.difficulty,
      estimatedMinutes: spec.estimatedMinutes,
      prerequisites: spec.prerequisites,
      relatedSlugs: spec.relatedSlugs,
      sortOrder: spec.sortOrder,
    });

    const entries: Array<
      ["en" | "id", NonNullable<BilingualLessonSpec["en"]>]
    > = [["en", spec.en]];
    if (spec.idLang) {
      entries.push(["id", spec.idLang]);
    }

    for (const [locale, content] of entries) {
      const status = content.status ?? "published";
      const trId = content.id ?? `tr-${spec.slug}-${locale}`;

      translations.push({
        id: trId,
        lessonId: spec.id,
        locale,
        status,
        title: content.title,
        summary: content.summary,
        mdxBody: content.mdxBody,
        expectedOutput: content.expectedOutput,
        updatedAt: publishedTimestamp,
        publishedAt: status === "published" ? publishedTimestamp : null,
      });

      codeExamples.push({
        id: `ex-${spec.slug}-${locale}`,
        lessonTranslationId: trId,
        title: content.exampleTitle,
        html: content.html,
        css: content.css,
        js: content.js,
        sortOrder: 1,
      });

      revisions.push({
        id: `rev-${spec.slug}-${locale}-1`,
        lessonTranslationId: trId,
        versionNumber: 1,
        title: content.title,
        summary: content.summary,
        mdxBody: content.mdxBody,
        authorId: "seed-admin",
        note: "Initial curated curriculum release",
        createdAt: publishedTimestamp,
      });
    }
  }

  return { lessons, translations, codeExamples, revisions };
}
