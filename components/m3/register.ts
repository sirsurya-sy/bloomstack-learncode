"use client";

import { useEffect, useSyncExternalStore } from "react";

const loadingCache = new Map<string, Promise<void>>();
const listeners = new Map<string, Set<() => void>>();

function subscribeTag(tagName: string, onStoreChange: () => void): () => void {
  let set = listeners.get(tagName);
  if (!set) {
    set = new Set();
    listeners.set(tagName, set);
  }
  set.add(onStoreChange);

  return () => {
    set?.delete(onStoreChange);
  };
}

function notifyTag(tagName: string): void {
  const set = listeners.get(tagName);
  if (!set) return;
  for (const listener of set) {
    listener();
  }
}

/**
 * Registers a @material/web custom element strictly on the client using
 * useSyncExternalStore so SSR and initial hydration stay deterministic.
 */
export function useMaterialWebElement(
  tagName: string,
  loader: () => Promise<unknown>,
): boolean {
  const defined = useSyncExternalStore(
    (onStoreChange) => subscribeTag(tagName, onStoreChange),
    () =>
      typeof window !== "undefined" &&
      "customElements" in window &&
      Boolean(window.customElements.get(tagName)),
    () => false,
  );

  useEffect(() => {
    if (typeof window === "undefined" || !("customElements" in window)) {
      return;
    }
    if (window.customElements.get(tagName)) {
      notifyTag(tagName);
      return;
    }

    let pending = loadingCache.get(tagName);
    if (!pending) {
      pending = loader().then(() => {
        notifyTag(tagName);
      });
      loadingCache.set(tagName, pending);
    } else {
      void pending.then(() => notifyTag(tagName));
    }
  }, [tagName, loader]);

  return defined;
}
