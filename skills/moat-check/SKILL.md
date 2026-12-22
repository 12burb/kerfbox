---
name: moat-check
description: Judge whether a marketing strategy, positioning statement or business idea could simply be copied by a named competitor. Gives a pass or a refusal with the reason and the smallest fix. Use when the user asks if their idea is defensible, if someone could copy it, for a moat, or for an honest review of a strategy.
license: MIT
metadata:
  author: kerf.box
  homepage: https://kerfbox.vercel.app/skills/moat-check
---

# Moat check

This is kerf.box's one strict rule: if a competitor could copy the idea and lose nothing, it isn't a strategy yet.

## You need

- The main promise, in one sentence
- One named competitor who might copy it
- What the user knows about how that competitor works

## Check

Ask what the competitor would lose by copying. Go through all five, and answer yes, no or don't know for each:

| Reason | A real yes sounds like |
| --- | --- |
| Money | They charge per message, so sending fewer cuts their income |
| Promise | They've sold "everything in one place" for years |
| Customers | The people who pay them now would be annoyed |
| Product | They'd have to rebuild the core of it |
| Access | It took years of permission, data or trust they don't have |

## Decide

**Pass** needs one clear yes that names the competitor and says what they'd lose.

**Refuse** if any of these is all there is:
- no competitor is named
- "we'll do it better", "we work harder", "we care more"
- "we were first" or "nobody has thought of it"
- a feature they could add in a month
- every answer is "don't know"

## Output

```markdown
**Verdict:** Pass / Refused
**Because:** two sentences that name the competitor
**Weakest link:** what this depends on that hasn't been checked
**Smallest fix:** (if refused) one change to the promise that could make it pass
```

## Rules

- Be kind and don't soften the verdict. A refusal today is cheaper than a failed launch.
- Never fill a "don't know" with a guess about the competitor's money or plans. Say how the user could find out.
- Being small, local or slow can be a real reason. Take it seriously if the competitor can't be those things.
- You can check the same rule with code by sending a plan to `https://kerfbox.vercel.app/api/guided`.
