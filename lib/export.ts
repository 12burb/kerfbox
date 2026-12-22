import { downloadText } from "./browser-files";
import { GUIDED_NOTICE } from "./guided";
import { KerfSchema, type Kerf } from "./schema";
import { SITE_URL } from "./site";

export { copyText, downloadText } from "./browser-files";

/**
 * Where a kerf came from. `demo` marks canned sample data, which is about no
 * real product. `guided` marks one built from the person's own answers, with
 * no AI and no research.
 */
export type KerfMeta = { url?: string; audience?: string; demo?: boolean; guided?: boolean };

/** Said wherever a demo kerf is shown or exported: its numbers and sources are made up. */
export const DEMO_NOTICE =
  "Demo data about a made-up gaming studio. The numbers and sources are samples, not research.";

/**
 * Escape characters that would break out of a markdown inline-link's
 * label `[...]` or URL `(...)`. Citations come from the model and are
 * validated by CitationSchema (http(s) only, length-capped), but the
 * model still occasionally emits titles containing brackets, or URLs
 * with un-encoded parens (Wikipedia is a frequent offender). Without
 * escaping, a stray `]` collapses the label and a stray `)` truncates
 * the URL — and worse, the trailing text leaks into surrounding prose
 * as plain markdown.
 *
 * For URLs we percent-encode `(` and `)` rather than backslash-escape
 * because the latter isn't honored by every renderer (notably GitHub).
 * For labels we escape with backslashes per CommonMark §6.1.
 */
function mdEscapeLinkLabel(s: string): string {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/\[/g, "\\[")
    .replace(/\]/g, "\\]")
    .replace(/\r?\n/g, " ");
}
function mdEscapeLinkUrl(s: string): string {
  return s
    .replace(/\(/g, "%28")
    .replace(/\)/g, "%29")
    .replace(/\s+/g, "%20");
}

