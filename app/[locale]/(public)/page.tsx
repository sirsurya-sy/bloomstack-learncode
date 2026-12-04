import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { HomeSearchBox } from "@/components/learning/HomeSearchBox";
import {
  LearnerTrackProgressBanner,
  LessonStepStatusPill,
} from "@/components/learning/LearnerTrackProgressBar";
import { M3Button, M3Card, M3Divider, M3Icon } from "@/components/m3";
import { BlurReveal } from "@/components/transitions/BlurReveal";
import { BlurText } from "@/components/transitions/BlurText";
import { ScrollReveal } from "@/components/transitions/ScrollReveal";
import {
  LessonGridSkeleton,
  PathCardsSkeleton,
  TechCardsSkeleton,
} from "@/components/ui/Skeleton";
import type { PublishedLessonSummary } from "@/db/repositories/content-repository";
import {
  getCachedPublishedLessonSummaries,
  getCachedPublishedPaths,
  getCachedPublishedTechnologies,
} from "@/lib/content/published-cache";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale, type Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import { buildLocaleMetadata } from "@/lib/seo/metadata";

function selectFeaturedLessons(
  lessons: readonly PublishedLessonSummary[],
  limit = 6,
): PublishedLessonSummary[] {
  const picked: PublishedLessonSummary[] = [];
  const countsByTech = new Map<string, number>();

  for (const item of lessons) {
    if (picked.length >= limit) break;
    const count = countsByTech.get(item.technology.slug) ?? 0;
    if (count < 2) {
      picked.push(item);
      countsByTech.set(item.technology.slug, count + 1);
    }
  }

  for (const item of lessons) {
    if (picked.length >= limit) break;
    if (!picked.some((existing) => existing.translation.id === item.translation.id)) {
      picked.push(item);
    }
  }

  return picked;
}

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
    path: "/",
    title: `${dictionary.brand.name} — ${dictionary.brand.tagline}`,
    description: dictionary.home.heroSubtitle,
  });
}

async function HomeTechnologiesGrid({
  locale,
  dictionary,
}: {
  locale: Locale;
  dictionary: Dictionary;
}) {
  const technologies = await getCachedPublishedTechnologies();

  return (
    <ScrollReveal delay={60} variant="blur">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {technologies.map((tech) => {
          const description =
            locale === "id" ? tech.descriptionId : tech.descriptionEn;
          return (
            <div
              key={tech.id}
              className="card-hover-lift flex h-full flex-col justify-between overflow-hidden rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)]"
            >
              <div className="flex flex-1 flex-col">
                <div className="flex h-36 items-center justify-center border-b border-[var(--md-sys-color-outline-variant)]/50 bg-[var(--md-sys-color-surface-container-low)] p-4">
                  <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface)] p-3 shadow-xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={tech.iconAsset}
                      alt=""
                      width={72}
                      height={72}
                      className="h-18 w-18 rounded-lg object-contain"
                    />
                  </div>
                </div>
                <div className="flex-1 space-y-2 p-5">
                  <h3 className="md-typescale-title-large font-semibold">
                    {tech.name}
                  </h3>
                  <p className="md-typescale-body-medium leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                    {description}
                  </p>
                </div>
              </div>
              <div className="px-5 pb-5">
                <Link
                  href={localePath(locale, `/learn/${tech.slug}`)}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--md-sys-color-secondary-container)] px-4 text-sm font-medium text-[var(--md-sys-color-on-secondary-container)] no-underline transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)]"
                >
                  <M3Icon name="arrow_forward" className="text-[18px]" />
                  <span>{dictionary.home.browseLessons}</span>
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </ScrollReveal>
  );
}

