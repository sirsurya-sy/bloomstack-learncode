import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import {
  CatalogFilterClient,
  type CatalogLessonItem,
} from "@/components/learning/CatalogFilterClient";
import { M3Button, M3Card, M3Divider } from "@/components/m3";
import { ScrollReveal } from "@/components/transitions/ScrollReveal";
import {
  CompactTechCardsSkeleton,
  LessonGridSkeleton,
} from "@/components/ui/Skeleton";
import {
  getCachedPublishedLessonSummaries,
  getCachedPublishedTechnologies,
} from "@/lib/content/published-cache";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale, type Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import { buildLocaleMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;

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
    path: "/learn",
    title: `${dictionary.catalog.title} — ${dictionary.brand.name}`,
    description: dictionary.catalog.subtitle,
  });
}

async function CatalogTechnologiesSection({
  locale,
  dictionary,
}: {
  locale: Locale;
  dictionary: Dictionary;
}) {
  const technologies = await getCachedPublishedTechnologies();
  const indices = Array.from({ length: technologies.length }, (_, i) => i);

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
      {indices.map((index) => {
        const tech = technologies[index];
        return (
          <ScrollReveal
            key={tech.id}
            delay={100 + index * 100}
            variant="blur"
            scrollDriven
            staggerIndex={index % 3}
            className="h-full"
          >
            <M3Card
              variant="outlined"
              className="card-hover-lift flex h-full flex-col justify-between gap-4 p-5"
            >
              <div className="flex items-start gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tech.iconAsset}
                  alt=""
                  width={52}
                  height={52}
                  className="h-13 w-13 shrink-0 rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] object-contain p-1.5"
                />
                <div className="space-y-1">
                  <h2 className="md-typescale-title-large font-semibold">
                    {tech.name}
                  </h2>
                  <p className="md-typescale-body-small leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                    {locale === "id" ? tech.descriptionId : tech.descriptionEn}
                  </p>
                </div>
              </div>
              <div className="flex justify-start pt-1">
                <M3Button
                  variant="tonal"
                  href={localePath(locale, `/learn/${tech.slug}`)}
                  leadingIcon="arrow_forward"
                >
                  {dictionary.home.browseLessons}
                </M3Button>
              </div>
            </M3Card>
          </ScrollReveal>
        );
      })}
    </div>
  );
}

async function CatalogLessonsSection({
  locale,
  dictionary,
}: {
  locale: Locale;
  dictionary: Dictionary;
}) {
  const publishedLessons = await getCachedPublishedLessonSummaries(locale);

  const catalogItems: CatalogLessonItem[] = publishedLessons.map((item) => ({
    id: item.translation.id,
    slug: item.lesson.slug,
    title: item.translation.title,
    summary: item.translation.summary,
    difficulty: item.lesson.difficulty,
    estimatedMinutes: item.lesson.estimatedMinutes,
    technologySlug: item.technology.slug,
    technologyName: item.technology.name,
    categoryName: locale === "id" ? item.category.nameId : item.category.nameEn,
  }));

  return (
    <CatalogFilterClient
      locale={locale}
      dictionary={dictionary}
      lessons={catalogItems}
    />
  );
}

export default async function TechnologyCatalogPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
      <ScrollReveal delay={100}>
        <header className="space-y-2">
          <h1 className="md-typescale-headline-medium">
            {dictionary.catalog.title}
          </h1>
          <p className="md-typescale-body-large text-[var(--md-sys-color-on-surface-variant)]">
            {dictionary.catalog.subtitle}
          </p>
        </header>
      </ScrollReveal>

      <Suspense fallback={<CompactTechCardsSkeleton count={3} />}>
        <CatalogTechnologiesSection locale={locale} dictionary={dictionary} />
      </Suspense>

      <M3Divider />

      <Suspense fallback={<LessonGridSkeleton count={6} columns={2} />}>
        <CatalogLessonsSection locale={locale} dictionary={dictionary} />
      </Suspense>
    </div>
  );
}
