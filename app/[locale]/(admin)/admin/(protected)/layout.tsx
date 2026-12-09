import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AdminShell } from "@/components/admin/AdminShell";
import { M3Button, M3Card } from "@/components/m3";
import { PageTransition } from "@/components/transitions/PageTransition";
import { SmoothScroll } from "@/components/transitions/SmoothScroll";
import { getSessionUser } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import { hasPermission } from "@/lib/permissions/rbac";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function ProtectedAdminLayout({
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
  const user = await getSessionUser();

  if (!user) {
    redirect(localePath(locale, "/admin/login"));
  }

  if (!hasPermission(user.role, "content:read_drafts")) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[var(--md-sys-color-background)] p-6">
        <M3Card variant="outlined" className="max-w-md space-y-4 p-6">
          <h1 className="md-typescale-headline-small">
            {dictionary.admin.unauthorizedTitle}
          </h1>
          <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
            {dictionary.admin.unauthorizedBody}
          </p>
          <M3Button variant="filled" href={localePath(locale, "/")}>
            {dictionary.admin.navPublicSite}
          </M3Button>
        </M3Card>
      </main>
    );
  }

  return (
    <SmoothScroll>
      <AdminShell locale={locale} dictionary={dictionary} user={user}>
        <PageTransition>{children}</PageTransition>
      </AdminShell>
    </SmoothScroll>
  );
}
