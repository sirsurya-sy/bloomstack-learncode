import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  LessonCurriculumSidebar,
  type CurriculumLinkItem,
} from "@/components/learning/LessonCurriculumSidebar";
import { LessonProgressControls } from "@/components/learning/LessonProgressControls";
import { LessonQuizSection } from "@/components/learning/LessonQuizSection";
import { LessonReadingProgressBar } from "@/components/learning/LessonReadingProgressBar";
import { MissingTranslationNotice } from "@/components/learning/MissingTranslationNotice";
import { M3Card, M3Divider, M3Icon } from "@/components/m3";
import { InlinePlayground } from "@/components/playground/InlinePlayground";
import {
  LessonMotionBlock,
  StaggeredContent,
} from "@/components/transitions/StaggeredContent";
import { ValidatedMdxContent } from "@/lib/content/mdx-renderer";
import { extractMdxToc } from "@/lib/content/mdx-validator";
import {
  getCachedPublishedLessonBySlug,
  getCachedPublishedLessonSummaries,
} from "@/lib/content/published-cache";
import { getServerEnv } from "@/lib/env";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import { getLessonQuiz } from "@/lib/learning/lesson-quizzes";
import {
  buildBreadcrumbJsonLd,
  buildLocaleMetadata,
  buildTechArticleJsonLd,
} from "@/lib/seo/metadata";

export const revalidate = 300;
export const dynamicParams = true;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; tech: string; lessonSlug: string }>;
}): Promise<Metadata> {
  const { locale, tech, lessonSlug } = await params;
  if (!isSupportedLocale(locale)) return {};

  const dictionary = getDictionary(locale);
  const detail = await getCachedPublishedLessonBySlug(lessonSlug, locale);
  if (!detail.lesson || detail.technology?.slug !== tech) return {};

  if (!detail.translation) {
    return buildLocaleMetadata({
      locale,
      path: `/learn/${tech}/${lessonSlug}`,
      title: `${dictionary.lesson.missingTranslationTitle} — ${dictionary.brand.name}`,
      description: dictionary.lesson.missingTranslationBody,
    });
  }

  return buildLocaleMetadata({
    locale,
    path: `/learn/${tech}/${lessonSlug}`,
    title: `${detail.translation.title} — ${detail.technology.name} | ${dictionary.brand.name}`,
    description: detail.translation.summary,
    type: "article",
  });
}

