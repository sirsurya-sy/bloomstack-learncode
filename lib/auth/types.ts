import type { Role } from "@/lib/permissions/rbac";

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: Role;
}

export const SESSION_COOKIE_NAME = "bloomstack_dev_session";

export const localDevPersonas: readonly AuthUser[] = [
  {
    id: "dev-editor-1",
    email: "editor@bloomstack.local",
    displayName: "Local Editor",
    role: "editor",
  },
  {
    id: "dev-reviewer-1",
    email: "reviewer@bloomstack.local",
    displayName: "Local Reviewer",
    role: "reviewer",
  },
  {
    id: "dev-admin-1",
    email: "admin@bloomstack.local",
    displayName: "Local Admin",
    role: "admin",
  },
  {
    id: "dev-superadmin-1",
    email: "superadmin@bloomstack.local",
    displayName: "Local Super Admin",
    role: "super_admin",
  },
  {
    id: "dev-user-1",
    email: "learner@bloomstack.local",
    displayName: "Local Learner (P1)",
    role: "user",
  },
] as const;
