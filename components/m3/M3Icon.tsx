"use client";

import type { ReactNode } from "react";

import { useMaterialWebElement } from "./register";

export interface M3IconProps {
  /** Material Symbols Outlined ligature name (e.g. "search", "dark_mode"). */
  name?: string;
  /** Optional inline SVG icon child per Material Web icon guidelines. */
  children?: ReactNode;
  slot?: string;
  className?: string;
  ariaHidden?: boolean;
}

const loadIcon = () => import("@material/web/icon/icon.js");

export function M3Icon({
  name,
  children,
  slot,
  className,
  ariaHidden = true,
}: M3IconProps) {
  const defined = useMaterialWebElement("md-icon", loadIcon);
  const content = children ?? name ?? null;

  if (!defined) {
    return (
      <span
        slot={slot}
        aria-hidden={ariaHidden}
        className={
          children
            ? `inline-flex h-6 w-6 shrink-0 items-center justify-center ${className ?? ""}`
            : `material-symbols-outlined inline-flex h-6 w-6 shrink-0 items-center justify-center select-none ${className ?? ""}`
        }
      >
        {content}
      </span>
    );
  }

  return (
    <md-icon
      slot={slot}
      className={className}
      aria-hidden={ariaHidden ? "true" : undefined}
    >
      {content}
    </md-icon>
  );
}
