import { kerfToMarkdown } from "./export";
import {
  EXAMPLE_ANSWERS,
  GUIDED_NOTICE,
  GUIDED_QUESTIONS,
  buildGuidedKerf,
  judgeStrategy,
} from "./guided";
import { PROMPTS, STAGES, getItem, getPrompt, searchLibrary, summarize } from "./library";
import { SITE_URL } from "./site";

/**
 * The hosted MCP server: POST /api/mcp (Streamable HTTP, plain JSON replies).
 *
 * It offers only what needs no AI key: the guided plan, the copy test and
 * the library. AI runs stay in the local package (packages/mcp), so nobody
 * has to send a provider key to a hosted connector.
 *
 * There is no state, so it speaks both eras of the protocol: the 2026-07-28
 * revision, where every request names its version, and the earlier ones that
 * open with `initialize`.
 */

const MODERN = ["2026-07-28"];
const LEGACY = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
export const MCP_VERSIONS = [...MODERN, ...LEGACY];

const META = "io.modelcontextprotocol/";
const SERVER_INFO = {
  name: "kerfbox",
  title: "kerf.box",
  version: "1.0.0",
  description: "A free starting point for marketing: a guided plan, prompts and skills.",
  websiteUrl: SITE_URL,
};
const CAPABILITIES = { tools: {}, prompts: {} };

const INSTRUCTIONS =
  "kerf.box helps people who don't know where to start with marketing. For a full starting plan, call " +
  "get_questions, ask the user, then call build_plan with their answers. For one job (a bio, a post, a " +
  "competitor list), call search_library, then get_library_item, and follow the prompt you get. Use " +
  "check_strategy to test whether a competitor could copy an idea. Never invent answers, customers, " +
  "numbers or facts about competitors, and tell the user that a plan comes from their answers, not from research.";

/* ---------------------------------------------------------------- *
 * Tools
 * ---------------------------------------------------------------- */

const STAGE_IDS = STAGES.map((s) => s.id);
const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

const planProperties = Object.fromEntries(
  GUIDED_QUESTIONS.map((q) => {
    const starts = q.starts ? ` Finishes the sentence "${q.starts} ...".` : "";
    const description = `${q.question}${starts} ${q.hint}`;
    return [
      q.field,
      q.type === "list"
        ? {
            type: "array",
            description,
            items: { type: "string", maxLength: q.max },
            minItems: q.min_items,
            maxItems: q.max_items,
            examples: [q.example],
          }
        : { type: "string", description, maxLength: q.max, examples: [q.example] },
    ];
  })
);

export const MCP_TOOLS = [
  {
    name: "get_questions",
    title: "Get the starting questions",
    description:
      "Get the eleven short questions behind a kerf.box starting plan, with a hint and an example for each. " +
      "Use when someone doesn't know where to start with marketing. Ask the user the questions, then call build_plan.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: READ_ONLY,
  },
  {
    name: "build_plan",
    title: "Build a starting plan",
    description:
      "Turn the user's answers into a one-page marketing strategy: the gap they can own, a one-line claim, " +
      "why a competitor can't easily copy it, three ideas and a 7-day calendar. No AI key. It refuses, with " +
      "reasons, when a competitor could copy the idea and lose nothing. Use the user's own answers and never make any up.",
    inputSchema: {
      type: "object",
      properties: planProperties,
      required: GUIDED_QUESTIONS.filter((q) => q.required).map((q) => q.field),
    },
    annotations: READ_ONLY,
  },
  {
    name: "check_strategy",
    title: "Could a competitor copy this?",
    description:
      "Test one idea against kerf.box's strict rule: a named competitor must lose something by copying it. " +
      "Returns pass or refused, with what's missing. It judges the reasoning given. It doesn't check facts.",
    inputSchema: {
      type: "object",
      properties: {
        promise: { type: "string", description: "What the user does that others don't, e.g. 'shows one number that is safe to spend today'." },
        competitor: { type: "string", description: "The one competitor most likely to copy it, by name." },
        because: { type: "string", description: "What that competitor would lose by copying it: money, a promise, customers, or a product they'd have to rebuild." },
      },
      required: ["promise", "competitor", "because"],
    },
    annotations: READ_ONLY,
  },
  {
    name: "search_library",
    title: "Find a prompt or skill",
    description:
      "Search kerf.box's free marketing prompts and agent skills in plain words, like 'homepage headline' or " +
      "'first customers'. Leave query empty to list everything. Returns summaries; call get_library_item for the full text.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "What the user wants to do." },
        stage: { type: "string", enum: STAGE_IDS, description: STAGES.map((s) => `${s.id}: ${s.when}`).join(" ") },
        kind: { type: "string", enum: ["prompt", "skill"] },
      },
    },
    annotations: READ_ONLY,
  },
  {
    name: "get_library_item",
    title: "Get a prompt or skill",
    description:
      "Get the full text of one prompt or skill by its slug. Fill in a prompt's [BLANKS] from what you know, " +
      "ask the user for the rest, then do the work it describes.",
    inputSchema: {
      type: "object",
      properties: { slug: { type: "string", description: "From search_library, e.g. 'find-your-gap'." } },
      required: ["slug"],
    },
    annotations: READ_ONLY,
  },
];

