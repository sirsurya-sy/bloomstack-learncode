import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { DashboardClient } from "@/components/learning/DashboardClient";
import { getSessionUser } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import { getUserDashboardSummary } from "@/lib/learning/dashboard-service";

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
    title: `${dictionary.dashboard.title} | ${dictionary.brand.name}`,
    robots: { index: false, follow: false },
  };
}

export default async function LearnerDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const user = await getSessionUser();
  if (!user) {
    redirect(
      `${localePath(locale, "/login")}?next=${encodeURIComponent(localePath(locale, "/dashboard"))}`,
    );
  }

  const [dictionary, summary] = await Promise.all([
    Promise.resolve(getDictionary(locale)),
    getUserDashboardSummary(user.id, locale),
  ]);

  return (
    <DashboardClient
      user={user}
      locale={locale}
      dictionary={dictionary}
      summary={summary}
    />
  );
}
