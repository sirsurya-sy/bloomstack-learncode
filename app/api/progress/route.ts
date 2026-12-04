import { NextResponse } from "next/server";

import { getLearnerProgressRepository } from "@/db/repositories/learner-repository";
import { handleAuthApiError } from "@/lib/auth/guards";
import { getSessionUser, requireServerPermission } from "@/lib/auth/session";
import { isPublishedLessonId } from "@/lib/content/published-cache";
import { progressMutationSchema } from "@/lib/validation/progress";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getSessionUser();
  const { searchParams } = new URL(request.url);
  const lessonId = searchParams.get("lessonId")?.trim();

  if (!user) {
    return NextResponse.json(
      lessonId
        ? {
            authenticated: false,
            status: "not_started",
            bookmarked: false,
            lastVisitedAt: null,
            completedAt: null,
          }
        : { authenticated: false, items: [] },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }

  const repo = getLearnerProgressRepository();
  if (lessonId) {
    const state = await repo.getLessonProgressState(user.id, lessonId);
    return NextResponse.json(
      { authenticated: true, ...state },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }

  const items = await repo.listUserProgress(user.id);
  return NextResponse.json(
    { authenticated: true, items },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  try {
    const user = await requireServerPermission("progress:write_own");

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const parsed = progressMutationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid progress payload." },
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

    const progress = await getLearnerProgressRepository().recordLessonProgress({
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      lessonId: parsed.data.lessonId,
      action: parsed.data.action,
      locale: parsed.data.locale,
    });

    return NextResponse.json({ progress }, { status: 200 });
  } catch (error) {
    return handleAuthApiError(error);
  }
}
