import { hasPermission, type Permission, type Role } from "@/lib/permissions/rbac";

export const contentStatuses = [
  "draft",
  "in_review",
  "published",
  "archived",
] as const;

export type ContentStatus = (typeof contentStatuses)[number];

type TransitionKey = `${ContentStatus}->${ContentStatus}`;

const transitionPermissionMap: Partial<Record<TransitionKey, Permission>> = {
  "draft->in_review": "content:submit_review",
  "in_review->draft": "content:review",
  "in_review->published": "content:publish",
  "published->archived": "content:archive",
  "archived->draft": "content:archive",
};

export class WorkflowTransitionError extends Error {
  readonly statusCode = 409;

  constructor(message: string) {
    super(message);
    this.name = "WorkflowTransitionError";
  }
}

export function canTransitionStatus(
  from: ContentStatus,
  to: ContentStatus,
  actorRole: Role,
): boolean {
  if (from === to) return false;
  const required = transitionPermissionMap[`${from}->${to}`];
  if (!required) return false;
  return hasPermission(actorRole, required);
}

export function transitionLessonStatus(
  from: ContentStatus,
  to: ContentStatus,
  actorRole: Role,
): ContentStatus {
  const key: TransitionKey = `${from}->${to}`;
  const required = transitionPermissionMap[key];

  if (!required) {
    throw new WorkflowTransitionError(
      `Disallowed workflow transition from "${from}" to "${to}".`,
    );
  }

  if (!hasPermission(actorRole, required)) {
    throw new WorkflowTransitionError(
      `Role "${actorRole}" cannot transition status from "${from}" to "${to}" (requires "${required}").`,
    );
  }

  return to;
}
