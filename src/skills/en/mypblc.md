---
name: private-connector-worker
description: Let a public page use an API that needs a login without the credential reaching the browser, with a private Cloudflare Worker connector that gets the JWT and exposes closed operations. Use when a frontend calls an API with a token, when a backend for frontend passes responses or errors through as is, or when asked how to limit an API to your own site.
---

# Private connector: use an API that needs a login without showing the credential

Based on the note "My Site Calls an API That Needs a Login, and No Token Shows Up in Network".
The note tested it locally with a simulated issuer and a simulated Turnstile.
`oidc_tokens` is in beta: check the current Cloudflare docs before relying on details.

## When this fits

- A public page needs data from an API that validates a JWT.
- The API is not AWS, Google Cloud, Anthropic or OpenAI. For those use
  `federated_credentials`, which never hands the token to the Worker.
- The data could be public. If it belongs to a person, you need a real login.

## Steps

1. **Split it in three.** A public door (session and limits), a private connector
   (credential) and the API. Whoever signs and whoever calls is the same Worker, and
   never the public one.
2. **Leave the connector without a URL:** `"workers_dev": false`,
   `"preview_urls": false` and no routes. The door calls it over a service binding.
3. **Ask for the JWT only in the connector:**

   ```jsonc
   "oidc_tokens": [{ "binding": "API_TOKEN", "audience": "https://api.example.com" }]
   ```

4. **Expose closed operations over RPC,** not a generic `fetch()`. Validate every
   argument, copy the response field by field and never return the token, the
   binding or the API's body.
5. **Call with `redirect: 'manual'` and a timeout.** In the logs, only the status
   and the name of the error.
6. **Validate in the API** the signature, `iss`, `aud`, `exp`, the full `sub`
   (`worker:<WORKER_ID>`) and `execution === 'deployed'`, with a fixed algorithm.
7. **Protect the public door.** Turnstile, validated on the server with `hostname`
   and `action`, and a signed, short, `HttpOnly`, `Secure`, `SameSite=Strict`
   cookie. Rate limit per session.
8. **Split by cost.** Cheap reads with the cookie. Expensive or sensitive operations
   also with a new Turnstile token per request.
9. **Deploy from the inside out:** API, connector, door. The API starts with no `sub`
   configured and rejects everything until you add it.

## Common mistakes

- **Using CORS or `Origin` as a key.** Outside the browser they are typed by hand.
  They only help against another site using the visitor's cookie.
- **Comparing `sub` by prefix.** A Preview signs as
  `worker:<WORKER_ID>:preview:<PREVIEW_ID>` and would pass as production.
- **Passing the API's error through.** It can repeat the `Authorization` header.
- **Promising that a copied request won't work.** With the copied cookie it does,
  until it expires. Only the one-time token stops it.
- **Treating the Turnstile token as strictly single use.** Detection is eventually
  consistent. If a duplicate costs money, keep the used ones in a Durable Object.
- **Saying "zero secrets".** The Turnstile secret and the cookie key stay in the
  public door.
- **Leaving a required subscription key in APIM.** The connector goes back to storing
  a secret. Turn it off only with `validate-jwt` already in place.

## Verify

- Without the cookie, 401, also with a forged `Origin`.
- The API rejects a token that is expired, for another audience, from another issuer,
  another Worker or a Preview, signed with another key, or unsigned.
- Make the test API repeat the header in an error and in an extra field: neither the
  response nor the logs may contain `eyJ`.
- Capture the page's Network and search for `Bearer` and `eyJ`.

## Ask the user before

- Deploying Workers, adding routes or changing who can deploy the connector: whoever
  can deploy it can pull the token out.
- Creating or rotating secrets.
- Turning off the subscription key or changing APIM policies.
- Using this pattern with data that belongs to a person.
