import { NextResponse } from "next/server";
import { z } from "zod";

import { handleAuthApiError } from "@/lib/auth/guards";
import { requireServerPermission } from "@/lib/auth/session";
import { extractMdxToc, validateAndParseMdx } from "@/lib/content/mdx-validator";

const previewSchema = z.object({
  mdxBody: z.string(),
});

export async function POST(request: Request) {
  try {
    await requireServerPermission("content:read_drafts");
    const json = (await request.json()) as unknown;
    const parsed = previewSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
    }

    const validation = validateAndParseMdx(parsed.data.mdxBody);
    return NextResponse.json({
      ok: validation.ok,
      errors: validation.ok ? [] : validation.errors,
      toc: validation.ok ? extractMdxToc(parsed.data.mdxBody) : [],
    });
  } catch (err) {
    return handleAuthApiError(err);
  }
}
