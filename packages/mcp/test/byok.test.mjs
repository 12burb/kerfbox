// Runs the built server against a fake backend and checks which key it sends.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const SERVER = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const ANTHROPIC_KEY = "sk-ant-not-a-real-key-0123456789";

const CUT = { name: "cut_kerf", arguments: { url: "https://example.com", audience: "a" } };

/** Call a tool with the given env; returns the headers the backend got. */
async function headersSentWith(env, call = CUT) {
  const backend = createServer((req, res) => {
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.end('data: {"type":"kerf","kerf":{"ok":true}}\n\n');
  }).listen(0, "127.0.0.1");
  await once(backend, "listening");
  const request = once(backend, "request");
  const child = spawn(process.execPath, [SERVER], {
    env: { PATH: process.env.PATH, KERFBOX_BASE_URL: `http://127.0.0.1:${backend.address().port}`, ...env },
    stdio: ["pipe", "ignore", "ignore"],
  });
  const send = (msg) => child.stdin.write(JSON.stringify({ jsonrpc: "2.0", ...msg }) + "\n");
  try {
    send({ id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "0" } } });
    send({ method: "notifications/initialized" });
    send({ id: 2, method: "tools/call", params: call });
    const [req] = await request;
    return req.headers;
  } finally {
    child.kill();
    backend.closeAllConnections();
    backend.close();
  }
}

test("Anthropic keys are never sent for another provider", { timeout: 20_000 }, async () => {
  const custom = { KERFBOX_BYOK_PROVIDER: "custom", KERFBOX_BYOK_BASE_URL: "https://example.com/v1", KERFBOX_BYOK_MODEL: "m" };
  for (const env of [
    { ...custom, ANTHROPIC_API_KEY: ANTHROPIC_KEY },
    { ...custom, KERFBOX_BYOK_ANTHROPIC_KEY: ANTHROPIC_KEY },
    { KERFBOX_BYOK_PROVIDER: "openai", ANTHROPIC_API_KEY: ANTHROPIC_KEY },
  ]) {
    const headers = await headersSentWith(env);
    assert.ok(!JSON.stringify(headers).includes(ANTHROPIC_KEY), JSON.stringify(env));
  }
});

test("legacy Anthropic key names still work for Anthropic", { timeout: 20_000 }, async () => {
  for (const name of ["ANTHROPIC_API_KEY", "KERFBOX_BYOK_ANTHROPIC_KEY"]) {
    const headers = await headersSentWith({ [name]: ANTHROPIC_KEY });
    assert.equal(headers["x-provider"], "anthropic");
    assert.equal(headers["x-api-key"], ANTHROPIC_KEY);
  }
});

test("the keyless tools go to the hosted server, without the key", { timeout: 20_000 }, async () => {
  const headers = await headersSentWith({ KERFBOX_BYOK_API_KEY: ANTHROPIC_KEY }, { name: "search_library", arguments: { query: "bio" } });
  assert.ok(!JSON.stringify(headers).includes(ANTHROPIC_KEY));
});
