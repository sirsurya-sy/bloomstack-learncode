import { NextResponse } from "next/server";

import { MdxValidationError } from "@/lib/content/mdx-validator";
import { WorkflowTransitionError } from "@/lib/content/workflow";
import {
  assertPermission,
  AuthorizationError,
  hasPermission,
  type Permission,
  type Role,
} from "@/lib/permissions/rbac";

import type { AuthUser } from "./types";

export type LoginPortal = "public" | "admin";

export type PortalAccessCode =
  | "ADMIN_PORTAL_REQUIRED"
  | "ADMIN_PERMISSION_REQUIRED";

export type PortalAccessResult =
  | { allowed: true }
  | {
      allowed: false;
      status: 403;
      code: PortalAccessCode;
      error: string;
    };

/**
 * Enforces login portal separation: admin/super_admin must use the admin form,
 * and non-editorial users are rejected at the admin login form.
 */
export function checkLoginPortalAccess(
  portal: LoginPortal | undefined,
  role: Role,
): PortalAccessResult {
  if (portal === "public" && (role === "admin" || role === "super_admin")) {
    return {
      allowed: false,
      status: 403,
      code: "ADMIN_PORTAL_REQUIRED",
      error: "Admin accounts must sign in through the admin login page.",
    };
  }

  if (portal === "admin" && !hasPermission(role, "content:read_drafts")) {
    return {
      allowed: false,
      status: 403,
      code: "ADMIN_PERMISSION_REQUIRED",
      error: "This account does not have editorial or admin permissions.",
    };
  }

  return { allowed: true };
}

export class UnauthenticatedError extends Error {
  readonly statusCode = 401;

  constructor(message = "Authentication is required.") {
    super(message);
    this.name = "UnauthenticatedError";
  }
}

export function requirePermissionForUser(
  user: AuthUser | null,
  permission: Permission,
): AuthUser {
  if (!user) {
    throw new UnauthenticatedError();
  }
  assertPermission(user.role, permission);
  return user;
}

export function handleAuthApiError(err: unknown): NextResponse {
  if (err instanceof UnauthenticatedError) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }
  if (err instanceof AuthorizationError) {
    return NextResponse.json({ error: err.message }, { status: 403 });
  }
  if (err instanceof WorkflowTransitionError) {
    return NextResponse.json({ error: err.message }, { status: 409 });
  }
  if (err instanceof MdxValidationError) {
    return NextResponse.json(
      { error: err.message, details: err.errors },
      { status: 400 },
    );
  }
  return NextResponse.json(
    { error: "Unable to process request." },
    { status: 500 },
  );
}
