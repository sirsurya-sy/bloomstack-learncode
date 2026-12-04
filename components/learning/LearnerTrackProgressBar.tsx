"use client";

import { M3Icon, M3LinearProgress } from "@/components/m3";

import { useLearnerSession } from "./LearnerSessionProvider";

/**
 * Displays a compact live completion badge for an individual lesson or path step
 * from the cached learner session snapshot (returns null for guests).
 */
export function LessonStepStatusPill({
  lessonId,
  completedLabel,
  inProgressLabel,
}: {
  lessonId?: string;
  completedLabel: string;
  inProgressLabel: string;
}) {
  const { user, snapshotReady, progressByLessonId } = useLearnerSession();
  if (!user || !snapshotReady || !lessonId) return null;

  const status = progressByLessonId[lessonId];
  if (status === "completed") {
    return (
      <span
        data-testid={`lesson-card-status-${lessonId}`}
        className="inline-flex items-center gap-1 rounded-full bg-[var(--md-sys-color-primary-container)] px-2.5 py-0.5 text-xs font-semibold text-[var(--md-sys-color-on-primary-container)]"
      >
        <M3Icon name="check_circle" className="text-[14px]" />
        <span>{completedLabel}</span>
      </span>
    );
  }

  if (status === "in_progress") {
    return (
      <span
        data-testid={`lesson-card-status-${lessonId}`}
        className="inline-flex items-center gap-1 rounded-full bg-[var(--md-sys-color-surface-container-high)] px-2.5 py-0.5 text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]"
      >
        <M3Icon name="history" className="text-[14px]" />
        <span>{inProgressLabel}</span>
      </span>
    );
  }

  return null;
}

/**
 * Displays live signed-in track/path completion summary + M3 wavy linear bar
 * computed synchronously from the cached learner session snapshot.
 */
export function LearnerTrackProgressBanner({
  lessonIds,
  ofLabel,
  completedLabel,
  compact = false,
}: {
  lessonIds: readonly string[];
  ofLabel: string;
  completedLabel: string;
  compact?: boolean;
}) {
  const { user, snapshotReady, progressByLessonId } = useLearnerSession();
  if (!user || !snapshotReady || lessonIds.length === 0) return null;

  let completedCount = 0;
  for (const id of lessonIds) {
    if (progressByLessonId[id] === "completed") {
      completedCount += 1;
    }
  }
  const percent = Math.round((completedCount / lessonIds.length) * 100);

  return (
    <div
      data-testid="track-progress-summary"
      className={
        compact
          ? "space-y-1.5 pt-1"
          : "space-y-2 rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] px-4 py-3"
      }
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-[var(--md-sys-color-on-surface-variant)]">
          {completedCount} {ofLabel} {lessonIds.length} {completedLabel.toLowerCase()}
        </span>
        <span className="font-semibold tabular-nums text-[var(--md-sys-color-primary)]">
          {percent}%
        </span>
      </div>
      <M3LinearProgress
        value={percent}
        max={100}
        variant={percent > 0 && percent < 100 ? "wavy" : "standard"}
        showStopIndicator
        ariaLabel={`${completedCount} ${ofLabel} ${lessonIds.length} ${completedLabel}`}
      />
    </div>
  );
}
