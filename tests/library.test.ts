import "./helpers/app-modules.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderLibrary } from "../scripts/sync-library.mjs";

const { LIBRARY, PROMPTS, SKILLS, STAGES, getPrompt, searchLibrary, summarize } = await import("../lib/library.ts");

test("the generated library matches the files in prompts/ and skills/", () => {
  const file = readFileSync(new URL("../lib/library-data.generated.ts", import.meta.url), "utf8");
  assert.equal(file, renderLibrary(), "run `pnpm library:sync`");
});

test("slugs are unique, stages exist and every stage has prompts", () => {
  assert.equal(new Set(LIBRARY.map((i) => i.slug)).size, LIBRARY.length);
  const ids = STAGES.map((s) => s.id);
  for (const i of LIBRARY) assert.ok(ids.includes(i.stage), `${i.slug}: ${i.stage}`);
  for (const id of ids) assert.ok(PROMPTS.some((p) => p.stage === id), id);
});

test("prompts lead somewhere, and say not to make things up", () => {
  for (const p of PROMPTS) {
    for (const n of p.next) assert.ok(getPrompt(n), `${p.slug} -> ${n}`);
    assert.ok(!p.next.includes(p.slug), p.slug);
    assert.ok(p.text.length > 400 && p.text.length < 2600, `${p.slug}: ${p.text.length}`);
  }
});

test("skills follow the Agent Skills format", () => {
  for (const s of SKILLS) {
    assert.match(s.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(s.slug.length <= 64 && s.description.length <= 1024, s.slug);
    assert.doesNotMatch(s.description, /[<>]|: /, `${s.slug}: would break YAML or uploads`);
    assert.ok(s.text.startsWith(`---\nname: ${s.slug}\n`), s.slug);
    assert.ok(s.text.split("\n").length < 500);
    assert.notEqual(s.title, s.slug, `${s.slug}: add it to SKILL_META`);
  }
});

test("search finds the right thing from everyday words", () => {
  const first = (q: string) => searchLibrary({ q })[0]?.slug;
  assert.equal(first("help me write a bio"), "bio-and-profile");
  assert.equal(first("launch"), "launch-post");
  assert.equal(first("SEO"), "easy-to-find");
  assert.deepEqual(
    searchLibrary({ q: "I don't know where to start" }).slice(0, 2).map((i) => i.slug).sort(),
    ["find-my-starting-point", "starting-point"]
  );
  assert.ok(searchLibrary({ q: "competitors" }).length > 3);
  assert.equal(searchLibrary({ q: "zzzz" }).length, 0);
  assert.deepEqual(searchLibrary({ kind: "skill" }), SKILLS);
  assert.ok(searchLibrary({ stage: "gap" }).every((i) => i.stage === "gap"));
});

test("summaries link to the page and the raw text", () => {
  const s = summarize(getPrompt("find-your-gap")!, "https://kerf.test");
  assert.equal(s.url, "https://kerf.test/prompts/find-your-gap");
  assert.equal(s.text_url, "https://kerf.test/prompts/find-your-gap/prompt.md");
});