async function HomePathsGrid({
  locale,
  dictionary,
}: {
  locale: Locale;
  dictionary: Dictionary;
}) {
  const paths = await getCachedPublishedPaths(locale);

  return (
    <ScrollReveal delay={60} variant="blur">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {paths.map((item) => (
          <div
            key={item.path.id}
            className="card-hover-lift flex h-full flex-col justify-between gap-5 rounded-[24px] border border-[var(--md-sys-color-outline-variant)]/70 bg-[var(--md-sys-color-surface-container-low)] p-6 shadow-xs"
          >
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-[var(--md-sys-color-secondary-container)] px-3 py-1 text-xs font-medium text-[var(--md-sys-color-on-secondary-container)]">
                <M3Icon name="route" className="text-base" />
                <span>
                  {item.steps.length} {dictionary.home.stepsCount} ·{" "}
                  {item.path.estimatedMinutes} {dictionary.home.minutesUnit}
                </span>
              </div>
              <h3 className="md-typescale-title-large font-semibold">
                {item.path.title}
              </h3>
              <p className="md-typescale-body-medium leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                {item.path.description}
              </p>
              <LearnerTrackProgressBanner
                compact
                lessonIds={item.steps.map((step) => step.lesson.id)}
                ofLabel={dictionary.dashboard.lessonsOfTotal}
                completedLabel={dictionary.dashboard.stepStatusDone}
              />
            </div>
            <div>
              <Link
                href={localePath(locale, `/paths/${item.path.slug}`)}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--md-sys-color-secondary-container)] px-4 text-sm font-medium text-[var(--md-sys-color-on-secondary-container)] no-underline transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)]"
              >
                <M3Icon name="play_arrow" className="text-[18px]" />
                <span>{dictionary.paths.startPath}</span>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </ScrollReveal>
  );
}

async function HomeFeaturedLessonsGrid({
  locale,
  dictionary,
}: {
  locale: Locale;
  dictionary: Dictionary;
}) {
  const lessons = await getCachedPublishedLessonSummaries(locale);
  const featuredLessons = selectFeaturedLessons(lessons, 6);

  return (
    <ScrollReveal delay={60} variant="blur">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {featuredLessons.map((item) => (
          <article
            key={item.translation.id}
            className="card-hover-lift flex h-full flex-col justify-between gap-4 rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-5"
          >
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-block rounded-full bg-[var(--md-sys-color-secondary-container)] px-3 py-0.5 text-xs font-medium text-[var(--md-sys-color-on-secondary-container)]">
                  {item.technology.name}
                </span>
                <LessonStepStatusPill
                  lessonId={item.lesson.id}
                  completedLabel={dictionary.dashboard.stepStatusDone}
                  inProgressLabel={dictionary.dashboard.stepStatusActive}
                />
              </div>
              <h3 className="md-typescale-title-medium font-semibold">
                {item.translation.title}
              </h3>
              <p className="md-typescale-body-medium leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                {item.translation.summary}
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 pt-2">
              <span className="md-typescale-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                {dictionary.difficulty[item.lesson.difficulty]} ·{" "}
                {item.lesson.estimatedMinutes} {dictionary.home.minutesUnit}
              </span>
              <Link
                href={localePath(
                  locale,
                  `/learn/${item.technology.slug}/${item.lesson.slug}`,
                )}
                className="inline-flex h-9 items-center rounded-full px-3 text-sm font-medium text-[var(--md-sys-color-primary)] no-underline transition-colors hover:bg-[var(--md-sys-color-primary)]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)]"
              >
                {dictionary.catalog.readLesson}
              </Link>
            </div>
          </article>
        ))}
      </div>
    </ScrollReveal>
  );
}

