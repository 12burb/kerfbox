import CopyBlock from "@/components/site/CopyBlock";
import { ButtonLink, H2, JsonLd, PageTitle, Shell, TextLink } from "@/components/site/Shell";
import { BODY, INK } from "@/components/kerf/shared";
import { SETUP } from "@/lib/setup";
import { SITE_URL, breadcrumbs, pageMetadata } from "@/lib/site";

export const dynamic = "force-static";

export const metadata = pageMetadata({
  title: "Connect your AI agent: MCP, skill or API",
  description:
    "Give Claude, Codex, Cursor or any AI agent kerf.box's marketing plan builder, prompts and skills. A hosted MCP server, a skill and an open API. No key, no sign-in.",
  path: "/agents",
});

const TOOLS = [
  ["get_questions", "the questions to ask you"],
  ["build_plan", "your answers into a strategy and a 7-day plan"],
  ["check_strategy", "whether a competitor could copy your idea"],
  ["search_library", "the right prompt or skill, from plain words"],
  ["get_library_item", "the full text of one"],
];

export default function AgentsPage() {
  return (
    <Shell>
      <JsonLd data={breadcrumbs({ name: "For agents", path: "/agents" })} />
      <PageTitle title="Give kerf.box to your AI agent">
        <p>
          Your agent can use everything here without you opening the site again. It&rsquo;s free, with no key and no
          sign-in, and kerf.box doesn&rsquo;t store what your agent sends.
        </p>
      </PageTitle>

      <div className="space-y-14 text-base leading-relaxed" style={{ color: BODY }}>
        <section className="space-y-4">
          <H2 id="ask">The quickest way: just ask</H2>
          <p>If your AI can open web pages, paste this. There&rsquo;s nothing to install.</p>
          <CopyBlock label="Paste into your AI" text={SETUP.tellYourAgent} />
        </section>

        <section className="space-y-4">
          <H2 id="mcp">Connect it (MCP)</H2>
          <p>Add this address once, and your AI has kerf.box as a set of tools from then on.</p>
          <CopyBlock label="Server address" text={SETUP.mcpUrl} />
          <ul className="space-y-3 list-disc pl-5">
            <li>
              <strong style={{ color: INK }}>Claude on the web or desktop:</strong> open Connectors, choose Add, then Add
              custom connector, and paste the address. If it asks how people sign in, choose No sign-in. On a Team or
              Enterprise plan, an owner adds it.
            </li>
            <li>
              <strong style={{ color: INK }}>Other apps:</strong> any app that accepts a remote MCP server by its address
              will do.
            </li>
          </ul>
          <CopyBlock label="Claude Code" text={SETUP.claudeCode} />
          <CopyBlock label="Codex" text={SETUP.codex} />
          <CopyBlock label="Cursor, in ~/.cursor/mcp.json" text={SETUP.cursor} />
          <CopyBlock label="VS Code, in .vscode/mcp.json" text={SETUP.vscode} />
          <p>What it adds:</p>
          <ul className="space-y-2">
            {TOOLS.map(([name, what]) => (
              <li key={name}>
                <code className="mono text-sm" style={{ color: INK }}>{name}</code>: {what}
              </li>
            ))}
          </ul>
          <p>Every prompt also shows up as an MCP prompt, in apps that list those.</p>
        </section>

        <section className="space-y-4">
          <H2 id="skill">Teach it (skill)</H2>
          <p>
            The kerf.box skill tells your agent how to use the site and when. It still helps when the site can&rsquo;t be
            reached. The other skills each do one job on their own.
          </p>
          <CopyBlock label="Add every skill from a terminal (needs Node.js)" text={SETUP.allSkills} />
          <CopyBlock label="Add only the kerf.box skill" text={SETUP.oneSkill("kerfbox")} />
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/skills/kerfbox/skill.zip" download>Download the kerf.box skill</ButtonLink>
            <ButtonLink href="/skills">See all skills</ButtonLink>
          </div>
        </section>

        <section className="space-y-4">
          <H2 id="api">Call it (API)</H2>
          <p>Plain HTTPS, JSON back, open to any origin. Up to 300 calls a minute.</p>
          <CopyBlock label="Find a prompt" text={SETUP.library} />
          <CopyBlock label="Take one as plain text" text={SETUP.prompt} />
          <CopyBlock label="Get the questions for a plan. POST the answers to the same address" text={`curl ${SITE_URL}/api/guided`} />
          <p>
            Everything is in the <a className="underline underline-offset-4" style={{ color: INK }} href="/api/openapi.json">OpenAPI spec</a>.
            There&rsquo;s a short map for AI models at{" "}
            <a className="underline underline-offset-4" style={{ color: INK }} href="/llms.txt">llms.txt</a>, and every prompt and skill in
            one file at <a className="underline underline-offset-4" style={{ color: INK }} href="/llms-full.txt">llms-full.txt</a>.
          </p>
        </section>

        <section className="space-y-4">
          <H2 id="ai-mode">Want AI research too?</H2>
          <p>
            The tools above never call an AI. If you want kerf.box to research a brand from its web address, that runs on
            your own AI key, through <TextLink href="/app">the AI mode</TextLink> or the local MCP server. The{" "}
            <TextLink href="/help#agents">help page</TextLink> shows how.
          </p>
        </section>
      </div>
    </Shell>
  );
}
