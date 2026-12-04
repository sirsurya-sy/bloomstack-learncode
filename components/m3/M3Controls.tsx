"use client";

import { useEffect, useId, useRef } from "react";

import { useMaterialWebElement } from "./register";

const loadSwitch = () => import("@material/web/switch/switch.js");
const loadCheckbox = () => import("@material/web/checkbox/checkbox.js");
const loadDivider = () => import("@material/web/divider/divider.js");
const loadCircularProgress = () =>
  import("@material/web/progress/circular-progress.js");

export function M3Switch({
  label,
  selected,
  disabled = false,
  onSelectedChange,
}: {
  label: string;
  selected: boolean;
  disabled?: boolean;
  onSelectedChange: (selected: boolean) => void;
}) {
  const defined = useMaterialWebElement("md-switch", loadSwitch);
  const id = useId();
  const ref = useRef<HTMLElement & { selected?: boolean }>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !defined) return;
    const handleChange = () => onSelectedChange(Boolean(el.selected));
    el.addEventListener("change", handleChange);
    return () => el.removeEventListener("change", handleChange);
  }, [defined, onSelectedChange]);

  return (
    <label htmlFor={id} className="inline-flex cursor-pointer items-center gap-3">
      {defined ? (
        <md-switch
          id={id}
          ref={ref}
          selected={selected || undefined}
          disabled={disabled || undefined}
          aria-label={label}
        />
      ) : (
        <input
          id={id}
          type="checkbox"
          role="switch"
          checked={selected}
          disabled={disabled}
          onChange={(e) => onSelectedChange(e.target.checked)}
          className="h-5 w-9 accent-[var(--md-sys-color-primary)]"
        />
      )}
      <span className="text-sm text-[var(--md-sys-color-on-surface)]">
        {label}
      </span>
    </label>
  );
}

export function M3Checkbox({
  label,
  checked,
  indeterminate = false,
  disabled = false,
  onCheckedChange,
}: {
  label: string;
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  const defined = useMaterialWebElement("md-checkbox", loadCheckbox);
  const id = useId();
  const ref = useRef<HTMLElement & { checked?: boolean }>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !defined) return;
    const handleChange = () => onCheckedChange(Boolean(el.checked));
    el.addEventListener("change", handleChange);
    return () => el.removeEventListener("change", handleChange);
  }, [defined, onCheckedChange]);

  return (
    <label htmlFor={id} className="inline-flex cursor-pointer items-center gap-2">
      {defined ? (
        <md-checkbox
          id={id}
          ref={ref}
          checked={checked || undefined}
          indeterminate={indeterminate || undefined}
          disabled={disabled || undefined}
          aria-label={label}
        />
      ) : (
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onCheckedChange(e.target.checked)}
          className="h-4 w-4 accent-[var(--md-sys-color-primary)]"
        />
      )}
      <span className="text-sm text-[var(--md-sys-color-on-surface)]">
        {label}
      </span>
    </label>
  );
}

export function M3Divider({
  inset = false,
  className,
}: {
  inset?: boolean;
  className?: string;
}) {
  const defined = useMaterialWebElement("md-divider", loadDivider);

  if (!defined) {
    return (
      <hr
        className={`border-0 border-t border-[var(--md-sys-color-outline-variant)] ${inset ? "ml-4" : ""} ${className ?? ""}`}
      />
    );
  }

  return <md-divider inset={inset || undefined} className={className} />;
}

