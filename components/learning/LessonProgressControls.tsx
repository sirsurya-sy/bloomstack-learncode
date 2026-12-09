"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { M3Button, M3Icon, M3Snackbar } from "@/components/m3";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";

import { useLearnerSession } from "./LearnerSessionProvider";

export interface LessonProgressControlsProps {
  lessonId: string;
  locale: Locale;
  hasQuiz?: boolean;
  loginHref: string;
  dashboardHref: string;
  labels: Dictionary["lesson"];
  dashboardLabel: string;
  dismissLabel: string;
}

export function LessonProgressControls({
  lessonId,
  locale,
  hasQuiz = false,
  loginHref,
  dashboardHref,
  labels,
  dashboardLabel,
  dismissLabel,
}: LessonProgressControlsProps) {
  const {
    user,
    loading: sessionLoading,
    snapshotReady,
    progressByLessonId,
    bookmarkedByLessonId,
    quizByLessonId,
    setLessonProgressLocal,
    setLessonBookmarkLocal,
    markLessonVisitedOnce,
  } = useLearnerSession();

  const [pendingProgress, setPendingProgress] = useState(false);
  const [pendingBookmark, setPendingBookmark] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);

  const status = progressByLessonId[lessonId] ?? "not_started";
  const bookmarked = Boolean(bookmarkedByLessonId[lessonId]);
  const loadedState = snapshotReady && Boolean(user);
  const quizAttempt = quizByLessonId[lessonId];
  const quizPassedAll = Boolean(
    quizAttempt?.passed && quizAttempt.score >= quizAttempt.totalQuestions,
  );
  const requiresQuizFirst = Boolean(
    hasQuiz && !quizPassedAll && status !== "completed",
  );

  useEffect(() => {
    if (sessionLoading || !snapshotReady || !user) {
      return;
    }
    markLessonVisitedOnce(lessonId, locale);
  }, [lessonId, locale, markLessonVisitedOnce, sessionLoading, snapshotReady, user]);

  async function handleToggleComplete() {
    if (!user || pendingProgress) return;
    const nextAction = status === "completed" ? "reset" : "complete";
    if (nextAction === "complete" && hasQuiz && !quizPassedAll) {
      setSnackbarMessage(
        labels.quizRequiredToComplete ?? labels.progressLoadError,
      );
      return;
    }

    setPendingProgress(true);
    const previousStatus = status;
    const optimisticStatus =
      nextAction === "complete" ? "completed" : "in_progress";

    setLessonProgressLocal(lessonId, optimisticStatus);

    try {
      const response = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, locale, action: nextAction }),
      });

      if (!response.ok) {
        setLessonProgressLocal(lessonId, previousStatus);
        setSnackbarMessage(labels.progressLoadError);
        return;
      }

      const data = (await response.json()) as {
        progress: { status: "not_started" | "in_progress" | "completed" };
      };
      setLessonProgressLocal(lessonId, data.progress.status);
      setSnackbarMessage(
        data.progress.status === "completed"
          ? labels.progressSavedNotice
          : labels.progressResetNotice,
      );
    } catch {
      setLessonProgressLocal(lessonId, previousStatus);
      setSnackbarMessage(labels.progressLoadError);
    } finally {
      setPendingProgress(false);
    }
  }

  async function handleToggleBookmark() {
    if (!user || pendingBookmark) return;
    setPendingBookmark(true);
    const previousBookmarked = bookmarked;
    const targetState = !bookmarked;

    setLessonBookmarkLocal(lessonId, targetState);

    try {
      const response = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, bookmarked: targetState }),
      });

      if (!response.ok) {
        setLessonBookmarkLocal(lessonId, previousBookmarked);
        setSnackbarMessage(labels.progressLoadError);
        return;
      }

      const data = (await response.json()) as { bookmarked: boolean };
      setLessonBookmarkLocal(lessonId, Boolean(data.bookmarked));
      setSnackbarMessage(
        data.bookmarked ? labels.bookmarkAddedNotice : labels.bookmarkRemovedNotice,
      );
    } catch {
      setLessonBookmarkLocal(lessonId, previousBookmarked);
      setSnackbarMessage(labels.progressLoadError);
    } finally {
      setPendingBookmark(false);
    }
  }

  if (sessionLoading) {
    return (
      <div
        aria-hidden="true"
        className="h-[58px] w-full rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)]/60"
      />
    );
  }

  if (!user) {
    return (
      <div
        data-testid="lesson-guest-progress-cta"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] px-4 py-3"
      >
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="md-typescale-label-large font-semibold text-[var(--md-sys-color-on-surface)]">
            {labels.signInToTrackTitle}
          </p>
          <p className="md-typescale-body-small text-[var(--md-sys-color-on-surface-variant)]">
            {labels.signInToTrackBody}
          </p>
        </div>
        <M3Button variant="tonal" href={loginHref} leadingIcon="login">
          {labels.signInToTrackCta}
        </M3Button>
      </div>
    );
  }

  return (
    <div
      data-testid="lesson-progress-controls"
      className="space-y-2.5 rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] px-4 py-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {loadedState ? (
            <span
              data-testid="lesson-status-badge"
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                status === "completed"
                  ? "bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]"
                  : "bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
              }`}
            >
              <M3Icon
                name={status === "completed" ? "check_circle" : "history"}
                className="text-[15px]"
              />
              <span>
                {status === "completed"
                  ? labels.completedBadge
                  : labels.inProgressBadge}
              </span>
            </span>
          ) : null}

          <Link
            href={dashboardHref}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-[var(--md-sys-color-primary)] no-underline hover:underline"
          >
            <M3Icon name="fact_check" className="text-[15px]" />
            <span>{dashboardLabel}</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <M3Button
            variant={status === "completed" ? "outlined" : "filled"}
            leadingIcon={status === "completed" ? "restart_alt" : "task_alt"}
            disabled={pendingProgress || requiresQuizFirst}
            onClick={() => void handleToggleComplete()}
          >
            {status === "completed" ? labels.undoCompleted : labels.markCompleted}
          </M3Button>

          <M3Button
            variant={bookmarked ? "tonal" : "outlined"}
            leadingIcon={bookmarked ? "check" : "save"}
            disabled={pendingBookmark}
            onClick={() => void handleToggleBookmark()}
          >
            {bookmarked ? labels.savedBookmark : labels.saveBookmark}
          </M3Button>
        </div>
      </div>

      {requiresQuizFirst && labels.quizRequiredToComplete ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--md-sys-color-outline-variant)]/60 pt-2 text-xs text-[var(--md-sys-color-on-surface-variant)]">
          <span>{labels.quizRequiredToComplete}</span>
          {labels.goToQuizCta ? (
            <a
              href="#lesson-quiz-section"
              className="font-semibold text-[var(--md-sys-color-primary)] no-underline hover:underline"
            >
              {labels.goToQuizCta}
            </a>
          ) : null}
        </div>
      ) : null}

      <M3Snackbar
        open={Boolean(snackbarMessage)}
        message={snackbarMessage ?? ""}
        closeAriaLabel={dismissLabel}
        onClose={() => setSnackbarMessage(null)}
      />
    </div>
  );
}
