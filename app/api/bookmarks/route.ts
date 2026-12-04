import { NextResponse } from "next/server";

import { getLearnerProgressRepository } from "@/db/repositories/learner-repository";
import { handleAuthApiError } from "@/lib/auth/guards";
import { requireServerPermission } from "@/lib/auth/session";
import { isPublishedLessonId } from "@/lib/content/published-cache";
import { bookmarkMutationSchema } from "@/lib/validation/progress";

export async function POST(request: Request) {
  try {
    const user = await requireServerPermission("bookmarks:write_own");

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const parsed = bookmarkMutationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid bookmark payload." },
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

    const result = await getLearnerProgressRepository().setBookmark({
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      lessonId: parsed.data.lessonId,
      bookmarked: parsed.data.bookmarked,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleAuthApiError(error);
  }
}
