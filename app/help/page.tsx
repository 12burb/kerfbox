import Link from "next/link";
import CopyBlock from "@/components/site/CopyBlock";
import { H2, JsonLd, PageTitle, Shell, TextLink } from "@/components/site/Shell";
import { ACCENT, ACCENT_DIM, BG_2, BODY, INK as FG, MUTED } from "@/components/kerf/shared";
import { PROVIDER_LIST } from "@/lib/providers";
import { ISSUES_URL, breadcrumbs, pageMetadata } from "@/lib/site";

export const dynamic = "force-static";

export const metadata = pageMetadata({
  title: "Help: how to use kerf.box",
  description:
    "How the guided questions, prompts, skills and agent connection work, why a strategy can be refused, and how to set up the optional AI mode with your own key.",
  path: "/help",
});

/** The words that turn up in a plan, in everyday language. */
const WORDS = [
  ["Kerf", "The gap between your competitors that you can honestly own. It's a woodworking word for the slot a saw makes."],
  ["Wedge", "What you say about that gap: your line, and the proof behind it."],
  ["Moat", "Why a competitor would find it hard to copy you. It has to cost them something."],
];

/**
 * The user guide. Server-rendered and static; the provider table is generated
 * from PROVIDER_LIST, so adding a provider in lib/providers.ts updates it.
 */
