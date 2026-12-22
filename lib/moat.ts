import type { Kerf } from "./schema";

/**
 * The brand POV expressed in code.
 *
 * A Kerf is only valid if its wedge.moat names at least one competitor
 * from cluster_map and gives a non-trivial structural reason. If the
 * moat is empty, generic, or doesn't reference a real competitor, we
 * refuse to ship — better an in-stream `error` event than undefendable
 * strategy. (The HTTP response is already 200 by the time we validate
 * because the SSE stream opened on the first byte; clients branch on
 * the SSE event `type`, not the status code.) The user sees exactly
 * why so they can re-run or pick a sharper input.
 *
 * Returns null on pass, or a refusal message on fail.
 */
export function checkMoat(kerf: Kerf): string | null {
  const moat = kerf.wedge.moat.trim();
  if (moat.length < 80) {
    return "Kerf rejected: moat is too thin (under 80 chars). A defensible moat needs a structural reason — re-run with a sharper input.";
  }

  // Boundary-anchored competitor match. `.includes()` was a false-positive
  // farm: a competitor named "AI" matched any moat containing "main",
  // "claim", or "fail." The rules below keep that fix while not silently
  // refusing legitimate mentions:
  //   • lookaround boundaries instead of \b — \b breaks on names that end
  //     in punctuation ("Yahoo!") and never matches CJK names at all
  //   • optional plural suffix — "Stripes" should still count as naming
  //     Stripe (possessive 's already sits past a boundary)
  //   • names with no ASCII word chars (CJK brands) fall back to substring
  //   • 2-char floor instead of 3 — boundaries already prevent the "AI in
  //     'maintain'" class of false positive, and an all-short list (EA, 2K)
  //     must not empty the pool
  const competitors = kerf.cluster_map
    .flatMap((c) => c.examples)
    .map((e) => e.trim().toLowerCase().replace(/[^\p{L}\p{N}]+$/u, ""))
    .filter((e) => e.length >= 2);
  const moatLower = moat.toLowerCase();
  const referencesCompetitor = competitors.some((name) => {
    if (!/\w/.test(name)) return moatLower.includes(name);
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?<!\\w)${escaped}(?:e?s)?(?!\\w)`, "i").test(moatLower);
  });
  // Fail open when the cluster map gave us nothing matchable (names that
  // collapse to <2 chars after trimming). Refusing on OUR matcher's blind
  // spot would reject every kerf for that input — the refusal rule is
  // about undefendable strategy, not tokenizer limitations.
  if (competitors.length > 0 && !referencesCompetitor) {
    return "Kerf rejected: moat does not name a specific competitor from the cluster map. A moat is structural, not aspirational — re-run.";
  }

  // Reject the most common slop phrases that signal undifferentiated
  // moats. Cheap heuristic, but kills the worst output.
  const slopPhrases = [
    "we'll execute better",
    "we will execute better",
    "better execution",
    "do it better",
    "with more passion",
  ];
  if (slopPhrases.some((p) => moatLower.includes(p))) {
    return "Kerf rejected: moat reduces to 'we'll do it better,' which is not a moat. Re-run.";
  }

  return null;
}
