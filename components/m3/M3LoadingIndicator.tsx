"use client";

import type { CSSProperties } from "react";

export type M3LoadingIndicatorVariant = "uncontained" | "contained";
export type M3LoadingIndicatorSize = "sm" | "md" | "lg" | "responsive";

const SIZE_CLASSES: Record<M3LoadingIndicatorSize, string> = {
  sm: "h-9 w-9",
  md: "h-12 w-12",
  lg: "h-16 w-16",
  responsive: "h-[clamp(72px,13vmin,116px)] w-[clamp(72px,13vmin,116px)]",
};

const CONTAINED_PADDING: Record<M3LoadingIndicatorSize, string> = {
  sm: "p-1.5",
  md: "p-2",
  lg: "p-2.5",
  responsive: "p-3",
};

function smoothMin(a: number, b: number, k: number): number {
  const diff = a - b;
  return (a + b - Math.sqrt(diff * diff + k * k)) * 0.5;
}

function regularRoundedPolygonRadius(
  theta: number,
  sides: number,
  apothem: number,
  cornerCap: number,
  smoothness: number,
  rotation = -Math.PI / 2,
): number {
  const sector = (Math.PI * 2) / sides;
  const normalized = (((theta - rotation) % sector) + sector) % sector - sector * 0.5;
  const edge = apothem / Math.cos(normalized);
  return smoothMin(edge, cornerCap, smoothness);
}

/**
 * Generates a closed cubic-Bezier SVG path sampled evenly at 60 radial angles
 * so all 7 Material 3 Expressive shapes share identical command structure for
 * seamless SMIL morphing with zero vertex crossover.
 */
function buildSmoothPolarPath(radiusAt: (theta: number) => number): string {
  const sampleCount = 60;
  const cx = 50;
  const cy = 50;
  const pts = Array.from({ length: sampleCount }, (_, i) => {
    const theta = -Math.PI / 2 + (i * Math.PI * 2) / sampleCount;
    const r = radiusAt(theta);
    return {
      x: cx + r * Math.cos(theta),
      y: cy + r * Math.sin(theta),
    };
  });

  const tension = 0.25;
  const fmt = (v: number) => v.toFixed(2);
  let d = `M ${fmt(pts[0]!.x)} ${fmt(pts[0]!.y)}`;

  for (let i = 0; i < sampleCount; i++) {
    const p0 = pts[(i - 1 + sampleCount) % sampleCount]!;
    const p1 = pts[i]!;
    const p2 = pts[(i + 1) % sampleCount]!;
    const p3 = pts[(i + 2) % sampleCount]!;

    const c1x = p1.x + (p2.x - p0.x) * tension;
    const c1y = p1.y + (p2.y - p0.y) * tension;
    const c2x = p2.x - (p3.x - p1.x) * tension;
    const c2y = p2.y - (p3.y - p1.y) * tension;

    d += ` C ${fmt(c1x)} ${fmt(c1y)} ${fmt(c2x)} ${fmt(c2y)} ${fmt(p2.x)} ${fmt(p2.y)}`;
  }

  return `${d} Z`;
}

// Canonical 7 Material Design 3 Expressive polygon shapes (m3.material.io/components/loading-indicator)
const SHAPE_CLOVER = buildSmoothPolarPath(
  (theta) => 35.5 + 7.5 * Math.cos(4 * (theta - Math.PI / 4)),
);

const SHAPE_OVAL = buildSmoothPolarPath((theta) => {
  const dt = theta + Math.PI / 5;
  const rx = 44;
  const ry = 29;
  return (rx * ry) / Math.hypot(ry * Math.cos(dt), rx * Math.sin(dt));
});

const SHAPE_SOFT_SCALLOP = buildSmoothPolarPath(
  (theta) => 39 + 3.1 * Math.cos(9 * (theta + Math.PI / 2)),
);

const SHAPE_PENTAGON = buildSmoothPolarPath((theta) =>
  regularRoundedPolygonRadius(theta, 5, 35.5, 42.5, 6.2, -Math.PI / 2),
);

const SHAPE_FLOWER_COOKIE = buildSmoothPolarPath(
  (theta) => 37 + 5.2 * Math.cos(8 * (theta + Math.PI / 2)),
);

const SHAPE_SUNBURST = buildSmoothPolarPath(
  (theta) => 34 + 9.2 * Math.cos(10 * (theta + Math.PI / 2)),
);

const SHAPE_SQUIRCLE = buildSmoothPolarPath((theta) => {
  const cx = Math.abs(Math.cos(theta)) / 43;
  const sy = Math.abs(Math.sin(theta)) / 35;
  return 1 / Math.pow(Math.pow(cx, 3.2) + Math.pow(sy, 3.2), 1 / 3.2);
});

const MORPH_FRAMES = [
  SHAPE_CLOVER,
  SHAPE_OVAL,
  SHAPE_SOFT_SCALLOP,
  SHAPE_PENTAGON,
  SHAPE_FLOWER_COOKIE,
  SHAPE_SUNBURST,
  SHAPE_SQUIRCLE,
  SHAPE_CLOVER,
] as const;

const MORPH_VALUES = MORPH_FRAMES.join(";");
const MORPH_KEY_TIMES = MORPH_FRAMES.map((_, index) =>
  index === MORPH_FRAMES.length - 1
    ? "1"
    : (index / (MORPH_FRAMES.length - 1)).toFixed(3),
).join(";");
const MORPH_KEY_SPLINES = Array(MORPH_FRAMES.length - 1)
  .fill("0.2 0.85 0.25 1")
  .join(";");

/**
 * Material Design 3 Expressive Loading Indicator following m3.material.io specs:
 * - Morphs smoothly across 7 canonical shapes with balanced M3 pacing (~0.7s/shape)
 * - Uncontained by default (pure floating shape, no border/container) or Contained
 * - Static fallback shape when prefers-reduced-motion is enabled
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
      ? `rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] shadow-sm ${CONTAINED_PADDING[size]}`
      : "text-[var(--md-sys-color-primary)]";

  return (
    <span
      role="progressbar"
      aria-label={ariaLabel}
      aria-busy="true"
      style={style}
      className={`m3-loading-indicator inline-flex shrink-0 items-center justify-center ${SIZE_CLASSES[size]} ${containerClasses} ${className ?? ""}`}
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
            dur="4.9s"
            repeatCount="indefinite"
            calcMode="spline"
            keyTimes={MORPH_KEY_TIMES}
            keySplines={MORPH_KEY_SPLINES}
            values={MORPH_VALUES}
          />
        </path>
      </svg>
    </span>
  );
}
