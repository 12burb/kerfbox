#!/usr/bin/env node
/**
 * kerf.box MCP server.
 *
 * Exposes kerf.box as MCP tools to MCP-aware agents (Claude Desktop, Cursor,
 * Continue, custom Agent SDK builds, etc.). Everything runs against the
 * kerf.box backend.
 *
 * Five tools need no key at all: get_questions, build_plan, check_strategy,
 * search_library and get_library_item. They are passed straight through to
 * the hosted MCP server (/api/mcp), so they never fall behind the site. If
 * those are all you need, connect to that address and skip this package.
 *
 * kerf.box is account-free: there is NO API key to issue and no login. Live
 * inference runs on your OWN AI provider key (BYOK) — any provider — passed
 * through per call and never stored by kerf.box. Without a key you can still
 * call the tools with `demo: true` for canned content.
 *
 * Optional env:
 *   KERFBOX_BYOK_PROVIDER — which provider the key belongs to: anthropic
 *                       (default), openai, gemini, kimi, qwen, deepseek,
 *                       groq, openrouter, ollama, custom. Anthropic runs
 *                       live web research with citations; everything else
 *                       cuts from model knowledge.
 *   KERFBOX_BYOK_API_KEY — your own key for that provider. Required for
 *                       live (non-demo) inference on keyed providers;
 *                       optional for ollama/custom.
 *   KERFBOX_BYOK_MODEL — optional model override (e.g. gpt-5.6-terra).
 *   KERFBOX_BYOK_BASE_URL — OpenAI-compatible endpoint URL; required for
 *                       provider=custom, optional override for ollama.
 *                       NOTE: the hosted backend can't reach your localhost —
 *                       point KERFBOX_BASE_URL at a locally-run kerf.box for
 *                       local models.
 *   KERFBOX_BYOK_ANTHROPIC_KEY — legacy (≤0.2) Anthropic-only key name;
 *                       still honored when the provider is anthropic.
 *   ANTHROPIC_API_KEY — legacy fallback for the Anthropic key (emits a
 *                       warning); ignored for every other provider.
 *   KERFBOX_BASE_URL  — override for self-hosted or staging; defaults to
 *                       https://kerfbox.vercel.app
 *   CMOBOX_BASE_URL   — legacy alias.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { z } from "zod";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema, } from "@modelcontextprotocol/sdk/types.js";
// Read our own version from package.json so the User-Agent never drifts
// out of sync with what's published. Using readFileSync (instead of an
// `import ... with { type: "json" }` attribute) keeps us compatible with
// every Node 18+ runtime, including older 18.x where import attributes
// behave differently.
const PKG = JSON.parse(readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "..", "package.json"), "utf8"));
/**
 * Read an env var, treating unset, empty and whitespace-only the same.
 * MCP host configs are often copied from templates with `"KEY": ""`
 * placeholders; with `??` an empty KERFBOX_BYOK_API_KEY would shadow a
 * real fallback key, and an empty KERFBOX_BASE_URL would make every call
 * fail with an opaque URL-parse error.
 */
function env(name) {
    const v = process.env[name]?.trim();
    return v ? v : undefined;
}
function resolveBaseUrl() {
    const raw = env("KERFBOX_BASE_URL") ?? env("CMOBOX_BASE_URL") ?? "https://kerfbox.vercel.app";
    let u;
    try {
        u = new URL(raw);
    }
    catch {
        process.stderr.write(`[kerfbox-mcp] KERFBOX_BASE_URL is not a valid URL: ${raw}\n`);
        process.exit(1);
    }
    if (u.protocol !== "https:" && u.protocol !== "http:") {
        process.stderr.write(`[kerfbox-mcp] KERFBOX_BASE_URL must be http(s): ${raw}\n`);
        process.exit(1);
    }
    // Trailing slash would produce `//api/strategy`.
    return (u.origin + u.pathname).replace(/\/+$/, "");
}
const BASE_URL = resolveBaseUrl();
// BYOK config. The generic KERFBOX_BYOK_API_KEY wins; the ≤0.2
// Anthropic-only names remain as fallbacks. All names are namespaced
// (except the legacy ANTHROPIC_API_KEY) so this server doesn't collide
// with keys other tools read from the global env.
const PROVIDER = (env("KERFBOX_BYOK_PROVIDER") ?? "anthropic").toLowerCase();
//
// The fallbacks hold Anthropic keys, so they apply only when the provider is
// Anthropic: ANTHROPIC_API_KEY is often set globally, and must not be sent
// to OpenAI, a custom endpoint, etc. as if it were their key.
const BYOK = env("KERFBOX_BYOK_API_KEY") ??
    (PROVIDER === "anthropic"
        ? env("KERFBOX_BYOK_ANTHROPIC_KEY") ?? env("ANTHROPIC_API_KEY")
        : undefined);
