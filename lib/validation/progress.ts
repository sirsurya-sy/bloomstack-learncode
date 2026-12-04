import { z } from "zod";

import { supportedLocales } from "@/lib/i18n/locales";

export const learningProgressStatuses = ["in_progress", "completed"] as const;
export type LearningProgressStatus = (typeof learningProgressStatuses)[number];

export const progressMutationSchema = z.object({
  lessonId: z.string().min(1).max(120),
  locale: z.enum(supportedLocales).default("en"),
  action: z.enum(["visit", "complete", "reset"]),
});

export const bookmarkMutationSchema = z.object({
  lessonId: z.string().min(1).max(120),
  bookmarked: z.boolean(),
});

export const userLessonProgressRecordSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  lessonId: z.string().min(1),
  status: z.enum(learningProgressStatuses),
  lastLocale: z.enum(supportedLocales),
  lastVisitedAt: z.string().min(1),
  completedAt: z.string().nullable(),
});

export const userBookmarkRecordSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  lessonId: z.string().min(1),
  createdAt: z.string().min(1),
});

export const quizSubmitSchema = z.object({
  lessonId: z.string().min(1).max(120),
  locale: z.enum(supportedLocales).default("en"),
  answers: z.record(z.string().min(1).max(120), z.number().int().min(0).max(10)),
});

export const snippetSaveSchema = z
  .object({
    id: z.string().min(1).max(120).optional(),
    lessonId: z.string().min(1).max(120).nullable().optional(),
    title: z.string().trim().min(2).max(80),
    html: z.string().max(30_000).default(""),
    css: z.string().max(30_000).default(""),
    js: z.string().max(30_000).default(""),
  })
  .refine(
    (data) =>
      data.html.trim().length > 0 ||
      data.css.trim().length > 0 ||
      data.js.trim().length > 0,
    {
      message: "Snippet must contain HTML, CSS, or JavaScript code.",
    },
  );

export const userQuizAttemptRecordSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  lessonId: z.string().min(1),
  locale: z.enum(supportedLocales),
  score: z.number().int().min(0),
  totalQuestions: z.number().int().min(1),
  selectedAnswers: z.record(z.string(), z.number().int().min(0)),
  passed: z.boolean(),
  completedAt: z.string().min(1),
});

export const userCodeSnippetRecordSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  lessonId: z.string().nullable(),
  title: z.string().min(2).max(80),
  html: z.string(),
  css: z.string(),
  js: z.string(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export type ProgressMutationInput = z.infer<typeof progressMutationSchema>;
export type BookmarkMutationInput = z.infer<typeof bookmarkMutationSchema>;
export type QuizSubmitInput = z.infer<typeof quizSubmitSchema>;
export type SnippetSaveInput = z.infer<typeof snippetSaveSchema>;
export type UserLessonProgressRecord = z.infer<
  typeof userLessonProgressRecordSchema
>;
export type UserBookmarkRecord = z.infer<typeof userBookmarkRecordSchema>;
export type UserQuizAttemptRecord = z.infer<typeof userQuizAttemptRecordSchema>;
export type UserCodeSnippetRecord = z.infer<typeof userCodeSnippetRecordSchema>;
