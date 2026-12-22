import { enforceBodyLimit, readJsonBodyWithLimit } from "@/lib/api-auth";
import { handleMcp } from "@/lib/mcp-server";
import { json, preflight, tooMany } from "@/lib/public-api";
import { SITE_URL } from "@/lib/site";

export const runtime = "nodejs";

const MAX_BYTES = 64_000;

/**
 * POST /api/mcp: kerf.box as a remote MCP server. No sign-in, no key.
 *
 * About `Origin`: the spec asks servers to check it because a hostile page
 * could otherwise reach a server on someone's own machine or behind their
 * login. This one is public, read-only and knows nothing about the caller,
 * so every origin is a valid one.
 */
export async function POST(req: Request) {
  const limited = (await tooMany("mcp", req)) ?? enforceBodyLimit(req, MAX_BYTES);
  if (limited) return limited;
  const read = await readJsonBodyWithLimit(req, MAX_BYTES);
  if (!read.ok) return read.response;
  if (read.body === null) {
    return json(400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
  }
  const { status, body } = handleMcp(read.body, req.headers, new URL(req.url).origin);
  return body === null ? new Response(null, { status, headers: { "Access-Control-Allow-Origin": "*" } }) : json(status, body);
}

/** There is no stream to open and no session to end. People who click the address land here too. */
const notAllowed = () =>
  json(
    405,
    { error: `This is kerf.box's MCP address. Add it to your AI app as a connector: ${SITE_URL}/agents` },
    { Allow: "POST, OPTIONS" }
  );

export { notAllowed as GET, notAllowed as DELETE, preflight as OPTIONS };
