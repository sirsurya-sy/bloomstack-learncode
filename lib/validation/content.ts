import { z } from "zod";

import { contentStatuses } from "@/lib/content/workflow";
import { supportedLocales } from "@/lib/i18n/locales";

export const difficultyLevels = [
  "beginner",
  "intermediate",
  "advanced",
] as const;

export type DifficultyLevel = (typeof difficultyLevels)[number];

export const slugSchema = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Must be a lowercase kebab-case slug.");

export const technologySchema = z.object({
  id: z.string().min(1),
  slug: slugSchema,
  name: z.string().min(1).max(80),
  descriptionEn: z.string().min(1),
  descriptionId: z.string().min(1),
  iconAsset: z.string().min(1),
  sortOrder: z.number().int().nonnegative(),
});

export const categorySchema = z.object({
  id: z.string().min(1),
  technologyId: z.string().min(1),
  slug: slugSchema,
  nameEn: z.string().min(1).max(100),
  nameId: z.string().min(1).max(100),
  sortOrder: z.number().int().nonnegative(),
});

export const lessonSchema = z.object({
  id: z.string().min(1),
  technologyId: z.string().min(1),
  categoryId: z.string().min(1),
  slug: slugSchema,
  difficulty: z.enum(difficultyLevels),
  estimatedMinutes: z.number().int().positive().max(240),
  prerequisites: z.array(slugSchema),
  relatedSlugs: z.array(slugSchema),
  sortOrder: z.number().int().nonnegative(),
});

export const lessonTranslationSchema = z.object({
  id: z.string().min(1),
  lessonId: z.string().min(1),
  locale: z.enum(supportedLocales),
  status: z.enum(contentStatuses),
  title: z.string().min(1).max(180),
  summary: z.string().min(1).max(400),
  mdxBody: z.string().min(1),
  expectedOutput: z.string().min(1),
  updatedAt: z.string().min(1),
  publishedAt: z.string().nullable(),
});

export const codeExampleSchema = z.object({
  id: z.string().min(1),
  lessonTranslationId: z.string().min(1),
  title: z.string().min(1).max(140),
  html: z.string(),
  css: z.string(),
  js: z.string(),
  sortOrder: z.number().int().nonnegative(),
});

export const learningPathSchema = z.object({
  id: z.string().min(1),
  slug: slugSchema,
  locale: z.enum(supportedLocales),
  status: z.enum(contentStatuses),
  title: z.string().min(1).max(160),
  description: z.string().min(1).max(500),
  estimatedMinutes: z.number().int().positive(),
});

export const learningPathItemSchema = z.object({
  id: z.string().min(1),
  pathId: z.string().min(1),
  lessonId: z.string().min(1),
  stepOrder: z.number().int().nonnegative(),
});

export const lessonRevisionSchema = z.object({
  id: z.string().min(1),
  lessonTranslationId: z.string().min(1),
  versionNumber: z.number().int().positive(),
  title: z.string().min(1),
  summary: z.string().min(1),
  mdxBody: z.string().min(1),
  authorId: z.string().min(1),
  note: z.string(),
  createdAt: z.string().min(1),
});

export const auditLogSchema = z.object({
  id: z.string().min(1),
  actorId: z.string().min(1),
  actorRole: z.string().min(1),
  action: z.string().min(1),
  entityType: z.string().min(1),
  entityId: z.string().min(1),
  metadata: z.record(z.string(), z.unknown()),
  createdAt: z.string().min(1),
});

export type TechnologyRecord = z.infer<typeof technologySchema>;
export type CategoryRecord = z.infer<typeof categorySchema>;
export type LessonRecord = z.infer<typeof lessonSchema>;
export type LessonTranslationRecord = z.infer<typeof lessonTranslationSchema>;
export type CodeExampleRecord = z.infer<typeof codeExampleSchema>;
export type LearningPathRecord = z.infer<typeof learningPathSchema>;
export type LearningPathItemRecord = z.infer<typeof learningPathItemSchema>;
export type LessonRevisionRecord = z.infer<typeof lessonRevisionSchema>;
export type AuditLogRecord = z.infer<typeof auditLogSchema>;
