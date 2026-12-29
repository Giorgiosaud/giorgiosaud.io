---
draft: false
title: "I Ran /doctor prompt-audit on My CLAUDE.md Files: No Shouting, Plenty of Stale Facts"
description: "How to use Claude Code's /doctor prompt-audit to review the CLAUDE.md files, memory rules and skills your agent loads, what it checks, what it won't touch, and what it found in this notebook: not old-model prompting, but docs that drifted away from the code."
publishDate: 2026-12-28
cover: ../../../assets/images/doctor-prompt-audit-claude-md.webp
coverAlt: "A document with five highlighted lines facing a cyan code panel; a brass magnifying glass shows that those lines no longer match the code"
selfHealing: dctrpr
lang: en
category: Development
author: 000001-jorge-saud
collections:
  - ai
tags:
  - ai
  - claude-code
  - agents
  - "2026"
linkedinCopy: |
  Dear notebook haha, nah, let's get to the point: I audited the instructions my coding agent reads every session.

  In Claude Code I ran /doctor prompt-audit over this notebook: 13 CLAUDE.md files, my global one, my memory rules and my personal skills. It looks for text written for older models (MUST in caps, "think step by step", "double-check your work") and for instructions the code has outgrown.

  No shouting found. What it did find: five stale facts. A font I removed in the redesign, a regex that allowed codes the site rejects, an import the repo no longer uses. Small things, but an agent trusts CLAUDE.md more than it trusts a guess.

  Have you checked yours lately? Tell me in the comments what you found.
  https://www.giorgiosaud.io/notebook/dctrpr

  #AI #ClaudeCode #Agents #DeveloperExperience
twitterCopy: |
  Dear notebook haha, nah, let's get to the point: I ran /doctor prompt-audit on my CLAUDE.md files. No caps-lock prompting, but five facts the code had outgrown. https://www.giorgiosaud.io/notebook/dctrpr #AI #ClaudeCode
---

Dear notebook haha, nah, let's get to the point: today I want to write about the instructions my coding agent reads before it touches this repo, and how I audited them.

Every session, Claude Code loads the `CLAUDE.md` at the root, the ones in each folder it works in, my global one in `~/.claude/`, my memory rules and the descriptions of my skills. I wrote most of that months ago, some of it for older models, and nobody had reviewed it since. So I ran `/doctor prompt-audit`.

## How to run it

In Claude Code, inside the project:

```
/doctor prompt-audit
```

That's it. You can add a sentence after it to narrow the scope, but with nothing else it audits the configuration that loads in that project. It doesn't stop to ask questions: it writes down its assumptions (scope, target model) at the top of the report and keeps going. The target model is the one your session is running on, because a line that helped one model can get in the way of the next.

## What it checks

It works through four groups:

1. **Text written for older models.** `MUST` and `NEVER` in caps everywhere, "think step by step", "double-check your work", word limits, rules that tell the model not to use tools. Current models follow the system prompt closely, so shouting makes them overreact.
2. **Brittle config files.** Paths, commands and versions that no longer exist; two files that say different things about the same topic; approval rules so broad that the agent stops on routine work.
3. **Tool descriptions.** Here the advice goes the other way: describe more, not less.
4. **Request settings and architecture**, for apps that call the API. Not my case.

## What it won't touch

This is the part that made me trust it:

- It doesn't read settings files, `.mcp.json` or `.env` files, and it says so in the report.
- It doesn't run your project's code. It checks that paths and scripts exist by reading, not by executing.
- It delivers a report (file and line, the pattern, why it's outdated, confidence) and a proposed diff. It applies nothing unless you ask.
- For anything outside the project, like your global `~/.claude/CLAUDE.md`, it warns you that the change affects every project.

## What it found here

Group 1 came back empty: no caps-lock prompting, no "think step by step". I was a bit proud of that.

The findings were all in group 2, and all the same kind: **the code changed and `CLAUDE.md` didn't.**

- The root file still listed `@fontsource/gloock` as the display font. I replaced it with Bricolage Grotesque in the redesign.
- Three files described the `selfHealing` code as "6 characters, no vowels or dashes". The real regex only accepts lowercase consonants. Digits are exactly what broke some links before, and the docs still allowed them.
- The guide for new collections imported `z` from `astro:content`; the repo imports it from `astro/zod`.
- The portfolio guide gave `9abcdf` as an example of a code with no vowels. It has an `a`.
- The badges guide didn't mention that a badge image from a new origin has to be added to the CSP, or a test fails.

None of this is dramatic. But an agent trusts `CLAUDE.md` more than it trusts a guess, so a stale line is a bug waiting for the next session. I fixed all five in one PR.

## What I take from it

I expected to find old prompting habits and found documentation drift instead. The fix isn't writing more rules, it's keeping the few that exist true. One of the notes to self on this site says it better than I can: less is more, if you already know it, why tell your AI?

Have you audited the files your agent reads? Tell me in the comments what turned up.
