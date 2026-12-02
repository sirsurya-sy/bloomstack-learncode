import { describe, expect, it } from "vitest";

import {
  isInternalHref,
  shouldHandleClientNavigation,
} from "@/components/m3/navigation";
import {
  getCachedPlaygroundPresets,
  getCachedPublicRepository,
  getCachedPublishedLessonBySlug,
  getCachedPublishedLessonSummaries,
  getCachedPublishedPaths,
  revalidatePublicContentCache,
} from "@/lib/content/published-cache";
import { BLOOM_SOURCE_COLOR, formatM3ThemeCss } from "@/lib/m3/tokens";

describe("SPA client navigation guards", () => {
  it("recognizes internal app routes vs external, hash, and protocol-relative links", () => {
    expect(isInternalHref("/en")).toBe(true);
    expect(isInternalHref("/en/learn/html")).toBe(true);
    expect(isInternalHref("//evil.example/path")).toBe(false);
    expect(isInternalHref("https://example.com")).toBe(false);
    expect(isInternalHref("#section-1")).toBe(false);
    expect(isInternalHref(undefined)).toBe(false);
  });

  it("only intercepts unmodified primary-button clicks on same-tab internal hrefs", () => {
    const plainClick = {
      button: 0,
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      defaultPrevented: false,
    };
    expect(shouldHandleClientNavigation(plainClick, "/en/learn")).toBe(true);
    expect(shouldHandleClientNavigation(plainClick, "/en/learn", "_self")).toBe(
      true,
    );
    expect(shouldHandleClientNavigation(plainClick, "/en/learn", "_blank")).toBe(
      false,
    );
    expect(
      shouldHandleClientNavigation(
        { ...plainClick, ctrlKey: true },
        "/en/learn",
      ),
    ).toBe(false);
    expect(
      shouldHandleClientNavigation(
        { ...plainClick, metaKey: true },
        "/en/learn",
      ),
    ).toBe(false);
    expect(
      shouldHandleClientNavigation({ ...plainClick, button: 1 }, "/en/learn"),
    ).toBe(false);
    expect(
      shouldHandleClientNavigation(
        { ...plainClick, defaultPrevented: true },
        "/en/learn",
      ),
    ).toBe(false);
  });
});

describe("published cache layer and theme memoization", () => {
  it("keeps published summaries strictly filtered and handles cache invalidation safely outside requests", async () => {
    const [summaries, paths, presets, draftCheck] = await Promise.all([
      getCachedPublishedLessonSummaries("en"),
      getCachedPublishedPaths("en"),
      getCachedPlaygroundPresets("en"),
      getCachedPublishedLessonBySlug("css-grid-basics", "en"),
    ]);

    expect(summaries.length).toBeGreaterThan(0);
    expect(
      summaries.every((item) => item.translation.status === "published"),
    ).toBe(true);
    expect(paths.length).toBeGreaterThan(0);
    expect(presets.length).toBeGreaterThan(0);
    expect(draftCheck.translation).toBeNull();

    const publicRepo = getCachedPublicRepository();
    const listFromRepo = await publicRepo.listPublishedLessons({ locale: "en" });
    expect(listFromRepo.length).toBe(summaries.length);

    expect(() => revalidatePublicContentCache()).not.toThrow();
  });

  it("memoizes default M3 theme token stylesheet formatting cleanly", () => {
    const first = formatM3ThemeCss(BLOOM_SOURCE_COLOR);
    const second = formatM3ThemeCss(BLOOM_SOURCE_COLOR);
    expect(first).toBe(second);
    expect(first).toContain("--md-sys-color-primary:");
  });
});
