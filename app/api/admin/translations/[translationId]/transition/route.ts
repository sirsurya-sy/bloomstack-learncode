import { NextResponse } from "next/server";
import { z } from "zod";

import { getContentRepository } from "@/db/repositories";
import { handleAuthApiError } from "@/lib/auth/guards";
import { requireServerPermission } from "@/lib/auth/session";
import { revalidatePublicContentCache } from "@/lib/content/published-cache";
import { contentStatuses } from "@/lib/content/workflow";

const transitionBodySchema = z.object({
  toStatus: z.enum(contentStatuses),
  note: z.string().max(300).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ translationId: string }> },
) {
  try {
    const { translationId } = await context.params;
    const json = (await request.json()) as unknown;
    const parsed = transitionBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid transition payload." },
        { status: 400 },
      );
    }

    const requiredPermission =
      parsed.data.toStatus === "in_review"
        ? "content:submit_review"
        : parsed.data.toStatus === "draft"
          ? "content:review"
          : parsed.data.toStatus === "published"
            ? "content:publish"
            : "content:archive";

    const actor = await requireServerPermission(requiredPermission);
    const updated = await getContentRepository().transitionTranslationStatus({
      translationId,
      toStatus: parsed.data.toStatus,
      actorId: actor.id,
      actorRole: actor.role,
      note: parsed.data.note,
    });
    revalidatePublicContentCache();

    return NextResponse.json({ translation: updated });
  } catch (err) {
    return handleAuthApiError(err);
  }
}
