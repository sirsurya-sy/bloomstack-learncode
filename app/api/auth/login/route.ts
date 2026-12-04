import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getDb } from "@/db";
import { ensureUserRecord } from "@/db/repositories/learner-repository";
import { createLocalDevSessionToken } from "@/lib/auth/local-dev-token";
import { localDevPersonas, SESSION_COOKIE_NAME } from "@/lib/auth/types";
import { getServerEnv } from "@/lib/env";
import { logger } from "@/lib/observability/logger";

const loginRequestSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("local-dev"),
    role: z.enum(["user", "editor", "reviewer", "admin", "super_admin"]),
  }),
  z.object({
    mode: z.literal("supabase"),
    email: z.email(),
    password: z.string().min(8),
  }),
]);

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
