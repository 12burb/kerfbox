import { skillZip } from "@/lib/files";
import { SKILLS, getSkill } from "@/lib/library";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => SKILLS.map(({ slug }) => ({ slug }));

/** The skill as an archive, ready to upload to Claude. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const skill = getSkill((await params).slug);
  return skill ? skillZip(skill.slug, skill.text) : new Response("Not found", { status: 404 });
}
