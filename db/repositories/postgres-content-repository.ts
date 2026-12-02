import { and, asc, desc, eq } from "drizzle-orm";

import type { BloomDatabase } from "@/db";
import {
  auditLogs,
  categories,
  codeExamples,
  learningPathItems,
  learningPaths,
  lessonRevisions,
  lessons,
  lessonTranslations,
  technologies,
  userRoles,
} from "@/db/schema";
import { validateAndParseMdx } from "@/lib/content/mdx-validator";
import {
  transitionLessonStatus,
  WorkflowTransitionError,
} from "@/lib/content/workflow";
import type { Locale } from "@/lib/i18n/locales";
import { assertPermission, type Role } from "@/lib/permissions/rbac";
import type {
  AuditLogRecord,
  CodeExampleRecord,
  LearningPathRecord,
  LessonRecord,
  LessonRevisionRecord,
  LessonTranslationRecord,
  TechnologyRecord,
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

function serializeTranslation(
  row: typeof lessonTranslations.$inferSelect,
): LessonTranslationRecord {
  return {
    id: row.id,
    lessonId: row.lessonId,
    locale: row.locale,
    status: row.status,
    title: row.title,
    summary: row.summary,
    mdxBody: row.mdxBody,
    expectedOutput: row.expectedOutput,
    updatedAt: row.updatedAt.toISOString(),
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
  };
}

export class PostgresContentRepository implements ContentRepository {
  constructor(private readonly db: BloomDatabase) {}

  async listPublishedTechnologies(): Promise<TechnologyRecord[]> {
    return this.db
      .select()
      .from(technologies)
      .orderBy(asc(technologies.sortOrder));
  }

  async listPublishedLessons(options: {
    locale: Locale;
    technologySlug?: string;
    includeBody?: boolean;
  }): Promise<PublishedLessonSummary[]> {
    const conditions = [
      eq(lessonTranslations.locale, options.locale),
      eq(lessonTranslations.status, "published"),
    ];
    if (options.technologySlug) {
      conditions.push(eq(technologies.slug, options.technologySlug));
    }

    if (options.includeBody === false) {
      const rows = await this.db
        .select({
          lesson: lessons,
          translation: {
            id: lessonTranslations.id,
            lessonId: lessonTranslations.lessonId,
            locale: lessonTranslations.locale,
            status: lessonTranslations.status,
            title: lessonTranslations.title,
            summary: lessonTranslations.summary,
            updatedAt: lessonTranslations.updatedAt,
            publishedAt: lessonTranslations.publishedAt,
          },
          technology: technologies,
          category: categories,
        })
        .from(lessonTranslations)
        .innerJoin(lessons, eq(lessonTranslations.lessonId, lessons.id))
        .innerJoin(technologies, eq(lessons.technologyId, technologies.id))
        .innerJoin(categories, eq(lessons.categoryId, categories.id))
        .where(and(...conditions))
        .orderBy(asc(lessons.sortOrder));

      return rows.map((row) => ({
        lesson: row.lesson,
        translation: {
          ...row.translation,
          mdxBody: "",
          expectedOutput: "",
          updatedAt: row.translation.updatedAt.toISOString(),
          publishedAt: row.translation.publishedAt
            ? row.translation.publishedAt.toISOString()
            : null,
        },
        technology: row.technology,
        category: row.category,
      }));
    }

    const rows = await this.db
      .select({
        lesson: lessons,
        translation: lessonTranslations,
        technology: technologies,
        category: categories,
      })
      .from(lessonTranslations)
      .innerJoin(lessons, eq(lessonTranslations.lessonId, lessons.id))
      .innerJoin(technologies, eq(lessons.technologyId, technologies.id))
      .innerJoin(categories, eq(lessons.categoryId, categories.id))
      .where(and(...conditions))
      .orderBy(asc(lessons.sortOrder));

    return rows.map((row) => ({
      lesson: row.lesson,
      translation: serializeTranslation(row.translation),
      technology: row.technology,
      category: row.category,
    }));
  }

  async getPublishedLessonBySlug(
    slug: string,
    locale: Locale,
  ): Promise<PublishedLessonDetail> {
    const joinedRows = await this.db
      .select({
        lesson: lessons,
        technology: technologies,
        category: categories,
        translation: lessonTranslations,
      })
      .from(lessons)
      .innerJoin(technologies, eq(lessons.technologyId, technologies.id))
      .innerJoin(categories, eq(lessons.categoryId, categories.id))
      .leftJoin(
        lessonTranslations,
        and(
          eq(lessonTranslations.lessonId, lessons.id),
          eq(lessonTranslations.status, "published"),
        ),
      )
      .where(eq(lessons.slug, slug));

    if (joinedRows.length === 0) {
      return {
        lesson: null,
        translation: null,
        technology: null,
        category: null,
        availableLocales: [],
        codeExamples: [],
      };
    }

    const head = joinedRows[0];
    const publishedTranslations = joinedRows
      .map((row) => row.translation)
      .filter((tr): tr is typeof lessonTranslations.$inferSelect => tr !== null);

    const availableLocales = publishedTranslations.map((t) => t.locale);
    const activeRow =
      publishedTranslations.find((t) => t.locale === locale) ?? null;

    const examples = activeRow
      ? await this.db
          .select()
          .from(codeExamples)
          .where(eq(codeExamples.lessonTranslationId, activeRow.id))
          .orderBy(asc(codeExamples.sortOrder))
      : [];

    return {
      lesson: head.lesson,
      translation: activeRow ? serializeTranslation(activeRow) : null,
      technology: head.technology,
      category: head.category,
      availableLocales,
      codeExamples: examples,
    };
  }

  async listPublishedPaths(
    locale: Locale,
  ): Promise<PublishedLearningPathDetail[]> {
    const [pathRows, pathItemRows, publishedLessons] = await Promise.all([
      this.db
        .select()
        .from(learningPaths)
        .where(
          and(
            eq(learningPaths.locale, locale),
            eq(learningPaths.status, "published"),
          ),
        ),
      this.db
        .select({
          item: learningPathItems,
        })
        .from(learningPathItems)
        .innerJoin(
          learningPaths,
          eq(learningPathItems.pathId, learningPaths.id),
        )
        .where(
          and(
            eq(learningPaths.locale, locale),
            eq(learningPaths.status, "published"),
          ),
        )
        .orderBy(asc(learningPathItems.stepOrder)),
      this.listPublishedLessons({ locale, includeBody: false }),
    ]);

    const lessonById = new Map(
      publishedLessons.map((item) => [item.lesson.id, item]),
    );
    const itemsByPathId = new Map<
      string,
      Array<typeof learningPathItems.$inferSelect>
    >();

    for (const row of pathItemRows) {
      const list = itemsByPathId.get(row.item.pathId) ?? [];
      list.push(row.item);
      itemsByPathId.set(row.item.pathId, list);
    }

    return pathRows.map((pathRow) => {
      const items = itemsByPathId.get(pathRow.id) ?? [];
      const steps = items
        .map((item) => lessonById.get(item.lessonId))
        .filter((s): s is PublishedLessonSummary => Boolean(s));

      return { path: pathRow, steps };
    });
  }

  async listAdminLessons(actorRole: Role): Promise<AdminLessonItem[]> {
    assertPermission(actorRole, "content:read_drafts");

    const rows = await this.db
      .select({
        lesson: lessons,
        translation: lessonTranslations,
        technology: technologies,
      })
      .from(lessonTranslations)
      .innerJoin(lessons, eq(lessonTranslations.lessonId, lessons.id))
      .innerJoin(technologies, eq(lessons.technologyId, technologies.id))
      .orderBy(asc(lessons.sortOrder));

    return rows.map((row) => ({
      lesson: row.lesson,
      translation: serializeTranslation(row.translation),
      technology: row.technology,
    }));
  }

  async listAdminWorkspaceData(actorRole: Role): Promise<AdminWorkspaceData> {
    assertPermission(actorRole, "content:read_drafts");
    const [techRows, catRows, lessonRows, trRows, exRows, pathRows, pathItemRows] =
      await Promise.all([
        this.db.select().from(technologies).orderBy(asc(technologies.sortOrder)),
        this.db.select().from(categories).orderBy(asc(categories.sortOrder)),
        this.db.select().from(lessons).orderBy(asc(lessons.sortOrder)),
        this.db.select().from(lessonTranslations),
        this.db.select().from(codeExamples).orderBy(asc(codeExamples.sortOrder)),
        this.db.select().from(learningPaths),
        this.db
          .select()
          .from(learningPathItems)
          .orderBy(asc(learningPathItems.stepOrder)),
      ]);

    return {
      technologies: techRows,
      categories: catRows,
      lessons: lessonRows,
      translations: trRows.map(serializeTranslation),
      codeExamples: exRows,
      learningPaths: pathRows,
      learningPathItems: pathItemRows,
    };
  }

  async createLessonDraft(
    input: CreateLessonDraftInput,
    actor: ActorContext,
  ): Promise<{ lesson: LessonRecord; translation: LessonTranslationRecord }> {
    assertPermission(actor.role, "content:write_draft");
    validateAndParseMdx(input.mdxBody, { throwOnError: true });

    return this.db.transaction(async (tx) => {
      const lessonId = crypto.randomUUID();
      const translationId = crypto.randomUUID();
      const now = new Date();

      const [lessonRow] = await tx
        .insert(lessons)
        .values({
          id: lessonId,
          technologyId: input.technologyId,
          categoryId: input.categoryId,
          slug: input.slug,
          difficulty: input.difficulty,
          estimatedMinutes: input.estimatedMinutes,
          prerequisites: input.prerequisites,
          relatedSlugs: input.relatedSlugs,
          sortOrder: 0,
        })
        .returning();

      const [trRow] = await tx
        .insert(lessonTranslations)
        .values({
          id: translationId,
          lessonId,
          locale: input.locale,
          status: "draft",
          title: input.title,
          summary: input.summary,
          mdxBody: input.mdxBody,
          expectedOutput: input.expectedOutput,
          updatedAt: now,
          publishedAt: null,
        })
        .returning();

      await tx.insert(lessonRevisions).values({
        id: crypto.randomUUID(),
        lessonTranslationId: translationId,
        versionNumber: 1,
        title: input.title,
        summary: input.summary,
        mdxBody: input.mdxBody,
        authorId: actor.id,
        note: input.note ?? "Initial draft created",
        createdAt: now,
      });

      await tx.insert(auditLogs).values({
        id: crypto.randomUUID(),
        actorId: actor.id,
        actorRole: actor.role,
        action: "lesson.draft_created",
        entityType: "lesson",
        entityId: lessonId,
        metadata: { slug: input.slug, locale: input.locale, translationId },
        createdAt: now,
      });

      return {
        lesson: lessonRow,
        translation: serializeTranslation(trRow),
      };
    });
  }

  async saveTranslationDraft(
    input: SaveTranslationDraftInput,
    actor: ActorContext,
  ): Promise<LessonTranslationRecord> {
    assertPermission(actor.role, "content:write_draft");
    validateAndParseMdx(input.mdxBody, { throwOnError: true });

    return this.db.transaction(async (tx) => {
      const now = new Date();
      let existingRow: typeof lessonTranslations.$inferSelect | undefined;

      if (input.translationId) {
        [existingRow] = await tx
          .select()
          .from(lessonTranslations)
          .where(eq(lessonTranslations.id, input.translationId))
          .limit(1);
      } else if (input.lessonId && input.locale) {
        [existingRow] = await tx
          .select()
          .from(lessonTranslations)
          .where(
            and(
              eq(lessonTranslations.lessonId, input.lessonId),
              eq(lessonTranslations.locale, input.locale),
            ),
          )
          .limit(1);
      }

      if (!existingRow) {
        if (!input.lessonId || !input.locale) {
          throw new WorkflowTransitionError(
            "lessonId and locale are required when creating a new translation.",
          );
        }
        const newId = crypto.randomUUID();
        const [created] = await tx
          .insert(lessonTranslations)
          .values({
            id: newId,
            lessonId: input.lessonId,
            locale: input.locale,
            status: "draft",
            title: input.title,
            summary: input.summary,
            mdxBody: input.mdxBody,
            expectedOutput: input.expectedOutput,
            updatedAt: now,
            publishedAt: null,
          })
          .returning();

        await tx.insert(lessonRevisions).values({
          id: crypto.randomUUID(),
          lessonTranslationId: newId,
          versionNumber: 1,
          title: input.title,
          summary: input.summary,
          mdxBody: input.mdxBody,
          authorId: actor.id,
          note: input.note ?? "Created translation draft",
          createdAt: now,
        });

        await tx.insert(auditLogs).values({
          id: crypto.randomUUID(),
          actorId: actor.id,
          actorRole: actor.role,
          action: "lesson_translation.created",
          entityType: "lesson_translation",
          entityId: newId,
          metadata: { lessonId: input.lessonId, locale: input.locale },
          createdAt: now,
        });

        return serializeTranslation(created);
      }

      const [updated] = await tx
        .update(lessonTranslations)
        .set({
          title: input.title,
          summary: input.summary,
          mdxBody: input.mdxBody,
          expectedOutput: input.expectedOutput,
          updatedAt: now,
        })
        .where(eq(lessonTranslations.id, existingRow.id))
        .returning();

      const revRows = await tx
        .select()
        .from(lessonRevisions)
        .where(eq(lessonRevisions.lessonTranslationId, updated.id))
        .orderBy(desc(lessonRevisions.versionNumber))
        .limit(1);

      const nextVersion = (revRows[0]?.versionNumber ?? 0) + 1;

      await tx.insert(lessonRevisions).values({
        id: crypto.randomUUID(),
        lessonTranslationId: updated.id,
        versionNumber: nextVersion,
        title: updated.title,
        summary: updated.summary,
        mdxBody: updated.mdxBody,
        authorId: actor.id,
        note: input.note ?? "Draft saved",
        createdAt: now,
      });

      await tx.insert(auditLogs).values({
        id: crypto.randomUUID(),
        actorId: actor.id,
        actorRole: actor.role,
        action: "lesson_translation.saved",
        entityType: "lesson_translation",
        entityId: updated.id,
        metadata: { versionNumber: nextVersion, locale: updated.locale },
        createdAt: now,
      });

      return serializeTranslation(updated);
    });
  }

  async listTranslationRevisions(
    translationId: string,
    actorRole: Role,
  ): Promise<LessonRevisionRecord[]> {
    assertPermission(actorRole, "content:read_drafts");
    const rows = await this.db
      .select()
      .from(lessonRevisions)
      .where(eq(lessonRevisions.lessonTranslationId, translationId))
      .orderBy(desc(lessonRevisions.versionNumber));

    return rows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  async saveCodeExample(
    input: SaveCodeExampleInput,
    actor: ActorContext,
  ): Promise<CodeExampleRecord> {
    assertPermission(actor.role, "content:write_draft");
    const id = input.id ?? crypto.randomUUID();
    const now = new Date();

    return this.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(codeExamples)
        .where(eq(codeExamples.id, id))
        .limit(1);

      const [saved] = existing
        ? await tx
            .update(codeExamples)
            .set({
              title: input.title,
              html: input.html,
              css: input.css,
              js: input.js,
              sortOrder: input.sortOrder ?? existing.sortOrder,
            })
            .where(eq(codeExamples.id, id))
            .returning()
        : await tx
            .insert(codeExamples)
            .values({
              id,
              lessonTranslationId: input.lessonTranslationId,
              title: input.title,
              html: input.html,
              css: input.css,
              js: input.js,
              sortOrder: input.sortOrder ?? 1,
            })
            .returning();

      await tx.insert(auditLogs).values({
        id: crypto.randomUUID(),
        actorId: actor.id,
        actorRole: actor.role,
        action: "code_example.saved",
        entityType: "code_example",
        entityId: saved.id,
        metadata: { lessonTranslationId: saved.lessonTranslationId },
        createdAt: now,
      });

      return saved;
    });
  }

  async upsertLearningPath(
    input: UpsertLearningPathInput,
    actor: ActorContext,
  ): Promise<LearningPathRecord> {
    assertPermission(actor.role, "content:write_draft");
    if (input.status === "published") {
      assertPermission(actor.role, "content:publish");
    }

    return this.db.transaction(async (tx) => {
      const [existing] = input.id
        ? await tx
            .select()
            .from(learningPaths)
            .where(eq(learningPaths.id, input.id))
            .limit(1)
        : await tx
            .select()
            .from(learningPaths)
            .where(
              and(
                eq(learningPaths.slug, input.slug),
                eq(learningPaths.locale, input.locale),
              ),
            )
            .limit(1);

      const pathId = existing?.id ?? input.id ?? crypto.randomUUID();
      const [saved] = existing
        ? await tx
            .update(learningPaths)
            .set({
              slug: input.slug,
              locale: input.locale,
              status: input.status,
              title: input.title,
              description: input.description,
              estimatedMinutes: input.estimatedMinutes,
            })
            .where(eq(learningPaths.id, pathId))
            .returning()
        : await tx
            .insert(learningPaths)
            .values({
              id: pathId,
              slug: input.slug,
              locale: input.locale,
              status: input.status,
              title: input.title,
              description: input.description,
              estimatedMinutes: input.estimatedMinutes,
            })
            .returning();

      await tx
        .delete(learningPathItems)
        .where(eq(learningPathItems.pathId, saved.id));

      for (let i = 0; i < input.lessonIds.length; i += 1) {
        await tx.insert(learningPathItems).values({
          id: crypto.randomUUID(),
          pathId: saved.id,
          lessonId: input.lessonIds[i],
          stepOrder: i + 1,
        });
      }

      await tx.insert(auditLogs).values({
        id: crypto.randomUUID(),
        actorId: actor.id,
        actorRole: actor.role,
        action: "learning_path.saved",
        entityType: "learning_path",
        entityId: saved.id,
        metadata: {
          slug: saved.slug,
          locale: saved.locale,
          status: saved.status,
          steps: input.lessonIds.length,
        },
        createdAt: new Date(),
      });

      return saved;
    });
  }

  async transitionTranslationStatus(
    input: TransitionTranslationInput,
  ): Promise<LessonTranslationRecord> {
    return this.db.transaction(async (tx) => {
      const [current] = await tx
        .select()
        .from(lessonTranslations)
        .where(eq(lessonTranslations.id, input.translationId))
        .limit(1);

      if (!current) {
        throw new WorkflowTransitionError(
          `Lesson translation "${input.translationId}" was not found.`,
        );
      }

      if (input.toStatus === "in_review" || input.toStatus === "published") {
        validateAndParseMdx(current.mdxBody, { throwOnError: true });
      }

      const nextStatus = transitionLessonStatus(
        current.status,
        input.toStatus,
        input.actorRole,
      );

      const now = new Date();
      const [updated] = await tx
        .update(lessonTranslations)
        .set({
          status: nextStatus,
          updatedAt: now,
          publishedAt:
            nextStatus === "published"
              ? current.publishedAt ?? now
              : current.publishedAt,
        })
        .where(eq(lessonTranslations.id, current.id))
        .returning();

      await tx.insert(auditLogs).values({
        id: crypto.randomUUID(),
        actorId: input.actorId,
        actorRole: input.actorRole,
        action: "lesson_translation.status_changed",
        entityType: "lesson_translation",
        entityId: updated.id,
        metadata: {
          fromStatus: current.status,
          toStatus: nextStatus,
          locale: updated.locale,
          note: input.note ?? "",
        },
        createdAt: now,
      });

      return serializeTranslation(updated);
    });
  }

  async assignUserRole(
    input: AssignUserRoleInput,
    actor: ActorContext,
  ): Promise<void> {
    assertPermission(actor.role, "users:manage_roles");
    const now = new Date();

    await this.db.transaction(async (tx) => {
      await tx
        .delete(userRoles)
        .where(eq(userRoles.userId, input.targetUserId));
      await tx.insert(userRoles).values({
        userId: input.targetUserId,
        roleId: input.role,
        assignedAt: now,
      });
      await tx.insert(auditLogs).values({
        id: crypto.randomUUID(),
        actorId: actor.id,
        actorRole: actor.role,
        action: "user.role_assigned",
        entityType: "user",
        entityId: input.targetUserId,
        metadata: { assignedRole: input.role },
        createdAt: now,
      });
    });
  }

  async listAuditLogs(actorRole: Role): Promise<AuditLogRecord[]> {
    assertPermission(actorRole, "audit:read");
    const rows = await this.db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(100);

    return rows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    }));
  }
}
