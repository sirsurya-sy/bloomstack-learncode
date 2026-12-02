import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { PublicShell } from "@/components/learning/PublicShell";
import { PageTransition } from "@/components/transitions/PageTransition";
import { SmoothScroll } from "@/components/transitions/SmoothScroll";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale } from "@/lib/i18n/locales";

export default async function PublicLocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);

  return (
    <SmoothScroll>
      <PublicShell locale={locale} dictionary={dictionary}>
        <PageTransition>{children}</PageTransition>
      </PublicShell>
    </SmoothScroll>
  );
}
