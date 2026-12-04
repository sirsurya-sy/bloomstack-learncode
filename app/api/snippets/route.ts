import { NextResponse } from "next/server";

import { getLearnerProgressRepository } from "@/db/repositories/learner-repository";
import { handleAuthApiError } from "@/lib/auth/guards";
import { getSessionUser, requireServerPermission } from "@/lib/auth/session";
import { isPublishedLessonId } from "@/lib/content/published-cache";
import { snippetSaveSchema } from "@/lib/validation/progress";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { authenticated: false, items: [] },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { searchParams } = new URL(request.url);
  const lessonId = searchParams.get("lessonId")?.trim() || undefined;

  const items = await getLearnerProgressRepository().listUserSnippets(
    user.id,
    lessonId,
  );
  return NextResponse.json(
    { authenticated: true, items },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  try {
    const user = await requireServerPermission("snippets:write_own");

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const parsed = snippetSaveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid snippet payload." },
        { status: 400 },
      );
    }

    if (parsed.data.lessonId) {
      const lessonExists = await isPublishedLessonId(parsed.data.lessonId);
      if (!lessonExists) {
        return NextResponse.json(
          { error: "Referenced published lesson not found." },
          { status: 404 },
        );
      }
    }

    const snippet = await getLearnerProgressRepository().saveCodeSnippet({
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      id: parsed.data.id,
      lessonId: parsed.data.lessonId ?? null,
      title: parsed.data.title,
      html: parsed.data.html,
      css: parsed.data.css,
      js: parsed.data.js,
    });

    if (!snippet) {
      return NextResponse.json(
        { error: "Snippet not found." },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { snippet },
      { status: parsed.data.id ? 200 : 201 },
    );
  } catch (error) {
    return handleAuthApiError(error);
  }
}
