import type { MouseEvent } from "react";

/**
 * Returns true when an href targets an internal App Router route rather than
 * an external origin, custom protocol, or same-page hash anchor.
 */
export function isInternalHref(href?: string): href is string {
  return Boolean(href && href.startsWith("/") && !href.startsWith("//"));
}

/**
 * Checks whether a click on an internal anchor/web-component link should be
 * handled with client-side SPA routing instead of a browser full-page navigation.
 */
export function shouldHandleClientNavigation(
  event: Pick<
    MouseEvent<HTMLElement>,
    "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey" | "defaultPrevented"
  >,
  href?: string,
  target?: string,
): href is string {
  if (!isInternalHref(href)) return false;
  if (target && target !== "_self") return false;
  if (event.defaultPrevented || event.button !== 0) return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return false;
  }
  return true;
}
