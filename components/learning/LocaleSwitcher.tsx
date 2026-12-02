"use client";

import { usePathname, useSearchParams } from "next/navigation";

import { M3Button } from "@/components/m3";
import type { Locale } from "@/lib/i18n/locales";
import { switchLocalePath } from "@/lib/i18n/routing";

export function LocaleSwitcher({
  locale,
  switchLabel,
  englishName,
  indonesianName,
}: {
  locale: Locale;
  switchLabel: string;
  englishName: string;
  indonesianName: string;
}) {
  const pathname = usePathname() || `/${locale}`;
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const fullPath = query ? `${pathname}?${query}` : pathname;

  const targetLocale: Locale = locale === "en" ? "id" : "en";
  const targetHref = switchLocalePath(fullPath, targetLocale);
  const targetLabel = targetLocale === "id" ? indonesianName : englishName;

  return (
    <M3Button
      variant="outlined"
      href={targetHref}
      leadingIcon="translate"
      ariaLabel={`${switchLabel}: ${targetLabel}`}
    >
      {targetLocale.toUpperCase()}
    </M3Button>
  );
}
