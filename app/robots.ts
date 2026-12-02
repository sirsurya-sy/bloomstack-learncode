import type { MetadataRoute } from "next";

import { normalizeBaseUrl } from "@/lib/seo/metadata";

export default function robots(): MetadataRoute.Robots {
  const origin = normalizeBaseUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/en/admin", "/id/admin", "/api/"],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
  };
}
