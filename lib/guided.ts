import { checkMoat } from "./moat";
import type { CalendarEntry, Copy, Kerf } from "./schema";

/**
 * Guided mode: a strategy built from a person's own answers, with no AI.
 *
 * Every question finishes a sentence ("Unlike them, Tallybird ..."), so the
 * answers can be joined into plain English without a model guessing at
 * grammar. The result is an ordinary Kerf: it renders, saves and exports
 * like an AI one, and it has to pass the same moat rule.
 *
 * Nothing here is research. Everything the result says is either the
 * person's words or fixed advice, and GUIDED_NOTICE says so wherever the
 * result is shown or exported.
 */

export const GUIDED_NOTICE =
  "Built from your own answers and a template. Nothing here was researched, so check it with real customers.";

export const GUIDED_PLATFORMS = [
  "X", "LinkedIn", "Instagram", "TikTok", "YouTube", "Facebook", "Reddit", "Email", "In person",
] as const;

export type GuidedAnswers = {
  name: string;
  what: string;
  audience: string;
  problem: string;
  rivals: string[];
  rivals_pattern: string;
  difference: string;
  proof: string[];
  hardest_rival: string;
  hardest_because: string;
  platforms: string[];
  why_now: string;
  heard: string;
};

export type GuidedField = keyof GuidedAnswers;

export type GuidedQuestion = {
  field: GuidedField;
  type: "text" | "list" | "choice";
  /** The question, as a person would ask it. */
  question: string;
  /** The start of the sentence the answer finishes. {name} and {rival} are filled in. */
  starts?: string;
  hint: string;
  example: string | string[];
  required: boolean;
  max: number;
  /** For lists. */
  min_items?: number;
  max_items?: number;
  options?: readonly string[];
};

/** One made-up business, used for every example so they read as one story. */
export const EXAMPLE_ANSWERS: GuidedAnswers = {
  name: "Tallybird",
  what: "a budgeting app",
  audience: "freelancers whose pay changes every month",
  problem: "know what they can safely spend",
  rivals: ["Penny Planner", "Ledgerly", "a spreadsheet"],
  rivals_pattern: "sort last month's spending into categories",
  difference: "shows one number that is safe to spend today",
  proof: [
    "The number updates each time an invoice is paid",
    "The founder freelanced for six years and built it for their own use first",
  ],
  hardest_rival: "Penny Planner",
  hardest_because:
    "its whole product is built around monthly categories, so dropping them would mean starting again and confusing the people who pay for it now",
  platforms: ["LinkedIn", "Email"],
  why_now: "more people are leaving salaried jobs for project work, and their pay stops being the same each month",
  heard: "\"I have money in the bank and I still don't know if I can buy the laptop.\"",
};

