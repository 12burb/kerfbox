import { test } from "node:test";
import assert from "node:assert/strict";
import { extractJsonObject } from "../lib/json-extract.ts";

const JSON_TEXT = '{"claim":"\\"{user}\\" says }","n":{"a":1}}';

test("extractJsonObject finds the object among fences and commentary", () => {
  assert.equal(extractJsonObject("```json\n" + JSON_TEXT + "\n```\nDone!"), JSON_TEXT);
  assert.equal(extractJsonObject("no json here"), null);
  assert.equal(extractJsonObject('{"cut": "off'), null);
});

test("extractJsonObject is not thrown off by quotes or braces in the preamble", () => {
  for (const preamble of [
    'A 6" pipe brand: ',
    "Kerf for {brand}: ",
    "A stray } here: ",
    '<think>shape is {"claim": ...}</think>\n',
  ]) {
    assert.equal(extractJsonObject(preamble + JSON_TEXT), JSON_TEXT, preamble);
  }
});
