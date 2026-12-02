"use client";

import type { ReactNode } from "react";

import { MATERIAL_SYMBOL_PATHS } from "./icon-paths";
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

function renderIconContent(
  children: ReactNode | undefined,
  name: string | undefined,
): ReactNode {
  if (children) return children;
  if (!name) return null;
  const pathData =
    name in MATERIAL_SYMBOL_PATHS
      ? MATERIAL_SYMBOL_PATHS[name as keyof typeof MATERIAL_SYMBOL_PATHS]
      : undefined;

  if (pathData) {
    return (
      <svg
        viewBox="0 -960 960 960"
        className="h-[1em] w-[1em] shrink-0 fill-current"
        aria-hidden="true"
        focusable="false"
      >
        <path d={pathData} />
      </svg>
    );
  }

  return name;
}

export function M3Icon({
  name,
  children,
  slot,
  className,
  ariaHidden = true,
}: M3IconProps) {
  const defined = useMaterialWebElement("md-icon", loadIcon);
  const content = renderIconContent(children, name);

  if (!defined) {
    const slotSize = slot === "icon" ? "m3-icon-fallback-sm" : "m3-icon-fallback";
    return (
      <span
        slot={slot}
        aria-hidden={ariaHidden}
        className={`${slotSize} ${className ?? ""}`}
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
