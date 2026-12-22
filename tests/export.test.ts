import "./helpers/app-modules.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { GAMING_KERF } from "../lib/demos.ts";

const { kerfToJson, kerfToMarkdown, parseKerfJson } = await import("../lib/export.ts");

test("parseKerfJson imports an exported envelope", () => {
  const meta = { url: "https://example.com", audience: "founders" };
  assert.deepEqual(parseKerfJson(kerfToJson(GAMING_KERF, meta)), { ...meta, kerf: GAMING_KERF });
});

test("a demo kerf says so in every export, and survives a round trip", () => {
  const meta = { url: "", audience: "", demo: true };
  assert.deepEqual(parseKerfJson(kerfToJson(GAMING_KERF, meta)), { ...meta, kerf: GAMING_KERF });
  assert.match(kerfToMarkdown(GAMING_KERF, { demo: true }), /Demo data about a made-up gaming studio/);
  assert.doesNotMatch(kerfToMarkdown(GAMING_KERF, { url: "https://example.com" }), /demo data/i);
});

test("parseKerfJson imports a bare kerf, as cut_kerf returns it", () => {
  assert.deepEqual(parseKerfJson(JSON.stringify(GAMING_KERF))?.kerf, GAMING_KERF);
});

test("parseKerfJson rejects anything else", () => {
  for (const text of ["", "null", "[]", "{}", '{"kerf":{}}', JSON.stringify({ ...GAMING_KERF, calendar: [] })]) {
    assert.equal(parseKerfJson(text), null, text.slice(0, 40));
  }
});

test("kerfToMarkdown keeps calendar rows at five cells", () => {
  const kerf = structuredClone(GAMING_KERF);
  kerf.calendar[0].platform = "X | LinkedIn";
  kerf.calendar[0].post_idea = "two\nlines | one cell";
  const row = kerfToMarkdown(kerf).split("\n").find((l: string) => l.startsWith("| Mon"));
  assert.equal(row?.split(/(?<!\\)\|/).length, 7, row); // 5 cells + the outer edges
});

test("a guided plan says it wasn't researched, and survives a round trip", () => {
  const meta = { url: "", audience: "freelancers", guided: true };
  assert.deepEqual(parseKerfJson(kerfToJson(GAMING_KERF, meta)), { ...meta, kerf: GAMING_KERF });
  assert.match(kerfToMarkdown(GAMING_KERF, { guided: true }), /Nothing here was researched/);
  assert.doesNotMatch(kerfToMarkdown(GAMING_KERF, {}), /Nothing here was researched/);
});
