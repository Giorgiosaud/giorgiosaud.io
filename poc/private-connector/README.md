# Private connector (PoC)

The code behind the note [mypblc](https://giorgiosaud.io/notebook/mypblc): a public page
gets data from an API that needs a login, and no credential reaches the browser.

| Worker | Public | What it does |
| --- | --- | --- |
| `poc-web` | `giorgiosaud.io/api/poc/*` | Turnstile, anonymous session, rate limit |
| `poc-connector` | no | Gets the JWT (`oidc_tokens`) and calls the API |
| `poc-api` | no | Fake API with made-up data. Validates the JWT |

They are separate Workers from `giorgiosaud-io`: the site has no binding to them and
deploys the same without them.

## Test it

```bash
bun run test:poc
```

Needs Node.js 22.18+. It starts everything locally, with stand-ins for the parts that only
exist on Cloudflare (`dev/tools.ts`: the OIDC issuer and Turnstile's `siteverify`).

## First deploy

The `Deploy connector PoC` job in `deploy.yml` runs on every release. The first time it
creates the Workers, closed: `poc-web` answers 503 and `poc-api` rejects everything. Then:

1. Set the secrets of `poc-web`. The Turnstile one is the secret of the widget the site
   already uses; the other is a new random value.

   ```bash
   bunx wrangler secret put TURNSTILE_SECRET_KEY --name poc-web
   openssl rand -hex 32 | bunx wrangler secret put SESSION_KEY --name poc-web
   ```

2. Copy the subject (`worker:<WORKER_ID>`) that the deploy prints for `poc-connector`
   into the variable `POC_CONNECTOR_SUBJECT` of the GitHub `Production` environment.
3. Run the Deploy workflow again.

The Cloudflare token of the workflow needs permission to edit Workers and their routes on
the `giorgiosaud.io` zone.

## Turn it off

Remove the route of `poc-web`, or delete the three Workers from the outside in (`poc-web`,
`poc-connector`, `poc-api`). The demo in the note then says it is not answering.
