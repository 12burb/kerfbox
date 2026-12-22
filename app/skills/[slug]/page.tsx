import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CopyBlock from "@/components/site/CopyBlock";
import CopyButton from "@/components/site/CopyButton";
import { ButtonLink, H2, JsonLd, PageTitle, Shell, TextLink } from "@/components/site/Shell";
import { BODY } from "@/components/kerf/shared";
import { SKILLS, getSkill } from "@/lib/library";
import { SETUP } from "@/lib/setup";
import { SITE_NAME, SITE_URL, breadcrumbs, pageMetadata } from "@/lib/site";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => SKILLS.map(({ slug }) => ({ slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const skill = getSkill((await params).slug);
  if (!skill) return {};
  return pageMetadata({
    title: `${skill.title}: free agent skill`,
    description: skill.summary,
    path: `/skills/${skill.slug}`,
    type: "article",
  });
}

export default async function SkillPage({ params }: Props) {
  const skill = getSkill((await params).slug);
  if (!skill) notFound();
  return (
    <Shell>
      <JsonLd
        data={breadcrumbs({ name: "Skills", path: "/skills" }, { name: skill.title, path: `/skills/${skill.slug}` })}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CreativeWork",
          name: `${skill.title} skill`,
          description: skill.description,
          url: `${SITE_URL}/skills/${skill.slug}`,
          isAccessibleForFree: true,
          license: "https://opensource.org/license/mit",
          creator: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
        }}
      />
      <p className="text-sm mb-4" style={{ color: BODY }}>
        <TextLink href="/skills">Skills</TextLink> / {skill.slug}
      </p>
      <PageTitle title={skill.title}>
        <p>{skill.summary}</p>
      </PageTitle>
      <div className="flex flex-wrap gap-3 mb-6">
        <ButtonLink href={`/skills/${skill.slug}/skill.zip`} download solid>Download the skill</ButtonLink>
        <CopyButton text={skill.text} label="Copy the text" solid={false} />
      </div>
      <div className="mb-12">
        <CopyBlock label="Or add it from a terminal (needs Node.js)" text={SETUP.oneSkill(skill.slug)} />
      </div>
      <section>
        <H2>What&rsquo;s in it</H2>
        <CopyBlock label={`${skill.slug}/SKILL.md`} text={skill.text.trimEnd()} />
      </section>
    </Shell>
  );
}
