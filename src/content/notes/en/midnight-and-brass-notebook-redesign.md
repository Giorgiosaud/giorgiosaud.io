---
draft: false
title: "Midnight and Brass: Why I Redesigned My Notebook (and Fired the Astronaut)"
description: "I redesigned this notebook to look like the work of someone who does this for a living: a new palette, three new fonts, rows instead of sticky notes and a short code on every post. Here's what changed, the rules I followed to avoid the AI-template look, and what broke along the way."
publishDate: 2026-12-20
cover: ../../../assets/images/midnight-and-brass-notebook-redesign.webp
coverAlt: "Abstract wireframe of the new notebook: a midnight band with a brass button next to an ivory page split into rows by thin lines"
selfHealing: mdnght
lang: en
category: Development
author: 000001-jorge-saud
collections:
  - frontend
  - css
tags:
  - design
  - css
  - design-tokens
  - astro
  - "2026"
linkedinCopy: |
  Dear notebook haha, nah, let's get to the point: I redesigned my notebook. The old home had an astronaut, sticky-note cards and emoji in every title. It was fun, but it didn't look like the work of someone who designs frontends for banks.

  The new one is called Midnight & Brass: deep navy, a brass accent, ivory paper. Gloock for headlines, Schibsted Grotesk for text, IBM Plex Mono for dates and short codes.

  The rules I followed so it doesn't look like an AI template:
  → no purple or blue gradients
  → no soft shadows, no rounded cards
  → 1px lines to separate sections
  → headings aligned left, not everything centered

  The whole thing is token changes on top of our design system, plus new layouts. 104 files, one PR.

  Now I want to know what you think. Create an account on the notebook (it takes a minute, with GitHub or email) and leave me a comment: what should I write about next, and what would you change in the design?
  https://www.giorgiosaud.io/notebook/midnight-and-brass-notebook-redesign-mdnght

  #WebDesign #DesignSystems #CSS #Astro #Frontend
twitterCopy: |
  Dear notebook haha, nah, let's get to the point: I fired the astronaut. New notebook design: midnight, brass, 1px lines, no gradients, no soft shadows. Sign up and tell me in the comments what I should write next: https://www.giorgiosaud.io/notebook/midnight-and-brass-notebook-redesign-mdnght #WebDesign #CSS
---

Dear notebook haha, nah, let's get to the point: today I want to write about the redesign you're looking at right now, why I did it and what I learned doing it.

## Why change something that worked

The old notebook worked. It had an astronaut floating on the home page, notes shown as tilted sticky cards, and an emoji in almost every title. I liked it.

The problem was what it said about me. I want to use this site as my professional card on LinkedIn, and when someone lands here from a post about architecture or design systems, the first impression was "a fun side project". Not "this person designs frontends for financial platforms".

So the goal was simple: the site should look like the work of someone who does this for a living.

## Midnight and Brass

I tried a few palettes on the real home page, with real posts, before choosing. The one that stayed is **Midnight & Brass**:

- **Midnight** (`#0b1526`) for the header, the footer and the top band of every page.
- **Brass** (`#c8a24a`) as the only accent: the main buttons, the current link, the short codes.
- **Ivory** as the paper where you read.

The fonts changed too, all from Fontsource so nothing loads from Google:

- **Gloock** for headlines. It has personality without being a costume.
- **Schibsted Grotesk** for the text.
- **IBM Plex Mono** for dates and short codes.

## The rules to avoid the AI-template look

A lot of sites made in the last two years look the same, and you can tell when a layout came out of a prompt. Before writing any CSS I wrote down a list of things I wasn't going to do:

1. **No purple or blue gradients.** Flat color only.
2. **No soft drop shadows and no very rounded cards.** Every radius is 2px, every shadow is `none`.
3. **1px lines to separate sections.** Hairlines do the work cards used to do.
4. **Headings aligned left.** Not everything centered.
5. **No eyebrows.** That small uppercase label above every heading ("FEATURED", "LATEST") is everywhere right now. I removed all of them.

Rule 2 sounds aggressive, but it's what made the biggest difference. Once the shadows were gone, the content had to be organized by spacing and lines, and the pages got calmer.

## How it was built: tokens first

This site uses [our design system](https://www.giorgiosaud.io/notebook/bpl-design-system-token-architecture-tknsbp), which has four levels of tokens. That paid off here: most of the brand change was editing the first level and nothing else.

```css
:root {
  --bp-primary: #c8a24a;
  --bp-primary-fg: #0b1526;
  --bp-radius-sm: 2px;
  --bp-radius-md: 2px;
  --bp-radius-lg: 2px;
  --bp-shadow-sm: none;
  --bp-shadow-md: none;
}
```

Every button, input and badge in the DS reads those tokens, so they changed without touching a single component.

When I needed a variation, it went in as a **modifier that only sets component tokens**. For example, the pill button:

```css
.site-btn--pill {
  --btn-border-radius: var(--bp-radius-full);
}
```

No new styles for `.bp-btn`, no `!important`, no inline styles. The DS has a validator that checks those rules, and it passed from the first PR.

Dark mode follows the same idea. The colors are written with `light-dark()`, so the bands, lines and accents have their own value in each theme instead of a second stylesheet.

## What changed page by page

- **Home:** no astronaut. A dark band with the title and the starred notes, then the latest notes (one with its cover and the rest as rows), the collections with how many notes each has, three badges and a brass band at the end.
- **Notebook:** the sticky cards became rows: date and short code on the left, title and description on the right. The search box lives in the top band.
- **Note page:** a dark band with the title and the actions (summarize with AI, read in the other language, share), a table of contents that marks where you are, and the short link ready to copy.
- **Badges:** a new page that groups them by issuer, with a link to verify each one.
- **Everything else:** about, contact, legal pages, profile, dashboard and admin follow the same rules.

## Short codes in plain sight

Every note here has had a six-letter code for a long time (this one is `mdnght`). It's how the URLs heal themselves when a title changes. Until now it was hidden in the URL.

Now it appears next to the date in every list, and the note page has a "Short link" block. It's a small thing, but it makes the codes feel like part of the site and not a technical detail.

One technical detail I did enjoy: the notebook renders the first page on the server and the search renders the next ones in the browser. Before, each side had its own copy of the card HTML, and they had drifted apart. Now both use the same function that returns a row as a string, and it has its own tests.

## What broke along the way

Being honest, a redesign is also an audit. Going through every page I found two things that were broken before I touched anything:

- **Comments.** A previous refactor left the comments component as a placeholder: it showed "Comments for" and the note ID, and nothing else. For months nobody could comment here, and I didn't notice. They're back in this release, with the new design.
- **The account status page** in the dashboard lost its loading logic in the same refactor and showed a skeleton forever. Also fixed.

I also built the redesign with Claude Code, splitting the pages between three agents working in parallel. Halfway through, all three hit the usage limit at the same time. They resumed where they stopped once it reset, but it's a good reminder to check what an agent leaves behind before you commit it. I found a broken button on the 404 page that way.

## Numbers

- 104 files changed, around 4,700 lines added and 3,300 removed.
- 173 unit tests passing.
- 4 old components deleted from the home alone.

## Tell me what you want

Now that comments work again, I want to use them. Create an account (with GitHub or email) and leave a comment below: what topic should I write about next, and what would you change in this design? If something looks off on your screen, or you liked the astronaut more, tell me that too. I'm still adjusting.
