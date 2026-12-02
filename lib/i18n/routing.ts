import { isSupportedLocale, type Locale } from "./locales";

/**
 * Builds a locale-prefixed path without double slashes.
 */
export function localePath(locale: Locale, subpath: string = "/"): string {
  const trimmed = subpath.trim();
  if (!trimmed || trimmed === "/") {
    return `/${locale}`;
  }
  const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `/${locale}${normalized}`;
}

/**
 * Replaces the leading locale segment in a URL path while preserving
 * query parameters and hash fragments.
 */
export function switchLocalePath(
  currentUrl: string,
  targetLocale: Locale,
): string {
  const hashIdx = currentUrl.indexOf("#");
  const withoutHash = hashIdx >= 0 ? currentUrl.slice(0, hashIdx) : currentUrl;
  const hash = hashIdx >= 0 ? currentUrl.slice(hashIdx) : "";

  const queryIdx = withoutHash.indexOf("?");
  const pathname = queryIdx >= 0 ? withoutHash.slice(0, queryIdx) : withoutHash;
  const query = queryIdx >= 0 ? withoutHash.slice(queryIdx) : "";

  const segments = pathname.split("/").filter(Boolean);
  if (segments.length > 0 && isSupportedLocale(segments[0])) {
    segments.shift();
  }

  const rest = segments.length > 0 ? `/${segments.join("/")}` : "";
  return `/${targetLocale}${rest}${query}${hash}`;
}
