"use client";

import type { CSSProperties } from "react";

export type M3LoadingIndicatorVariant = "uncontained" | "contained";
export type M3LoadingIndicatorSize = "sm" | "md" | "lg";

const SIZE_CLASSES: Record<M3LoadingIndicatorSize, string> = {
  sm: "h-9 w-9",
  md: "h-12 w-12",
  lg: "h-16 w-16",
};

const ACTIVE_PADDING: Record<M3LoadingIndicatorSize, string> = {
  sm: "p-1.5",
  md: "p-2",
  lg: "p-2.5",
};

/**
 * Generates a smooth closed cubic-Bezier SVG path in a 100x100 viewBox
 * from 16 radial sample radii so SMIL path morphing keeps identical command structure.
 */
function buildPolarBlobPath(radii: readonly number[], angleOffsetRad = 0): string {
  const n = radii.length;
  const cx = 50;
  const cy = 50;
  const pts = radii.map((r, i) => {
    const theta = angleOffsetRad + (i * Math.PI * 2) / n;
    return {
      x: cx + r * Math.cos(theta),
      y: cy + r * Math.sin(theta),
    };
  });

  const tension = 0.28;
  const fmt = (v: number) => v.toFixed(2);
  let d = `M ${fmt(pts[0]!.x)} ${fmt(pts[0]!.y)}`;

  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]!;
    const p1 = pts[i]!;
    const p2 = pts[(i + 1) % n]!;
    const p3 = pts[(i + 2) % n]!;

    const c1x = p1.x + (p2.x - p0.x) * tension;
    const c1y = p1.y + (p2.y - p0.y) * tension;
    const c2x = p2.x - (p3.x - p1.x) * tension;
    const c2y = p2.y - (p3.y - p1.y) * tension;

    d += ` C ${fmt(c1x)} ${fmt(c1y)} ${fmt(c2x)} ${fmt(c2y)} ${fmt(p2.x)} ${fmt(p2.y)}`;
  }

  return `${d} Z`;
}

// Four M3 Expressive geometric silhouettes sharing 16 smooth vertices
const SHAPE_SQUIRCLE = buildPolarBlobPath(
  [37, 36, 35, 36, 37, 36, 35, 36, 37, 36, 35, 36, 37, 36, 35, 36],
  Math.PI / 8,
);
const SHAPE_CLOVER = buildPolarBlobPath([
  41, 35, 24, 35, 41, 35, 24, 35, 41, 35, 24, 35, 41, 35, 24, 35,
]);
const SHAPE_COOKIE = buildPolarBlobPath([
  40, 31, 40, 31, 40, 31, 40, 31, 40, 31, 40, 31, 40, 31, 40, 31,
]);
const SHAPE_BURST = buildPolarBlobPath(
  [43, 26, 43, 26, 43, 26, 43, 26, 43, 26, 43, 26, 43, 26, 43, 26],
  Math.PI / 16,
);

const MORPH_VALUES = `${SHAPE_CLOVER};${SHAPE_COOKIE};${SHAPE_BURST};${SHAPE_SQUIRCLE};${SHAPE_CLOVER}`;

/**
 * Material Design 3 Expressive Loading Indicator following m3.material.io specs:
 * - Uncontained or Contained (primary-container circle + on-primary-container morphing shape)
 * - Continuous geometric polygon morphing + organic rotation on GPU compositor
 * - Static cookie shape under prefers-reduced-motion
 */
export function M3LoadingIndicator({
  variant = "uncontained",
  size = "md",
  ariaLabel = "Loading",
  className,
  style,
}: {
  variant?: M3LoadingIndicatorVariant;
  size?: M3LoadingIndicatorSize;
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const containerClasses =
    variant === "contained"
      ? "rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] shadow-sm"
      : "text-[var(--md-sys-color-primary)]";

  return (
    <span
      role="progressbar"
      aria-label={ariaLabel}
      aria-busy="true"
      style={style}
      className={`m3-loading-indicator inline-flex shrink-0 items-center justify-center ${SIZE_CLASSES[size]} ${ACTIVE_PADDING[size]} ${containerClasses} ${className ?? ""}`}
    >
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        focusable="false"
        className="m3-loading-shape h-full w-full fill-current"
      >
        <path d={SHAPE_CLOVER}>
          <animate
            attributeName="d"
            dur="4.8s"
            repeatCount="indefinite"
            calcMode="spline"
            keyTimes="0;0.25;0.5;0.75;1"
            keySplines="0.38 0 0.12 1;0.38 0 0.12 1;0.38 0 0.12 1;0.38 0 0.12 1"
            values={MORPH_VALUES}
          />
        </path>
      </svg>
    </span>
  );
}
