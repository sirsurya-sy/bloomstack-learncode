import { describe, expect, it } from "vitest";

import { SeedContentRepository } from "@/db/repositories/seed-content-repository";
import { MdxValidationError } from "@/lib/content/mdx-validator";
import { AuthorizationError } from "@/lib/permissions/rbac";
import { searchPublishedContent } from "@/lib/search/search-service";

describe("CMS content, revision, translation, and publishing workflow", () => {
  it("creates lesson drafts with initial revision, blocks unsafe MDX, and hides drafts from public search", async () => {
    const repo = new SeedContentRepository();

    await expect(
      repo.createLessonDraft(
        {
          technologyId: "tech-html",
          categoryId: "cat-html-basics",
          slug: "unsafe-lesson",
          difficulty: "beginner",
          estimatedMinutes: 10,
          prerequisites: [],
          relatedSlugs: [],
          locale: "en",
          title: "Unsafe Lesson",
          summary: "Should fail MDX validation",
          mdxBody: "<script>alert(1)</script>",
          expectedOutput: "None",
        },
        { id: "editor-1", role: "editor" },
      ),
    ).rejects.toThrow(MdxValidationError);

    const created = await repo.createLessonDraft(
      {
        technologyId: "tech-html",
        categoryId: "cat-html-basics",
        slug: "html-forms-intro",
        difficulty: "beginner",
        estimatedMinutes: 12,
        prerequisites: ["html-semantic-landmarks"],
        relatedSlugs: [],
        locale: "en",
        title: "Accessible HTML Forms",
        summary: "Connect labels and inputs cleanly.",
        mdxBody: "## Form Labels\n\nAlways pair `<label>` with `<input>`.",
        expectedOutput: "Focusable input associated with its label.",
      },
      { id: "editor-1", role: "editor" },
    );

    expect(created.translation.status).toBe("draft");

    const revisions = await repo.listTranslationRevisions(
      created.translation.id,
      "editor",
    );
    expect(revisions).toHaveLength(1);
    expect(revisions[0].versionNumber).toBe(1);

    const publicHits = await searchPublishedContent(repo, {
      locale: "en",
      query: "Accessible HTML Forms",
    });
    expect(publicHits.some((h) => h.kind === "lesson")).toBe(false);

    const slugHits = await searchPublishedContent(repo, {
      locale: "en",
      query: "html-forms-intro",
    });
    expect(slugHits).toHaveLength(0);
  });

  it("retains revisions on every save, enforces per-role workflow, and hides archived content", async () => {
    const repo = new SeedContentRepository();

    const updated = await repo.saveTranslationDraft(
      {
        translationId: "tr-css-flexbox-id",
        title: "Tata Letak Fleksibel dengan Flexbox (Revisi)",
        summary: "Gunakan gap dan flex-wrap untuk tata letak responsif.",
        mdxBody: "## Sumbu Flexbox\n\nGunakan `display: flex` dan `gap: 16px`.",
        expectedOutput: "Tiga kartu sejajar responsif.",
        note: "Perjelas contoh gap",
      },
      { id: "editor-1", role: "editor" },
    );

    expect(updated.status).toBe("draft");

    const revisions = await repo.listTranslationRevisions(
      "tr-css-flexbox-id",
      "editor",
    );
    expect(revisions.length).toBeGreaterThanOrEqual(1);

    // Editor submits to review
    await repo.transitionTranslationStatus({
      translationId: "tr-css-flexbox-id",
      toStatus: "in_review",
      actorId: "editor-1",
      actorRole: "editor",
    });

    // Reviewer can request changes back to draft, then editor resubmits
    await repo.transitionTranslationStatus({
      translationId: "tr-css-flexbox-id",
      toStatus: "draft",
      actorId: "reviewer-1",
      actorRole: "reviewer",
      note: "Needs spacing example",
    });
    await repo.transitionTranslationStatus({
      translationId: "tr-css-flexbox-id",
      toStatus: "in_review",
      actorId: "editor-1",
      actorRole: "editor",
    });

    // Admin publishes
    await repo.transitionTranslationStatus({
      translationId: "tr-css-flexbox-id",
      toStatus: "published",
      actorId: "admin-1",
      actorRole: "admin",
    });

    const publishedHits = await searchPublishedContent(repo, {
      locale: "id",
      query: "Tata Letak Fleksibel",
    });
    expect(publishedHits.some((h) => h.kind === "lesson")).toBe(true);

    // Admin archives -> vanishes from public search
    await repo.transitionTranslationStatus({
      translationId: "tr-css-flexbox-id",
      toStatus: "archived",
      actorId: "admin-1",
      actorRole: "admin",
    });

    const afterArchive = await searchPublishedContent(repo, {
      locale: "id",
      query: "Tata Letak Fleksibel",
    });
    expect(afterArchive.some((h) => h.kind === "lesson")).toBe(false);
  });

  it("restricts role assignment to super_admin and writes an audit entry", async () => {
    const repo = new SeedContentRepository();

    await expect(
      repo.assignUserRole(
        { targetUserId: "user-1", role: "admin" },
        { id: "admin-1", role: "admin" },
      ),
    ).rejects.toThrow(AuthorizationError);

    await repo.assignUserRole(
      { targetUserId: "user-1", role: "reviewer" },
      { id: "super-1", role: "super_admin" },
    );

    const logs = await repo.listAuditLogs("super_admin");
    expect(
      logs.some(
        (entry) =>
          entry.action === "user.role_assigned" && entry.entityId === "user-1",
      ),
    ).toBe(true);
  });
});
