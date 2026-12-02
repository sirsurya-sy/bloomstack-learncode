"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { AdminLessonItem } from "@/db/repositories/content-repository";
import {
  M3Button,
  M3Card,
  M3ChipSet,
  M3Dialog,
  M3FilterChip,
  M3Snackbar,
} from "@/components/m3";
import {
  canTransitionStatus,
  type ContentStatus,
} from "@/lib/content/workflow";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import type { Role } from "@/lib/permissions/rbac";

export function AdminQueueClient({
  locale,
  dictionary,
  actorRole,
  items,
}: {
  locale: Locale;
  dictionary: Dictionary;
  actorRole: Role;
  items: readonly AdminLessonItem[];
}) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<ContentStatus | "all">("all");
  const [localeFilter, setLocaleFilter] = useState<Locale | "all">("all");
  const [pendingAction, setPendingAction] = useState<{
    translationId: string;
    toStatus: ContentStatus;
    title: string;
  } | null>(null);
  const [snackMessage, setSnackMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const statusLabels: Record<ContentStatus, string> = {
    draft: dictionary.admin.statusDraft,
    in_review: dictionary.admin.statusInReview,
    published: dictionary.admin.statusPublished,
    archived: dictionary.admin.statusArchived,
  };

  const filtered = items.filter((item) => {
    if (statusFilter !== "all" && item.translation.status !== statusFilter) {
      return false;
    }
    if (localeFilter !== "all" && item.translation.locale !== localeFilter) {
      return false;
    }
    return true;
  });

  async function executeTransition(
    translationId: string,
    toStatus: ContentStatus,
  ) {
    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/admin/translations/${encodeURIComponent(translationId)}/transition`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ toStatus }),
        },
      );
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setSnackMessage(data.error ?? dictionary.admin.actionError);
        return;
      }
      setSnackMessage(dictionary.admin.transitionSuccess);
      router.refresh();
    } catch {
      setSnackMessage(dictionary.admin.actionError);
    } finally {
      setSubmitting(false);
      setPendingAction(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="md-typescale-headline-medium">
            {dictionary.admin.queueTitle}
          </h1>
          <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
            {dictionary.admin.queueSubtitle}
          </p>
        </div>

        <M3Button
          variant="filled"
          href={localePath(locale, "/admin/lessons/new")}
          leadingIcon="add"
        >
          {dictionary.admin.navNewLesson}
        </M3Button>
      </div>

      <div className="flex flex-wrap gap-4">
        <M3ChipSet ariaLabel={dictionary.admin.filterStatus}>
          <M3FilterChip
            label={dictionary.admin.statusAll}
            selected={statusFilter === "all"}
            onSelectedChange={() => setStatusFilter("all")}
          />
          {(["draft", "in_review", "published", "archived"] as const).map(
            (st) => (
              <M3FilterChip
                key={st}
                label={statusLabels[st]}
                selected={statusFilter === st}
                onSelectedChange={(sel) => setStatusFilter(sel ? st : "all")}
              />
            ),
          )}
        </M3ChipSet>

        <M3ChipSet ariaLabel={dictionary.admin.filterLocale}>
          <M3FilterChip
            label={dictionary.admin.statusAll}
            selected={localeFilter === "all"}
            onSelectedChange={() => setLocaleFilter("all")}
          />
          {(["en", "id"] as const).map((loc) => (
            <M3FilterChip
              key={loc}
              label={loc.toUpperCase()}
              selected={localeFilter === loc}
              onSelectedChange={(sel) => setLocaleFilter(sel ? loc : "all")}
            />
          ))}
        </M3ChipSet>
      </div>

      <div className="space-y-3">
        {filtered.map((item) => {
          const st = item.translation.status;
          return (
            <M3Card
              key={item.translation.id}
              variant="outlined"
              className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                  <span className="rounded-full bg-[var(--md-sys-color-secondary-container)] px-2.5 py-0.5 text-[var(--md-sys-color-on-secondary-container)]">
                    {item.translation.locale.toUpperCase()} · {statusLabels[st]}
                  </span>
                  <span className="text-[var(--md-sys-color-on-surface-variant)]">
                    {item.technology.name} · {item.lesson.slug}
                  </span>
                </div>
                <h2 className="md-typescale-title-medium font-semibold">
                  {item.translation.title}
                </h2>
                <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
                  {item.translation.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <M3Button
                  variant="outlined"
                  href={localePath(locale, `/admin/lessons/${item.lesson.id}`)}
                  leadingIcon="edit"
                >
                  {dictionary.admin.editLesson}
                </M3Button>

                {canTransitionStatus(st, "in_review", actorRole) ? (
                  <M3Button
                    variant="tonal"
                    disabled={submitting}
                    onClick={() =>
                      void executeTransition(item.translation.id, "in_review")
                    }
                  >
                    {dictionary.admin.submitReview}
                  </M3Button>
                ) : null}

                {canTransitionStatus(st, "draft", actorRole) ? (
                  <M3Button
                    variant="outlined"
                    disabled={submitting}
                    onClick={() =>
                      void executeTransition(item.translation.id, "draft")
                    }
                  >
                    {st === "archived"
                      ? dictionary.admin.restoreDraft
                      : dictionary.admin.requestChanges}
                  </M3Button>
                ) : null}

                {canTransitionStatus(st, "published", actorRole) ? (
                  <M3Button
                    variant="filled"
                    disabled={submitting}
                    onClick={() =>
                      setPendingAction({
                        translationId: item.translation.id,
                        toStatus: "published",
                        title: item.translation.title,
                      })
                    }
                  >
                    {dictionary.admin.publishAction}
                  </M3Button>
                ) : null}

                {canTransitionStatus(st, "archived", actorRole) ? (
                  <M3Button
                    variant="text"
                    disabled={submitting}
                    onClick={() =>
                      setPendingAction({
                        translationId: item.translation.id,
                        toStatus: "archived",
                        title: item.translation.title,
                      })
                    }
                  >
                    {dictionary.admin.archiveAction}
                  </M3Button>
                ) : null}
              </div>
            </M3Card>
          );
        })}
      </div>

      <M3Dialog
        open={Boolean(pendingAction)}
        headline={dictionary.admin.confirmTransitionTitle}
        onClose={() => setPendingAction(null)}
        actions={
          <div className="flex justify-end gap-2">
            <M3Button variant="text" onClick={() => setPendingAction(null)}>
              {dictionary.admin.cancelAction}
            </M3Button>
            <M3Button
              variant="filled"
              disabled={submitting}
              onClick={() => {
                if (pendingAction) {
                  void executeTransition(
                    pendingAction.translationId,
                    pendingAction.toStatus,
                  );
                }
              }}
            >
              {dictionary.admin.confirmAction}
            </M3Button>
          </div>
        }
      >
        <p>
          {dictionary.admin.confirmTransitionBody} (
          <strong>{pendingAction?.title}</strong> →{" "}
          <strong>
            {pendingAction ? statusLabels[pendingAction.toStatus] : ""}
          </strong>
          )
        </p>
      </M3Dialog>

      <M3Snackbar
        open={Boolean(snackMessage)}
        message={snackMessage ?? ""}
        onClose={() => setSnackMessage(null)}
      />
    </div>
  );
}
