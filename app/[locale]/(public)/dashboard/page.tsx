import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { DashboardClient } from "@/components/learning/DashboardClient";
import { PageLoadingState } from "@/components/ui/PageLoadingState";
import { getSessionUser } from "@/lib/auth/session";
import type { AuthUser } from "@/lib/auth/types";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale, type Locale } from "@/lib/i18n/locales";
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

async function DashboardSummaryStream({
  user,
  locale,
  dictionary,
}: {
  user: AuthUser;
  locale: Locale;
  dictionary: Dictionary;
}) {
  const summary = await getUserDashboardSummary(user.id, locale);
  return (
    <DashboardClient
      user={user}
      locale={locale}
      dictionary={dictionary}
      summary={summary}
    />
  );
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

  const dictionary = getDictionary(locale);

  return (
    <Suspense
      fallback={
        <PageLoadingState
          kind="dashboard"
          title={dictionary.loading.dashboardTitle}
        />
      }
    >
      <DashboardSummaryStream
        user={user}
        locale={locale}
        dictionary={dictionary}
      />
    </Suspense>
  );
}
