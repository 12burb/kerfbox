import { ButtonLink, H2, JsonLd, PageTitle, Shell, TextLink } from "@/components/site/Shell";
import { BODY, INK } from "@/components/kerf/shared";
import { PROMPTS, SKILLS } from "@/lib/library";
import { REPO_URL, breadcrumbs, pageMetadata } from "@/lib/site";

export const dynamic = "force-static";

export const metadata = pageMetadata({
  title: "Pricing: it's free",
  description:
    "kerf.box is free and open source. The guided plan, prompts, skills and agent connection need no key or account. The optional AI mode runs on your own AI key.",
  path: "/pricing",
});

export default function PricingPage() {
  return (
    <Shell>
      <JsonLd data={breadcrumbs({ name: "Pricing", path: "/pricing" })} />
      <PageTitle title="It's free">
        <p>There&rsquo;s nothing to buy, no trial and no account.</p>
      </PageTitle>
      <div className="space-y-12 text-base leading-relaxed" style={{ color: BODY }}>
        <section>
          <H2>Free, with no key</H2>
          <ul className="space-y-2 list-disc pl-5">
            <li>The guided questions, your strategy and your 7-day plan</li>
            <li>All {PROMPTS.length} prompts and {SKILLS.length} skills, to use, change and share</li>
            <li>The hosted MCP server and the open API for your agent</li>
            <li>Saving plans in your browser, and exporting them</li>
          </ul>
        </section>
        <section>
          <H2>Free from us, with your own AI key</H2>
          <p>
            <TextLink href="/app">The AI mode</TextLink> researches a brand and writes the strategy for you. It runs on
            your own key from Claude, OpenAI, Gemini or most other providers, and you pay them for what you use. Your key
            is sent with each request and never stored on our side.
          </p>
        </section>
        <section>
          <H2>Yours to run</H2>
          <p>
            The whole thing is open source under the MIT license.{" "}
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4" style={{ color: INK }}>
              Get the source code
            </a>{" "}
            and host it yourself if you like.
          </p>
        </section>
        <ButtonLink href="/start" solid>Start here</ButtonLink>
      </div>
    </Shell>
  );
}
