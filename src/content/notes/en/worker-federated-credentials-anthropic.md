---
draft: false
title: "A Worker That Calls Claude Without Ever Seeing the API Key"
description: "Cloudflare shipped federated_credentials bindings in open beta: the Worker calls the Claude API and the credential never enters its memory. How I'd set it up, the decisions I'd make in the federation rule, and what an open beta with no local signer costs today."
publishDate: 2026-12-21
cover: ../../../assets/images/worker-federated-credentials-anthropic.webp
coverAlt: "A glass-box Worker passes a request through a slot in a locked door; the key floats on the other side of the door, out of the Worker's reach"
selfHealing: wrkrth
lang: en
category: Security
author: 000001-jorge-saud
collections:
  - security
  - architecture
  - ai
tags:
  - cloudflare
  - workers
  - oidc
  - anthropic
  - security
  - "2026"
linkedinCopy: |
  Dear notebook haha, nah, let's get to the point: today I want to write about how a Cloudflare Worker can call the Claude API without ever holding the API key.

  Cloudflare shipped federated_credentials bindings in open beta. The Worker calls env.CLAUDE.fetch(), and the runtime signs a five-minute JWT, exchanges it with Anthropic for a token, and attaches it to the request. Neither the JWT nor the token passes through your code.

  The interesting part isn't removing a secret from the dashboard. It's that the credential stops being something a dependency can read and send anywhere, and becomes a capability: only from that Worker, only against api.anthropic.com, and only with the scope you choose.

  I wrote up how I'd configure the federation rule (exact subject, no wildcard, inference only), what I'd do with Previews, why I wouldn't keep a fallback API key, and what the beta costs today: there's no local signer and those Workers lose Version URLs.

  Sign in and tell me how many bindings.secret() you have in your Workers today and which one you'd remove first 👇
  https://www.giorgiosaud.io/notebook/wrkrth

  #Cloudflare #Security #OIDC #Anthropic #Serverless #NoMoreAPIKeys #CapabilitiesNotSecrets
twitterCopy: |
  Dear notebook haha, nah, let's get to the point: with federated_credentials a Worker calls Claude and the API key never enters its memory. How I'd set it up and what the beta costs: https://www.giorgiosaud.io/notebook/wrkrth #Cloudflare #NoMoreAPIKeys
---

Dear notebook haha, nah, let's get to the point: today I want to write about a question I ask myself every time I open this blog's `cloudflare.config.ts`: what can the code running inside the Worker do with these secrets?

I have seven `bindings.secret()` in there. Each one is a bearer token: any line running in the Worker, including a dependency I didn't write, can read `env.SOMETHING` and send it anywhere. And once it's out, it works from any machine until I rotate it.

On December 16 Cloudflare announced `federated_credentials` bindings in open beta. Today they cover AWS, Google Cloud, Anthropic, and OpenAI. None of my current secrets belong to those providers (Resend, GitHub OAuth, Postgres, Turnstile...), so it fixes nothing for me tomorrow. But the next time one of my Workers calls Claude, this is how I'd do it. So I sat down and read it with an architect's hat on: what changes in the threat model, which decisions you have to make, and what I'm paying for being in a beta.

## From secret to capability

The idea is the same one you already use with KV or D1: the Worker doesn't hold the credential, it holds a binding that knows how to do one thing. In this case, `env.CLAUDE.fetch()`.

When you call that `fetch`, according to the docs the runtime does this outside your code:

1. It validates the destination before signing anything: HTTPS only, no custom ports, no userinfo in the URL, and only `api.anthropic.com`. It also blocks `/v1/oauth` and `/v1/organizations`, so the binding can't mint tokens or touch the Admin API.
2. If it has no valid cached credential, it signs a five-minute OIDC JWT and exchanges it with Anthropic for an OAuth token.
3. It strips the `Authorization` and `X-Api-Key` headers your code sent and forces `redirect: "manual"`.
4. It attaches the token and streams the response back to you.

