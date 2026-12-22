import { GUIDED_QUESTIONS } from "./guided";
import { PROMPTS, SKILLS, STAGES, itemPath, itemTextPath, type LibraryItem } from "./library";
import { MCP_URL, REPO_URL, SITE_NAME, SITE_URL } from "./site";
import { zip } from "./zip";

/** The files people and agents download: single texts, zips and llms.txt. */

export const textFile = (body: string) =>
  new Response(body, {
    headers: {
      // text/plain so a browser shows it instead of saving it.
      "Content-Type": "text/plain; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
    },
  });

const zipFile = (name: string, files: { path: string; text: string }[]) =>
  new Response(zip(files), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Access-Control-Allow-Origin": "*",
    },
  });

/** Claude and other apps expect <name>/SKILL.md inside the archive. */
export const skillZip = (slug: string, text: string) =>
  zipFile(`${slug}.zip`, [{ path: `${slug}/SKILL.md`, text }]);

const KIT = "kerfbox-starter-kit";

export function starterKitZip(): Response {
  const number = (i: number) => String(i + 1).padStart(2, "0");
  const contents = STAGES.map((s) => {
    const names = PROMPTS.map((p, i) => ({ p, i })).filter(({ p }) => p.stage === s.id);
    return `${s.title}: ${s.when}\n${names.map(({ p, i }) => `  ${number(i)} ${p.title}`).join("\n")}`;
  }).join("\n\n");
  return zipFile(`${KIT}.zip`, [
    {
      path: `${KIT}/README.md`,
      text:
        `# ${SITE_NAME} starter kit\n\n` +
        "Everything on the shelf, to keep and change. MIT licensed.\n\n" +
        "- `prompts/`: open one, fill in the [BLANKS], and paste it into any AI chat.\n" +
        "- `skills/`: copy a folder into your agent's skills folder. In Claude Code that's `~/.claude/skills/`.\n\n" +
        `Not sure where to begin? Use prompt 01, or answer a few questions at ${SITE_URL}/start\n\n` +
        `## Prompts\n\n${contents}\n`,
    },
    ...PROMPTS.map((p, i) => ({ path: `${KIT}/prompts/${number(i)}-${p.slug}.md`, text: `# ${p.title}\n\n${p.text}` })),
    ...SKILLS.map((s) => ({ path: `${KIT}/skills/${s.slug}/SKILL.md`, text: s.text })),
  ]);
}

const line = (i: LibraryItem) => `- [${i.title}](${SITE_URL}${itemTextPath(i)}): ${i.summary}`;

/** https://llmstxt.org : a short map of the site for language models. */
export const llmsTxt = () => `# ${SITE_NAME}

> A free starting point for people who have something to offer and don't know where to start with marketing. Answer a few questions to get a strategy and a 7-day plan with no AI key, or take a ready-made prompt or agent skill and go. No account. Open source (MIT).

"Kerf" is the narrow slot a saw makes. Here it means the narrow gap between competitors that one business can honestly own.

## For agents

- Hosted MCP server, no sign-in: ${MCP_URL} (Streamable HTTP). Tools: get_questions, build_plan, check_strategy, search_library, get_library_item. Every prompt is also an MCP prompt.
- [Library as JSON](${SITE_URL}/api/library): add ?q=, ?stage= or ?kind= to narrow it. One item with its full text: ${SITE_URL}/api/library/{slug}
- [Guided plan API](${SITE_URL}/api/guided): GET returns the ${GUIDED_QUESTIONS.length} questions, POST the answers to get a plan. No key.
- [OpenAPI spec](${SITE_URL}/api/openapi.json): every endpoint, including the AI ones that need the caller's own key.
- [One skill that covers all of this](${SITE_URL}/skills/kerfbox/SKILL.md)
- [Everything in one file](${SITE_URL}/llms-full.txt)

## Pages

- [Start](${SITE_URL}/start): the guided mode, for people
- [Example plan](${SITE_URL}/example): what guided mode makes, for a made-up business
- [Prompts](${SITE_URL}/prompts): ${PROMPTS.length} prompts by stage
- [Skills](${SITE_URL}/skills): ${SKILLS.length} skills in the open Agent Skills format
- [Connect your agent](${SITE_URL}/agents): MCP, skill and API set-up
- [Help](${SITE_URL}/help): how it all works, and the AI mode
- [Source code](${REPO_URL})

${STAGES.map((s) => `## Prompts: ${s.title}\n\n${s.when}\n\n${PROMPTS.filter((p) => p.stage === s.id).map(line).join("\n")}`).join("\n\n")}

## Skills

${SKILLS.map(line).join("\n")}
`;

export const llmsFullTxt = () =>
  `${llmsTxt()}\n---\n\n# Full text of every prompt\n\n` +
  PROMPTS.map((p) => `## ${p.title}\n\nSource: ${SITE_URL}${itemPath(p)}\nYou need: ${p.needs}\nYou get: ${p.gives}\n\n${p.text}`).join("\n---\n\n") +
  "\n---\n\n# Full text of every skill\n\n" +
  SKILLS.map((s) => `## ${s.title}\n\nSource: ${SITE_URL}${itemPath(s)}\n\n${s.text}`).join("\n---\n\n");
