import type { MetadataRoute } from "next";
import { LIBRARY, itemPath } from "@/lib/library";
import { SITE_URL } from "@/lib/site";

/**
 * Public pages only. The AI mode, saved plans and API routes hold nothing a
 * crawler should index (see robots.ts). No lastModified: it would be the
 * build time, which says nothing about when a page changed.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/start", "/prompts", "/skills", "/agents", "/example", "/help", "/pricing", "/privacy", "/terms"];
  return [...pages, ...LIBRARY.map(itemPath)].map((path) => ({ url: `${SITE_URL}${path || "/"}` }));
}
