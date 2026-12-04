import { and, asc, eq } from "drizzle-orm";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { cache } from "react";

import { getDb } from "@/db";
import { getContentRepository } from "@/db/repositories";
import type {
  ContentRepository,
  PublishedLearningPathDetail,
  PublishedLessonDetail,
  PublishedLessonSummary,
} from "@/db/repositories/content-repository";
import { codeExamples, lessons, lessonTranslations } from "@/db/schema";
import { getServerEnv } from "@/lib/env";
import type { Locale } from "@/lib/i18n/locales";
import type { TechnologyRecord } from "@/lib/validation/content";

export const PUBLIC_CONTENT_TAG = "bloomstack:published";
const CACHE_TTL_SECONDS = 300;

export interface CachedPlaygroundPreset {
  id: string;
  label: string;
  html: string;
  css: string;
  js: string;
}

function shouldUseNextDataCache(): boolean {
  const env = getServerEnv();
  return env.CONTENT_SOURCE === "postgres" && env.NODE_ENV !== "test";
}

const cachedTechnologiesQuery = unstable_cache(
  async (): Promise<TechnologyRecord[]> =>
    getContentRepository().listPublishedTechnologies(),
  ["bloomstack:published:technologies"],
  { tags: [PUBLIC_CONTENT_TAG], revalidate: CACHE_TTL_SECONDS },
);

const cachedLessonSummariesQuery = unstable_cache(
  async (
    locale: Locale,
    technologySlug: string,
  ): Promise<PublishedLessonSummary[]> =>
    getContentRepository().listPublishedLessons({
      locale,
      technologySlug: technologySlug || undefined,
      includeBody: false,
    }),
  ["bloomstack:published:lesson-summaries"],
  { tags: [PUBLIC_CONTENT_TAG], revalidate: CACHE_TTL_SECONDS },
);

const cachedLessonFullListQuery = unstable_cache(
  async (
    locale: Locale,
    technologySlug: string,
  ): Promise<PublishedLessonSummary[]> =>
    getContentRepository().listPublishedLessons({
      locale,
      technologySlug: technologySlug || undefined,
      includeBody: true,
    }),
  ["bloomstack:published:lesson-full-list"],
  { tags: [PUBLIC_CONTENT_TAG], revalidate: CACHE_TTL_SECONDS },
);

const cachedLessonDetailQuery = unstable_cache(
  async (slug: string, locale: Locale): Promise<PublishedLessonDetail> =>
    getContentRepository().getPublishedLessonBySlug(slug, locale),
  ["bloomstack:published:lesson-detail"],
  { tags: [PUBLIC_CONTENT_TAG], revalidate: CACHE_TTL_SECONDS },
);

const cachedPathsQuery = unstable_cache(
  async (locale: Locale): Promise<PublishedLearningPathDetail[]> =>
    getContentRepository().listPublishedPaths(locale),
  ["bloomstack:published:paths"],
  { tags: [PUBLIC_CONTENT_TAG], revalidate: CACHE_TTL_SECONDS },
);

async function queryPlaygroundPresetsUncached(
  locale: Locale,
): Promise<CachedPlaygroundPreset[]> {
  const env = getServerEnv();
  if (env.CONTENT_SOURCE === "postgres") {
    const db = getDb();
    const rows = await db
      .select({
        slug: lessons.slug,
        lessonTitle: lessonTranslations.title,
        exampleTitle: codeExamples.title,
        html: codeExamples.html,
        css: codeExamples.css,
        js: codeExamples.js,
      })
      .from(codeExamples)
      .innerJoin(
        lessonTranslations,
        eq(codeExamples.lessonTranslationId, lessonTranslations.id),
      )
      .innerJoin(lessons, eq(lessonTranslations.lessonId, lessons.id))
      .where(
        and(
          eq(lessonTranslations.locale, locale),
          eq(lessonTranslations.status, "published"),
        ),
      )
      .orderBy(asc(lessons.sortOrder), asc(codeExamples.sortOrder));

    const seenSlugs = new Set<string>();
    const presets: CachedPlaygroundPreset[] = [];
    for (const row of rows) {
      if (seenSlugs.has(row.slug)) continue;
      seenSlugs.add(row.slug);
      presets.push({
        id: row.slug,
        label: `${row.lessonTitle} — ${row.exampleTitle}`,
        html: row.html,
        css: row.css,
        js: row.js,
      });
    }
    return presets;
  }

  const repo = getContentRepository();
  const publishedLessons = await repo.listPublishedLessons({
    locale,
    includeBody: false,
  });
  const lessonDetails = await Promise.all(
    publishedLessons.map((item) =>
      repo.getPublishedLessonBySlug(item.lesson.slug, locale),
    ),
  );
  const presets: CachedPlaygroundPreset[] = [];
  for (const detail of lessonDetails) {
    if (!detail.lesson || !detail.translation || detail.codeExamples.length === 0) {
      continue;
    }
    const first = detail.codeExamples[0];
    presets.push({
      id: detail.lesson.slug,
      label: `${detail.translation.title} — ${first.title}`,
      html: first.html,
      css: first.css,
      js: first.js,
    });
  }
  return presets;
}

