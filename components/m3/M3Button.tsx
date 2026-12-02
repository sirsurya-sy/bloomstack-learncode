"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  type MouseEventHandler,
  type ReactNode,
} from "react";

import { M3Icon } from "./M3Icon";
import { isInternalHref, shouldHandleClientNavigation } from "./navigation";
import { useMaterialWebElement } from "./register";

export type M3ButtonVariant =
  | "filled"
  | "tonal"
  | "outlined"
  | "text"
  | "elevated";

const buttonRegistry = {
  filled: {
    tag: "md-filled-button",
    load: () => import("@material/web/button/filled-button.js"),
    fallbackClass:
      "bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]",
  },
  tonal: {
    tag: "md-filled-tonal-button",
    load: () => import("@material/web/button/filled-tonal-button.js"),
    fallbackClass:
      "bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]",
  },
  outlined: {
    tag: "md-outlined-button",
    load: () => import("@material/web/button/outlined-button.js"),
    fallbackClass:
      "border border-[var(--md-sys-color-outline)] text-[var(--md-sys-color-primary)]",
  },
  text: {
    tag: "md-text-button",
    load: () => import("@material/web/button/text-button.js"),
    fallbackClass: "text-[var(--md-sys-color-primary)]",
  },
  elevated: {
    tag: "md-elevated-button",
    load: () => import("@material/web/button/elevated-button.js"),
    fallbackClass:
      "bg-[var(--md-sys-color-surface-container-low)] text-[var(--md-sys-color-primary)] shadow-sm",
  },
} as const;

export interface M3ButtonProps {
  variant?: M3ButtonVariant;
  children: ReactNode;
  leadingIcon?: string;
  href?: string;
  target?: string;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
  onClick?: MouseEventHandler<HTMLElement>;
}

function RippleWrapper({
  className,
  disabled,
  children,
}: {
  className?: string;
  disabled?: boolean;
  children: ReactNode;
}) {
  const surfaceRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const triggerRipple = useCallback(
    (clientX: number, clientY: number) => {
      if (disabled) return;
      const el = surfaceRef.current;
      if (!el) return;
      if (
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }

      const rect = el.getBoundingClientRect();
      const hasPointerCoords = clientX > 0 || clientY > 0;
      const x = hasPointerCoords ? clientX - rect.left : rect.width / 2;
      const y = hasPointerCoords ? clientY - rect.top : rect.height / 2;
      const size = Math.max(rect.width, rect.height, 40) * 3;

      el.style.setProperty("--ripple-x", `${x}px`);
      el.style.setProperty("--ripple-y", `${y}px`);
      el.style.setProperty("--ripple-size", `${size}px`);
      delete el.dataset.rippling;
      void el.offsetWidth;
      el.dataset.rippling = "true";

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        if (surfaceRef.current) {
          delete surfaceRef.current.dataset.rippling;
        }
      }, 400);
    },
    [disabled],
  );

  return (
    <span
      ref={surfaceRef}
      className={`m3-ripple-surface shrink-0 ${className ?? ""}`}
      onPointerDownCapture={(event) => {
        triggerRipple(event.clientX, event.clientY);
      }}
    >
      {children}
    </span>
  );
}

export function M3Button({
  variant = "filled",
  children,
  leadingIcon,
  href,
  target,
  type = "button",
  disabled = false,
  className,
  ariaLabel,
  onClick,
}: M3ButtonProps) {
  const entry = buttonRegistry[variant];
  const defined = useMaterialWebElement(entry.tag, entry.load);
  const internalHref = isInternalHref(href);

  if (!defined) {
    const sharedFallback = `inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-sm font-medium transition-opacity ${entry.fallbackClass} ${disabled ? "pointer-events-none opacity-40" : ""}`;

    if (href) {
      if (internalHref && (!target || target === "_self")) {
        return (
          <RippleWrapper className={className} disabled={disabled}>
            <Link
              href={href}
              aria-label={ariaLabel}
              onClick={onClick}
              className={sharedFallback}
            >
              {leadingIcon ? <M3Icon slot="icon" name={leadingIcon} /> : null}
              <span>{children}</span>
            </Link>
          </RippleWrapper>
        );
      }

      return (
        <RippleWrapper className={className} disabled={disabled}>
          <a
            href={href}
            target={target}
            aria-label={ariaLabel}
            onClick={onClick}
            className={sharedFallback}
          >
            {leadingIcon ? <M3Icon slot="icon" name={leadingIcon} /> : null}
            <span>{children}</span>
          </a>
        </RippleWrapper>
      );
    }

    return (
      <RippleWrapper className={className} disabled={disabled}>
        <button
          type={type}
          disabled={disabled}
          aria-label={ariaLabel}
          onClick={onClick}
          className={sharedFallback}
        >
          {leadingIcon ? <M3Icon slot="icon" name={leadingIcon} /> : null}
          <span>{children}</span>
        </button>
      </RippleWrapper>
    );
  }

  return (
    <RippleWrapper className={className} disabled={disabled}>
      <DefinedM3Button
        tag={entry.tag}
        leadingIcon={leadingIcon}
        href={href}
        target={target}
        type={type}
        disabled={disabled}
        ariaLabel={ariaLabel}
        onClick={onClick}
      >
        {children}
      </DefinedM3Button>
    </RippleWrapper>
  );
}

function DefinedM3Button({
  tag: Tag,
  children,
  leadingIcon,
  href,
  target,
  type,
  disabled,
  className,
  ariaLabel,
  onClick,
}: Omit<M3ButtonProps, "variant"> & {
  tag: (typeof buttonRegistry)[M3ButtonVariant]["tag"];
}) {
  const router = useRouter();
  const hostRef = useRef<HTMLElement>(null);
  const internalHref = isInternalHref(href);

  return (
    <Tag
      ref={hostRef}
      href={href}
      target={target}
      type={href ? undefined : type === "submit" ? "button" : type}
      disabled={disabled || undefined}
      has-icon={leadingIcon ? true : undefined}
      aria-label={ariaLabel}
      className={`shrink-0 ${className ?? ""}`}
      onMouseEnter={() => {
        if (internalHref) router.prefetch(href);
      }}
      onFocus={() => {
        if (internalHref) router.prefetch(href);
      }}
      onClickCapture={(event) => {
        if (shouldHandleClientNavigation(event, href, target)) {
          onClick?.(event);
          if (!event.defaultPrevented) {
            event.preventDefault();
            if (event.target === hostRef.current) {
              event.stopPropagation();
            }
            router.push(href);
          }
        }
      }}
      onClick={(event) => {
        if (internalHref && (!target || target === "_self")) {
          return;
        }
        onClick?.(event);
        if (!href && type === "submit" && !event.defaultPrevented) {
          event.currentTarget.closest("form")?.requestSubmit();
        }
      }}
    >
      {leadingIcon ? <M3Icon slot="icon" name={leadingIcon} /> : null}
      {children}
    </Tag>
  );
}