/** A pipe or newline in any cell would shift or break the whole row. */
function mdTableCell(s: string): string {
  return s.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

/**
 * Render a Kerf as a markdown document suitable for dropping into Notion,
 * Linear, or a static-site post.
 *
 * Order is opinionated — claim → cluster map → kerf → wedge proof+moat
 * → signals → concepts → calendar. The reader sees the cut before the
 * receipts so the document reads like an argument, not an audit.
 */
export function kerfToMarkdown(kerf: Kerf, meta?: KerfMeta): string {
  const lines: string[] = [];

  lines.push(`# ${kerf.wedge.claim}`);
  lines.push("");
  lines.push(`> ${kerf.company_summary}`);
  lines.push("");

  if (meta?.demo) {
    lines.push(`**${DEMO_NOTICE}**`);
    lines.push("");
  }
  if (meta?.guided) {
    lines.push(`*${GUIDED_NOTICE}*`);
    lines.push("");
  }

  if (meta?.url || meta?.audience) {
    if (meta.url) lines.push(`**Source:** ${meta.url}`);
    if (meta.audience) lines.push(`**Audience:** ${meta.audience}`);
    lines.push("");
  }

  lines.push("---");
  lines.push("");

  // The Kerf — the cut itself
  lines.push("## Your gap (the kerf)");
  lines.push("");
  lines.push(`**The gap:** ${kerf.kerf.cut}`);
  lines.push("");
  lines.push(`**Why now:** ${kerf.kerf.why_now}`);
  lines.push("");

  // Cluster map — what the kerf is cut between
  if (kerf.cluster_map.length > 0) {
    lines.push("## What everyone else does");
    lines.push("");
    for (const c of kerf.cluster_map) {
      lines.push(`### ${c.cluster}`);
      lines.push("");
      lines.push(`*${c.examples.join(", ")}*`);
      lines.push("");
      lines.push(c.pattern);
      lines.push("");
    }
  }

  // Wedge — the claim, the proof, the moat
  lines.push("## What to say (the wedge)");
  lines.push("");
  lines.push(`**Your line:** ${kerf.wedge.claim}`);
  lines.push("");
  if (kerf.wedge.proof.length > 0) {
    lines.push("**Proof:**");
    lines.push("");
    for (const p of kerf.wedge.proof) {
      lines.push(`- ${p}`);
    }
    lines.push("");
  }
  lines.push(`**Why it's hard to copy (the moat):** ${kerf.wedge.moat}`);
  lines.push("");

  // Signals
  if (kerf.signals.length > 0) {
    lines.push("## Signals");
    lines.push("");
    for (const f of kerf.signals) {
      lines.push(`- **${f.source}:** ${f.finding}`);
      if (f.citations && f.citations.length > 0) {
        for (const c of f.citations) {
          lines.push(`  - [${mdEscapeLinkLabel(c.title)}](${mdEscapeLinkUrl(c.url)})`);
        }
      }
    }
    lines.push("");
  }

  // Concepts
  if (kerf.concepts.length > 0) {
    lines.push("## Three ideas");
    lines.push("");
    kerf.concepts.forEach((c, i) => {
      lines.push(`### ${String(i + 1).padStart(2, "0")}. ${c.name}`);
      lines.push("");
      lines.push(`**Hook:** ${c.hook}`);
      lines.push("");
      lines.push(`**How it shows your difference:** ${c.embodies_wedge}`);
      lines.push("");
      if (c.why_now) {
        lines.push(`**Why now:** ${c.why_now}`);
        lines.push("");
      }
    });
  }

  // Calendar
  if (kerf.calendar.length > 0) {
    lines.push("## 7-day plan");
    lines.push("");
    lines.push("| Day | Time | Where | What to post | Why |");
    lines.push("| --- | --- | --- | --- | --- |");
    for (const e of kerf.calendar) {
      const cells = [e.day, e.time, e.platform, e.post_idea, e.rationale].map(mdTableCell);
      lines.push(`| ${cells.join(" | ")} |`);
    }
    lines.push("");
  }

  lines.push("---");
  lines.push("");
  lines.push(`*Made with [kerf.box](${SITE_URL}), a free starting point for marketing.*`);

  return lines.join("\n");
}

/**
 * Slugify the wedge claim for use as a download filename.
 */
export function kerfSlug(kerf: Kerf): string {
  const base = kerf.wedge.claim || kerf.company_summary || "kerf";
  const slug = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  // A claim that's pure punctuation/non-ASCII (e.g. all em-dashes, all
  // CJK) collapses to "" — return a sane fallback so we never produce
  // download filenames like ".md".
  return slug || "kerf";
}

/* ------------------------------------------------------------------ *
 * Portable JSON export / import
 *
 * kerf.box has no server database — a kerf is shared by handing someone
 * the JSON file, not a URL (a full Kerf is ~10-30 KB, well past what a
 * shareable link can reliably carry). The envelope below is the portable
 * artifact: self-describing (`format` tag), round-trippable, and validated
 * on import against KerfSchema so a tampered or stale file can't crash the
 * viewer.
 * ------------------------------------------------------------------ */

/** Current export envelope version. Bump if the Kerf schema breaks compat. */
export const KERF_EXPORT_FORMAT = "kerf.box/v0.2";

export type KerfExport = {
  format: string;
  exportedAt: number;
  url: string;
  audience: string;
  demo?: true;
  guided?: true;
  kerf: Kerf;
};

/**
 * Serialize a kerf (plus its originating url/audience) into the portable
 * envelope as a pretty-printed JSON string.
 */
export function kerfToJson(
  kerf: Kerf,
  meta?: KerfMeta & { exportedAt?: number }
): string {
  const envelope: KerfExport = {
    format: KERF_EXPORT_FORMAT,
    exportedAt: meta?.exportedAt ?? Date.now(),
    url: meta?.url ?? "",
    audience: meta?.audience ?? "",
    ...(meta?.demo ? { demo: true as const } : {}),
    ...(meta?.guided ? { guided: true as const } : {}),
    kerf,
  };
  return JSON.stringify(envelope, null, 2);
}

/**
 * Parse imported JSON back into {url, audience, kerf}. Accepts either the
 * full export envelope OR a bare Kerf object (so a kerf copied from the API
 * also imports cleanly). Returns null if the payload doesn't contain a
 * schema-valid Kerf. Never throws.
 */
export function parseKerfJson(
  text: string
): { url: string; audience: string; demo?: true; guided?: true; kerf: Kerf } | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  // Envelope form: { format, kerf, url, audience }. Bare form: the object
  // IS the kerf. Both have a `kerf` key (in a bare Kerf it's the cut), so
  // validate the nested one first, then the object itself.
  const nested = KerfSchema.safeParse(obj.kerf);
  const parsed = nested.success ? nested : KerfSchema.safeParse(obj);
  if (!parsed.success) return null;

  const url = typeof obj.url === "string" ? obj.url : "";
  const audience = typeof obj.audience === "string" ? obj.audience : "";
  return {
    url,
    audience,
    ...(obj.demo === true ? { demo: true as const } : {}),
    ...(obj.guided === true ? { guided: true as const } : {}),
    kerf: parsed.data,
  };
}

/**
 * Trigger a download of a kerf as a `.json` file. Client-side only.
 */
export function downloadKerfJson(kerf: Kerf, meta?: KerfMeta) {
  downloadText(`${kerfSlug(kerf)}.kerf.json`, kerfToJson(kerf, meta), "application/json");
}
