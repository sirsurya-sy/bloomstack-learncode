import { notFound } from "next/navigation";

import { AdminLessonEditorClient } from "@/components/admin/AdminLessonEditorClient";
import { getContentRepository } from "@/db/repositories";
import { requireAdminPageAccess } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale } from "@/lib/i18n/locales";

export const dynamic = "force-dynamic";

export default async function AdminNewLessonPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const user = await requireAdminPageAccess(locale, "content:write_draft");
  if (!user) return null;
  const dictionary = getDictionary(locale);
  const workspace = await getContentRepository().listAdminWorkspaceData(
    user.role,
  );

  return (
    <AdminLessonEditorClient
      mode="create"
      locale={locale}
      dictionary={dictionary}
      actorRole={user.role}
      technologies={workspace.technologies}
      categories={workspace.categories}
    />
  );
}
