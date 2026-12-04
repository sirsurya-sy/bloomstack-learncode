import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LearnerTrackProgressBanner } from "@/components/learning/LearnerTrackProgressBar";
import { M3Card, M3Icon } from "@/components/m3";
import { ScrollReveal } from "@/components/transitions/ScrollReveal";
import { PathCardsSkeleton } from "@/components/ui/Skeleton";
import { getCachedPublishedPaths } from "@/lib/content/published-cache";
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
    path: "/paths",
    title: `${dictionary.paths.title} — ${dictionary.brand.name}`,
    description: dictionary.paths.subtitle,
  });
}

async function PathsGridSection({
  locale,
  dictionary,
}: {
  locale: Locale;
  dictionary: Dictionary;
}) {
  const paths = await getCachedPublishedPaths(locale);

  if (paths.length === 0) {
    return (
      <M3Card variant="outlined" className="p-6">
        <h2 className="md-typescale-title-medium">
          {dictionary.paths.emptyTitle}
        </h2>
        <p className="md-typescale-body-medium mt-1 text-[var(--md-sys-color-on-surface-variant)]">
          {dictionary.paths.emptyDescription}
        </p>
      </M3Card>
    );
  }

  return (
    <ScrollReveal delay={80} variant="blur">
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
              <h2 className="md-typescale-title-large font-semibold">
                {item.path.title}
              </h2>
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
            <div className="pt-1">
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

export default async function LearningPathsIndexPage({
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
            {dictionary.paths.title}
          </h1>
          <p className="md-typescale-body-large text-[var(--md-sys-color-on-surface-variant)]">
            {dictionary.paths.subtitle}
          </p>
        </header>
      </ScrollReveal>

      <Suspense fallback={<PathCardsSkeleton count={4} />}>
        <PathsGridSection locale={locale} dictionary={dictionary} />
      </Suspense>
    </div>
  );
}
