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

export interface ProgressTimelinePoint {
  dateKey: string;
  completedCumulative: number;
  engagedCumulative: number;
  completedOnDay: number;
  quizzesPassedCumulative: number;
  engagedOnDay?: number;
  quizzesPassedOnDay?: number;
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
  progressTimeline: ProgressTimelinePoint[];
}

function shiftUtcDays(dayKey: string, deltaDays: number): string {
  const [year, month, day] = dayKey.split("-").map(Number);
  const dt = new Date(Date.UTC(year ?? 2026, (month ?? 1) - 1, day ?? 1));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

function buildProgressTimeline(input: {
  validLessonIds: Set<string>;
  progressRecords: readonly UserLessonProgressRecord[];
  quizAttempts: readonly UserQuizAttemptRecord[];
  now?: Date;
}): ProgressTimelinePoint[] {
  const todayKey = (input.now ?? new Date()).toISOString().slice(0, 10);
  const completedDeltaByDay = new Map<string, number>();
  const engagedDeltaByDay = new Map<string, number>();
  const quizPassedDeltaByDay = new Map<string, number>();
  const eventDays: string[] = [];

  for (const rec of input.progressRecords) {
    if (!input.validLessonIds.has(rec.lessonId)) continue;
    const visitedDay = rec.lastVisitedAt.slice(0, 10);
    const completedDay =
      rec.status === "completed" && rec.completedAt
        ? rec.completedAt.slice(0, 10)
        : null;
    const engagedDay =
      completedDay && completedDay < visitedDay ? completedDay : visitedDay;

    engagedDeltaByDay.set(engagedDay, (engagedDeltaByDay.get(engagedDay) ?? 0) + 1);
    eventDays.push(engagedDay);

    if (completedDay) {
      completedDeltaByDay.set(
        completedDay,
        (completedDeltaByDay.get(completedDay) ?? 0) + 1,
      );
      eventDays.push(completedDay);
    }
  }

  for (const attempt of input.quizAttempts) {
    if (!input.validLessonIds.has(attempt.lessonId) || !attempt.passed) continue;
    const day = attempt.completedAt.slice(0, 10);
    quizPassedDeltaByDay.set(day, (quizPassedDeltaByDay.get(day) ?? 0) + 1);
    eventDays.push(day);
  }

  eventDays.sort();
  const defaultHistoryStart = shiftUtcDays(todayKey, -29);
  const maxHistoryStart = shiftUtcDays(todayKey, -179);
  const earliestEvent = eventDays[0];
  const windowStart = !earliestEvent
    ? defaultHistoryStart
    : earliestEvent < maxHistoryStart
      ? maxHistoryStart
      : earliestEvent < defaultHistoryStart
        ? earliestEvent
        : defaultHistoryStart;

  const cursorStart =
    earliestEvent && earliestEvent < windowStart ? earliestEvent : windowStart;

  const points: ProgressTimelinePoint[] = [];
  let completedCumulative = 0;
  let engagedCumulative = 0;
  let quizzesPassedCumulative = 0;

  let cursor = cursorStart;
  while (cursor <= todayKey) {
    const completedOnDay = completedDeltaByDay.get(cursor) ?? 0;
    const engagedOnDay = engagedDeltaByDay.get(cursor) ?? 0;
    const quizzesPassedOnDay = quizPassedDeltaByDay.get(cursor) ?? 0;
    completedCumulative += completedOnDay;
    engagedCumulative += engagedOnDay;
    quizzesPassedCumulative += quizzesPassedOnDay;

    if (cursor >= windowStart) {
      points.push({
        dateKey: cursor,
        completedCumulative,
        engagedCumulative,
        completedOnDay,
        quizzesPassedCumulative,
        engagedOnDay,
        quizzesPassedOnDay,
      });
    }
    cursor = shiftUtcDays(cursor, 1);
  }

  return points;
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

  const progressTimeline = buildProgressTimeline({
    validLessonIds: new Set(summaryByLessonId.keys()),
    progressRecords: input.progressRecords,
    quizAttempts: input.quizAttempts ?? [],
  });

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
    progressTimeline,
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
