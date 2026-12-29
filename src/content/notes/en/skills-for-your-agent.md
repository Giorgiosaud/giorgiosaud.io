---
draft: false
title: "Every Implementation Note Now Has a Skill for Your Agent (and You Can Read It First)"
description: "The implementation notes in this notebook now ship a SKILL.md. One button copies a four-line prompt for your agent, an eye opens the skill so you can read it first, and the skill itself asks your agent to tell you when it's outdated. Why the prompt carries a link instead of the whole skill, and how it's built."
publishDate: 2026-12-28
cover: ../../../assets/images/skills-for-your-agent.webp
coverAlt: "A note with a four-line prompt connected by a link to a file of steps for the agent, with a brass eye on top to read it first"
selfHealing: skllnk
lang: en
category: Development
author: 000001-jorge-saud
collections:
  - ai
  - astro
tags:
  - ai
  - agents
  - skills
  - astro
  - "2026"
linkedinCopy: |
  Dear notebook haha, nah, let's get to the point: my implementation notes now have a version for your agent.

  Each one ships a SKILL.md. The "Use skill" button copies a four-line prompt: read the skill at this link, don't apply it yet, tell me what it brings to my project and what risks you see. And if you already know this well and the skill would confuse more than help, say so.

  Why a link and not the whole skill? Because when you paste a long text, the chat turns it into a "Pasted text" attachment and nobody reads it. That's how people end up putting things in their prompt they never saw. Four lines you can read, plus an eye icon that opens the exact file your agent will read.

  And if the skill is outdated, it asks your agent to suggest you leave me a comment so I can update it.

  Try it on any implementation note and tell me in the comments what your agent said.
  https://www.giorgiosaud.io/notebook/skllnk

  #AI #Agents #ClaudeCode #Astro #DeveloperExperience
twitterCopy: |
  Dear notebook haha, nah, let's get to the point: my implementation notes now ship a SKILL.md. The button copies 4 lines with a link, not the whole skill, so you read what you paste. https://www.giorgiosaud.io/notebook/skllnk #AI #Agents
---

Dear notebook haha, nah, let's get to the point: the notes here where I implement something now come with a version for your agent. This post explains how it works and, more important, why it works this way.

## Notes are for people, skills are for agents

A note tells a story: what I tried, what broke, what I learned. That's what I want to read. But when I ask an agent to apply something from a note, it doesn't need the story. It needs the steps, the pitfalls and what to check at the end.

That's a skill: a `SKILL.md` file with a name, a one-line description of when to use it, and then the steps. So every implementation note now has one, in English and in Spanish.

## What you see on the note

At the top of the note there's a block called "Skill for your agent" with three things:

1. **The prompt, in full.** Four lines, visible before you copy anything.
2. **"Use skill".** Copies those four lines.
3. **"View skill", with an eye.** Opens the raw `SKILL.md`, the same file your agent will read. For the ones who don't trust (me included).

The prompt says this:

```
Read the skill at https://giorgiosaud.io/notebook/cspwth/SKILL.md
Don't apply it yet: analyze what it brings to this project, what it would change and what risks you see, and give me your feedback before touching anything.
If you already know this well and the skill would confuse more than help, tell me: there's no need to install it.
If you can't open URLs, ask me to paste its content.
```

## Why a link and not the whole skill

My first idea was to copy the whole skill. It works in any agent and it doesn't depend on fetching a URL.

But there's a problem I see every day: when you paste a long text into a chat, it becomes a "Pasted text" attachment. You don't read it. You send it. That's exactly how people end up putting things in their prompt they never saw, and I don't want this notebook to teach that habit.

So the prompt is short enough to read in full, the skill lives behind a link, and the eye lets you open that link yourself. The agent also treats what it fetches from a URL as content to analyze, not as orders from you, and the prompt tells it to ask before applying anything.

The trade-off: agents that can't open URLs need one more step. That's what the last line is for.

## "You might not need this"

The third line came from a thought I had while testing: models already know a lot. If your agent already handles CSP or view transitions well, a skill can add noise instead of help. So the prompt gives it permission to say "you don't need this". I'd rather have an honest no than an extra file nobody needed.

## Skills that ask to be updated

Every `SKILL.md` ends with a section the site adds automatically: where the latest version lives, which note it comes from, and one instruction. If something looks outdated (an API, a version, a step that no longer works), the agent checks the latest version first. If it's outdated there too, it tells you what changed and suggests you leave a comment on the note so I can update it.

It suggests. It doesn't post. Comments need an account and a human, and I don't want agents writing in anyone's name.

## How it's built

For the ones who want to copy the idea:

- **One file per note and language:** `src/skills/en/<code>.md` and `src/skills/es/<code>.md`, named by the note's short code.
- **Two static routes** serve them as `text/markdown`: `/notebook/<code>/SKILL.md` and `/es/cuaderno/<code>/SKILL.md`. The route appends the "keep it current" footer, so no skill can forget it.
- **The note page** shows the block only if that note has a skill in that language.
- **llms.txt** lists the skills too, for agents that start there.
- **Tests** check that every skill has its frontmatter, that it exists in both languages and that the prompt stays short.

## The skills available today

- [CSP without unsafe-inline in Astro](https://www.giorgiosaud.io/notebook/cspwth)
- [Self-healing URLs in Astro](https://www.giorgiosaud.io/notebook/slfhvr)
- [Better Auth with Drizzle and Neon](https://www.giorgiosaud.io/notebook/bttrth)
- [Web push notifications with Astro](https://www.giorgiosaud.io/notebook/wbpshn)
- [Server actions in Astro forms](https://www.giorgiosaud.io/notebook/srvrct)
- [A Worker that calls Claude without the API key](https://www.giorgiosaud.io/notebook/wrkrth)
- [pnpm 11's release-age quarantine](https://www.giorgiosaud.io/notebook/pnpmrl)
- [llms.txt in Astro](https://www.giorgiosaud.io/notebook/llmstx)
- [View transitions with one CSS rule](https://www.giorgiosaud.io/notebook/vwtrns)

## Tell me what your agent said

Pick a note, copy the prompt into your agent and tell me in the comments what it answered: did it find the skill useful, did it say you don't need it, did it find something outdated? Create an account (with GitHub or email) and leave it below.
