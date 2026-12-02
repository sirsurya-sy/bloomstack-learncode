"use client";

import type { ReactNode } from "react";

import {
  useScrollReveal,
  type UseScrollRevealOptions,
} from "@/lib/animations/use-scroll-reveal";

interface ScrollRevealProps extends UseScrollRevealOptions {
  children: ReactNode;
  className?: string;
}

/**
 * Client wrapper attaching useScrollReveal ref callback to server-rendered sections and cards.
 */
export function ScrollReveal({
  children,
  className,
  ...options
}: ScrollRevealProps) {
  const revealRef = useScrollReveal(options);

  return (
    <div
      ref={revealRef}
      className={`reveal-element ${className ?? ""}`}
    >
      {children}
    </div>
  );
}
