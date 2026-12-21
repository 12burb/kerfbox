import "./helpers/app-modules.mjs";
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { GAMING_KERF } from "../lib/demos.ts";

const { POST } = await import("../app/api/strategy/route.ts");

type Block = Record<string, unknown> & { type: string };
type Sent = { messages: Array<{ role: string; content: unknown }> };

const KERF_JSON = JSON.stringify(GAMING_KERF);
const SEARCH: Block[] = [
  { type: "text", text: "I'll research the brand first." },
  { type: "server_tool_use", id: "srvtoolu_1", name: "web_search", input: { query: "q" } },
  {
    type: "web_search_tool_result",
    tool_use_id: "srvtoolu_1",
    content: [{ type: "web_search_result", url: "https://example.com", title: "t", encrypted_content: "z" }],
  },
];

/** An Anthropic streaming response in the documented SSE shape. */
function anthropicStream(blocks: Block[], stopReason: string): Response {
  const events: Array<Record<string, unknown> & { type: string }> = [
    {
      type: "message_start",
      message: {
        id: "msg_1", type: "message", role: "assistant", model: "m", content: [],
        stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 },
      },
    },
  ];
  blocks.forEach((b, index) => {
    if (b.type === "text") {
      events.push({ type: "content_block_start", index, content_block: { type: "text", text: "" } });
      events.push({ type: "content_block_delta", index, delta: { type: "text_delta", text: b.text } });
    } else {
      events.push({ type: "content_block_start", index, content_block: b });
    }
    events.push({ type: "content_block_stop", index });
  });
  events.push({
    type: "message_delta",
    delta: { stop_reason: stopReason, stop_sequence: null },
    usage: { output_tokens: 1 },
  });
  events.push({ type: "message_stop" });
  return new Response(events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join(""), {
    headers: { "content-type": "text/event-stream" },
  });
}

/** Run the route against queued Anthropic replies; returns its last SSE event. */
async function runStrategy(t: TestContext, replies: Response[]) {
  const sent: Sent[] = [];
  t.mock.method(globalThis, "fetch", async (_url: unknown, init: RequestInit) => {
    sent.push(JSON.parse(String(init.body)));
    const reply = replies.shift();
    assert.ok(reply, "unexpected extra model call");
    return reply;
  });
  t.mock.method(console, "error", () => {});
  const res = await POST(
    new Request("https://kerf.test/api/strategy", {
      method: "POST",
      headers: { "x-provider": "anthropic", "x-api-key": "sk-ant-" + "a".repeat(30) },
      body: JSON.stringify({ url: "https://example.com", audience: "founders" }),
    })
  );
  assert.equal(res.status, 200);
  const events = (await res.text())
    .split("\n\n")
    .filter(Boolean)
    .map((f: string) => JSON.parse(f.replace(/^data: /, "")));
  return { last: events[events.length - 1], sent };
}

test("strategy: an answer split into cited text blocks is reassembled", async (t) => {
  const at = KERF_JSON.indexOf('"finding":"') + 11;
  const { last } = await runStrategy(t, [
    anthropicStream(
      [
        ...SEARCH,
        { type: "text", text: KERF_JSON.slice(0, at) },
        { type: "text", text: KERF_JSON.slice(at, at + 20) },
        { type: "text", text: KERF_JSON.slice(at + 20) },
      ],
      "end_turn"
    ),
  ]);
  assert.equal(last.type, "kerf", last.message);
  assert.deepEqual(last.kerf, GAMING_KERF);
});

test("strategy: a paused web-search turn is resumed", async (t) => {
  const { last, sent } = await runStrategy(t, [
    anthropicStream(SEARCH.slice(0, 2), "pause_turn"),
    anthropicStream([SEARCH[2], { type: "text", text: KERF_JSON }], "end_turn"),
  ]);
  assert.equal(last.type, "kerf", last.message);
  assert.equal(sent.length, 2);
  assert.deepEqual(sent[1].messages.map((m) => m.role), ["user", "assistant"]);
});

test("strategy: output cut off at the token limit says so", async (t) => {
  const { last } = await runStrategy(t, [
    anthropicStream([...SEARCH, { type: "text", text: KERF_JSON.slice(0, 2000) }], "max_tokens"),
  ]);
  assert.equal(last.type, "error");
  assert.match(last.message, /cut off at the token limit/);
});
