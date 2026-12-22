#!/usr/bin/env node
/**
 * kerf.box MCP server.
 *
 * Exposes kerf.box as MCP tools to MCP-aware agents (Claude Desktop, Cursor,
 * Continue, custom Agent SDK builds, etc.). Everything runs against the
 * kerf.box backend.
 *
 * Five tools need no key at all: get_questions, build_plan, check_strategy,
 * search_library and get_library_item. They are passed straight through to
 * the hosted MCP server (/api/mcp), so they never fall behind the site. If
 * those are all you need, connect to that address and skip this package.
 *
 * kerf.box is account-free: there is NO API key to issue and no login. Live
 * inference runs on your OWN AI provider key (BYOK) — any provider — passed
 * through per call and never stored by kerf.box. Without a key you can still
 * call the tools with `demo: true` for canned content.
 *
 * Optional env:
 *   KERFBOX_BYOK_PROVIDER — which provider the key belongs to: anthropic
 *                       (default), openai, gemini, kimi, qwen, deepseek,
 *                       groq, openrouter, ollama, custom. Anthropic runs
 *                       live web research with citations; everything else
 *                       cuts from model knowledge.
 *   KERFBOX_BYOK_API_KEY — your own key for that provider. Required for
 *                       live (non-demo) inference on keyed providers;
 *                       optional for ollama/custom.
 *   KERFBOX_BYOK_MODEL — optional model override (e.g. gpt-5.6-terra).
 *   KERFBOX_BYOK_BASE_URL — OpenAI-compatible endpoint URL; required for
 *                       provider=custom, optional override for ollama.
 *                       NOTE: the hosted backend can't reach your localhost —
 *                       point KERFBOX_BASE_URL at a locally-run kerf.box for
 *                       local models.
 *   KERFBOX_BYOK_ANTHROPIC_KEY — legacy (≤0.2) Anthropic-only key name;
 *                       still honored when the provider is anthropic.
 *   ANTHROPIC_API_KEY — legacy fallback for the Anthropic key (emits a
 *                       warning); ignored for every other provider.
 *   KERFBOX_BASE_URL  — override for self-hosted or staging; defaults to
 *                       https://kerfbox.vercel.app
 *   CMOBOX_BASE_URL   — legacy alias.
 */
export {};
