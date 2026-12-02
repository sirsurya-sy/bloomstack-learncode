import { NextResponse } from "next/server";
import { z } from "zod";

import { getContentRepository } from "@/db/repositories";
import { handleAuthApiError } from "@/lib/auth/guards";
import { requireServerPermission } from "@/lib/auth/session";
import { revalidatePublicContentCache } from "@/lib/content/published-cache";
import { supportedLocales } from "@/lib/i18n/locales";

const saveTranslationSchema = z.object({
  translationId: z.string().min(1).optional(),
  lessonId: z.string().min(1).optional(),
  locale: z.enum(supportedLocales).optional(),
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
    const parsed = saveTranslationSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid translation payload.", issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const repo = getContentRepository();
    const translation = await repo.saveTranslationDraft(parsed.data, {
      id: actor.id,
      role: actor.role,
    });
    const revisions = await repo.listTranslationRevisions(
      translation.id,
      actor.role,
    );
    if (translation.status === "published") {
      revalidatePublicContentCache();
    }

    return NextResponse.json({ translation, revisions });
  } catch (err) {
    return handleAuthApiError(err);
  }
}
