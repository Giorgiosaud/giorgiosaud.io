---
draft: true
title: "Why I Didn't Move a Vercel Build to GitHub Actions with --prebuilt"
description: "Building on the CI runner and shipping with vercel deploy --prebuilt looks like free savings. I measured it for a client site and said no: native binaries, Sensitive env vars that vercel pull never returns, and a release order that can leave new schema with old code."
publishDate: 2026-12-20
cover: ../../../assets/images/vercel-prebuilt-rejected.webp
coverAlt: "A package box on a conveyor between two clouds, stopped at a gate with three warning lights: a gear, a broken key and two blocks stacked out of order"
selfHealing: vrclpb
lang: en
category: DevOps
author: 000001-jorge-saud
collections:
  - architecture
  - migration
tags:
  - vercel
  - ci-cd
  - github-actions
  - sharp
  - env-vars
  - "2026"
linkedinCopy: |
  Dear notebook haha, nah, let's get to the point: today I want to write about a cost optimization I measured, liked, and then rejected.

  A client wanted their Vercel bill to stay inside the plan. Most of the build minutes were previews from pushes to main that nobody opened, so I cut those first. That alone did most of the job.

  The next lever was building on the GitHub runner and shipping with vercel deploy --prebuilt. Cheaper on paper. I said no for three reasons: native binaries like sharp built on one machine and run on another, env vars marked Sensitive that vercel pull never returns (and NEXT_PUBLIC_ ones get baked into the build), and a release that runs migrations before the deploy.

  Every one of those fails with a green pipeline. Saving a few dollars isn't worth a site that deploys fine and serves broken images.

  Sign in and tell me which "free" optimization you rolled back 👇
  https://giorgiosaud.io/notebook/vrclpb

  #Vercel #CICD #GitHubActions #DevOps #WebDev #GreenIsNotWorking #CheapUntilItBreaks
twitterCopy: |
  Dear notebook haha, nah, let's get to the point: vercel deploy --prebuilt looked like free savings. Native binaries, Sensitive env vars and migration order said no: https://giorgiosaud.io/notebook/vrclpb #Vercel #GreenIsNotWorking
---

Dear notebook haha, nah, let's get to the point: today I want to write about a cost optimization I measured, liked, and then rejected.

The setup: a client's marketing site on Vercel, asset-heavy, with a CMS and a Postgres database behind it. The request was simple: keep the monthly bill inside the plan, no surprises.

## First, measure where the minutes go

Before touching anything I looked at one billing cycle. Build CPU was the biggest line, and when I split the builds by trigger, the answer was embarrassing: about two thirds of them were previews from pushes to `main`. Nobody opened those previews. Every merge built the site twice, once as a preview and once more for the release.

So the first fix was boring and took one line in `.github/workflows/deploy.yml`:

```yaml
on:
  push:
    branches:
      - 'preview/**'   # previews only when someone asks for one
  release:
    types: [published] # production only on a published release
```

`main` left the `push` triggers. That cut most of the builds, and the bill landed inside the included credit.

## The tempting second step

With previews under control, the remaining cost was the builds themselves. And there's a well-known lever for that: build on the GitHub runner, which you already pay for, and hand Vercel a finished artifact.

```bash
vercel pull --yes --environment=production
vercel build --prod
vercel deploy --prebuilt --prod
```

Vercel doesn't build anything. It only uploads and serves. On paper it saves more build minutes, and it's a pattern you'll see recommended a lot.

I wrote it out, looked at it for a while, and didn't ship it. These are the three reasons.

## 1. Native binaries built on one machine, run on another

This site uses `sharp` for images, and `sharp` is a native binary. Which variant you get depends on the machine that installs it. With `vercel build` on the runner, the install happens on the runner, and the package manager's cache can bring back whatever it stored last time.

If the binary that ends up in the artifact doesn't match where the function runs, the build is still green. The failure shows up at runtime, on the first request that needs an image. On an asset-heavy site, that's the homepage.

To be fair: I didn't reproduce this. I rejected it on risk, and on a site that lives on its images the risk was enough.

## 2. `vercel pull` doesn't bring back Sensitive variables

In Vercel you can mark an environment variable as Sensitive. That's good practice: nobody can read it back from the dashboard. It also means `vercel pull` doesn't download it.

That matters because of how frameworks treat public variables. Anything prefixed `NEXT_PUBLIC_` is inlined at build time. If the build runs on the runner and the variable didn't come down with `vercel pull`, the build doesn't fail. It inlines `undefined`, deploys green, and the site points to nowhere.

When Vercel builds, it has every variable. When you build, you only have what `vercel pull` gave you.

## 3. Release order: migrations first, deploy second

On this project a release runs the database migrations and then deploys. Moving the build into the same job adds a new step that can fail between those two.

If the migration runs and the new build step fails, you end up with the new schema and the old code still serving. Depending on the migration, that's anything from harmless to an outage, and you find out from users.

## What I'd need before trying it

I'm not saying `--prebuilt` is bad. It's the right lever when build costs actually hurt. If the bill climbs again, this is what I'd check first:

- **Canary it on a `preview/**` branch** before it touches production.
- **List every variable marked Sensitive** and decide how the runner gets it, before the first build.
- **Pin the build environment** so native binaries are installed for the platform that runs them, and don't reuse a cache from a different one.
- **Put the build before the migration** in the release job, so a failed build stops everything while the schema is still untouched.

## The general lesson

Every one of these three failures shares one property: the pipeline stays green. The savings show up in the bill, and the risk shows up in production, where nobody's looking at CI.

When the bill was already inside the plan, the extra savings weren't paying for that. Cutting the previews nobody opened did most of the work, and it couldn't break anything.

> **Quick check for your project:** open Vercel's usage page and split your builds by trigger. If most of them are previews nobody opened, start there before reaching for `--prebuilt`.
