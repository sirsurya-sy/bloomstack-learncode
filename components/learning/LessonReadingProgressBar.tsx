"use client";

import { useEffect, useSyncExternalStore } from "react";

import {
  M3CircularProgressRing,
  M3Icon,
  M3LinearProgress,
} from "@/components/m3";
import { computeLessonReadingPercent } from "@/lib/learning/reading-progress";

import { useLearnerSession } from "./LearnerSessionProvider";

const readProgressListeners = new Set<() => void>();
const memoryReadRatios = new Map<string, number>();

function subscribeReadProgress(listener: () => void): () => void {
  readProgressListeners.add(listener);
  if (typeof window === "undefined") {
    return () => {
      readProgressListeners.delete(listener);
    };
  }
  const onStorage = () => listener();
  window.addEventListener("storage", onStorage);
  return () => {
    readProgressListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function readStoredRatio(progressKey: string, persist: boolean): number {
  const mem = memoryReadRatios.get(progressKey) ?? 0;
  if (!persist || typeof window === "undefined") return mem;
  try {
    const raw = window.localStorage.getItem(progressKey);
    const parsed = raw ? Number(raw) : 0;
    const clamped =
      Number.isFinite(parsed) && parsed > 0 ? Math.min(1, parsed) : 0;
    return Math.max(mem, clamped);
  } catch {
    return mem;
  }
}

function writeStoredRatio(
  progressKey: string,
  nextRatio: number,
  persist: boolean,
): void {
  const existing = readStoredRatio(progressKey, persist);
  const clamped = Math.min(1, Math.max(0, nextRatio));
  if (clamped <= existing + 0.001) return;

  memoryReadRatios.set(progressKey, clamped);
  if (persist && typeof window !== "undefined") {
    try {
      window.localStorage.setItem(progressKey, clamped.toFixed(4));
    } catch {
      // Ignore restricted storage environments.
    }
  }
  for (const listener of readProgressListeners) {
    listener();
  }
}

/**
 * Sticky Material Design 3 reading progress bar + compact circular ring
 * positioned cleanly beneath the fixed header inside the lesson article.
 * Reading scroll progress advances monotonically (never drops on upward scroll)
 * up to 80% when a lesson has a quiz, reaching 100% only after reading through
 * the material and answering the quiz correctly.
 */
export function LessonReadingProgressBar({
  targetId,
  quizSectionId = "lesson-quiz-section",
  lessonId,
  hasQuiz = false,
  title,
  label,
}: {
  targetId: string;
  quizSectionId?: string;
  lessonId?: string;
  hasQuiz?: boolean;
  title: string;
  label: string;
}) {
  const {
    user,
    progressByLessonId,
    quizByLessonId,
    guestQuizPassedByLessonId,
  } = useLearnerSession();

  const progressKey = lessonId
    ? `bloomstack-read-progress:${user?.id ?? "guest"}:${lessonId}`
    : `local:${targetId}`;
  const persistInStorage = Boolean(lessonId);

  const maxReadRatio = useSyncExternalStore(
    subscribeReadProgress,
    () => readStoredRatio(progressKey, persistInStorage),
    () => 0,
  );

  const isCompleted = lessonId
    ? progressByLessonId[lessonId] === "completed"
    : false;
  const authAttempt = lessonId ? quizByLessonId[lessonId] : undefined;
  const authQuizPassed = Boolean(
    authAttempt?.passed && authAttempt.score >= authAttempt.totalQuestions,
  );
  const quizPassed = lessonId
    ? user
      ? authQuizPassed
      : Boolean(guestQuizPassedByLessonId[lessonId])
    : false;

  const percent = computeLessonReadingPercent({
    maxReadRatio,
    hasQuiz,
    quizPassed,
    isCompleted,
  });

  useEffect(() => {
    let rafId = 0;

    const computeProgress = () => {
      rafId = 0;
      const target = document.getElementById(targetId);
      if (!target) return;

      const rect = target.getBoundingClientRect();
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const viewportHeight = window.innerHeight || 720;
      const docHeight =
        document.documentElement.scrollHeight || rect.bottom + scrollY;
      const quizEl = quizSectionId
        ? document.getElementById(quizSectionId)
        : null;

      const readingEndDocY = quizEl
        ? quizEl.getBoundingClientRect().top + scrollY + 140
        : rect.bottom + scrollY;
      const scrollableDistance = Math.max(
        0,
        Math.min(readingEndDocY, docHeight) - viewportHeight * 0.85,
      );

      let rawRatio = 0;
      if (scrollableDistance <= 20) {
        rawRatio = 1;
      } else if (scrollY > 0) {
        rawRatio = Math.min(1, Math.max(0, scrollY / scrollableDistance));
      }

      if (rawRatio > 0) {
        writeStoredRatio(progressKey, rawRatio, persistInStorage);
      }
    };

    const scheduleMeasure = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(computeProgress);
    };

    rafId = window.requestAnimationFrame(computeProgress);
    window.addEventListener("scroll", scheduleMeasure, {
      passive: true,
      capture: true,
    });
    window.addEventListener("resize", scheduleMeasure, { passive: true });

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleMeasure, true);
      window.removeEventListener("resize", scheduleMeasure);
    };
  }, [persistInStorage, progressKey, quizSectionId, targetId]);

  return (
    <div
      data-testid="lesson-reading-progress"
      className="sticky top-[4.5rem] z-20 rounded-2xl border border-[var(--md-sys-color-outline-variant)]/80 bg-[var(--md-sys-color-surface-container)]/95 px-3.5 py-2.5 shadow-xs backdrop-blur-md"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <M3Icon
            name={percent === 100 ? "check_circle" : "menu_book"}
            className="shrink-0 text-[18px] text-[var(--md-sys-color-primary)]"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-[var(--md-sys-color-on-surface)]">
              {title}
            </p>
            <M3LinearProgress
              value={percent}
              max={100}
              variant={percent > 0 && percent < 100 ? "wavy" : "standard"}
              showStopIndicator
              ariaLabel={label}
              className="mt-1"
            />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span
            data-testid="lesson-reading-progress-percent"
            className="w-10 text-right text-xs font-semibold tabular-nums text-[var(--md-sys-color-primary)]"
          >
            {percent}%
          </span>
          <M3CircularProgressRing
            value={percent}
            max={100}
            size={28}
            strokeWidth={3}
            ariaLabel={`${label}: ${percent}%`}
          />
        </div>
      </div>
    </div>
  );
}
