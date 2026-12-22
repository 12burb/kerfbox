import "./helpers/app-modules.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";

const { buildGuidedKerf, checkAnswers, buildTemplateCopy, EXAMPLE_ANSWERS, GUIDED_QUESTIONS } = await import("../lib/guided.ts");
const { getPrompt } = await import("../lib/library.ts");
const { KerfSchema } = await import("../lib/schema.ts");
const { checkMoat } = await import("../lib/moat.ts");

type Result = ReturnType<typeof buildGuidedKerf>;
function pass(input: unknown) {
  const r: Result = buildGuidedKerf(input);
  assert.ok(r.ok, r.ok ? "" : JSON.stringify(r.problems));
  return r.kerf;
}
function fail(input: unknown) {
  const r: Result = buildGuidedKerf(input);
  assert.ok(!r.ok, "expected a refusal");
  return r;
}
const fields = (r: { problems: { field: string }[] }) => r.problems.map((p) => p.field);

test("the example answers make a valid plan that passes the moat rule", () => {
  const kerf = pass(EXAMPLE_ANSWERS);
  assert.equal(KerfSchema.safeParse(kerf).success, true);
  assert.equal(checkMoat(kerf), null);
  assert.equal(kerf.wedge.claim, "Tallybird shows one number that is safe to spend today.");
  assert.deepEqual([...new Set(kerf.calendar.map((e) => e.platform))], ["LinkedIn", "Email"]);
  assert.match(kerf.wedge.moat, /^Penny Planner would find this hard to copy because its whole product/);
});

test("repeated sentence starts, capitals and full stops don't break the sentences", () => {
  const kerf = pass({
    ...EXAMPLE_ANSWERS,
    what: "Tallybird is a budgeting app.",
    audience: "It's for freelancers whose pay changes every month.",
    problem: "They struggle to know what they can safely spend",
    rivals_pattern: "Most of them Sort last month's spending into categories.",
    difference: "Unlike them, Tallybird Shows one number that is safe to spend today!",
    hardest_because: "Because Its" + EXAMPLE_ANSWERS.hardest_because.slice(3) + ".",
    why_now: "",
    heard: "",
  });
  const plain = pass({ ...EXAMPLE_ANSWERS, why_now: "", heard: "" });
  assert.deepEqual(kerf, plain);
});

test("answers typed on a phone, with a capital on every one, still read as sentences", () => {
  const kerf = pass({
    name: "Rosa's Bakery", what: "A bakery with six tables", audience: "Parents doing the school run",
    problem: "Find breakfast that isn't sugar before 8 AM", rivals: "Starbucks\nThe gas station\nSkipping breakfast",
    rivals_pattern: "Open early but only sell sweet things", difference: "Bakes savory rolls you can hold in one hand",
    proof: "We open at 6:30\nEvery roll has an egg in it", hardest_rival: "Starbucks",
    hardest_because: "Their food arrives frozen and is the same in every store, so baking on site would need new ovens",
    platforms: ["Instagram", "In person"],
  });
  assert.equal(kerf.wedge.claim, "Rosa's Bakery bakes savory rolls you can hold in one hand.");
  assert.equal(kerf.concepts[0].hook, "Parents doing the school run struggle to find breakfast that isn't sugar before 8 AM.");
  assert.match(kerf.kerf.cut, /^Most options open early but only sell sweet things\. For parents doing the school run, Rosa/);
  assert.match(kerf.wedge.moat, /because their food arrives frozen/);
});

test("lists can be text with a line or a comma per item, as a form or an agent might send", () => {
  const { cluster_map } = pass({ ...EXAMPLE_ANSWERS, rivals: "- Penny Planner\n2. Ledgerly\n\npenny planner\na spreadsheet" });
  assert.deepEqual(cluster_map[0].examples, ["Penny Planner", "Ledgerly", "a spreadsheet"]);
  assert.equal(pass({ ...EXAMPLE_ANSWERS, platforms: "linkedin, email" }).calendar[1].platform, "Email");
});

