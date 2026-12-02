import { afterEach, describe, expect, it } from "vitest";

import robots from "@/app/robots";
import { SeedContentRepository } from "@/db/repositories/seed-content-repository";
import { buildSitemapEntries } from "@/lib/seo/sitemap-builder";

describe("SEO robots.txt and localized sitemap builder (Task 15)", () => {
  const originalAppUrl = process.env.NEXT_PUBLIC_APP_URL;

  afterEach(() => {
    process.env.NEXT_PUBLIC_APP_URL = originalAppUrl;
  });

  it("disallows admin and API paths in robots.txt and exposes localized sitemap URL", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://bloomstack.example";

    const config = robots();
    expect(config.sitemap).toBe("https://bloomstack.example/sitemap.xml");

    const rules = Array.isArray(config.rules) ? config.rules[0] : config.rules;
    expect(rules.allow).toBe("/");
    expect(rules.disallow).toEqual(["/en/admin", "/id/admin", "/api/"]);
  });

  it("emits only published localized pages and omits draft, in_review, and archived translations", async () => {
    const repo = new SeedContentRepository();
    const entries = await buildSitemapEntries(
      repo,
      "https://bloomstack.example",
    );
    const urls = entries.map((entry) => entry.url);

    // Core bilingual pages + technologies + paths
    expect(urls).toContain("https://bloomstack.example/en");
    expect(urls).toContain("https://bloomstack.example/id");
    expect(urls).toContain("https://bloomstack.example/en/learn/html");
    expect(urls).toContain("https://bloomstack.example/id/learn/html");
    expect(urls).toContain(
      "https://bloomstack.example/en/paths/web-foundations",
    );
    expect(urls).toContain(
      "https://bloomstack.example/id/paths/web-foundations",
    );

    // Bilingual published lesson includes both locales with language alternates
    const landmarksEn = entries.find(
      (entry) =>
        entry.url ===
        "https://bloomstack.example/en/learn/html/html-semantic-landmarks",
    );
    expect(landmarksEn).toBeDefined();
    expect(landmarksEn?.alternates?.languages).toEqual({
      en: "https://bloomstack.example/en/learn/html/html-semantic-landmarks",
      id: "https://bloomstack.example/id/learn/html/html-semantic-landmarks",
    });

    // Partially translated lesson only emits the published EN translation
    const flexboxEn = entries.find(
      (entry) =>
        entry.url ===
        "https://bloomstack.example/en/learn/css/css-flexbox-layout",
    );
    expect(flexboxEn).toBeDefined();
    expect(flexboxEn?.alternates?.languages).toEqual({
      en: "https://bloomstack.example/en/learn/css/css-flexbox-layout",
    });
    expect(urls).not.toContain(
      "https://bloomstack.example/id/learn/css/css-flexbox-layout",
    );

    // in_review and archived lessons must never appear
    expect(
      urls.some((url) => url.includes("css-grid-basics")),
    ).toBe(false);
    expect(
      urls.some((url) => url.includes("legacy-var-scoping")),
    ).toBe(false);
    expect(
      urls.some((url) => url.includes("/admin") || url.includes("/api")),
    ).toBe(false);
  });
});
