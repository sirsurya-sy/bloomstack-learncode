"use client";

import { useEffect, useId, useRef } from "react";

import { M3Icon } from "./M3Icon";
import { useMaterialWebElement } from "./register";

const loadTextField = () => import("@material/web/textfield/outlined-text-field.js");

export interface M3TextFieldProps {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  type?: "text" | "search" | "email" | "password" | "url" | "number" | "textarea";
  placeholder?: string;
  supportingText?: string;
  error?: boolean;
  errorText?: string;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  rows?: number;
  leadingIcon?: string;
  className?: string;
}

export function M3TextField({
  label,
  value,
  onValueChange,
  type = "text",
  placeholder,
  supportingText,
  error = false,
  errorText,
  disabled = false,
  required = false,
  name,
  rows,
  leadingIcon,
  className,
}: M3TextFieldProps) {
  const defined = useMaterialWebElement("md-outlined-text-field", loadTextField);
  const inputId = useId();
  const fieldRef = useRef<HTMLElement & { value: string }>(null);

  useEffect(() => {
    const el = fieldRef.current;
    if (!el || !defined) return;

    const handleInput = () => {
      onValueChange(el.value ?? "");
    };

    el.addEventListener("input", handleInput);
    return () => el.removeEventListener("input", handleInput);
  }, [defined, onValueChange]);

  if (!defined) {
    const hint = error && errorText ? errorText : supportingText;
    return (
      <div className={`flex flex-col gap-1 ${className ?? ""}`}>
        <label
          htmlFor={inputId}
          className="text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]"
        >
          {label}
          {required ? " *" : ""}
        </label>
        <div
          className={`flex items-center gap-2 rounded border px-3 py-2 ${
            error
              ? "border-[var(--md-sys-color-error)]"
              : "border-[var(--md-sys-color-outline)]"
          } bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)]`}
        >
          {leadingIcon ? <M3Icon name={leadingIcon} /> : null}
          {type === "textarea" ? (
            <textarea
              id={inputId}
              name={name}
              rows={rows ?? 3}
              value={value}
              placeholder={placeholder}
              disabled={disabled}
              required={required}
              onChange={(e) => onValueChange(e.target.value)}
              className="w-full bg-transparent text-sm outline-none"
            />
          ) : (
            <input
              id={inputId}
              name={name}
              type={type}
              value={value}
              placeholder={placeholder}
              disabled={disabled}
              required={required}
              onChange={(e) => onValueChange(e.target.value)}
              className="w-full bg-transparent text-sm outline-none"
            />
          )}
        </div>
        {hint ? (
          <p
            className={`text-xs ${
              error
                ? "text-[var(--md-sys-color-error)]"
                : "text-[var(--md-sys-color-on-surface-variant)]"
            }`}
          >
            {hint}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <md-outlined-text-field
      ref={fieldRef}
      label={label}
      value={value}
      type={type}
      placeholder={placeholder}
      supportingText={supportingText}
      error={error || undefined}
      errorText={errorText}
      disabled={disabled || undefined}
      required={required || undefined}
      name={name}
      rows={rows}
      className={className}
    >
      {leadingIcon ? <M3Icon slot="leading-icon" name={leadingIcon} /> : null}
    </md-outlined-text-field>
  );
}
