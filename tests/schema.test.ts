import { test } from "node:test";
import assert from "node:assert/strict";
import { StrategyRequestSchema, describeStrategyRequestError } from "../lib/schema.ts";

const audience = "Indie SaaS founders";

test("strategy request accepts an http(s) url", () => {
  assert.equal(StrategyRequestSchema.safeParse({ url: "https://linear.app", audience }).success, true);
});

test("strategy request rejects non-http schemes", () => {
  for (const url of ["javascript:alert(1)", "data:text/html,hi", "file:///etc/passwd", "ftp://x.com"]) {
    assert.equal(StrategyRequestSchema.safeParse({ url, audience }).success, false, url);
  }
});

test("error message names the scheme problem instead of 'required'", () => {
  assert.equal(
    describeStrategyRequestError({ url: "javascript:alert(1)", audience }),
    "url must be a valid http(s) URL (max 2000 chars)."
  );
  assert.equal(
    describeStrategyRequestError({ url: "not a url", audience }),
    "url must be a valid http(s) URL (max 2000 chars)."
  );
});

test("error message for missing fields is unchanged", () => {
  assert.equal(describeStrategyRequestError(null), "url and audience are required.");
  assert.equal(describeStrategyRequestError({ url: "https://x.com" }), "url and audience are required.");
  assert.equal(describeStrategyRequestError({ audience }), "url and audience are required.");
});

test("error message for an over-long audience", () => {
  assert.equal(
    describeStrategyRequestError({ url: "https://x.com", audience: "a".repeat(501) }),
    "audience must be 1-500 characters."
  );
});
