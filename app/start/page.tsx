import GuidedFlow from "@/components/guided/GuidedFlow";
import { H2, JsonLd, PageTitle, Shell, TextLink } from "@/components/site/Shell";
import { BODY, INK } from "@/components/kerf/shared";
import { GUIDED_QUESTIONS } from "@/lib/guided";
import { breadcrumbs, pageMetadata } from "@/lib/site";

export const dynamic = "force-static";

const required = GUIDED_QUESTIONS.filter((q) => q.required);

export const metadata = pageMetadata({
  title: "Make a simple marketing plan, no AI needed",
  description: `Answer ${required.length} short questions and get a one-page marketing strategy with a 7-day plan. Free, no account, no AI key, and your answers stay in your browser.`,
  path: "/start",
});

export default function StartPage() {
  return (
    <Shell>
      <JsonLd data={breadcrumbs({ name: "Start", path: "/start" })} />
      <PageTitle title="Start here">
        <p>
          Answer {required.length} short questions, get a one-page strategy and a plan for your first seven days, and take
          it with you.
        </p>
      </PageTitle>
      <GuidedFlow />
      <section className="mt-16 md:mt-24 space-y-5 text-base md:text-lg leading-relaxed" style={{ color: BODY }}>
        <H2>How this works</H2>
        <p>
          There&rsquo;s no AI in it. Your answers finish a set of sentences, and those sentences become your strategy. That
          means it&rsquo;s only as good as what you put in, and it can&rsquo;t research your competitors for you.
        </p>
        <p>
          It will say no to a weak idea. If a competitor could copy what you do and lose nothing, you&rsquo;ll be asked
          for a better reason, because that&rsquo;s the part most plans skip.
        </p>
        <p>
          Want to see one first? Here&rsquo;s <TextLink href="/example">an example plan</TextLink>. Want AI to do the
          research? Use <TextLink href="/app">the AI mode</TextLink> with your own key.
        </p>
      </section>
      <section className="mt-14">
        <H2>The questions</H2>
        <ol className="list-decimal pl-6 space-y-3 text-base" style={{ color: BODY }}>
          {GUIDED_QUESTIONS.map((q) => (
            <li key={q.field}>
              <span style={{ color: INK }}>{q.question}</span> {!q.required && "(optional)"} {q.hint}
            </li>
          ))}
        </ol>
      </section>
    </Shell>
  );
}
