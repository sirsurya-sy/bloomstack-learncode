"use client";

import { useEffect, useId, useRef } from "react";

import { useMaterialWebElement } from "./register";

const loadSelect = () => import("@material/web/select/outlined-select.js");
const loadSelectOption = () => import("@material/web/select/select-option.js");

export interface M3SelectOptionItem {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface M3SelectProps {
  label: string;
  value: string;
  options: readonly M3SelectOptionItem[];
  onValueChange: (value: string) => void;
  supportingText?: string;
  error?: boolean;
  errorText?: string;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  className?: string;
}

export function M3Select({
  label,
  value,
  options,
  onValueChange,
  supportingText,
  error = false,
  errorText,
  disabled = false,
  required = false,
  name,
  className,
}: M3SelectProps) {
  const selectDefined = useMaterialWebElement("md-outlined-select", loadSelect);
  const optionDefined = useMaterialWebElement(
    "md-select-option",
    loadSelectOption,
  );
  const defined = selectDefined && optionDefined;
  const selectId = useId();
  const selectRef = useRef<HTMLElement & { value: string }>(null);

  useEffect(() => {
    const el = selectRef.current;
    if (!el || !defined) return;

    const handleChange = () => {
      onValueChange(el.value ?? "");
    };

    el.addEventListener("change", handleChange);
    return () => el.removeEventListener("change", handleChange);
  }, [defined, onValueChange]);

  if (!defined) {
    return (
      <div className={`flex flex-col gap-1 ${className ?? ""}`}>
        <label
          htmlFor={selectId}
          className="text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]"
        >
          {label}
        </label>
        <select
          id={selectId}
          name={name}
          value={value}
          disabled={disabled}
          required={required}
          onChange={(e) => onValueChange(e.target.value)}
          className="h-12 rounded border border-[var(--md-sys-color-outline)] bg-[var(--md-sys-color-surface)] px-3 text-sm text-[var(--md-sys-color-on-surface)]"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <md-outlined-select
      ref={selectRef}
      label={label}
      value={value}
      supportingText={supportingText}
      error={error || undefined}
      errorText={errorText}
      disabled={disabled || undefined}
      required={required || undefined}
      name={name}
      className={className}
    >
      {options.map((opt) => (
        <md-select-option
          key={opt.value}
          value={opt.value}
          selected={opt.value === value || undefined}
          disabled={opt.disabled || undefined}
        >
          <div slot="headline">{opt.label}</div>
        </md-select-option>
      ))}
    </md-outlined-select>
  );
}
