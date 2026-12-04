"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import { M3Icon } from "./M3Icon";
import { useMaterialWebElement } from "./register";

const loadTextField = () => import("@material/web/textfield/outlined-text-field.js");

export interface M3TextFieldProps {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  onSubmit?: () => void;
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
  showPasswordLabel?: string;
  hidePasswordLabel?: string;
  className?: string;
}

export function M3TextField({
  label,
  value,
  onValueChange,
  onSubmit,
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
  showPasswordLabel = "Show password",
  hidePasswordLabel = "Hide password",
  className,
}: M3TextFieldProps) {
  const defined = useMaterialWebElement("md-outlined-text-field", loadTextField);
  const inputId = useId();
  const fieldRef = useRef<HTMLElement & { value: string }>(null);
  const [passwordVisible, setPasswordVisible] = useState(false);

  const isPassword = type === "password";
  const resolvedType = isPassword && passwordVisible ? "text" : type;
  const toggleAriaLabel = passwordVisible
    ? hidePasswordLabel
    : showPasswordLabel;

  useEffect(() => {
    const el = fieldRef.current;
    if (!el || !defined) return;

    const handleInput = () => {
      onValueChange(el.value ?? "");
    };

    el.addEventListener("input", handleInput);
    return () => el.removeEventListener("input", handleInput);
  }, [defined, onValueChange]);

  function handleFieldKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (
      type === "textarea" ||
      event.key !== "Enter" ||
      event.shiftKey ||
      event.nativeEvent.isComposing
    ) {
      return;
    }

    if (onSubmit) {
      event.preventDefault();
      onSubmit();
      return;
    }

    const form = event.currentTarget.closest("form");
    if (form) {
      event.preventDefault();
      form.requestSubmit();
    }
  }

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
          {resolvedType === "textarea" ? (
            <textarea
              id={inputId}
              name={name}
              rows={rows ?? 3}
              value={value}
              placeholder={placeholder}
              disabled={disabled}
              required={required}
              onChange={(e) => onValueChange(e.target.value)}
              onKeyDown={handleFieldKeyDown}
              className="w-full bg-transparent text-sm outline-none"
            />
          ) : (
            <input
              id={inputId}
              name={name}
              type={resolvedType}
              value={value}
              placeholder={placeholder}
              disabled={disabled}
              required={required}
              onChange={(e) => onValueChange(e.target.value)}
              onKeyDown={handleFieldKeyDown}
              className="w-full bg-transparent text-sm outline-none"
            />
          )}
          {isPassword ? (
            <button
              type="button"
              aria-label={toggleAriaLabel}
              aria-pressed={passwordVisible}
              title={toggleAriaLabel}
              disabled={disabled}
              onClick={() => setPasswordVisible((prev) => !prev)}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--md-sys-color-on-surface-variant)] transition-colors hover:bg-[var(--md-sys-color-on-surface)]/10 focus-visible:outline-2 focus-visible:outline-[var(--md-sys-color-primary)]"
            >
              <M3Icon
                name={passwordVisible ? "visibility_off" : "visibility"}
                className="text-[18px]"
              />
            </button>
          ) : null}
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
      type={resolvedType}
      placeholder={placeholder}
      supportingText={supportingText}
      error={error || undefined}
      errorText={errorText}
      disabled={disabled || undefined}
      required={required || undefined}
      name={name}
      rows={rows}
      has-trailing-icon={isPassword || undefined}
      onKeyDown={handleFieldKeyDown}
      className={className}
    >
      {leadingIcon ? <M3Icon slot="leading-icon" name={leadingIcon} /> : null}
      {isPassword ? (
        <button
          type="button"
          slot="trailing-icon"
          aria-label={toggleAriaLabel}
          aria-pressed={passwordVisible}
          title={toggleAriaLabel}
          disabled={disabled}
          onClick={() => setPasswordVisible((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--md-sys-color-on-surface-variant)] transition-colors hover:bg-[var(--md-sys-color-on-surface)]/10 focus-visible:outline-2 focus-visible:outline-[var(--md-sys-color-primary)]"
        >
          <M3Icon
            name={passwordVisible ? "visibility_off" : "visibility"}
            className="text-[20px]"
          />
        </button>
      ) : null}
    </md-outlined-text-field>
  );
}
