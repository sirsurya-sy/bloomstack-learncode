"use client";

import "lenis/dist/lenis.css";

import type { LenisOptions } from "lenis";
import { ReactLenis, type LenisRef } from "lenis/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

const SMOOTH_SCROLL_OPTIONS: LenisOptions = {
  lerp: 0.16,
  smoothWheel: true,
  wheelMultiplier: 0.95,
  touchMultiplier: 1,
  autoRaf: true,
  anchors: { offset: -80 },
  allowNestedScroll: true,
  stopInertiaOnNavigate: true,
  respectReducedMotion: true,
  prevent: (node) =>
    Boolean(
      node.closest(
        '.monaco-editor, [data-lenis-prevent], [role="menu"], [role="dialog"], md-dialog',
      ),
    ),
};

/**
 * Provides silky-smooth inertial scrolling via Lenis across public routes while
 * keeping nested editors, consoles, drawers, anchor offsets, and reduced-motion crisp.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const lenisRef = useRef<LenisRef>(null);
  const pathname = usePathname();

  useEffect(() => {
    const lenis = lenisRef.current?.lenis;
    if (!lenis) return;

    lenis.reset();
    const frameId = window.requestAnimationFrame(() => {
      lenis.resize();
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [pathname]);

  return (
    <ReactLenis ref={lenisRef} root options={SMOOTH_SCROLL_OPTIONS}>
      {children}
    </ReactLenis>
  );
}
