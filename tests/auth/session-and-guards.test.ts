import { describe, expect, it } from "vitest";

import {
  createLocalDevSessionToken,
  verifyLocalDevSessionToken,
} from "@/lib/auth/local-dev-token";
import {
  requirePermissionForUser,
  UnauthenticatedError,
} from "@/lib/auth/guards";
import { AuthorizationError } from "@/lib/permissions/rbac";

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
});
