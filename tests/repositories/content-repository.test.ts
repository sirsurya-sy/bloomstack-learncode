import { describe, expect, it } from "vitest";

import { SeedContentRepository } from "@/db/repositories/seed-content-repository";
import { AuthorizationError } from "@/lib/permissions/rbac";

describe("content repository security and localization invariants", () => {
  it("exposes only published lessons to public readers", async () => {
    const repo = new SeedContentRepository();
    const enLessons = await repo.listPublishedLessons({ locale: "en" });

    expect(enLessons.length).toBeGreaterThan(0);
    expect(enLessons.every((item) => item.translation.status === "published")).toBe(
      true,
    );

    const draftLookup = await repo.getPublishedLessonBySlug(
      "css-grid-basics",
      "en",
    );
    expect(draftLookup.translation).toBeNull();

    const archivedLookup = await repo.getPublishedLessonBySlug(
      "legacy-var-scoping",
      "en",
    );
    expect(archivedLookup.translation).toBeNull();
  });

  it("never mixes languages when a locale translation is unpublished or missing", async () => {
    const repo = new SeedContentRepository();
    const result = await repo.getPublishedLessonBySlug(
      "css-flexbox-layout",
      "id",
    );

    expect(result.lesson).not.toBeNull();
    expect(result.translation).toBeNull();
    expect(result.availableLocales).toEqual(["en"]);
  });

  it("enforces server-side RBAC on admin listing, transitions, and audit logs", async () => {
    const repo = new SeedContentRepository();

    await expect(repo.listAdminLessons("guest")).rejects.toThrow(
      AuthorizationError,
    );
    await expect(repo.listAdminLessons("user")).rejects.toThrow(
      AuthorizationError,
    );

    const adminItems = await repo.listAdminLessons("editor");
    expect(
      adminItems.some((item) => item.translation.status === "draft"),
    ).toBe(true);

    const draftItem = adminItems.find(
      (item) =>
        item.lesson.slug === "css-flexbox-layout" &&
        item.translation.locale === "id",
    );
    expect(draftItem).toBeDefined();

    await repo.transitionTranslationStatus({
      translationId: draftItem!.translation.id,
      toStatus: "in_review",
      actorId: "editor-1",
      actorRole: "editor",
      note: "Ready for Indonesian editorial review",
    });

    await repo.transitionTranslationStatus({
      translationId: draftItem!.translation.id,
      toStatus: "published",
      actorId: "admin-1",
      actorRole: "admin",
      note: "Approved for launch",
    });

    const nowPublished = await repo.getPublishedLessonBySlug(
      "css-flexbox-layout",
      "id",
    );
    expect(nowPublished.translation?.status).toBe("published");

    const logs = await repo.listAuditLogs("admin");
    expect(
      logs.some(
        (log) =>
          log.entityId === draftItem!.translation.id &&
          log.action === "lesson_translation.status_changed",
      ),
    ).toBe(true);
  });
});