The JWT and the token live in the runtime's isolated memory, per Worker version. They never enter `env` or your heap.

What doesn't change matters too. A compromised dependency can still call Claude through `env.CLAUDE` while the Worker runs, and burn your budget. So per-user limits and the workspace budget are still your job. What does change is the blast radius: you go from "a key that works from anywhere until you rotate it" to "a permission that only exists inside this Worker, against one host, with one scope".

## The Anthropic side: this is where the decisions are

Trust is configured once in Anthropic's Workload Identity Federation, through the `ant` CLI or the Claude Console. There are four pieces, and each one has a decision inside it:

- **Issuer:** `https://oidc.cloudflare.com/accounts/<ACCOUNT_ID>/federated`. Note the `/federated` at the end. Cloudflare has another issuer without that suffix for the `oidc_tokens` binding, which does hand the raw JWT to the Worker. If you trust both, anyone with deploy access can add an `oidc_tokens` binding and pull the token out. Trust only `/federated`.
- **Service account:** the identity that acts as the Worker (`svac_...`). It has to belong to the workspace the Worker uses. Otherwise the exchange fails with a 401 that doesn't tell you much.
- **Federation rule** (`fdrl_...`), with the exact subject `worker:<WORKER_ID>`. No trailing `*`. Previews sign as `worker:<WORKER_ID>:preview:<PREVIEW_ID>`, so a wildcard gives them production permissions without anyone deciding that.
- **Scope:** `workspace:inference`. I'd only move to `workspace:developer` if the Worker uses Files, Skills, or Managed Agents. Least privilege, not "just in case".

On top of that I'd add the optional condition `claims.execution == "deployed"`. The exact subject already keeps Previews out, but I'd rather have the rule say it explicitly. If someone edits the subject tomorrow, the condition is still there.

Cloudflare assigns `<WORKER_ID>` on the first deploy, and it's permanent. So the order is: deploy the Worker without the binding, create the rule with its ID, and only then add the binding.

## The Worker side

In my repo the config lives in `cloudflare.config.ts`, so that's how I'd write it. The organization and rule IDs aren't secrets: they're useless without a JWT signed by Cloudflare for that Worker, so they can live in the repo.

```ts
import { bindings, defineConfig } from "cf/config";

export default defineConfig(({ isPreview }) => ({
  worker: {
    name: "my-worker",
    compatibilityDate: "2026-10-01",
    env: {
      CLAUDE: bindings.federatedCredential({
        provider: "anthropic",
        organizationId: "<ORG_ID>",
        // Previews use a staging rule, never the production one
        federationRuleId: isPreview ? "fdrl_<STAGING>" : "fdrl_<PRODUCTION>",
        // workspaceId: "wrkspc_...", only if the rule covers several workspaces
      }),
    },
  },
}));
```

The code barely changes. The official SDK gets a placeholder key and a `fetch` that delegates to the binding:

```ts
import Anthropic from "@anthropic-ai/sdk";

export default {
  async fetch(_request: Request, env: Env): Promise<Response> {
    const claude = new Anthropic({
      apiKey: "oidc-managed", // the binding strips it before forwarding
      fetch: (url, init) => env.CLAUDE.fetch(url, init),
    });

    try {
      const message = await claude.messages.create({
        model: "claude-sonnet-5-5",
        max_tokens: 256,
        messages: [{ role: "user", content: "Summarize this note in one line." }],
      });
      return Response.json(message);
    } catch (err) {
      // Binding errors (anthropic_exchange_denied, anthropic_unavailable...)
      // arrive in err.cause; API 400s or 429s arrive as regular SDK errors
      console.error("claude call failed", err instanceof Error ? err.cause : err);
      return new Response("upstream error", { status: 502 });
    }
  },
} satisfies ExportedHandler<Env>;
```

