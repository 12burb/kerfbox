---
name: kerfbox
description: Use kerf.box to help someone who doesn't know where to start with marketing or positioning. Fetches ready-made prompts, builds a starting plan with a 7-day calendar from eleven short answers, and checks whether a strategy can be copied. Free, no account and no API key. Use when the user mentions kerf.box or kerf, asks where to start with marketing, wants a positioning plan, or asks for a marketing prompt.
license: MIT
metadata:
  author: kerf.box
  homepage: https://kerfbox.vercel.app
---

# kerf.box

kerf.box is a free starting point for people who have something to offer and no marketing plan. A "kerf" is the narrow slot a saw makes. Here it means the narrow gap between competitors that one business can honestly own.

You can call it over HTTPS. It needs no key and no account, and it stores nothing.

## Pick the right call

| The user wants | Do this |
| --- | --- |
| A plan, and they have nothing yet | Ask the eleven questions, then build the plan (below) |
| Help with one job, like a bio or a post | Find a prompt in the library and follow it yourself |
| To know if their idea is easy to copy | Use the check in "Judge a strategy" |

If the user's app has the kerf.box MCP server connected, use its tools instead of raw requests: `get_questions`, `build_plan`, `check_strategy`, `search_library`, `get_library_item`.

## Build a plan

1. `GET https://kerfbox.vercel.app/api/guided` returns the questions, with a hint and an example for each.
2. Ask the user. Go one or two questions at a time, in their order. Fill in anything they already told you and read it back to them.
3. Send the answers:

```bash
curl -s https://kerfbox.vercel.app/api/guided \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Tallybird",
    "what": "a budgeting app",
    "audience": "freelancers whose pay changes every month",
    "problem": "know what they can safely spend",
    "rivals": ["Penny Planner", "a spreadsheet"],
    "rivals_pattern": "sort last month'\''s spending into categories",
    "difference": "shows one number that is safe to spend today",
    "proof": ["The number updates each time an invoice is paid", "The founder freelanced for six years"],
    "hardest_rival": "Penny Planner",
    "hardest_because": "its whole product is built around monthly categories, so dropping them would mean starting again",
    "platforms": ["LinkedIn", "Email"]
  }'
```

4. A `200` returns `kerf` (the plan as JSON), `markdown` (the same plan to save or paste) and `notice`.
5. A `422` returns `problems`. Each one has a `field`, a `message` and often a `prompt` from the library that helps. Work through them with the user, then send again. Never invent an answer to get past a refusal.

Show the user the plan, and pass on the notice: it comes from their answers and a template, not from research.

## Use the library

- `GET https://kerfbox.vercel.app/api/library` lists every prompt and skill. Add `?q=bio`, `?stage=gap` or `?kind=prompt` to narrow it.
- Each item has a `text_url`. Fetch it for the full text.
- Stages, in order: `start`, `look`, `gap`, `say`, `show`, `check`.

When you use a prompt, fill in its blanks from what you know, ask for what's missing, and do the work yourself. Offer the plain prompt too, in case they want to keep it.

## Judge a strategy

A strategy passes when it names a real competitor and gives a reason that competitor would lose something by copying it: money, a promise they've made, customers they'd annoy, or a product they'd have to rebuild. "We'll do it better", "we care more" and "we were first" all fail.

## Rules

- Never invent customers, numbers, quotes or facts about competitors.
- Say which parts are the user's answers and which are your suggestions.
- If the site can't be reached, say so, and carry on with the steps in this file.
