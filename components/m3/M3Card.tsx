"use client";

import type { ReactNode } from "react";

import { useMaterialWebElement } from "./register";

export type M3CardVariant = "elevated" | "filled" | "outlined";

const cardRegistry = {
  elevated: {
    tag: "md-elevated-card",
    load: () => import("@material/web/labs/card/elevated-card.js"),
    surfaceClass:
      "bg-[var(--md-sys-color-surface-container-low)] text-[var(--md-sys-color-on-surface)] shadow-sm",
  },
  filled: {
    tag: "md-filled-card",
    load: () => import("@material/web/labs/card/filled-card.js"),
    surfaceClass:
      "bg-[var(--md-sys-color-surface-container-highest)] text-[var(--md-sys-color-on-surface)]",
  },
  outlined: {
    tag: "md-outlined-card",
    load: () => import("@material/web/labs/card/outlined-card.js"),
    surfaceClass:
      "bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)] border border-[var(--md-sys-color-outline-variant)]",
  },
} as const;

export interface M3CardProps {
  variant?: M3CardVariant;
  className?: string;
  children: ReactNode;
}

export function M3Card({
  variant = "outlined",
  className,
  children,
}: M3CardProps) {
  const entry = cardRegistry[variant];
  const defined = useMaterialWebElement(entry.tag, entry.load);
  const Tag = entry.tag;

  const hasDisplayClass =
    Boolean(className) &&
    /\b(flex|inline-flex|grid|inline-grid|block|inline-block)\b/.test(
      className ?? "",
    );

  if (!defined) {
    return (
      <div
        className={`rounded-2xl ${entry.surfaceClass} ${className ?? ""}`}
      >
        {children}
      </div>
    );
  }

  return (
    <Tag
      className={`rounded-2xl ${hasDisplayClass ? "" : "flex flex-col"} ${className ?? ""}`}
    >
      {children}
    </Tag>
  );
}
