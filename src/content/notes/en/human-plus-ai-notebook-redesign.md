---
draft: false
title: "Human + AI: What Changed After the Redesign, and Who Did What"
description: "A week after Midnight and Brass, the notebook kept changing: no serifs, a gold glint, short codes you can type, a 404 that talks like a model and handwritten notes to self. This is the log of those changes, which ones came from my eye and which from the AI, and why a good base is what makes the pair work."
publishDate: 2026-12-28
cover: ../../../assets/images/human-plus-ai-notebook-redesign.webp
coverAlt: "A notebook page made by two: a brass pencil circles a button freehand while a cyan code panel places a row inside an exact frame"
selfHealing: hmnpls
lang: en
category: Development
author: 000001-jorge-saud
collections:
  - frontend
  - ai
tags:
  - design
  - ai
  - claude-code
  - design-tokens
  - "2026"
linkedinCopy: |
  Dear notebook haha, nah, let's get to the point: the redesign didn't end when I merged it.

  In one week the notebook lost its serifs, got a gold glint on the logo, learned to open a post when you type its short code, and got a 404 that answers like a model: "My model was only trained on these posts ;)".

  I built all of it with Claude Code. The AI wrote almost every line. But every change started with me saying "this looks weird", "the buttons are too big" or "I'm a bit scared of listening to the keyboard all the time".

  What I learned: AI goes fast when the base is good (tokens, tests, clear rules). Taste, judgment and voice are still yours. The notes to self on the site prove it: the AI wrote the drafts, the ones that shipped are in my words.

  Create an account on the notebook and tell me in the comments which change you'd undo.
  https://www.giorgiosaud.io/notebook/hmnpls

  #AI #WebDesign #DesignSystems #ClaudeCode #Frontend
twitterCopy: |
  Dear notebook haha, nah, let's get to the point: one week of redesign with Claude Code. The AI wrote the code; every change started with me saying "this looks weird". Good base + human taste = the pair works. https://www.giorgiosaud.io/notebook/hmnpls #AI #WebDesign
---

Dear notebook haha, nah, let's get to the point: a week ago I published [the Midnight and Brass redesign](https://www.giorgiosaud.io/notebook/mdnght) and thought I was done. I wasn't. This post is the log of what changed after, and an honest look at what the AI did and what I did.

## The base matters more than the prompt

Everything here was built with Claude Code, in one long conversation. That worked for one reason: the project already had a good base.

- **Tokens.** The site sits on [our design system](https://www.giorgiosaud.io/notebook/tknsbp). Changing a font or a button size is changing a token, not hunting CSS across 100 files.
- **Clear rules.** Never restyle a DS class, use component tokens or a site modifier. The AI followed them because they were written down, not because it guessed them.
- **Tests and a pre-push hook.** 200+ tests and a full build run before every push. They caught things I would have shipped.

With that base, the AI is fast and mostly right. Without it, it would have been fast and wrong.

## The log: what I said, what changed

Almost every change started with a short message from me, often with typos, and a very human reason.

**"I don't like the serifs."** Gloock had personality, but I never felt it was mine. It went out, Bricolage Grotesque came in for headlines. One token change plus the weight in ten files.

**"I want a gold shine, subtle but different."** Now the logo and the primary buttons get a brass glint on hover. The first attempt didn't show: the DS sets `transition` on buttons in a layer that wins over the site's layer. The AI found it and moved the effect to `animation` and `background-image`, which the DS doesn't touch.

**"The buttons look too big, or is it just me?"** It wasn't. We removed the large variant everywhere and the pages calmed down.

**"Something is weird with the tags."** Filtering and going back to All hid some chips. The fix was also a product decision: only show collections that have notes.

**"The hero title looks half size, and without the image it looks weird."** When the astronaut left, the title was still sized for half a screen. Now it uses the full width in two lines.

**"What if the hero looked like a notebook, or is that too unprofessional?"** My doubt was real. We tried it subtle: a 1px grid that fades out, a brass margin line, and a mono line with how many entries there are and the date of the last one. It stayed.

**"The inputs look giant and square."** They became a single line with a brass underline that draws in on focus, and the long text areas have ruled lines like paper.

## Short codes you can type

Every note has a six-letter code. I asked: what if someone types one anywhere on the page and the site takes them there, with some magic?

The AI built it listening to every key. Then I said what was bugging me: **"I'm a bit scared of forcing the site to always listen to the keyboard."** That changed the design. Now you tap Shift once, six slots appear, you type the code and press Enter. Nothing is stored before Shift. A wrong code shakes. A right one flies into the post's title with a view transition.

Building it uncovered something old: 26 notes had codes with digits or vowels, from before the rule was strict. They never worked as short links. They got new consonant-only codes, the old ones keep redirecting, and their comments stayed with them. Later I also found that Spanish notes with a translated URL sent their short code to a 404. Fixed too.

## The notes to self (where the human part was obvious)

I asked for short "note to self" lines around the site, with my style: gratitude to life, family, continuous improvement, not forgetting where we come from.

The AI wrote the first drafts. They were correct and they were generic, the kind of line you could print on a mug. Two were already phrases I say all the time, so they stayed. The rest I rewrote in my own words:

- "Remember: with family and with health, there's no rollback."
- "A bug in life is remembered longer than one in code: don't avoid it, learn from it."
- "One last prompt will never beat a goodnight kiss."

That last one I wrote myself, at night, while this conversation was still going.

The design also went back and forth. First a quiet line in the sidebar. Then "what if it's a highlighter so it stands out?". Then "in highlighter yellow and tilted, like by hand". Then "it highlights all at once, it should go line by line". Now each note sits next to the title of every page, in handwriting, and a yellow marker goes over it one line at a time. The footer gets a different one, so a page never repeats itself.

## A 404 that talks like a model

The 404 still said "Houston, we have a 404 problem", from the astronaut days. I asked for something closer to AI: what would a model answer if it doesn't have the tool it needs, but can suggest something?

Now it says: "I can't find that page. May I offer you some options?" And over the suggested notes, my own line: "My model was only trained on these posts ;)".

## So, who did what

Being honest with the split:

- **The AI** wrote almost all the code, found why effects didn't show (CSS layers, scoped styles beating global ones), renamed 26 codes without breaking links or comments, and kept tests green. It also proposed the first version of most ideas.
- **I** said what looked wrong, decided what the site should and shouldn't do, set the limits (don't listen to the keyboard all the time) and wrote every line that has my voice.
- **Together** we iterated in minutes what used to take me a weekend.

What the AI didn't do well alone: anything that needs taste or voice, and checking mobile. And twice its CSS lost to the cascade before it noticed. A good base catches most of that. A human catches the rest.

## Tell me what you'd undo

Create an account (with GitHub or email) and leave a comment: which of these changes would you undo, and which note to self would you add? I'm collecting them.
