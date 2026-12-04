"use client";

import { useEffect, useId, useState } from "react";

import { BloomLogoMark, M3LoadingIndicator } from "@/components/m3";

/**
 * Always-on Material Design 3 Expressive website launch indicator & progress bar.
 * Runs exclusively on GPU-composited properties with SMIL polygon morphing and
 * stays non-blocking (pointer-events-none) so interaction never stalls.
 */
export function AppLaunchIntro({
  brandName,
  statusLabel,
  ariaLabel,
}: {
  brandName: string;
  statusLabel: string;
  ariaLabel: string;
}) {
  const [visible, setVisible] = useState(true);
  const waveId = useId();

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timer = window.setTimeout(
      () => setVisible(false),
      prefersReduced ? 360 : 2400,
    );
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div
      data-testid="app-launch-intro"
      aria-label={ariaLabel}
      aria-hidden="true"
      className="m3-launch-overlay pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[var(--md-sys-color-background)]/82 px-4 backdrop-blur-[6px]"
    >
      <div className="m3-launch-card flex w-full max-w-xs flex-col items-center gap-4 rounded-[28px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-high)] p-6 shadow-xl">
        <div className="flex items-center gap-3.5">
          <M3LoadingIndicator
            variant="contained"
            size="md"
            ariaLabel={ariaLabel}
          />
          <div className="flex items-center gap-2">
            <BloomLogoMark size={26} className="h-6.5 w-6.5 shrink-0" />
            <span className="md-typescale-title-large font-semibold tracking-tight text-[var(--md-sys-color-primary)]">
              {brandName}
            </span>
          </div>
        </div>

        {/* M3 Expressive determinate wavy sweep + 4dp stop indicator */}
        <div className="relative flex h-3 w-full items-center overflow-hidden rounded-full bg-[var(--md-sys-color-secondary-container)]">
          <div className="m3-launch-fill h-full w-full overflow-hidden rounded-full">
            <svg
              aria-hidden="true"
              className="m3-wavy-wave h-full w-[calc(100%+24px)] text-[var(--md-sys-color-primary)]"
              preserveAspectRatio="none"
            >
              <defs>
                <pattern
                  id={waveId}
                  width="24"
                  height="12"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 0 6 C 4.5 1.5, 7.5 1.5, 12 6 C 16.5 10.5, 19.5 10.5, 24 6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                </pattern>
              </defs>
              <rect width="100%" height="12" fill={`url(#${waveId})`} />
            </svg>
          </div>
          <span
            aria-hidden="true"
            className="absolute right-1 h-1.5 w-1.5 rounded-full bg-[var(--md-sys-color-primary)]"
          />
        </div>

        <p className="md-typescale-label-medium text-[var(--md-sys-color-on-surface-variant)]">
          {statusLabel}
        </p>
      </div>
    </div>
  );
}
