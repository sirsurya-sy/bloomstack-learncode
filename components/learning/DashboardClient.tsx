"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  M3Button,
  M3CircularProgressRing,
  M3Icon,
  M3LinearProgress,
  M3Snackbar,
} from "@/components/m3";
import { BlurText } from "@/components/transitions/BlurText";
import { ScrollReveal } from "@/components/transitions/ScrollReveal";
import type { AuthUser } from "@/lib/auth/types";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import { hasPermission } from "@/lib/permissions/rbac";
import type {
  BookmarkedLessonItem,
  LearnerDashboardSummary,
  SavedSnippetItem,
} from "@/lib/learning/dashboard-service";

import { useLearnerSession } from "./LearnerSessionProvider";
import { LearningProgressChart } from "./LearningProgressChart";

function formatShortDate(isoTimestamp: string, locale: Locale): string {
  try {
    return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
      dateStyle: "medium",
    }).format(new Date(isoTimestamp));
  } catch {
    return isoTimestamp.slice(0, 10);
  }
}

export function DashboardClient({
  user,
  locale,
  dictionary,
  summary,
}: {
  user: AuthUser;
  locale: Locale;
  dictionary: Dictionary;
  summary: LearnerDashboardSummary;
}) {
  const router = useRouter();
  const { refreshSession, setLessonBookmarkLocal } = useLearnerSession();

  const [bookmarks, setBookmarks] = useState<BookmarkedLessonItem[]>(
    summary.bookmarkedItems,
  );
  const [snippets, setSnippets] = useState<SavedSnippetItem[]>(
    summary.savedSnippets,
  );
  const [removingLessonId, setRemovingLessonId] = useState<string | null>(null);
  const [deletingSnippetId, setDeletingSnippetId] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);

  const t = dictionary.dashboard;
  const s = dictionary.snippets;
  const quizMasteryPercent =
    summary.totalPublishedLessons > 0
      ? Math.round(
          (summary.passedQuizzesCount / summary.totalPublishedLessons) * 100,
        )
      : 0;

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      await refreshSession();
      router.push(localePath(locale, "/"));
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  async function handleRemoveBookmark(lessonId: string) {
    if (removingLessonId) return;
    setRemovingLessonId(lessonId);

    try {
      const response = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, bookmarked: false }),
      });
      if (!response.ok) {
        setSnackbarMessage(t.bookmarkRemoveError);
        return;
      }

      setBookmarks((prev) =>
        prev.filter((item) => item.summary.lesson.id !== lessonId),
      );
      setLessonBookmarkLocal(lessonId, false);
      setSnackbarMessage(t.bookmarkRemovedToast);
      router.refresh();
    } catch {
      setSnackbarMessage(t.bookmarkRemoveError);
    } finally {
      setRemovingLessonId(null);
    }
  }

  async function handleDeleteSnippet(snippetId: string) {
    if (deletingSnippetId) return;
    setDeletingSnippetId(snippetId);

    try {
      const response = await fetch(
        `/api/snippets/${encodeURIComponent(snippetId)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        setSnackbarMessage(s.deleteError);
        return;
      }

      setSnippets((prev) =>
        prev.filter((item) => item.snippet.id !== snippetId),
      );
      setSnackbarMessage(s.deletedToast);
      router.refresh();
    } catch {
      setSnackbarMessage(s.deleteError);
    } finally {
      setDeletingSnippetId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 py-2">
      {/* Header & account bar */}
      <ScrollReveal variant="blur" delay={60}>
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--md-sys-color-outline-variant)] pb-6">
          <div className="min-w-0 flex-1 space-y-2">
            <p className="md-typescale-label-large font-semibold tracking-wide text-[var(--md-sys-color-primary)] uppercase">
              {t.eyebrow}
            </p>
            <BlurText
              text={t.title}
              as="h1"
              delay={40}
              className="md-typescale-headline-medium text-[var(--md-sys-color-on-surface)]"
            />
            <p className="md-typescale-body-large max-w-[65ch] text-[var(--md-sys-color-on-surface-variant)]">
              {t.subtitle}
            </p>
            <p className="md-typescale-body-small text-[var(--md-sys-color-on-surface-variant)]">
              {t.signedInAsLabel}:{" "}
              <span className="font-semibold text-[var(--md-sys-color-on-surface)]">
                {user.displayName}
              </span>{" "}
              ({user.email})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasPermission(user.role, "content:read_drafts") ? (
              <M3Button
                variant="tonal"
                leadingIcon="admin_panel_settings"
                href={localePath(locale, "/admin")}
              >
                {dictionary.admin.navPanelLabel}
              </M3Button>
            ) : null}
            <M3Button
              variant="outlined"
              leadingIcon="logout"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
            >
              {dictionary.auth.signOut}
            </M3Button>
          </div>
        </header>
      </ScrollReveal>

      {/* Real progress metrics strip */}
      <ScrollReveal variant="blur" delay={90}>
        <section aria-label={t.overallProgressLabel} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            <div className="card-hover-lift flex flex-col justify-between gap-1 rounded-[20px] bg-[var(--md-sys-color-surface-container-highest)]/70 p-5">
              <span className="md-typescale-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                {t.completedStatLabel}
              </span>
              <p
                data-testid="dashboard-completed-count"
                className="md-typescale-headline-medium font-semibold text-[var(--md-sys-color-primary)]"
              >
                {summary.completedLessonsCount}
              </p>
              <p className="md-typescale-body-small text-[var(--md-sys-color-on-surface-variant)]">
                {t.lessonsOfTotal} {summary.totalPublishedLessons}
              </p>
            </div>

            <div className="card-hover-lift flex flex-col justify-between gap-2 rounded-[20px] bg-[var(--md-sys-color-surface-container-highest)]/70 p-5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="md-typescale-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                  {t.quizzesPassedLabel}
                </span>
                <span className="text-xs font-semibold tabular-nums text-[var(--md-sys-color-secondary)]">
                  {quizMasteryPercent}%
                </span>
              </div>
              <p
                data-testid="dashboard-quizzes-passed-count"
                className="md-typescale-headline-medium font-semibold text-[var(--md-sys-color-primary)]"
              >
                {summary.passedQuizzesCount}
              </p>
              <M3LinearProgress
                value={quizMasteryPercent}
                max={100}
                variant={quizMasteryPercent > 0 && quizMasteryPercent < 100 ? "wavy" : "standard"}
                showStopIndicator
                ariaLabel={`${t.quizMasteryLabel}: ${quizMasteryPercent}%`}
              />
            </div>

            <div className="card-hover-lift flex flex-col justify-between gap-1 rounded-[20px] bg-[var(--md-sys-color-surface-container-highest)]/70 p-5">
              <span className="md-typescale-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                {t.inProgressStatLabel}
              </span>
              <p className="md-typescale-headline-medium font-semibold text-[var(--md-sys-color-on-surface)]">
                {summary.inProgressLessonsCount}
              </p>
              <p className="md-typescale-body-small text-[var(--md-sys-color-on-surface-variant)]">
                {dictionary.lesson.inProgressBadge}
              </p>
            </div>

            <div className="card-hover-lift flex flex-col justify-between gap-1 rounded-[20px] bg-[var(--md-sys-color-surface-container-highest)]/70 p-5">
              <span className="md-typescale-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                {t.studyMinutesStatLabel}
              </span>
              <p className="md-typescale-headline-medium font-semibold text-[var(--md-sys-color-on-surface)]">
                {summary.completedMinutes} {t.minutesUnit}
              </p>
            </div>

            <div className="card-hover-lift flex items-center justify-between gap-3 rounded-[20px] bg-[var(--md-sys-color-surface-container-highest)]/70 p-5">
              <div className="min-w-0 space-y-2">
                <span className="md-typescale-label-medium block text-[var(--md-sys-color-on-surface-variant)]">
                  {t.overallProgressLabel}
                </span>
                <M3LinearProgress
                  value={summary.overallPercent}
                  max={100}
                  variant={summary.overallPercent > 0 && summary.overallPercent < 100 ? "wavy" : "standard"}
                  showStopIndicator
                  ariaLabel={t.overallProgressLabel}
                  className="w-full min-w-[5rem]"
                />
              </div>
              <M3CircularProgressRing
                value={summary.overallPercent}
                max={100}
                size={64}
                strokeWidth={6}
                centerLabel={`${summary.overallPercent}%`}
                ariaLabel={`${t.overallProgressLabel}: ${summary.overallPercent}%`}
              />
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* Continue learning banner */}
      <ScrollReveal variant="blur" delay={140}>
        <section aria-labelledby="dashboard-continue-heading">
          <div className="card-hover-lift flex flex-col justify-between gap-4 rounded-[24px] border border-[var(--md-sys-color-primary)]/35 bg-[var(--md-sys-color-surface-container-low)] p-6 sm:flex-row sm:items-center">
          {summary.continueLesson ? (
            <>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="md-typescale-label-large font-semibold text-[var(--md-sys-color-primary)]">
                    {t.continueTitle}
                  </span>
                  <span className="rounded-full bg-[var(--md-sys-color-secondary-container)] px-2.5 py-0.5 text-xs font-medium text-[var(--md-sys-color-on-secondary-container)]">
                    {summary.continueLesson.technology.name}
                  </span>
                  <span className="md-typescale-label-small text-[var(--md-sys-color-on-surface-variant)]">
                    {summary.continueLesson.lesson.estimatedMinutes}{" "}
                    {t.minutesUnit}
                  </span>
                </div>
                <h2
                  id="dashboard-continue-heading"
                  className="md-typescale-title-large text-[var(--md-sys-color-on-surface)]"
                >
                  {summary.continueLesson.translation.title}
                </h2>
                <p className="md-typescale-body-medium max-w-[65ch] text-[var(--md-sys-color-on-surface-variant)]">
                  {summary.continueLesson.translation.summary}
                </p>
              </div>
              <div className="shrink-0">
                <M3Button
                  variant="filled"
                  leadingIcon="play_arrow"
                  href={localePath(
                    locale,
                    `/learn/${summary.continueLesson.technology.slug}/${summary.continueLesson.lesson.slug}`,
                  )}
                >
                  {summary.completedLessonsCount === 0 &&
                  summary.inProgressLessonsCount === 0
                    ? t.startLearningCta
                    : t.continueCta}
                </M3Button>
              </div>
            </>
          ) : (
            <div className="space-y-1">
              <h2
                id="dashboard-continue-heading"
                className="md-typescale-title-large text-[var(--md-sys-color-on-surface)]"
              >
                {t.noContinueTitle}
              </h2>
              <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
                {t.noContinueBody}
              </p>
            </div>
          )}
          </div>
        </section>
      </ScrollReveal>

      {/* Continuous progress line chart over time */}
      <ScrollReveal variant="blur" delay={120}>
        <LearningProgressChart
          timeline={summary.progressTimeline}
          locale={locale}
          labels={t}
        />
      </ScrollReveal>

      {/* Technology progress */}
      <ScrollReveal variant="blur" delay={100}>
        <section aria-labelledby="dashboard-tech-heading" className="space-y-4">
          <div className="space-y-1">
            <h2
              id="dashboard-tech-heading"
              className="md-typescale-title-large text-[var(--md-sys-color-on-surface)]"
            >
              {t.byTechTitle}
            </h2>
            <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
              {t.byTechSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {summary.technologyProgress.map((item) => (
              <div
                key={item.technology.id}
                className="card-hover-lift flex h-full flex-col justify-between gap-3 rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={localePath(locale, `/learn/${item.technology.slug}`)}
                    className="md-typescale-title-medium font-semibold text-[var(--md-sys-color-on-surface)] no-underline hover:text-[var(--md-sys-color-primary)] hover:underline"
                  >
                    {item.technology.name}
                  </Link>
                  <span className="md-typescale-label-large font-semibold tabular-nums text-[var(--md-sys-color-primary)]">
                    {item.percent}%
                  </span>
                </div>
                <M3LinearProgress
                  value={item.percent}
                  max={100}
                  variant={item.percent > 0 && item.percent < 100 ? "wavy" : "standard"}
                  showStopIndicator
                  ariaLabel={`${item.technology.name} ${item.percent}%`}
                />
                <p className="md-typescale-body-small text-[var(--md-sys-color-on-surface-variant)]">
                  {item.completedCount} {t.lessonsOfTotal} {item.totalCount}
                </p>
              </div>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* Learning paths */}
      <ScrollReveal variant="blur" delay={100}>
        <section aria-labelledby="dashboard-paths-heading" className="space-y-4">
          <div className="space-y-1">
            <h2
              id="dashboard-paths-heading"
              className="md-typescale-title-large text-[var(--md-sys-color-on-surface)]"
            >
              {t.pathsTitle}
            </h2>
            <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
              {t.pathsSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {summary.pathProgress.map((pathItem) => (
              <div
                key={pathItem.path.id}
                className="card-hover-lift flex h-full flex-col justify-between gap-4 rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-5"
              >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <h3 className="md-typescale-title-medium font-semibold text-[var(--md-sys-color-on-surface)]">
                      {pathItem.path.title}
                    </h3>
                    <p className="md-typescale-body-small text-[var(--md-sys-color-on-surface-variant)]">
                      {pathItem.path.description}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full bg-[var(--md-sys-color-surface-container-high)] px-2.5 py-1 text-xs font-semibold tabular-nums text-[var(--md-sys-color-on-surface)]">
                      {pathItem.completedSteps}/{pathItem.totalSteps}
                    </span>
                    <M3CircularProgressRing
                      value={pathItem.percent}
                      max={100}
                      size={36}
                      strokeWidth={3.5}
                      ariaLabel={`${pathItem.path.title}: ${pathItem.percent}%`}
                    />
                  </div>
                </div>

                <M3LinearProgress
                  value={pathItem.percent}
                  max={100}
                  variant={pathItem.percent > 0 && pathItem.percent < 100 ? "wavy" : "standard"}
                  showStopIndicator
                  ariaLabel={`${pathItem.path.title} ${pathItem.percent}%`}
                />

                <ol className="flex flex-wrap gap-1.5">
                  {pathItem.steps.map((step, index) => (
                    <li key={step.summary.lesson.id}>
                      <Link
                        href={localePath(
                          locale,
                          `/learn/${step.summary.technology.slug}/${step.summary.lesson.slug}`,
                        )}
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium no-underline transition-colors ${
                          step.status === "completed"
                            ? "bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]"
                            : step.status === "in_progress"
                              ? "border border-[var(--md-sys-color-primary)] text-[var(--md-sys-color-primary)]"
                              : "border border-[var(--md-sys-color-outline-variant)] text-[var(--md-sys-color-on-surface-variant)]"
                        }`}
                      >
                        <M3Icon
                          name={
                            step.status === "completed"
                              ? "check_circle"
                              : step.status === "in_progress"
                                ? "history"
                                : "route"
                          }
                          className="text-[14px]"
                        />
                        <span className="max-w-[12rem] truncate">
                          {index + 1}. {step.summary.translation.title}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--md-sys-color-outline-variant)] pt-3">
                {pathItem.nextStep ? (
                  <>
                    <span className="md-typescale-body-small min-w-0 truncate text-[var(--md-sys-color-on-surface-variant)]">
                      {t.nextStepPrefix}{" "}
                      <strong className="font-medium text-[var(--md-sys-color-on-surface)]">
                        {pathItem.nextStep.translation.title}
                      </strong>
                    </span>
                    <M3Button
                      variant="tonal"
                      leadingIcon="arrow_forward"
                      href={localePath(
                        locale,
                        `/learn/${pathItem.nextStep.technology.slug}/${pathItem.nextStep.lesson.slug}`,
                      )}
                    >
                      {t.continueCta}
                    </M3Button>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--md-sys-color-primary)]">
                    <M3Icon name="check_circle" className="text-[18px]" />
                    <span>{t.pathCompleteLabel}</span>
                  </span>
                )}
              </div>
              </div>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* Bottom 2-column grid: Learning Journey & Saved Bookmarks */}
      <ScrollReveal variant="blur" delay={100}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section
          id="learning-journey"
          aria-labelledby="dashboard-journey-heading"
          className="space-y-4"
        >
          <div className="space-y-1">
            <h2
              id="dashboard-journey-heading"
              className="md-typescale-title-large text-[var(--md-sys-color-on-surface)]"
            >
              {t.journeyTitle}
            </h2>
            <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
              {t.journeySubtitle}
            </p>
          </div>

          {summary.journeyItems.length === 0 ? (
            <div className="space-y-2 rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-5">
              <p className="md-typescale-title-small font-semibold text-[var(--md-sys-color-on-surface)]">
                {t.journeyEmptyTitle}
              </p>
              <p className="md-typescale-body-small text-[var(--md-sys-color-on-surface-variant)]">
                {t.journeyEmptyBody}
              </p>
            </div>
          ) : (
            <ol
              data-testid="dashboard-journey-list"
              className="relative space-y-3 border-l-2 border-[var(--md-sys-color-outline-variant)] pl-5"
            >
              {summary.journeyItems.map((item) => (
                <li key={item.summary.lesson.id} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[27px] top-4 flex h-3 w-3 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] ring-4 ring-[var(--md-sys-color-surface)]"
                  />
                  <div className="space-y-1.5 rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-[var(--md-sys-color-secondary-container)] px-2.5 py-0.5 font-medium text-[var(--md-sys-color-on-secondary-container)]">
                          {item.summary.technology.name}
                        </span>
                        {item.quizScore ? (
                          <span className="rounded-full bg-[var(--md-sys-color-surface-container-high)] px-2.5 py-0.5 font-medium text-[var(--md-sys-color-on-surface)]">
                            {t.quizScorePrefix}: {item.quizScore.score}/
                            {item.quizScore.totalQuestions}
                          </span>
                        ) : null}
                      </div>
                      <time dateTime={item.completedAt}>
                        {t.journeyCompletedOn}{" "}
                        {formatShortDate(item.completedAt, locale)}
                      </time>
                    </div>
                    <Link
                      href={localePath(
                        locale,
                        `/learn/${item.summary.technology.slug}/${item.summary.lesson.slug}`,
                      )}
                      className="md-typescale-title-small block font-semibold text-[var(--md-sys-color-on-surface)] no-underline hover:text-[var(--md-sys-color-primary)] hover:underline"
                    >
                      {item.summary.translation.title}
                    </Link>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section
          id="saved-bookmarks"
          aria-labelledby="dashboard-bookmarks-heading"
          className="space-y-4"
        >
          <div className="space-y-1">
            <h2
              id="dashboard-bookmarks-heading"
              className="md-typescale-title-large text-[var(--md-sys-color-on-surface)]"
            >
              {t.bookmarksTitle}
            </h2>
            <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
              {t.bookmarksSubtitle}
            </p>
          </div>

          {bookmarks.length === 0 ? (
            <div className="space-y-2 rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-5">
              <p className="md-typescale-title-small font-semibold text-[var(--md-sys-color-on-surface)]">
                {t.bookmarksEmptyTitle}
              </p>
              <p className="md-typescale-body-small text-[var(--md-sys-color-on-surface-variant)]">
                {t.bookmarksEmptyBody}
              </p>
            </div>
          ) : (
            <div data-testid="dashboard-bookmarks-list" className="space-y-3">
              {bookmarks.map((item) => (
                <div
                  key={item.summary.lesson.id}
                  className="flex flex-col justify-between gap-3 rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                      <span className="rounded-full bg-[var(--md-sys-color-surface-container-high)] px-2.5 py-0.5 font-medium text-[var(--md-sys-color-on-surface)]">
                        {item.summary.technology.name}
                      </span>
                      <span>
                        {item.summary.lesson.estimatedMinutes} {t.minutesUnit}
                      </span>
                    </div>
                    <Link
                      href={localePath(
                        locale,
                        `/learn/${item.summary.technology.slug}/${item.summary.lesson.slug}`,
                      )}
                      className="md-typescale-title-small block font-semibold text-[var(--md-sys-color-on-surface)] no-underline hover:text-[var(--md-sys-color-primary)] hover:underline"
                    >
                      {item.summary.translation.title}
                    </Link>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <M3Button
                      variant="tonal"
                      leadingIcon="menu_book"
                      href={localePath(
                        locale,
                        `/learn/${item.summary.technology.slug}/${item.summary.lesson.slug}`,
                      )}
                    >
                      {t.openLesson}
                    </M3Button>
                    <M3Button
                      variant="text"
                      leadingIcon="close"
                      disabled={removingLessonId === item.summary.lesson.id}
                      ariaLabel={`${t.removeBookmark}: ${item.summary.translation.title}`}
                      onClick={() =>
                        void handleRemoveBookmark(item.summary.lesson.id)
                      }
                    >
                      {t.removeBookmark}
                    </M3Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        </div>
      </ScrollReveal>

      {/* Saved code snippets */}
      <ScrollReveal variant="blur" delay={120}>
        <section
          id="saved-snippets"
          aria-labelledby="dashboard-snippets-heading"
          className="space-y-4"
        >
        <div className="space-y-1">
          <h2
            id="dashboard-snippets-heading"
            className="md-typescale-title-large text-[var(--md-sys-color-on-surface)]"
          >
            {s.dashboardTitle}
          </h2>
          <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
            {s.dashboardSubtitle}
          </p>
        </div>

        {snippets.length === 0 ? (
          <div className="space-y-2 rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-5">
            <p className="md-typescale-title-small font-semibold text-[var(--md-sys-color-on-surface)]">
              {s.emptyTitle}
            </p>
            <p className="md-typescale-body-small text-[var(--md-sys-color-on-surface-variant)]">
              {s.emptyBody}
            </p>
          </div>
        ) : (
          <div
            data-testid="dashboard-snippets-list"
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            {snippets.map(({ snippet, lessonSummary }) => {
              const langs = [
                snippet.html.trim() ? "HTML" : null,
                snippet.css.trim() ? "CSS" : null,
                snippet.js.trim() ? "JS" : null,
              ].filter((x): x is string => Boolean(x));

              return (
                <div
                  key={snippet.id}
                  className="flex flex-col justify-between gap-4 rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-4"
                >
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                      <span className="truncate font-medium">
                        {lessonSummary
                          ? lessonSummary.translation.title
                          : s.standaloneOriginLabel}
                      </span>
                      <time dateTime={snippet.updatedAt}>
                        {formatShortDate(snippet.updatedAt, locale)}
                      </time>
                    </div>
                    <h3 className="md-typescale-title-small truncate font-semibold text-[var(--md-sys-color-on-surface)]">
                      {snippet.title}
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {langs.map((lang) => (
                        <span
                          key={lang}
                          className="rounded-full bg-[var(--md-sys-color-surface-container-high)] px-2.5 py-0.5 text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]"
                        >
                          {lang}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--md-sys-color-outline-variant)] pt-3">
                    <M3Button
                      variant="tonal"
                      leadingIcon="code"
                      href={`${localePath(locale, "/playground")}?snippet=${encodeURIComponent(snippet.id)}`}
                    >
                      {s.openInPlayground}
                    </M3Button>
                    <M3Button
                      variant="text"
                      leadingIcon="close"
                      disabled={deletingSnippetId === snippet.id}
                      ariaLabel={`${s.deleteSnippet}: ${snippet.title}`}
                      onClick={() => void handleDeleteSnippet(snippet.id)}
                    >
                      {s.deleteSnippet}
                    </M3Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        </section>
      </ScrollReveal>

      <M3Snackbar
        open={Boolean(snackbarMessage)}
        message={snackbarMessage ?? ""}
        closeAriaLabel={dictionary.common.dismiss}
        onClose={() => setSnackbarMessage(null)}
      />
    </div>
  );
}