export function M3LinearProgress({
  value = 0,
  max = 1,
  indeterminate = false,
  variant = "standard",
  showStopIndicator = true,
  ariaLabel,
  className,
}: {
  value?: number;
  max?: number;
  indeterminate?: boolean;
  variant?: "standard" | "wavy";
  showStopIndicator?: boolean;
  ariaLabel: string;
  className?: string;
}) {
  const safeMax = max > 0 ? max : 1;
  const clamped = Math.min(Math.max(value ?? 0, 0), safeMax);
  const percent = Math.round((clamped / safeMax) * 100);
  const wavePatternId = useId();

  if (variant === "wavy") {
    return (
      <div
        role="progressbar"
        aria-label={ariaLabel}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={indeterminate ? undefined : clamped}
        className={`relative flex h-3 w-full items-center overflow-hidden rounded-full bg-[var(--md-sys-color-secondary-container)] ${className ?? ""}`}
      >
        <div
          className={`relative h-full overflow-hidden rounded-full transition-[width] duration-500 ease-out ${
            indeterminate ? "m3-wavy-indeterminate w-[42%]" : ""
          }`}
          style={
            indeterminate
              ? undefined
              : {
                  width: `${percent > 0 ? Math.max(percent, 4) : 0}%`,
                }
          }
        >
          <svg
            aria-hidden="true"
            className="m3-wavy-wave h-full w-[calc(100%+24px)] shrink-0 text-[var(--md-sys-color-primary)]"
            preserveAspectRatio="none"
          >
            <defs>
              <pattern
                id={wavePatternId}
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
            <rect width="100%" height="12" fill={`url(#${wavePatternId})`} />
          </svg>
        </div>

        {!indeterminate && showStopIndicator && percent < 100 ? (
          <span
            aria-hidden="true"
            className="absolute right-1 h-1.5 w-1.5 rounded-full bg-[var(--md-sys-color-primary)]"
          />
        ) : null}
      </div>
    );
  }

  return (
    <div
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={indeterminate ? undefined : clamped}
      className={`relative h-1.5 w-full overflow-hidden rounded-full bg-[var(--md-sys-color-secondary-container)] ${className ?? ""}`}
    >
      <div
        className={`h-full rounded-full bg-[var(--md-sys-color-primary)] transition-[width] duration-500 ease-out ${
          indeterminate ? "m3-wavy-indeterminate w-[42%]" : ""
        }`}
        style={
          indeterminate
            ? undefined
            : {
                width: `${percent > 0 ? Math.max(percent, 2) : 0}%`,
              }
        }
      />
      {!indeterminate && showStopIndicator && percent < 100 ? (
        <span
          aria-hidden="true"
          className="absolute right-0.5 top-1/2 h-1 w-1 -translate-y-1/2 rounded-full bg-[var(--md-sys-color-primary)]"
        />
      ) : null}
    </div>
  );
}

export function M3CircularProgressRing({
  value = 0,
  max = 100,
  size = 64,
  strokeWidth = 6,
  ariaLabel,
  centerLabel,
  className,
}: {
  value?: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  ariaLabel: string;
  centerLabel?: string;
  className?: string;
}) {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const ratio = clamped / safeMax;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  return (
    <div
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={clamped}
      style={{ width: size, height: size }}
      className={`relative inline-flex shrink-0 items-center justify-center ${className ?? ""}`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--md-sys-color-secondary-container)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--md-sys-color-primary)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={ratio > 0 ? dashOffset : circumference - 0.1}
          style={{
            transition: "stroke-dashoffset 600ms var(--md-motion-easing-standard)",
          }}
        />
      </svg>
      {centerLabel ? (
        <span className="md-typescale-label-medium absolute font-semibold text-[var(--md-sys-color-on-surface)]">
          {centerLabel}
        </span>
      ) : null}
    </div>
  );
}

export function M3CircularProgress({
  indeterminate = true,
  value,
  ariaLabel,
  className,
}: {
  indeterminate?: boolean;
  value?: number;
  ariaLabel: string;
  className?: string;
}) {
  const defined = useMaterialWebElement(
    "md-circular-progress",
    loadCircularProgress,
  );

  if (!defined) {
    return (
      <span
        role="progressbar"
        aria-label={ariaLabel}
        className={`inline-block h-6 w-6 animate-spin rounded-full border-2 border-[var(--md-sys-color-primary)] border-t-transparent ${className ?? ""}`}
      />
    );
  }

  return (
    <md-circular-progress
      aria-label={ariaLabel}
      indeterminate={indeterminate || undefined}
      value={indeterminate ? undefined : value}
      className={className}
    />
  );
}
