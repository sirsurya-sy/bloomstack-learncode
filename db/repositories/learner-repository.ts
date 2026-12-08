import { and, desc, eq } from "drizzle-orm";

import { getDb, type BloomDatabase } from "@/db";
import {
  userBookmarks,
  userCodeSnippets,
  userLessonProgress,
  userQuizAttempts,
  userRoles,
  users,
} from "@/db/schema";
import { getServerEnv } from "@/lib/env";
import type { Locale } from "@/lib/i18n/locales";
import type { Role } from "@/lib/permissions/rbac";
import type {
  UserBookmarkRecord,
  UserCodeSnippetRecord,
  UserLessonProgressRecord,
  UserQuizAttemptRecord,
} from "@/lib/validation/progress";

export interface LearnerActor {
  userId: string;
  email: string;
  displayName: string;
  role: Role;
}

export interface LessonProgressSnapshot {
  status: "not_started" | "in_progress" | "completed";
  bookmarked: boolean;
  lastVisitedAt: string | null;
  completedAt: string | null;
}

export interface RecordLessonProgressInput extends LearnerActor {
  lessonId: string;
  action: "visit" | "complete" | "reset";
  locale: Locale;
}

export interface SetBookmarkInput extends LearnerActor {
  lessonId: string;
  bookmarked: boolean;
}

export interface SaveQuizAttemptInput extends LearnerActor {
  lessonId: string;
  locale: Locale;
  score: number;
  totalQuestions: number;
  selectedAnswers: Record<string, number>;
  passed: boolean;
}

export interface SaveCodeSnippetInput extends LearnerActor {
  id?: string;
  lessonId?: string | null;
  title: string;
  html: string;
  css: string;
  js: string;
}

export interface LearnerProgressRepository {
  listUserProgress(userId: string): Promise<UserLessonProgressRecord[]>;
  listUserBookmarks(userId: string): Promise<UserBookmarkRecord[]>;
  getLessonProgressState(
    userId: string,
    lessonId: string,
  ): Promise<LessonProgressSnapshot>;
  recordLessonProgress(
    input: RecordLessonProgressInput,
  ): Promise<UserLessonProgressRecord>;
  setBookmark(
    input: SetBookmarkInput,
  ): Promise<{ bookmarked: boolean; createdAt: string | null }>;
  listUserQuizAttempts(userId: string): Promise<UserQuizAttemptRecord[]>;
  getLessonQuizAttempt(
    userId: string,
    lessonId: string,
  ): Promise<UserQuizAttemptRecord | null>;
  saveQuizAttempt(input: SaveQuizAttemptInput): Promise<UserQuizAttemptRecord>;
  listUserSnippets(
    userId: string,
    lessonId?: string,
  ): Promise<UserCodeSnippetRecord[]>;
  getCodeSnippet(
    userId: string,
    snippetId: string,
  ): Promise<UserCodeSnippetRecord | null>;
  saveCodeSnippet(
    input: SaveCodeSnippetInput,
  ): Promise<UserCodeSnippetRecord | null>;
  deleteCodeSnippet(userId: string, snippetId: string): Promise<boolean>;
}

function serializeProgress(
  row: typeof userLessonProgress.$inferSelect,
): UserLessonProgressRecord {
  return {
    id: row.id,
    userId: row.userId,
    lessonId: row.lessonId,
    status: row.status,
    lastLocale: row.lastLocale,
    lastVisitedAt: row.lastVisitedAt.toISOString(),
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
  };
}

function serializeBookmark(
  row: typeof userBookmarks.$inferSelect,
): UserBookmarkRecord {
  return {
    id: row.id,
    userId: row.userId,
    lessonId: row.lessonId,
    createdAt: row.createdAt.toISOString(),
  };
}

function serializeQuizAttempt(
  row: typeof userQuizAttempts.$inferSelect,
): UserQuizAttemptRecord {
  return {
    id: row.id,
    userId: row.userId,
    lessonId: row.lessonId,
    locale: row.locale,
    score: row.score,
    totalQuestions: row.totalQuestions,
    selectedAnswers: row.selectedAnswers,
    passed: row.passed,
    completedAt: row.completedAt.toISOString(),
  };
}

