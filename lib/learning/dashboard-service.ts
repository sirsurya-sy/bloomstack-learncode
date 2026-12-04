import type {
  PublishedLearningPathDetail,
  PublishedLessonSummary,
} from "@/db/repositories/content-repository";
import { getLearnerProgressRepository } from "@/db/repositories/learner-repository";
import {
  getCachedPublishedLessonSummaries,
  getCachedPublishedPaths,
  getCachedPublishedTechnologies,
} from "@/lib/content/published-cache";
import type { Locale } from "@/lib/i18n/locales";
import type { LearningPathRecord, TechnologyRecord } from "@/lib/validation/content";
import type {
  UserBookmarkRecord,
  UserCodeSnippetRecord,
  UserLessonProgressRecord,
  UserQuizAttemptRecord,
} from "@/lib/validation/progress";

export interface TechnologyProgressSummary {
  technology: TechnologyRecord;
  completedCount: number;
  totalCount: number;
  percent: number;
}

export interface PathStepProgress {
  summary: PublishedLessonSummary;
  status: "not_started" | "in_progress" | "completed";
}

export interface PathProgressSummary {
  path: LearningPathRecord;
  completedSteps: number;
  totalSteps: number;
  percent: number;
  nextStep: PublishedLessonSummary | null;
  steps: PathStepProgress[];
}

export interface LearningJourneyItem {
  summary: PublishedLessonSummary;
  completedAt: string;
  lastLocale: Locale;
  quizScore?: {
    score: number;
    totalQuestions: number;
    passed: boolean;
  } | null;
}

export interface BookmarkedLessonItem {
  summary: PublishedLessonSummary;
  createdAt: string;
}

export interface SavedSnippetItem {
  snippet: UserCodeSnippetRecord;
  lessonSummary: PublishedLessonSummary | null;
}

export interface LearnerDashboardSummary {
  totalPublishedLessons: number;
  completedLessonsCount: number;
  inProgressLessonsCount: number;
  completedMinutes: number;
  overallPercent: number;
  passedQuizzesCount: number;
  attemptedQuizzesCount: number;
  continueLesson: PublishedLessonSummary | null;
  technologyProgress: TechnologyProgressSummary[];
  pathProgress: PathProgressSummary[];
  journeyItems: LearningJourneyItem[];
  bookmarkedItems: BookmarkedLessonItem[];
  savedSnippets: SavedSnippetItem[];
}

