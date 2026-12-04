import crypto from "node:crypto";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getDb } from "@/db";
import { ensureUserRecord } from "@/db/repositories/learner-repository";
import { createLocalDevSessionToken } from "@/lib/auth/local-dev-token";
import { SESSION_COOKIE_NAME, type AuthUser } from "@/lib/auth/types";
import { getServerEnv } from "@/lib/env";
import { logger } from "@/lib/observability/logger";

const registerSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("local-dev"),
    displayName: z.string().trim().min(2).max(80),
    email: z.email(),
  }),
  z.object({
    mode: z.literal("supabase"),
    displayName: z.string().trim().min(2).max(80),
    email: z.email(),
    password: z.string().min(8).max(128),
  }),
]);

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid registration payload." },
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
        { error: "Local-dev registration is disabled." },
        { status: 403 },
      );
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const digest = crypto
      .createHash("sha256")
      .update(normalizedEmail)
      .digest("hex")
      .slice(0, 12);

    const user: AuthUser = {
      id: `dev-user-${digest}`,
      email: normalizedEmail,
      displayName: parsed.data.displayName,
      role: "user",
    };

    const token = createLocalDevSessionToken(user);
    const response = NextResponse.json(
      { ok: true, requiresEmailConfirmation: false, user },
      { status: 201 },
    );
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
  let pendingCookies: Array<{
    name: string;
    value: string;
    options?: Record<string, unknown>;
  }> = [];

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          pendingCookies = cookiesToSet;
        },
      },
    },
  );

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        display_name: parsed.data.displayName,
      },
    },
  });

  if (error) {
    logger.warn("auth.supabase_signup_failed", {
      code: error.code ?? null,
      status: error.status ?? null,
      message: error.message,
    });
    const status = error.status === 422 || error.status === 400 ? 400 : 409;
    return NextResponse.json(
      { error: error.message || "Unable to create account." },
      { status },
    );
  }

  if (env.CONTENT_SOURCE === "postgres" && data.user?.email) {
    try {
      await ensureUserRecord(getDb(), {
        userId: data.user.id,
        email: data.user.email,
        displayName: parsed.data.displayName,
        role: "user",
      });
    } catch (syncError) {
      logger.warn("auth.signup_user_sync_failed", { error: syncError });
    }
  }

  const response = NextResponse.json(
    {
      ok: true,
      requiresEmailConfirmation: !data.session,
    },
    { status: 201 },
  );

  for (const { name, value, options } of pendingCookies) {
    response.cookies.set(name, value, options);
  }

  return response;
}
