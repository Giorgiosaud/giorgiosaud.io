---
draft: true
title: "A defaultValue Is Not a Stored Value"
description: "I read defaultValue: 'Know more' in a CMS schema and stated, with confidence, that five records showed 'Know more'. The database said otherwise. Why config is not data, and the rule I now follow, especially when AI agents act on each other's claims."
publishDate: 2026-12-20
cover: ../../../assets/images/default-value-is-not-stored-value.webp
coverAlt: "A form template with a faded placeholder field next to a database cylinder whose rows each glow with a different filled-in value"
selfHealing: dfltvl
lang: en
category: Development
author: 000001-jorge-saud
collections:
  - backend
  - ai
tags:
  - cms
  - payload
  - databases
  - ai-agents
  - verification
  - "2026"
linkedinCopy: |
  Dear notebook haha, nah, let's get to the point: today I want to write about a mistake that took one sentence to make and would have taken five good records to pay for.

  I was writing a copy spec for a CMS section. In the schema I read defaultValue: 'Know more' on a CTA label and stated that all five records showed "Know more". I even asked for an admin action to clear them.

  Another session checked the real database. All five had real, specific labels. A defaultValue applies when a document is created, never when it's read. I knew that. I had written that exact rule a few lines above.

  With several AI sessions working in parallel and acting on each other's claims, that one sentence would have replaced five good CTAs with a generic label. Now the rule is simple: before a claim about stored content, query it or say "unverified" in the same sentence.

  Sign in and tell me what claim you made from config alone that the data contradicted 👇
  https://giorgiosaud.io/notebook/dfltvl

  #Databases #CMS #AI #Agents #WebDev #ConfigIsNotData #QueryBeforeYouClaim
twitterCopy: |
  Dear notebook haha, nah, let's get to the point: defaultValue applies on create, never on read. I forgot that, and almost wiped five good records: https://giorgiosaud.io/notebook/dfltvl #ConfigIsNotData
---

Dear notebook haha, nah, let's get to the point: today I want to write about a mistake that took one sentence to make and would have taken five good records to pay for.

## What happened

I was writing a copy spec for a section of a client site: a grid of product families, each with a call-to-action button. The CMS schema had this on the button label:

```ts
{
  name: 'ctaLabel',
  type: 'text',
  defaultValue: 'Know more',
}
```

So I wrote, with full confidence, that all five families displayed "Know more", and I asked for an admin action to clear them so editors could write real labels.

Another session checked the production database, restored from a backup. The five families had real labels, each one specific to its product. Nobody was showing "Know more".

The worst part: a few lines above, in the same message, I had written that block defaults only apply when a block is created. I knew the rule. I just didn't apply it to the field in front of me.

## Why a defaultValue doesn't tell you what's stored

In most CMSs and ORMs, a `defaultValue` is something the system fills in **when a document is created** and the field is empty. After that, the field holds whatever is stored. Editors change it, imports overwrite it, migrations backfill it.

So reading the schema tells you what a **new** document starts with. It tells you nothing about the documents that already exist. For that you need to look at the data:

```sql
SELECT id, cta_label
FROM product_families;
```

One query. Thirty seconds. It would have shown five real labels.

The same goes for things that only exist in a browser: what a component renders depends on props, fallbacks, feature flags and data. Reading the code tells you what it *can* render, not what it renders today.

## Why it mattered more than usual

On that project several AI sessions work in parallel: one writes specs, another implements, another verifies. They read each other's output and act on it.

That's the multiplier. If a person says something wrong in a meeting, someone usually asks "are you sure?". When an agent writes a confident claim into a spec, the next agent treats it as a fact. Acting on mine would have replaced five good, specific CTAs with a generic label, and the spec would have said that was the plan.

The fix at the project level was to add a dedicated verification session. But the habit is still mine to keep, because the verifier only catches what it's asked to check.

## The rule I follow now

**Before any claim about stored content, either query it or say it's unverified, in the same sentence.**

In practice:

- **"The schema defaults to X"** is fine. That's a fact about the config.
- **"The records show X"** needs a query, or it becomes **"the records probably show X (unverified; check with …)"**.
- **"The page renders X"** needs a look at the page, or an explicit note of how to check it.
- **Asking before running a check is not permission to guess instead.** If I can't run the query, I say what's missing instead of filling the gap with the most likely answer.

It reads as slower. It isn't. "Unverified" costs one word. A wrong claim that another session acts on costs a cleanup, and sometimes data you can't get back.

## The general lesson

Config describes what *could* happen. Data describes what *did*. Mixing them up is easy because the config is right there in the file you're reading, and the data is one query away.

With agents in the loop, the cost of that mix-up goes up, because a confident sentence travels further than a doubtful one. So I'd rather sound unsure and be right than sound sure and be wrong.

> **Quick check for your own specs:** search them for "shows", "displays" or "all records". For each one, can you point to the query or the screenshot behind it?
