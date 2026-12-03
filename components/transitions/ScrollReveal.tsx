"use client";

import type { ReactNode } from "react";

import {
  useScrollReveal,
  type UseScrollRevealOptions,
} from "@/lib/animations/use-scroll-reveal";

interface ScrollRevealProps extends UseScrollRevealOptions {
  children: ReactNode;
  variant?: "fadeUp" | "blur";
  scrollDriven?: boolean;
  staggerIndex?: number;
  className?: string;
}

/**
 * Client wrapper attaching IntersectionObserver / scroll-driven blur-to-focus
 * reveal behavior to server-rendered sections and cards.
 */
export function ScrollReveal({
  children,
  variant = "fadeUp",
  scrollDriven = false,
  staggerIndex,
  className,
  ...options
}: ScrollRevealProps) {
  const revealRef = useScrollReveal({ ...options, scrollDriven });

  return (
    <div
      ref={revealRef}
      data-reveal-variant={variant}
      data-scroll-driven={scrollDriven ? "true" : undefined}
      data-stagger={
        staggerIndex !== undefined ? String(staggerIndex % 3) : undefined
      }
      className={`reveal-element ${className ?? ""}`}
    >
      {children}
    </div>
  );
}
