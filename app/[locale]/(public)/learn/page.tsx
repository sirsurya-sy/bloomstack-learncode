import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import {
  CatalogFilterClient,
  type CatalogLessonItem,
} from "@/components/learning/CatalogFilterClient";
import { LearnerTrackProgressBanner } from "@/components/learning/LearnerTrackProgressBar";
import { M3Divider, M3Icon } from "@/components/m3";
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
  const [technologies, allLessons] = await Promise.all([
    getCachedPublishedTechnologies(),
    getCachedPublishedLessonSummaries(locale),
  ]);

  const lessonIdsByTech = new Map<string, string[]>();
  for (const item of allLessons) {
    const list = lessonIdsByTech.get(item.technology.slug) ?? [];
    list.push(item.lesson.id);
    lessonIdsByTech.set(item.technology.slug, list);
  }

  return (
    <ScrollReveal delay={80} variant="blur">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {technologies.map((tech) => (
          <div
            key={tech.id}
            className="card-hover-lift flex h-full flex-col justify-between gap-4 rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-5"
          >
            <div className="space-y-3">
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
              <LearnerTrackProgressBanner
                compact
                lessonIds={lessonIdsByTech.get(tech.slug) ?? []}
                ofLabel={dictionary.dashboard.lessonsOfTotal}
                completedLabel={dictionary.dashboard.stepStatusDone}
              />
            </div>
            <div className="flex justify-start pt-1">
              <Link
                href={localePath(locale, `/learn/${tech.slug}`)}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--md-sys-color-secondary-container)] px-4 text-sm font-medium text-[var(--md-sys-color-on-secondary-container)] no-underline transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)]"
              >
                <M3Icon name="arrow_forward" className="text-[18px]" />
                <span>{dictionary.home.browseLessons}</span>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </ScrollReveal>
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
    lessonId: item.lesson.id,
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
