"use client";

import type { MouseEventHandler, ReactNode } from "react";

import { M3Icon } from "./M3Icon";
import { useMaterialWebElement } from "./register";

export type M3IconButtonVariant = "standard" | "tonal" | "outlined";

const iconButtonRegistry = {
  standard: {
    tag: "md-icon-button",
    load: () => import("@material/web/iconbutton/icon-button.js"),
    fallbackClass: "text-[var(--md-sys-color-on-surface-variant)]",
  },
  tonal: {
    tag: "md-filled-tonal-icon-button",
    load: () => import("@material/web/iconbutton/filled-tonal-icon-button.js"),
    fallbackClass:
      "bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]",
  },
  outlined: {
    tag: "md-outlined-icon-button",
    load: () => import("@material/web/iconbutton/outlined-icon-button.js"),
    fallbackClass:
      "border border-[var(--md-sys-color-outline)] text-[var(--md-sys-color-on-surface-variant)]",
  },
} as const;

export interface M3IconButtonProps {
  icon: string;
  selectedIcon?: string;
  ariaLabel: string;
  ariaLabelSelected?: string;
  ariaExpanded?: boolean;
  title?: string;
  variant?: M3IconButtonVariant;
  toggle?: boolean;
  selected?: boolean;
  disabled?: boolean;
  href?: string;
  className?: string;
  children?: ReactNode;
  onClick?: MouseEventHandler<HTMLElement>;
}

export function M3IconButton({
  icon,
  selectedIcon,
  ariaLabel,
  ariaLabelSelected,
  ariaExpanded,
  title,
  variant = "standard",
  toggle = false,
  selected = false,
  disabled = false,
  href,
  className,
  children,
  onClick,
}: M3IconButtonProps) {
  const entry = iconButtonRegistry[variant];
  const defined = useMaterialWebElement(entry.tag, entry.load);
  const Tag = entry.tag;

  if (!defined) {
    const fallbackClass = `inline-flex h-10 w-10 items-center justify-center rounded-full ${entry.fallbackClass} ${disabled ? "pointer-events-none opacity-40" : ""} ${className ?? ""}`;
    const symbol = selected && selectedIcon ? selectedIcon : icon;

    if (href) {
      return (
        <a
          href={href}
          aria-label={ariaLabel}
          title={title ?? ariaLabel}
          className={fallbackClass}
        >
          {children ?? <M3Icon name={symbol} />}
        </a>
      );
    }

    return (
      <button
        type="button"
        disabled={disabled}
        aria-label={selected && ariaLabelSelected ? ariaLabelSelected : ariaLabel}
        aria-expanded={ariaExpanded}
        aria-pressed={toggle ? selected : undefined}
        title={title ?? ariaLabel}
        onClick={onClick}
        className={fallbackClass}
      >
        {children ?? <M3Icon name={symbol} />}
      </button>
    );
  }

  return (
    <Tag
      href={href}
      disabled={disabled || undefined}
      toggle={toggle || undefined}
      selected={selected || undefined}
      aria-label={selected && ariaLabelSelected ? ariaLabelSelected : ariaLabel}
      aria-expanded={ariaExpanded}
      title={title ?? ariaLabel}
      className={className}
      onClick={onClick}
    >
      {children ?? <M3Icon name={icon} />}
      {toggle && selectedIcon ? (
        <M3Icon slot="selected" name={selectedIcon} />
      ) : null}
    </Tag>
  );
}
