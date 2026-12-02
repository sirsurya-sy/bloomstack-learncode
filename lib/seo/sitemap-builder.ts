import type { MetadataRoute } from "next";

import type { ContentRepository } from "@/db/repositories/content-repository";
import { supportedLocales, type Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import { normalizeBaseUrl } from "@/lib/seo/metadata";

const STATIC_PUBLIC_PATHS = [
  "",
  "/learn",
  "/paths",
  "/search",
  "/playground",
] as const;

function buildLocalizedAlternates(
  origin: string,
  subPath: string,
  availableLocales: readonly Locale[],
): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of availableLocales) {
    languages[locale] = `${origin}${localePath(locale, subPath)}`;
  }
  return languages;
}

export async function buildSitemapEntries(
  repo: Pick<
    ContentRepository,
    "listPublishedTechnologies" | "listPublishedLessons" | "listPublishedPaths"
  >,
  baseUrl?: string,
): Promise<MetadataRoute.Sitemap> {
  const origin = normalizeBaseUrl(baseUrl);
  const [technologies, enLessons, idLessons, enPaths, idPaths] =
    await Promise.all([
      repo.listPublishedTechnologies(),
      repo.listPublishedLessons({ locale: "en", includeBody: false }),
      repo.listPublishedLessons({ locale: "id", includeBody: false }),
      repo.listPublishedPaths("en"),
      repo.listPublishedPaths("id"),
    ]);

  const entries: MetadataRoute.Sitemap = [];

  for (const subPath of STATIC_PUBLIC_PATHS) {
    const languages = buildLocalizedAlternates(origin, subPath, supportedLocales);
    for (const locale of supportedLocales) {
      entries.push({
        url: `${origin}${localePath(locale, subPath)}`,
        changeFrequency: subPath === "" ? "weekly" : "monthly",
        priority: subPath === "" ? 1.0 : 0.8,
        alternates: { languages },
      });
    }
  }

  for (const tech of technologies) {
    const subPath = `/learn/${tech.slug}`;
    const languages = buildLocalizedAlternates(origin, subPath, supportedLocales);
    for (const locale of supportedLocales) {
      entries.push({
        url: `${origin}${localePath(locale, subPath)}`,
        changeFrequency: "weekly",
        priority: 0.85,
        alternates: { languages },
      });
    }
  }

  const allLessons = [...enLessons, ...idLessons];
  const lessonLocalesByPath = new Map<string, Locale[]>();
  for (const item of allLessons) {
    const subPath = `/learn/${item.technology.slug}/${item.lesson.slug}`;
    const existing = lessonLocalesByPath.get(subPath) ?? [];
    if (!existing.includes(item.translation.locale)) {
      existing.push(item.translation.locale);
      lessonLocalesByPath.set(subPath, existing);
    }
  }

  for (const item of allLessons) {
    const subPath = `/learn/${item.technology.slug}/${item.lesson.slug}`;
    const available = lessonLocalesByPath.get(subPath) ?? [
      item.translation.locale,
    ];
    entries.push({
      url: `${origin}${localePath(item.translation.locale, subPath)}`,
      lastModified: new Date(item.translation.updatedAt),
      changeFrequency: "weekly",
      priority: 0.9,
      alternates: {
        languages: buildLocalizedAlternates(origin, subPath, available),
      },
    });
  }

  const allPaths = [...enPaths, ...idPaths];
  const pathLocalesBySlug = new Map<string, Locale[]>();
  for (const detail of allPaths) {
    const existing = pathLocalesBySlug.get(detail.path.slug) ?? [];
    if (!existing.includes(detail.path.locale)) {
      existing.push(detail.path.locale);
      pathLocalesBySlug.set(detail.path.slug, existing);
    }
  }

  for (const detail of allPaths) {
    const subPath = `/paths/${detail.path.slug}`;
    const available = pathLocalesBySlug.get(detail.path.slug) ?? [
      detail.path.locale,
    ];
    entries.push({
      url: `${origin}${localePath(detail.path.locale, subPath)}`,
      changeFrequency: "weekly",
      priority: 0.8,
      alternates: {
        languages: buildLocalizedAlternates(origin, subPath, available),
      },
    });
  }

  return entries;
}
