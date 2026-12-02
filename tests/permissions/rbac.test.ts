import { describe, expect, it } from "vitest";

import {
  AuthorizationError,
  assertPermission,
  hasPermission,
  roles,
} from "@/lib/permissions/rbac";

describe("RBAC permissions matrix", () => {
  it("exposes the six canonical BloomStack roles", () => {
    expect(roles).toEqual([
      "guest",
      "user",
      "editor",
      "reviewer",
      "admin",
      "super_admin",
    ]);
  });

  it("restricts guest and user from editorial or admin actions", () => {
    expect(hasPermission("guest", "content:read_published")).toBe(true);
    expect(hasPermission("guest", "content:write_draft")).toBe(false);
    expect(hasPermission("user", "progress:write_own")).toBe(true);
    expect(hasPermission("user", "content:write_draft")).toBe(false);
  });

  it("separates editor, reviewer, admin, and super_admin capabilities", () => {
    expect(hasPermission("editor", "content:write_draft")).toBe(true);
    expect(hasPermission("editor", "content:submit_review")).toBe(true);
    expect(hasPermission("editor", "content:review")).toBe(false);
    expect(hasPermission("editor", "content:publish")).toBe(false);

    expect(hasPermission("reviewer", "content:review")).toBe(true);
    expect(hasPermission("reviewer", "content:publish")).toBe(false);

    expect(hasPermission("admin", "content:publish")).toBe(true);
    expect(hasPermission("admin", "content:archive")).toBe(true);
    expect(hasPermission("admin", "users:manage_roles")).toBe(false);

    expect(hasPermission("super_admin", "users:manage_roles")).toBe(true);
  });

  it("throws AuthorizationError when permission is missing", () => {
    expect(() => assertPermission("editor", "content:publish")).toThrow(
      AuthorizationError,
    );
    expect(() => assertPermission("admin", "content:publish")).not.toThrow();
  });
});
