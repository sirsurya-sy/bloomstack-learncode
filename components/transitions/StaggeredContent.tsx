"use client";

import { motion, useReducedMotion, type Variants } from "framer-motion";
import { Children, type ReactNode } from "react";

const STANDARD_EASE: [number, number, number, number] = [0.23, 1, 0.32, 1];

export interface StaggeredContentProps {
  children: ReactNode | ReactNode[];
  delayPerItem?: number;
  baseDelay?: number;
  variant?: "fadeUp" | "slideLeft" | "fade";
  duration?: number;
  className?: string;
}

/**
 * Orchestrates staggered child entrance using Framer Motion variants while
 * collapsing delays and offsets when reduced motion is preferred.
 */
export function StaggeredContent({
  children,
  delayPerItem = 0.1,
  baseDelay = 0.1,
  variant = "fadeUp",
  duration = 0.5,
  className,
}: StaggeredContentProps) {
  const prefersReducedMotion = useReducedMotion();
  const items = Children.toArray(children);

  const containerVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        delayChildren: prefersReducedMotion ? 0 : baseDelay,
        staggerChildren: prefersReducedMotion ? 0 : delayPerItem,
      },
    },
  };

  const hiddenState = prefersReducedMotion
    ? { opacity: 1, x: 0, y: 0 }
    : variant === "slideLeft"
      ? { opacity: 0, x: -16, y: 0 }
      : variant === "fade"
        ? { opacity: 0, x: 0, y: 0 }
        : { opacity: 0, x: 0, y: 24 };

  const itemVariants: Variants = {
    hidden: hiddenState,
    visible: {
      opacity: 1,
      x: 0,
      y: 0,
      transition: {
        duration: prefersReducedMotion ? 0 : duration,
        ease: STANDARD_EASE,
      },
    },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial={prefersReducedMotion ? false : "hidden"}
      animate="visible"
      className={className}
    >
      {items.map((child, index) => (
        <motion.div key={index} variants={itemVariants}>
          {child}
        </motion.div>
      ))}
    </motion.div>
  );
}

export interface LessonMotionBlockProps {
  children: ReactNode;
  delay?: number;
  duration?: number;
  variant?: "instant" | "fadeUp" | "fade";
  className?: string;
}

/**
 * Animated slot wrapper used to sequence individual beats on lesson pages.
 */
export function LessonMotionBlock({
  children,
  delay = 0.1,
  duration = 0.5,
  variant = "fadeUp",
  className,
}: LessonMotionBlockProps) {
  const prefersReducedMotion = useReducedMotion();

  if (variant === "instant" || prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  const blockVariants: Variants = {
    hidden:
      variant === "fade"
        ? { opacity: 0 }
        : { opacity: 0, y: 24 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration,
        delay,
        ease: STANDARD_EASE,
      },
    },
  };

  return (
    <motion.div
      variants={blockVariants}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface MdxHeadingRevealProps {
  as: "h2" | "h3";
  id: string;
  className: string;
  index: number;
  children: ReactNode;
}

/**
 * Staggered fade-in wrapper for MDX h2/h3 headings inside lesson content (50ms step).
 */
export function MdxHeadingReveal({
  as,
  id,
  className,
  index,
  children,
}: MdxHeadingRevealProps) {
  const prefersReducedMotion = useReducedMotion();
  const Tag = as === "h2" ? motion.h2 : motion.h3;

  return (
    <Tag
      id={id}
      className={className}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : {
              duration: 0.5,
              delay: 0.25 + Math.min(index, 12) * 0.06,
              ease: STANDARD_EASE,
            }
      }
    >
      {children}
    </Tag>
  );
}
