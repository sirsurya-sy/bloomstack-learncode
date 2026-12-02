import { NextResponse } from "next/server";
import { z } from "zod";

import { getContentRepository } from "@/db/repositories";
import { handleAuthApiError } from "@/lib/auth/guards";
import { requireServerPermission } from "@/lib/auth/session";
import { revalidatePublicContentCache } from "@/lib/content/published-cache";
import { contentStatuses } from "@/lib/content/workflow";
import { supportedLocales } from "@/lib/i18n/locales";
import { slugSchema } from "@/lib/validation/content";

const upsertPathSchema = z.object({
  id: z.string().min(1).optional(),
  slug: slugSchema,
  locale: z.enum(supportedLocales),
  status: z.enum(contentStatuses),
  title: z.string().min(1).max(160),
  description: z.string().min(1).max(500),
  estimatedMinutes: z.number().int().positive().max(1200),
  lessonIds: z.array(z.string().min(1)).min(1),
});

export async function POST(request: Request) {
  try {
    const json = (await request.json()) as unknown;
    const parsed = upsertPathSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid learning path payload.", issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const permission =
      parsed.data.status === "published"
        ? "content:publish"
        : "content:write_draft";
    const actor = await requireServerPermission(permission);

    const path = await getContentRepository().upsertLearningPath(parsed.data, {
      id: actor.id,
      role: actor.role,
    });
    revalidatePublicContentCache();
    return NextResponse.json({ path });
  } catch (err) {
    return handleAuthApiError(err);
  }
}
