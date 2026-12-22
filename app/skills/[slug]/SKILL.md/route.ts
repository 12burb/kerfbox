import { textFile } from "@/lib/files";
import { SKILLS, getSkill } from "@/lib/library";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => SKILLS.map(({ slug }) => ({ slug }));

/** The skill file exactly as it is in the repo. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const skill = getSkill((await params).slug);
  return skill ? textFile(skill.text) : new Response("Not found", { status: 404 });
}
