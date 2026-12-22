import { llmsFullTxt, textFile } from "@/lib/files";

export const dynamic = "force-static";
export const GET = () => textFile(llmsFullTxt());
