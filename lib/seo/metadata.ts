import type { Metadata } from "next";
import { z } from "zod";

import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";

export interface BuildLocaleMetadataOptions {
  locale: Locale;
  path: string;
  title: string;
  description: string;
  baseUrl?: string;
  type?: "website" | "article";
}

export function normalizeBaseUrl(baseUrl?: string): string {
  const candidate =
    baseUrl ?? (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000");
  const parsed = z.url().safeParse(candidate);
  const valid = parsed.success ? parsed.data : "http://localhost:3000";
  return valid.replace(/\/+$/, "");
}

export function buildLocaleMetadata({
  locale,
  path,
  title,
  description,
  baseUrl,
  type = "website",
}: BuildLocaleMetadataOptions): Metadata {
  const origin = normalizeBaseUrl(baseUrl);
  const enUrl = `${origin}${localePath("en", path)}`;
  const idUrl = `${origin}${localePath("id", path)}`;
  const canonicalUrl = locale === "id" ? idUrl : enUrl;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        en: enUrl,
        id: idUrl,
        "x-default": enUrl,
      },
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type,
      locale: locale === "id" ? "id_ID" : "en_US",
      alternateLocale: locale === "id" ? ["en_US"] : ["id_ID"],
      siteName: "BloomStack",
    },
  };
}

export function buildBreadcrumbJsonLd(
  items: ReadonlyArray<{ name: string; url: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildTechArticleJsonLd(input: {
  title: string;
  description: string;
  url: string;
  locale: Locale;
  publishedAt?: string | null;
  updatedAt?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: input.title,
    description: input.description,
    url: input.url,
    inLanguage: input.locale,
    datePublished: input.publishedAt ?? undefined,
    dateModified: input.updatedAt ?? undefined,
    publisher: {
      "@type": "Organization",
      name: "BloomStack",
    },
  };
}
