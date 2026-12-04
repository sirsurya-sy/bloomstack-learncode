import { NextResponse } from "next/server";

import { getLearnerProgressRepository } from "@/db/repositories/learner-repository";
import { getSessionUser } from "@/lib/auth/session";
import type { UserQuizAttemptRecord } from "@/lib/validation/progress";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      {
        user: null,
        progressByLessonId: {},
        bookmarkedLessonIds: [],
        quizByLessonId: {},
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }

  const repo = getLearnerProgressRepository();
  const [progressRecords, bookmarkRecords, quizAttempts] = await Promise.all([
    repo.listUserProgress(user.id),
    repo.listUserBookmarks(user.id),
    repo.listUserQuizAttempts(user.id),
  ]);

  const progressByLessonId: Record<
    string,
    "not_started" | "in_progress" | "completed"
  > = {};
  for (const rec of progressRecords) {
    progressByLessonId[rec.lessonId] = rec.status;
  }

  const bookmarkedLessonIds = bookmarkRecords.map((rec) => rec.lessonId);

  const quizByLessonId: Record<string, UserQuizAttemptRecord> = {};
  for (const attempt of quizAttempts) {
    quizByLessonId[attempt.lessonId] = attempt;
  }

  return NextResponse.json(
    {
      user,
      progressByLessonId,
      bookmarkedLessonIds,
      quizByLessonId,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
