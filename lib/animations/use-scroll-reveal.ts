"use client";

import { useCallback, useEffect, useRef } from "react";

import { observeElementReveal } from "./observe-reveal";

export interface UseScrollRevealOptions {
  threshold?: number;
  rootMargin?: string;
  once?: boolean;
  duration?: number;
  easing?: string;
  delay?: number;
  scrollDriven?: boolean;
}

const DEFAULT_EASING = "cubic-bezier(0.23, 1, 0.32, 1)";

/**
 * Observes viewport intersection to reveal elements with a pure CSS entrance
 * (fade-up or blur-to-focus) while respecting reduced-motion and keyboard focus.
 */
export function useScrollReveal(
  options: UseScrollRevealOptions = {},
): (node: HTMLElement | null) => void {
  const {
    threshold = 0.15,
    rootMargin = "0px 0px -40px 0px",
    once = true,
    duration = 500,
    easing = DEFAULT_EASING,
    delay = 0,
    scrollDriven = false,
  } = options;

  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  return useCallback(
    (node: HTMLElement | null) => {
      cleanupRef.current?.();
      cleanupRef.current = null;

      if (!node) return;

      const supportsViewTimeline =
        scrollDriven &&
        typeof CSS !== "undefined" &&
        typeof CSS.supports === "function" &&
        CSS.supports("animation-timeline: view()");

      cleanupRef.current = observeElementReveal(node, {
        threshold,
        rootMargin,
        once,
        revealImmediatelyOnReducedMotion: true,
        baseClassName: "reveal-element",
        onBeforeObserve: (el, reducedMotion) => {
          if (
            reducedMotion ||
            supportsViewTimeline ||
            typeof IntersectionObserver === "undefined"
          ) {
            el.style.transitionDelay = "0ms";
            return;
          }
          el.style.transitionDuration = `${duration}ms`;
          el.style.transitionTimingFunction = easing;
          el.style.transitionDelay = `${delay}ms`;
        },
        onFocusReveal: (el) => {
          el.style.transitionDelay = "0ms";
        },
      });
    },
    [threshold, rootMargin, once, duration, easing, delay, scrollDriven],
  );
}
