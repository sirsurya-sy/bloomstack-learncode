import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { M3Button, M3Card, M3Icon } from "@/components/m3";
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

  const indices = Array.from({ length: paths.length }, (_, i) => i);

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      {indices.map((index) => {
        const item = paths[index];
        return (
          <ScrollReveal
            key={item.path.id}
            delay={100 + index * 120}
            variant="blur"
            scrollDriven
            staggerIndex={index % 2}
            className="h-full"
          >
            <M3Card
              variant="elevated"
              className="card-hover-lift flex h-full flex-col justify-between gap-5 border border-[var(--md-sys-color-outline-variant)]/70 p-6"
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
              </div>
              <div className="pt-1">
                <M3Button
                  variant="tonal"
                  href={localePath(locale, `/paths/${item.path.slug}`)}
                  leadingIcon="play_arrow"
                >
                  {dictionary.paths.startPath}
                </M3Button>
              </div>
            </M3Card>
          </ScrollReveal>
        );
      })}
    </div>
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
