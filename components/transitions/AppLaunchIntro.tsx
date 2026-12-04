"use client";

import { useEffect, useState } from "react";

import { M3LoadingIndicator } from "@/components/m3";

/**
 * Always-on Material Design 3 Expressive website launch indicator:
 * renders only the uncontained dynamic morphing M3 polygon shape scaled cleanly
 * to the visitor's device, with zero card, border, or wrapper box around it.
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

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timer = window.setTimeout(
      () => setVisible(false),
      prefersReduced ? 360 : 2500,
    );
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div
      data-testid="app-launch-intro"
      aria-label={ariaLabel}
      aria-hidden="true"
      className="m3-launch-overlay pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[var(--md-sys-color-background)]/78 backdrop-blur-[4px]"
    >
      <div className="m3-launch-card flex items-center justify-center">
        <M3LoadingIndicator
          variant="uncontained"
          size="responsive"
          ariaLabel={ariaLabel}
        />
      </div>
      <span className="sr-only">
        {brandName} - {statusLabel}
      </span>
    </div>
  );
}
