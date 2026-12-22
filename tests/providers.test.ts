import { test } from "node:test";
import assert from "node:assert/strict";
import { PROVIDER_LIST, validateBaseUrl, resolveByok, chatCompleteJson } from "../lib/providers.ts";

test("validateBaseUrl accepts public https and loopback http", () => {
  assert.deepEqual(validateBaseUrl("https://api.example.com/v1/chat/completions"), {
    ok: true,
    baseUrl: "https://api.example.com/v1",
  });
  assert.equal(validateBaseUrl("http://localhost:11434/v1").ok, true);
  assert.equal(validateBaseUrl("http://127.0.0.1:1234/v1").ok, true);
});

test("validateBaseUrl rejects private, metadata and mapped addresses", () => {
  for (const url of [
    "https://10.0.0.5/v1",
    "https://192.168.1.1/v1",
    "https://172.20.0.1/v1",
    "https://169.254.169.254/latest",
    "https://2852039166/", // decimal form of 169.254.169.254
    "https://100.64.0.1/v1",
    "https://0.0.0.0/v1",
    "https://[::]/v1",
    "https://[::ffff:169.254.169.254]/v1",
    "https://[::ffff:10.0.0.1]/v1",
    "https://[fd00:ec2::254]/v1",
    "https://[fe80::1]/v1",
  ]) {
    const r = validateBaseUrl(url);
    assert.equal(r.ok, false, url);
  }
});

test("validateBaseUrl rejects bad schemes, plain http and credentials", () => {
  for (const url of ["javascript:alert(1)", "file:///etc/passwd", "http://api.example.com/v1", "https://u:p@api.example.com/v1"]) {
    assert.equal(validateBaseUrl(url).ok, false, url);
  }
});

function req(headers: Record<string, string>) {
  return new Request("https://kerf.test/api/strategy", { method: "POST", headers });
}

test("resolveByok: no headers means no BYOK", () => {
  assert.deepEqual(resolveByok(req({})), { ok: true, byok: null });
});

test("resolveByok: bare X-Api-Key is rejected", () => {
  assert.equal(resolveByok(req({ "x-api-key": "sk-abcdefgh" })).ok, false);
});

test("resolveByok: custom provider with a private base URL is rejected", () => {
  const r = resolveByok(req({ "x-provider": "custom", "x-base-url": "https://169.254.169.254/", "x-model": "m" }));
  assert.equal(r.ok, false);
});

test("resolveByok: openai preset resolves with defaults", () => {
  const r = resolveByok(req({ "x-provider": "openai", "x-api-key": "sk-test-1234567890" }));
  assert.ok(r.ok && r.byok?.kind === "openai-compatible");
  if (r.ok && r.byok?.kind === "openai-compatible") {
    assert.equal(r.byok.baseUrl, "https://api.openai.com/v1");
  }
});

test("chatCompleteJson does not follow redirects", async (t) => {
  const calls: RequestInit[] = [];
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    calls.push(init);
    return new Response(null, { status: 307, headers: { location: "http://169.254.169.254/" } });
  });
  await assert.rejects(
    chatCompleteJson({
      baseUrl: "https://api.example.com/v1",
      apiKey: "sk-secret-value",
      model: "m",
      system: "s",
      user: "u",
      maxTokens: 10,
    }),
    /Provider error \(HTTP 307\): endpoint redirected/
  );
  assert.equal(calls.length, 1);
  assert.equal(calls[0].redirect, "manual");
});

test("chatCompleteJson redacts an echoed key from provider errors", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    new Response(JSON.stringify({ error: { message: "bad key sk-secret-value" } }), { status: 401 })
  );
  await assert.rejects(
    chatCompleteJson({
      baseUrl: "https://api.example.com/v1",
      apiKey: "sk-secret-value",
      model: "m",
      system: "s",
      user: "u",
      maxTokens: 10,
    }),
    (err: Error) => err.message.includes("[REDACTED]") && !err.message.includes("sk-secret-value")
  );
});

test("chatCompleteJson redacts a key that straddles the truncation point", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    new Response(JSON.stringify({ error: { message: "x".repeat(190) + " sk-secret-value" } }), { status: 401 })
  );
  await assert.rejects(
    chatCompleteJson({ baseUrl: "https://api.example.com/v1", apiKey: "sk-secret-value", model: "m", system: "s", user: "u", maxTokens: 10 }),
    (err: Error) => !err.message.includes("sk-sec")
  );
});

