"use client";

import type { MouseEventHandler, ReactNode } from "react";

import { M3Icon } from "./M3Icon";
import { useMaterialWebElement } from "./register";

export type M3ButtonVariant =
  | "filled"
  | "tonal"
  | "outlined"
  | "text"
  | "elevated";

const buttonRegistry = {
  filled: {
    tag: "md-filled-button",
    load: () => import("@material/web/button/filled-button.js"),
    fallbackClass:
      "bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]",
  },
  tonal: {
    tag: "md-filled-tonal-button",
    load: () => import("@material/web/button/filled-tonal-button.js"),
    fallbackClass:
      "bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]",
  },
  outlined: {
    tag: "md-outlined-button",
    load: () => import("@material/web/button/outlined-button.js"),
    fallbackClass:
      "border border-[var(--md-sys-color-outline)] text-[var(--md-sys-color-primary)]",
  },
  text: {
    tag: "md-text-button",
    load: () => import("@material/web/button/text-button.js"),
    fallbackClass: "text-[var(--md-sys-color-primary)]",
  },
  elevated: {
    tag: "md-elevated-button",
    load: () => import("@material/web/button/elevated-button.js"),
    fallbackClass:
      "bg-[var(--md-sys-color-surface-container-low)] text-[var(--md-sys-color-primary)] shadow-sm",
  },
} as const;

export interface M3ButtonProps {
  variant?: M3ButtonVariant;
  children: ReactNode;
  leadingIcon?: string;
  href?: string;
  target?: string;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
  onClick?: MouseEventHandler<HTMLElement>;
}

export function M3Button({
  variant = "filled",
  children,
  leadingIcon,
  href,
  target,
  type = "button",
  disabled = false,
  className,
  ariaLabel,
  onClick,
}: M3ButtonProps) {
  const entry = buttonRegistry[variant];
  const defined = useMaterialWebElement(entry.tag, entry.load);
  const Tag = entry.tag;

  if (!defined) {
    const sharedFallback = `inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-sm font-medium transition-opacity ${entry.fallbackClass} ${disabled ? "pointer-events-none opacity-40" : ""} ${className ?? ""}`;

    if (href) {
      return (
        <a
          href={href}
          target={target}
          aria-label={ariaLabel}
          className={sharedFallback}
        >
          {leadingIcon ? <M3Icon name={leadingIcon} /> : null}
          <span>{children}</span>
        </a>
      );
    }

    return (
      <button
        type={type}
        disabled={disabled}
        aria-label={ariaLabel}
        onClick={onClick}
        className={sharedFallback}
      >
        {leadingIcon ? <M3Icon name={leadingIcon} /> : null}
        <span>{children}</span>
      </button>
    );
  }

  return (
    <Tag
      href={href}
      target={target}
      type={href ? undefined : type === "submit" ? "button" : type}
      disabled={disabled || undefined}
      has-icon={leadingIcon ? true : undefined}
      aria-label={ariaLabel}
      className={`shrink-0 ${className ?? ""}`}
      onClick={(event) => {
        onClick?.(event);
        if (!href && type === "submit" && !event.defaultPrevented) {
          event.currentTarget.closest("form")?.requestSubmit();
        }
      }}
    >
      {leadingIcon ? <M3Icon slot="icon" name={leadingIcon} /> : null}
      {children}
    </Tag>
  );
}
