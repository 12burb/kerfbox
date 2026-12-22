# kerf.box

**A free starting point for people who don't know where to start with marketing.**

[kerf.box](https://kerfbox.vercel.app) is somewhere to visit, take what you need
and leave. There's no account, and only the optional AI mode needs an AI key.

- **[Start](https://kerfbox.vercel.app/start):** answer 11 short questions and get a
  one-page strategy with a 7-day plan. No AI involved.
- **[Prompts](https://kerfbox.vercel.app/prompts):** ready to paste into any AI chat,
  sorted by where you're stuck. Source in [`prompts/`](prompts).
- **[Skills](https://kerfbox.vercel.app/skills):** for AI agents, in the open Agent
  Skills format. Source in [`skills/`](skills).
- **[For agents](https://kerfbox.vercel.app/agents):** a hosted MCP server, a skill
  and an open API, so an agent can do all of the above by itself.
- **[AI mode](https://kerfbox.vercel.app/app):** researches a brand from its web
  address, on your own AI key (BYOK).

### Quick set-up for agents

```bash
# Ask any agent that can open web pages:
#   Read https://kerfbox.vercel.app/llms.txt and help me work out where to start with my marketing.

claude mcp add --transport http kerfbox https://kerfbox.vercel.app/api/mcp   # hosted MCP, no key
npx skills add 12burb/kerfbox                                                # every skill
curl "https://kerfbox.vercel.app/api/library?q=homepage"                     # plain API
```

---

## The method

A *kerf* is the narrow slot a saw makes. Here it's the narrow gap between your
competitors that you can honestly own. Every strategy has the same five parts:

1. **cluster_map**: what competitors, by name, all do the same.
2. **kerf**: the gap they leave.
3. **wedge**: what to say about it, the proof, and why it's hard to copy (the moat).
4. **concepts**: three ideas that show the difference.
5. **calendar**: a 7-day plan.

There's one strict rule: **a named competitor has to lose something by copying
you.** If the reason is missing, or comes down to "we'll do it better", the
strategy is refused with a reason. The rule is code
([`lib/moat.ts`](lib/moat.ts), and [`lib/guided.ts`](lib/guided.ts) for guided
mode), not a line in a prompt. It judges the reasoning. It can't check whether what
you say about a competitor is true.

Guided strategies are built from the visitor's answers and a template, and say so
wherever they're shown or exported.

---

## Stack

- **Next.js 15** (App Router, React 19) on **Vercel**
- **No accounts, no database** — every page is public; saved kerfs live in the
  browser's `localStorage`, with JSON export/import to move them between devices
- **Any AI provider** for inference (research + copy), **BYOK** — the caller's
  own key is passed per request and never stored, logged, or proxied. Anthropic
  keys get live web research with citations; OpenAI-compatible providers
  (OpenAI, Gemini, Kimi, Qwen, DeepSeek, Groq, OpenRouter, Ollama, custom) run
  on model knowledge with no fabricated citations
- **Upstash Redis** (or Vercel KV) for distributed, per-IP rate limiting; falls
  back to an in-memory limiter when unconfigured
- **MCP server** `kerfbox-mcp`, installed straight from GitHub (`npx -y github:12burb/kerfbox#mcp`), source at [`packages/mcp`](packages/mcp)

### Project layout

| Path | Contents |
| --- | --- |
| [`prompts/`](prompts), [`skills/`](skills) | The library. Edit these files, then run `pnpm library:sync`. |
| [`app/`](app) | Next.js App Router pages, the API routes (`app/api/`), and the raw files agents fetch (`llms.txt`, prompt and skill files, zips). |
| [`components/site/`](components/site), [`components/guided/`](components/guided) | Page shell, copy buttons, and the guided questions. |
| [`components/kerf/`](components/kerf) | UI for the input, research, kerf, and copy stages. |
| [`lib/`](lib) | Guided mode, library, hosted MCP server, schemas, model prompts, provider presets, BYOK handling, rate limiting, export. |
| [`packages/mcp/`](packages/mcp) | The `kerfbox-mcp` MCP server, published to the `mcp` branch for GitHub installs. |
| [`docs/`](docs) | Project history, including the original [hackathon kit](docs/hackathon-kit.md). |

---

## Local development

Requires Node ≥ 18.18 (Node 22 LTS recommended; CI uses it) and
[pnpm](https://pnpm.io).

```bash
git clone https://github.com/12burb/kerfbox.git
cd kerfbox
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

| Script | What it does |
| --- | --- |
| `pnpm dev` | Start the Next.js dev server on port 3000. |
| `pnpm build` | Production build (includes the TypeScript type check). |
| `pnpm start` | Serve the production build. |
| `pnpm typecheck` | TypeScript type check only (`tsc --noEmit`), without a full build. |
| `pnpm library:sync` | Rebuild `lib/library-data.generated.ts` after editing `prompts/` or `skills/`. |
| `pnpm test` | Unit tests (`node --test`; needs Node 22.18+). |

There are no required secrets — kerf.box is account-free, so it boots with
nothing configured. With no server key the AI mode serves demo content (callers bring
their own AI provider key per request via BYOK), and with no Upstash config it
rate-limits in memory. Everything below is optional.

### Environment variables

Create `.env.local` (never commit it — `.env*.local` is gitignored). In
production these live in Vercel project settings, stored as Sensitive. See
[`.env.example`](.env.example) for the full annotated list.

**Inference (optional)**

| Variable | Purpose |
| --- | --- |
| `KERFBOX_ANTHROPIC_KEY` | Optional server-side Anthropic key for self-hosting. Without it, the hosted model is BYOK-only: live calls must carry the caller's own key, and demo content is served otherwise. Preferred over the bare name so it can't collide with other tools that auto-read `ANTHROPIC_API_KEY`. |
| `ANTHROPIC_API_KEY` | Legacy fallback for `KERFBOX_ANTHROPIC_KEY`. |
| `KERFBOX_STRATEGY_MODEL` | Optional. Override the strategy/research model. |
| `KERFBOX_COPY_MODEL` | Optional. Override the copy model. |

**Rate limiting (optional)**

| Variable | Purpose |
| --- | --- |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Upstash REST limiter. |
| `KV_REST_API_URL` / `KV_REST_API_TOKEN` | Vercel KV alternative. |

**Site (optional)**

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for metadata/sitemap. Defaults to `https://kerfbox.vercel.app`. |

> Note: the MCP server takes its BYOK config from `KERFBOX_BYOK_API_KEY`,
> `KERFBOX_BYOK_PROVIDER`, `KERFBOX_BYOK_MODEL`, and `KERFBOX_BYOK_BASE_URL`.
> Legacy names (`KERFBOX_BYOK_ANTHROPIC_KEY`, bare `ANTHROPIC_API_KEY`, and
> `CMOBOX_BASE_URL` for `KERFBOX_BASE_URL`) are still honored. See
> [`packages/mcp`](packages/mcp).

---

## Public API

Base URL: `https://kerfbox.vercel.app`. OpenAPI 3.1 spec at
[`/api/openapi.json`](https://kerfbox.vercel.app/api/openapi.json).

**The API is open**, with no login and no kerf.box key. The guided plan, the
library and the MCP server need nothing at all. For live inference, pass your own
AI provider key per request via the `X-Provider` + `X-Api-Key` headers (BYOK);
it is never stored, logged, or proxied anywhere readable. Optional `X-Model`
and `X-Base-Url` headers override the model and endpoint. The legacy
`X-Anthropic-Key` header still works as Anthropic shorthand. Or set
`"demo": true` in the body for canned content with no key. Rate limiting is
per-IP.

| Endpoint | Method | Description |
| --- | --- | --- |
| `/api/guided` | GET, POST | GET the questions, POST the answers, get a plan. No key. `422` lists what's missing or why it was refused. |
| `/api/library` | GET | Every prompt and skill. Filter with `?q=`, `?stage=`, `?kind=`. No key. |
| `/api/library/{slug}` | GET | One item with its full text. No key. |
| `/api/mcp` | POST | The same, as a hosted MCP server (Streamable HTTP, protocol 2024-11-05 to 2026-07-28). No key. |
| `/api/strategy` | POST | Cut a kerf (SSE stream: cluster map → kerf → wedge). |
| `/api/copy` | POST | Generate platform copy for one calendar entry. |

Saving a kerf happens client-side in the browser (`localStorage`) — there are no
archive endpoints on the server.

Example:

```bash
# any provider works — anthropic, openai, gemini, kimi, qwen,
# deepseek, groq, openrouter, ollama, custom
curl -N https://kerfbox.vercel.app/api/strategy \
  -H "X-Provider: anthropic" \
  -H "X-Api-Key: sk-ant-..." \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com","audience":"indie founders"}'
```

---

## MCP server

**Hosted, no key and nothing to install:** add
`https://kerfbox.vercel.app/api/mcp` to any app that takes a remote MCP server.
Tools: `get_questions`, `build_plan`, `check_strategy`, `search_library` and
`get_library_item`. Every prompt is also an MCP prompt. Set-up for each app is at
[/agents](https://kerfbox.vercel.app/agents).

**Local, for the AI mode as well:** this runs on your computer with your own AI key,
and adds `cut_kerf` and `generate_copy` to the five tools above.

```bash
npx -y github:12burb/kerfbox#mcp
```

It installs from the repo's `mcp` branch (needs Node.js 18.17+ and git). Set
`KERFBOX_BYOK_API_KEY`, plus `KERFBOX_BYOK_PROVIDER` for non-Anthropic keys. See
[`packages/mcp`](packages/mcp). The older `kerfbox-mcp` 0.2.0 on npm has only the
two AI tools and accepts Anthropic keys only.

---

## Security posture

- Input URLs are validated to `http(s)` schemes only (SSRF/XSS guard).
- Request bodies are size-capped before parsing (DoS guard).
- The API is open and rate-limited per IP — there are no sessions, accounts, or
  stored credentials to protect.
- BYOK keys are used for a single request and never stored or proxied; secrets
  (`sk-ant-…`, `sk-…`, `gsk_…`, `AIza…`, the `X-Api-Key` / `X-Anthropic-Key`
  headers, etc.) are scrubbed from logs.
- Security headers (CSP, `frame-ancestors`, etc.) are set in `next.config.mjs`.

Found a vulnerability? Please report it via the
[issue tracker](https://github.com/12burb/kerfbox/issues).

---

## Deployment

Deployed on Vercel. Production alias is pinned to `kerfbox.vercel.app` in
[`vercel.json`](vercel.json). Push to `main` to deploy.

## Continuous integration

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push and
pull request: it installs with `pnpm install --frozen-lockfile` and runs
`pnpm test` and `pnpm build` for the web app, then runs `npm ci`, the TypeScript
build and `npm test` for `packages/mcp` and checks that the committed `dist/`
matches the source.

---

## License

MIT — see [`LICENSE`](LICENSE). Free for anyone to use, self-host, fork, or
build on. The MCP server in [`packages/mcp`](packages/mcp) is MIT-licensed too.
