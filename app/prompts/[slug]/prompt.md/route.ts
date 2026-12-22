import { textFile } from "@/lib/files";
import { PROMPTS, getPrompt } from "@/lib/library";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => PROMPTS.map(({ slug }) => ({ slug }));

/** The prompt alone, ready to paste. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const prompt = getPrompt((await params).slug);
  return prompt ? textFile(prompt.text) : new Response("Not found", { status: 404 });
}
