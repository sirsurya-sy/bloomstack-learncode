import { createServerClient } from "@supabase/ssr";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { getDb } from "@/db";
import { userRoles } from "@/db/schema";
import { getServerEnv } from "@/lib/env";
import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import {
  hasPermission,
  roles,
  type Permission,
  type Role,
} from "@/lib/permissions/rbac";

import { requirePermissionForUser } from "./guards";
import { verifyLocalDevSessionToken } from "./local-dev-token";
import { SESSION_COOKIE_NAME, type AuthUser } from "./types";

/**
 * Resolves the highest-precedence role from a user's assigned roles, defaulting to "user".
 */
export function selectEffectiveRole(assignedRoles: readonly Role[]): Role {
  if (assignedRoles.length === 0) {
    return "user";
  }
  return assignedRoles.reduce((best, current) =>
    roles.indexOf(current) > roles.indexOf(best) ? current : best,
  );
}

async function resolveSupabaseUser(): Promise<AuthUser | null> {
  const env = getServerEnv();
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return null;
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Read-only cookie store in Server Component render context.
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !user.email) return null;

  let role: Role = "user";
  if (env.CONTENT_SOURCE === "postgres") {
    const db = getDb();
    const assignedRows = await db
      .select({ roleId: userRoles.roleId })
      .from(userRoles)
      .where(eq(userRoles.userId, user.id));
    role = selectEffectiveRole(assignedRows.map((row) => row.roleId));
  }

  return {
    id: user.id,
    email: user.email,
    displayName:
      (user.user_metadata?.display_name as string | undefined) ?? user.email,
    role,
  };
}

export const getSessionUser = cache(resolveSessionUser);

async function resolveSessionUser(): Promise<AuthUser | null> {
  const env = getServerEnv();

  if (env.AUTH_MODE === "supabase") {
    return resolveSupabaseUser();
  }

  if (env.NODE_ENV === "production") {
    throw new Error("AUTH_MODE=local-dev is prohibited in production.");
  }

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifyLocalDevSessionToken(rawToken);
}

export async function requireServerPermission(
  permission: Permission,
): Promise<AuthUser> {
  const user = await getSessionUser();
  return requirePermissionForUser(user, permission);
}

/**
 * Page-safe Admin CMS guard compatible with concurrent layout + loading.tsx
 * streaming: redirects unauthenticated visitors to `/[locale]/admin/login` and
 * returns `null` for authenticated users without the required permission so the
 * protected layout renders its unauthorized state cleanly without throwing.
 */
export async function requireAdminPageAccess(
  locale: Locale,
  permission: Permission,
): Promise<AuthUser | null> {
  const user = await getSessionUser();
  if (!user) {
    redirect(localePath(locale, "/admin/login"));
  }
  if (!hasPermission(user.role, permission)) {
    return null;
  }
  return user;
}
