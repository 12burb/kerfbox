import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CopyButton from "@/components/site/CopyButton";
import LibraryRow from "@/components/site/LibraryRow";
import { ButtonLink, H2, JsonLd, PageTitle, Shell, TextLink } from "@/components/site/Shell";
import { ACCENT_DIM, BG_2, BODY, INK } from "@/components/kerf/shared";
import { PROMPTS, getPrompt, itemTextPath, stageTitle } from "@/lib/library";
import { SITE_NAME, SITE_URL, breadcrumbs, pageMetadata } from "@/lib/site";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => PROMPTS.map(({ slug }) => ({ slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const prompt = getPrompt((await params).slug);
  if (!prompt) return {};
  return pageMetadata({
    title: `${prompt.title}: free AI prompt`,
    description: prompt.summary,
    path: `/prompts/${prompt.slug}`,
    type: "article",
  });
}

export default async function PromptPage({ params }: Props) {
  const prompt = getPrompt((await params).slug);
  if (!prompt) notFound();
  const next = prompt.next.map(getPrompt).filter((p) => p !== undefined);
  return (
    <Shell>
      <JsonLd
        data={breadcrumbs({ name: "Prompts", path: "/prompts" }, { name: prompt.title, path: `/prompts/${prompt.slug}` })}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CreativeWork",
          name: prompt.title,
          description: prompt.summary,
          url: `${SITE_URL}/prompts/${prompt.slug}`,
          text: prompt.text,
          isAccessibleForFree: true,
          license: "https://opensource.org/license/mit",
          creator: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
        }}
      />
      <p className="text-sm mb-4" style={{ color: BODY }}>
        <TextLink href="/prompts">Prompts</TextLink> / {stageTitle(prompt.stage)}
      </p>
      <PageTitle title={prompt.title}>
        <p>{prompt.summary}</p>
      </PageTitle>
      <dl className="grid sm:grid-cols-2 gap-6 mb-8 text-base" style={{ color: BODY }}>
        <div>
          <dt style={{ color: INK, fontWeight: 600 }}>You need</dt>
          <dd>{prompt.needs}</dd>
        </div>
        <div>
          <dt style={{ color: INK, fontWeight: 600 }}>You get</dt>
          <dd>{prompt.gives}</dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-3 mb-6">
        <CopyButton text={prompt.text} label="Copy the prompt" solid />
        <ButtonLink href={itemTextPath(prompt)} download>Download</ButtonLink>
      </div>
      <pre
        className="p-5 md:p-7 text-base leading-relaxed whitespace-pre-wrap"
        style={{ background: BG_2, border: `1px solid ${ACCENT_DIM}`, color: INK, fontFamily: "inherit", overflowWrap: "anywhere" }}
      >
        {prompt.text}
      </pre>
      {next.length > 0 && (
        <section className="mt-14">
          <H2>What to use next</H2>
          <ul>
            {next.map((p) => (
              <LibraryRow key={p.slug} item={p} />
            ))}
          </ul>
        </section>
      )}
    </Shell>
  );
}
