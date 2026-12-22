import { enforceBodyLimit, readJsonBodyWithLimit } from "@/lib/api-auth";
import { kerfToMarkdown } from "@/lib/export";
import { EXAMPLE_ANSWERS, GUIDED_NOTICE, GUIDED_QUESTIONS, buildGuidedKerf } from "@/lib/guided";
import { json, preflight, tooMany } from "@/lib/public-api";

export const runtime = "nodejs";

const MAX_BYTES = 64_000;

/** GET /api/guided: the questions, so an agent can ask them. */
export function GET() {
  return json(
    200,
    {
      about: "Ask these, then POST the answers here as {field: answer} to get a plan. No key needed.",
      questions: GUIDED_QUESTIONS,
      example_answers: EXAMPLE_ANSWERS,
    },
    { "Cache-Control": "public, max-age=300, s-maxage=3600" }
  );
}

/**
 * POST /api/guided: turn answers into a strategy with no AI.
 *
 * 200 {kerf, markdown, notice}, or 422 {error, refused, problems}. Nothing
 * is stored or logged.
 */
export async function POST(req: Request) {
  const limited = (await tooMany("guided", req)) ?? enforceBodyLimit(req, MAX_BYTES);
  if (limited) return limited;
  const read = await readJsonBodyWithLimit(req, MAX_BYTES);
  if (!read.ok) return read.response;
  if (!read.body || typeof read.body !== "object" || Array.isArray(read.body)) {
    return json(400, { error: "Send a JSON object of answers. GET this address to see the questions." });
  }
  const r = buildGuidedKerf(read.body);
  if (!r.ok) {
    return json(422, {
      error: r.refused
        ? "Refused: a competitor could copy this and lose nothing yet. See problems."
        : "Some answers are missing or don't fit. See problems.",
      refused: r.refused,
      problems: r.problems,
    });
  }
  return json(200, { kerf: r.kerf, markdown: kerfToMarkdown(r.kerf, { guided: true }), notice: GUIDED_NOTICE });
}

export { preflight as OPTIONS };
