"use client";

import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "framer-motion";
import { LayoutRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { usePathname } from "next/navigation";
import { useContext, useState, type ReactNode } from "react";

import { useNavigationSource } from "@/lib/animations/use-navigation-source";

const TRANSITION_EASE: [number, number, number, number] = [0.23, 1, 0.32, 1];

function FrozenRouter({ children }: { children: ReactNode }) {
  const isPresent = useIsPresent();
  const context = useContext(LayoutRouterContext);
  const [snapshot] = useState(context);

  const value = isPresent ? context : snapshot;

  return (
    <LayoutRouterContext.Provider value={value}>
      {children}
    </LayoutRouterContext.Provider>
  );
}

/**
 * Animates client-side route transitions inside the public layout with a
 * smooth bottom-to-top reveal on entry and quick fade on exit, bypassing
 * initial page loads, reloads, and reduced-motion preferences.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  const isNavigating = useNavigationSource();
  const prefersReducedMotion = useReducedMotion();

  const shouldAnimate = isNavigating && !prefersReducedMotion;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        initial={
          shouldAnimate
            ? { opacity: 0, clipPath: "inset(100% 0% 0% 0%)" }
            : false
        }
        animate={
          prefersReducedMotion
            ? { opacity: 1 }
            : {
                opacity: 1,
                clipPath: "inset(0% 0% 0% 0%)",
                transitionEnd: { clipPath: "none" },
              }
        }
        exit={
          prefersReducedMotion
            ? { opacity: 0, transition: { duration: 0.01 } }
            : {
                opacity: 0,
                transition: { duration: 0.2, ease: TRANSITION_EASE },
              }
        }
        transition={
          shouldAnimate
            ? { duration: 0.4, ease: TRANSITION_EASE }
            : { duration: 0 }
        }
      >
        <FrozenRouter>{children}</FrozenRouter>
      </motion.div>
    </AnimatePresence>
  );
}