test("missing answers are listed by field, and nothing is made up for them", () => {
  for (const bad of [null, [], "x", {}]) {
    const r = fail(bad);
    assert.equal(r.refused, false);
    assert.deepEqual(fields(r), GUIDED_QUESTIONS.filter((q) => q.required).map((q) => q.field));
  }
  const r = fail({ ...EXAMPLE_ANSWERS, proof: ["One fact"], platforms: [] });
  assert.deepEqual(fields(r), ["proof", "platforms"]);
});

test("the named rival has to come from the person's own list", () => {
  assert.deepEqual(fields(fail({ ...EXAMPLE_ANSWERS, hardest_rival: "Someone Else" })), ["hardest_rival"]);
  pass({ ...EXAMPLE_ANSWERS, hardest_rival: "penny planner" });
});

test("a difference anyone could claim is refused", () => {
  for (const difference of ["is better", "is cheaper", "has great customer service", "offers high quality products", "is easier to use"]) {
    const r = fail({ ...EXAMPLE_ANSWERS, difference });
    assert.equal(r.refused, true, difference);
    assert.ok(fields(r).includes("difference"), difference);
  }
  for (const difference of [
    "gives you one price for the whole year, with nothing added later",
    "is open until midnight for people who work late",
    "is better for night-shift nurses because every class starts after 9 PM",
    "works without an account",
  ]) {
    pass({ ...EXAMPLE_ANSWERS, difference });
  }
});

test("a reason that costs the rival nothing is refused", () => {
  for (const hardest_because of [
    "we care more",
    "we just do it a lot better than they do and we always have",
    "we were first to market and nobody else has thought of it yet",
    "our team is passionate about budgets and works harder every day",
    "they don't have an app that shows one number that is safe to spend today",
  ]) {
    const r = fail({ ...EXAMPLE_ANSWERS, hardest_because });
    assert.equal(r.refused, true, hardest_because);
    assert.deepEqual(fields(r), ["hardest_because"], hardest_because);
  }
});

test("the longest allowed answers still fit the schema", () => {
  const long = (n: number) => "word ".repeat(n).slice(0, n - 1) + "x";
  const input: Record<string, unknown> = { ...EXAMPLE_ANSWERS };
  for (const q of GUIDED_QUESTIONS) {
    if (q.type === "text") input[q.field] = long(q.max);
  }
  input.rivals = Array.from({ length: 8 }, (_, i) => `${i}${long(79)}`);
  input.hardest_rival = (input.rivals as string[])[0];
  input.proof = Array.from({ length: 5 }, (_, i) => `${i}${long(299)}`);
  const parsed = KerfSchema.safeParse(pass(input));
  assert.equal(parsed.success, true, JSON.stringify(parsed.error?.issues));
});

test("every problem that suggests a prompt points at a real one", () => {
  const all = [
    fail({}),
    fail({ ...EXAMPLE_ANSWERS, difference: "is better" }),
    fail({ ...EXAMPLE_ANSWERS, hardest_because: "we care more" }),
  ].flatMap((r) => r.problems);
  for (const p of all) if (p.prompt) assert.ok(getPrompt(p.prompt), p.prompt);
  assert.ok(all.some((p) => p.prompt));
});

test("template posts use the plan's own words and fit X", () => {
  const kerf = pass({ ...EXAMPLE_ANSWERS, platforms: ["X"] });
  for (const entry of kerf.calendar) {
    const copy = buildTemplateCopy(kerf, entry);
    assert.ok(copy.hook && copy.cta && copy.visual_direction, entry.day);
    const full = [copy.hook, copy.caption, copy.cta].filter(Boolean).join("\n\n");
    assert.ok(full.length <= 280, `${entry.day}: ${full.length}`);
  }
  assert.notDeepEqual(buildTemplateCopy(kerf, kerf.calendar[0]), buildTemplateCopy(kerf, kerf.calendar[1]));
});

test("one screen of the form can be checked before the rest is filled in", () => {
  assert.deepEqual(checkAnswers({ name: "Tallybird", what: "an app" }, ["name", "what"]).problems, []);
  assert.deepEqual(fields(checkAnswers({ name: "Tallybird" }, ["name", "what"])), ["what"]);
  const r = checkAnswers({ difference: "is better", proof: "a\nb" }, ["difference", "proof"]);
  assert.deepEqual([r.refused, fields(r)], [true, ["difference"]]);
});
