"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

import { M3Icon } from "./M3Icon";
import { isInternalHref, shouldHandleClientNavigation } from "./navigation";
import { useMaterialWebElement } from "./register";

const loadChipSet = () => import("@material/web/chips/chip-set.js");
const loadFilterChip = () => import("@material/web/chips/filter-chip.js");
const loadAssistChip = () => import("@material/web/chips/assist-chip.js");

export function M3ChipSet({
  children,
  className,
  ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  const defined = useMaterialWebElement("md-chip-set", loadChipSet);

  if (!defined) {
    return (
      <div role="group" aria-label={ariaLabel} className={`flex flex-wrap gap-2 ${className ?? ""}`}>
        {children}
      </div>
    );
  }

  return (
    <md-chip-set aria-label={ariaLabel} className={className}>
      {children}
    </md-chip-set>
  );
}

export interface M3FilterChipProps {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  onSelectedChange?: (selected: boolean) => void;
}

export function M3FilterChip({
  label,
  selected = false,
  disabled = false,
  onSelectedChange,
}: M3FilterChipProps) {
  const defined = useMaterialWebElement("md-filter-chip", loadFilterChip);
  const chipRef = useRef<HTMLElement & { selected?: boolean }>(null);

  useEffect(() => {
    const el = chipRef.current;
    if (!el || !defined) return;

    const handleClick = () => {
      onSelectedChange?.(Boolean(el.selected));
    };

    el.addEventListener("click", handleClick);
    return () => el.removeEventListener("click", handleClick);
  }, [defined, onSelectedChange]);

  if (!defined) {
    return (
      <button
        type="button"
        aria-pressed={selected}
        disabled={disabled}
        onClick={() => onSelectedChange?.(!selected)}
        className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-medium ${
          selected
            ? "bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]"
            : "border border-[var(--md-sys-color-outline)] text-[var(--md-sys-color-on-surface-variant)]"
        }`}
      >
        {selected ? <M3Icon name="check" className="text-base" /> : null}
        <span>{label}</span>
      </button>
    );
  }

  return (
    <md-filter-chip
      ref={chipRef}
      label={label}
      selected={selected || undefined}
      disabled={disabled || undefined}
    />
  );
}

export interface M3AssistChipProps {
  label: string;
  href?: string;
  icon?: string;
  onClick?: () => void;
}

export function M3AssistChip({ label, href, icon, onClick }: M3AssistChipProps) {
  const defined = useMaterialWebElement("md-assist-chip", loadAssistChip);
  const internalHref = isInternalHref(href);

  if (!defined) {
    const fallbackClass =
      "inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--md-sys-color-outline)] px-3 text-sm font-medium text-[var(--md-sys-color-on-surface)]";

    if (href) {
      if (internalHref) {
        return (
          <Link href={href} onClick={onClick} className={fallbackClass}>
            {icon ? <M3Icon name={icon} /> : null}
            <span>{label}</span>
          </Link>
        );
      }

      return (
        <a href={href} onClick={onClick} className={fallbackClass}>
          {icon ? <M3Icon name={icon} /> : null}
          <span>{label}</span>
        </a>
      );
    }

    return (
      <button type="button" onClick={onClick} className={fallbackClass}>
        {icon ? <M3Icon name={icon} /> : null}
        <span>{label}</span>
      </button>
    );
  }

  return <DefinedM3AssistChip label={label} href={href} icon={icon} onClick={onClick} />;
}

function DefinedM3AssistChip({
  label,
  href,
  icon,
  onClick,
}: M3AssistChipProps) {
  const router = useRouter();
  const internalHref = isInternalHref(href);

  return (
    <md-assist-chip
      label={label}
      href={href}
      onMouseEnter={() => {
        if (internalHref) router.prefetch(href);
      }}
      onFocus={() => {
        if (internalHref) router.prefetch(href);
      }}
      onClick={(event) => {
        onClick?.();
        if (shouldHandleClientNavigation(event, href)) {
          event.preventDefault();
          router.push(href);
        }
      }}
    >
      {icon ? <M3Icon slot="icon" name={icon} /> : null}
    </md-assist-chip>
  );
}
