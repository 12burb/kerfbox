import { checkRateLimit, rateLimitKey } from "./rate-limit";

/**
 * Shared bits of the open, keyless endpoints (/api/guided, /api/library and
 * /api/mcp). They read no cookies, take no keys and store nothing, so any
 * site or agent may call them from a browser too.
 */
export const OPEN_CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, MCP-Protocol-Version, Mcp-Method, Mcp-Name, Mcp-Session-Id",
  "Access-Control-Max-Age": "86400",
};

export const preflight = () => new Response(null, { status: 204, headers: OPEN_CORS });

export function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...OPEN_CORS, ...headers },
  });
}

/** Generous, because many people can share one address (a hosted assistant, an office). */
export async function tooMany(prefix: string, req: Request): Promise<Response | null> {
  const rl = await checkRateLimit(rateLimitKey({ prefix, req }), 300, 60 * 1000);
  if (rl.allowed) return null;
  return json(
    429,
    { error: `Rate limit exceeded. Retry in ${rl.retryAfterSeconds}s.` },
    { "Retry-After": String(rl.retryAfterSeconds) }
  );
}
