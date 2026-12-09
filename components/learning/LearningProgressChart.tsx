"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { M3Icon, M3IconButton } from "@/components/m3";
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

export function computeNiceYAxis(rawMax: number): {
  yMax: number;
  ticks: number[];
} {
  const targetMax = rawMax <= 1 ? 4 : Math.ceil(rawMax * 1.35);
  const rawStep = Math.max(1, targetMax) / 5;
  const magnitude = Math.pow(10, Math.floor(Math.log10(Math.max(1, rawStep))));
  const residual = rawStep / magnitude;
  const niceFactor =
    residual <= 1 ? 1 : residual <= 2 ? 2 : residual <= 5 ? 5 : 10;
  const step = Math.max(1, niceFactor * magnitude);
  const yMax = Math.max(4, Math.ceil(targetMax / step) * step);
  const ticks: number[] = [];
  for (let v = 0; v <= yMax; v += step) {
    ticks.push(v);
  }
  return { yMax, ticks };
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
  const scrollRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({ active: false, startX: 0, startScrollLeft: 0, moved: false });

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [scrollState, setScrollState] = useState({
    scrollLeft: 0,
    clientWidth: 640,
    canLeft: false,
    canRight: false,
  });

  const syncScrollMetrics = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setScrollState({
      scrollLeft: el.scrollLeft,
      clientWidth: el.clientWidth || 640,
      canLeft: el.scrollLeft > 4,
      canRight: el.scrollLeft < maxScroll - 4,
    });
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollLeft = Math.max(0, el.scrollWidth - el.clientWidth);
    syncScrollMetrics();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => syncScrollMetrics());
    observer.observe(el);
    return () => observer.disconnect();
  }, [timeline.length, syncScrollMetrics]);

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

  const count = timeline.length;
  const yAxisWidth = 44;
  const height = 320;
  const padTop = 36;
  const padBottom = 38;
  const padLeftInner = 32;
  const padRightInner = 32;
  const dayStep = 88;
  const plotHeight = height - padTop - padBottom;
  const svgWidth = Math.max(
    640,
    padLeftInner + Math.max(0, count - 1) * dayStep + padRightInner,
  );
  const plotWidth = svgWidth - padLeftInner - padRightInner;

  const rawMax = Math.max(
    ...timeline.map((p) =>
      Math.max(
        p.completedOnDay,
        p.engagedOnDay ?? 0,
        p.quizzesPassedOnDay ?? 0,
      ),
    ),
    0,
  );
  const { yMax, ticks: yTicks } = computeNiceYAxis(rawMax);

  const getX = (index: number) =>
    count <= 1
      ? padLeftInner + plotWidth / 2
      : padLeftInner + (index / (count - 1)) * plotWidth;
  const getY = (value: number) =>
    padTop + plotHeight - (Math.min(Math.max(value, 0), yMax) / yMax) * plotHeight;

  const buildPolyline = (pick: (p: ProgressTimelinePoint) => number) =>
    timeline
      .map((pt, i) => `${getX(i).toFixed(1)},${getY(pick(pt)).toFixed(1)}`)
      .join(" ");

  const completedLinePoints = buildPolyline((p) => p.completedOnDay);
  const engagedLinePoints = buildPolyline((p) => p.engagedOnDay ?? 0);
  const quizzesLinePoints = buildPolyline((p) => p.quizzesPassedOnDay ?? 0);

  const areaPoints = [
    `${getX(0).toFixed(1)},${(padTop + plotHeight).toFixed(1)}`,
    ...timeline.map(
      (pt, i) => `${getX(i).toFixed(1)},${getY(pt.completedOnDay).toFixed(1)}`,
    ),
    `${getX(count - 1).toFixed(1)},${(padTop + plotHeight).toFixed(1)}`,
  ].join(" ");

  const hasAnyProgress = timeline.some(
    (pt) =>
      pt.completedCumulative > 0 ||
      pt.engagedCumulative > 0 ||
      pt.completedOnDay > 0 ||
      (pt.engagedOnDay ?? 0) > 0,
  );

  const handlePanBy = (direction: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction * dayStep * 4,
      behavior: "smooth",
    });
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const el = scrollRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      startX: event.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    const el = scrollRef.current;
    if (!state.active || !el) return;
    const dx = event.clientX - state.startX;
    if (!state.moved && Math.abs(dx) > 5) {
      state.moved = true;
      setIsDragging(true);
    }
    if (state.moved) {
      el.scrollLeft = state.startScrollLeft - dx;
      syncScrollMetrics();
    }
  };

  const endDrag = () => {
    dragStateRef.current.active = false;
    setIsDragging(false);
  };

  const hoveredViewportX =
    hoveredIndex !== null
      ? yAxisWidth + getX(hoveredIndex) - scrollState.scrollLeft
      : 0;
  const maxTooltipX = Math.max(120, yAxisWidth + scrollState.clientWidth - 118);
  const clampedTooltipX = Math.min(maxTooltipX, Math.max(yAxisWidth + 110, hoveredViewportX));
  const hoveredY = hoveredPoint ? getY(hoveredPoint.completedOnDay) : 0;
  const tooltipBelow = hoveredY < 115;

  const activeCompletedDay = activePoint.completedOnDay;
  const activeEngagedDay = activePoint.engagedOnDay ?? 0;
  const activeQuizzesDay = activePoint.quizzesPassedOnDay ?? 0;
  const totalLabel = labels.chartCumulativeTotalLabel ?? "Total";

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
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--md-sys-color-surface-container-low)] px-3.5 py-2 text-xs sm:text-sm">
          <div
            data-testid="dashboard-chart-readout"
            className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2"
          >
            <span className="font-semibold text-[var(--md-sys-color-on-surface)]">
              {formatFullDay(activePoint.dateKey, locale)}
            </span>
            <div className="flex flex-wrap items-center gap-3 text-[var(--md-sys-color-on-surface-variant)]">
              <span>
                <strong className="font-semibold text-[var(--md-sys-color-primary)]">
                  {activeCompletedDay}
                </strong>{" "}
                {labels.chartCompletedSeries.toLowerCase()}
                <span className="ml-1 text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                  ({totalLabel}: {activePoint.completedCumulative})
                </span>
              </span>
              <span>
                <strong className="font-semibold text-[var(--md-sys-color-on-surface)]">
                  {activeEngagedDay}
                </strong>{" "}
                {labels.chartEngagedSeries.toLowerCase()}
              </span>
              <span>
                <strong className="font-semibold text-[var(--md-sys-color-secondary)]">
                  {activeQuizzesDay}
                </strong>{" "}
                {labels.chartQuizzesSeries.toLowerCase()}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <M3IconButton
              icon="chevron_left"
              ariaLabel={labels.chartScrollLeftLabel ?? "Scroll chart left"}
              dataTestId="dashboard-chart-scroll-left"
              disabled={!scrollState.canLeft}
              onClick={() => handlePanBy(-1)}
            />
            <M3IconButton
              icon="chevron_right"
              ariaLabel={labels.chartScrollRightLabel ?? "Scroll chart right"}
              dataTestId="dashboard-chart-scroll-right"
              disabled={!scrollState.canRight}
              onClick={() => handlePanBy(1)}
            />
          </div>
        </div>

        <div className="relative flex w-full items-stretch">
          {hoveredPoint !== null && hoveredIndex !== null ? (
            <div
              role="tooltip"
              data-testid="dashboard-chart-tooltip"
              style={{
                left: `${clampedTooltipX}px`,
                top: `${tooltipBelow ? hoveredY + 14 : Math.max(8, hoveredY - 12)}px`,
              }}
              className={`pointer-events-none absolute z-20 w-56 -translate-x-1/2 rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-high)]/98 p-3 text-xs shadow-lg backdrop-blur-sm ${
                tooltipBelow ? "" : "-translate-y-full"
              }`}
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
                    {hoveredPoint.completedOnDay} ({totalLabel}: {hoveredPoint.completedCumulative})
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-1.5 text-[var(--md-sys-color-on-surface-variant)]">
                    <span className="h-2 w-2 rounded-full bg-[var(--md-sys-color-tertiary)]" />
                    <span>{labels.chartEngagedSeries}</span>
                  </dt>
                  <dd className="font-semibold tabular-nums text-[var(--md-sys-color-on-surface)]">
                    {hoveredPoint.engagedOnDay ?? 0}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-1.5 text-[var(--md-sys-color-on-surface-variant)]">
                    <span className="h-2 w-2 rounded-full bg-[var(--md-sys-color-secondary)]" />
                    <span>{labels.chartQuizzesSeries}</span>
                  </dt>
                  <dd className="font-semibold tabular-nums text-[var(--md-sys-color-secondary)]">
                    {hoveredPoint.quizzesPassedOnDay ?? 0}
                  </dd>
                </div>
              </dl>
            </div>
          ) : null}

          {/* Fixed left Y-axis */}
          <svg
            width={yAxisWidth}
            height={height}
            viewBox={`0 0 ${yAxisWidth} ${height}`}
            aria-hidden="true"
            className="shrink-0 select-none"
          >
            {yTicks.map((tick) => {
              const y = getY(tick);
              return (
                <text
                  key={tick}
                  x={yAxisWidth - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="var(--md-sys-color-on-surface-variant)"
                >
                  {tick}
                </text>
              );
            })}
          </svg>

          {/* Horizontally scrollable history plot */}
          <div
            ref={scrollRef}
            data-testid="dashboard-chart-scroll"
            data-lenis-prevent
            onScroll={syncScrollMetrics}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className={`min-w-0 flex-1 overflow-x-auto pb-1 select-none ${
              isDragging ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            <svg
              width={svgWidth}
              height={height}
              viewBox={`0 0 ${svgWidth} ${height}`}
              role="img"
              aria-label={`${labels.chartTitle}: ${activeCompletedDay} ${labels.chartCompletedSeries}`}
              style={{ minWidth: "100%" }}
              className="block select-none"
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

              {yTicks.map((tick) => {
                const y = getY(tick);
                return (
                  <line
                    key={tick}
                    x1={0}
                    y1={y}
                    x2={svgWidth}
                    y2={y}
                    stroke="var(--md-sys-color-outline-variant)"
                    strokeDasharray={tick === 0 ? undefined : "4 4"}
                    strokeWidth="1"
                  />
                );
              })}

              <polygon points={areaPoints} fill={`url(#${gradientId})`} />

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
              <polyline
                fill="none"
                stroke="var(--md-sys-color-primary)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={completedLinePoints}
              />

              {timeline.map((pt, index) => {
                const x = getX(index);
                const y = getY(pt.completedOnDay);
                const engagedY = getY(pt.engagedOnDay ?? 0);
                const quizY = getY(pt.quizzesPassedOnDay ?? 0);
                const isSelected = index === activeIndex;
                const sliceWidth =
                  count <= 1 ? plotWidth : plotWidth / (count - 1);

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

                    <text
                      x={x}
                      y={height - 12}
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
                        if (dragStateRef.current.moved) return;
                        setHoveredIndex(index);
                        setSelectedIndex(index);
                      }}
                      onClick={() => {
                        if (dragStateRef.current.moved) return;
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
                      data-last-point={index === count - 1 ? "true" : undefined}
                      className="cursor-pointer outline-none"
                      tabIndex={0}
                      role="button"
                      aria-label={`${formatFullDay(pt.dateKey, locale)}: ${pt.completedOnDay}`}
                      onMouseEnter={() => {
                        if (dragStateRef.current.moved) return;
                        setHoveredIndex(index);
                        setSelectedIndex(index);
                      }}
                      onFocus={(e) => {
                        setHoveredIndex(index);
                        setSelectedIndex(index);
                        e.currentTarget.scrollIntoView?.({
                          inline: "nearest",
                          block: "nearest",
                        });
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
                        if (dragStateRef.current.moved) return;
                        setSelectedIndex(index);
                        setHoveredIndex(index);
                      }}
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <p className="md-typescale-body-small text-center text-[var(--md-sys-color-on-surface-variant)]">
          {!hasAnyProgress ? labels.chartEmptyHint : labels.chartTooltipHint}
        </p>
      </div>
    </section>
  );
}
