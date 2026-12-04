"use client";

import { motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import { type ReactNode } from "react";

import { useNavigationSource } from "@/lib/animations/use-navigation-source";

const TRANSITION_EASE: [number, number, number, number] = [0.23, 1, 0.32, 1];

/**
 * Non-blocking GPU-composited route entrance transition (opacity + subtle
 * vertical offset). Avoids AnimatePresence mode="wait" so incoming routes render
 * immediately while M3 route progress handles in-flight navigation feedback.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const isNavigating = useNavigationSource();

  const shouldAnimate = isNavigating && !prefersReducedMotion;

  return (
    <motion.div
      key={pathname}
      className="w-full"
      initial={shouldAnimate ? { opacity: 0, y: 6 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={
        prefersReducedMotion
          ? { duration: 0.01 }
          : shouldAnimate
            ? { duration: 0.16, ease: TRANSITION_EASE }
            : { duration: 0 }
      }
    >
      {children}
    </motion.div>
  );
}