export default async function LessonReaderPage({
  params,
}: {
  params: Promise<{ locale: string; tech: string; lessonSlug: string }>;
}) {
  const { locale, tech, lessonSlug } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);

  const [detail, allLocaleLessons, techLessons] = await Promise.all([
    getCachedPublishedLessonBySlug(lessonSlug, locale),
    getCachedPublishedLessonSummaries(locale),
    getCachedPublishedLessonSummaries(locale, tech),
  ]);

  if (
    !detail.lesson ||
    !detail.technology ||
    detail.technology.slug !== tech ||
    detail.availableLocales.length === 0
  ) {
    notFound();
  }

  if (!detail.translation) {
    return (
      <MissingTranslationNotice
        locale={locale}
        dictionary={dictionary}
        availableLocales={detail.availableLocales}
        techSlug={tech}
        lessonSlug={lessonSlug}
      />
    );
  }

  const { lesson, translation, technology, category, codeExamples } = detail;
  const categoryName =
    category && (locale === "id" ? category.nameId : category.nameEn);

  const tocHeadings = extractMdxToc(translation.mdxBody);

  const curriculumItems: CurriculumLinkItem[] = techLessons.map((item) => ({
    lessonId: item.lesson.id,
    slug: item.lesson.slug,
    title: item.translation.title,
    href: localePath(locale, `/learn/${tech}/${item.lesson.slug}`),
    active: item.lesson.slug === lesson.slug,
  }));

  const currentIndex = allLocaleLessons.findIndex(
    (item) => item.lesson.slug === lesson.slug,
  );
  const previousItem =
    currentIndex > 0 ? allLocaleLessons[currentIndex - 1] : null;
  const nextItem =
    currentIndex >= 0 && currentIndex < allLocaleLessons.length - 1
      ? allLocaleLessons[currentIndex + 1]
      : null;

  const publishedBySlug = new Map(
    allLocaleLessons.map((item) => [item.lesson.slug, item]),
  );
  const prerequisites = lesson.prerequisites
    .map((slug) => publishedBySlug.get(slug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const related = lesson.relatedSlugs
    .map((slug) => publishedBySlug.get(slug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const quiz = getLessonQuiz(lesson.id, locale);

  const baseUrl = getServerEnv().NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  const canonicalUrl = `${baseUrl}${localePath(locale, `/learn/${tech}/${lesson.slug}`)}`;
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: dictionary.nav.home, url: `${baseUrl}${localePath(locale, "/")}` },
    {
      name: dictionary.nav.learn,
      url: `${baseUrl}${localePath(locale, "/learn")}`,
    },
    {
      name: technology.name,
      url: `${baseUrl}${localePath(locale, `/learn/${tech}`)}`,
    },
    { name: translation.title, url: canonicalUrl },
  ]);
  const articleJsonLd = buildTechArticleJsonLd({
    title: translation.title,
    description: translation.summary,
    url: canonicalUrl,
    locale,
    publishedAt: translation.publishedAt,
    updatedAt: translation.updatedAt,
  });

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />

      <LessonMotionBlock variant="fadeUp" delay={0.1} duration={0.5}>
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
          <Link
            href={localePath(locale, `/learn/${tech}`)}
            className="hover:underline"
          >
            {technology.name}
          </Link>
          {categoryName ? (
            <>
              <M3Icon name="chevron_right" className="text-base" />
              <span>{categoryName}</span>
            </>
          ) : null}
          <M3Icon name="chevron_right" className="text-base" />
          <span className="font-medium text-[var(--md-sys-color-on-surface)]">
            {translation.title}
          </span>
        </nav>
      </LessonMotionBlock>

      <div className="flex flex-col items-start gap-6 xl:flex-row">
        <LessonCurriculumSidebar
          title={`${technology.name} · ${dictionary.lesson.curriculumTitle}`}
          openLabel={dictionary.lesson.openCurriculum}
          closeLabel={dictionary.lesson.closeCurriculum}
          items={curriculumItems}
        />

        <article id="lesson-article" className="w-full min-w-0 flex-1 space-y-6">
          <LessonReadingProgressBar
            targetId="lesson-article"
            lessonId={lesson.id}
            hasQuiz={Boolean(quiz)}
            title={translation.title}
            label={dictionary.loading.readingProgressLabel}
          />
          <header className="space-y-3">
            <LessonMotionBlock delay={0.16} duration={0.5} variant="fadeUp">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                <span className="rounded-full bg-[var(--md-sys-color-secondary-container)] px-3 py-1 text-[var(--md-sys-color-on-secondary-container)]">
                  {dictionary.lesson.difficultyLabel}:{" "}
                  {dictionary.difficulty[lesson.difficulty]}
                </span>
                <span className="rounded-full bg-[var(--md-sys-color-tertiary-container)] px-3 py-1 text-[var(--md-sys-color-on-tertiary-container)]">
                  {dictionary.lesson.estimatedTimeLabel}:{" "}
                  {lesson.estimatedMinutes} {dictionary.home.minutesUnit}
                </span>
              </div>
            </LessonMotionBlock>

            <LessonMotionBlock delay={0.22} duration={0.5} variant="fadeUp">
              <h1 className="md-typescale-headline-medium text-[var(--md-sys-color-on-surface)]">
                {translation.title}
              </h1>
            </LessonMotionBlock>

            <LessonMotionBlock delay={0.28} duration={0.5} variant="fadeUp">
              <p className="md-typescale-body-large max-w-[68ch] text-[var(--md-sys-color-on-surface-variant)]">
                {translation.summary}
              </p>
            </LessonMotionBlock>
          </header>

          <LessonProgressControls
            lessonId={lesson.id}
            locale={locale}
            hasQuiz={Boolean(quiz)}
            loginHref={`${localePath(locale, "/login")}?next=${encodeURIComponent(localePath(locale, `/learn/${tech}/${lesson.slug}`))}`}
            dashboardHref={localePath(locale, "/dashboard")}
            labels={dictionary.lesson}
            dashboardLabel={dictionary.dashboard.navLabel}
            dismissLabel={dictionary.common.dismiss}
          />

          {prerequisites.length > 0 ? (
            <M3Card variant="outlined" className="p-4">
              <h2 className="md-typescale-title-small font-semibold">
                {dictionary.lesson.prerequisitesTitle}
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {prerequisites.map((prereq) => (
                  <Link
                    key={prereq.lesson.slug}
                    href={localePath(
                      locale,
                      `/learn/${prereq.technology.slug}/${prereq.lesson.slug}`,
                    )}
                    className="inline-flex min-h-[40px] max-w-full items-center gap-2 rounded-full border border-[var(--md-sys-color-outline)] px-4 py-2 text-sm font-medium leading-snug text-[var(--md-sys-color-primary)] transition-colors hover:bg-[var(--md-sys-color-surface-container-low)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)]"
                  >
                    <M3Icon name="check" className="shrink-0 text-base" />
                    <span className="min-w-0 break-words">
                      {prereq.translation.title}
                    </span>
                  </Link>
                ))}
              </div>
            </M3Card>
          ) : null}

          <ValidatedMdxContent
            source={translation.mdxBody}
            ctx={{ locale, dictionary }}
          />

          {codeExamples.length > 0 ? (
            <section className="space-y-3">
              <h2 className="md-typescale-title-large font-semibold">
                {dictionary.lesson.codeExamplesTitle}
              </h2>
              <StaggeredContent
                variant="fadeUp"
                delayPerItem={0.1}
                baseDelay={0.28}
                duration={0.5}
                className="space-y-3"
              >
                {codeExamples.map((example) => (
                  <InlinePlayground
                    key={example.id}
                    locale={locale}
                    dictionary={dictionary}
                    title={example.title}
                    slug={lesson.slug}
                    lessonId={lesson.id}
                    initialHtml={example.html}
                    initialCss={example.css}
                    initialJs={example.js}
                  />
                ))}
              </StaggeredContent>
            </section>
          ) : null}

          <M3Card variant="outlined" className="p-5">
            <div className="flex items-center gap-2 text-[var(--md-sys-color-primary)]">
              <M3Icon name="task_alt" />
              <h2 className="md-typescale-title-medium font-semibold">
                {dictionary.lesson.expectedOutputTitle}
              </h2>
            </div>
            <p className="md-typescale-body-medium mt-2 text-[var(--md-sys-color-on-surface-variant)]">
              {translation.expectedOutput}
            </p>
          </M3Card>

          {quiz ? (
            <LessonQuizSection
              quiz={quiz}
              lessonId={lesson.id}
              locale={locale}
              loginHref={`${localePath(locale, "/login")}?next=${encodeURIComponent(localePath(locale, `/learn/${tech}/${lesson.slug}`))}`}
              labels={dictionary.lessonQuiz}
              dismissLabel={dictionary.common.dismiss}
            />
          ) : null}

          {related.length > 0 ? (
            <section className="space-y-2">
              <h2 className="md-typescale-title-medium font-semibold">
                {dictionary.lesson.relatedTopicsTitle}
              </h2>
              <div className="flex flex-wrap gap-2">
                {related.map((rel) => (
                  <Link
                    key={rel.lesson.slug}
                    href={localePath(
                      locale,
                      `/learn/${rel.technology.slug}/${rel.lesson.slug}`,
                    )}
                    className="inline-flex min-h-[40px] max-w-full items-center gap-2 rounded-full bg-[var(--md-sys-color-secondary-container)] px-4 py-2 text-sm font-medium leading-snug text-[var(--md-sys-color-on-secondary-container)] transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)]"
                  >
                    <M3Icon name="link" className="shrink-0 text-base" />
                    <span className="min-w-0 break-words">
                      {rel.translation.title}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          <M3Divider />

          <LessonMotionBlock
            variant="fadeUp"
            duration={0.5}
            delay={0.4 + Math.max(codeExamples.length - 1, 0) * 0.1}
          >
            <nav
              aria-label={dictionary.lesson.breadcrumbsLabel}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              {previousItem ? (
                <Link
                  href={localePath(
                    locale,
                    `/learn/${previousItem.technology.slug}/${previousItem.lesson.slug}`,
                  )}
                  className="card-hover-lift group flex min-w-0 flex-col justify-between gap-2 rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-4 transition-colors hover:bg-[var(--md-sys-color-surface-container-low)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)]"
                >
                  <span className="md-typescale-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                    {dictionary.lesson.previousLesson}
                  </span>
                  <span className="flex min-w-0 items-start gap-2.5 text-sm font-medium leading-snug text-[var(--md-sys-color-primary)]">
                    <M3Icon
                      name="arrow_back"
                      className="mt-0.5 shrink-0 text-[18px]"
                    />
                    <span className="min-w-0 break-words">
                      {previousItem.translation.title}
                    </span>
                  </span>
                </Link>
              ) : (
                <div className="hidden sm:block" />
              )}

              {nextItem ? (
                <Link
                  href={localePath(
                    locale,
                    `/learn/${nextItem.technology.slug}/${nextItem.lesson.slug}`,
                  )}
                  className="card-hover-lift group flex min-w-0 flex-col justify-between gap-2 rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-4 transition-colors hover:bg-[var(--md-sys-color-surface-container-low)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)] sm:items-end sm:text-right"
                >
                  <span className="md-typescale-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                    {dictionary.lesson.nextLesson}
                  </span>
                  <span className="flex min-w-0 items-start gap-2.5 text-sm font-medium leading-snug text-[var(--md-sys-color-primary)] sm:flex-row-reverse">
                    <M3Icon
                      name="arrow_forward"
                      className="mt-0.5 shrink-0 text-[18px]"
                    />
                    <span className="min-w-0 break-words">
                      {nextItem.translation.title}
                    </span>
                  </span>
                </Link>
              ) : null}
            </nav>
          </LessonMotionBlock>
        </article>

        {tocHeadings.length > 0 ? (
          <aside
            aria-label={dictionary.lesson.tocTitle}
            className="hidden w-52 shrink-0 rounded-2xl border border-[var(--md-sys-color-outline-variant)] p-4 lg:block"
          >
            <h2 className="md-typescale-title-small mb-3 font-semibold">
              {dictionary.lesson.tocTitle}
            </h2>
            <ul className="space-y-2 text-sm">
              {tocHeadings.map((h) => (
                <li key={h.id} className={h.depth === 3 ? "pl-3" : ""}>
                  <a
                    href={`#${h.id}`}
                    className="text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-primary)] hover:underline"
                  >
                    {h.text}
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
