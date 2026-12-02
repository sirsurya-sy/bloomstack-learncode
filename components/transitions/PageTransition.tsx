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
 * Coordinates smooth route handoffs across public pages without swipe clipping,
 * letting each page's fade-up reveal choreography lead cleanly.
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
        className="w-full"
        initial={shouldAnimate ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        exit={
          prefersReducedMotion
            ? { opacity: 0, transition: { duration: 0.01 } }
            : {
                opacity: 0,
                transition: { duration: 0.16, ease: TRANSITION_EASE },
              }
        }
        transition={
          shouldAnimate
            ? { duration: 0.25, ease: TRANSITION_EASE }
            : { duration: 0 }
        }
      >
        <FrozenRouter>{children}</FrozenRouter>
      </motion.div>
    </AnimatePresence>
  );
}