One detail I saw while testing it with a fake binding: with `@anthropic-ai/sdk` 1.23 the placeholder doesn't travel as `x-api-key`, it travels as `Authorization: Bearer oidc-managed`. It doesn't matter, because the binding strips both headers, but don't panic if you ever inspect the request.

Another detail from the docs: the SDK retries connection errors twice, and of the binding errors only `anthropic_unavailable` has a chance of succeeding on retry. An `anthropic_exchange_denied` will fail the same way three times. If you care about useless retries, that's the code I'd look at.

The first request I'd make in a Preview isn't inference, it's listing models. A 200 confirms the whole chain works without spending tokens:

```ts
const res = await env.CLAUDE.fetch("https://api.anthropic.com/v1/models", {
  headers: { "anthropic-version": "2023-06-01" },
});
```

## What an open beta costs

This is what I'd weigh before using it for anything that matters:

- **There's no local signer.** The docs say neither binding signs tokens locally. The announcement says they're adding support through remote bindings, but I didn't see it available. Today, in `dev` you don't get Claude this way.
- **Workers with these bindings don't get Version URLs.** If your review flow depends on opening a version's URL, switch to Previews.
- **It's not compatible with Workers for Platforms.**
- **The bindings aren't inherited across environments** in Wrangler: you declare them in each one.

For local work, the way out the docs give is injecting a fake binding. I like it more than it sounds, because it forces your tests to stay off the network:

```ts
import { expect, it } from "vitest";
import worker from "../src/index";

const fakeClaude = {
  fetch: async () =>
    Response.json({
      id: "msg_test",
      type: "message",
      role: "assistant",
      model: "claude-sonnet-5-5",
      content: [{ type: "text", text: "ok" }],
      stop_reason: "end_turn",
      stop_sequence: null,
      usage: { input_tokens: 1, output_tokens: 1 },
    }),
};

it("responds without touching the network or the credential", async () => {
  const env = { CLAUDE: fakeClaude } as unknown as Env;
  const res = await worker.fetch(new Request("https://example.test"), env);
  expect(res.status).toBe(200);
});
```

## The decision I would make: no fallback key

The temptation with a beta is to keep `ANTHROPIC_API_KEY` as a secret "in case the binding fails". I wouldn't. If the key is still in `env`, the risk you wanted to remove is still there, and now you have two auth paths to test and watch. If the binding fails in production, the rollback is going back to the previous Worker version, not keeping a back door open forever.

What I would do is go in through a Preview with its own staging rule, watch Anthropic's Authentication log to see the exchanges, and only then move production.

## What I didn't verify

I didn't deploy it. Everything about the exchange, the stripped headers, the error codes, and the limitations comes from Cloudflare's post and its docs, which are marked as beta. The only thing I ran was the SDK against a fake binding, to confirm the delegated `fetch` works and see which headers it sends.

I don't know which subject pattern is right for the Previews' staging rule. Each Preview has its own `PREVIEW_ID`, and I didn't find in Anthropic's docs whether `worker:<WORKER_ID>:preview:*` is the recommended one. It's the first thing I'd test.

The announcement doesn't mention pricing.

> **Quick check for today:** open your Workers' config and count the `bindings.secret()`. Which ones belong to AWS, Google Cloud, Anthropic, or OpenAI and could be a capability instead of a secret?

## References

- [Cloudflare: OIDC Workers bindings (announcement, Dec 16, 2026)](https://blog.cloudflare.com/oidc-workers-bindings/)
- [Cloudflare Docs: Federated credentials (OIDC)](https://developers.cloudflare.com/workers/configuration/federated-credentials/)
- [Cloudflare Docs: Anthropic guide](https://developers.cloudflare.com/workers/configuration/federated-credentials/anthropic/)
- [Cloudflare Docs: OIDC identity reference and security model](https://developers.cloudflare.com/workers/configuration/federated-credentials/oidc-identity/)
