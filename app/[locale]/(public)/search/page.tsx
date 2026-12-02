import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SearchClient } from "@/components/learning/SearchClient";
import { M3Button, M3Card, M3Icon } from "@/components/m3";
import {
  getCachedPublicRepository,
  getCachedPublishedTechnologies,
} from "@/lib/content/published-cache";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale } from "@/lib/i18n/locales";
import { searchPublishedContent } from "@/lib/search/search-service";
import { buildLocaleMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const dictionary = getDictionary(locale);

  return buildLocaleMetadata({
    locale,
    path: "/search",
    title: `${dictionary.search.title} — ${dictionary.brand.name}`,
    description: dictionary.search.subtitle,
  });
}

export default async function PublicSearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; tech?: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const sp = await searchParams;
  const query = sp.q?.trim() ?? "";
  const techFilter = sp.tech?.trim() ?? "";
  const hasActiveFilter = Boolean(query || techFilter);

  const dictionary = getDictionary(locale);
  const [technologies, results] = await Promise.all([
    getCachedPublishedTechnologies(),
    hasActiveFilter
      ? searchPublishedContent(getCachedPublicRepository(), {
          locale,
          query,
          technologySlug: techFilter || undefined,
        })
      : Promise.resolve([]),
  ]);

  const kindLabels = {
    technology: dictionary.search.kindTechnology,
    lesson: dictionary.search.kindLesson,
    path: dictionary.search.kindPath,
  } as const;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <header className="space-y-2">
        <h1 className="md-typescale-headline-medium">
          {dictionary.search.title}
        </h1>
        <p className="md-typescale-body-large text-[var(--md-sys-color-on-surface-variant)]">
          {dictionary.search.subtitle}
        </p>
      </header>

      <SearchClient
        locale={locale}
        dictionary={dictionary}
        technologies={technologies}
        initialQuery={query}
        initialTech={techFilter}
      />

      {!hasActiveFilter ? (
        <M3Card variant="outlined" className="p-6">
          <div className="flex items-start gap-3">
            <M3Icon name="search" className="text-[var(--md-sys-color-primary)]" />
            <div>
              <h2 className="md-typescale-title-medium">
                {dictionary.search.promptTitle}
              </h2>
              <p className="md-typescale-body-medium mt-1 text-[var(--md-sys-color-on-surface-variant)]">
                {dictionary.search.promptBody}
              </p>
            </div>
          </div>
        </M3Card>
      ) : results.length === 0 ? (
        <M3Card variant="outlined" className="p-6">
          <div className="flex items-start gap-3">
            <M3Icon
              name="search_off"
              className="text-[var(--md-sys-color-on-surface-variant)]"
            />
            <div>
              <h2 className="md-typescale-title-medium">
                {dictionary.search.noResultsTitle}
              </h2>
              <p className="md-typescale-body-medium mt-1 text-[var(--md-sys-color-on-surface-variant)]">
                {dictionary.search.noResultsBody}
              </p>
            </div>
          </div>
        </M3Card>
      ) : (
        <div className="space-y-3">
          <p className="md-typescale-label-large text-[var(--md-sys-color-on-surface-variant)]">
            {results.length} {dictionary.search.resultsSummary}
          </p>
          {results.map((hit) => (
            <M3Card
              key={hit.id}
              variant="outlined"
              className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-[var(--md-sys-color-secondary-container)] px-2.5 py-0.5 font-medium text-[var(--md-sys-color-on-secondary-container)]">
                    {kindLabels[hit.kind]}
                  </span>
                  <span className="text-[var(--md-sys-color-on-surface-variant)]">
                    {hit.context} · {hit.locale.toUpperCase()}
                  </span>
                </div>
                <h2 className="md-typescale-title-medium font-semibold">
                  {hit.title}
                </h2>
                <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
                  {hit.description}
                </p>
              </div>
              <M3Button
                variant="tonal"
                href={hit.href}
                leadingIcon="arrow_forward"
              >
                {dictionary.catalog.readLesson}
              </M3Button>
            </M3Card>
          ))}
        </div>
      )}
    </div>
  );
}
