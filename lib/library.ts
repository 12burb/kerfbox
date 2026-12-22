import { SITE_URL } from "./site";
import { PROMPT_DATA, SKILL_DATA } from "./library-data.generated";

/**
 * The grab-and-go shelf: every prompt and skill kerf.box hands out.
 *
 * The files in prompts/ and skills/ are the source. This module adds what
 * only the site needs (order, plain titles for skills) and the lookups that
 * the pages, /api/library, llms.txt and the MCP endpoint share.
 */

export type StageId = "start" | "look" | "gap" | "say" | "show" | "check";
export type Kind = "prompt" | "skill";

export const STAGES: { id: StageId; title: string; when: string }[] = [
  { id: "start", title: "Get clear", when: "You have something, but you can't explain it or who it's for." },
  { id: "look", title: "Look around", when: "You don't know what you're up against." },
  { id: "gap", title: "Find your gap", when: "You sound like everyone else." },
  { id: "say", title: "Say it", when: "You know what's different and need the words." },
  { id: "show", title: "Show up", when: "You need posts, messages or a launch." },
  { id: "check", title: "Check it", when: "You want a second opinion or the next step." },
];

export type LibraryPrompt = {
  kind: "prompt";
  slug: string;
  title: string;
  summary: string;
  stage: StageId;
  needs: string;
  gives: string;
  /** Slugs of prompts that make sense after this one. */
  next: string[];
  /** The full text to copy. */
  text: string;
};

export type LibrarySkill = {
  kind: "skill";
  slug: string;
  title: string;
  summary: string;
  stage: StageId;
  /** The frontmatter description, which agents use to decide when to load it. */
  description: string;
  /** The whole SKILL.md file. */
  text: string;
};

export type LibraryItem = LibraryPrompt | LibrarySkill;

/** Reading order within the shelf. Tests check that every file is listed once. */
const PROMPT_ORDER = [
  "find-my-starting-point", "describe-what-you-do", "pick-one-audience", "customer-questions",
  "list-your-options", "group-your-options", "read-a-competitor-page", "customer-words",
  "find-your-gap", "why-they-cant-copy", "small-is-the-point", "why-now",
  "one-line-claim", "homepage-top", "proof-list", "bio-and-profile", "easy-to-find", "elevator-answer",
  "seven-day-plan", "write-one-post", "one-idea-five-ways", "first-ten-messages", "launch-post",
  "stress-test", "cut-the-fluff", "look-back-at-the-week", "pick-next-step",
];

const SKILL_META: Record<string, { title: string; summary: string; stage: StageId }> = {
  kerfbox: {
    title: "Use kerf.box",
    summary: "Teaches your agent this whole site: build a plan, fetch any prompt, check a strategy.",
    stage: "start",
  },
  "starting-point": {
    title: "Starting point",
    summary: "Interviews you, then writes one page with who to focus on and three small next steps.",
    stage: "start",
  },
  "customer-interviews": {
    title: "Customer interviews",
    summary: "Writes your questions before the chats, and finds the patterns in your notes after.",
    stage: "start",
  },
  "competitor-map": {
    title: "Competitor map",
    summary: "Lists what people use instead, groups it, and shows what nobody does.",
    stage: "look",
  },
  "gap-finder": {
    title: "Gap finder",
    summary: "Tests four ways you could stand out and keeps the one that holds up.",
    stage: "gap",
  },
  "moat-check": {
    title: "Moat check",
    summary: "Passes or refuses your idea on one question: could a rival copy it and lose nothing?",
    stage: "gap",
  },
  "homepage-message": {
    title: "Homepage message",
    summary: "Reads your first screen as a stranger, then rewrites it so visitors get it.",
    stage: "say",
  },
  "week-of-posts": {
    title: "Week of posts",
    summary: "Plans and writes a week of posts that fits the time you really have.",
    stage: "show",
  },
  "plain-language-edit": {
    title: "Plain language edit",
    summary: "Takes out hype, filler and robot phrasing, and keeps your voice.",
    stage: "check",
  },
  "weekly-review": {
    title: "Weekly review",
    summary: "Looks at what happened and gives you one thing to keep, stop and try.",
    stage: "check",
  },
};

const rank = <T>(order: T[], v: T) => (order.indexOf(v) + 1 || order.length + 1);

export const PROMPTS: LibraryPrompt[] = PROMPT_DATA.map(({ body, stage, ...p }) => ({
  kind: "prompt" as const,
  ...p,
  stage: stage as StageId,
  text: body,
})).sort((a, b) => rank(PROMPT_ORDER, a.slug) - rank(PROMPT_ORDER, b.slug));

const SKILL_ORDER = Object.keys(SKILL_META);

export const SKILLS: LibrarySkill[] = SKILL_DATA.map((s) => ({
  kind: "skill" as const,
  slug: s.slug,
  ...(SKILL_META[s.slug] ?? { title: s.slug, summary: s.description, stage: "start" as const }),
  description: s.description,
  text: s.file,
})).sort((a, b) => rank(SKILL_ORDER, a.slug) - rank(SKILL_ORDER, b.slug));