type ToolResult = { content: { type: "text"; text: string }[]; isError?: true };
const text = (...parts: (string | object)[]): ToolResult => ({
  content: parts.map((p) => ({ type: "text", text: typeof p === "string" ? p : JSON.stringify(p, null, 2) })),
});
const failed = (body: string | object): ToolResult => ({ ...text(body), isError: true });

function callTool(name: string, args: Record<string, unknown>, origin: string): ToolResult | null {
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  switch (name) {
    case "get_questions":
      return text({
        how_to_use:
          "Ask the user these in order, one or two at a time. Send the answers to build_plan as {field: answer}.",
        questions: GUIDED_QUESTIONS,
        example_answers: EXAMPLE_ANSWERS,
      });
    case "build_plan": {
      const r = buildGuidedKerf(args);
      if (!r.ok) {
        return failed({
          refused: r.refused,
          next_step: r.refused
            ? "Work through these with the user, then try again. Don't invent an answer to get past them."
            : "Ask the user for these, then try again.",
          problems: r.problems,
        });
      }
      return text(kerfToMarkdown(r.kerf, { guided: true }), { notice: GUIDED_NOTICE, kerf: r.kerf });
    }
    case "check_strategy": {
      const verdict = judgeStrategy({
        promise: str(args.promise),
        competitor: str(args.competitor),
        because: str(args.because),
      });
      return text({ ...verdict, note: "This judges the reasoning, not the facts. Check what you say about the competitor." });
    }
    case "search_library": {
      const items = searchLibrary({ q: str(args.query), stage: str(args.stage), kind: str(args.kind) });
      return text({ count: items.length, items: items.map((i) => summarize(i, origin)) });
    }
    case "get_library_item": {
      const item = getItem(str(args.slug));
      return item
        ? text(item.text, summarize(item, origin))
        : failed(`No prompt or skill called "${str(args.slug).slice(0, 80)}". Use search_library to find one.`);
    }
    default:
      return null;
  }
}

/* ---------------------------------------------------------------- *
 * JSON-RPC
 * ---------------------------------------------------------------- */

type Json = Record<string, unknown>;
type Id = string | number | null;
export type McpReply = { status: number; body: unknown };

const isObj = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const rpcError = (id: Id, code: number, message: string, data?: unknown) => ({
  jsonrpc: "2.0",
  id,
  error: { code, message, ...(data === undefined ? {} : { data }) },
});

/** Runs a method that both eras share. Returns null for an unknown one. */
function run(method: string, params: Json, origin: string): { result: Json; list?: true } | { error: [number, string] } | null {
  switch (method) {
    case "tools/list":
      return { result: { tools: MCP_TOOLS }, list: true };
    case "tools/call": {
      const name = typeof params.name === "string" ? params.name : "";
      const result = callTool(name, isObj(params.arguments) ? params.arguments : {}, origin);
      return result ? { result } : { error: [-32602, `Unknown tool: ${name.slice(0, 80)}`] };
    }
    case "prompts/list":
      return {
        result: { prompts: PROMPTS.map((p) => ({ name: p.slug, title: p.title, description: p.summary })) },
        list: true,
      };
    case "prompts/get": {
      const prompt = getPrompt(typeof params.name === "string" ? params.name : "");
      return prompt
        ? {
            result: {
              description: prompt.summary,
              messages: [{ role: "user", content: { type: "text", text: prompt.text } }],
            },
          }
        : { error: [-32602, "Unknown prompt"] };
    }
    default:
      return null;
  }
}

