import CopyBlock from "@/components/site/CopyBlock";
import LibraryRow from "@/components/site/LibraryRow";
import { ButtonLink, H2, JsonLd, PageTitle, Shell, TextLink } from "@/components/site/Shell";
import { BODY } from "@/components/kerf/shared";
import { PROMPTS, STAGES, itemPath } from "@/lib/library";
import { SITE_URL, breadcrumbs, pageMetadata } from "@/lib/site";

export const dynamic = "force-static";

export const metadata = pageMetadata({
  title: "Free marketing prompts for beginners",
  description: `${PROMPTS.length} free prompts to copy into ChatGPT, Claude or any AI: explain what you do, find your gap, write your homepage, plan a week of posts.`,
  path: "/prompts",
});

export default function PromptsPage() {
  return (
    <Shell>
      <JsonLd data={breadcrumbs({ name: "Prompts", path: "/prompts" })} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Marketing prompts for beginners",
          itemListElement: PROMPTS.map((p, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: p.title,
            url: SITE_URL + itemPath(p),
          })),
        }}
      />
      <PageTitle title="Marketing prompts for people starting from zero">
        <p>
          Copy one, fill in the [BLANKS], and paste it into ChatGPT, Claude, Gemini or any other AI chat. Each one tells
          the AI not to make things up.
        </p>
        <p>
          Not sure which? Take <TextLink href="/prompts/find-my-starting-point">Find my starting point</TextLink>.
        </p>
      </PageTitle>
      <nav aria-label="Stages" className="flex flex-wrap gap-x-5 gap-y-2 mb-12 text-base">
        {STAGES.map((s) => (
          <TextLink key={s.id} href={`#${s.id}`}>{s.title}</TextLink>
        ))}
      </nav>
      <div className="space-y-14">
        {STAGES.map((s) => (
          <section key={s.id} aria-labelledby={s.id}>
            <H2 id={s.id}>{s.title}</H2>
            <p className="mb-5" style={{ color: BODY }}>{s.when}</p>
            <ul>
              {PROMPTS.filter((p) => p.stage === s.id).map((p) => (
                <LibraryRow key={p.slug} item={p} />
              ))}
            </ul>
          </section>
        ))}
      </div>
      <section className="mt-16 space-y-5">
        <H2>Take them all</H2>
        <p style={{ color: BODY }}>
          The starter kit has every prompt and every skill as plain files. They&rsquo;re MIT licensed, so change them
          and share them.
        </p>
        <ButtonLink href="/kerfbox-starter-kit.zip" download solid>Download the starter kit</ButtonLink>
        <CopyBlock label="Or get the list as JSON" text={`curl ${SITE_URL}/api/library`} />
      </section>
    </Shell>
  );
}
