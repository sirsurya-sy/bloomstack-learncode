import type { MetadataRoute } from "next";

import { getContentRepository } from "@/db/repositories";
import { buildSitemapEntries } from "@/lib/seo/sitemap-builder";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const repo = getContentRepository();
  return buildSitemapEntries(repo);
}
