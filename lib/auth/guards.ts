import { NextResponse } from "next/server";

import { MdxValidationError } from "@/lib/content/mdx-validator";
import { WorkflowTransitionError } from "@/lib/content/workflow";
import {
  assertPermission,
  AuthorizationError,
  type Permission,
} from "@/lib/permissions/rbac";

import type { AuthUser } from "./types";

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
