"use client";

import { useId, useState } from "react";

import { M3Icon } from "@/components/m3";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";
import type { ProgressTimelinePoint } from "@/lib/learning/dashboard-service";

function formatShortDay(dateKey: string, locale: Locale): string {
  try {
    const [year, month, day] = dateKey.split("-").map(Number);
    const utcDate = new Date(Date.UTC(year ?? 2026, (month ?? 1) - 1, day ?? 1));
    return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(utcDate);
  } catch {
    return dateKey.slice(5);
  }
}

function formatFullDay(dateKey: string, locale: Locale): string {
  try {
    const [year, month, day] = dateKey.split("-").map(Number);
    const utcDate = new Date(Date.UTC(year ?? 2026, (month ?? 1) - 1, day ?? 1));
    return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
      dateStyle: "medium",
      timeZone: "UTC",
    }).format(utcDate);
  } catch {
    return dateKey;
  }
}

export function LearningProgressChart({
  timeline,
  locale,
  labels,
}: {
  timeline: readonly ProgressTimelinePoint[];
  locale: Locale;
  labels: Dictionary["dashboard"];
}) {
  const gradientId = useId();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (timeline.length === 0) return null;

  const inspectIndex = hoveredIndex ?? selectedIndex;
  const activeIndex =
    inspectIndex !== null && inspectIndex >= 0 && inspectIndex < timeline.length
      ? inspectIndex
      : timeline.length - 1;
  const activePoint = timeline[activeIndex]!;
  const hoveredPoint =
    hoveredIndex !== null && hoveredIndex >= 0 && hoveredIndex < timeline.length
      ? timeline[hoveredIndex]!
      : null;

  const width = 680;
  const height = 220;
  const padLeft = 40;
  const padRight = 20;
  const padTop = 18;
  const padBottom = 34;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const rawMax = Math.max(
    ...timeline.map((p) =>
      Math.max(p.completedCumulative, p.engagedCumulative, p.quizzesPassedCumulative),
    ),
    2,
  );
  const yMax = rawMax <= 4 ? 4 : Math.ceil(rawMax / 2) * 2;
  const yTicks = [0, Math.round(yMax / 2), yMax];

  const count = timeline.length;
  const getX = (index: number) =>
    count <= 1
      ? padLeft + plotWidth / 2
      : padLeft + (index / (count - 1)) * plotWidth;
  const getY = (value: number) =>
    padTop + plotHeight - (Math.min(Math.max(value, 0), yMax) / yMax) * plotHeight;

  const buildPolyline = (pick: (p: ProgressTimelinePoint) => number) =>
    timeline
      .map((pt, i) => `${getX(i).toFixed(1)},${getY(pick(pt)).toFixed(1)}`)
      .join(" ");

  const completedLinePoints = buildPolyline((p) => p.completedCumulative);
  const engagedLinePoints = buildPolyline((p) => p.engagedCumulative);
  const quizzesLinePoints = buildPolyline((p) => p.quizzesPassedCumulative);

  const areaPoints = [
    `${getX(0).toFixed(1)},${(padTop + plotHeight).toFixed(1)}`,
    ...timeline.map(
      (pt, i) =>
        `${getX(i).toFixed(1)},${getY(pt.completedCumulative).toFixed(1)}`,
    ),
    `${getX(count - 1).toFixed(1)},${(padTop + plotHeight).toFixed(1)}`,
  ].join(" ");

  const xLabelStep = count <= 7 ? 1 : Math.ceil(count / 6);
  const hasAnyProgress = timeline.some(
    (pt) => pt.completedCumulative > 0 || pt.engagedCumulative > 0,
  );

  return (
    <section aria-labelledby="dashboard-chart-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[var(--md-sys-color-primary)]">
            <M3Icon name="history" />
            <h2
              id="dashboard-chart-heading"
              className="md-typescale-title-large text-[var(--md-sys-color-on-surface)]"
            >
              {labels.chartTitle}
            </h2>
          </div>
          <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
            {labels.chartSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--md-sys-color-on-surface-variant)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--md-sys-color-primary)]" />
            <span>{labels.chartCompletedSeries}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--md-sys-color-tertiary)]" />
            <span>{labels.chartEngagedSeries}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--md-sys-color-secondary)]" />
            <span>{labels.chartQuizzesSeries}</span>
          </span>
        </div>
      </div>

      <div
        className="space-y-4 rounded-[24px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-4 sm:p-5"
        onMouseLeave={() => setHoveredIndex(null)}
      >
        <div
          data-testid="dashboard-chart-readout"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--md-sys-color-surface-container-low)] px-3.5 py-2.5 text-xs sm:text-sm"
        >
          <span className="font-semibold text-[var(--md-sys-color-on-surface)]">
            {formatFullDay(activePoint.dateKey, locale)}
          </span>
          <div className="flex flex-wrap items-center gap-3 text-[var(--md-sys-color-on-surface-variant)]">
            <span>
              <strong className="font-semibold text-[var(--md-sys-color-primary)]">
                {activePoint.completedCumulative}
              </strong>{" "}
              {labels.chartCompletedSeries.toLowerCase()}
              {activePoint.completedOnDay > 0 ? (
                <span className="ml-1 rounded-full bg-[var(--md-sys-color-primary-container)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--md-sys-color-on-primary-container)]">
                  +{activePoint.completedOnDay}
                </span>
              ) : null}
            </span>
            <span>
              <strong className="font-semibold text-[var(--md-sys-color-on-surface)]">
                {activePoint.engagedCumulative}
              </strong>{" "}
              {labels.chartEngagedSeries.toLowerCase()}
              {(activePoint.engagedOnDay ?? 0) > 0 ? (
                <span className="ml-1 text-[11px] font-medium text-[var(--md-sys-color-tertiary)]">
                  (+{activePoint.engagedOnDay})
                </span>
              ) : null}
            </span>
            <span>
              <strong className="font-semibold text-[var(--md-sys-color-secondary)]">
                {activePoint.quizzesPassedCumulative}
              </strong>{" "}
              {labels.chartQuizzesSeries.toLowerCase()}
              {(activePoint.quizzesPassedOnDay ?? 0) > 0 ? (
                <span className="ml-1 text-[11px] font-medium text-[var(--md-sys-color-secondary)]">
                  (+{activePoint.quizzesPassedOnDay})
                </span>
              ) : null}
            </span>
          </div>
        </div>

        <div className="relative w-full">
          {hoveredPoint !== null && hoveredIndex !== null ? (
            <div
              role="tooltip"
              data-testid="dashboard-chart-tooltip"
              style={{
                left: `${Math.min(82, Math.max(18, (getX(hoveredIndex) / width) * 100))}%`,
                top: `${Math.max(
                  6,
                  Math.min(
                    62,
                    (getY(hoveredPoint.completedCumulative) / height) * 100,
                  ),
                )}%`,
              }}
              className="pointer-events-none absolute z-20 w-56 -translate-x-1/2 -translate-y-full rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-high)]/98 p-3 text-xs shadow-lg backdrop-blur-sm"
            >
              <div className="mb-1.5 flex items-center justify-between gap-2 border-b border-[var(--md-sys-color-outline-variant)]/70 pb-1">
                <span className="font-semibold text-[var(--md-sys-color-on-surface)]">
                  {formatFullDay(hoveredPoint.dateKey, locale)}
                </span>
                {hoveredPoint.completedOnDay > 0 ? (
                  <span className="rounded-full bg-[var(--md-sys-color-primary-container)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--md-sys-color-on-primary-container)]">
                    +{hoveredPoint.completedOnDay} {labels.chartTooltipDeltaLabel}
                  </span>
                ) : null}
              </div>
              <dl className="space-y-1 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-1.5 text-[var(--md-sys-color-on-surface-variant)]">
                    <span className="h-2 w-2 rounded-full bg-[var(--md-sys-color-primary)]" />
                    <span>{labels.chartCompletedSeries}</span>
                  </dt>
                  <dd className="font-semibold tabular-nums text-[var(--md-sys-color-primary)]">
                    {hoveredPoint.completedCumulative}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-1.5 text-[var(--md-sys-color-on-surface-variant)]">
                    <span className="h-2 w-2 rounded-full bg-[var(--md-sys-color-tertiary)]" />
                    <span>{labels.chartEngagedSeries}</span>
                  </dt>
                  <dd className="font-semibold tabular-nums text-[var(--md-sys-color-on-surface)]">
                    {hoveredPoint.engagedCumulative}
                    {(hoveredPoint.engagedOnDay ?? 0) > 0
                      ? ` (+${hoveredPoint.engagedOnDay})`
                      : ""}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-1.5 text-[var(--md-sys-color-on-surface-variant)]">
                    <span className="h-2 w-2 rounded-full bg-[var(--md-sys-color-secondary)]" />
                    <span>{labels.chartQuizzesSeries}</span>
                  </dt>
                  <dd className="font-semibold tabular-nums text-[var(--md-sys-color-secondary)]">
                    {hoveredPoint.quizzesPassedCumulative}
                    {(hoveredPoint.quizzesPassedOnDay ?? 0) > 0
                      ? ` (+${hoveredPoint.quizzesPassedOnDay})`
                      : ""}
                  </dd>
                </div>
              </dl>
            </div>
          ) : null}

          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`${labels.chartTitle}: ${activePoint.completedCumulative} ${labels.chartCompletedSeries}`}
            className="h-auto w-full select-none overflow-visible"
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--md-sys-color-primary)"
                  stopOpacity="0.24"
                />
                <stop
                  offset="100%"
                  stopColor="var(--md-sys-color-primary)"
                  stopOpacity="0.02"
                />
              </linearGradient>
            </defs>

            {/* Horizontal Y-axis gridlines & labels */}
            {yTicks.map((tick) => {
              const y = getY(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="var(--md-sys-color-outline-variant)"
                    strokeDasharray={tick === 0 ? undefined : "4 4"}
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="var(--md-sys-color-on-surface-variant)"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Area fill under completed lessons curve */}
            <polygon points={areaPoints} fill={`url(#${gradientId})`} />

            {/* Secondary lines: Engaged & Quizzes */}
            <polyline
              fill="none"
              stroke="var(--md-sys-color-tertiary)"
              strokeWidth="2"
              strokeDasharray="5 4"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={engagedLinePoints}
            />
            <polyline
              fill="none"
              stroke="var(--md-sys-color-secondary)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={quizzesLinePoints}
            />

            {/* Primary line: Completed lessons */}
            <polyline
              fill="none"
              stroke="var(--md-sys-color-primary)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={completedLinePoints}
            />

            {/* X-axis date labels and interactive focus/hover vertices */}
            {timeline.map((pt, index) => {
              const x = getX(index);
              const y = getY(pt.completedCumulative);
              const engagedY = getY(pt.engagedCumulative);
              const quizY = getY(pt.quizzesPassedCumulative);
              const isSelected = index === activeIndex;
              const sliceWidth = count <= 1 ? plotWidth : plotWidth / (count - 1);
              const showLabel =
                index === 0 ||
                index === count - 1 ||
                index % xLabelStep === 0;

              return (
                <g key={pt.dateKey}>
                  {isSelected ? (
                    <>
                      <line
                        x1={x}
                        y1={padTop}
                        x2={x}
                        y2={padTop + plotHeight}
                        stroke="var(--md-sys-color-primary)"
                        strokeOpacity="0.35"
                        strokeDasharray="3 3"
                        strokeWidth="1.5"
                      />
                      <circle
                        cx={x}
                        cy={y}
                        r={10}
                        fill="var(--md-sys-color-primary)"
                        fillOpacity="0.16"
                      />
                      <circle
                        cx={x}
                        cy={engagedY}
                        r={4}
                        fill="var(--md-sys-color-tertiary)"
                      />
                      <circle
                        cx={x}
                        cy={quizY}
                        r={4}
                        fill="var(--md-sys-color-secondary)"
                      />
                    </>
                  ) : null}

                  {showLabel ? (
                    <text
                      x={x}
                      y={height - 10}
                      textAnchor="middle"
                      fontSize="11"
                      fill={
                        isSelected
                          ? "var(--md-sys-color-primary)"
                          : "var(--md-sys-color-on-surface-variant)"
                      }
                      fontWeight={isSelected ? "600" : "400"}
                    >
                      {formatShortDay(pt.dateKey, locale)}
                    </text>
                  ) : null}

                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 5.5 : 3.5}
                    fill={
                      isSelected
                        ? "var(--md-sys-color-primary)"
                        : "var(--md-sys-color-surface)"
                    }
                    stroke="var(--md-sys-color-primary)"
                    strokeWidth="2.5"
                  />

                  <rect
                    x={x - sliceWidth / 2}
                    y={padTop}
                    width={sliceWidth}
                    height={plotHeight + 10}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => {
                      setHoveredIndex(index);
                      setSelectedIndex(index);
                    }}
                    onClick={() => {
                      setSelectedIndex(index);
                      setHoveredIndex(index);
                    }}
                  />

                  <circle
                    cx={x}
                    cy={y}
                    r="16"
                    fill="transparent"
                    data-testid={`dashboard-chart-point-${index}`}
                    className="cursor-pointer outline-none"
                    tabIndex={0}
                    role="button"
                    aria-label={`${formatFullDay(pt.dateKey, locale)}: ${pt.completedCumulative}`}
                    onMouseEnter={() => {
                      setHoveredIndex(index);
                      setSelectedIndex(index);
                    }}
                    onFocus={() => {
                      setHoveredIndex(index);
                      setSelectedIndex(index);
                    }}
                    onBlur={() => setHoveredIndex(null)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedIndex(index);
                        setHoveredIndex(index);
                      }
                    }}
                    onClick={() => {
                      setSelectedIndex(index);
                      setHoveredIndex(index);
                    }}
                  />
                </g>
              );
            })}
          </svg>
        </div>

        <p className="md-typescale-body-small text-center text-[var(--md-sys-color-on-surface-variant)]">
          {!hasAnyProgress ? labels.chartEmptyHint : labels.chartTooltipHint}
        </p>
      </div>
    </section>
  );
}
