"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEventHandler, ReactNode } from "react";

import { M3Icon } from "./M3Icon";
import { isInternalHref, shouldHandleClientNavigation } from "./navigation";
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
  dataTestId?: string;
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
  dataTestId,
  children,
  onClick,
}: M3IconButtonProps) {
  const entry = iconButtonRegistry[variant];
  const defined = useMaterialWebElement(entry.tag, entry.load);
  const internalHref = isInternalHref(href);

  if (!defined) {
    const fallbackClass = `inline-flex h-10 w-10 items-center justify-center rounded-full ${entry.fallbackClass} ${disabled ? "pointer-events-none opacity-40" : ""} ${className ?? ""}`;
    const symbol = selected && selectedIcon ? selectedIcon : icon;

    if (href) {
      if (internalHref) {
        return (
          <Link
            href={href}
            aria-label={ariaLabel}
            title={title ?? ariaLabel}
            data-testid={dataTestId}
            className={fallbackClass}
            onClick={onClick}
          >
            {children ?? <M3Icon name={symbol} />}
          </Link>
        );
      }

      return (
        <a
          href={href}
          aria-label={ariaLabel}
          title={title ?? ariaLabel}
          data-testid={dataTestId}
          className={fallbackClass}
          onClick={onClick}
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
        data-testid={dataTestId}
        onClick={onClick}
        className={fallbackClass}
      >
        {children ?? <M3Icon name={symbol} />}
      </button>
    );
  }

  return (
    <DefinedM3IconButton
      tag={entry.tag}
      icon={icon}
      selectedIcon={selectedIcon}
      ariaLabel={ariaLabel}
      ariaLabelSelected={ariaLabelSelected}
      ariaExpanded={ariaExpanded}
      title={title}
      toggle={toggle}
      selected={selected}
      disabled={disabled}
      href={href}
      className={className}
      dataTestId={dataTestId}
      onClick={onClick}
    >
      {children}
    </DefinedM3IconButton>
  );
}

function DefinedM3IconButton({
  tag: Tag,
  icon,
  selectedIcon,
  ariaLabel,
  ariaLabelSelected,
  ariaExpanded,
  title,
  toggle,
  selected,
  disabled,
  href,
  className,
  dataTestId,
  children,
  onClick,
}: Omit<M3IconButtonProps, "variant"> & {
  tag: (typeof iconButtonRegistry)[M3IconButtonVariant]["tag"];
}) {
  const router = useRouter();
  const internalHref = isInternalHref(href);

  return (
    <Tag
      href={href}
      disabled={disabled || undefined}
      toggle={toggle || undefined}
      selected={selected || undefined}
      aria-label={selected && ariaLabelSelected ? ariaLabelSelected : ariaLabel}
      aria-expanded={ariaExpanded}
      title={title ?? ariaLabel}
      data-testid={dataTestId}
      className={className}
      onMouseEnter={() => {
        if (internalHref) router.prefetch(href);
      }}
      onFocus={() => {
        if (internalHref) router.prefetch(href);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (shouldHandleClientNavigation(event, href)) {
          event.preventDefault();
          router.push(href);
        }
      }}
    >
      {children ?? <M3Icon name={icon} />}
      {toggle && selectedIcon ? (
        <M3Icon slot="selected" name={selectedIcon} />
      ) : null}
    </Tag>
  );
}
