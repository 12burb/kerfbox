import CopyBlock from "@/components/site/CopyBlock";
import LibraryRow from "@/components/site/LibraryRow";
import { ButtonLink, H2, JsonLd, PageTitle, Shell, TextLink } from "@/components/site/Shell";
import { BODY } from "@/components/kerf/shared";
import { SKILLS, itemPath } from "@/lib/library";
import { SETUP } from "@/lib/setup";
import { SITE_URL, breadcrumbs, pageMetadata } from "@/lib/site";

export const dynamic = "force-static";

export const metadata = pageMetadata({
  title: "Free marketing skills for AI agents",
  description: `${SKILLS.length} free agent skills for Claude, Codex, Cursor and others: find your gap, map competitors, check your strategy, plan a week of posts.`,
  path: "/skills",
});

export default function SkillsPage() {
  return (
    <Shell>
      <JsonLd data={breadcrumbs({ name: "Skills", path: "/skills" })} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Marketing skills for AI agents",
          itemListElement: SKILLS.map((s, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: s.title,
            url: SITE_URL + itemPath(s),
          })),
        }}
      />
      <PageTitle title="Marketing skills for your AI agent">
        <p>
          A skill is a file that teaches an AI how to do one job properly. Add it once, and your AI uses it whenever the
          job comes up. A prompt is for one time.
        </p>
        <p>They use the open Agent Skills format, so they work in Claude, Codex, Cursor and other apps that support it.</p>
      </PageTitle>
      <ul className="mb-14">
        {SKILLS.map((s) => (
          <LibraryRow key={s.slug} item={s} />
        ))}
      </ul>
      <section className="space-y-5">
        <H2 id="install">How to add one</H2>
        <CopyBlock label="From a terminal, for most coding agents (needs Node.js)" text={SETUP.allSkills} />
        <p style={{ color: BODY }}>
          In Claude on the web or desktop, download the skill and upload the zip under Customize, then Skills. For
          anything else, copy the skill&rsquo;s folder into your agent&rsquo;s skills folder.
        </p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/kerfbox-starter-kit.zip" download solid>Download everything</ButtonLink>
          <ButtonLink href="/agents">Connect your agent instead</ButtonLink>
        </div>
        <p className="text-sm" style={{ color: BODY }}>
          Skills are instructions your AI will follow, so read one before you add it. You can see the full text on each
          page and in the <TextLink href="/prompts">prompts</TextLink> too.
        </p>
      </section>
    </Shell>
  );
}
