"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import {
  M3Button,
  M3Card,
  M3Checkbox,
  M3Select,
  M3Snackbar,
  M3TextField,
} from "@/components/m3";
import type { ContentStatus } from "@/lib/content/workflow";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";
import { hasPermission, type Role } from "@/lib/permissions/rbac";
import type { LearningPathRecord, LessonRecord } from "@/lib/validation/content";

export function AdminPathsClient({
  dictionary,
  actorRole,
  lessons,
  paths,
}: {
  dictionary: Dictionary;
  actorRole: Role;
  lessons: readonly LessonRecord[];
  paths: readonly LearningPathRecord[];
}) {
  const router = useRouter();
  const [slug, setSlug] = useState("web-foundations");
  const [pathLocale, setPathLocale] = useState<Locale>("en");
  const [status, setStatus] = useState<ContentStatus>("draft");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [estimatedMinutes, setEstimatedMinutes] = useState("30");
  const [selectedLessons, setSelectedLessons] = useState<string[]>(
    lessons[0] ? [lessons[0].id] : [],
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const canPublish = hasPermission(actorRole, "content:publish");

  function toggleLesson(lessonId: string, checked: boolean) {
    setSelectedLessons((prev) =>
      checked
        ? Array.from(new Set([...prev, lessonId]))
        : prev.filter((id) => id !== lessonId),
    );
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/paths", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          locale: pathLocale,
          status,
          title,
          description,
          estimatedMinutes: Number(estimatedMinutes) || 30,
          lessonIds: selectedLessons,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setFeedback(
        res.ok
          ? dictionary.admin.savedSuccess
          : (data.error ?? dictionary.admin.actionError),
      );
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="md-typescale-headline-medium">
          {dictionary.admin.pathsTitle}
        </h1>
        <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
          {dictionary.admin.pathsSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={(e) => void handleSave(e)}
          className="space-y-4 lg:col-span-7"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <M3TextField
              label={dictionary.admin.slugLabel}
              value={slug}
              onValueChange={setSlug}
              required
            />
            <M3Select
              label={dictionary.admin.filterLocale}
              value={pathLocale}
              options={[
                { value: "en", label: "English (EN)" },
                { value: "id", label: "Indonesia (ID)" },
              ]}
              onValueChange={(v) => setPathLocale(v as Locale)}
            />
            <M3Select
              label={dictionary.admin.filterStatus}
              value={status}
              options={[
                { value: "draft", label: dictionary.admin.statusDraft },
                { value: "in_review", label: dictionary.admin.statusInReview },
                ...(canPublish
                  ? [
                      {
                        value: "published",
                        label: dictionary.admin.statusPublished,
                      },
                    ]
                  : []),
              ]}
              onValueChange={(v) => setStatus(v as ContentStatus)}
            />
            <M3TextField
              label={dictionary.admin.estimatedMinutesLabel}
              type="number"
              value={estimatedMinutes}
              onValueChange={setEstimatedMinutes}
              required
            />
          </div>

          <M3TextField
            label={dictionary.admin.titleLabel}
            value={title}
            onValueChange={setTitle}
            required
            className="w-full"
          />
          <M3TextField
            label={dictionary.admin.pathDescriptionLabel}
            type="textarea"
            rows={3}
            value={description}
            onValueChange={setDescription}
            required
            className="w-full"
          />

          <div className="space-y-2">
            <p className="md-typescale-title-small font-semibold">
              {dictionary.admin.pathStepsLabel}
            </p>
            <div className="flex flex-col gap-2">
              {lessons.map((l) => (
                <M3Checkbox
                  key={l.id}
                  label={l.slug}
                  checked={selectedLessons.includes(l.id)}
                  onCheckedChange={(checked) => toggleLesson(l.id, checked)}
                />
              ))}
            </div>
          </div>

          <M3Button
            type="submit"
            variant="filled"
            disabled={saving || selectedLessons.length === 0}
            leadingIcon="save"
          >
            {dictionary.admin.savePath}
          </M3Button>
        </form>

        <div className="space-y-3 lg:col-span-5">
          {paths.map((p) => (
            <M3Card key={p.id} variant="outlined" className="space-y-1 p-4">
              <span className="text-xs font-medium text-[var(--md-sys-color-primary)]">
                {p.locale.toUpperCase()} · {p.status}
              </span>
              <h2 className="md-typescale-title-medium font-semibold">
                {p.title}
              </h2>
              <p className="md-typescale-body-small text-[var(--md-sys-color-on-surface-variant)]">
                {p.description}
              </p>
            </M3Card>
          ))}
        </div>
      </div>

      <M3Snackbar
        open={Boolean(feedback)}
        message={feedback ?? ""}
        onClose={() => setFeedback(null)}
      />
    </div>
  );
}
