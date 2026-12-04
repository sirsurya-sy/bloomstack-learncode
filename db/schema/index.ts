import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("bloom_role", [
  "guest",
  "user",
  "editor",
  "reviewer",
  "admin",
  "super_admin",
]);

export const localeEnum = pgEnum("bloom_locale", ["en", "id"]);

export const contentStatusEnum = pgEnum("bloom_content_status", [
  "draft",
  "in_review",
  "published",
  "archived",
]);

export const difficultyEnum = pgEnum("bloom_difficulty", [
  "beginner",
  "intermediate",
  "advanced",
]);

export const learningProgressStatusEnum = pgEnum(
  "bloom_learning_progress_status",
  ["in_progress", "completed"],
);

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  displayName: text("display_name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const roles = pgTable("roles", {
  id: roleEnum("id").primaryKey(),
  description: text("description").notNull(),
});

export const permissions = pgTable("permissions", {
  id: text("id").primaryKey(),
  description: text("description").notNull(),
});

export const rolePermissions = pgTable(
  "role_permissions",
  {
    roleId: roleEnum("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    permissionId: text("permission_id")
      .notNull()
      .references(() => permissions.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.roleId, table.permissionId] })],
);

export const userRoles = pgTable(
  "user_roles",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    roleId: roleEnum("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    assignedAt: timestamp("assigned_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.roleId] })],
);

export const technologies = pgTable("technologies", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  descriptionEn: text("description_en").notNull(),
  descriptionId: text("description_id").notNull(),
  iconAsset: text("icon_asset").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const categories = pgTable(
  "categories",
  {
    id: text("id").primaryKey(),
    technologyId: text("technology_id")
      .notNull()
      .references(() => technologies.id, { onDelete: "cascade" }),
    slug: text("slug").notNull().unique(),
    nameEn: text("name_en").notNull(),
    nameId: text("name_id").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [index("categories_tech_idx").on(table.technologyId)],
);

export const lessons = pgTable(
  "lessons",
  {
    id: text("id").primaryKey(),
    technologyId: text("technology_id")
      .notNull()
      .references(() => technologies.id, { onDelete: "cascade" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    slug: text("slug").notNull().unique(),
    difficulty: difficultyEnum("difficulty").notNull().default("beginner"),
    estimatedMinutes: integer("estimated_minutes").notNull().default(10),
    prerequisites: jsonb("prerequisites").$type<string[]>().notNull().default([]),
    relatedSlugs: jsonb("related_slugs").$type<string[]>().notNull().default([]),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    index("lessons_tech_idx").on(table.technologyId),
    index("lessons_cat_idx").on(table.categoryId),
  ],
);

export const lessonTranslations = pgTable(
  "lesson_translations",
  {
    id: text("id").primaryKey(),
    lessonId: text("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    locale: localeEnum("locale").notNull(),
    status: contentStatusEnum("status").notNull().default("draft"),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    mdxBody: text("mdx_body").notNull(),
    expectedOutput: text("expected_output").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("lesson_translations_lesson_locale_uq").on(
      table.lessonId,
      table.locale,
    ),
    index("lesson_translations_status_locale_idx").on(
      table.status,
      table.locale,
    ),
  ],
);

export const lessonRevisions = pgTable(
  "lesson_revisions",
  {
    id: text("id").primaryKey(),
    lessonTranslationId: text("lesson_translation_id")
      .notNull()
      .references(() => lessonTranslations.id, { onDelete: "cascade" }),
    versionNumber: integer("version_number").notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    mdxBody: text("mdx_body").notNull(),
    authorId: text("author_id").notNull(),
    note: text("note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("lesson_revisions_translation_ver_uq").on(
      table.lessonTranslationId,
      table.versionNumber,
    ),
  ],
);

export const codeExamples = pgTable(
  "code_examples",
  {
    id: text("id").primaryKey(),
    lessonTranslationId: text("lesson_translation_id")
      .notNull()
      .references(() => lessonTranslations.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    html: text("html").notNull().default(""),
    css: text("css").notNull().default(""),
    js: text("js").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [index("code_examples_translation_idx").on(table.lessonTranslationId)],
);

export const learningPaths = pgTable(
  "learning_paths",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    locale: localeEnum("locale").notNull(),
    status: contentStatusEnum("status").notNull().default("draft"),
    title: text("title").notNull(),
    description: text("description").notNull(),
    estimatedMinutes: integer("estimated_minutes").notNull().default(30),
  },
  (table) => [
    uniqueIndex("learning_paths_slug_locale_uq").on(table.slug, table.locale),
    index("learning_paths_status_locale_idx").on(table.status, table.locale),
  ],
);

export const learningPathItems = pgTable(
  "learning_path_items",
  {
    id: text("id").primaryKey(),
    pathId: text("path_id")
      .notNull()
      .references(() => learningPaths.id, { onDelete: "cascade" }),
    lessonId: text("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    stepOrder: integer("step_order").notNull().default(0),
  },
  (table) => [index("learning_path_items_path_idx").on(table.pathId)],
);

export const mediaAssets = pgTable("media_assets", {
  id: text("id").primaryKey(),
  storagePath: text("storage_path").notNull().unique(),
  mimeType: text("mime_type").notNull(),
  byteSize: integer("byte_size").notNull(),
  uploadedBy: text("uploaded_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    actorId: text("actor_id").notNull(),
    actorRole: roleEnum("actor_role").notNull(),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    metadata: jsonb("metadata")
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("audit_logs_entity_idx").on(table.entityType, table.entityId)],
);

export const userLessonProgress = pgTable(
  "user_lesson_progress",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lessonId: text("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    status: learningProgressStatusEnum("status")
      .notNull()
      .default("in_progress"),
    lastLocale: localeEnum("last_locale").notNull().default("en"),
    lastVisitedAt: timestamp("last_visited_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("user_lesson_progress_user_lesson_uq").on(
      table.userId,
      table.lessonId,
    ),
    index("user_lesson_progress_user_visited_idx").on(
      table.userId,
      table.lastVisitedAt,
    ),
  ],
);

export const userBookmarks = pgTable(
  "user_bookmarks",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lessonId: text("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("user_bookmarks_user_lesson_uq").on(
      table.userId,
      table.lessonId,
    ),
    index("user_bookmarks_user_created_idx").on(table.userId, table.createdAt),
  ],
);

export const userQuizAttempts = pgTable(
  "user_quiz_attempts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lessonId: text("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    locale: localeEnum("locale").notNull().default("en"),
    score: integer("score").notNull(),
    totalQuestions: integer("total_questions").notNull(),
    selectedAnswers: jsonb("selected_answers")
      .$type<Record<string, number>>()
      .notNull()
      .default({}),
    passed: boolean("passed").notNull().default(false),
    completedAt: timestamp("completed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("user_quiz_attempts_user_lesson_uq").on(
      table.userId,
      table.lessonId,
    ),
    index("user_quiz_attempts_user_completed_idx").on(
      table.userId,
      table.completedAt,
    ),
  ],
);

export const userCodeSnippets = pgTable(
  "user_code_snippets",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lessonId: text("lesson_id").references(() => lessons.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    html: text("html").notNull().default(""),
    css: text("css").notNull().default(""),
    js: text("js").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("user_code_snippets_user_updated_idx").on(
      table.userId,
      table.updatedAt,
    ),
  ],
);