export const GUIDED_QUESTIONS: GuidedQuestion[] = [
  {
    field: "name", type: "text", required: true, max: 60,
    question: "What's it called?",
    hint: "Your business, product or project. Use your own name if it doesn't have one.",
    example: EXAMPLE_ANSWERS.name,
  },
  {
    field: "what", type: "text", required: true, max: 140,
    question: "What is it?",
    starts: "{name} is",
    hint: "Say it the way a friend would. A few plain words are enough.",
    example: EXAMPLE_ANSWERS.what,
  },
  {
    field: "audience", type: "text", required: true, max: 100,
    question: "Who is it for first?",
    starts: "It's for",
    hint: "Pick one group of people, even if others could use it. Name what they do, not just their age.",
    example: EXAMPLE_ANSWERS.audience,
  },
  {
    field: "problem", type: "text", required: true, max: 160,
    question: "What do they struggle with today?",
    starts: "They struggle to",
    hint: "Use the words they'd use when they complain about it.",
    example: EXAMPLE_ANSWERS.problem,
  },
  {
    field: "rivals", type: "list", required: true, max: 80, min_items: 2, max_items: 8,
    question: "What do people use instead?",
    hint: "Two to eight, one per line. A spreadsheet, a friend or doing nothing all count.",
    example: EXAMPLE_ANSWERS.rivals,
  },
  {
    field: "rivals_pattern", type: "text", required: true, max: 160,
    question: "What do most of them do the same?",
    starts: "Most options",
    hint: "Look for a habit they share, like how they charge, who they talk to or what they start with.",
    example: EXAMPLE_ANSWERS.rivals_pattern,
  },
  {
    field: "difference", type: "text", required: true, max: 150,
    question: "What do you do that they don't?",
    starts: "Unlike them, {name}",
    hint: "Something a customer could see. \"Better\" and \"cheaper\" don't count, because everyone says them.",
    example: EXAMPLE_ANSWERS.difference,
  },
  {
    field: "proof", type: "list", required: true, max: 300, min_items: 2, max_items: 5,
    question: "What can you show that proves it?",
    hint: "Two to five facts that are true today. A demo, a price, your experience or a real customer.",
    example: EXAMPLE_ANSWERS.proof,
  },
  {
    field: "hardest_rival", type: "choice", required: true, max: 80,
    question: "Which of them would find it hardest to copy you?",
    hint: "Pick one from your list.",
    example: EXAMPLE_ANSWERS.hardest_rival,
  },
  {
    field: "hardest_because", type: "text", required: true, max: 600,
    question: "Why would it be hard for them?",
    starts: "{rival} would find this hard to copy because",
    hint: "Say what they'd lose: money, a promise they've made, customers they'd annoy, or a product they'd have to rebuild.",
    example: EXAMPLE_ANSWERS.hardest_because,
  },
  {
    field: "platforms", type: "list", required: true, max: 40, min_items: 1, max_items: 4,
    question: "Where are these people already?",
    hint: "One or two is plenty. Pick places you'd use anyway.",
    example: EXAMPLE_ANSWERS.platforms,
    options: GUIDED_PLATFORMS,
  },
  {
    field: "why_now", type: "text", required: false, max: 300,
    question: "Has anything changed lately that makes this matter more?",
    starts: "It matters now because",
    hint: "Skip it if nothing comes to mind.",
    example: EXAMPLE_ANSWERS.why_now,
  },
  {
    field: "heard", type: "text", required: false, max: 500,
    question: "What's one thing a real person has told you about this problem?",
    hint: "Their words, not yours. Leave out names.",
    example: EXAMPLE_ANSWERS.heard,
  },
];

export type GuidedProblem = {
  field: GuidedField;
  message: string;
  /** A library prompt that helps with this exact problem. */
  prompt?: string;
};

export type GuidedResult =
  | { ok: true; kerf: Kerf; answers: GuidedAnswers }
  /** `refused`: every question was answered, but the strategy is too easy to copy. */
  | { ok: false; refused: boolean; problems: GuidedProblem[] };

/* ---------------------------------------------------------------- *
 * Tidying answers so they fit the sentences
 * ---------------------------------------------------------------- */

const squash = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");

/** Undo the capital that a phone puts on the first letter. For answers that start with a verb. */
const lowerVerb = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

/** The same for answers that may start with a name: only for words that are never one. */
const COMMON = new Set(
  ("a an the it its they their them there this that these those we our my your his her most many some every each no not " +
    "because if when while to for with without by in on at from of only just one two is are was has have does do can " +
    "make makes show shows help helps give gives let lets tell tells sell sells use uses build builds offer offers sort sorts " +
    "charge charges start starts focus focuses know find get keep people anyone everyone freelancers parents teachers students owners women men kids families local first small busy new young older home online more").split(" ")
);
function lowerFirst(s: string): string {
  const first = /^[A-Za-z']+/.exec(s)?.[0] ?? "";
  return COMMON.has(first.toLowerCase()) && first.slice(1) === first.slice(1).toLowerCase()
    ? s[0].toLowerCase() + s.slice(1)
    : s;
}
const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const noEnd = (s: string) => s.replace(/[\s.!,;:]+$/, "");
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Drop the sentence start when someone types it again ("Tallybird is a ..."). */
function finish(s: string, starts: RegExp[], lower = lowerFirst): string {
  let out = noEnd(s);
  for (const re of starts) out = out.replace(re, "");
  return lower(out.trim());
}

/** Accepts an array, or one string with a line (or a comma) per item. */
export function tidyList(v: unknown): string[] {
  const items = Array.isArray(v) ? v : typeof v === "string" ? v.split(/\n/.test(v) ? /\n/ : /,/) : [];
  const seen = new Set<string>();
  return items
    .map((i) => noEnd(squash(i).replace(/^(?:[-*•]|\d+[.)])\s+/, "")))
    .filter((i) => i && !seen.has(i.toLowerCase()) && seen.add(i.toLowerCase()));
}

