import { getItem, summarize } from "@/lib/library";
import { json, preflight } from "@/lib/public-api";

export const runtime = "nodejs";

/** GET /api/library/{slug} : one prompt or skill, with its full text. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const item = getItem((await params).slug);
  if (!item) return json(404, { error: "No prompt or skill with that name. GET /api/library lists them all." });
  return json(
    200,
    { ...summarize(item, new URL(req.url).origin), text: item.text },
    { "Cache-Control": "public, max-age=300, s-maxage=3600" }
  );
}

export { preflight as OPTIONS };
