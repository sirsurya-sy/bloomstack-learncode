"use client";

import { useEffect, useId, useRef } from "react";

import { useMaterialWebElement } from "./register";

const loadSwitch = () => import("@material/web/switch/switch.js");
const loadCheckbox = () => import("@material/web/checkbox/checkbox.js");
const loadDivider = () => import("@material/web/divider/divider.js");
const loadLinearProgress = () =>
  import("@material/web/progress/linear-progress.js");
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
  value,
  max = 1,
  indeterminate = false,
  ariaLabel,
  className,
}: {
  value?: number;
  max?: number;
  indeterminate?: boolean;
  ariaLabel: string;
  className?: string;
}) {
  const defined = useMaterialWebElement("md-linear-progress", loadLinearProgress);

  if (!defined) {
    return (
      <progress
        aria-label={ariaLabel}
        value={indeterminate ? undefined : value}
        max={max}
        className={`h-1 w-full accent-[var(--md-sys-color-primary)] ${className ?? ""}`}
      />
    );
  }

  return (
    <md-linear-progress
      aria-label={ariaLabel}
      value={indeterminate ? undefined : value}
      max={max}
      indeterminate={indeterminate || undefined}
      className={className}
    />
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
