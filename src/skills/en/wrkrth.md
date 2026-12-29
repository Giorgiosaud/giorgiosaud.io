---
name: worker-claude-federated-credentials
description: Let a Cloudflare Worker call the Claude API with a federated_credentials binding (open beta), so no API key or token ever enters the Worker's memory. Use when a Worker calls Claude, when you want to drop an ANTHROPIC_API_KEY secret, or when setting up Anthropic Workload Identity Federation for Workers.
---

# Call Claude from a Worker without an API key (federated credentials)

Based on the note "A Worker That Calls Claude Without Ever Seeing the API Key".
The binding is in open beta and the author did not deploy it: check the current
Cloudflare docs before relying on details.

## When this fits

- A Cloudflare Worker calls the Claude API at `api.anthropic.com`.
- You want a capability (one Worker, one host, one scope) instead of a bearer key.
- You can live without a local signer and without Version URLs.
- Not for Workers for Platforms.

## Steps

1. **Deploy without the binding.** Cloudflare assigns a permanent `<WORKER_ID>`
   on the first deploy, and the federation rule needs it.
2. **Configure trust in Anthropic** (Workload Identity Federation, via the `ant`
   CLI or Claude Console):
   - Issuer: `https://oidc.cloudflare.com/accounts/<ACCOUNT_ID>/federated`.
   - Service account (`svac_...`) in the same workspace the Worker uses.
   - Federation rule (`fdrl_...`) with the exact subject `worker:<WORKER_ID>`.
   - Scope `workspace:inference`. Use `workspace:developer` only for Files, Skills
     or Managed Agents.
   - Optional condition: `claims.execution == "deployed"`.
3. **Use a separate staging rule for Previews**, never the production one.
4. **Add the binding.** In `cloudflare.config.ts`:

```ts
CLAUDE: bindings.federatedCredential({
  provider: "anthropic",
  organizationId: "<ORG_ID>",
  federationRuleId: isPreview ? "fdrl_<STAGING>" : "fdrl_<PRODUCTION>",
}),
```

   Add `workspaceId` only if the rule covers several workspaces. These IDs are
   not secrets. In Wrangler, declare the binding in each environment.
5. **Point the SDK at the binding.** It strips `Authorization` and `X-Api-Key`,
   so the key is a placeholder:

```ts
const claude = new Anthropic({
  apiKey: "oidc-managed",
  fetch: (url, init) => env.CLAUDE.fetch(url, init),
});
```

6. **Handle errors.** Binding errors (`anthropic_exchange_denied`,
   `anthropic_unavailable`) arrive in `err.cause`; API 400s and 429s arrive as
   regular SDK errors.
7. **Keep spend controls.** Set per-user limits and a workspace budget.
8. **Test with a fake binding.** Pass an `env` whose `CLAUDE.fetch` returns a
   canned message response, so tests stay off the network.
9. **Roll out through a Preview first.** Watch Anthropic's Authentication log for
   the exchanges, then move production.

## Pitfalls

- **Trusting the issuer without `/federated`.** That one serves the
  `oidc_tokens` binding, which hands the raw JWT to the Worker: anyone with
  deploy access could pull the token out.
- **A trailing `*` in the subject.** Previews sign as
  `worker:<WORKER_ID>:preview:<PREVIEW_ID>`, so they get production permissions.
- **Service account in another workspace.** The exchange fails with an
  uninformative 401.
- **Keeping a fallback `ANTHROPIC_API_KEY`.** The risk stays and you have two auth
  paths. Roll back to the previous Worker version instead.
- **Expecting it to work in `dev`.** There is no local signer.
- **Relying on Version URLs.** These Workers don't get them: use Previews.
- **Retrying everything.** The SDK retries connection errors twice; of the binding
  errors only `anthropic_unavailable` can succeed on retry.
- **Thinking compromised code is contained.** It can still call Claude through
  `env.CLAUDE` while the Worker runs.

## Verify

- In a Preview, list models first (no tokens spent). A 200 confirms the chain:

```ts
await env.CLAUDE.fetch("https://api.anthropic.com/v1/models", {
  headers: { "anthropic-version": "2023-06-01" },
});
```

- No Anthropic API key remains in the Worker's secrets or `env`.
- The staging rule's subject pattern is unverified in the note (each Preview has
  its own `PREVIEW_ID`, and `worker:<WORKER_ID>:preview:*` is not confirmed as
  recommended): test it first.

## Ask the user before

- Deploying the Worker, or moving the binding to production.
- Creating or editing the issuer, service account, federation rule or budget in
  Anthropic.
- Granting any scope beyond `workspace:inference`.
- Deleting the existing API key secret.
