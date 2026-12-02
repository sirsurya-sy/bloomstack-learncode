import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { M3Button, M3Card, M3Icon } from "@/components/m3";
import { getCachedPublishedPaths } from "@/lib/content/published-cache";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import { buildLocaleMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; pathSlug: string }>;
}): Promise<Metadata> {
  const { locale, pathSlug } = await params;
  if (!isSupportedLocale(locale)) return {};
  const dictionary = getDictionary(locale);
  const paths = await getCachedPublishedPaths(locale);
  const found = paths.find((item) => item.path.slug === pathSlug);
  if (!found) return {};

  return buildLocaleMetadata({
    locale,
    path: `/paths/${found.path.slug}`,
    title: `${found.path.title} — ${dictionary.brand.name}`,
    description: found.path.description,
  });
}

export default async function LearningPathDetailPage({
  params,
}: {
  params: Promise<{ locale: string; pathSlug: string }>;
}) {
  const { locale, pathSlug } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const paths = await getCachedPublishedPaths(locale);
  const found = paths.find((item) => item.path.slug === pathSlug);
  if (!found) {
    notFound();
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8">
      <nav
        aria-label={dictionary.lesson.breadcrumbsLabel}
        className="flex items-center gap-1.5 text-sm text-[var(--md-sys-color-on-surface-variant)]"
      >
        <Link href={localePath(locale, "/")} className="hover:underline">
          {dictionary.nav.home}
        </Link>
        <M3Icon name="chevron_right" className="text-base" />
        <Link href={localePath(locale, "/paths")} className="hover:underline">
          {dictionary.paths.title}
        </Link>
        <M3Icon name="chevron_right" className="text-base" />
        <span className="font-medium text-[var(--md-sys-color-on-surface)]">
          {found.path.title}
        </span>
      </nav>

      <header className="space-y-2">
        <span className="inline-flex items-center gap-2 rounded-full bg-[var(--md-sys-color-tertiary-container)] px-3 py-1 text-xs font-medium text-[var(--md-sys-color-on-tertiary-container)]">
          <M3Icon name="schedule" className="text-base" />
          <span>
            {found.steps.length} {dictionary.home.stepsCount} ·{" "}
            {found.path.estimatedMinutes} {dictionary.home.minutesUnit}
          </span>
        </span>
        <h1 className="md-typescale-headline-medium">{found.path.title}</h1>
        <p className="md-typescale-body-large text-[var(--md-sys-color-on-surface-variant)]">
          {found.path.description}
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="md-typescale-title-large">
          {dictionary.paths.stepsTitle}
        </h2>
        <ol className="space-y-3">
          {found.steps.map((step, index) => (
            <li key={step.translation.id}>
              <M3Card
                variant="outlined"
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-sm font-semibold text-[var(--md-sys-color-on-primary)]">
                    {index + 1}
                  </span>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                      <span className="font-medium text-[var(--md-sys-color-primary)]">
                        {step.technology.name}
                      </span>
                      <span>·</span>
                      <span>{dictionary.difficulty[step.lesson.difficulty]}</span>
                      <span>·</span>
                      <span>
                        {step.lesson.estimatedMinutes}{" "}
                        {dictionary.home.minutesUnit}
                      </span>
                    </div>
                    <h3 className="md-typescale-title-medium font-semibold">
                      {step.translation.title}
                    </h3>
                    <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
                      {step.translation.summary}
                    </p>
                  </div>
                </div>
                <M3Button
                  variant="tonal"
                  href={localePath(
                    locale,
                    `/learn/${step.technology.slug}/${step.lesson.slug}`,
                  )}
                  leadingIcon="menu_book"
                >
                  {dictionary.catalog.readLesson}
                </M3Button>
              </M3Card>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
