import { createValidatedSeedDataset, type SeedDataset } from "@/db/seed/data";
import { validateAndParseMdx } from "@/lib/content/mdx-validator";
import {
  transitionLessonStatus,
  WorkflowTransitionError,
} from "@/lib/content/workflow";
import type { Locale } from "@/lib/i18n/locales";
import { assertPermission, type Role } from "@/lib/permissions/rbac";
import {
  codeExampleSchema,
  learningPathSchema,
  lessonSchema,
  lessonTranslationSchema,
  type AuditLogRecord,
  type CodeExampleRecord,
  type LearningPathRecord,
  type LessonRecord,
  type LessonRevisionRecord,
  type LessonTranslationRecord,
  type TechnologyRecord,
} from "@/lib/validation/content";

import type {
  ActorContext,
  AdminLessonItem,
  AdminWorkspaceData,
  AssignUserRoleInput,
  ContentRepository,
  CreateLessonDraftInput,
  PublishedLearningPathDetail,
  PublishedLessonDetail,
  PublishedLessonSummary,
  SaveCodeExampleInput,
  SaveTranslationDraftInput,
  TransitionTranslationInput,
  UpsertLearningPathInput,
} from "./content-repository";

export class SeedContentRepository implements ContentRepository {
  private readonly store: SeedDataset;
  private readonly roleAssignments = new Map<string, Role>();

  constructor(dataset: SeedDataset = createValidatedSeedDataset()) {
    this.store = structuredClone(dataset);
  }

  private recordAudit(
    actor: ActorContext,
    action: string,
    entityType: string,
    entityId: string,
    metadata: Record<string, unknown>,
  ): void {
    this.store.auditLogs.unshift({
      id: `audit-${this.store.auditLogs.length + 1}-${crypto.randomUUID().slice(0, 8)}`,
      actorId: actor.id,
      actorRole: actor.role,
      action,
      entityType,
      entityId,
      metadata,
      createdAt: new Date().toISOString(),
    });
  }

