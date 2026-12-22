import Link from "next/link";
import CopyBlock from "@/components/site/CopyBlock";
import CopyButton from "@/components/site/CopyButton";
import { ButtonLink, Card, H2, JsonLd, Shell, TextLink } from "@/components/site/Shell";
import { ACCENT, ACCENT_DIM, BODY, INK } from "@/components/kerf/shared";
import { EXAMPLE_ANSWERS, GUIDED_QUESTIONS, buildGuidedKerf } from "@/lib/guided";
import { PROMPTS, SKILLS, STAGES, itemPath } from "@/lib/library";
import { SETUP } from "@/lib/setup";
import { REPO_URL } from "@/lib/site";

export const dynamic = "force-static";

const QUESTIONS = GUIDED_QUESTIONS.filter((q) => q.required).length;

// One array, two uses: the questions people see, and FAQPage data for crawlers.
const FAQ: { q: string; a: string }[] = [
  {
    q: "I don't know anything about marketing. Is this for me?",
    a: `Yes, that's who it's for. Answer ${QUESTIONS} short questions in everyday words and you get a one-page strategy with something to do on each of the next seven days.`,
  },
  {
    q: "Do I need an AI key or an account?",
    a: "No. The guided questions, the prompts, the skills and the agent connection all work with no key and no account. Only the optional AI mode, which researches a brand from its web address, runs on your own AI key.",
  },
  {
    q: "What does it cost?",
    a: "Nothing. It's free and open source under the MIT license. If you use the AI mode, you pay your own AI provider for what you use.",
  },
  {
    q: "Which AI do the prompts work with?",
    a: "Any chat AI: ChatGPT, Claude, Gemini, Copilot, or one that runs on your own computer. They're plain text.",
  },
  {
    q: "How does my AI agent use kerf.box?",
    a: "Three ways: connect the hosted MCP server, add the kerf.box skill, or call the open API. None of them needs a key. If your agent can read web pages, you can also just point it at kerfbox.vercel.app/llms.txt.",
  },
  {
    q: "Why would it refuse my strategy?",
    a: "Because a competitor could copy it and lose nothing. \"We'll do it better\" isn't a reason people can count on. kerf.box asks you to name one competitor and say what copying you would cost them.",
  },
  {
    q: "What's a kerf?",
    a: "It's a woodworking word for the narrow slot a saw makes. Here it means the narrow gap between your competitors that you can honestly own.",
  },
  {
    q: "What happens to my answers?",
    a: "On the site they stay in your browser. If your agent uses the API or the MCP server, the answers are used to make the plan and aren't stored.",
  },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

export default function LandingPage() {
  const example = buildGuidedKerf(EXAMPLE_ANSWERS);
  if (!example.ok) throw new Error("The example answers no longer make a plan");
  const { kerf } = example;

  return (
    <Shell wide>
      <JsonLd data={faqJsonLd} />

      <section className="mb-16 md:mb-24 max-w-4xl">
        <h1 className="serif text-5xl md:text-7xl leading-[1.05] mb-7" style={{ fontWeight: 500 }}>
          Don&rsquo;t know where to start with marketing? <span style={{ color: ACCENT }}>Start here.</span>
        </h1>
        <p className="text-lg md:text-xl leading-relaxed max-w-2xl mb-8" style={{ color: BODY }}>
          Get a simple strategy from a few questions, or take a ready-made prompt or skill for your AI. Then go and use
          it. It&rsquo;s free, with no account and no AI key.
        </p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/start" solid>Answer {QUESTIONS} questions</ButtonLink>
          <ButtonLink href="#shelf">Take a prompt</ButtonLink>
          <ButtonLink href="#agent">Set up my agent</ButtonLink>
        </div>
      </section>

      <section id="shelf" className="mb-16 md:mb-24 scroll-mt-8">
        <H2>Where are you stuck?</H2>
        <p className="mb-8 text-base md:text-lg" style={{ color: BODY }}>
          Copy the prompt, fill in the [BLANKS], and paste it into any AI chat.
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {STAGES.map((s) => {
            const [first, ...rest] = PROMPTS.filter((p) => p.stage === s.id);
            return (
              <Card key={s.id} className="flex flex-col">
                <p className="text-base mb-4" style={{ color: BODY }}>{s.when}</p>
                <h3 className="serif text-xl md:text-2xl mb-4" style={{ fontWeight: 500 }}>
                  <Link href={itemPath(first)} className="hover:underline underline-offset-4">{first.title}</Link>
                </h3>
                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2">
                  <CopyButton text={first.text} label="Copy prompt" what={first.title} />
                  <Link href={`/prompts#${s.id}`} className="text-sm underline underline-offset-4" style={{ color: BODY }}>
                    {rest.length} more
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
          <ButtonLink href="/kerfbox-starter-kit.zip" download>
            Download all {PROMPTS.length} prompts and {SKILLS.length} skills
          </ButtonLink>
          <TextLink href="/prompts">See every prompt</TextLink>
          <TextLink href="/skills">See every skill</TextLink>
        </div>
      </section>

      <section className="mb-16 md:mb-24">
        <H2>What the questions give you</H2>
        <p className="mb-8 text-base md:text-lg max-w-2xl" style={{ color: BODY }}>
          This is from a made-up budgeting app called Tallybird. <TextLink href="/example">See the whole plan</TextLink>.
        </p>
        <div className="grid md:grid-cols-2 gap-4 text-base leading-relaxed">
          <Card>
            <h3 className="mb-2" style={{ color: ACCENT }}>Your gap</h3>
            <p style={{ color: INK }}>{kerf.kerf.cut}</p>
          </Card>
          <Card>
            <h3 className="mb-2" style={{ color: ACCENT }}>Why it&rsquo;s hard to copy</h3>
            <p style={{ color: INK }}>{kerf.wedge.moat}</p>
          </Card>
          <Card className="md:col-span-2">
            <h3 className="mb-3" style={{ color: ACCENT }}>Your first seven days</h3>
            <ul className="space-y-3">
              {kerf.calendar.slice(0, 3).map((e) => (
                <li key={e.day} className="flex gap-4">
                  <span className="w-10 flex-shrink-0" style={{ color: INK, fontWeight: 600 }}>{e.day}</span>
                  <span style={{ color: BODY }}>{e.post_idea}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </section>

      <section id="agent" className="mb-16 md:mb-24 scroll-mt-8">
        <H2>Let your AI agent take what it needs</H2>
        <p className="mb-8 text-base md:text-lg max-w-2xl" style={{ color: BODY }}>
          It can build a plan with you, find the right prompt and check your idea, without you coming back here. Pick
          one way.
        </p>
        <div className="grid lg:grid-cols-3 gap-4 items-start">
          <CopyBlock label="Just ask it" text={SETUP.tellYourAgent} />
          <CopyBlock label="Connect it (MCP address)" text={SETUP.mcpUrl} />
          <CopyBlock label="Teach it (skills)" text={SETUP.allSkills} />
        </div>
        <p className="mt-6">
          <TextLink href="/agents">Set-up for Claude, Codex, Cursor and the API</TextLink>
        </p>
      </section>

      <section>
        <H2>Questions</H2>
        <div>
          {FAQ.map((f) => (
            <details key={f.q} className="py-4 group" style={{ borderTop: `1px solid ${ACCENT_DIM}` }}>
              <summary className="flex items-start justify-between gap-6 cursor-pointer list-none">
                <span className="text-lg" style={{ fontWeight: 600 }}>{f.q}</span>
                <span aria-hidden className="text-xl flex-shrink-0 group-open:rotate-45 transition-transform" style={{ color: ACCENT }}>
                  +
                </span>
              </summary>
              <p className="text-base mt-3 leading-relaxed pr-8 max-w-3xl" style={{ color: BODY }}>{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-6 text-base" style={{ color: BODY }}>
          More in <TextLink href="/help">help</TextLink>, or read{" "}
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4" style={{ color: INK }}>
            the source code
          </a>.
        </p>
      </section>
    </Shell>
  );
}
