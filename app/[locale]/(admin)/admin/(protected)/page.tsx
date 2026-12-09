import { notFound } from "next/navigation";

import { AdminQueueClient } from "@/components/admin/AdminQueueClient";
import { getContentRepository } from "@/db/repositories";
import { requireAdminPageAccess } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale } from "@/lib/i18n/locales";

export const dynamic = "force-dynamic";

export default async function AdminQueuePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const user = await requireAdminPageAccess(locale, "content:read_drafts");
  if (!user) return null;
  const dictionary = getDictionary(locale);
  const items = await getContentRepository().listAdminLessons(user.role);

  return (
    <AdminQueueClient
      locale={locale}
      dictionary={dictionary}
      actorRole={user.role}
      items={items}
    />
  );
}
