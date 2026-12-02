import { notFound } from "next/navigation";

import { AdminPathsClient } from "@/components/admin/AdminPathsClient";
import { getContentRepository } from "@/db/repositories";
import { requireServerPermission } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale } from "@/lib/i18n/locales";

export const dynamic = "force-dynamic";

export default async function AdminPathsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const user = await requireServerPermission("content:read_drafts");
  const dictionary = getDictionary(locale);
  const workspace = await getContentRepository().listAdminWorkspaceData(
    user.role,
  );

  return (
    <AdminPathsClient
      dictionary={dictionary}
      actorRole={user.role}
      lessons={workspace.lessons}
      paths={workspace.learningPaths}
    />
  );
}
