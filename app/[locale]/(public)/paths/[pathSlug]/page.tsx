import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  LearnerTrackProgressBanner,
  LessonStepStatusPill,
} from "@/components/learning/LearnerTrackProgressBar";
import { M3Icon } from "@/components/m3";
import { ScrollReveal } from "@/components/transitions/ScrollReveal";
import { getCachedPublishedPaths } from "@/lib/content/published-cache";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import { buildLocaleMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;
export const dynamicParams = true;

export function generateStaticParams() {
  return [];
}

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

  const stepIndices = Array.from({ length: found.steps.length }, (_, i) => i);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-8">
      <nav
        aria-label={dictionary.lesson.breadcrumbsLabel}
        className="flex flex-wrap items-center gap-1.5 text-sm text-[var(--md-sys-color-on-surface-variant)]"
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

      <ScrollReveal delay={160}>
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
          <LearnerTrackProgressBanner
            lessonIds={found.steps.map((step) => step.lesson.id)}
            ofLabel={dictionary.dashboard.lessonsOfTotal}
            completedLabel={dictionary.dashboard.stepStatusDone}
          />
        </header>
      </ScrollReveal>

      <section className="space-y-4">
        <ScrollReveal delay={140}>
          <h2 className="md-typescale-title-large">
            {dictionary.paths.stepsTitle}
          </h2>
        </ScrollReveal>
        <ScrollReveal delay={160} variant="blur">
          <ol className="space-y-3">
            {stepIndices.map((index) => {
              const step = found.steps[index];
              return (
                <li key={step.translation.id}>
                  <div className="card-hover-lift flex flex-col justify-between gap-4 rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-5 sm:flex-row sm:items-center">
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
                          <LessonStepStatusPill
                            lessonId={step.lesson.id}
                            completedLabel={dictionary.dashboard.stepStatusDone}
                            inProgressLabel={dictionary.dashboard.stepStatusActive}
                          />
                        </div>
                        <h3 className="md-typescale-title-medium font-semibold">
                          {step.translation.title}
                        </h3>
                        <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
                          {step.translation.summary}
                        </p>
                      </div>
                    </div>
                    <Link
                      href={localePath(
                        locale,
                        `/learn/${step.technology.slug}/${step.lesson.slug}`,
                      )}
                      className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[var(--md-sys-color-secondary-container)] px-4 text-sm font-medium text-[var(--md-sys-color-on-secondary-container)] no-underline transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)]"
                    >
                      <M3Icon name="menu_book" className="text-[18px]" />
                      <span>{dictionary.catalog.readLesson}</span>
                    </Link>
                  </div>
                </li>
              );
            })}
          </ol>
        </ScrollReveal>
      </section>
    </div>
  );
}