export default async function PublicHomePage({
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
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-12">
      <ScrollReveal delay={0}>
        <section className="grid grid-cols-1 items-center gap-8 rounded-[24px] border border-[var(--md-sys-color-outline-variant)]/70 bg-[var(--md-sys-color-surface-container-low)] p-6 sm:p-8 lg:grid-cols-12 lg:p-10">
          <div className="flex flex-col gap-5 lg:col-span-7">
            <h1 className="md-typescale-display-small text-balance font-medium tracking-tight text-[var(--md-sys-color-on-surface)] sm:text-[2.25rem] sm:leading-[1.16]">
              {dictionary.home.heroTitle}
            </h1>

            <p className="md-typescale-body-large max-w-[56ch] leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
              {dictionary.home.heroSubtitle}
            </p>

            <div className="pt-1">
              <HomeSearchBox
                locale={locale}
                label={dictionary.search.inputLabel}
                placeholder={dictionary.home.searchPlaceholder}
                submitLabel={dictionary.home.searchCta}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <M3Button
                variant="tonal"
                href={localePath(locale, "/learn")}
                leadingIcon="menu_book"
              >
                {dictionary.home.exploreTracks}
              </M3Button>
              <M3Button
                variant="outlined"
                href={localePath(locale, "/paths")}
                leadingIcon="route"
              >
                {dictionary.home.viewPaths}
              </M3Button>
            </div>
          </div>

          <M3Card
            variant="outlined"
            className="hidden flex-col justify-between gap-4 border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-5 lg:col-span-5 lg:flex"
          >
            <div className="flex items-center justify-between gap-3 text-xs font-medium text-[var(--md-sys-color-primary)]">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <M3Icon name="code" className="text-base" />
                <span>{dictionary.nav.playground}</span>
              </span>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-[var(--md-sys-color-secondary-container)] px-3 py-1 text-[var(--md-sys-color-on-secondary-container)]">
                HTML · CSS · JS
              </span>
            </div>

            <pre className="overflow-x-auto rounded-xl bg-[var(--md-sys-color-surface-container-low)] p-4 text-xs leading-relaxed text-[var(--md-sys-color-on-surface)]">
              <code>{`<main class="card">\n  <h2>BloomStack</h2>\n  <button id="run">Count: 1</button>\n</main>`}</code>
            </pre>

            <div className="flex items-center justify-end">
              <M3Button
                variant="outlined"
                href={localePath(locale, "/playground")}
                leadingIcon="play_arrow"
              >
                {dictionary.lesson.openInPlayground}
              </M3Button>
            </div>
          </M3Card>
        </section>
      </ScrollReveal>

      <M3Divider />

      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <BlurText
              as="h2"
              text={dictionary.home.technologiesTitle}
              className="md-typescale-headline-medium font-medium"
            />
            <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
              {dictionary.home.technologiesSubtitle}
            </p>
          </div>
          <M3Button
            variant="text"
            href={localePath(locale, "/learn")}
            leadingIcon="menu_book"
          >
            {dictionary.home.exploreTracks}
          </M3Button>
        </div>

        <Suspense fallback={<TechCardsSkeleton count={3} />}>
          <HomeTechnologiesGrid locale={locale} dictionary={dictionary} />
        </Suspense>
      </section>

      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <BlurReveal id="blur-reveal" className="space-y-1">
            <h2 className="md-typescale-headline-medium font-medium">
              {dictionary.home.featuredPathsTitle}
            </h2>
            <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
              {dictionary.home.featuredPathsSubtitle}
            </p>
          </BlurReveal>
          <M3Button
            variant="text"
            href={localePath(locale, "/paths")}
            leadingIcon="route"
          >
            {dictionary.home.viewPaths}
          </M3Button>
        </div>

        <Suspense fallback={<PathCardsSkeleton count={4} />}>
          <HomePathsGrid locale={locale} dictionary={dictionary} />
        </Suspense>
      </section>

      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <BlurText
              as="h2"
              text={dictionary.home.recentLessonsTitle}
              className="md-typescale-headline-medium font-medium"
            />
            <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
              {dictionary.home.recentLessonsSubtitle}
            </p>
          </div>
          <M3Button
            variant="text"
            href={localePath(locale, "/learn")}
            leadingIcon="arrow_forward"
          >
            {dictionary.home.browseLessons}
          </M3Button>
        </div>

        <Suspense fallback={<LessonGridSkeleton count={6} columns={3} />}>
          <HomeFeaturedLessonsGrid locale={locale} dictionary={dictionary} />
        </Suspense>
      </section>
    </div>
  );
}
