"use client";

import { useCallback, useEffect, useRef } from "react";

import { observeElementReveal } from "./observe-reveal";

export interface UseBlurRevealOptions {
  threshold?: number;
  rootMargin?: string;
  once?: boolean;
  duration?: number;
  easing?: string;
  delay?: number;
}

/**
 * Attaches IntersectionObserver + animationend cleanup to trigger the pure CSS
 * @keyframes blur-reveal-in animation on #blur-reveal when entering the viewport.
 */
export function attachBlurReveal(
  node: HTMLElement,
  options: UseBlurRevealOptions = {},
): () => void {
  const {
    threshold = 0.15,
    rootMargin = "0px 0px -32px 0px",
    once = true,
    duration,
    easing,
    delay,
  } = options;

  const handleAnimationEnd = (event: AnimationEvent) => {
    if (event.target === node && event.animationName === "blur-reveal-in") {
      node.style.willChange = "auto";
    }
  };

  node.addEventListener("animationend", handleAnimationEnd);

  const stopObserving = observeElementReveal(node, {
    threshold,
    rootMargin,
    once,
    revealImmediatelyOnReducedMotion: false,
    onBeforeObserve: (el, reducedMotion) => {
      if (reducedMotion) return;
      if (duration !== undefined) {
        el.style.animationDuration = `${duration}ms`;
      }
      if (easing !== undefined) {
        el.style.animationTimingFunction = easing;
      }
      if (delay !== undefined) {
        el.style.animationDelay = `${delay}ms`;
      }
    },
    onHide: (el) => {
      el.style.willChange = "";
    },
    onFocusReveal: (el) => {
      el.style.animationDelay = "0ms";
    },
  });

  return () => {
    stopObserving();
    node.removeEventListener("animationend", handleAnimationEnd);
  };
}

/**
 * React ref callback hook that activates #blur-reveal on scroll via IntersectionObserver.
 */
export function useBlurReveal(
  options: UseBlurRevealOptions = {},
): (node: HTMLElement | null) => void {
  const { threshold, rootMargin, once, duration, easing, delay } = options;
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

      cleanupRef.current = attachBlurReveal(node, {
        threshold,
        rootMargin,
        once,
        duration,
        easing,
        delay,
      });
    },
    [threshold, rootMargin, once, duration, easing, delay],
  );
}