test("chatCompleteJson adapts the output-token parameter to the endpoint", async (t) => {
  const CALL = { baseUrl: "https://api.example.com/v1", apiKey: null, model: "m", system: "s", user: "u", maxTokens: 16000 };
  const ok = () => Response.json({ choices: [{ message: { content: "{}" } }] });
  const bad = (message: string) => Response.json({ error: { message } }, { status: 400 });
  type Body = { max_tokens?: number; max_completion_tokens?: number };
  const endpoints: Array<[string, (b: Body) => Response, Body]> = [
    // Qwen (Model Studio) rejects values above the model's limit.
    ["range error", (b) => ((b.max_tokens ?? b.max_completion_tokens ?? 0) > 8192 ? bad("<400> InternalError.Algo.InvalidParameter: Range of max_tokens should be [1, 8192]") : ok()), { max_tokens: 8192 }],
    // Newer OpenAI models only know the new name.
    ["renamed", (b) => (b.max_tokens ? bad("Unsupported parameter: 'max_tokens' is not supported with this model. Use 'max_completion_tokens' instead.") : ok()), { max_completion_tokens: 16000 }],
    ["renamed and limited", (b) => (b.max_tokens ? bad("Use 'max_completion_tokens' instead of max_tokens.") : (b.max_completion_tokens ?? 0) > 4096 ? bad("max_completion_tokens is too large: 16000. This model supports at most 4096 completion tokens, whereas you provided 16000.") : ok()), { max_completion_tokens: 4096 }],
  ];
  for (const [name, endpoint, expected] of endpoints) {
    let last: Body = {};
    t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
      const { max_tokens, max_completion_tokens } = JSON.parse(String(init.body)) as Body;
      last = max_tokens ? { max_tokens } : { max_completion_tokens };
      return endpoint(last);
    });
    assert.equal(await chatCompleteJson(CALL), "{}", name);
    assert.deepEqual(last, expected, name);
  }
});

test("chatCompleteJson gives up when the endpoint keeps rejecting the token limit", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ error: { message: "max_tokens too large, limit 8192" } }, { status: 400 })
  );
  await assert.rejects(
    chatCompleteJson({ baseUrl: "https://api.example.com/v1", apiKey: null, model: "m", system: "s", user: "u", maxTokens: 16000 }),
    /Provider error \(HTTP 400\): max_tokens too large/
  );
  assert.ok(fetchMock.mock.callCount() <= 4);
});

test("chatCompleteJson stops reading an oversized response", async (t) => {
  let sentMb = 0;
  let cancelled = false;
  t.mock.method(globalThis, "fetch", async () =>
    new Response(
      new ReadableStream({
        pull(c) {
          if (sentMb++ < 50) c.enqueue(new Uint8Array(1_000_000).fill(32));
          else c.close();
        },
        cancel() {
          cancelled = true;
        },
      })
    )
  );
  await assert.rejects(
    chatCompleteJson({ baseUrl: "https://api.example.com/v1", apiKey: null, model: "m", system: "s", user: "u", maxTokens: 10 }),
    /Provider error: endpoint sent too large a response/
  );
  assert.ok(cancelled && sentMb < 10, `read ${sentMb} MB`);
});

test("provider presets don't default to models their provider has shut down", () => {
  // From each provider's own deprecation page, checked 2026-12-21.
  const gone = ["kimi-latest", "deepseek-chat", "llama-3.3-70b-versatile"];
  for (const p of PROVIDER_LIST) assert.ok(!gone.includes(p.defaultModel ?? ""), p.id);
});

test("a preset's reasoning effort goes only with its own default model", async (t) => {
  const resolve = (extra: Record<string, string>) => {
    const r = resolveByok(req({ "x-provider": "deepseek", "x-api-key": "sk-test-1234567890", ...extra }));
    assert.ok(r.ok && r.byok?.kind === "openai-compatible");
    return r.byok;
  };
  assert.equal(resolve({}).reasoningEffort, "none");
  assert.equal(resolve({ "x-model": "deepseek-v4-pro" }).reasoningEffort, null);
  assert.equal(resolve({ "x-base-url": "https://proxy.example.com/v1" }).reasoningEffort, null);

  const bodies: Array<Record<string, unknown>> = [];
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    bodies.push(JSON.parse(String(init.body)));
    return Response.json({ choices: [{ message: { content: "{}" } }] });
  });
  const call = { baseUrl: "https://api.example.com/v1", apiKey: null, model: "m", system: "s", user: "u", maxTokens: 10 };
  await chatCompleteJson({ ...call, reasoningEffort: "none" });
  await chatCompleteJson({ ...call, reasoningEffort: null });
  assert.equal(bodies[0].reasoning_effort, "none");
  assert.ok(!("reasoning_effort" in bodies[1]));
});

test("chatCompleteJson says when the output was cut off", async (t) => {
  for (const content of ["", '{"half":']) {
    t.mock.method(globalThis, "fetch", async () =>
      Response.json({ choices: [{ finish_reason: "length", message: { content } }] })
    );
    await assert.rejects(
      chatCompleteJson({ baseUrl: "https://api.example.com/v1", apiKey: null, model: "m", system: "s", user: "u", maxTokens: 10 }),
      /Provider error: the model hit its output-token limit/
    );
  }
});
