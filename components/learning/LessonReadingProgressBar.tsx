"use client";

import { useEffect, useState } from "react";

import {
  M3CircularProgressRing,
  M3Icon,
  M3LinearProgress,
} from "@/components/m3";

/**
 * Sticky Material Design 3 wavy reading progress bar + compact circular ring
 * that tracks scroll depth across a lesson article.
 */
export function LessonReadingProgressBar({
  targetId,
  title,
  label,
}: {
  targetId: string;
  title: string;
  label: string;
}) {
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const computeProgress = () => {
      rafId = 0;
      const target = document.getElementById(targetId);
      if (!target) return;

      const rect = target.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 720;
      const totalScrollable = Math.max(
        1,
        target.offsetHeight - viewportHeight * 0.6,
      );
      const passed = Math.max(0, 88 - rect.top);
      const next = Math.min(100, Math.max(0, Math.round((passed / totalScrollable) * 100)));

      setPercent((prev) => (prev === next ? prev : next));
    };

    const scheduleMeasure = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(computeProgress);
    };

    computeProgress();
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
  }, [targetId]);

  return (
    <div
      data-testid="lesson-reading-progress"
      className="sticky top-2 z-20 rounded-2xl border border-[var(--md-sys-color-outline-variant)]/80 bg-[var(--md-sys-color-surface-container)]/95 px-3.5 py-2.5 shadow-xs backdrop-blur-md"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <M3Icon
            name="menu_book"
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
            className="w-9 text-right text-xs font-semibold tabular-nums text-[var(--md-sys-color-primary)]"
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
