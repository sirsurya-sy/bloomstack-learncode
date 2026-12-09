import { notFound } from "next/navigation";

import { AdminLessonEditorClient } from "@/components/admin/AdminLessonEditorClient";
import { getContentRepository } from "@/db/repositories";
import { requireAdminPageAccess } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale, type Locale } from "@/lib/i18n/locales";
import type {
  CodeExampleRecord,
  LessonRevisionRecord,
  LessonTranslationRecord,
} from "@/lib/validation/content";

export const dynamic = "force-dynamic";

export default async function AdminEditLessonPage({
  params,
}: {
  params: Promise<{ locale: string; lessonId: string }>;
}) {
  const { locale, lessonId } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const user = await requireAdminPageAccess(locale, "content:read_drafts");
  if (!user) return null;
  const dictionary = getDictionary(locale);
  const repo = getContentRepository();
  const workspace = await repo.listAdminWorkspaceData(user.role);

  const lesson = workspace.lessons.find((l) => l.id === lessonId);
  if (!lesson) {
    notFound();
  }

  const lessonTranslations = workspace.translations.filter(
    (tr) => tr.lessonId === lesson.id,
  );
  const translationsByLocale: Partial<Record<Locale, LessonTranslationRecord>> =
    {};
  const revisionsByTranslationId: Record<string, LessonRevisionRecord[]> = {};
  const examplesByTranslationId: Record<string, CodeExampleRecord[]> = {};

  for (const tr of lessonTranslations) {
    translationsByLocale[tr.locale] = tr;
    revisionsByTranslationId[tr.id] = await repo.listTranslationRevisions(
      tr.id,
      user.role,
    );
    examplesByTranslationId[tr.id] = workspace.codeExamples.filter(
      (ex) => ex.lessonTranslationId === tr.id,
    );
  }

  return (
    <AdminLessonEditorClient
      mode="edit"
      locale={locale}
      dictionary={dictionary}
      actorRole={user.role}
      technologies={workspace.technologies}
      categories={workspace.categories}
      lesson={lesson}
      translationsByLocale={translationsByLocale}
      revisionsByTranslationId={revisionsByTranslationId}
      examplesByTranslationId={examplesByTranslationId}
    />
  );
}