/** Header values may be wrapped as =?base64?...?= when they aren't plain ASCII. */
function headerValue(v: string | null): string | null {
  const m = v === null ? null : /^=\?base64\?(.*)\?=$/.exec(v);
  if (!m) return v;
  try {
    return new TextDecoder().decode(Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

function handleModern(id: Id, method: string, params: Json, version: unknown, headers: Headers, origin: string): McpReply {
  if (typeof version !== "string" || !MODERN.includes(version)) {
    return {
      status: 400,
      body: rpcError(id, -32022, "Unsupported protocol version", { supported: MCP_VERSIONS, requested: version ?? null }),
    };
  }
  const expected: [string, unknown][] = [
    ["MCP-Protocol-Version", version],
    ["Mcp-Method", method],
    ...(method === "tools/call" || method === "prompts/get" ? [["Mcp-Name", params.name] as [string, unknown]] : []),
  ];
  for (const [header, value] of expected) {
    if (headerValue(headers.get(header)) !== value) {
      return { status: 400, body: rpcError(id, -32020, `Header mismatch: ${header} is missing or differs from the request body`) };
    }
  }
  const out =
    method === "server/discover"
      ? { result: { supportedVersions: MCP_VERSIONS, capabilities: CAPABILITIES, instructions: INSTRUCTIONS }, list: true as const }
      : run(method, params, origin);
  if (!out) return { status: 404, body: rpcError(id, -32601, "Method not found") };
  if ("error" in out) return { status: 200, body: rpcError(id, ...out.error) };
  return {
    status: 200,
    body: {
      jsonrpc: "2.0",
      id,
      result: {
        resultType: "complete",
        ...out.result,
        ...(out.list ? { ttlMs: 3_600_000, cacheScope: "public" } : {}),
        _meta: { [`${META}serverInfo`]: SERVER_INFO },
      },
    },
  };
}

function handleLegacy(id: Id, method: string, params: Json, origin: string): unknown {
  if (method === "initialize") {
    const asked = params.protocolVersion;
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: typeof asked === "string" && LEGACY.includes(asked) ? asked : LEGACY[0],
        capabilities: CAPABILITIES,
        serverInfo: SERVER_INFO,
        instructions: INSTRUCTIONS,
      },
    };
  }
  if (method === "ping") return { jsonrpc: "2.0", id, result: {} };
  const out = run(method, params, origin);
  if (!out) return rpcError(id, -32601, "Method not found");
  return "error" in out ? rpcError(id, ...out.error) : { jsonrpc: "2.0", id, result: out.result };
}

/** Answer one POST. A null body means "accepted, nothing to say" (202). */
export function handleMcp(message: unknown, headers: Headers, origin: string = SITE_URL): McpReply {
  // Batches existed only in 2025-03-26. Answer them anyway: it costs nothing.
  if (Array.isArray(message)) {
    if (message.length === 0 || message.length > 20) {
      return { status: 400, body: rpcError(null, -32600, "Send between 1 and 20 messages") };
    }
    const replies = message
      .map((m) => handleMcp(Array.isArray(m) ? null : m, headers, origin).body)
      .filter((b) => b !== null);
    return replies.length ? { status: 200, body: replies } : { status: 202, body: null };
  }
  if (!isObj(message) || message.jsonrpc !== "2.0") {
    return { status: 400, body: rpcError(null, -32600, "Invalid JSON-RPC request") };
  }
  // A notification, or a client's reply to a question we never ask.
  if (message.id === undefined || typeof message.method !== "string") return { status: 202, body: null };
  const id = (typeof message.id === "string" || typeof message.id === "number" ? message.id : null) as Id;
  const { method } = message;
  const params = isObj(message.params) ? message.params : {};
  const meta = isObj(params._meta) ? params._meta : {};
  const inBody = meta[`${META}protocolVersion`];
  const inHeader = headers.get("MCP-Protocol-Version");

  if (inBody !== undefined) return handleModern(id, method, params, inBody, headers, origin);
  // `initialize` is only ever legacy, whatever the header says.
  if (method !== "initialize" && inHeader && !LEGACY.includes(inHeader)) {
    return MODERN.includes(inHeader)
      ? { status: 400, body: rpcError(id, -32020, `Header mismatch: _meta["${META}protocolVersion"] is missing`) }
      : handleModern(id, method, params, inHeader, headers, origin);
  }
  return { status: 200, body: handleLegacy(id, method, params, origin) };
}