function serializeSnippet(
  row: typeof userCodeSnippets.$inferSelect,
): UserCodeSnippetRecord {
  return {
    id: row.id,
    userId: row.userId,
    lessonId: row.lessonId,
    title: row.title,
    html: row.html,
    css: row.css,
    js: row.js,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function ensureUserRecord(
  db: BloomDatabase,
  actor: LearnerActor,
): Promise<void> {
  await db
    .insert(users)
    .values({
      id: actor.userId,
      email: actor.email,
      displayName: actor.displayName,
    })
    .onConflictDoUpdate({
      target: users.id,
      set: {
        email: actor.email,
        displayName: actor.displayName,
      },
    });

  const [existingRole] = await db
    .select({ roleId: userRoles.roleId })
    .from(userRoles)
    .where(eq(userRoles.userId, actor.userId))
    .limit(1);

  if (!existingRole) {
    await db
      .insert(userRoles)
      .values({
        userId: actor.userId,
        roleId: actor.role,
      })
      .onConflictDoNothing();
  }
}

export class PostgresLearnerRepository implements LearnerProgressRepository {
  constructor(private readonly db: BloomDatabase) {}

  async listUserProgress(userId: string): Promise<UserLessonProgressRecord[]> {
    const rows = await this.db
      .select()
      .from(userLessonProgress)
      .where(eq(userLessonProgress.userId, userId))
      .orderBy(desc(userLessonProgress.lastVisitedAt));
    return rows.map(serializeProgress);
  }

  async listUserBookmarks(userId: string): Promise<UserBookmarkRecord[]> {
    const rows = await this.db
      .select()
      .from(userBookmarks)
      .where(eq(userBookmarks.userId, userId))
      .orderBy(desc(userBookmarks.createdAt));
    return rows.map(serializeBookmark);
  }

  async getLessonProgressState(
    userId: string,
    lessonId: string,
  ): Promise<LessonProgressSnapshot> {
    const [progressRows, bookmarkRows] = await Promise.all([
      this.db
        .select()
        .from(userLessonProgress)
        .where(
          and(
            eq(userLessonProgress.userId, userId),
            eq(userLessonProgress.lessonId, lessonId),
          ),
        )
        .limit(1),
      this.db
        .select()
        .from(userBookmarks)
        .where(
          and(
            eq(userBookmarks.userId, userId),
            eq(userBookmarks.lessonId, lessonId),
          ),
        )
        .limit(1),
    ]);

    const progress = progressRows[0];
    const bookmark = bookmarkRows[0];

    return {
      status: progress ? progress.status : "not_started",
      bookmarked: Boolean(bookmark),
      lastVisitedAt: progress ? progress.lastVisitedAt.toISOString() : null,
      completedAt: progress?.completedAt
        ? progress.completedAt.toISOString()
        : null,
    };
  }

  async recordLessonProgress(
    input: RecordLessonProgressInput,
  ): Promise<UserLessonProgressRecord> {
    const [existing] = await this.db
      .select()
      .from(userLessonProgress)
      .where(
        and(
          eq(userLessonProgress.userId, input.userId),
          eq(userLessonProgress.lessonId, input.lessonId),
        ),
      )
      .limit(1);

    const now = new Date();
    let nextStatus: "in_progress" | "completed" = "in_progress";
    let nextCompletedAt: Date | null = null;

    if (input.action === "complete") {
      nextStatus = "completed";
      nextCompletedAt = existing?.completedAt ?? now;
    } else if (input.action === "visit") {
      if (existing?.status === "completed") {
        nextStatus = "completed";
        nextCompletedAt = existing.completedAt ?? now;
      } else {
        nextStatus = "in_progress";
        nextCompletedAt = null;
      }
    } else {
      nextStatus = "in_progress";
      nextCompletedAt = null;
    }

    if (existing) {
      const [updated] = await this.db
        .update(userLessonProgress)
        .set({
          status: nextStatus,
          lastLocale: input.locale,
          lastVisitedAt: now,
          completedAt: nextCompletedAt,
        })
        .where(eq(userLessonProgress.id, existing.id))
        .returning();
      return serializeProgress(updated);
    }

    return this.db.transaction(async (tx) => {
      await ensureUserRecord(tx as unknown as BloomDatabase, input);

      const [inserted] = await tx
        .insert(userLessonProgress)
        .values({
          id: `ulp-${crypto.randomUUID()}`,
          userId: input.userId,
          lessonId: input.lessonId,
          status: nextStatus,
          lastLocale: input.locale,
          lastVisitedAt: now,
          completedAt: nextCompletedAt,
        })
        .returning();
      return serializeProgress(inserted);
    });
  }

  async setBookmark(
    input: SetBookmarkInput,
  ): Promise<{ bookmarked: boolean; createdAt: string | null }> {
    if (!input.bookmarked) {
      await this.db
        .delete(userBookmarks)
        .where(
          and(
            eq(userBookmarks.userId, input.userId),
            eq(userBookmarks.lessonId, input.lessonId),
          ),
        );
      return { bookmarked: false, createdAt: null };
    }

    return this.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(userBookmarks)
        .where(
          and(
            eq(userBookmarks.userId, input.userId),
            eq(userBookmarks.lessonId, input.lessonId),
          ),
        )
        .limit(1);

      if (existing) {
        return {
          bookmarked: true,
          createdAt: existing.createdAt.toISOString(),
        };
      }

      await ensureUserRecord(tx as unknown as BloomDatabase, input);

      const now = new Date();
      const [inserted] = await tx
        .insert(userBookmarks)
        .values({
          id: `ubm-${crypto.randomUUID()}`,
          userId: input.userId,
          lessonId: input.lessonId,
          createdAt: now,
        })
        .returning();

      return {
        bookmarked: true,
        createdAt: inserted.createdAt.toISOString(),
      };
    });
  }

  async listUserQuizAttempts(userId: string): Promise<UserQuizAttemptRecord[]> {
    const rows = await this.db
      .select()
      .from(userQuizAttempts)
      .where(eq(userQuizAttempts.userId, userId))
      .orderBy(desc(userQuizAttempts.completedAt));
    return rows.map(serializeQuizAttempt);
  }

  async getLessonQuizAttempt(
    userId: string,
    lessonId: string,
  ): Promise<UserQuizAttemptRecord | null> {
    const [row] = await this.db
      .select()
      .from(userQuizAttempts)
      .where(
        and(
          eq(userQuizAttempts.userId, userId),
          eq(userQuizAttempts.lessonId, lessonId),
        ),
      )
      .limit(1);
    return row ? serializeQuizAttempt(row) : null;
  }

  async saveQuizAttempt(
    input: SaveQuizAttemptInput,
  ): Promise<UserQuizAttemptRecord> {
    return this.db.transaction(async (tx) => {
      await ensureUserRecord(tx as unknown as BloomDatabase, input);
      const now = new Date();
      const [row] = await tx
        .insert(userQuizAttempts)
        .values({
          id: `uqa-${crypto.randomUUID()}`,
          userId: input.userId,
          lessonId: input.lessonId,
          locale: input.locale,
          score: input.score,
          totalQuestions: input.totalQuestions,
          selectedAnswers: input.selectedAnswers,
          passed: input.passed,
          completedAt: now,
        })
        .onConflictDoUpdate({
          target: [userQuizAttempts.userId, userQuizAttempts.lessonId],
          set: {
            locale: input.locale,
            score: input.score,
            totalQuestions: input.totalQuestions,
            selectedAnswers: input.selectedAnswers,
            passed: input.passed,
            completedAt: now,
          },
        })
        .returning();
      return serializeQuizAttempt(row);
    });
  }

  async listUserSnippets(
    userId: string,
    lessonId?: string,
  ): Promise<UserCodeSnippetRecord[]> {
    const condition = lessonId
      ? and(
          eq(userCodeSnippets.userId, userId),
          eq(userCodeSnippets.lessonId, lessonId),
        )
      : eq(userCodeSnippets.userId, userId);
    const rows = await this.db
      .select()
      .from(userCodeSnippets)
      .where(condition)
      .orderBy(desc(userCodeSnippets.updatedAt));
    return rows.map(serializeSnippet);
  }

  async getCodeSnippet(
    userId: string,
    snippetId: string,
  ): Promise<UserCodeSnippetRecord | null> {
    const [row] = await this.db
      .select()
      .from(userCodeSnippets)
      .where(
        and(
          eq(userCodeSnippets.id, snippetId),
          eq(userCodeSnippets.userId, userId),
        ),
      )
      .limit(1);
    return row ? serializeSnippet(row) : null;
  }

  async saveCodeSnippet(
    input: SaveCodeSnippetInput,
  ): Promise<UserCodeSnippetRecord | null> {
    return this.db.transaction(async (tx) => {
      await ensureUserRecord(tx as unknown as BloomDatabase, input);
      const now = new Date();

      if (input.id) {
        const [updated] = await tx
          .update(userCodeSnippets)
          .set({
            title: input.title,
            html: input.html,
            css: input.css,
            js: input.js,
            updatedAt: now,
          })
          .where(
            and(
              eq(userCodeSnippets.id, input.id),
              eq(userCodeSnippets.userId, input.userId),
            ),
          )
          .returning();
        return updated ? serializeSnippet(updated) : null;
      }

      const [inserted] = await tx
        .insert(userCodeSnippets)
        .values({
          id: `ucs-${crypto.randomUUID()}`,
          userId: input.userId,
          lessonId: input.lessonId ?? null,
          title: input.title,
          html: input.html,
          css: input.css,
          js: input.js,
          createdAt: now,
          updatedAt: now,
        })
        .returning();
      return serializeSnippet(inserted);
    });
  }

  async deleteCodeSnippet(
    userId: string,
    snippetId: string,
  ): Promise<boolean> {
    const deleted = await this.db
      .delete(userCodeSnippets)
      .where(
        and(
          eq(userCodeSnippets.id, snippetId),
          eq(userCodeSnippets.userId, userId),
        ),
      )
      .returning({ id: userCodeSnippets.id });
    return deleted.length > 0;
  }
}

