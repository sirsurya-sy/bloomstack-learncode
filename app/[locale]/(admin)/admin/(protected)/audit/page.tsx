import { notFound } from "next/navigation";

import { M3Card } from "@/components/m3";
import { getContentRepository } from "@/db/repositories";
import { requireAdminPageAccess } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale } from "@/lib/i18n/locales";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const user = await requireAdminPageAccess(locale, "audit:read");
  if (!user) return null;
  const dictionary = getDictionary(locale);
  const logs = await getContentRepository().listAuditLogs(user.role);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="md-typescale-headline-medium">
          {dictionary.admin.auditTitle}
        </h1>
        <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
          {dictionary.admin.auditSubtitle}
        </p>
      </div>

      {logs.length === 0 ? (
        <M3Card variant="outlined" className="p-6">
          <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
            {dictionary.admin.auditEmpty}
          </p>
        </M3Card>
      ) : (
        <div className="space-y-3">
          {logs.map((entry) => (
            <M3Card key={entry.id} variant="outlined" className="space-y-1 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="rounded-full bg-[var(--md-sys-color-secondary-container)] px-2.5 py-0.5 font-medium text-[var(--md-sys-color-on-secondary-container)]">
                  {entry.action}
                </span>
                <span className="text-[var(--md-sys-color-on-surface-variant)]">
                  {entry.createdAt}
                </span>
              </div>
              <p className="md-typescale-body-medium font-medium">
                {entry.actorId} ({entry.actorRole}) → {entry.entityType}:{" "}
                {entry.entityId}
              </p>
              <pre className="overflow-x-auto text-xs text-[var(--md-sys-color-on-surface-variant)]">
                {JSON.stringify(entry.metadata)}
              </pre>
            </M3Card>
          ))}
        </div>
      )}
    </div>
  );
}
