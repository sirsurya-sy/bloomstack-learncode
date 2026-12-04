"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { M3Button, M3Icon, M3Snackbar } from "@/components/m3";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";

import { useLearnerSession } from "./LearnerSessionProvider";

export interface LessonProgressControlsProps {
  lessonId: string;
  locale: Locale;
  loginHref: string;
  dashboardHref: string;
  labels: Dictionary["lesson"];
  dashboardLabel: string;
  dismissLabel: string;
}

export function LessonProgressControls({
  lessonId,
  locale,
  loginHref,
  dashboardHref,
  labels,
  dashboardLabel,
  dismissLabel,
}: LessonProgressControlsProps) {
  const { user, loading: sessionLoading } = useLearnerSession();
  const [status, setStatus] = useState<
    "not_started" | "in_progress" | "completed"
  >("not_started");
  const [bookmarked, setBookmarked] = useState(false);
  const [loadedState, setLoadedState] = useState(false);
  const [pendingProgress, setPendingProgress] = useState(false);
  const [pendingBookmark, setPendingBookmark] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);
  const visitedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (sessionLoading || !user) {
      return;
    }

    let active = true;
    const visitKey = `${user.id}:${lessonId}`;

    async function syncLessonState() {
      try {
        const res = await fetch(
          `/api/progress?lessonId=${encodeURIComponent(lessonId)}`,
          { method: "GET", cache: "no-store" },
        );
        if (!active) return;

        if (res.ok) {
          const data = (await res.json()) as {
            status?: "not_started" | "in_progress" | "completed";
            bookmarked?: boolean;
          };
          if (data.status) setStatus(data.status);
          if (typeof data.bookmarked === "boolean") {
            setBookmarked(data.bookmarked);
          }
        }
      } catch {
        // Keep reading flow resilient if status sync is offline.
      } finally {
        if (active) setLoadedState(true);
      }

      if (visitedKeyRef.current !== visitKey) {
        visitedKeyRef.current = visitKey;
        try {
          const visitRes = await fetch("/api/progress", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lessonId, locale, action: "visit" }),
          });
          if (!active || !visitRes.ok) return;
          const visitData = (await visitRes.json()) as {
            progress?: { status?: "not_started" | "in_progress" | "completed" };
          };
          if (visitData.progress?.status) {
            setStatus(visitData.progress.status);
          }
        } catch {
          // Ignore background visit sync failure.
        }
      }
    }

    void syncLessonState();

    return () => {
      active = false;
    };
  }, [lessonId, locale, sessionLoading, user]);

  async function handleToggleComplete() {
    if (!user || pendingProgress) return;
    setPendingProgress(true);
    const nextAction = status === "completed" ? "reset" : "complete";

    try {
      const response = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, locale, action: nextAction }),
      });

      if (!response.ok) {
        setSnackbarMessage(labels.progressLoadError);
        return;
      }

      const data = (await response.json()) as {
        progress: { status: "not_started" | "in_progress" | "completed" };
      };
      setStatus(data.progress.status);
      setSnackbarMessage(
        data.progress.status === "completed"
          ? labels.progressSavedNotice
          : labels.progressResetNotice,
      );
    } catch {
      setSnackbarMessage(labels.progressLoadError);
    } finally {
      setPendingProgress(false);
    }
  }

  async function handleToggleBookmark() {
    if (!user || pendingBookmark) return;
    setPendingBookmark(true);
    const targetState = !bookmarked;

    try {
      const response = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, bookmarked: targetState }),
      });

      if (!response.ok) {
        setSnackbarMessage(labels.progressLoadError);
        return;
      }

      const data = (await response.json()) as { bookmarked: boolean };
      setBookmarked(Boolean(data.bookmarked));
      setSnackbarMessage(
        data.bookmarked ? labels.bookmarkAddedNotice : labels.bookmarkRemovedNotice,
      );
    } catch {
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
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] px-4 py-3"
    >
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
          disabled={pendingProgress}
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

      <M3Snackbar
        open={Boolean(snackbarMessage)}
        message={snackbarMessage ?? ""}
        closeAriaLabel={dismissLabel}
        onClose={() => setSnackbarMessage(null)}
      />
    </div>
  );
}
