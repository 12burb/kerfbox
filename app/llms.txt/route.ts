import { llmsTxt, textFile } from "@/lib/files";

export const dynamic = "force-static";
export const GET = () => textFile(llmsTxt());
