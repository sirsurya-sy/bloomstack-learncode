import { NextResponse } from "next/server";
import { z } from "zod";

import { getContentRepository } from "@/db/repositories";
import { handleAuthApiError } from "@/lib/auth/guards";
import { requireServerPermission } from "@/lib/auth/session";
import { roles } from "@/lib/permissions/rbac";

const assignRoleSchema = z.object({
  targetUserId: z.string().min(1),
  role: z.enum(roles),
});

export async function POST(request: Request) {
  try {
    const actor = await requireServerPermission("users:manage_roles");
    const json = (await request.json()) as unknown;
    const parsed = assignRoleSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid role assignment payload." },
        { status: 400 },
      );
    }

    await getContentRepository().assignUserRole(parsed.data, {
      id: actor.id,
      role: actor.role,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleAuthApiError(err);
  }
}