const BYOK_MODEL = env("KERFBOX_BYOK_MODEL");
const BYOK_BASE_URL = env("KERFBOX_BYOK_BASE_URL");
if (PROVIDER === "anthropic" &&
    !env("KERFBOX_BYOK_API_KEY") &&
    !env("KERFBOX_BYOK_ANTHROPIC_KEY") &&
    env("ANTHROPIC_API_KEY")) {
    process.stderr.write("[kerfbox-mcp] using ANTHROPIC_API_KEY — please rename to " +
        "KERFBOX_BYOK_API_KEY in your MCP host config to avoid " +
        "colliding with other tools that read ANTHROPIC_API_KEY.\n");
}
{
    const host = new URL(BASE_URL).hostname.replace(/^\[|\]$/g, "");
    const loopback = host === "localhost" || host === "::1" || /^127\./.test(host);
    if (BASE_URL.startsWith("http:") && !loopback && BYOK) {
        process.stderr.write(`[kerfbox-mcp] warning: ${BASE_URL} is plain http — your provider key ` +
            "would be sent unencrypted. Use https for anything but localhost.\n");
    }
}
/** Upper bounds so a hung backend can't block a tool call forever. The
 * hosted /api/strategy is capped at 90s server-side. */
const STRATEGY_TIMEOUT_MS = 150_000;
const COPY_TIMEOUT_MS = 60_000;
const HOSTED_TIMEOUT_MS = 30_000;
/** fetch with a timeout and an error message that names the backend. */
async function backendFetch(path, body, timeoutMs, headers = authHeaders()) {
    try {
        return await fetch(`${BASE_URL}${path}`, {
            method: "POST",
            headers,
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(timeoutMs),
        });
    }
    catch (err) {
        if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) {
            throw new Error(`${path} timed out after ${Math.round(timeoutMs / 1000)}s`);
        }
        const cause = err instanceof Error && err.cause instanceof Error ? err.cause.message : String(err);
        throw new Error(`could not reach ${BASE_URL}${path}: ${cause}`);
    }
}
/**
 * True when the configured provider has enough to attempt a live run.
 * Mirrors the web app's canRunLive: keyed providers need a key; ollama
 * runs keyless (the backend knows its default endpoint); custom needs at
 * least a base URL. When false we send NO BYOK headers at all, so
 * `demo: true` calls keep working (broken half-configs would 401 at the
 * backend's header validation before the demo flag is even read).
 */
function canRunLive() {
    if (PROVIDER === "anthropic")
        return Boolean(BYOK);
    if (PROVIDER === "custom" && !BYOK_BASE_URL)
        return false;
    return Boolean(BYOK) || PROVIDER === "ollama" || PROVIDER === "custom";
}
// kerf.box is account-free, so the only credential is your own provider
// key (BYOK). Without one, live inference returns 401 and only `demo: true`
// calls succeed. Warn early so a developer running interactively understands
// why a live call might fail — but never exit: a demo-only session is valid.
if (!canRunLive()) {
    process.stderr.write(`[kerfbox-mcp] no usable BYOK config for provider "${PROVIDER}" — set ` +
        "KERFBOX_BYOK_API_KEY (and KERFBOX_BYOK_PROVIDER for non-Anthropic " +
        "keys) for live runs, or call tools with demo:true for canned content.\n");
}
function authHeaders() {
    const h = {
        "Content-Type": "application/json",
        "User-Agent": `kerfbox-mcp/${PKG.version}`,
    };
    // BYOK is the only credential. The backend authorizes per-request on
    // these headers (or serves demo content when they're absent and
    // demo:true was passed).
    if (!canRunLive())
        return h;
    h["X-Provider"] = PROVIDER;
    if (BYOK_MODEL)
        h["X-Model"] = BYOK_MODEL;
    if (PROVIDER === "anthropic" && BYOK) {
        // Send the legacy header alongside X-Provider so a rolled-back
        // backend (which only knows X-Anthropic-Key) still authorizes.
        h["X-Anthropic-Key"] = BYOK;
        h["X-Api-Key"] = BYOK;
        return h;
    }
    if (BYOK)
        h["X-Api-Key"] = BYOK;
    if (BYOK_BASE_URL)
        h["X-Base-Url"] = BYOK_BASE_URL;
    return h;
}
/* ---------------------------------------------------------------------- */
/* Tool implementations                                                    */
/* ---------------------------------------------------------------------- */
/**
 * Drain an SSE stream from /api/strategy and return the final kerf.
 * The MCP transport doesn't stream tool output, so we collect-then-return.
 *
 * Accepts both `kerf` and legacy `brief` event types so old backends keep
 * working through the v0.1 → v0.2 deprecation window.
 */
