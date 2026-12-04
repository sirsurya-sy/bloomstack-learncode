import { NextResponse } from "next/server";

import { getLearnerProgressRepository } from "@/db/repositories/learner-repository";
import { handleAuthApiError } from "@/lib/auth/guards";
import { requireServerPermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ snippetId: string }> },
) {
  try {
    const user = await requireServerPermission("snippets:write_own");
    const { snippetId } = await params;

    if (!snippetId || snippetId.trim().length === 0) {
      return NextResponse.json(
        { error: "Invalid snippet identifier." },
        { status: 400 },
      );
    }

    const deleted = await getLearnerProgressRepository().deleteCodeSnippet(
      user.id,
      snippetId,
    );

    if (!deleted) {
      return NextResponse.json(
        { error: "Snippet not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    return handleAuthApiError(error);
  }
}
