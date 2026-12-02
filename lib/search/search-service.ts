import type { ContentRepository } from "@/db/repositories/content-repository";
import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";

export type SearchResultKind = "technology" | "lesson" | "path";

export interface PublicSearchResult {
  id: string;
  kind: SearchResultKind;
  title: string;
  context: string;
  description: string;
  locale: Locale;
  href: string;
  technologySlugs: string[];
}

export interface SearchPublishedOptions {
  locale: Locale;
  query: string;
  technologySlug?: string;
}

function matchesSearchTokens(
  fields: readonly string[],
  tokens: readonly string[],
): boolean {
  if (tokens.length === 0) return true;
  const combined = fields.join(" ").toLowerCase();
  return tokens.every((token) => combined.includes(token));
}

export async function searchPublishedContent(
  repo: Pick<
    ContentRepository,
    "listPublishedTechnologies" | "listPublishedLessons" | "listPublishedPaths"
  >,
  options: SearchPublishedOptions,
): Promise<PublicSearchResult[]> {
  const tokens = options.query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const [technologies, lessons, paths] = await Promise.all([
    repo.listPublishedTechnologies(),
    repo.listPublishedLessons({
      locale: options.locale,
      technologySlug: options.technologySlug,
    }),
    repo.listPublishedPaths(options.locale),
  ]);

  const results: PublicSearchResult[] = [];

  for (const tech of technologies) {
    if (options.technologySlug && tech.slug !== options.technologySlug) {
      continue;
    }
    const description =
      options.locale === "id" ? tech.descriptionId : tech.descriptionEn;
    if (matchesSearchTokens([tech.name, tech.slug, description], tokens)) {
      results.push({
        id: `tech-${tech.id}`,
        kind: "technology",
        title: tech.name,
        context: options.locale === "id" ? "Teknologi" : "Technology",
        description,
        locale: options.locale,
        href: localePath(options.locale, `/learn/${tech.slug}`),
        technologySlugs: [tech.slug],
      });
    }
  }

  for (const item of lessons) {
    const categoryName =
      options.locale === "id" ? item.category.nameId : item.category.nameEn;
    if (
      matchesSearchTokens(
        [
          item.translation.title,
          item.translation.summary,
          item.translation.mdxBody,
          item.lesson.slug,
          item.technology.name,
          categoryName,
        ],
        tokens,
      )
    ) {
      results.push({
        id: `lesson-${item.translation.id}`,
        kind: "lesson",
        title: item.translation.title,
        context: `${item.technology.name} · ${categoryName}`,
        description: item.translation.summary,
        locale: options.locale,
        href: localePath(
          options.locale,
          `/learn/${item.technology.slug}/${item.lesson.slug}`,
        ),
        technologySlugs: [item.technology.slug],
      });
    }
  }

  for (const pathDetail of paths) {
    const pathTechSlugs = Array.from(
      new Set(pathDetail.steps.map((step) => step.technology.slug)),
    );
    if (
      options.technologySlug &&
      !pathTechSlugs.includes(options.technologySlug)
    ) {
      continue;
    }

    if (
      matchesSearchTokens(
        [
          pathDetail.path.title,
          pathDetail.path.description,
          pathDetail.path.slug,
        ],
        tokens,
      )
    ) {
      results.push({
        id: `path-${pathDetail.path.id}`,
        kind: "path",
        title: pathDetail.path.title,
        context: options.locale === "id" ? "Jalur Belajar" : "Learning Path",
        description: pathDetail.path.description,
        locale: options.locale,
        href: localePath(options.locale, `/paths/${pathDetail.path.slug}`),
        technologySlugs: pathTechSlugs,
      });
    }
  }

  return results;
}
