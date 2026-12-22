import type { Metadata } from "next";

/**
 * Single source of truth for public site identity: URL, name, tagline and
 * descriptions. Imported by metadata, structured data, the OG image, the web
 * manifest, robots, the sitemap and llms.txt so they never drift apart.
 *
 * SITE_URL resolves from NEXT_PUBLIC_SITE_URL when set (so preview/staging
 * deployments self-canonicalize) and falls back to the production alias.
 * No trailing slash: callers append paths.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://kerfbox.vercel.app"
).replace(/\/+$/, "");

export const SITE_NAME = "kerf.box";

export const SITE_TAGLINE = "Where to start with marketing";

export const SITE_DESCRIPTION =
  "Don't know where to start with marketing? Get a simple strategy and 7-day plan from a few questions, or take a free prompt or agent skill. No account, no AI key.";

/** The hosted MCP server. */
export const MCP_URL = `${SITE_URL}/api/mcp`;

/**
 * Public contact / source surface. We deliberately route support through
 * the GitHub issue tracker rather than a personal inbox, so no private email
 * ever lands in shipped markup or structured data.
 */
export const REPO_URL = "https://github.com/12burb/kerfbox";
export const ISSUES_URL = `${REPO_URL}/issues`;

/**
 * Metadata for an inner page. Without its own openGraph block a page
 * inherits the home page's title and address, so a shared link to a prompt
 * would show up as the home page.
 */
export function pageMetadata(page: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
}): Metadata {
  const { title, description, path } = page;
  const images = [{ url: "/opengraph-image", width: 1200, height: 630, alt: `${SITE_NAME}: ${SITE_TAGLINE}` }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: page.type ?? "website", siteName: SITE_NAME, locale: "en_US", url: path, title, description, images },
    twitter: { card: "summary_large_image", title, description, images: [images[0].url] },
  };
}

/** Breadcrumbs as structured data, home first. */
export const breadcrumbs = (...trail: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [{ name: SITE_NAME, path: "/" }, ...trail].map((c, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: c.name,
    item: SITE_URL + c.path,
  })),
});
