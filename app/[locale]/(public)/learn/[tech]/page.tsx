import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import {
  CatalogFilterClient,
  type CatalogLessonItem,
} from "@/components/learning/CatalogFilterClient";
import { M3Button, M3Icon } from "@/components/m3";
import { ScrollReveal } from "@/components/transitions/ScrollReveal";
import { LessonGridSkeleton } from "@/components/ui/Skeleton";
import {
  getCachedPublishedLessonSummaries,
  getCachedPublishedTechnologies,
} from "@/lib/content/published-cache";
import { getServerEnv } from "@/lib/env";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale, type Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import { buildBreadcrumbJsonLd, buildLocaleMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; tech: string }>;
}): Promise<Metadata> {
  const { locale, tech } = await params;
  if (!isSupportedLocale(locale)) return {};
  const dictionary = getDictionary(locale);
  const technologies = await getCachedPublishedTechnologies();
  const active = technologies.find((item) => item.slug === tech);
  if (!active) return {};

  const description =
    locale === "id" ? active.descriptionId : active.descriptionEn;

  return buildLocaleMetadata({
    locale,
    path: `/learn/${active.slug}`,
    title: `${active.name} — ${dictionary.brand.name}`,
    description,
  });
}

async function TechnologyLessonsSection({
  locale,
  tech,
  dictionary,
}: {
  locale: Locale;
  tech: string;
  dictionary: Dictionary;
}) {
  const publishedLessons = await getCachedPublishedLessonSummaries(locale, tech);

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

export default async function TechnologyDetailPage({
  params,
}: {
  params: Promise<{ locale: string; tech: string }>;
}) {
  const { locale, tech } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const technologies = await getCachedPublishedTechnologies();

  const technology = technologies.find((item) => item.slug === tech);
  if (!technology) {
    notFound();
  }

  const baseUrl = getServerEnv().NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: dictionary.nav.home, url: `${baseUrl}${localePath(locale, "/")}` },
    {
      name: dictionary.nav.learn,
      url: `${baseUrl}${localePath(locale, "/learn")}`,
    },
    {
      name: technology.name,
      url: `${baseUrl}${localePath(locale, `/learn/${technology.slug}`)}`,
    },
  ]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <ScrollReveal delay={100}>
        <nav
          aria-label={dictionary.lesson.breadcrumbsLabel}
          className="flex flex-wrap items-center gap-1.5 text-sm text-[var(--md-sys-color-on-surface-variant)]"
        >
          <Link href={localePath(locale, "/")} className="hover:underline">
            {dictionary.nav.home}
          </Link>
          <M3Icon name="chevron_right" className="text-base" />
          <Link href={localePath(locale, "/learn")} className="hover:underline">
            {dictionary.nav.learn}
          </Link>
          <M3Icon name="chevron_right" className="text-base" />
          <span className="font-medium text-[var(--md-sys-color-on-surface)]">
            {technology.name}
          </span>
        </nav>
      </ScrollReveal>

      <ScrollReveal delay={160}>
        <header className="flex flex-col justify-between gap-6 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] p-6 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <h1 className="md-typescale-headline-medium">{technology.name}</h1>
            <p className="md-typescale-body-large max-w-[60ch] text-[var(--md-sys-color-on-surface-variant)]">
              {locale === "id" ? technology.descriptionId : technology.descriptionEn}
            </p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={technology.iconAsset}
            alt=""
            width={96}
            height={96}
            className="h-24 w-24 shrink-0 rounded-xl object-contain"
          />
        </header>
      </ScrollReveal>

      <Suspense fallback={<LessonGridSkeleton count={4} columns={2} />}>
        <TechnologyLessonsSection
          locale={locale}
          tech={tech}
          dictionary={dictionary}
        />
      </Suspense>

      <ScrollReveal delay={220}>
        <div>
          <M3Button
            variant="text"
            href={localePath(locale, "/learn")}
            leadingIcon="arrow_back"
          >
            {dictionary.catalog.allTechnologies}
          </M3Button>
        </div>
      </ScrollReveal>
    </div>
  );
}