export default function HelpPage() {
  return (
    <Shell>
      <JsonLd data={breadcrumbs({ name: "Help", path: "/help" })} />
      <PageTitle title="How to use kerf.box">
        <p>Take what you need and go. You don&rsquo;t need an account, and you only need an AI key for the last part of this page.</p>
      </PageTitle>
        <div className="space-y-14 text-base leading-relaxed" style={{ color: BODY }}>
          <section>
            <H2>Four ways to use it</H2>
            <ul className="space-y-3 list-disc pl-5">
              <li><TextLink href="/start">Answer the questions</TextLink>. You get a one-page strategy and a 7-day plan. No AI.</li>
              <li><TextLink href="/prompts">Copy a prompt</TextLink>. Paste it into any AI chat for one job, like a bio or a homepage.</li>
              <li><TextLink href="/skills">Add a skill</TextLink>. Your AI agent then knows how to do that job every time.</li>
              <li><TextLink href="/agents">Connect your agent</TextLink>. It can then use all of this by itself.</li>
            </ul>
          </section>

          <section>
            <H2>Why was my strategy refused?</H2>
            <p className="mb-3">
              kerf.box has one strict rule: a named competitor has to lose something by copying you. That could be money, a
              promise they&rsquo;ve made, customers they&rsquo;d annoy, or a product they&rsquo;d have to rebuild.
              &ldquo;We&rsquo;ll do it better&rdquo; and &ldquo;we were first&rdquo; don&rsquo;t count.
            </p>
            <p>
              If you&rsquo;re stuck, use the prompt{" "}
              <TextLink href="/prompts/why-they-cant-copy">Check that rivals can&rsquo;t just copy you</TextLink>. The rule
              checks your reasoning. It can&rsquo;t check whether what you say about a competitor is true.
            </p>
          </section>

          <section>
            <H2>The odd words</H2>
            <dl className="space-y-3">
              {WORDS.map(([word, meaning]) => (
                <div key={word}>
                  <dt className="inline" style={{ color: FG, fontWeight: 600 }}>{word}: </dt>
                  <dd className="inline">{meaning}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <H2>Keeping and moving a plan</H2>
            <p>
              Copy it, download it as a text file, or save it in this browser and find it under{" "}
              <TextLink href="/briefs">Saved plans</TextLink>. To open it on another device, export the JSON file and
              import it there. Clearing your browser&rsquo;s data deletes saved plans.
            </p>
          </section>

          <section>
            <H2 id="ai-mode">The AI mode</H2>
            <p className="mb-3">
              <TextLink href="/app">The AI mode</TextLink> researches a brand from its web address and writes the strategy
              for you. It runs on your own AI key, and you pay your provider for what you use.
            </p>
            <ol className="space-y-2 list-decimal pl-5">
              <li>Give it the web address and one line about who it&rsquo;s for. The narrower, the better.</li>
              <li>Pick your AI provider and paste your key. It&rsquo;s saved in your browser only.</li>
              <li>Wait about 90 seconds, then pick any day in the plan to have that post written.</li>
            </ol>
            <p className="mt-3">
              Without a key you can see a sample result. It&rsquo;s about a made-up gaming studio, and its numbers are
              invented.
            </p>
          </section>

          {/* PROVIDER TABLE */}
          <section>
            <H2>
              Getting a key, by provider
            </H2>
            <p className="mb-4">
              Every provider below plugs straight in. One difference worth knowing:{" "}
              <strong style={{ color: FG }}>
                only Anthropic keys search the web
              </strong>
              , with links to what they found. Every other provider works from what
              the model already knows, so its strategies come without sources.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left" style={{ borderColor: ACCENT_DIM }}>
                <thead>
                  <tr
                    className="mono text-[10px] uppercase tracking-widest"
                    style={{ color: MUTED }}
                  >
                    <th className="py-2 pr-4 font-normal">Provider</th>
                    <th className="py-2 pr-4 font-normal">Default model</th>
                    <th className="py-2 pr-4 font-normal">Key looks like</th>
                    <th className="py-2 font-normal">Get a key</th>
                  </tr>
                </thead>
                <tbody>
                  {PROVIDER_LIST.map((p) => (
                    <tr
                      key={p.id}
                      className="border-t align-top"
                      style={{ borderColor: ACCENT_DIM }}
                    >
                      <td className="py-3 pr-4" style={{ color: FG }}>
                        {p.label}
                        {p.kind === "anthropic" && (
                          <span
                            className="mono text-[9px] uppercase tracking-widest block"
                            style={{ color: ACCENT }}
                          >
                            live web research
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 mono text-xs">{p.defaultModel ?? "—"}</td>
                      <td className="py-3 pr-4 mono text-xs">
                        {p.keyOptional ? `optional · ${p.keyHint}` : p.keyHint}
                      </td>
                      <td className="py-3">
                        {p.keyUrl ? (
                          <a
                            href={p.keyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: ACCENT }}
                          >
                            {p.id === "ollama" ? "install →" : "console →"}
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-xs" style={{ color: MUTED }}>
              Model is optional everywhere — leave it blank for the default above,
              or type any model id your key can access (e.g.{" "}
              <code className="mono">gpt-5.6-terra</code>,{" "}
              <code className="mono">claude-opus-4-8</code>).
            </p>
          </section>

          {/* OLLAMA / LOCAL */}
          <section>
            <H2>
              Ollama &amp; local models
            </H2>
            <p className="mb-3">
              Ollama and custom endpoints work with one caveat:{" "}
              <strong style={{ color: FG }}>
                the hosted app at kerfbox.vercel.app cannot reach your machine&apos;s
                localhost
              </strong>{" "}
              — the inference call runs from our server, not your browser. Local
              models need a locally running kerf.box:
            </p>
            <pre
              className="mono text-xs p-4 overflow-x-auto leading-relaxed"
              style={{ background: BG_2, border: `1px solid ${ACCENT_DIM}`, color: FG }}
            >
              {`git clone https://github.com/12burb/kerfbox
cd kerfbox && pnpm install && pnpm dev
# open http://localhost:3000/app
# provider: Ollama · base URL: http://localhost:11434/v1 · model: llama3.2`}
            </pre>
            <p className="mt-3">
              The <em>custom</em> provider works the same way for LM Studio, vLLM,
              LiteLLM, or any other OpenAI-compatible server — point the base URL
              at your endpoint (the <code className="mono">/chat/completions</code>{" "}
              suffix is added automatically). A custom endpoint reachable on the
              public internet works from the hosted app too.
            </p>
          </section>

          <section>
            <H2 id="agents">The AI mode from your agent</H2>
            <p className="mb-3">
              <TextLink href="/agents">Connecting your agent</TextLink> needs no key. To let it use the AI mode as well,
              run the MCP server on your own computer with your key. It needs Node.js and git, and it adds{" "}
              <code className="mono text-sm">cut_kerf</code> and <code className="mono text-sm">generate_copy</code> to the
              tools that need no key.
            </p>
            <div className="space-y-4">
              <CopyBlock
                label="Local MCP server, with your key"
                text={`{
  "mcpServers": {
    "kerfbox": {
      "command": "npx",
      "args": ["-y", "github:12burb/kerfbox#mcp"],
      "env": {
        "KERFBOX_BYOK_PROVIDER": "openai",
        "KERFBOX_BYOK_API_KEY": "sk-..."
      }
    }
  }
}`}
              />
              <CopyBlock
                label="Or call the API"
                text={`curl -N https://kerfbox.vercel.app/api/strategy \\
  -H "X-Provider: gemini" \\
  -H "X-Api-Key: AIza..." \\
  -H "Content-Type: application/json" \\
  -d '{"url":"https://example.com","audience":"first-time founders"}'`}
              />
            </div>
            <p className="mt-3">
              Add <code className="mono text-sm">X-Model</code> to pick a model, and{" "}
              <code className="mono text-sm">X-Base-Url</code> for Ollama or a custom endpoint. The full list is in the{" "}
              <a href="/api/openapi.json" style={{ color: ACCENT }}>OpenAPI spec</a>.
            </p>
          </section>

          {/* TROUBLESHOOTING */}
          <section>
            <H2>
              When something fails
            </H2>
            <ul className="space-y-3 list-disc pl-5">
              <li>
                <strong style={{ color: FG }}>&ldquo;Authentication failed&rdquo; / 401.</strong>{" "}
                The key is missing, malformed, or paired with the wrong provider.
                Check that the provider dropdown matches the key you pasted — an
                OpenAI key under &ldquo;Anthropic&rdquo; will be rejected before it
                ever leaves our server.
              </li>
              <li>
                <strong style={{ color: FG }}>&ldquo;Provider error (404 / model not found)&rdquo;.</strong>{" "}
                The model id isn&apos;t available on your key. Clear the model
                field to use the provider default, or check the exact id in your
                provider&apos;s console.
              </li>
              <li>
                <strong style={{ color: FG }}>&ldquo;Provider error (429)&rdquo;.</strong>{" "}
                Your provider is rate-limiting or out of credits — that&apos;s
                between you and them; kerf.box adds no metering of its own beyond
                a per-IP abuse cap.
              </li>
              <li>
                <strong style={{ color: FG }}>The run was refused.</strong> That&apos;s not
                a fault. A competitor could have copied it. The message says why.
                Sharpen the audience line and go again.
              </li>
              <li>
                <strong style={{ color: FG }}>Ollama times out from the hosted app.</strong>{" "}
                Expected — see the local models section above. Run kerf.box
                locally.
              </li>
            </ul>
            <p className="mt-4">
              Still stuck? File it on{" "}
              <a
                href={ISSUES_URL}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: ACCENT }}
              >
                the issue tracker
              </a>
              .
            </p>
          </section>

          {/* PRIVACY NOTE */}
          <section>
            <H2>
              What happens to my key?
            </H2>
            <p>
              It rides each request as a header, is used once to call your provider,
              and is never stored, logged, or proxied — the server holds no copy.
              In the browser it is saved to <em>your</em> device&apos;s
              localStorage only, so you don&apos;t re-paste it every visit;
              clearing the field deletes it. Full details on the{" "}
              <Link href="/privacy" style={{ color: ACCENT }}>
                privacy page
              </Link>
              . The entire codebase is{" "}
              <a
                href="https://github.com/12burb/kerfbox"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: ACCENT }}
              >
                open source
              </a>{" "}
              if you&apos;d rather verify than trust.
            </p>
          </section>
        </div>
    </Shell>
  );
}
