import { NextResponse } from "next/server";
import { z } from "zod";

import { getContentRepository } from "@/db/repositories";
import { handleAuthApiError } from "@/lib/auth/guards";
import { requireServerPermission } from "@/lib/auth/session";
import { revalidatePublicContentCache } from "@/lib/content/published-cache";

const saveExampleSchema = z.object({
  id: z.string().min(1).optional(),
  lessonTranslationId: z.string().min(1),
  title: z.string().min(1).max(140),
  html: z.string(),
  css: z.string(),
  js: z.string(),
  sortOrder: z.number().int().nonnegative().optional(),
});

export async function POST(request: Request) {
  try {
    const actor = await requireServerPermission("content:write_draft");
    const json = (await request.json()) as unknown;
    const parsed = saveExampleSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid code example payload." },
        { status: 400 },
      );
    }

    const example = await getContentRepository().saveCodeExample(parsed.data, {
      id: actor.id,
      role: actor.role,
    });
    revalidatePublicContentCache();
    return NextResponse.json({ example });
  } catch (err) {
    return handleAuthApiError(err);
  }
}
