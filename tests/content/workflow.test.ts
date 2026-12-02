import { describe, expect, it } from "vitest";

import {
  canTransitionStatus,
  transitionLessonStatus,
} from "@/lib/content/workflow";

describe("editorial publishing workflow", () => {
  it("allows editors to submit drafts for review, but never publish directly", () => {
    expect(canTransitionStatus("draft", "in_review", "editor")).toBe(true);
    expect(canTransitionStatus("draft", "published", "editor")).toBe(false);
    expect(canTransitionStatus("draft", "published", "admin")).toBe(false);
  });

  it("allows reviewers to return submissions to draft, and admins to publish or archive", () => {
    expect(canTransitionStatus("in_review", "draft", "reviewer")).toBe(true);
    expect(canTransitionStatus("in_review", "published", "reviewer")).toBe(false);
    expect(canTransitionStatus("in_review", "published", "admin")).toBe(true);
    expect(canTransitionStatus("published", "archived", "admin")).toBe(true);
    expect(canTransitionStatus("archived", "draft", "admin")).toBe(true);
  });

  it("throws on disallowed workflow transitions", () => {
    expect(() =>
      transitionLessonStatus("draft", "published", "admin"),
    ).toThrow(/transition/i);

    expect(transitionLessonStatus("in_review", "published", "admin")).toBe(
      "published",
    );
  });
});
