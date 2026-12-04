import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { LearnerAuthClient } from "@/components/learning/LearnerAuthClient";
import { sanitizeNextPath } from "@/lib/auth/redirect";
import { getSessionUser } from "@/lib/auth/session";
import { localDevPersonas } from "@/lib/auth/types";
import { getServerEnv } from "@/lib/env";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale } from "@/lib/i18n/locales";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const dictionary = getDictionary(locale);
  return {
    title: `${dictionary.auth.loginTitle} | ${dictionary.brand.name}`,
    robots: { index: false, follow: false },
  };
}

export default async function LearnerLoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const query = await searchParams;
  const nextPath = sanitizeNextPath(query.next, locale);
  const user = await getSessionUser();
  if (user) {
    redirect(nextPath);
  }

  const env = getServerEnv();
  const dictionary = getDictionary(locale);
  const sortedPersonas =
    env.AUTH_MODE === "local-dev"
      ? [...localDevPersonas].sort((a, b) =>
          a.role === "user" ? -1 : b.role === "user" ? 1 : 0,
        )
      : [];

  return (
    <LearnerAuthClient
      mode="login"
      locale={locale}
      dictionary={dictionary}
      authMode={env.AUTH_MODE}
      personas={sortedPersonas}
      nextPath={nextPath}
    />
  );
}
