---
draft: false
title: "Vercel → Cloudflare Workers: The OAuth Callback the Migration Didn't Move"
description: "When I moved my blog from Vercel to Cloudflare Workers, everything public worked, but when I tested login GitHub rejected the redirect_uri. Why it happens, where each variable lives on Workers, and the list I check before migrating."
publishDate: 2026-12-19
cover: ../../../assets/images/vercel-to-cloudflare-workers-login-broke.webp
coverAlt: "A key on a ring with two tags in front of a door with two locks: one lock glows cyan and the other is left dark amber"
selfHealing: mvdmyb
lang: en
category: DevOps
author: 000001-jorge-saud
collections:
  - migration
  - architecture
  - security
tags:
  - cloudflare
  - cloudflare-workers
  - vercel
  - better-auth
  - oauth
  - astro
  - "2026"
linkedinCopy: |
  Dear notebook haha, nah, let's get to the point: today I want to write about what happens to login when you move from Vercel to Cloudflare Workers and your domain changes along the way.

  Everything public worked from the first deploy. When I tested login, GitHub answered "The redirect_uri is not associated with this application". The OAuth App still had the www callback from the Vercel days, and the migration moved the site to the bare domain.

  Digging into that, more things that didn't make the trip showed up: missing keys, variables set by hand in the dashboard that every deploy wipes, and secrets you can't download.

  The lesson isn't about Cloudflare: your domain and your variables live in more places than your repo. I wrote up where each one lives on Workers and the list I now check before migrating.

  Sign in and tell me what broke for you in a migration even though CI was green 👇
  https://giorgiosaud.io/notebook/mvdmyb

  #CloudflareWorkers #Vercel #OAuth #DevOps #Architecture #MigratingIsNotCopying #TheForgottenCallback
twitterCopy: |
  Dear notebook haha, nah, let's get to the point: I moved from Vercel to Cloudflare Workers, CI was green, and GitHub login wasn't. The culprit was an OAuth callback with www: https://giorgiosaud.io/notebook/mvdmyb #CloudflareWorkers #MigratingIsNotCopying
---

Dear notebook haha, nah, let's get to the point: today I want to write about what happens to login when you move from Vercel to Cloudflare Workers and your domain changes along the way.

I migrated this blog, everything public worked, and I went to test the dashboard. I tried two passkeys and got nothing. I tried GitHub and got this:

> The redirect_uri is not associated with this application.

The cause wasn't in any commit of the migration. And that's exactly what makes it interesting.

## What changed in the migration

The migration was a single commit, `feat(deploy): migrate hosting from Vercel to Cloudflare Workers`, plus a few more the same day:

- `@astrojs/vercel` went out and `@astrojs/cloudflare` came in.
- A `wrangler.jsonc` showed up with the Worker, a KV namespace for sessions, and both domains, `giorgiosaud.io` and `www.giorgiosaud.io`, as custom domains.
- A GitHub Actions workflow that builds on the runner and deploys with `wrangler`. Later that day it switched to deploying only when I publish a release.
- And one that matters a lot for this story: `feat(seo): canonical URLs, www -> apex and no trailing slash`. On Vercel the site lived at `www.giorgiosaud.io`. Since that commit the canonical URL is `giorgiosaud.io`, and a middleware sends a 301 from www to the bare domain.

Everything public worked from the first deploy. Notes loaded, the sitemap was fine, the www redirect worked.

## Why CI was never going to catch it

The CI checks build the site and run the tests, but they never sign in to GitHub. And even if they did, the setting that was wrong doesn't live in the repo.

This is the part of the story I care about most. A migration can come out green on everything you measure and be broken on what you don't. Public pages have traffic that warns you. A flow only you use, like a dashboard login, only warns you when you test it.

## Cause 1: the OAuth App callback was still on www

My Better Auth setup builds all of its URLs from a single variable:

```ts
// src/lib/auth.ts
import { BETTER_AUTH_URL } from 'astro:env/client'

export const auth = betterAuth({
  baseURL: BETTER_AUTH_URL,
  socialProviders, // github, google, facebook when they have credentials
  plugins: [
    passkey({
      rpID: isProd ? 'giorgiosaud.io' : 'localhost',
      rpName: 'Giorgio Saud Notebook',
      origin: BETTER_AUTH_URL,
    }),
  ],
  trustedOrigins: [BETTER_AUTH_URL],
})
```

When you click "sign in with GitHub", Better Auth sends GitHub a `redirect_uri` built from that `baseURL`:

```
https://giorgiosaud.io/api/auth/callback/github
```

GitHub compares that value with the callback registered in the OAuth App, and the host has to match. Mine was still `https://www.giorgiosaud.io/...`, from the Vercel days. So GitHub rejected the request before my site had any chance to do anything.

That's why the www 301 doesn't help. That comparison happens on GitHub's servers, not mine. My redirect never runs.

The fix was changing the **Authorization callback URL** under GitHub > Settings > Developer settings > OAuth Apps to the bare-domain URL. No commit, no PR. I changed it, tried again, and got in.

That's exactly the underlying problem: the broken part wasn't in the repo, so no diff from the migration was ever going to show it.

## A detail that makes it sneakier: the URL is baked in at build time

In my `astro.config.mjs`, `BETTER_AUTH_URL` is declared with a `client` context:

