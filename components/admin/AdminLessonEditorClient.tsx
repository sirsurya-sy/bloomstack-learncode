"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import {
  M3Button,
  M3Card,
  M3Divider,
  M3Select,
  M3Snackbar,
  M3Tabs,
  M3TextField,
} from "@/components/m3";
import { ValidatedMdxContent } from "@/lib/content/mdx-renderer";
import {
  canTransitionStatus,
  type ContentStatus,
} from "@/lib/content/workflow";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import type { Role } from "@/lib/permissions/rbac";
import type {
  CategoryRecord,
  CodeExampleRecord,
  DifficultyLevel,
  LessonRecord,
  LessonRevisionRecord,
  LessonTranslationRecord,
  TechnologyRecord,
} from "@/lib/validation/content";

export function AdminLessonEditorClient({
  mode,
  locale,
  dictionary,
  actorRole,
  technologies,
  categories,
  lesson,
  translationsByLocale,
  revisionsByTranslationId,
  examplesByTranslationId,
}: {
  mode: "create" | "edit";
  locale: Locale;
  dictionary: Dictionary;
  actorRole: Role;
  technologies: readonly TechnologyRecord[];
  categories: readonly CategoryRecord[];
  lesson?: LessonRecord;
  translationsByLocale?: Partial<Record<Locale, LessonTranslationRecord>>;
  revisionsByTranslationId?: Record<string, LessonRevisionRecord[]>;
  examplesByTranslationId?: Record<string, CodeExampleRecord[]>;
}) {
  const router = useRouter();
  const [editLocale, setEditLocale] = useState<Locale>("en");

  // Create-mode fields
  const [techId, setTechId] = useState(technologies[0]?.id ?? "");
  const availableCategories = categories.filter((c) => c.technologyId === techId);
  const [categoryId, setCategoryId] = useState(
    availableCategories[0]?.id ?? categories[0]?.id ?? "",
  );
  const [slug, setSlug] = useState(lesson?.slug ?? "");
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    lesson?.difficulty ?? "beginner",
  );
  const [estimatedMinutes, setEstimatedMinutes] = useState(
    String(lesson?.estimatedMinutes ?? 10),
  );

  // Per-locale translation fields
  const activeTranslation = translationsByLocale?.[editLocale];
  const [title, setTitle] = useState(activeTranslation?.title ?? "");
  const [summary, setSummary] = useState(activeTranslation?.summary ?? "");
  const [mdxBody, setMdxBody] = useState(
    activeTranslation?.mdxBody ?? "## Overview\n\nWrite lesson content here.",
  );
  const [expectedOutput, setExpectedOutput] = useState(
    activeTranslation?.expectedOutput ?? "",
  );
  const [note, setNote] = useState("");

  // Code example fields
  const existingExample = activeTranslation
    ? examplesByTranslationId?.[activeTranslation.id]?.[0]
    : undefined;
  const [exTitle, setExTitle] = useState(existingExample?.title ?? "Example");
  const [exHtml, setExHtml] = useState(existingExample?.html ?? "");
  const [exCss, setExCss] = useState(existingExample?.css ?? "");
  const [exJs, setExJs] = useState(existingExample?.js ?? "");

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  function switchTranslationTab(idx: number) {
    const nextLoc: Locale = idx === 0 ? "en" : "id";
    setEditLocale(nextLoc);
    const nextTr = translationsByLocale?.[nextLoc];
    setTitle(nextTr?.title ?? "");
    setSummary(nextTr?.summary ?? "");
    setMdxBody(nextTr?.mdxBody ?? "## Overview\n\n");
    setExpectedOutput(nextTr?.expectedOutput ?? "");
    setNote("");
    const nextEx = nextTr ? examplesByTranslationId?.[nextTr.id]?.[0] : undefined;
    setExTitle(nextEx?.title ?? "Example");
    setExHtml(nextEx?.html ?? "");
    setExCss(nextEx?.css ?? "");
    setExJs(nextEx?.js ?? "");
  }

  async function handleSaveTranslation(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      if (mode === "create") {
        const res = await fetch("/api/admin/lessons", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            technologyId: techId,
            categoryId,
            slug,
            difficulty,
            estimatedMinutes: Number(estimatedMinutes) || 10,
            prerequisites: [],
            relatedSlugs: [],
            locale: editLocale,
            title,
            summary,
            mdxBody,
            expectedOutput,
            note,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          lesson?: LessonRecord;
          error?: string;
        };
        if (!res.ok || !data.lesson) {
          setFeedback(data.error ?? dictionary.admin.actionError);
          return;
        }
        setFeedback(dictionary.admin.savedSuccess);
        router.push(localePath(locale, `/admin/lessons/${data.lesson.id}`));
        router.refresh();
        return;
      }

      const res = await fetch("/api/admin/translations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          translationId: activeTranslation?.id,
          lessonId: lesson?.id,
          locale: editLocale,
          title,
          summary,
          mdxBody,
          expectedOutput,
          note,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setFeedback(data.error ?? dictionary.admin.actionError);
        return;
      }
      setFeedback(dictionary.admin.savedSuccess);
      router.refresh();
    } catch {
      setFeedback(dictionary.admin.actionError);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveCodeExample() {
    if (!activeTranslation) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/code-examples", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: existingExample?.id,
          lessonTranslationId: activeTranslation.id,
          title: exTitle,
          html: exHtml,
          css: exCss,
          js: exJs,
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

  async function handleTransition(toStatus: ContentStatus) {
    if (!activeTranslation) return;
    setSaving(true);
    try {
      const res = await fetch(
        `/api/admin/translations/${encodeURIComponent(activeTranslation.id)}/transition`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ toStatus, note }),
        },
      );
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setFeedback(
        res.ok
          ? dictionary.admin.transitionSuccess
          : (data.error ?? dictionary.admin.actionError),
      );
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const revisions = activeTranslation
    ? revisionsByTranslationId?.[activeTranslation.id] ?? []
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="md-typescale-headline-medium">
          {mode === "create"
            ? dictionary.admin.newLessonTitle
            : `${dictionary.admin.editLesson}: ${lesson?.slug}`}
        </h1>
        <M3Button
          variant="text"
          href={localePath(locale, "/admin")}
          leadingIcon="arrow_back"
        >
          {dictionary.admin.navQueue}
        </M3Button>
      </div>

      <M3Tabs
        tabs={[
          { id: "en", label: "English (EN)" },
          { id: "id", label: "Indonesia (ID)" },
        ]}
        activeIndex={editLocale === "en" ? 0 : 1}
        onTabChange={switchTranslationTab}
        ariaLabel={dictionary.admin.filterLocale}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <form
          onSubmit={(e) => void handleSaveTranslation(e)}
          className="space-y-4 xl:col-span-7"
        >
          {mode === "create" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <M3Select
                label={dictionary.admin.technologyLabel}
                value={techId}
                options={technologies.map((t) => ({ value: t.id, label: t.name }))}
                onValueChange={(nextTech) => {
                  setTechId(nextTech);
                  const firstCat = categories.find(
                    (c) => c.technologyId === nextTech,
                  );
                  if (firstCat) setCategoryId(firstCat.id);
                }}
              />
              <M3Select
                label={dictionary.admin.categoryLabel}
                value={categoryId}
                options={availableCategories.map((c) => ({
                  value: c.id,
                  label: locale === "id" ? c.nameId : c.nameEn,
                }))}
                onValueChange={setCategoryId}
              />
              <M3TextField
                label={dictionary.admin.slugLabel}
                value={slug}
                onValueChange={setSlug}
                placeholder="css-responsive-units"
                required
              />
              <M3Select
                label={dictionary.admin.difficultyLabel}
                value={difficulty}
                options={[
                  { value: "beginner", label: dictionary.difficulty.beginner },
                  {
                    value: "intermediate",
                    label: dictionary.difficulty.intermediate,
                  },
                  { value: "advanced", label: dictionary.difficulty.advanced },
                ]}
                onValueChange={(v) => setDifficulty(v as DifficultyLevel)}
              />
              <M3TextField
                label={dictionary.admin.estimatedMinutesLabel}
                type="number"
                value={estimatedMinutes}
                onValueChange={setEstimatedMinutes}
                required
              />
            </div>
          ) : null}

          <M3TextField
            label={dictionary.admin.titleLabel}
            value={title}
            onValueChange={setTitle}
            required
            className="w-full"
          />
          <M3TextField
            label={dictionary.admin.summaryLabel}
            type="textarea"
            rows={2}
            value={summary}
            onValueChange={setSummary}
            required
            className="w-full"
          />
          <M3TextField
            label={dictionary.admin.mdxBodyLabel}
            type="textarea"
            rows={10}
            value={mdxBody}
            onValueChange={setMdxBody}
            required
            className="w-full font-mono"
          />
          <M3TextField
            label={dictionary.admin.expectedOutputLabel}
            value={expectedOutput}
            onValueChange={setExpectedOutput}
            required
            className="w-full"
          />
          <M3TextField
            label={dictionary.admin.revisionNoteLabel}
            value={note}
            onValueChange={setNote}
            className="w-full"
          />

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <M3Button
              type="submit"
              variant="filled"
              disabled={saving}
              leadingIcon="save"
            >
              {mode === "create"
                ? dictionary.admin.createDraft
                : dictionary.admin.saveDraft}
            </M3Button>

            {activeTranslation &&
            canTransitionStatus(
              activeTranslation.status,
              "in_review",
              actorRole,
            ) ? (
              <M3Button
                variant="tonal"
                disabled={saving}
                onClick={() => void handleTransition("in_review")}
              >
                {dictionary.admin.submitReview}
              </M3Button>
            ) : null}

            {activeTranslation &&
            canTransitionStatus(activeTranslation.status, "draft", actorRole) ? (
              <M3Button
                variant="outlined"
                disabled={saving}
                onClick={() => void handleTransition("draft")}
              >
                {dictionary.admin.requestChanges}
              </M3Button>
            ) : null}

            {activeTranslation &&
            canTransitionStatus(
              activeTranslation.status,
              "published",
              actorRole,
            ) ? (
              <M3Button
                variant="filled"
                disabled={saving}
                onClick={() => void handleTransition("published")}
              >
                {dictionary.admin.publishAction}
              </M3Button>
            ) : null}
          </div>

          {activeTranslation ? (
            <>
              <M3Divider className="my-4" />
              <div className="space-y-3">
                <h2 className="md-typescale-title-medium font-semibold">
                  {dictionary.admin.codeExampleHeading}
                </h2>
                <M3TextField
                  label={dictionary.admin.codeExampleTitleLabel}
                  value={exTitle}
                  onValueChange={setExTitle}
                  onSubmit={() => void handleSaveCodeExample()}
                  className="w-full"
                />
                <M3TextField
                  label="HTML"
                  type="textarea"
                  rows={3}
                  value={exHtml}
                  onValueChange={setExHtml}
                  className="w-full font-mono"
                />
                <M3TextField
                  label="CSS"
                  type="textarea"
                  rows={3}
                  value={exCss}
                  onValueChange={setExCss}
                  className="w-full font-mono"
                />
                <M3TextField
                  label="JavaScript"
                  type="textarea"
                  rows={3}
                  value={exJs}
                  onValueChange={setExJs}
                  className="w-full font-mono"
                />
                <M3Button
                  variant="tonal"
                  disabled={saving}
                  onClick={() => void handleSaveCodeExample()}
                >
                  {dictionary.admin.saveCodeExample}
                </M3Button>
              </div>
            </>
          ) : null}
        </form>

        <div className="space-y-6 xl:col-span-5">
          <M3Card variant="outlined" className="space-y-3 p-5">
            <h2 className="md-typescale-title-medium font-semibold">
              {dictionary.admin.previewHeading}
            </h2>
            <ValidatedMdxContent
              source={mdxBody}
              ctx={{ locale, dictionary }}
              mode="editor"
            />
          </M3Card>

          <M3Card variant="outlined" className="space-y-3 p-5">
            <h2 className="md-typescale-title-medium font-semibold">
              {dictionary.admin.revisionsHeading}
            </h2>
            {revisions.length === 0 ? (
              <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
                {dictionary.admin.noRevisions}
              </p>
            ) : (
              <ul className="space-y-2 text-sm">
                {revisions.map((rev) => (
                  <li
                    key={rev.id}
                    className="rounded-xl border border-[var(--md-sys-color-outline-variant)] p-3"
                  >
                    <div className="flex items-center justify-between font-medium">
                      <span>
                        v{rev.versionNumber} · {rev.title}
                      </span>
                      <span className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                        {rev.authorId}
                      </span>
                    </div>
                    {rev.note ? (
                      <p className="mt-1 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                        {rev.note}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </M3Card>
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
