"use client";

import type { ReactNode } from "react";

import {
  useBlurReveal,
  type UseBlurRevealOptions,
} from "@/lib/animations/use-blur-reveal";

interface BlurRevealProps extends UseBlurRevealOptions {
  children: ReactNode;
  id?: string;
  className?: string;
}

/**
 * Client wrapper attaching IntersectionObserver to trigger the pure CSS
 * #blur-reveal @keyframes animation when scrolled into view.
 */
export function BlurReveal({
  children,
  id = "blur-reveal",
  className,
  ...options
}: BlurRevealProps) {
  const blurRevealRef = useBlurReveal(options);

  return (
    <div id={id} ref={blurRevealRef} className={className}>
      {children}
    </div>
  );
}
