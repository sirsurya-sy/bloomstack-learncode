export const roles = [
  "guest",
  "user",
  "editor",
  "reviewer",
  "admin",
  "super_admin",
] as const;

export type Role = (typeof roles)[number];

export const permissions = [
  "content:read_published",
  "content:read_drafts",
  "content:write_draft",
  "content:submit_review",
  "content:review",
  "content:publish",
  "content:archive",
  "media:manage",
  "audit:read",
  "users:manage_roles",
  "progress:write_own",
  "bookmarks:write_own",
  "quizzes:write_own",
  "snippets:write_own",
] as const;

export type Permission = (typeof permissions)[number];

const rolePermissionMap: Record<Role, ReadonlySet<Permission>> = {
  guest: new Set<Permission>(["content:read_published"]),
  user: new Set<Permission>([
    "content:read_published",
    "progress:write_own",
    "bookmarks:write_own",
    "quizzes:write_own",
    "snippets:write_own",
  ]),
  editor: new Set<Permission>([
    "content:read_published",
    "content:read_drafts",
    "content:write_draft",
    "content:submit_review",
    "progress:write_own",
    "bookmarks:write_own",
    "quizzes:write_own",
    "snippets:write_own",
  ]),
  reviewer: new Set<Permission>([
    "content:read_published",
    "content:read_drafts",
    "content:review",
    "progress:write_own",
    "bookmarks:write_own",
    "quizzes:write_own",
    "snippets:write_own",
  ]),
  admin: new Set<Permission>([
    "content:read_published",
    "content:read_drafts",
    "content:write_draft",
    "content:submit_review",
    "content:review",
    "content:publish",
    "content:archive",
    "media:manage",
    "audit:read",
    "progress:write_own",
    "bookmarks:write_own",
    "quizzes:write_own",
    "snippets:write_own",
  ]),
  super_admin: new Set<Permission>(permissions),
};

export class AuthorizationError extends Error {
  readonly statusCode = 403;

  constructor(message: string) {
    super(message);
    this.name = "AuthorizationError";
  }
}

export function isRole(value: string): value is Role {
  return (roles as readonly string[]).includes(value);
}

export function hasPermission(role: Role, permission: Permission): boolean {
  return rolePermissionMap[role].has(permission);
}

export function assertPermission(role: Role, permission: Permission): void {
  if (!hasPermission(role, permission)) {
    throw new AuthorizationError(
      `Role "${role}" lacks required permission "${permission}".`,
    );
  }
}

export function listPermissionsForRole(role: Role): readonly Permission[] {
  return Array.from(rolePermissionMap[role]);
}
