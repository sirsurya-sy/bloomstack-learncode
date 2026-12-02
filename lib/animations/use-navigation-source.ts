"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

import { isInternalHref } from "@/components/m3/navigation";

const listeners = new Set<() => void>();
let clientNavigating = false;
let initialPathname: string | null = null;
let clickListenerAttached = false;

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

function isRootPathname(path: string): boolean {
  const normalized = path.replace(/\/+$/, "") || "/";
  return normalized === "/" || normalized === "/en" || normalized === "/id";
}

function readNavigationType(): string | undefined {
  if (typeof performance === "undefined") return undefined;
  const entries = performance.getEntriesByType("navigation");
  const navEntry = entries[0] as PerformanceNavigationTiming | undefined;
  return navEntry?.type;
}

function attachGlobalClickListener(): void {
  if (clickListenerAttached || typeof document === "undefined") return;
  clickListenerAttached = true;

  document.addEventListener(
    "click",
    (event) => {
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

      const href = anchor.getAttribute("href") ?? undefined;
      const linkTarget = anchor.getAttribute("target");
      if (linkTarget && linkTarget !== "_self") return;
      if (!isInternalHref(href)) return;

      const nextPath = href.split(/[?#]/)[0] || "/";
      const currentPath = window.location.pathname || "/";
      if (nextPath !== currentPath && !clientNavigating) {
        clientNavigating = true;
        notifyListeners();
      }
    },
    true,
  );
}

function subscribeNavigationSource(listener: () => void): () => void {
  listeners.add(listener);
  attachGlobalClickListener();

  if (initialPathname === null && typeof window !== "undefined") {
    initialPathname = window.location.pathname || "/";
  }

  const onPopState = () => {
    if (!clientNavigating) {
      clientNavigating = true;
      notifyListeners();
    }
  };
  window.addEventListener("popstate", onPopState);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", onPopState);
  };
}

function getNavigationSnapshot(currentPathname: string): boolean {
  if (typeof window === "undefined") return false;
  if (clientNavigating) return true;

  const navType = readNavigationType();
  if (navType === "reload") {
    if (initialPathname !== null && currentPathname !== initialPathname) {
      return true;
    }
    return false;
  }

  if (initialPathname !== null && currentPathname !== initialPathname) {
    return true;
  }

  const pathname = window.location.pathname || "/";
  if (isRootPathname(pathname) && document.referrer === "") {
    return false;
  }

  return false;
}

/**
 * Detects whether the current route arrived via client-side navigation rather
 * than a direct visit, browser reload, or root entry without referrer.
 */
export function useNavigationSource(): boolean {
  const pathname = usePathname() || "/";
  const router = useRouter();

  const isNavigating = useSyncExternalStore(
    subscribeNavigationSource,
    () => getNavigationSnapshot(pathname),
    () => false,
  );

  useEffect(() => {
    if (initialPathname === null) {
      initialPathname = pathname;
      try {
        const currentState =
          window.history.state && typeof window.history.state === "object"
            ? window.history.state
            : {};
        if (!("__bloomEntry" in currentState)) {
          window.history.replaceState(
            { ...currentState, __bloomEntry: pathname },
            "",
          );
        }
      } catch {
        // Ignore restricted History API environments.
      }
      return;
    }

    if (pathname !== initialPathname && !clientNavigating) {
      clientNavigating = true;
      notifyListeners();
    }
  }, [pathname, router]);

  return isNavigating;
}
