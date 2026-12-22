import { MCP_URL, SITE_URL } from "./site";

/** Copy-paste set-up lines, shared by the home, skills, agents and help pages. */
export const SETUP = {
  tellYourAgent: `Read ${SITE_URL}/llms.txt and help me work out where to start with my marketing.`,
  mcpUrl: MCP_URL,
  claudeCode: `claude mcp add --transport http kerfbox ${MCP_URL}`,
  codex: `codex mcp add kerfbox --url ${MCP_URL}`,
  cursor: JSON.stringify({ mcpServers: { kerfbox: { url: MCP_URL } } }, null, 2),
  vscode: JSON.stringify({ servers: { kerfbox: { type: "http", url: MCP_URL } } }, null, 2),
  allSkills: "npx skills add 12burb/kerfbox",
  oneSkill: (slug: string) => `npx skills add 12burb/kerfbox --skill ${slug}`,
  library: `curl "${SITE_URL}/api/library?q=homepage"`,
  prompt: `curl ${SITE_URL}/prompts/find-your-gap/prompt.md`,
};
