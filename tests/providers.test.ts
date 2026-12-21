import { test } from "node:test";
import assert from "node:assert/strict";
import { validateBaseUrl, resolveByok, chatCompleteJson } from "../lib/providers.ts";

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
