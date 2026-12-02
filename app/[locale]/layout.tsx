import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { LocaleHtmlLang } from "@/components/learning/LocaleHtmlLang";
import { isSupportedLocale, supportedLocales } from "@/lib/i18n/locales";

export function generateStaticParams() {
  return supportedLocales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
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

  return (
    <div lang={locale}>
      <LocaleHtmlLang locale={locale} />
      {children}
    </div>
  );
}
