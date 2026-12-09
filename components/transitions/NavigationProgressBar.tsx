"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { M3LinearProgress } from "@/components/m3";

function NavigationProgressBarInner({ ariaLabel }: { ariaLabel: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname ?? ""}?${searchParams?.toString() ?? ""}`;

  const [pendingRouteKey, setPendingRouteKey] = useState<string | null>(null);
  const navigating = pendingRouteKey !== null && pendingRouteKey === routeKey;

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest<HTMLElement>(
        "a[href], md-filled-button[href], md-filled-tonal-button[href], md-outlined-button[href], md-text-button[href], md-elevated-button[href], md-icon-button[href], md-list-item[href]",
      );
      if (!anchor) return;
      const linkTarget = anchor.getAttribute("target");
      if (linkTarget && linkTarget !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || !rawHref.startsWith("/") || rawHref.startsWith("//")) {
        return;
      }

      try {
        const dest = new URL(rawHref, window.location.origin);
        if (dest.origin !== window.location.origin) return;
        const currentFull = `${window.location.pathname}${window.location.search}`;
        const destFull = `${dest.pathname}${dest.search}`;
        if (currentFull === destFull) return;
        setPendingRouteKey(routeKey);
      } catch {
        // Ignore malformed URLs cleanly.
      }
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [routeKey]);

  useEffect(() => {
    if (!navigating) return;
    const safetyReset = window.setTimeout(() => setPendingRouteKey(null), 5000);
    return () => window.clearTimeout(safetyReset);
  }, [navigating]);

  if (!navigating) return null;

  return (
    <div
      data-testid="route-navigation-progress"
      className="pointer-events-none fixed inset-x-0 top-0 z-50"
    >
      <M3LinearProgress
        indeterminate
        variant="wavy"
        ariaLabel={ariaLabel}
        className="rounded-none"
      />
    </div>
  );
}

export function NavigationProgressBar({ ariaLabel }: { ariaLabel: string }) {
  return (
    <Suspense fallback={null}>
      <NavigationProgressBarInner ariaLabel={ariaLabel} />
    </Suspense>
  );
}
