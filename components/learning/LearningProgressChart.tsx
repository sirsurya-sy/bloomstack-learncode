"use client";

import { useId, useState } from "react";

import { M3Card, M3Icon } from "@/components/m3";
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

  if (timeline.length === 0) return null;

  const activeIndex =
    selectedIndex !== null && selectedIndex >= 0 && selectedIndex < timeline.length
      ? selectedIndex
      : timeline.length - 1;
  const activePoint = timeline[activeIndex]!;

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

      <M3Card
        variant="outlined"
        className="space-y-4 p-4 sm:p-5"
      >
        <div
          data-testid="dashboard-chart-readout"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--md-sys-color-surface-container-low)] px-3.5 py-2.5 text-xs sm:text-sm"
        >
          <span className="font-semibold text-[var(--md-sys-color-on-surface)]">
            {formatShortDay(activePoint.dateKey, locale)}
          </span>
          <div className="flex flex-wrap items-center gap-3 text-[var(--md-sys-color-on-surface-variant)]">
            <span>
              <strong className="font-semibold text-[var(--md-sys-color-primary)]">
                {activePoint.completedCumulative}
              </strong>{" "}
              {labels.chartCompletedSeries.toLowerCase()}
            </span>
            <span>
              <strong className="font-semibold text-[var(--md-sys-color-on-surface)]">
                {activePoint.engagedCumulative}
              </strong>{" "}
              {labels.chartEngagedSeries.toLowerCase()}
            </span>
            <span>
              <strong className="font-semibold text-[var(--md-sys-color-secondary)]">
                {activePoint.quizzesPassedCumulative}
              </strong>{" "}
              {labels.chartQuizzesSeries.toLowerCase()}
            </span>
          </div>
        </div>

        <div className="w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`${labels.chartTitle}: ${activePoint.completedCumulative} ${labels.chartCompletedSeries}`}
            className="h-auto w-full select-none"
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
              const isSelected = index === activeIndex;
              const showLabel =
                index === 0 ||
                index === count - 1 ||
                index % xLabelStep === 0;

              return (
                <g key={pt.dateKey}>
                  {isSelected ? (
                    <line
                      x1={x}
                      y1={padTop}
                      x2={x}
                      y2={padTop + plotHeight}
                      stroke="var(--md-sys-color-primary)"
                      strokeOpacity="0.3"
                      strokeWidth="1.5"
                    />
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

                  <circle
                    cx={x}
                    cy={y}
                    r="16"
                    fill="transparent"
                    className="cursor-pointer outline-none"
                    tabIndex={0}
                    role="button"
                    aria-label={`${formatShortDay(pt.dateKey, locale)}: ${pt.completedCumulative}`}
                    onMouseEnter={() => setSelectedIndex(index)}
                    onFocus={() => setSelectedIndex(index)}
                    onClick={() => setSelectedIndex(index)}
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {!hasAnyProgress ? (
          <p className="md-typescale-body-small text-center text-[var(--md-sys-color-on-surface-variant)]">
            {labels.chartEmptyHint}
          </p>
        ) : null}
      </M3Card>
    </section>
  );
}
