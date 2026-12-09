import type { MouseEvent } from "react";

import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";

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

export function normalizePathname(pathname: string): string {
  const withoutQuery = pathname.split(/[?#]/)[0] ?? "/";
  const trimmed = withoutQuery.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

export function isRouteActive(pathname: string, href: string): boolean {
  const current = normalizePathname(pathname);
  const target = normalizePathname(href);
  return current === target || current.startsWith(`${target}/`);
}

export interface AdminNavActiveState {
  queue: boolean;
  newLesson: boolean;
  paths: boolean;
  audit: boolean;
}

/**
 * Resolves exact sidebar active marks for Admin CMS routes so `/admin/lessons/new`
 * highlights only "New Lesson" while `/admin` and `/admin/lessons/[id]` highlight
 * "Editorial Queue".
 */
export function getAdminNavActiveState(
  pathname: string,
  locale: Locale,
): AdminNavActiveState {
  const current = normalizePathname(pathname);
  const queueHref = normalizePathname(localePath(locale, "/admin"));
  const newLessonHref = normalizePathname(
    localePath(locale, "/admin/lessons/new"),
  );
  const pathsHref = normalizePathname(localePath(locale, "/admin/paths"));
  const auditHref = normalizePathname(localePath(locale, "/admin/audit"));

  const newLesson = isRouteActive(current, newLessonHref);
  const paths = isRouteActive(current, pathsHref);
  const audit = isRouteActive(current, auditHref);
  const queue =
    current === queueHref ||
    (current.startsWith(`${queueHref}/lessons/`) && !newLesson);

  return {
    queue,
    newLesson,
    paths,
    audit,
  };
}
