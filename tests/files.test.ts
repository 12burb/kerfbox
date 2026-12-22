import "./helpers/app-modules.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const { llmsFullTxt, llmsTxt, skillZip, starterKitZip } = await import("../lib/files.ts");
const { LIBRARY, PROMPTS, SKILLS } = await import("../lib/library.ts");

/** Unpack with the system's own unzip, which also checks every CRC. */
async function unpack(res: Response) {
  const dir = mkdtempSync(join(tmpdir(), "kerf-zip-"));
  try {
    writeFileSync(join(dir, "a.zip"), new Uint8Array(await res.arrayBuffer()));
    execFileSync("unzip", ["-q", "a.zip", "-d", "out"], { cwd: dir });
    const names = execFileSync("unzip", ["-Z1", "a.zip"], { cwd: dir, encoding: "utf8" }).trim().split("\n");
    return new Map(names.map((n) => [n, readFileSync(join(dir, "out", n), "utf8")]));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("a skill zip holds <name>/SKILL.md, unchanged", async () => {
  for (const s of SKILLS) {
    const files = await unpack(skillZip(s.slug, s.text));
    assert.deepEqual([...files], [[`${s.slug}/SKILL.md`, s.text]]);
  }
});

test("the starter kit holds every prompt and skill", async () => {
  const files = await unpack(starterKitZip());
  assert.equal(files.size, 1 + PROMPTS.length + SKILLS.length);
  assert.match(files.get("kerfbox-starter-kit/README.md") ?? "", /01 Find my starting point/);
});

test("llms.txt names every item and llms-full.txt carries its text", () => {
  const short = llmsTxt();
  const full = llmsFullTxt();
  assert.match(short, /^# kerf\.box\n\n> /);
  for (const i of LIBRARY) {
    assert.ok(short.includes(`/${i.slug}/`), i.slug);
    assert.ok(full.includes(i.text), i.slug);
  }
});