export const LIBRARY: LibraryItem[] = [...PROMPTS, ...SKILLS];

export const getPrompt = (slug: string) => PROMPTS.find((p) => p.slug === slug);
export const getSkill = (slug: string) => SKILLS.find((s) => s.slug === slug);
/** Slugs are unique across prompts and skills (checked in tests). */
export const getItem = (slug: string): LibraryItem | undefined => getPrompt(slug) ?? getSkill(slug);

export const stageTitle = (id: StageId) => STAGES.find((s) => s.id === id)?.title ?? id;

/** Site paths for an item: its page, and the raw text to fetch or save. */
export const itemPath = (i: LibraryItem) => `/${i.kind}s/${i.slug}`;
export const itemTextPath = (i: LibraryItem) =>
  i.kind === "prompt" ? `/prompts/${i.slug}/prompt.md` : `/skills/${i.slug}/SKILL.md`;

/** What agents get in a list: everything but the full text. */
export function summarize(i: LibraryItem, origin: string = SITE_URL) {
  return {
    kind: i.kind,
    slug: i.slug,
    title: i.title,
    summary: i.summary,
    stage: i.stage,
    ...(i.kind === "prompt" ? { needs: i.needs, gives: i.gives, next: i.next } : { description: i.description }),
    url: origin + itemPath(i),
    text_url: origin + itemTextPath(i),
    ...(i.kind === "skill" ? { zip_url: `${origin}/skills/${i.slug}/skill.zip` } : {}),
  };
}

/** What people call these things when they don't use our titles. */
const ALSO: Record<string, string> = {
  "find-my-starting-point": "start begin beginner stuck lost nowhere first idea plan",
  "describe-what-you-do": "explain pitch description",
  "pick-one-audience": "target market niche persona ideal customer",
  "customer-questions": "interview validate survey research",
  "list-your-options": "competitor competition rival alternatives",
  "group-your-options": "competitor analysis positioning map",
  "find-your-gap": "positioning differentiate different usp unique stand out niche",
  "why-they-cant-copy": "moat defensible copy",
  "one-line-claim": "tagline slogan headline",
  "homepage-top": "landing website hero headline copy",
  "bio-and-profile": "about linkedin instagram",
  "easy-to-find": "seo google search keywords rank meta",
  "elevator-answer": "pitch networking",
  "seven-day-plan": "content calendar social media schedule",
  "write-one-post": "social media caption tweet linkedin",
  "first-ten-messages": "outreach dm email first customers sales cold",
  "launch-post": "announce product hunt release",
  "stress-test": "feedback review critique idea good",
  "cut-the-fluff": "edit rewrite shorten jargon",
  "look-back-at-the-week": "results metrics working",
  "pick-next-step": "overwhelmed stuck prioritise prioritize next",
  "starting-point": "start begin beginner stuck first",
  "homepage-message": "landing website hero headline copy",
  "moat-check": "defensible copy idea good",
  "gap-finder": "positioning differentiate usp unique niche",
  "week-of-posts": "content calendar social media",
};

const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
/** "posts" should find "post". */
const stem = (w: string) => (w.length > 3 ? w.replace(/(?:ies|es|s)$/, "") : w);
/** Words that say nothing about which item is wanted. */
const FILLER = new Set(
  "a an and are be best can do for from give good help how i in is it make me my need know of on or our don t should some that the this to want we what when where which who with write your you prompt prompts skill skills".split(" ")
);

/**
 * Find items by plain words. Every match is scored (title over summary over
 * full text) and any matching word counts, so "help me write a bio" works.
 * An empty query lists everything in shelf order.
 */
export function searchLibrary(opts: { q?: string; stage?: string; kind?: string } = {}): LibraryItem[] {
  const pool = LIBRARY.filter(
    (i) => (!opts.stage || i.stage === opts.stage) && (!opts.kind || i.kind === opts.kind)
  );
  const all = words(opts.q ?? "");
  if (all.length === 0) return pool;
  const useful = all.filter((w) => !FILLER.has(w));
  const query = [...new Set((useful.length ? useful : all).map(stem))];
  const has = (text: string, w: string) => words(text).some((t) => stem(t) === w || (w.length > 3 && t.startsWith(w)));
  return pool
    .map((item) => {
      const about = item.kind === "prompt" ? `${item.summary} ${item.needs} ${item.gives}` : `${item.summary} ${item.description}`;
      const score = query.reduce(
        (sum, w) =>
          sum + (has(`${item.title} ${item.slug} ${ALSO[item.slug] ?? ""}`, w) ? 5 : 0) + (has(about, w) ? 2 : 0) + (has(item.text, w) ? 1 : 0),
        0
      );
      return { item, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.item);
}
