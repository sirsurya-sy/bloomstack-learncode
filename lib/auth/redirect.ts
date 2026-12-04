import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";

/**
 * Validates that a post-authentication redirect stays on a safe internal path
 * and avoids looping back into login/register routes.
 */
export function sanitizeNextPath(
  rawNext: string | undefined,
  locale: Locale,
): string {
  const fallback = localePath(locale, "/dashboard");
  if (!rawNext) return fallback;

  const trimmed = rawNext.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    trimmed.includes("\u0000")
  ) {
    return fallback;
  }

  if (
    /^\/(en|id)\/(login|register)(?:[/?#]|$)/.test(trimmed) ||
    /^\/(login|register)(?:[/?#]|$)/.test(trimmed)
  ) {
    return fallback;
  }

  return trimmed;
}
