import "./helpers/app-modules.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";

const guided = await import("../app/api/guided/route.ts");
const library = await import("../app/api/library/route.ts");
const item = await import("../app/api/library/[slug]/route.ts");
const mcp = await import("../app/api/mcp/route.ts");
const openapi = await import("../app/api/openapi.json/route.ts");
const { EXAMPLE_ANSWERS } = await import("../lib/guided.ts");

const ORIGIN = "https://kerf.test";
const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(ORIGIN + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

test("guided API: questions out, plan back, and clear errors", async () => {
  const { example_answers } = await guided.GET().json();
  const ok = await guided.POST(post("/api/guided", example_answers));
  assert.equal(ok.status, 200);
  const body = await ok.json();
  assert.equal(body.kerf.calendar.length, 7);
  assert.match(body.markdown, /^# Tallybird/);
  assert.match(body.notice, /Nothing here was researched/);
  assert.equal((await guided.POST(post("/api/guided", "not json"))).status, 400);
  assert.equal((await guided.POST(post("/api/guided", [1]))).status, 400);
  assert.equal((await guided.POST(post("/api/guided", { name: "x".repeat(70_000) }))).status, 413);
  const refused = await guided.POST(post("/api/guided", { ...EXAMPLE_ANSWERS, difference: "is better" }));
  assert.equal(refused.status, 422);
  assert.equal((await refused.json()).refused, true);
});

test("library API: search, one item, and a 404", async () => {
  const found = await library.GET(new Request(`${ORIGIN}/api/library?q=launch&kind=prompt`)).json();
  assert.equal(found.items[0].slug, "launch-post");
  assert.ok(found.items[0].text_url.startsWith(ORIGIN));
  const get = (slug: string) => item.GET(new Request(`${ORIGIN}/api/library/${slug}`), { params: Promise.resolve({ slug }) });
  assert.match((await (await get("find-your-gap")).json()).text, /find a gap/);
  assert.equal((await get("nope")).status, 404);
});

test("MCP endpoint: a whole session over HTTP, open to browsers", async () => {
  const send = (body: unknown) => mcp.POST(post("/api/mcp", body, { Origin: "https://some-app.example" }));
  const hello = await send({
    jsonrpc: "2.0", id: 1, method: "initialize",
    params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "0" } },
  });
  assert.equal(hello.status, 200);
  assert.equal(hello.headers.get("access-control-allow-origin"), "*");
  assert.equal((await send({ jsonrpc: "2.0", method: "notifications/initialized" })).status, 202);
  const { result } = await (await send({ jsonrpc: "2.0", id: 2, method: "tools/list" })).json();
  assert.equal(result.tools.length, 5);
  assert.equal((await mcp.POST(post("/api/mcp", "{oops"))).status, 400);
  assert.equal(mcp.GET().status, 405);
  assert.equal(mcp.OPTIONS().status, 204);
});

test("OpenAPI spec: every $ref resolves, and the keyless paths are in it", async () => {
  const spec = await openapi.GET(new Request(`${ORIGIN}/api/openapi.json`)).json();
  for (const path of ["/api/guided", "/api/library", "/api/library/{slug}", "/api/strategy", "/api/copy"]) {
    assert.ok(spec.paths[path], path);
  }
  const refs = [...JSON.stringify(spec).matchAll(/"\$ref":"#\/([^"]+)"/g)].map((m) => m[1]);
  assert.ok(refs.length > 10);
  for (const ref of refs) {
    assert.ok(ref.split("/").reduce((o: Record<string, never> | undefined, k) => o?.[k], spec), ref);
  }
});