function clean(input: unknown): GuidedAnswers {
  const a = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const name = noEnd(squash(a.name));
  const lead = name ? [new RegExp(`^${escapeRe(name)}\\s+`, "i")] : [];
  const rivals = tidyList(a.rivals);
  const picked = noEnd(squash(a.hardest_rival));
  const rival = rivals.find((r) => r.toLowerCase() === picked.toLowerCase()) ?? picked;
  return {
    name,
    what: finish(squash(a.what), [...lead, /^(?:it'?s|it is|is)\s+/i]),
    audience: finish(squash(a.audience), [/^(?:it'?s |it is )?for\s+/i]),
    problem: finish(squash(a.problem), [/^they\s+/i, /^struggle\s+/i, /^(?:to|with)\s+/i], lowerVerb),
    rivals,
    rivals_pattern: finish(squash(a.rivals_pattern), [/^most (?:options|of them)\s+/i, /^they (?:all )?/i], lowerVerb),
    difference: finish(squash(a.difference), [/^unlike them,?\s*/i, ...lead, /^it\s+/i], lowerVerb),
    proof: tidyList(a.proof),
    hardest_rival: rival,
    hardest_because: finish(squash(a.hardest_because), [
      ...(rival ? [new RegExp(`^${escapeRe(rival)} would find (?:this|it) hard to copy\\s*`, "i")] : []),
      /^because\s+/i,
    ]),
    platforms: tidyList(a.platforms).map(
      (p) => GUIDED_PLATFORMS.find((k) => k.toLowerCase() === p.toLowerCase()) ?? p
    ),
    why_now: finish(squash(a.why_now), [/^it matters now because\s+/i, /^because\s+/i]),
    heard: squash(a.heard),
  };
}

/* ---------------------------------------------------------------- *
 * The checks
 * ---------------------------------------------------------------- */

function missing(a: GuidedAnswers): GuidedProblem[] {
  const problems: GuidedProblem[] = [];
  for (const q of GUIDED_QUESTIONS) {
    const value = a[q.field];
    if (Array.isArray(value)) {
      const min = q.min_items ?? 1;
      if (value.length < min) {
        problems.push({
          field: q.field,
          message:
            min === 1 ? "Pick at least one." : `Give at least ${min}. You have ${value.length} so far.`,
          ...(q.field === "rivals" ? { prompt: "list-your-options" } : {}),
          ...(q.field === "proof" ? { prompt: "proof-list" } : {}),
        });
      } else if (value.length > (q.max_items ?? Infinity)) {
        problems.push({ field: q.field, message: `Keep it to ${q.max_items} at most.` });
      } else if (value.some((v) => v.length > q.max)) {
        problems.push({ field: q.field, message: `Keep each one under ${q.max} characters.` });
      }
    } else if (!value) {
      if (q.required) problems.push({ field: q.field, message: "This one needs an answer." });
    } else if (value.length > q.max) {
      problems.push({ field: q.field, message: `Keep it under ${q.max} characters. It's ${value.length} now.` });
    }
  }
  if (a.hardest_rival && a.rivals.length > 0 && !a.rivals.includes(a.hardest_rival)) {
    problems.push({ field: "hardest_rival", message: "Pick one from your own list of what people use instead." });
  }
  return problems;
}

/** Answers that any competitor could give about itself. */
const VAGUE_DIFFERENCE =
  /^(?:(?:is|are|has|have|offers?|gives?|does|provides?|works?|delivers?)\s+)?(?:(?:it|a|an|the|much|way|far|just|simply|really|more|high|great|customer)\s+)*(?:better|best|good|cheaper|cheapest|affordable|faster|easier|easy to use|nicer|quality|service|value|innovative|unique|different|user[- ]friendly)\b.{0,30}$/i;
const VAGUE_REASON =
  /\b(?:(?:do|does|did|doing|execute|work|build|built|are|is|be|we're|it's)\b.{0,12}\bbetter|(?:better|best|higher|great|superior) (?:quality|service|support|execution|team|product)|(?:care|try|work)s? (?:more|harder)|passion(?:ate)?|first to market|(?:were|got there|was) first|nobody (?:else )?(?:has |have )?(?:thought|does|did)|no one (?:else )?(?:has |have )?(?:thought|does|did))\b/i;

/**
 * Is this a strategy yet? Stricter and plainer than checkMoat, because the
 * template around the answer would otherwise do some of the work: it always
 * names the rival and adds length of its own.
 */
function weak(
  a: Pick<GuidedAnswers, "difference" | "hardest_rival" | "hardest_because">
): GuidedProblem[] {
  const problems: GuidedProblem[] = [];
  if (VAGUE_DIFFERENCE.test(a.difference)) {
    problems.push({
      field: "difference",
      message: "Any competitor could say this about itself. Name something a customer would see you do.",
      prompt: "find-your-gap",
    });
  }
  const why = a.hardest_because;
  if (why.length < 40) {
    problems.push({
      field: "hardest_because",
      message: `Say a little more. What would ${a.hardest_rival} lose by copying you?`,
      prompt: "why-they-cant-copy",
    });
  } else if (why.length < 160 && VAGUE_REASON.test(why)) {
    problems.push({
      field: "hardest_because",
      message: `Doing it better, caring more or being first won't stop ${a.hardest_rival}. Say what copying you would cost them.`,
      prompt: "why-they-cant-copy",
    });
  } else if (why.toLowerCase().includes(a.difference.toLowerCase()) && why.length < a.difference.length + 40) {
    problems.push({
      field: "hardest_because",
      message: `This repeats what you do. Say why ${a.hardest_rival} couldn't start doing it next month.`,
      prompt: "why-they-cant-copy",
    });
  }
  return problems;
}

/**
 * What's wrong with some of the answers, before the rest are in. The form
 * uses it to check one screen at a time.
 */
export function checkAnswers(input: unknown, fields: GuidedField[]): { refused: boolean; problems: GuidedProblem[] } {
  const a = clean(input);
  const here = (all: GuidedProblem[]) => all.filter((p) => fields.includes(p.field));
  const gaps = here(missing(a));
  if (gaps.length > 0) return { refused: false, problems: gaps };
  const soft = here(weak(a));
  return { refused: soft.length > 0, problems: soft };
}

/**
 * The copy test on its own: does this named competitor lose something by
 * doing what you do? Used by agents that only want a verdict.
 */
export function judgeStrategy(input: {
  promise: string;
  competitor: string;
  because: string;
}): { verdict: "pass" | "refused"; problems: GuidedProblem[] } {
  const a = clean({
    difference: input.promise,
    rivals: [input.competitor],
    hardest_rival: input.competitor,
    hardest_because: input.because,
  });
  const problems: GuidedProblem[] = [];
  if (!a.difference) problems.push({ field: "difference", message: "Say what you do that others don't." });
  if (!a.hardest_rival) problems.push({ field: "hardest_rival", message: "Name one real competitor." });
  if (problems.length === 0) problems.push(...weak(a));
  return { verdict: problems.length ? "refused" : "pass", problems };
}

/* ---------------------------------------------------------------- *
 * The plan
 * ---------------------------------------------------------------- */

/** What a post is, in each place. */
const FORMAT: Record<string, string> = {
  X: "Short post", LinkedIn: "Text post", Instagram: "Photo or carousel", TikTok: "Short video",
  YouTube: "Short video", Facebook: "Post", Reddit: "Helpful post or reply", Email: "Short email",
  "In person": "Conversation",
};

/** Two days want their own kind of draft, so buildTemplateCopy looks for these. */
const ASK = "Ask";
const INVITE = "Invite one person you know";

export function buildGuidedKerf(input: unknown): GuidedResult {
  const a = clean(input);
  const gaps = missing(a);
  if (gaps.length > 0) return { ok: false, refused: false, problems: gaps };
  const soft = weak(a);
  if (soft.length > 0) return { ok: false, refused: true, problems: soft };

  const { name, audience, problem, difference } = a;
  const proof = a.proof.map(upperFirst);
  const day = (
    i: number, label: string, time: string, concept_id: string, idea: string, rationale: string, format?: string
  ): CalendarEntry => {
    const platform = a.platforms[i % a.platforms.length];
    return {
      day: label,
      time,
      platform,
      concept_id,
      post_idea: `${format ?? FORMAT[platform] ?? "Post"}. ${idea}`,
      rationale: platform === "Reddit" ? `${rationale} Read the community's rules on self-promotion first.` : rationale,
    };
  };

  const kerf: Kerf = {
    company_summary: `${name} is ${a.what}, for ${audience}.`,
    cluster_map: [
      { cluster: "What people use today", examples: a.rivals, pattern: `Most options ${a.rivals_pattern}.` },
    ],
    kerf: {
      cut: `Most options ${a.rivals_pattern}. For ${audience}, ${name} ${difference}.`,
      why_now: a.why_now
        ? `${upperFirst(a.why_now)}.`
        : "You left this blank, and that's fine for a first week. When you notice something that has changed for your customers, add it here.",
    },
    wedge: {
      claim: `${name} ${difference}.`,
      proof,
      moat: `${upperFirst(a.hardest_rival)} would find this hard to copy because ${a.hardest_because}.`,
    },
    signals: a.heard ? [{ source: "Something you've heard", finding: a.heard, citations: [] }] : [],
    concepts: [
      {
        id: "c1",
        name: "Say the problem out loud",
        hook: `${upperFirst(audience)} struggle to ${problem}.`,
        embodies_wedge: `It starts with what's hard for them, so ${name} arrives as the answer and not as an advert.`,
        why_now: "",
      },
      {
        id: "c2",
        name: "Side by side",
        hook: `Most options ${a.rivals_pattern}. ${name} ${difference}.`,
        embodies_wedge: "It puts your difference next to what people already know, so they can judge it for themselves.",
        why_now: "",
      },
      {
        id: "c3",
        name: "Show the proof",
        hook: `${proof[0]}.`,
        embodies_wedge: "It shows that your difference is true today, which a promise on its own can't do.",
        why_now: "",
      },
    ],
    calendar: [
      day(0, "Mon", "Morning", "c1",
        `Describe how hard it is to ${problem}. Leave ${name} out until the last line.`,
        "People notice their own problem before they notice your product."),
      day(1, "Tue", "Midday", "c2",
        `Show how the usual options do it, then how ${name} does it.`,
        "A comparison lets people decide, so you never have to say you're better."),
      day(2, "Wed", "Morning", "c3", `Show this proof: ${proof[0]}.`, "It backs up your main claim."),
      day(3, "Thu", "Evening", "c1",
        `${ASK} ${audience} how they manage to ${problem} at the moment. Save the exact words of every answer.`,
        "Their words will be better than anything you'd write alone."),
      day(4, "Fri", "Midday", "c2",
        `Show ${name} being used from start to finish, with nothing cut out.`,
        "Seeing it work answers most doubts."),
      day(5, "Sat", "Morning", "c3", `Show this proof: ${proof[1]}.`, "A second reason to believe you."),
      day(6, "Sun", "Evening", "c1",
        `${INVITE} to try it, and ask what confused them.`,
        "One real conversation teaches you more than a week of likes.",
        "Personal message"),
    ],
  };

  // The same rule the AI mode has to pass.
  const refusal = checkMoat(kerf);
  if (refusal) {
    return {
      ok: false,
      refused: true,
      problems: [{
        field: "hardest_because",
        message: `Say more about what ${a.hardest_rival} would lose by copying you.`,
        prompt: "why-they-cant-copy",
      }],
    };
  }
  return { ok: true, kerf, answers: a };
}

/* ---------------------------------------------------------------- *
 * A first draft of a post, with no AI
 * ---------------------------------------------------------------- */

/** By day. Thursday and Sunday have their own drafts, but an AI calendar may still land on them. */
const CLOSERS = [
  "Does this sound like you? Tell me how you handle it today.",
  "Which way would you pick, and why?",
  "Want to see it? Ask me and I'll show you.",
  "",
  "What would you want to try first?",
  "What would you still doubt?",
  "",
];

const VISUAL: Record<string, string> = {
  X: "One screenshot or photo of the real thing. No stock pictures.",
  LinkedIn: "One photo you took yourself, or no picture at all.",
  Instagram: "Lead with the clearest picture of the thing itself. Put the first line on the image in large text.",
  TikTok: "Film it on your phone. Show the thing in the first two seconds, before you say anything.",
  YouTube: "Film it on your phone. Show the thing in the first two seconds, before you say anything.",
  Facebook: "One photo of the real thing or the person who makes it.",
  Reddit: "Text first. Add a picture only if it answers the question.",
  Email: "Plain text, no banner. Use the first line as the subject.",
  "In person": "Have it with you, open and ready to show.",
};

/**
 * A plain draft for one calendar entry, joined from the strategy's own lines.
 * Works for any kerf, so a saved strategy still gives something to edit when
 * there is no AI key.
 */
export function buildTemplateCopy(kerf: Kerf, entry: CalendarEntry): Copy {
  const visual_direction = VISUAL[entry.platform] ?? "Show the real thing. No stock pictures.";
  if (entry.post_idea.includes(`. ${INVITE} `)) {
    return {
      hook: "I thought of you when I made this.",
      caption: `${kerf.wedge.claim}\n\nIt's early, and I'd like to know what confuses you.`,
      visual_direction,
      hashtags: [],
      cta: "Could you try it this week and tell me?",
    };
  }
  const at = Math.max(0, kerf.calendar.findIndex((e) => e.day === entry.day && e.post_idea === entry.post_idea));
  const concept = kerf.concepts.find((c) => c.id === entry.concept_id);
  const hook = concept?.hook || kerf.wedge.claim;
  const cta = CLOSERS[at % CLOSERS.length] || CLOSERS[2];
  if (entry.post_idea.includes(`. ${ASK} `)) {
    return {
      hook: hook.slice(0, 500),
      caption: "I'm collecting honest answers, and the messy ones help most.",
      visual_direction,
      hashtags: [],
      cta: "What do you do about it right now?",
    };
  }
  const end = (s: string) => (/[.!?"”]$/.test(s) ? s : `${s}.`);
  const lines = [kerf.wedge.claim, kerf.wedge.proof[at % kerf.wedge.proof.length]]
    .filter((l): l is string => Boolean(l) && !hook.toLowerCase().includes(noEnd(l).toLowerCase()))
    .map(end);
  let body = lines.join("\n\n");
  // X counts everything, including the opening line and the question.
  if (entry.platform === "X") {
    const room = 280 - hook.length - cta.length - 4;
    if (body.length > room) body = lines.find((l) => l.length <= room) ?? "";
  }
  return {
    hook: hook.slice(0, 500),
    caption: body.slice(0, 2000),
    visual_direction,
    hashtags: [],
    cta,
  };
}
