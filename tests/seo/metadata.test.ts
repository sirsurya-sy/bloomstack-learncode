import { describe, expect, it } from "vitest";

import {
  buildBreadcrumbJsonLd,
  buildLocaleMetadata,
  buildTechArticleJsonLd,
} from "@/lib/seo/metadata";

describe("SEO metadata and structured data", () => {
  it("generates canonical and hreflang alternates for public routes", () => {
    const meta = buildLocaleMetadata({
      locale: "id",
      path: "/learn/html",
      title: "HTML",
      description: "Pelajari dasar HTML semantik.",
      baseUrl: "https://bloomstack.example.com",
    });

    expect(meta.alternates?.canonical).toBe(
      "https://bloomstack.example.com/id/learn/html",
    );
    expect(meta.alternates?.languages).toEqual({
      en: "https://bloomstack.example.com/en/learn/html",
      id: "https://bloomstack.example.com/id/learn/html",
      "x-default": "https://bloomstack.example.com/en/learn/html",
    });
    expect(meta.openGraph?.locale).toBe("id_ID");
  });

  it("builds valid BreadcrumbList and TechArticle JSON-LD payloads", () => {
    const crumbs = buildBreadcrumbJsonLd([
      { name: "Home", url: "https://bloomstack.example.com/en" },
      { name: "HTML", url: "https://bloomstack.example.com/en/learn/html" },
    ]);
    expect(crumbs["@type"]).toBe("BreadcrumbList");
    expect(crumbs.itemListElement).toHaveLength(2);

    const article = buildTechArticleJsonLd({
      title: "Semantic HTML Landmarks",
      description: "Organize pages clearly.",
      url: "https://bloomstack.example.com/en/learn/html/html-semantic-landmarks",
      locale: "en",
      publishedAt: "2026-12-02T08:00:00.000Z",
      updatedAt: "2026-12-02T08:00:00.000Z",
    });
    expect(article["@type"]).toBe("TechArticle");
    expect(article.inLanguage).toBe("en");
  });
});
