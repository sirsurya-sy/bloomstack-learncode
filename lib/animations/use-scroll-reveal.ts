"use client";

import { useCallback, useEffect, useRef } from "react";

export interface UseScrollRevealOptions {
  threshold?: number;
  rootMargin?: string;
  once?: boolean;
  duration?: number;
  easing?: string;
  delay?: number;
}

const DEFAULT_EASING = "cubic-bezier(0.23, 1, 0.32, 1)";

/**
 * Observes viewport intersection to reveal elements with a pure CSS
 * opacity/translateY entrance while respecting reduced-motion and keyboard focus.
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

      node.classList.add("reveal-element");

      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const revealNode = () => {
        node.dataset.revealed = "true";
        node.classList.add("is-revealed");
      };

      const hideNode = () => {
        delete node.dataset.revealed;
        node.classList.remove("is-revealed");
      };

      if (reducedMotion || typeof IntersectionObserver === "undefined") {
        node.style.transitionDelay = "0ms";
        revealNode();
        return;
      }

      node.style.transitionDuration = `${duration}ms`;
      node.style.transitionTimingFunction = easing;
      node.style.transitionDelay = `${delay}ms`;

      const handleFocusIn = () => {
        node.style.transitionDelay = "0ms";
        revealNode();
      };
      node.addEventListener("focusin", handleFocusIn);

      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              revealNode();
              if (once) {
                observer.unobserve(node);
                observer.disconnect();
              }
            } else if (!once) {
              hideNode();
            }
          }
        },
        { threshold, rootMargin },
      );

      observer.observe(node);

      cleanupRef.current = () => {
        observer.disconnect();
        node.removeEventListener("focusin", handleFocusIn);
      };
    },
    [threshold, rootMargin, once, duration, easing, delay],
  );
}
