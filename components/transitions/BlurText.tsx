"use client";

import { Fragment, type CSSProperties } from "react";

import {
  useBlurReveal,
  type UseBlurRevealOptions,
} from "@/lib/animations/use-blur-reveal";

interface BlurTextProps extends UseBlurRevealOptions {
  text: string;
  as?: "h1" | "h2" | "h3" | "p";
  id?: string;
  className?: string;
}

/**
 * Staggered word-by-word blur-to-focus text reveal driven by IntersectionObserver
 * and pure CSS keyframes while preserving a single accessible heading label.
 */
export function BlurText({
  text,
  as: Tag = "h2",
  id,
  className,
  ...options
}: BlurTextProps) {
  const blurRef = useBlurReveal(options);
  const words = text.trim().split(/\s+/).filter(Boolean);

  return (
    <Tag
      id={id}
      ref={blurRef}
      aria-label={text}
      className={`blur-text ${className ?? ""}`}
    >
      {words.map((word, index) => (
        <Fragment key={`${index}-${word}`}>
          <span
            aria-hidden="true"
            className="blur-text-word"
            style={
              {
                "--blur-word-index": Math.min(index, 10),
              } as CSSProperties
            }
          >
            {word}
          </span>
          {index < words.length - 1 ? " " : ""}
        </Fragment>
      ))}
    </Tag>
  );
}