export class SeedLearnerRepository implements LearnerProgressRepository {
  private readonly progressByUser = new Map<
    string,
    Map<string, UserLessonProgressRecord>
  >();
  private readonly bookmarksByUser = new Map<
    string,
    Map<string, UserBookmarkRecord>
  >();
  private readonly quizAttemptsByUser = new Map<
    string,
    Map<string, UserQuizAttemptRecord>
  >();
  private readonly snippetsByUser = new Map<
    string,
    Map<string, UserCodeSnippetRecord>
  >();

  async listUserProgress(userId: string): Promise<UserLessonProgressRecord[]> {
    const userMap = this.progressByUser.get(userId);
    if (!userMap) return [];
    return Array.from(userMap.values()).sort((a, b) =>
      b.lastVisitedAt.localeCompare(a.lastVisitedAt),
    );
  }

  async listUserBookmarks(userId: string): Promise<UserBookmarkRecord[]> {
    const userMap = this.bookmarksByUser.get(userId);
    if (!userMap) return [];
    return Array.from(userMap.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
  }

  async getLessonProgressState(
    userId: string,
    lessonId: string,
  ): Promise<LessonProgressSnapshot> {
    const progress = this.progressByUser.get(userId)?.get(lessonId);
    const bookmark = this.bookmarksByUser.get(userId)?.get(lessonId);
    return {
      status: progress ? progress.status : "not_started",
      bookmarked: Boolean(bookmark),
      lastVisitedAt: progress ? progress.lastVisitedAt : null,
      completedAt: progress?.completedAt ?? null,
    };
  }

  async recordLessonProgress(
    input: RecordLessonProgressInput,
  ): Promise<UserLessonProgressRecord> {
    let userMap = this.progressByUser.get(input.userId);
    if (!userMap) {
      userMap = new Map<string, UserLessonProgressRecord>();
      this.progressByUser.set(input.userId, userMap);
    }

    const existing = userMap.get(input.lessonId);
    const now = new Date().toISOString();
    let nextStatus: "in_progress" | "completed" = "in_progress";
    let nextCompletedAt: string | null = null;

    if (input.action === "complete") {
      nextStatus = "completed";
      nextCompletedAt = existing?.completedAt ?? now;
    } else if (input.action === "visit") {
      if (existing?.status === "completed") {
        nextStatus = "completed";
        nextCompletedAt = existing.completedAt ?? now;
      } else {
        nextStatus = "in_progress";
        nextCompletedAt = null;
      }
    } else {
      nextStatus = "in_progress";
      nextCompletedAt = null;
    }

    const record: UserLessonProgressRecord = {
      id: existing?.id ?? `ulp-${crypto.randomUUID()}`,
      userId: input.userId,
      lessonId: input.lessonId,
      status: nextStatus,
      lastLocale: input.locale,
      lastVisitedAt: now,
      completedAt: nextCompletedAt,
    };
    userMap.set(input.lessonId, record);
    return record;
  }

  async setBookmark(
    input: SetBookmarkInput,
  ): Promise<{ bookmarked: boolean; createdAt: string | null }> {
    let userMap = this.bookmarksByUser.get(input.userId);
    if (!userMap) {
      userMap = new Map<string, UserBookmarkRecord>();
      this.bookmarksByUser.set(input.userId, userMap);
    }

    if (!input.bookmarked) {
      userMap.delete(input.lessonId);
      return { bookmarked: false, createdAt: null };
    }

    const existing = userMap.get(input.lessonId);
    if (existing) {
      return { bookmarked: true, createdAt: existing.createdAt };
    }

    const createdAt = new Date().toISOString();
    userMap.set(input.lessonId, {
      id: `ubm-${crypto.randomUUID()}`,
      userId: input.userId,
      lessonId: input.lessonId,
      createdAt,
    });
    return { bookmarked: true, createdAt };
  }

  async listUserQuizAttempts(userId: string): Promise<UserQuizAttemptRecord[]> {
    const userMap = this.quizAttemptsByUser.get(userId);
    if (!userMap) return [];
    return Array.from(userMap.values()).sort((a, b) =>
      b.completedAt.localeCompare(a.completedAt),
    );
  }

  async getLessonQuizAttempt(
    userId: string,
    lessonId: string,
  ): Promise<UserQuizAttemptRecord | null> {
    return this.quizAttemptsByUser.get(userId)?.get(lessonId) ?? null;
  }

  async saveQuizAttempt(
    input: SaveQuizAttemptInput,
  ): Promise<UserQuizAttemptRecord> {
    let userMap = this.quizAttemptsByUser.get(input.userId);
    if (!userMap) {
      userMap = new Map<string, UserQuizAttemptRecord>();
      this.quizAttemptsByUser.set(input.userId, userMap);
    }
    const existing = userMap.get(input.lessonId);
    const record: UserQuizAttemptRecord = {
      id: existing?.id ?? `uqa-${crypto.randomUUID()}`,
      userId: input.userId,
      lessonId: input.lessonId,
      locale: input.locale,
      score: input.score,
      totalQuestions: input.totalQuestions,
      selectedAnswers: { ...input.selectedAnswers },
      passed: input.passed,
      completedAt: new Date().toISOString(),
    };
    userMap.set(input.lessonId, record);
    return record;
  }

  async listUserSnippets(
    userId: string,
    lessonId?: string,
  ): Promise<UserCodeSnippetRecord[]> {
    const userMap = this.snippetsByUser.get(userId);
    if (!userMap) return [];
    return Array.from(userMap.values())
      .filter((s) => !lessonId || s.lessonId === lessonId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getCodeSnippet(
    userId: string,
    snippetId: string,
  ): Promise<UserCodeSnippetRecord | null> {
    return this.snippetsByUser.get(userId)?.get(snippetId) ?? null;
  }

  async saveCodeSnippet(
    input: SaveCodeSnippetInput,
  ): Promise<UserCodeSnippetRecord | null> {
    let userMap = this.snippetsByUser.get(input.userId);
    if (!userMap) {
      userMap = new Map<string, UserCodeSnippetRecord>();
      this.snippetsByUser.set(input.userId, userMap);
    }

    const now = new Date().toISOString();
    if (input.id) {
      const existing = userMap.get(input.id);
      if (!existing) return null;
      const updated: UserCodeSnippetRecord = {
        ...existing,
        title: input.title,
        html: input.html,
        css: input.css,
        js: input.js,
        updatedAt: now,
      };
      userMap.set(updated.id, updated);
      return updated;
    }

    const created: UserCodeSnippetRecord = {
      id: `ucs-${crypto.randomUUID()}`,
      userId: input.userId,
      lessonId: input.lessonId ?? null,
      title: input.title,
      html: input.html,
      css: input.css,
      js: input.js,
      createdAt: now,
      updatedAt: now,
    };
    userMap.set(created.id, created);
    return created;
  }

  async deleteCodeSnippet(
    userId: string,
    snippetId: string,
  ): Promise<boolean> {
    const userMap = this.snippetsByUser.get(userId);
    if (!userMap) return false;
    return userMap.delete(snippetId);
  }
}

const globalForLearnerRepo = globalThis as unknown as {
  __bloomstackSeedLearnerRepo?: SeedLearnerRepository;
};

export function getLearnerProgressRepository(): LearnerProgressRepository {
  const env = getServerEnv();
  if (env.CONTENT_SOURCE === "postgres") {
    return new PostgresLearnerRepository(getDb());
  }

  if (env.NODE_ENV === "production") {
    throw new Error(
      "Refusing to initialize SeedLearnerRepository in production.",
    );
  }

  if (!globalForLearnerRepo.__bloomstackSeedLearnerRepo) {
    globalForLearnerRepo.__bloomstackSeedLearnerRepo =
      new SeedLearnerRepository();
  }
  return globalForLearnerRepo.__bloomstackSeedLearnerRepo;
}
