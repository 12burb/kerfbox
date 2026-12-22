import { STAGES, searchLibrary, summarize } from "@/lib/library";
import { json, preflight } from "@/lib/public-api";

export const runtime = "nodejs";

/** GET /api/library?q=&stage=&kind= : every prompt and skill, without the full text. */
export function GET(req: Request) {
  const { searchParams: p, origin } = new URL(req.url);
  const items = searchLibrary({
    q: (p.get("q") ?? "").slice(0, 200),
    stage: p.get("stage") ?? "",
    kind: p.get("kind") ?? "",
  });
  return json(
    200,
    {
      about: "Free marketing prompts and agent skills. Fetch text_url for the full text. MIT licensed.",
      stages: STAGES,
      count: items.length,
      items: items.map((i) => summarize(i, origin)),
    },
    { "Cache-Control": "public, max-age=300, s-maxage=3600" }
  );
}

export { preflight as OPTIONS };