  async listPublishedTechnologies(): Promise<TechnologyRecord[]> {
    return [...this.store.technologies].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async listPublishedLessons(options: {
    locale: Locale;
    technologySlug?: string;
    includeBody?: boolean;
  }): Promise<PublishedLessonSummary[]> {
    const techById = new Map(this.store.technologies.map((t) => [t.id, t]));
    const catById = new Map(this.store.categories.map((c) => [c.id, c]));
    const lessonById = new Map(this.store.lessons.map((l) => [l.id, l]));

    const summaries: PublishedLessonSummary[] = [];

    for (const tr of this.store.lessonTranslations) {
      if (tr.locale !== options.locale || tr.status !== "published") continue;
      const lesson = lessonById.get(tr.lessonId);
      if (!lesson) continue;
      const technology = techById.get(lesson.technologyId);
      const category = catById.get(lesson.categoryId);
      if (!technology || !category) continue;
      if (options.technologySlug && technology.slug !== options.technologySlug) {
        continue;
      }

      summaries.push({ lesson, translation: tr, technology, category });
    }

    return summaries.sort((a, b) => a.lesson.sortOrder - b.lesson.sortOrder);
  }

  async getPublishedLessonBySlug(
    slug: string,
    locale: Locale,
  ): Promise<PublishedLessonDetail> {
    const lesson = this.store.lessons.find((l) => l.slug === slug) ?? null;
    if (!lesson) {
      return {
        lesson: null,
        translation: null,
        technology: null,
        category: null,
        availableLocales: [],
        codeExamples: [],
      };
    }

    const technology =
      this.store.technologies.find((t) => t.id === lesson.technologyId) ?? null;
    const category =
      this.store.categories.find((c) => c.id === lesson.categoryId) ?? null;

    const publishedForLesson = this.store.lessonTranslations.filter(
      (tr) => tr.lessonId === lesson.id && tr.status === "published",
    );
    const availableLocales = publishedForLesson.map((tr) => tr.locale);
    const translation =
      publishedForLesson.find((tr) => tr.locale === locale) ?? null;

    const codeExamples = translation
      ? this.store.codeExamples
          .filter((ex) => ex.lessonTranslationId === translation.id)
          .sort((a, b) => a.sortOrder - b.sortOrder)
      : [];

    return {
      lesson,
      translation,
      technology,
      category,
      availableLocales,
      codeExamples,
    };
  }

  async listPublishedPaths(
    locale: Locale,
  ): Promise<PublishedLearningPathDetail[]> {
    const publishedLessons = await this.listPublishedLessons({ locale });
    const summaryByLessonId = new Map(
      publishedLessons.map((item) => [item.lesson.id, item]),
    );

    return this.store.learningPaths
      .filter((p) => p.locale === locale && p.status === "published")
      .map((path) => {
        const items = this.store.learningPathItems
          .filter((item) => item.pathId === path.id)
          .sort((a, b) => a.stepOrder - b.stepOrder);
        const steps = items
          .map((item) => summaryByLessonId.get(item.lessonId))
          .filter((s): s is PublishedLessonSummary => Boolean(s));
        return { path, steps };
      });
  }

  async listAdminLessons(actorRole: Role): Promise<AdminLessonItem[]> {
    assertPermission(actorRole, "content:read_drafts");

    const techById = new Map(this.store.technologies.map((t) => [t.id, t]));
    const lessonById = new Map(this.store.lessons.map((l) => [l.id, l]));

    const items: AdminLessonItem[] = [];
    for (const translation of this.store.lessonTranslations) {
      const lesson = lessonById.get(translation.lessonId);
      if (!lesson) continue;
      const technology = techById.get(lesson.technologyId);
      if (!technology) continue;
      items.push({ lesson, translation, technology });
    }
    return items;
  }

  async listAdminWorkspaceData(actorRole: Role): Promise<AdminWorkspaceData> {
    assertPermission(actorRole, "content:read_drafts");
    return {
      technologies: [...this.store.technologies].sort(
        (a, b) => a.sortOrder - b.sortOrder,
      ),
      categories: [...this.store.categories].sort(
        (a, b) => a.sortOrder - b.sortOrder,
      ),
      lessons: [...this.store.lessons].sort((a, b) => a.sortOrder - b.sortOrder),
      translations: [...this.store.lessonTranslations],
      codeExamples: [...this.store.codeExamples],
      learningPaths: [...this.store.learningPaths],
      learningPathItems: [...this.store.learningPathItems],
    };
  }

  async createLessonDraft(
    input: CreateLessonDraftInput,
    actor: ActorContext,
  ): Promise<{ lesson: LessonRecord; translation: LessonTranslationRecord }> {
    assertPermission(actor.role, "content:write_draft");
    validateAndParseMdx(input.mdxBody, { throwOnError: true });

    if (this.store.lessons.some((l) => l.slug === input.slug)) {
      throw new WorkflowTransitionError(
        `A lesson with slug "${input.slug}" already exists.`,
      );
    }

    const now = new Date().toISOString();
    const lesson = lessonSchema.parse({
      id: `lesson-${crypto.randomUUID().slice(0, 8)}`,
      technologyId: input.technologyId,
      categoryId: input.categoryId,
      slug: input.slug,
      difficulty: input.difficulty,
      estimatedMinutes: input.estimatedMinutes,
      prerequisites: input.prerequisites,
      relatedSlugs: input.relatedSlugs,
      sortOrder: this.store.lessons.length + 1,
    });

    const translation = lessonTranslationSchema.parse({
      id: `tr-${crypto.randomUUID().slice(0, 8)}`,
      lessonId: lesson.id,
      locale: input.locale,
      status: "draft",
      title: input.title,
      summary: input.summary,
      mdxBody: input.mdxBody,
      expectedOutput: input.expectedOutput,
      updatedAt: now,
      publishedAt: null,
    });

    this.store.lessons.push(lesson);
    this.store.lessonTranslations.push(translation);
    this.store.lessonRevisions.unshift({
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      lessonTranslationId: translation.id,
      versionNumber: 1,
      title: translation.title,
      summary: translation.summary,
      mdxBody: translation.mdxBody,
      authorId: actor.id,
      note: input.note ?? "Initial draft created",
      createdAt: now,
    });

    this.recordAudit(actor, "lesson.draft_created", "lesson", lesson.id, {
      slug: lesson.slug,
      locale: translation.locale,
      translationId: translation.id,
    });

    return { lesson, translation };
  }

  async saveTranslationDraft(
    input: SaveTranslationDraftInput,
    actor: ActorContext,
  ): Promise<LessonTranslationRecord> {
    assertPermission(actor.role, "content:write_draft");
    validateAndParseMdx(input.mdxBody, { throwOnError: true });

    const now = new Date().toISOString();
    let idx = input.translationId
      ? this.store.lessonTranslations.findIndex(
          (tr) => tr.id === input.translationId,
        )
      : -1;

    if (idx < 0 && input.lessonId && input.locale) {
      idx = this.store.lessonTranslations.findIndex(
        (tr) => tr.lessonId === input.lessonId && tr.locale === input.locale,
      );
    }

    if (idx < 0) {
      if (!input.lessonId || !input.locale) {
        throw new WorkflowTransitionError(
          "lessonId and locale are required when creating a new translation.",
        );
      }

      const created = lessonTranslationSchema.parse({
        id: `tr-${crypto.randomUUID().slice(0, 8)}`,
        lessonId: input.lessonId,
        locale: input.locale,
        status: "draft",
        title: input.title,
        summary: input.summary,
        mdxBody: input.mdxBody,
        expectedOutput: input.expectedOutput,
        updatedAt: now,
        publishedAt: null,
      });

      this.store.lessonTranslations.push(created);
      this.store.lessonRevisions.unshift({
        id: `rev-${crypto.randomUUID().slice(0, 8)}`,
        lessonTranslationId: created.id,
        versionNumber: 1,
        title: created.title,
        summary: created.summary,
        mdxBody: created.mdxBody,
        authorId: actor.id,
        note: input.note ?? "Created translation draft",
        createdAt: now,
      });

      this.recordAudit(
        actor,
        "lesson_translation.created",
        "lesson_translation",
        created.id,
        { lessonId: created.lessonId, locale: created.locale },
      );

      return created;
    }

    const existing = this.store.lessonTranslations[idx];
    const updated = lessonTranslationSchema.parse({
      ...existing,
      title: input.title,
      summary: input.summary,
      mdxBody: input.mdxBody,
      expectedOutput: input.expectedOutput,
      updatedAt: now,
    });
    this.store.lessonTranslations[idx] = updated;

    const existingRevisions = this.store.lessonRevisions.filter(
      (r) => r.lessonTranslationId === updated.id,
    );
    const nextVersion =
      existingRevisions.reduce((max, r) => Math.max(max, r.versionNumber), 0) +
      1;

    this.store.lessonRevisions.unshift({
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      lessonTranslationId: updated.id,
      versionNumber: nextVersion,
      title: updated.title,
      summary: updated.summary,
      mdxBody: updated.mdxBody,
      authorId: actor.id,
      note: input.note ?? "Draft saved",
      createdAt: now,
    });

    this.recordAudit(
      actor,
      "lesson_translation.saved",
      "lesson_translation",
      updated.id,
      { versionNumber: nextVersion, locale: updated.locale },
    );

    return updated;
  }

  async listTranslationRevisions(
    translationId: string,
    actorRole: Role,
  ): Promise<LessonRevisionRecord[]> {
    assertPermission(actorRole, "content:read_drafts");
    return this.store.lessonRevisions
      .filter((r) => r.lessonTranslationId === translationId)
      .sort((a, b) => b.versionNumber - a.versionNumber);
  }

  async saveCodeExample(
    input: SaveCodeExampleInput,
    actor: ActorContext,
  ): Promise<CodeExampleRecord> {
    assertPermission(actor.role, "content:write_draft");

    const record = codeExampleSchema.parse({
      id: input.id ?? `ex-${crypto.randomUUID().slice(0, 8)}`,
      lessonTranslationId: input.lessonTranslationId,
      title: input.title,
      html: input.html,
      css: input.css,
      js: input.js,
      sortOrder: input.sortOrder ?? 1,
    });

    const idx = this.store.codeExamples.findIndex((e) => e.id === record.id);
    if (idx >= 0) {
      this.store.codeExamples[idx] = record;
    } else {
      this.store.codeExamples.push(record);
    }

    this.recordAudit(actor, "code_example.saved", "code_example", record.id, {
      lessonTranslationId: record.lessonTranslationId,
    });

    return record;
  }

  async upsertLearningPath(
    input: UpsertLearningPathInput,
    actor: ActorContext,
  ): Promise<LearningPathRecord> {
    assertPermission(actor.role, "content:write_draft");
    if (input.status === "published") {
      assertPermission(actor.role, "content:publish");
    }

    const existingIdx = input.id
      ? this.store.learningPaths.findIndex((p) => p.id === input.id)
      : this.store.learningPaths.findIndex(
          (p) => p.slug === input.slug && p.locale === input.locale,
        );

    const record = learningPathSchema.parse({
      id:
        existingIdx >= 0
          ? this.store.learningPaths[existingIdx].id
          : input.id ?? `path-${crypto.randomUUID().slice(0, 8)}`,
      slug: input.slug,
      locale: input.locale,
      status: input.status,
      title: input.title,
      description: input.description,
      estimatedMinutes: input.estimatedMinutes,
    });

    if (existingIdx >= 0) {
      this.store.learningPaths[existingIdx] = record;
    } else {
      this.store.learningPaths.push(record);
    }

    for (let i = this.store.learningPathItems.length - 1; i >= 0; i -= 1) {
      if (this.store.learningPathItems[i].pathId === record.id) {
        this.store.learningPathItems.splice(i, 1);
      }
    }

    input.lessonIds.forEach((lessonId, stepIdx) => {
      this.store.learningPathItems.push({
        id: `path-item-${crypto.randomUUID().slice(0, 8)}`,
        pathId: record.id,
        lessonId,
        stepOrder: stepIdx + 1,
      });
    });

    this.recordAudit(actor, "learning_path.saved", "learning_path", record.id, {
      slug: record.slug,
      locale: record.locale,
      status: record.status,
      steps: input.lessonIds.length,
    });

    return record;
  }

  async transitionTranslationStatus(
    input: TransitionTranslationInput,
  ): Promise<LessonTranslationRecord> {
    const idx = this.store.lessonTranslations.findIndex(
      (tr) => tr.id === input.translationId,
    );
    if (idx < 0) {
      throw new WorkflowTransitionError(
        `Lesson translation "${input.translationId}" was not found.`,
      );
    }

    const current = this.store.lessonTranslations[idx];
    if (input.toStatus === "in_review" || input.toStatus === "published") {
      validateAndParseMdx(current.mdxBody, { throwOnError: true });
    }

    const nextStatus = transitionLessonStatus(
      current.status,
      input.toStatus,
      input.actorRole,
    );

    const now = new Date().toISOString();
    const updated: LessonTranslationRecord = {
      ...current,
      status: nextStatus,
      updatedAt: now,
      publishedAt:
        nextStatus === "published"
          ? current.publishedAt ?? now
          : current.publishedAt,
    };

    this.store.lessonTranslations[idx] = updated;

    this.recordAudit(
      { id: input.actorId, role: input.actorRole },
      "lesson_translation.status_changed",
      "lesson_translation",
      updated.id,
      {
        fromStatus: current.status,
        toStatus: nextStatus,
        locale: updated.locale,
        note: input.note ?? "",
      },
    );

    return updated;
  }

  async assignUserRole(
    input: AssignUserRoleInput,
    actor: ActorContext,
  ): Promise<void> {
    assertPermission(actor.role, "users:manage_roles");
    this.roleAssignments.set(input.targetUserId, input.role);
    this.recordAudit(actor, "user.role_assigned", "user", input.targetUserId, {
      assignedRole: input.role,
    });
  }

  async listAuditLogs(actorRole: Role): Promise<AuditLogRecord[]> {
    assertPermission(actorRole, "audit:read");
    return [...this.store.auditLogs];
  }
}