const cachedPlaygroundPresetsQuery = unstable_cache(
  async (locale: Locale): Promise<CachedPlaygroundPreset[]> =>
    queryPlaygroundPresetsUncached(locale),
  ["bloomstack:published:playground-presets"],
  { tags: [PUBLIC_CONTENT_TAG], revalidate: CACHE_TTL_SECONDS },
);

export const getCachedPublishedTechnologies = cache(
  async (): Promise<TechnologyRecord[]> => {
    if (!shouldUseNextDataCache()) {
      return getContentRepository().listPublishedTechnologies();
    }
    return cachedTechnologiesQuery();
  },
);

export const getCachedPublishedLessonSummaries = cache(
  async (
    locale: Locale,
    technologySlug?: string,
  ): Promise<PublishedLessonSummary[]> => {
    if (!shouldUseNextDataCache()) {
      return getContentRepository().listPublishedLessons({
        locale,
        technologySlug,
        includeBody: false,
      });
    }
    return cachedLessonSummariesQuery(locale, technologySlug ?? "");
  },
);

export const getCachedPublishedLessonsForSearch = cache(
  async (
    locale: Locale,
    technologySlug?: string,
  ): Promise<PublishedLessonSummary[]> => {
    if (!shouldUseNextDataCache()) {
      return getContentRepository().listPublishedLessons({
        locale,
        technologySlug,
        includeBody: true,
      });
    }
    return cachedLessonFullListQuery(locale, technologySlug ?? "");
  },
);

export const getCachedPublishedLessonBySlug = cache(
  async (slug: string, locale: Locale): Promise<PublishedLessonDetail> => {
    if (!shouldUseNextDataCache()) {
      return getContentRepository().getPublishedLessonBySlug(slug, locale);
    }
    return cachedLessonDetailQuery(slug, locale);
  },
);

export const getCachedPublishedPaths = cache(
  async (locale: Locale): Promise<PublishedLearningPathDetail[]> => {
    if (!shouldUseNextDataCache()) {
      return getContentRepository().listPublishedPaths(locale);
    }
    return cachedPathsQuery(locale);
  },
);

export const getCachedPlaygroundPresets = cache(
  async (locale: Locale): Promise<CachedPlaygroundPreset[]> => {
    if (!shouldUseNextDataCache()) {
      return queryPlaygroundPresetsUncached(locale);
    }
    return cachedPlaygroundPresetsQuery(locale);
  },
);

/**
 * Provides a read-only ContentRepository view backed by cached published getters
 * so shared helpers like searchPublishedContent and buildSitemapEntries stay decoupled.
 */
export function getCachedPublicRepository(): Pick<
  ContentRepository,
  | "listPublishedTechnologies"
  | "listPublishedLessons"
  | "getPublishedLessonBySlug"
  | "listPublishedPaths"
> {
  return {
    listPublishedTechnologies: getCachedPublishedTechnologies,
    listPublishedLessons: ({ locale, technologySlug, includeBody }) =>
      includeBody === false
        ? getCachedPublishedLessonSummaries(locale, technologySlug)
        : getCachedPublishedLessonsForSearch(locale, technologySlug),
    getPublishedLessonBySlug: getCachedPublishedLessonBySlug,
    listPublishedPaths: getCachedPublishedPaths,
  };
}

export async function isPublishedLessonId(lessonId: string): Promise<boolean> {
  const [enLessons, idLessons] = await Promise.all([
    getCachedPublishedLessonSummaries("en"),
    getCachedPublishedLessonSummaries("id"),
  ]);
  return (
    enLessons.some((item) => item.lesson.id === lessonId) ||
    idLessons.some((item) => item.lesson.id === lessonId)
  );
}

/**
 * Purges public Data Cache and ISR Full Route Cache immediately after editorial
 * mutations (publish, archive, path upsert, draft/example save).
 */
export function revalidatePublicContentCache(): void {
  try {
    revalidateTag(PUBLIC_CONTENT_TAG, { expire: 0 });
    revalidatePath("/en", "layout");
    revalidatePath("/id", "layout");
    revalidatePath("/sitemap.xml");
  } catch {
    // Safe no-op outside Next.js request/action execution contexts (e.g. unit tests).
  }
}