async function cutKerf(args) {
    const res = await backendFetch("/api/strategy", args, STRATEGY_TIMEOUT_MS);
    if (!res.ok) {
        const txt = await res.text().catch(() => "");
        throw new Error(`/api/strategy failed (${res.status}): ${txt.slice(0, 500)}`);
    }
    if (!res.body)
        throw new Error("/api/strategy returned no body");
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = "";
    let kerf = null;
    let lastError = null;
    // Runtime guard: JSON.parse returns `any`, so we must validate the
    // event shape before branching. The server sends our own SSEEvent
    // schema, but we can't trust the wire — defense in depth.
    const isObj = (v) => typeof v === "object" && v !== null;
    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done)
                break;
            // Normalize CRLF → LF so the `\n\n` frame delimiter works even if
            // an intermediate proxy rewrote line endings.
            buf = (buf + decoder.decode(value, { stream: true })).replace(/\r\n/g, "\n");
            let idx;
            while ((idx = buf.indexOf("\n\n")) !== -1) {
                const chunk = buf.slice(0, idx);
                buf = buf.slice(idx + 2);
                for (const line of chunk.split("\n")) {
                    // SSE frames can carry `event:` lines too, but our server
                    // encodes the event type inside the JSON payload's `type`
                    // field — we only need `data:` lines.
                    if (!line.startsWith("data:"))
                        continue;
                    const json = line.slice(5).trim();
                    if (!json)
                        continue;
                    let event;
                    try {
                        event = JSON.parse(json);
                    }
                    catch {
                        continue; // malformed line — ignore
                    }
                    if (!isObj(event) || typeof event.type !== "string")
                        continue;
                    if (event.type === "kerf") {
                        kerf = event.kerf;
                    }
                    else if (event.type === "brief") {
                        // Legacy v0.1 event — still emit it as a kerf payload so the
                        // tool result remains uniform for callers across versions.
                        kerf = event.brief;
                    }
                    else if (event.type === "error" && typeof event.message === "string") {
                        lastError = event.message;
                    }
                    // step events are dropped — MCP doesn't stream tool progress.
                }
            }
        }
    }
    finally {
        // Cancel (not just release) so the connection is closed even when the
        // read loop throws mid-stream (e.g. the timeout fires). After a clean
        // end of stream this is a no-op.
        await reader.cancel().catch(() => { });
    }
    if (lastError)
        throw new Error(lastError);
    if (!kerf)
        throw new Error("Stream ended without a kerf.");
    return kerf;
}
async function generateCopy(args) {
    // /api/copy in v0.2 only accepts `kerf` — there's no legacy alias on
    // this route. The Zod schema below rejects callers who pass `brief`
    // before we get here.
    const body = { kerf: args.kerf, entry: args.entry, demo: args.demo };
    const res = await backendFetch("/api/copy", body, COPY_TIMEOUT_MS);
    if (!res.ok) {
        const txt = await res.text().catch(() => "");
        throw new Error(`/api/copy failed (${res.status}): ${txt.slice(0, 500)}`);
    }
    let json;
    try {
        json = (await res.json());
    }
    catch {
        throw new Error("/api/copy returned a non-JSON response");
    }
    if (json.error)
        throw new Error(json.error);
    return json.copy;
}
/**
 * Run one of the keyless tools on the hosted MCP server. The provider key is
 * deliberately left out of these calls: nothing there needs it.
 */
