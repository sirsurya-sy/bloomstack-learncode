import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST as loginHandler } from "@/app/api/auth/login/route";
import type { BloomDatabase } from "@/db";
import { ensureUserRecord } from "@/db/repositories/learner-repository";
import { userRoles, users } from "@/db/schema";
import {
  checkLoginPortalAccess,
  requirePermissionForUser,
  UnauthenticatedError,
} from "@/lib/auth/guards";
import {
  createLocalDevSessionToken,
  verifyLocalDevSessionToken,
} from "@/lib/auth/local-dev-token";
import { selectEffectiveRole } from "@/lib/auth/session";
import { AuthorizationError, type Role } from "@/lib/permissions/rbac";

describe("admin auth session tokens and RBAC guards", () => {
  it("signs and verifies local-dev session tokens strictly outside production", () => {
    const token = createLocalDevSessionToken(
      {
        id: "dev-editor",
        email: "editor@bloomstack.local",
        displayName: "Dev Editor",
        role: "editor",
      },
      { secret: "test-secret", nodeEnv: "development" },
    );

    const verified = verifyLocalDevSessionToken(token, {
      secret: "test-secret",
      nodeEnv: "development",
    });

    expect(verified?.role).toBe("editor");
    expect(verified?.email).toBe("editor@bloomstack.local");

    expect(
      verifyLocalDevSessionToken(`${token}tampered`, {
        secret: "test-secret",
        nodeEnv: "development",
      }),
    ).toBeNull();
  });

  it("rejects local-dev token creation and verification in production", () => {
    expect(() =>
      createLocalDevSessionToken(
        {
          id: "dev-admin",
          email: "admin@bloomstack.local",
          displayName: "Dev Admin",
          role: "admin",
        },
        { secret: "test-secret", nodeEnv: "production" },
      ),
    ).toThrow(/production/i);

    const devToken = createLocalDevSessionToken(
      {
        id: "dev-admin",
        email: "admin@bloomstack.local",
        displayName: "Dev Admin",
        role: "admin",
      },
      { secret: "test-secret", nodeEnv: "development" },
    );

    expect(
      verifyLocalDevSessionToken(devToken, {
        secret: "test-secret",
        nodeEnv: "production",
      }),
    ).toBeNull();
  });

  it("enforces authentication and role permissions consistently", () => {
    expect(() =>
      requirePermissionForUser(null, "content:read_drafts"),
    ).toThrow(UnauthenticatedError);

    expect(() =>
      requirePermissionForUser(
        {
          id: "user-1",
          email: "learner@example.com",
          displayName: "Learner",
          role: "user",
        },
        "content:read_drafts",
      ),
    ).toThrow(AuthorizationError);

    expect(() =>
      requirePermissionForUser(
        {
          id: "editor-1",
          email: "editor@example.com",
          displayName: "Editor",
          role: "editor",
        },
        "content:publish",
      ),
    ).toThrow(AuthorizationError);

    const admin = requirePermissionForUser(
      {
        id: "admin-1",
        email: "admin@example.com",
        displayName: "Admin",
        role: "admin",
      },
      "content:publish",
    );
    expect(admin.role).toBe("admin");
  });

  it("preserves an existing higher role and seeds default role only for new users", async () => {
    const storedUsers = new Map<
      string,
      { id: string; email: string; displayName: string }
    >();
    const storedUserRoles: Array<{ userId: string; roleId: Role }> = [
      { userId: "super-1", roleId: "super_admin" },
    ];

    const fakeDb = {
      select() {
        return {
          from(table: unknown) {
            return {
              where(condition: { queryChunks?: Array<{ value?: unknown }> }) {
                const targetUserId = condition.queryChunks?.find(
                  (chunk) => typeof chunk?.value === "string",
                )?.value;
                const rows =
                  table === userRoles
                    ? storedUserRoles.filter((r) => r.userId === targetUserId)
                    : [];
                return Object.assign(Promise.resolve(rows), {
                  limit: async (n: number) => rows.slice(0, n),
                });
              },
            };
          },
        };
      },
      insert(table: unknown) {
        return {
          values(value: Record<string, unknown>) {
            return {
              async onConflictDoUpdate() {
                if (table === users) {
                  const id = String(value.id);
                  storedUsers.set(id, {
                    id,
                    email: String(value.email),
                    displayName: String(value.displayName),
                  });
                }
              },
              async onConflictDoNothing() {
                if (table === userRoles) {
                  const userId = String(value.userId);
                  const roleId = value.roleId as Role;
                  const exists = storedUserRoles.some(
                    (row) => row.userId === userId && row.roleId === roleId,
                  );
                  if (!exists) {
                    storedUserRoles.push({ userId, roleId });
                  }
                }
              },
            };
          },
        };
      },
    } as unknown as BloomDatabase;

    await ensureUserRecord(fakeDb, {
      userId: "super-1",
      email: "super@example.com",
      displayName: "Super Admin",
      role: "user",
    });
    await ensureUserRecord(fakeDb, {
      userId: "new-learner-1",
      email: "new@example.com",
      displayName: "New Learner",
      role: "user",
    });

    expect(storedUserRoles).toEqual([
      { userId: "super-1", roleId: "super_admin" },
      { userId: "new-learner-1", roleId: "user" },
    ]);
  });

  it("selects the highest-privilege role when multiple user_roles rows exist", () => {
    expect(selectEffectiveRole([])).toBe("user");
    expect(selectEffectiveRole(["user", "super_admin"])).toBe("super_admin");
    expect(selectEffectiveRole(["editor", "admin", "user"])).toBe("admin");
  });

  it("enforces login portal boundaries for admin/super_admin vs regular user roles", () => {
    expect(checkLoginPortalAccess("public", "user").allowed).toBe(true);
    expect(checkLoginPortalAccess("public", "editor").allowed).toBe(true);
    expect(checkLoginPortalAccess("public", "reviewer").allowed).toBe(true);

    const adminOnPublic = checkLoginPortalAccess("public", "admin");
    expect(adminOnPublic).toMatchObject({
      allowed: false,
      code: "ADMIN_PORTAL_REQUIRED",
    });

    const superAdminOnPublic = checkLoginPortalAccess("public", "super_admin");
    expect(superAdminOnPublic).toMatchObject({
      allowed: false,
      code: "ADMIN_PORTAL_REQUIRED",
    });

    const userOnAdmin = checkLoginPortalAccess("admin", "user");
    expect(userOnAdmin).toMatchObject({
      allowed: false,
      code: "ADMIN_PERMISSION_REQUIRED",
    });

    expect(checkLoginPortalAccess("admin", "admin").allowed).toBe(true);
    expect(checkLoginPortalAccess("admin", "super_admin").allowed).toBe(true);
    expect(checkLoginPortalAccess(undefined, "super_admin").allowed).toBe(true);
  });
});

