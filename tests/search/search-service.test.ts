import { describe, expect, it } from "vitest";

import { SeedContentRepository } from "@/db/repositories/seed-content-repository";
import { searchPublishedContent } from "@/lib/search/search-service";

describe("public search service", () => {
  it("finds published technologies, lessons, and paths for the requested locale", async () => {
    const repo = new SeedContentRepository();

    const enHits = await searchPublishedContent(repo, {
      locale: "en",
      query: "landmarks",
    });

    expect(enHits.some((hit) => hit.kind === "lesson" && hit.href === "/en/learn/html/html-semantic-landmarks")).toBe(
      true,
    );

    const idPathHits = await searchPublishedContent(repo, {
      locale: "id",
      query: "Dasar Web",
    });
    expect(
      idPathHits.some(
        (hit) => hit.kind === "path" && hit.href === "/id/paths/web-foundations",
      ),
    ).toBe(true);
  });

  it("never leaks draft, in_review, or archived lessons into public search", async () => {
    const repo = new SeedContentRepository();

    const gridLessonHits = await searchPublishedContent(repo, {
      locale: "en",
      query: "css-grid-basics",
    });
    expect(gridLessonHits).toHaveLength(0);

    const gridByTitleHits = await searchPublishedContent(repo, {
      locale: "en",
      query: "Responsive CSS Grid",
    });
    expect(gridByTitleHits.some((h) => h.kind === "lesson")).toBe(false);

    const archivedHits = await searchPublishedContent(repo, {
      locale: "en",
      query: "Legacy var",
    });
    expect(archivedHits).toHaveLength(0);

    const idDraftHits = await searchPublishedContent(repo, {
      locale: "id",
      query: "Tata Letak Fleksibel",
    });
    expect(idDraftHits).toHaveLength(0);
  });

  it("filters results by technology slug when provided", async () => {
    const repo = new SeedContentRepository();

    const cssOnly = await searchPublishedContent(repo, {
      locale: "en",
      query: "",
      technologySlug: "css",
    });

    expect(cssOnly.length).toBeGreaterThan(0);
    expect(cssOnly.every((hit) => hit.technologySlugs.includes("css"))).toBe(
      true,
    );
  });
});