async function callHosted(name, args) {
    const res = await backendFetch("/api/mcp", { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args ?? {} } }, HOSTED_TIMEOUT_MS, {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        "User-Agent": `kerfbox-mcp/${PKG.version}`,
    });
    let reply;
    try {
        reply = (await res.json());
    }
    catch {
        throw new Error(`/api/mcp failed (${res.status})`);
    }
    if (reply.result)
        return reply.result;
    // JSON-RPC errors are {code, message}; a rate limit is a plain string.
    const detail = typeof reply.error === "string" ? reply.error : reply.error?.message;
    throw new Error(`/api/mcp failed (${res.status}): ${detail ?? "no result"}`);
}
/* ---------------------------------------------------------------------- */
/* Argument schemas                                                        */
/*                                                                         */
/* The JSON Schemas in `inputSchema` below are advisory — most MCP hosts   */
/* (including Claude Desktop and Cursor) do NOT validate tool arguments    */
/* before forwarding them to the server. We re-validate at the boundary    */
/* with Zod so a buggy or malicious client can't pass `{ url: 123 }` and   */
/* see a confusing 400 from our backend instead of a clean error here.    */
/* ---------------------------------------------------------------------- */
const CutKerfArgs = z.object({
    url: z.string().min(1, "url is required"),
    audience: z.string().min(1, "audience is required"),
    demo: z.boolean().optional(),
});
const GenerateCopyArgs = z.object({
    // Only `kerf` is accepted in v0.2 — the /api/copy backend dropped the
    // legacy `brief` alias, so forwarding one would return 400. If a v0.1
    // caller still passes `brief`, this Zod check produces a cleaner error
    // than a confusing backend 400.
    kerf: z.record(z.string(), z.unknown()),
    entry: z.record(z.string(), z.unknown()),
    demo: z.boolean().optional(),
});
function parseArgs(schema, args, toolName) {
    const parsed = schema.safeParse(args ?? {});
    if (!parsed.success) {
        const issues = parsed.error.issues
            .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
            .join("; ");
        throw new Error(`Invalid arguments for ${toolName}: ${issues}`);
    }
    return parsed.data;
}
/* ---------------------------------------------------------------------- */
/* MCP wiring                                                              */
/*                                                                         */
/* Tool surface uses the v0.2 name (cut_kerf) but we ALSO advertise the    */
/* v0.1 name (generate_brief) as a deprecated alias so existing agent      */
/* configs keep working. The alias routes to the same impl.                */
/*                                                                         */
/* There are no list/get tools: kerf.box has no server archive. Saved      */
/* kerfs live in the web app's browser localStorage; agents persist        */
/* whatever cut_kerf returns themselves.                                   */
/* ---------------------------------------------------------------------- */
const text = (description) => ({ type: "string", description });
const texts = (description) => ({ type: "array", items: { type: "string" }, description });
/** Tools that need no key. The hosted server does the work and checks the input. */
const HOSTED_TOOLS = [
    {
        name: "get_questions",
        description: "Get the short questions behind a kerf.box starting plan, with a hint and an example for each. Use when " +
            "someone doesn't know where to start with marketing. Ask the user the questions, then call build_plan. No key.",
        inputSchema: { type: "object", properties: {} },
    },
    {
        name: "build_plan",
        description: "Turn the user's own answers into a one-page marketing strategy with a 7-day calendar. No AI and no key. " +
            "Refuses, with reasons, when a competitor could copy the idea and lose nothing. Never make an answer up.",
        inputSchema: {
            type: "object",
            properties: {
                name: text("What it's called."),
                what: text("Finishes '{name} is ...'."),
                audience: text("Finishes 'It's for ...'."),
                problem: text("Finishes 'They struggle to ...'."),
                rivals: texts("Two to eight things people use instead."),
                rivals_pattern: text("Finishes 'Most options ...'."),
                difference: text("Finishes 'Unlike them, {name} ...'."),
                proof: texts("Two to five facts that are true today."),
                hardest_rival: text("The one from rivals that would find it hardest to copy this."),
                hardest_because: text("What that rival would lose by copying it."),
                platforms: texts("One to four places these people already are, like LinkedIn, Email or In person."),
                why_now: text("Optional. Finishes 'It matters now because ...'."),
                heard: text("Optional. Something a real person said about the problem."),
            },
            required: [
                "name", "what", "audience", "problem", "rivals", "rivals_pattern", "difference", "proof",
                "hardest_rival", "hardest_because", "platforms",
            ],
        },
    },
    {
        name: "check_strategy",
        description: "Test one idea: would a named competitor lose something by copying it? Returns pass or refused with what's " +
            "missing. Judges the reasoning, not the facts. No key.",
        inputSchema: {
            type: "object",
            properties: {
                promise: text("What the user does that others don't."),
                competitor: text("The one competitor most likely to copy it, by name."),
                because: text("What that competitor would lose by copying it."),
            },
            required: ["promise", "competitor", "because"],
        },
    },
    {
        name: "search_library",
        description: "Search kerf.box's free marketing prompts and agent skills in plain words. Leave query empty to list " +
            "everything. Call get_library_item for the full text. No key.",
        inputSchema: {
            type: "object",
            properties: {
                query: text("What the user wants to do, like 'homepage headline'."),
                stage: { type: "string", enum: ["start", "look", "gap", "say", "show", "check"] },
                kind: { type: "string", enum: ["prompt", "skill"] },
            },
        },
    },
    {
        name: "get_library_item",
        description: "Get the full text of one prompt or skill by its slug. Fill in its [BLANKS], ask the user for the rest, then " +
            "do the work it describes. No key.",
        inputSchema: { type: "object", properties: { slug: text("From search_library.") }, required: ["slug"] },
    },
];
const TOOLS = [
    ...HOSTED_TOOLS,
    {
        name: "cut_kerf",
        description: "Cut a Kerf — the strategic artifact. Maps where the category clusters " +
            "today (named competitors), names the narrow defensible cut between " +
            "clusters, and ships a wedge with a structural moat that names a " +
            "specific competitor and explains why they can't follow. With an " +
            "Anthropic key this runs live web research (signals carry citations); " +
            "any other provider key cuts from model knowledge. If the moat is " +
            "undefendable, the route refuses with a reason — the brand POV is " +
            "enforced in code. Returns: {company_summary, cluster_map, kerf, " +
            "wedge:{claim, proof, moat}, signals, concepts, calendar}.",
        inputSchema: {
            type: "object",
            properties: {
                url: {
                    type: "string",
                    description: "URL of the product/company to analyze (e.g. https://linear.app)",
                },
                audience: {
                    type: "string",
                    description: "The target audience in plain English (e.g. 'Indie SaaS founders shipping their first $1k MRR')",
                },
                demo: {
                    type: "boolean",
                    description: "If true, returns a canned demo Kerf without running live research (no key needed). Use for testing.",
                    default: false,
                },
            },
            required: ["url", "audience"],
        },
    },
    {
        name: "generate_copy",
        description: "Generate platform-ready post copy (hook + caption + visual direction + " +
            "hashtags + CTA) for a single calendar entry from a Kerf. Pass the full " +
            "Kerf and the specific calendar entry you want copy for. Copy is shaped " +
            "to hold the wedge — it should be implausible for a competitor in the " +
            "cluster to post the same content credibly. Returns JSON with: hook, " +
            "caption, visual_direction, hashtags, cta.",
        inputSchema: {
            type: "object",
            properties: {
                kerf: {
                    type: "object",
                    description: "The full Kerf object returned by cut_kerf.",
                },
                entry: {
                    type: "object",
                    description: "The calendar entry you want copy for. Must include day, time, platform, concept_id, post_idea, rationale.",
                },
                demo: {
                    type: "boolean",
                    description: "If true, returns canned demo copy (no key needed). Use for testing.",
                    default: false,
                },
            },
            required: ["kerf", "entry"],
        },
    },
    // ---- Deprecated v0.1 alias (still routed to the same impl) ----
    {
        name: "generate_brief",
        description: "(Deprecated v0.1 alias for cut_kerf. Same args, same return. Use cut_kerf.)",
        inputSchema: {
            type: "object",
            properties: {
                url: { type: "string" },
                audience: { type: "string" },
                demo: { type: "boolean", default: false },
            },
            required: ["url", "audience"],
        },
    },
];
const server = new Server(
// Server name is the short brand, not the npm package name —
// hosts surface this string to users.
{ name: "kerfbox", version: PKG.version }, { capabilities: { tools: {} } });
server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));
server.setRequestHandler(CallToolRequestSchema, async (req) => {
    const { name, arguments: args } = req.params;
    try {
        if (HOSTED_TOOLS.some((t) => t.name === name))
            return await callHosted(name, args);
        let result;
        switch (name) {
            case "cut_kerf":
            case "generate_brief":
                result = await cutKerf(parseArgs(CutKerfArgs, args, name));
                break;
            case "generate_copy":
                result = await generateCopy(parseArgs(GenerateCopyArgs, args, name));
                break;
            default:
                throw new Error(`Unknown tool: ${name}`);
        }
        return {
            content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return {
            isError: true,
            content: [{ type: "text", text: `Error: ${msg}` }],
        };
    }
});
const transport = new StdioServerTransport();
server
    .connect(transport)
    .then(() => {
    process.stderr.write(`[kerfbox-mcp] connected → ${BASE_URL}\n`);
})
    .catch((err) => {
    process.stderr.write(`[kerfbox-mcp] failed to start: ${String(err)}\n`);
    process.exit(1);
});