```js
BETTER_AUTH_URL: envField.string({
  context: 'client',
  access: 'public',
  optional: false,
  default: 'http://localhost:4321',
}),
```

That means it isn't a Worker variable. Astro puts it into the bundle at build time, and the real value comes from the deploy workflow:

```yaml
# .github/workflows/deploy.yml
- name: Build
  run: bun run build
  env:
    BETTER_AUTH_URL: https://giorgiosaud.io
    SITE_URL: https://giorgiosaud.io
```

If I change domains tomorrow and only touch Cloudflare, nothing changes. I have to change the workflow and deploy again. And the OAuth App. And the passkey `rpID`, which is hardcoded. The domain lives in at least four places, and only two of them are in the repo.

## Cause 2: variables don't travel on their own

Going through the config turned up another one: push notifications for a new note failed with a 503 "Push notifications not configured". The VAPID keys were missing. They existed on Vercel; I never loaded them into Cloudflare.

While fixing it I found three things about Workers worth knowing before you migrate, not after.

**1. Plain-text variables you set in the dashboard are gone on the next deploy.** `wrangler deploy` treats the `vars` in `wrangler.jsonc` as the truth. If you added a plain-text variable in the dashboard and it isn't in the file, the deploy removes it. There's `keep_vars: true` to stop that, but I'd rather not use it: it hides the gap between what the repo says and what runs.

```jsonc
// wrangler.jsonc
{
  "name": "giorgiosaud-io",
  "routes": [
    { "pattern": "giorgiosaud.io", "custom_domain": true },
    { "pattern": "www.giorgiosaud.io", "custom_domain": true }
  ],
  // Public runtime vars. Secrets go through `wrangler secret`.
  "vars": {
    "RESEND_FROM_NAME": "Giorgio Notebook"
    // ...
  }
}
```

**2. Secrets survive deploys, but you can't download them.** The first thing I wanted was to "pull" what I had set by hand down to my machine. You can't. `wrangler secret list` shows you the names and nothing else. If you don't have the values stored somewhere else, Cloudflare won't give them back.

**3. The build doesn't read the environment you think it does.** Astro 7 validates required secrets while prerendering, and with the Cloudflare adapter that runs inside `workerd`, which reads `.dev.vars` and not the job's environment. I ended up writing placeholder values into `.dev.vars` in the workflow, just to pass that check. The real values live as Worker secrets and never enter the build.

With that, every variable in the blog lives in one of three places, and knowing which one is half the work:

| Where it lives | Examples | How to change it |
| --- | --- | --- |
| Build (GitHub Actions variables) | `BETTER_AUTH_URL`, `TURNSTILE_SITE_KEY`, `VAPID_PUBLIC_KEY` | Change the variable and deploy again |
| Runtime, plain text | email sender and display name | `vars` in `wrangler.jsonc`, through a PR |
| Runtime, secret | `BETTER_AUTH_SECRET`, `POSTGRES_URL`, OAuth credentials, `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`, `VAPID_PRIVATE_KEY` | `wrangler secret put NAME` |

## After getting in: I wasn't an admin

With GitHub working I got in, but the dashboard didn't show me the admin sections. In Better Auth the role lives in the database, in the `role` column of the `user` table, so I fixed it from Neon's SQL console:

```sql
SELECT id, email, role, created_at FROM "user" ORDER BY created_at;

UPDATE "user" SET role = 'admin' WHERE email = 'your-email@example.com';
```

Then sign out and back in so the session picks up the new role.

## What I still don't know: the passkeys

I don't know why both of my passkeys failed, and I'd rather say so than make up a cause.

What I do know: the `rpID` has been fixed to `giorgiosaud.io` since before the migration, so a passkey registered in the www days should still be valid. The `origin` comes from `BETTER_AUTH_URL`, and with an explicit origin the plugin only accepts that one. If I came in from a bookmark or an installed app still pointing at www, that would break it, but I didn't check.

Another possibility: my GitHub user and my passkeys belong to different users. I didn't check that either. The Worker has observability turned on, so the next step is to try a passkey and read the error in the logs instead of guessing.

## The list I check now before migrating

What I learned isn't about Cloudflare. It's that a hosting migration moves the code, and what actually breaks lives outside the code.

- **Domain inventory.** Which domain does the site live on today, and which one will it live on? If even the www changes, that's another migration hiding inside the first one.
- **Everything that stores one of your URLs outside the repo.** OAuth callbacks (GitHub, Google, etc.), webhooks that call you, allowed domains for captchas and analytics, the passkey `rpID` and `origin`, your email provider's verified domain.
- **Variable inventory, classified.** For each one: build or runtime? Plain text or secret? Where is the original value? If the old platform won't let you export secrets, put them in your password manager before you shut it down.
- **Config in the repo, not in the dashboard.** Anything non-secret goes in `wrangler.jsonc`. Whatever lives only in a dashboard will disappear or drift.
- **A smoke test for the flows with no traffic.** Login with every provider, sending email, push. Right after the first deploy on the new platform.
- **Shut down the old platform after testing all of that,** not before. While it exists, you can still look at what it had configured.

## What I didn't verify

I don't know what `BETTER_AUTH_URL` was set to on Vercel. Given how the OAuth App was registered and that the site lived on www, I assume it was the www URL, but I didn't check.

And the passkeys are still pending, as I said above.

> **Quick check for today:** if you changed your app's domain tomorrow, could you list every place outside your repo that has that URL stored?