describe("POST /api/auth/login portal enforcement", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("CONTENT_SOURCE", "seed");
    vi.stubEnv("AUTH_MODE", "local-dev");
    vi.stubEnv("LOCAL_DEV_SESSION_SECRET", "test-login-portal-secret-012345");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    process.env = { ...originalEnv };
  });

  function makeLoginRequest(body: unknown): Request {
    return new Request("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  it("blocks admin and super_admin from signing in via public login portal without setting cookies", async () => {
    for (const role of ["admin", "super_admin"] as const) {
      const res = await loginHandler(
        makeLoginRequest({ mode: "local-dev", role, portal: "public" }),
      );
      expect(res.status).toBe(403);
      expect(res.headers.get("set-cookie")).toBeNull();
      const body = (await res.json()) as { code?: string };
      expect(body.code).toBe("ADMIN_PORTAL_REQUIRED");
    }

    const learnerRes = await loginHandler(
      makeLoginRequest({ mode: "local-dev", role: "user", portal: "public" }),
    );
    expect(learnerRes.status).toBe(200);
    expect(learnerRes.headers.get("set-cookie")).toContain(
      "bloomstack_dev_session=",
    );
  });

  it("blocks non-editorial user from signing in via admin login portal without setting cookies", async () => {
    const blockedRes = await loginHandler(
      makeLoginRequest({ mode: "local-dev", role: "user", portal: "admin" }),
    );
    expect(blockedRes.status).toBe(403);
    expect(blockedRes.headers.get("set-cookie")).toBeNull();
    const body = (await blockedRes.json()) as { code?: string };
    expect(body.code).toBe("ADMIN_PERMISSION_REQUIRED");

    const allowedRes = await loginHandler(
      makeLoginRequest({
        mode: "local-dev",
        role: "super_admin",
        portal: "admin",
      }),
    );
    expect(allowedRes.status).toBe(200);
    expect(allowedRes.headers.get("set-cookie")).toContain(
      "bloomstack_dev_session=",
    );
  });
});
