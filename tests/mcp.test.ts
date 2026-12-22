import "./helpers/app-modules.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";

const { handleMcp, MCP_TOOLS } = await import("../lib/mcp-server.ts");
const { EXAMPLE_ANSWERS } = await import("../lib/guided.ts");
const { LIBRARY, PROMPTS } = await import("../lib/library.ts");

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const VERSION = "io.modelcontextprotocol/protocolVersion";

const legacy = (method: string, params: object = {}, headers: Record<string, string> = {}) =>
  handleMcp({ jsonrpc: "2.0", id: 1, method, params }, new Headers(headers)) as { status: number; body: Any };

function modern(method: string, params: Record<string, unknown> = {}, headers: Record<string, string> = {}) {
  return handleMcp(
    { jsonrpc: "2.0", id: "a", method, params: { ...params, _meta: { [VERSION]: "2026-07-28" } } },
    new Headers({
      "MCP-Protocol-Version": "2026-07-28",
      "Mcp-Method": method,
      ...(typeof params.name === "string" ? { "Mcp-Name": params.name } : {}),
      ...headers,
    })
  ) as { status: number; body: Any };
}
const call = (name: string, args: object = {}) => legacy("tools/call", { name, arguments: args }).body.result;

test("clients that open with initialize get their version, or the newest one we share", () => {
  for (const v of ["2025-11-25", "2025-06-18", "2025-03-26"]) {
    assert.equal(legacy("initialize", { protocolVersion: v }).body.result.protocolVersion, v);
  }
  const { result } = legacy("initialize", { protocolVersion: "2099-01-01" }).body;
  assert.equal(result.protocolVersion, "2025-11-25");
  assert.equal(result.serverInfo.name, "kerfbox");
  assert.deepEqual(legacy("ping").body.result, {});
  assert.equal(handleMcp({ jsonrpc: "2.0", method: "notifications/initialized" }, new Headers()).status, 202);
});

test("2026-07-28 clients: discover, typed results and cache hints", () => {
  const { status, body } = modern("server/discover");
  assert.equal(status, 200);
  assert.equal(body.result.resultType, "complete");
  assert.ok(body.result.supportedVersions.includes("2026-07-28"));
  const list = modern("tools/list").body.result;
  assert.equal(list.cacheScope, "public");
  assert.ok(list.ttlMs > 0);
  assert.equal(modern("tools/call", { name: "get_questions" }).body.result.resultType, "complete");
});

test("2026-07-28 errors use the codes the spec gives them", () => {
  const code = (r: { status: number; body: Any }) => [r.status, r.body.error.code];
  assert.deepEqual(code(modern("tools/list", {}, { "Mcp-Method": "tools/call" })), [400, -32020]);
  assert.deepEqual(code(modern("tools/list", {}, { "MCP-Protocol-Version": "2025-11-25" })), [400, -32020]);
  assert.deepEqual(code(modern("tools/call", { name: "get_questions" }, { "Mcp-Name": "build_plan" })), [400, -32020]);
  assert.deepEqual(code(modern("nope")), [404, -32601]);
  assert.deepEqual(code(legacy("tools/list", {}, { "MCP-Protocol-Version": "1900-01-01" })), [400, -32022]);
  // An encoded name is the same name.
  assert.equal(modern("tools/call", { name: "get_questions" }, { "Mcp-Name": `=?base64?${btoa("get_questions")}?=` }).status, 200);
});

test("bad input gets a JSON-RPC error, never a crash", () => {
  for (const bad of [null, 1, "x", {}, [], { jsonrpc: "1.0", id: 1, method: "ping" }]) {
    assert.equal(handleMcp(bad, new Headers()).status, 400, JSON.stringify(bad));
  }
  assert.equal(legacy("nope").body.error.code, -32601);
  assert.equal(legacy("tools/call", { name: "nope" }).body.error.code, -32602);
  assert.equal(legacy("tools/call").body.error.code, -32602);
  assert.equal(call("get_library_item", { slug: 5 }).isError, true);
  const batch = handleMcp([{ jsonrpc: "2.0", id: 1, method: "ping" }, { jsonrpc: "2.0", method: "x" }], new Headers());
  assert.equal((batch.body as Any[]).length, 1);
});

test("build_plan makes a plan, asks for what's missing, and refuses a copyable idea", () => {
  const ok = call("build_plan", EXAMPLE_ANSWERS);
  assert.ok(!ok.isError);
  assert.match(ok.content[0].text, /Nothing here was researched/);
  assert.equal(JSON.parse(ok.content[1].text).kerf.calendar.length, 7);
  const partial = call("build_plan", { name: "Tallybird" });
  assert.equal(partial.isError, true);
  assert.equal(JSON.parse(partial.content[0].text).refused, false);
  const weak = call("build_plan", { ...EXAMPLE_ANSWERS, hardest_because: "we care more about it" });
  assert.equal(JSON.parse(weak.content[0].text).refused, true);
});

test("check_strategy passes a real cost and refuses 'we do it better'", () => {
  const judge = (because: string, promise = EXAMPLE_ANSWERS.difference, competitor = "Penny Planner") =>
    JSON.parse(call("check_strategy", { promise, competitor, because }).content[0].text).verdict;
  assert.equal(judge(EXAMPLE_ANSWERS.hardest_because), "pass");
  assert.equal(judge("we just do it better than they do, and everyone can tell"), "refused");
  assert.equal(judge(EXAMPLE_ANSWERS.hardest_because, "is better"), "refused");
  assert.equal(judge(EXAMPLE_ANSWERS.hardest_because, EXAMPLE_ANSWERS.difference, ""), "refused");
});

test("the library is reachable as tools and as MCP prompts", () => {
  assert.equal(JSON.parse(call("search_library").content[0].text).count, LIBRARY.length);
  const found = JSON.parse(call("search_library", { query: "launch" }).content[0].text);
  const item = call("get_library_item", { slug: found.items[0].slug });
  assert.match(item.content[0].text, /launch/i);
  assert.equal(legacy("prompts/list").body.result.prompts.length, PROMPTS.length);
  const { messages } = legacy("prompts/get", { name: "find-your-gap" }).body.result;
  assert.match(messages[0].content.text, /find a gap/);
});

test("the example in the kerfbox skill still works", async () => {
  const { getSkill } = await import("../lib/library.ts");
  const m = /-d '(\{[\s\S]*?\n {2}\})'/.exec(getSkill("kerfbox")!.text);
  assert.ok(m);
  assert.ok(!call("build_plan", JSON.parse(m[1].replaceAll("'\\''", "'"))).isError);
  for (const t of MCP_TOOLS) assert.ok(getSkill("kerfbox")!.text.includes(`\`${t.name}\``), t.name);
});
