import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/**
 * Crawler policy. Everything meant to be taken is open to every crawler,
 * AI ones included: the pages, the raw prompt and skill files, llms.txt,
 * and the read-only API that agents use.
 *
 * Closed: the AI mode and saved plans, which only show what is in the
 * visitor's own browser, and the endpoints that only answer POST.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/api/openapi.json", "/api/library", "/api/guided"],
        disallow: ["/app", "/brief/", "/briefs", "/api/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
