import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { AdminLoginClient } from "@/components/admin/AdminLoginClient";
import { getSessionUser } from "@/lib/auth/session";
import { localDevPersonas } from "@/lib/auth/types";
import { getServerEnv } from "@/lib/env";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import { hasPermission } from "@/lib/permissions/rbac";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const user = await getSessionUser();
  if (user && hasPermission(user.role, "content:read_drafts")) {
    redirect(localePath(locale, "/admin"));
  }

  const env = getServerEnv();
  const dictionary = getDictionary(locale);

  return (
    <AdminLoginClient
      locale={locale}
      dictionary={dictionary}
      authMode={env.AUTH_MODE}
      personas={env.AUTH_MODE === "local-dev" ? localDevPersonas : []}
    />
  );
}