export function buildDashboardSummary(input: {
  technologies: readonly TechnologyRecord[];
  publishedLessons: readonly PublishedLessonSummary[];
  publishedPaths: readonly PublishedLearningPathDetail[];
  progressRecords: readonly UserLessonProgressRecord[];
  bookmarkRecords: readonly UserBookmarkRecord[];
  quizAttempts?: readonly UserQuizAttemptRecord[];
  codeSnippets?: readonly UserCodeSnippetRecord[];
}): LearnerDashboardSummary {
  const summaryByLessonId = new Map<string, PublishedLessonSummary>(
    input.publishedLessons.map((item) => [item.lesson.id, item]),
  );
  const progressByLessonId = new Map<string, UserLessonProgressRecord>(
    input.progressRecords.map((rec) => [rec.lessonId, rec]),
  );

  let completedLessonsCount = 0;
  let inProgressLessonsCount = 0;
  let completedMinutes = 0;

  for (const item of input.publishedLessons) {
    const progress = progressByLessonId.get(item.lesson.id);
    if (!progress) continue;
    if (progress.status === "completed") {
      completedLessonsCount += 1;
      completedMinutes += item.lesson.estimatedMinutes;
    } else if (progress.status === "in_progress") {
      inProgressLessonsCount += 1;
    }
  }

  const totalPublishedLessons = input.publishedLessons.length;
  const overallPercent =
    totalPublishedLessons > 0
      ? Math.round((completedLessonsCount / totalPublishedLessons) * 100)
      : 0;

  const sortedByVisit = [...input.progressRecords]
    .filter((rec) => summaryByLessonId.has(rec.lessonId))
    .sort((a, b) => b.lastVisitedAt.localeCompare(a.lastVisitedAt));

  const latestInProgress = sortedByVisit.find(
    (rec) => rec.status === "in_progress",
  );
  let continueLesson: PublishedLessonSummary | null = latestInProgress
    ? (summaryByLessonId.get(latestInProgress.lessonId) ?? null)
    : null;

  if (!continueLesson) {
    for (const { steps } of input.publishedPaths) {
      const nextUnfinished = steps.find(
        (step) =>
          progressByLessonId.get(step.lesson.id)?.status !== "completed",
      );
      if (nextUnfinished) {
        continueLesson = nextUnfinished;
        break;
      }
    }
  }

  if (!continueLesson) {
    continueLesson =
      input.publishedLessons.find(
        (item) => progressByLessonId.get(item.lesson.id)?.status !== "completed",
      ) ?? null;
  }

  const technologyProgress: TechnologyProgressSummary[] = [...input.technologies]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((technology) => {
      const techLessons = input.publishedLessons.filter(
        (item) => item.technology.id === technology.id,
      );
      const completedCount = techLessons.filter(
        (item) => progressByLessonId.get(item.lesson.id)?.status === "completed",
      ).length;
      const totalCount = techLessons.length;
      const percent =
        totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

      return {
        technology,
        completedCount,
        totalCount,
        percent,
      };
    });

  const pathProgress: PathProgressSummary[] = input.publishedPaths.map(
    ({ path, steps }) => {
      const stepItems: PathStepProgress[] = steps.map((summary) => {
        const rec = progressByLessonId.get(summary.lesson.id);
        return {
          summary,
          status: rec ? rec.status : "not_started",
        };
      });
      const completedSteps = stepItems.filter(
        (s) => s.status === "completed",
      ).length;
      const totalSteps = stepItems.length;
      const percent =
        totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;
      const nextStep =
        stepItems.find((s) => s.status !== "completed")?.summary ?? null;

      return {
        path,
        completedSteps,
        totalSteps,
        percent,
        nextStep,
        steps: stepItems,
      };
    },
  );

  const quizAttemptByLessonId = new Map<string, UserQuizAttemptRecord>(
    (input.quizAttempts ?? []).map((att) => [att.lessonId, att]),
  );

  let passedQuizzesCount = 0;
  let attemptedQuizzesCount = 0;
  for (const att of quizAttemptByLessonId.values()) {
    if (!summaryByLessonId.has(att.lessonId)) continue;
    attemptedQuizzesCount += 1;
    if (att.passed) passedQuizzesCount += 1;
  }

  const journeyItems: LearningJourneyItem[] = input.progressRecords
    .filter(
      (rec): rec is UserLessonProgressRecord & { completedAt: string } =>
        rec.status === "completed" &&
        Boolean(rec.completedAt) &&
        summaryByLessonId.has(rec.lessonId),
    )
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    .map((rec) => {
      const attempt = quizAttemptByLessonId.get(rec.lessonId);
      return {
        summary: summaryByLessonId.get(rec.lessonId)!,
        completedAt: rec.completedAt,
        lastLocale: rec.lastLocale,
        quizScore: attempt
          ? {
              score: attempt.score,
              totalQuestions: attempt.totalQuestions,
              passed: attempt.passed,
            }
          : null,
      };
    });

  const bookmarkedItems: BookmarkedLessonItem[] = [...input.bookmarkRecords]
    .filter((rec) => summaryByLessonId.has(rec.lessonId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((rec) => ({
      summary: summaryByLessonId.get(rec.lessonId)!,
      createdAt: rec.createdAt,
    }));

  const savedSnippets: SavedSnippetItem[] = [...(input.codeSnippets ?? [])]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((snippet) => ({
      snippet,
      lessonSummary: snippet.lessonId
        ? (summaryByLessonId.get(snippet.lessonId) ?? null)
        : null,
    }));

  return {
    totalPublishedLessons,
    completedLessonsCount,
    inProgressLessonsCount,
    completedMinutes,
    overallPercent,
    passedQuizzesCount,
    attemptedQuizzesCount,
    continueLesson,
    technologyProgress,
    pathProgress,
    journeyItems,
    bookmarkedItems,
    savedSnippets,
  };
}

export async function getUserDashboardSummary(
  userId: string,
  locale: Locale,
): Promise<LearnerDashboardSummary> {
  const learnerRepo = getLearnerProgressRepository();
  const [
    technologies,
    publishedLessons,
    publishedPaths,
    progressRecords,
    bookmarkRecords,
    quizAttempts,
    codeSnippets,
  ] = await Promise.all([
    getCachedPublishedTechnologies(),
    getCachedPublishedLessonSummaries(locale),
    getCachedPublishedPaths(locale),
    learnerRepo.listUserProgress(userId),
    learnerRepo.listUserBookmarks(userId),
    learnerRepo.listUserQuizAttempts(userId),
    learnerRepo.listUserSnippets(userId),
  ]);

  return buildDashboardSummary({
    technologies,
    publishedLessons,
    publishedPaths,
    progressRecords,
    bookmarkRecords,
    quizAttempts,
    codeSnippets,
  });
}
