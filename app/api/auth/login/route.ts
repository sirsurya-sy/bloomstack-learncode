import { createServerClient } from "@supabase/ssr";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getDb } from "@/db";
import { ensureUserRecord } from "@/db/repositories/learner-repository";
import { userRoles } from "@/db/schema";
import {
  checkLoginPortalAccess,
  type LoginPortal,
} from "@/lib/auth/guards";
import { createLocalDevSessionToken } from "@/lib/auth/local-dev-token";
import { selectEffectiveRole } from "@/lib/auth/session";
import { localDevPersonas, SESSION_COOKIE_NAME } from "@/lib/auth/types";
import { getServerEnv } from "@/lib/env";
import { logger } from "@/lib/observability/logger";
import type { Role } from "@/lib/permissions/rbac";

const loginPortalSchema = z.enum(["public", "admin"]).optional();

const loginRequestSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("local-dev"),
    role: z.enum(["user", "editor", "reviewer", "admin", "super_admin"]),
    portal: loginPortalSchema,
  }),
  z.object({
    mode: z.literal("supabase"),
    email: z.email(),
    password: z.string().min(8),
    portal: loginPortalSchema,
  }),
]);

function denyPortalAccessIfNeeded(
  portal: LoginPortal | undefined,
  role: Role,
): NextResponse | null {
  const portalCheck = checkLoginPortalAccess(portal, role);
  if (portalCheck.allowed) {
    return null;
  }
  logger.warn("auth.portal_access_denied", {
    portal: portal ?? null,
    role,
  });
  return NextResponse.json(
    { error: portalCheck.error, code: portalCheck.code },
    { status: portalCheck.status },
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = loginRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid login payload." },
      { status: 400 },
    );
  }

  const env = getServerEnv();

  if (parsed.data.mode === "local-dev") {
    if (
      process.env.NODE_ENV === "production" ||
      env.NODE_ENV === "production" ||
      env.AUTH_MODE !== "local-dev"
    ) {
      return NextResponse.json(
        { error: "Local-dev authentication is disabled." },
        { status: 403 },
      );
    }

    const targetRole = parsed.data.role;
    const persona = localDevPersonas.find((p) => p.role === targetRole);
    if (!persona) {
      return NextResponse.json({ error: "Unknown role." }, { status: 400 });
    }

    const denied = denyPortalAccessIfNeeded(parsed.data.portal, persona.role);
    if (denied) return denied;

    const token = createLocalDevSessionToken(persona);
    const response = NextResponse.json({ user: persona });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: "/",
      maxAge: 86_400,
    });
    return response;
  }

  if (
    env.AUTH_MODE !== "supabase" ||
    !env.NEXT_PUBLIC_SUPABASE_URL ||
    !env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return NextResponse.json(
      { error: "Supabase authentication is not configured." },
      { status: 400 },
    );
  }

  const cookieStore = await cookies();
  const response = NextResponse.json({ ok: true });
  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    logger.warn("auth.supabase_login_failed", {
      code: error.code ?? null,
      status: error.status ?? null,
      message: error.message,
    });
    return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
  }

  let effectiveRole: Role = "user";
  if (env.CONTENT_SOURCE === "postgres" && data.user) {
    const assignedRows = await getDb()
      .select({ roleId: userRoles.roleId })
      .from(userRoles)
      .where(eq(userRoles.userId, data.user.id));
    effectiveRole = selectEffectiveRole(assignedRows.map((row) => row.roleId));
  }

  const denied = denyPortalAccessIfNeeded(parsed.data.portal, effectiveRole);
  if (denied) return denied;

  if (env.CONTENT_SOURCE === "postgres" && data.user?.email) {
    try {
      await ensureUserRecord(getDb(), {
        userId: data.user.id,
        email: data.user.email,
        displayName:
          (data.user.user_metadata?.display_name as string | undefined) ??
          data.user.email,
        role: "user",
      });
    } catch (syncError) {
      logger.warn("auth.user_sync_failed", { error: syncError });
    }
  }

  return response;
}
