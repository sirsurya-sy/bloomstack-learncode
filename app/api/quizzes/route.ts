import { NextResponse } from "next/server";

import { getLearnerProgressRepository } from "@/db/repositories/learner-repository";
import { handleAuthApiError } from "@/lib/auth/guards";
import { getSessionUser, requireServerPermission } from "@/lib/auth/session";
import { isPublishedLessonId } from "@/lib/content/published-cache";
import { gradeLessonQuiz } from "@/lib/learning/lesson-quizzes";
import { quizSubmitSchema } from "@/lib/validation/progress";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getSessionUser();
  const { searchParams } = new URL(request.url);
  const lessonId = searchParams.get("lessonId")?.trim();

  if (!user) {
    return NextResponse.json(
      lessonId
        ? { authenticated: false, attempt: null }
        : { authenticated: false, items: [] },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }

  const repo = getLearnerProgressRepository();
  if (lessonId) {
    const attempt = await repo.getLessonQuizAttempt(user.id, lessonId);
    return NextResponse.json(
      { authenticated: true, attempt },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }

  const items = await repo.listUserQuizAttempts(user.id);
  return NextResponse.json(
    { authenticated: true, items },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  try {
    const user = await requireServerPermission("quizzes:write_own");

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const parsed = quizSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid quiz submission payload." },
        { status: 400 },
      );
    }

    const exists = await isPublishedLessonId(parsed.data.lessonId);
    if (!exists) {
      return NextResponse.json(
        { error: "Published lesson not found." },
        { status: 404 },
      );
    }

    const graded = gradeLessonQuiz(
      parsed.data.lessonId,
      parsed.data.locale,
      parsed.data.answers,
    );
    if (!graded) {
      return NextResponse.json(
        { error: "Quiz not available for this lesson." },
        { status: 404 },
      );
    }

    const attempt = await getLearnerProgressRepository().saveQuizAttempt({
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      lessonId: parsed.data.lessonId,
      locale: parsed.data.locale,
      score: graded.score,
      totalQuestions: graded.totalQuestions,
      selectedAnswers: graded.sanitizedAnswers,
      passed: graded.passed,
    });

    return NextResponse.json(
      {
        attempt,
        grading: {
          score: graded.score,
          totalQuestions: graded.totalQuestions,
          passThreshold: graded.passThreshold,
          passed: graded.passed,
          results: graded.results,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    return handleAuthApiError(error);
  }
}
