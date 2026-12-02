import { NextResponse } from "next/server";
import { z } from "zod";

import { getContentRepository } from "@/db/repositories";
import { handleAuthApiError } from "@/lib/auth/guards";
import { requireServerPermission } from "@/lib/auth/session";
import { supportedLocales } from "@/lib/i18n/locales";
import { difficultyLevels, slugSchema } from "@/lib/validation/content";

const createLessonBodySchema = z.object({
  technologyId: z.string().min(1),
  categoryId: z.string().min(1),
  slug: slugSchema,
  difficulty: z.enum(difficultyLevels),
  estimatedMinutes: z.number().int().positive().max(240),
  prerequisites: z.array(slugSchema).default([]),
  relatedSlugs: z.array(slugSchema).default([]),
  locale: z.enum(supportedLocales),
  title: z.string().min(1).max(180),
  summary: z.string().min(1).max(400),
  mdxBody: z.string().min(1),
  expectedOutput: z.string().min(1),
  note: z.string().max(240).optional(),
});

export async function POST(request: Request) {
  try {
    const actor = await requireServerPermission("content:write_draft");
    const json = (await request.json()) as unknown;
    const parsed = createLessonBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid lesson draft payload.", issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const result = await getContentRepository().createLessonDraft(
      parsed.data,
      { id: actor.id, role: actor.role },
    );
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleAuthApiError(err);
  }
}
